import assert from 'node:assert/strict';
import { allowsOfficialSpawnRoundSpecialAbilityV1 } from '../rule-atoms/official-spawn-round-ability-lock-v1.mjs';
import { readOfficialRenewedActivationIdV1 } from '../rule-atoms/official-repeated-activation-identity-v1.mjs';
import { projectOfficialContextualSupplyValueV1 } from '../rule-atoms/official-contextual-supply-projection-v1.mjs';
import { projectOfficialFriendlyLostSupplyV1 } from '../rule-atoms/official-friendly-lost-supply-threshold-v1.mjs';

export const PLAYER_ENCODER = 'starcraft_seat_knowledge_features_v2';
export const RANGED_PLAYER_ENCODER = 'starcraft_seat_knowledge_features_v3';
export const COMBAT_PLAYER_ENCODER = 'starcraft_seat_knowledge_features_v4';
export const FRIENDLY_UNIT_ENCODER = 'starcraft_seat_knowledge_features_v5';
export const PAYMENT_ENCODER = 'starcraft_seat_knowledge_features_v6';
export const isPlayerKnowledgeEncoder = version => [PLAYER_ENCODER,RANGED_PLAYER_ENCODER,COMBAT_PLAYER_ENCODER,FRIENDLY_UNIT_ENCODER,PAYMENT_ENCODER].includes(version);
const contexts = ['supply_pool_calculation','mission_marker_control','objective_completion','disengage_check'];
const seats = ['player1','player2'];
const fields = (row, names) => Object.fromEntries(names.split(' ').map(k => [k, row?.[k] ?? null]));
const list = (values, project) => Array.isArray(values) ? values.map(project) : null;
const relative = (side, seat) => seats.includes(side) ? (side === seat ? 'self' : 'opponent') : null;

function point(row) {
  return fields(row,'x y xInches yInches xMilliInches yMilliInches');
}
function area(row) {
  const fp = row.footprint ?? row.rulesFootprintMilliInches ?? row.rulesFootprint;
  return {...fields(row,'terrainKind tokenKind markerKind number size baseShape baseDiameterMm baseWidthInches baseDepthInches terrainSize tangibleBattlefieldAsset modelsMayMoveThrough cleanupDisposition heightInches elevation coverType impassable blocksLineOfSight blocksPlacement standableHorizontalSurface isActivated isRemoved stayInPlay expiresAt diameterInches affinityColour'),
    cells:list(row.footprintCells,cell=>({...fields(cell,'shape minXMilliInches minYMilliInches maxXMilliInches maxYMilliInches'), vertices:list(cell.vertices,point)})),
    position: point(row.coordinate ?? row.center ?? row), footprint: fp ? {
      ...fields(fp,'shape minXMilliInches minYMilliInches maxXMilliInches maxYMilliInches radiusMilliInches'), vertices: list(fp.vertices,point)} : null,
    openings: list(row.openings,point), accessPoints: list(row.accessPoints,point)};
}
function status(row) {
  return typeof row === 'string' ? {name:row} : fields(row,
    'name statusName abilityName effectKind kind classification modifier amount stacks expiresAt removalStep roundApplied');
}
function profileFor(dataset, key) {
  const profile = dataset.recordsByKey[key]?.payload;
  if (!profile) return null;
  return {stats:fields(profile.stats,'speed size armor evade hp shield'), ...fields(profile,'tags combatRange unitType keywords'),
    printedOptions:list(profile.upgrades, row=>fields(row,'name phase activation costS costL description'))};
}
function marker(row,seat) {
  return {...area(row),controller:relative(row.controlSideKey, seat),previousController:relative(row.previousControlSideKey,seat)};
}
function readCards(state, side, disclosure, dataset) {
  return list(disclosure.publicCards, card => {
    const record = dataset.recordsByKey[card.recordKey];
    const live = state.cardResources?.[side]?.find(row => row.cardInstanceId === card.cardInstanceId
      && row.sideKey === side && row.officialCardRecordKey === card.recordKey);
    const printed = record?.payload.resource;
    const readiness = ['ready','exhausted'].includes(live?.readiness) ? live.readiness : null;
    // Only publicly identified physical cards can contribute. Printed values come from the catalogue.
    return {recordKey:card.recordKey,kind:card.cardKind,readiness,
      resourceType:({Terran:'CP',Protoss:'Energy',Zerg:'Biomass'})[record?.payload.faction] ?? null,
      printedResource:Number.isFinite(printed)? printed:null,
      payable:readiness==='exhausted'?0:readiness==='ready'&&Number.isFinite(printed)?printed:null,
      abilities:list(record?.payload.boosts, boost=>fields(boost,'name description'))};
  });
}
function publicUnit(row, dataset) {
  return {type:row.recordKey, composition:row.compositionKind??row.unitCompositionResult?.compositionKind??null,
    startingSupply:row.startingSupply??row.unitCompositionResult?.startingSupply??null,
    startingModels:row.startingModelCount??row.unitCompositionResult?.startingModelCount??null,
    upgrades:list(row.selectedUpgrades,u=>fields(u,'upgradeName replacementTargetName')), printed:profileFor(dataset,row.recordKey)};
}
function publicSpawnLimit(state,piece) {
  const lock=piece.officialSpawnRoundAbilityLock;
  const exceptAbility=lock.policy.exceptAbilityName;
  assert.ok(allowsOfficialSpawnRoundSpecialAbilityV1(state,piece,exceptAbility));
  return {spawnedInRound:lock.spawnRound,exceptAbility,active:state.round===lock.spawnRound};
}
function unitState(piece, state, open, seat, spatialStateFacts) {
  const onTable = piece.isOnField===true && !piece.isDestroyed;
  const native = state.pieces.find(p=>p.id===piece.id);
  // Open-table modifiers are queried from the same atom used by Native scoring.
  const effectiveSupply = open && onTable ? Object.fromEntries(contexts.map(context => [context,
    projectOfficialContextualSupplyValueV1({state,pieceId:piece.id,context}).effectiveSupply])) : null;
  return {type:piece.officialUnitRecordKey,side:relative(piece.sideKey,seat),
    controller:relative(piece.controllerSideKey??piece.sideKey,seat),
    ...fields(piece,'compositionKind currentModels currentSupply damageMarker isDestroyed isInReserves isOnField combatEngaged inCoherency'),
    activated:fields(piece.activatedPhases,'movement assault combat'), effectiveSupply,
    ...(spatialStateFacts && onTable && native?.specialDeployment && native.officialSpawnRoundAbilityLock
      ?{spawnRoundAbilityLimit:publicSpawnLimit(state,native)}:{}),
    ...(onTable?{formationStatus:piece.coherencyStatus?.status??null}:{}),
    renewedThisActivation:Boolean(native && readOfficialRenewedActivationIdV1(state,native)),
    keywords:list(piece.derivedKeywords, String), statuses:list(piece.statuses,status), combatEffects:list(piece.combatEffects,status),assaultEffects:list(piece.assaultEffects,status),
    equipment:list(piece.equipment,e=>({name:e.equipmentName,modelIndex:piece.models?.findIndex(m=>m.id===e.modelId)??null})),
    models:list(piece.models,m=>({...fields(m,'baseShape baseWidthInches baseDepthInches baseRotationDegrees elevation damage remainingWounds shield isOnField isDestroyed'),
      position:onTable && m.isOnField!==false && !m.isDestroyed?point(m):null, statuses:list(m.statuses,status)}))};
}

// Trusted Host boundary. Callers bind this to exactly one Room revision before forwarding it.
export function buildPlayerKnowledge({state, viewerState, seat, dataset, spatialStateFacts=false, encoderVersion=PLAYER_ENCODER, combatTimeline}) {
  assert.ok(isPlayerKnowledgeEncoder(encoderVersion));
  assert.ok(seats.includes(seat) && state.teamGame!==true,'two-player observation required');
  assert.equal(dataset.datasetHash,state.officialMissionRuntimeState?.normalizedDatasetHash,'observation dataset mismatch');
  const mode = viewerState.rosterVisibilityResolution?.rosterVisibility;
  assert.ok(['open','closed'].includes(mode),'resolved roster mode required');
  const sides = {}, refs = new Map();
  for (const side of [seat,...seats.filter(s=>s!==seat)]) {
    const relation=relative(side,seat), own=side===seat;
    const disclosure=viewerState.publicRosterDisclosureBySide?.[side];
    assert.ok(disclosure && (mode==='open'?disclosure.unitEntriesComplete===true:disclosure.unitEntriesComplete===false),
      'roster disclosure inconsistent with mode');
    const roster=own ? viewerState.ownTeamArmyRostersBySide?.[side]?.units : disclosure.units;
    assert.ok(Array.isArray(roster),'missing rules-owned roster');
    const disclosed=new Set(roster.map(r=>r.unitInstanceId));
    // An on-table model can be inspected. An undisclosed reserve row must not contribute even its count.
    const known=(viewerState.pieces??[]).filter(p=>p.sideKey===side && (own||mode==='open'&&disclosed.has(p.id)||p.isOnField===true));
    const units=known.map((p,i)=>{
      const label=relation+'/unit/'+i; refs.set(p.id,label);
      (p.models??[]).forEach((m,j)=>refs.set(m.id,label+'/model/'+j));
      const unit=unitState(p,state,mode==='open',seat,spatialStateFacts);
      if(!own && mode==='closed' && p.isOnField && !disclosed.has(p.id)) {
        unit.fieldedDisclosure={printed:profileFor(dataset,p.officialUnitRecordKey),
          upgrades:list(p.selectedUpgrades,u=>fields(u,'upgradeName replacementTargetName'))};
      }
      return unit;
    });
    disclosure.publicCards?.forEach((card,i)=>refs.set(card.cardInstanceId,relation+'/card/'+i));
    const lost=(own||mode==='open') && state.officialFriendlyLostSupplyBaseline
      ?projectOfficialFriendlyLostSupplyV1({state,sideKey:side}).totalLostSupply:null;
    const rs=state.officialRoundSupplyState;
    sides[relation]={score:viewerState.scores?.[side]??null,rosterComplete:own||disclosure.unitEntriesComplete,
      roster:roster.map(r=>publicUnit(r,dataset)),units,cards:readCards(state,side,disclosure,dataset),
      lostSupply:lost,poolMode:rs?.mode??null,poolCapacity:rs?.supplyPoolBySide?.[mode==='closed'?seat:side]??null,
      availableSupply:own||mode==='open'?rs?.availableSupplyBySide?.[side]??null:null,
      ownResourceRows:own?list(viewerState.cardResources?.[side],r=>fields(r,'officialCardRecordKey resourceType resource readiness')):null,
      creditedLossThisRound:own||mode==='open'?state.supplyLossLedger?.scoreableLossCreditedToSide?.[side]??null:null};
  }
  const runtime=viewerState.officialMissionRuntimeState;
  const mission=state.officialMissionEffectCatalogue?.missions?.find(m=>m.missionRef.recordKey===runtime?.missionRecordKey);
  const board=viewerState.board, side=key=>relative(key,seat);
  const entryEdges=[];
  for(const owner of seats) for(const edge of state.officialDeploymentGeometryBinding?.entryEdgesByPlayer?.[owner]?.segments??[]) {
    const description={owner:side(owner),side:edge.side,startInches:edge.startInches,endInches:edge.endInches};
    refs.set(edge.segmentId,description);
    if(spatialStateFacts && ['left','right','top','bottom'].includes(edge.side) && edge.kind!=='unit_base_perimeter')
      entryEdges.push(description);
  }
  (board.terrain??[]).forEach((row,index)=>refs.set(row.id,'terrain/'+index));
  const currentTokens=[...new Map([...(board.tokens??[]),...(viewerState.officialBattlefieldTokens??[])].map((r,i)=>[r.tokenId??r.id??i,r])).values()];
  const publicAssets=new Map((spatialStateFacts?state.officialBattlefieldAssetBindings??[]:[]).filter(b=>!b.consumed).map(b=>[b.assetId,b]));
  function publicAsset(row) {
    const binding=publicAssets.get(row.markerId??row.tokenId);
    const ability=binding && refs.has(binding.sourceInstanceId)
      ?state.officialBattlefieldAssetFamilySourceBundle?.routes?.find(r=>r.definitionId===binding.sourceDefinitionId):null;
    const creator=refs.has(row.createdByPieceId)?viewerState.pieces.find(p=>p.id===row.createdByPieceId):null;
    const details={owner:side(row.sideKey??binding?.sideKey??creator?.sideKey),...fields(row,'markerRole physicalPresence')};
    if(row.tokenKind==='shade' && creator) {
      const effect=state.pendingPsionicTransferEffects?.find(e=>e.tokenId===row.tokenId && !e.consumed
        && e.sourcePieceId===creator.id && e.sideKey===creator.sideKey);
      if(effect)details.transfer={round:effect.round,displacement:effect.displacement,roundEndChoice:effect.roundEndChoice};
    }
    if(ability?.effectKind==='detection_indicator' && row.markerRole==='detection_aura') {
      details.detection={rangeInches:ability.rangeInches,removesHidden:ability.removesHidden};
    }
    return details;
  }
  if(spatialStateFacts) {
    currentTokens.forEach((row,i)=>{if(row.tokenId)refs.set(row.tokenId,'board/token/'+i);});
    (board.markers??[]).forEach((row,i)=>{if(row.markerId)refs.set(row.markerId,'board/marker/'+i);});
  }
  const observation={mode,round:viewerState.round,phase:viewerState.phase,stage:viewerState.stage,first:side(viewerState.firstPlayerSideKey),
    active:side(viewerState.activeSideKey),firstPass:side(viewerState.firstPassSideByPhase?.[viewerState.phase]),sides,
    mission:{id:runtime?.missionRecordKey??null,family:runtime?.missionFamily??null,
      pacing:mission?.pacing??null,printedScoring:mission?.scoring??null,printedTerminal:mission?.terminal??null,
      pastSettlements:list(runtime?.scoringHistory,r=>({round:r.round,self:r.resultingScores?.[seat]??null,opponent:r.resultingScores?.[seats.find(s=>s!==seat)]??null})),
      pastGather:list(runtime?.gatherHistory,r=>({round:r.round,side:side(r.sideKey),resultingScore:r.resultingScore??null})),
      progress:fields(runtime?.roundProgressByRound?.[viewerState.round],'startRoundApplied scoringApplied endGameChecked')},
    board:{width:board.widthInches,height:board.heightInches,...(spatialStateFacts?{entryEdges,tableMarkers:list(board.markers,row=>({...area(row),...publicAsset(row)}))}:{}),terrain:list(board.terrain,area),
      markers:list(board.missionMarkers,r=>({...marker(r,seat),affinity:side(runtime?.markerAffinityByNumber?.[r.number]),sabotageLevel:state.board.missionMarkers?.find(m=>m.id===r.id)?.sabotageLevel??null})),tokens:list(currentTokens,r=>({...area(r),createdRound:r.createdRound??null,owner:side(r.sideKey),creator:refs.get(r.createdByPieceId)??null,...(spatialStateFacts?publicAsset(r):{})})), effectMarkers:list(board.effectMarkers,area),accessPoints:list(board.accessPoints,area)},
    ownAbilityBlocks:list(viewerState.battleAbilityBlocks,b=>({source:refs.get(b.sourceId)??null,...fields(b,'abilityName reason')})),
    decisionWindow:fields(viewerState.pendingAction??viewerState.pendingAttack??viewerState.pendingAbility,'actionType procedureKind abilityName weaponName resolutionMode')};
  // The extra Run belongs to its recipient. The acting seat reads its actual
  // allowance from the current Rules domain, including when a payment changes losses.
  const grant=spatialStateFacts && state.pendingOfficialHighlordRun;
  const ownsCurrentGrant=grant && grant.round===viewerState.round && grant.phase===viewerState.phase
    && (viewerState.pieces??[]).some(p=>p.id===grant.pieceId && p.sideKey===seat && p.isOnField && !p.isDestroyed
      && p.officialUnitRecordKey==='army_units:alarak');
  if ([RANGED_PLAYER_ENCODER,COMBAT_PLAYER_ENCODER].includes(encoderVersion)) {
    const attack = visibleRangedPool(state, viewerState, refs, seat);
    if (attack) observation.rangedAttack = attack;
  }
  if (encoderVersion === COMBAT_PLAYER_ENCODER) {
    const rolls = visibleMeleeRolls(combatTimeline, refs);
    if (rolls.length) observation.recentMeleeRolls = rolls;
  }
  return {observation,refs,...(encoderVersion !== PLAYER_ENCODER ? {encoderVersion} : {}),
    ...(ownsCurrentGrant?{ownHighlordRunUnitId:grant.pieceId}:{})};
}

function visibleMeleeRolls(timeline, refs) {
  assert.ok(timeline && Array.isArray(timeline.entries),'public combat timeline required');
  const rolls=[];
  for (const entry of timeline.entries) {
    assert.ok(Number.isSafeInteger(entry.revision) && entry.revision>0 && entry.revision<=timeline.stateRevision);
    if (entry.attackKind!=='melee' || !['hit','armour'].includes(entry.kind)) continue;
    for (const diePool of entry.dice) {
      if (diePool.pool!==entry.kind) continue;
      assert.ok(diePool.faces.length && diePool.faces.every(face=>Number.isInteger(face) && face>=1 && face<=6));
      const evidence=diePool.evidence;
      rolls.push({stepsAgo:timeline.stateRevision-entry.revision,pool:entry.kind,
        attacker:refs.get(entry.attackerId)??null,target:refs.get(entry.targetId)??null,
        faces:[...diePool.faces],threshold:evidence.threshold,thresholds:evidence.thresholds?[...evidence.thresholds]:null,
        successes:evidence.successes,verdicts:[...evidence.verdicts],converted:[...evidence.converted]});
    }
  }
  return rolls;
}

// The precision runtime publishes the used hit pool before reactions and the used
// armour pool before Evade. The referee also keeps spare rolls for its own replay.
function visibleRangedPool(state, viewerState, refs, seat) {
  const parent = state.pendingOfficialRangedPrecisionChoice;
  if (parent?.delegateKind !== 'ranged' || parent.round !== state.round || parent.phase !== state.phase) return;
  const attackerId = parent.pieceId, targetId = parent.attackAction?.targetId;
  if (![attackerId, targetId].every(id => refs.has(id) && viewerState.pieces?.some(piece =>
    piece.id === id && piece.isOnField === true && !piece.isDestroyed))) return;
  if (!['choice', 'reaction', 'defence', 'armour_choice', 'evade_reaction', 'evade'].includes(parent.stage)) return;
  const result = {stage:parent.stage, attacker:refs.get(attackerId), target:refs.get(targetId),
    hitRolls:[...parent.hitRolls], failedHitDieIndices:[...parent.failedHitDieIndices],
    maximumConvertedDice:parent.maximumConvertedDice, convertedFailedHitDieIndices:[...parent.convertedFailedHitDieIndices]};
  if (parent.stage === 'reaction' || parent.stage === 'evade_reaction') {
    const window = state.pendingOfficialReactionWindow;
    const beforeArmour = parent.stage === 'reaction';
    const trigger = beforeArmour ? 'before_armour_roll' : 'before_evade_roll';
    const expected = beforeArmour ? parent.armourReactionTriggerHash : parent.evadeReactionTriggerHash;
    if (!expected || window?.triggerHash !== expected || window.triggerKind !== trigger) return;
    const priority = window.prioritySideKeys[window.priorityIndex];
    assert.ok(seats.includes(priority), 'invalid ranged reaction priority');
    result.reaction = {trigger, priority:relative(priority, seat)};
  }
  if (['armour_choice', 'evade_reaction', 'evade'].includes(parent.stage) && parent.armourFacts) {
    const {armour, failedDieIndices, maximumConvertedDice} = parent.armourFacts;
    assert.equal(armour.dice, armour.rolls.length, 'used armour pool differs from its declared size');
    result.armour = {rolls:[...armour.rolls], threshold:armour.threshold, saves:armour.saves,
      failedDieIndices:[...failedDieIndices], maximumConvertedDice,
      convertedFailedDieIndices:[...parent.convertedFailedArmourDieIndices]};
  }
  return result;
}
