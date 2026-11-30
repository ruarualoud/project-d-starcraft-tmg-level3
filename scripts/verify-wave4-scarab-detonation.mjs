import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWave4ReaverInputs } from './compile-wave4-reaver.mjs';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { createWave4TurretRoundScene } from './support/wave4-turret-round-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { bindWave4TokenBoard } from './support/wave4-token-board-v1.mjs';
import { completeWave3MeleePoolsV1, declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { DETONATION_IDS } from './support/wave4-detonation-room-v1.mjs';
import { OFFICIAL_BEFORE_CASUALTY_FIRE_WALL_POLICY_V1 } from '../packages/rule-atoms/official-before-casualty-batch-v1.mjs';
import { OFFICIAL_FAQ_REACTION_POLICY_V13 } from '../packages/rule-atoms/official-faq-reaction-policy-v13.mjs';
import { inspectOfficialMultiModelCasualtySelectionV1 } from '../packages/rule-atoms/official-multi-model-casualty-resolution-kernel-v1.mjs';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../packages/source-data/official-firebat-source-v1.mjs';
import { createOfficialReleaseRosterStateV2, refreshOfficialReleaseRosterDerivedStateV2 }
  from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialSpecialUnitPieceV1 } from '../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const infestedDetonation=process.argv.includes('--infested-detonation');
const inputs=infestedDetonation?await compileWave4PvpDataCandidate(root,{includeBattlefieldAssets:true})
  :await loadWave4ReaverInputs(root,{includeScarabGeometry:true,includeTalDarimVariantGeometry:true});
const {state:base}=createWave4TurretRoundScene(inputs);
const directory=await fs.mkdtemp(path.join(root,'build/wave4-web/reaver/scarab-detonation-'));
const only=process.argv.find(arg=>arg.startsWith('--case='))?.slice(7);
const linkedTriggerPair=process.argv.includes('--linked-trigger-pair');
const linkedParent=linkedTriggerPair||process.argv.includes('--linked-parent');
const infestedCharge=infestedDetonation&&only==='solarite_scarab-explosive-charge';
if(infestedDetonation)assert.ok((!only||infestedCharge)&&!linkedParent);
else if(linkedTriggerPair)assert.equal(only,undefined);
else if(linkedParent)assert.equal(only,'phasing_scarab-proximity-detonation');
const variants=[
  {unit:'scarab',weapon:'Scarab Detonation',dice:12},
  {unit:'solarite_scarab',weapon:'Solarite Blast',dice:5,instant:true},
  {unit:'phasing_scarab',weapon:'Phase Blast',dice:6},
];
const cases=variants.flatMap(variant=>['proximity-detonation','explosive-charge'].map(trigger=>({...variant,trigger})));
cases.push({...variants[0],trigger:'proximity-detonation',outOfRange:true});
cases.push({...variants[0],trigger:'explosive-charge',failedCharge:true});
const roster=(sideKey,faction,card,unitInstanceId,unit,upgrades=[])=>({sideKey,scaleId:'Standard',mineralBudget:2000,
  factionRecordKey:'tactical_cards:'+faction,tacticalCardRecordKeys:['tactical_cards:'+card],
  units:[{unitInstanceId,recordKey:'army_units:'+unit,compositionKind:'small',upgrades}]});
function poolParameters(domain,state){
  if(!domain.parameterSchema.required.includes('casualtyModelIds'))return timingParameters(domain);
  const {targetPieceId,casualtyDomain}=state.pendingAction?.casualtyDomain?state.pendingAction:state.pendingOfficialAutomaticHits;
  const selectionContract=casualtyDomain.selectionContract,casualtyModelIds=[];
  while(casualtyModelIds.length<selectionContract.casualtyCount){
    const next=inspectOfficialMultiModelCasualtySelectionV1({targetPieceId,selectionContract,casualtyModelIds,complete:false});
    assert.ok(next.valid&&next.legalNextModelIds.length);
    casualtyModelIds.push(next.legalNextModelIds[0]);
  }
  return {casualtyModelIds};
}
const results=[];
for(const spec of cases){
  const id=spec.unit+'-'+spec.trigger+(spec.outOfRange?'-out-of-range':spec.failedCharge?'-failed':'');
  if(only&&id!==only)continue;
  if(linkedTriggerPair&&!['phasing_scarab-proximity-detonation','solarite_scarab-explosive-charge'].includes(id))continue;
  if(infestedDetonation&&!infestedCharge&&id!=='solarite_scarab-proximity-detonation')continue;
  const charge=spec.trigger==='explosive-charge';
  const triggerExpected=!spec.outOfRange&&!spec.failedCharge;
  const firstSide=charge?'player1':'player2';
  const recordKey='army_units:'+spec.unit;
  const definitionId='unit:'+spec.unit+'/'+spec.trigger+'-assault-phase@1';
  const weaponId='unit:'+spec.unit+'/'+spec.weapon.toLowerCase().replaceAll(' ','-')+'-combat-phase@1';
  const summonId='unit:reaver/'+spec.unit.replaceAll('_','-')+'-movement-phase@1';
  const summonIds=linkedParent?[summonId,'unit:reaver/limited-artificial-intelligence-any-phase@1']:[];
  const characteristicDefinitionIds=[definitionId,...(infestedDetonation?[OFFICIAL_INCINERATOR_GAUNTLETS_ID]:[])];
  const ids=[...characteristicDefinitionIds,weaponId,...summonIds,...(infestedDetonation?DETONATION_IDS:[])];
  const scope=createOfficialReleaseRosterStateV2({context:inputs.context,
    sourceDefinitionIds:ids,characteristicDefinitionIds,meleeWeaponDefinitionIds:[weaponId],
    additionalGeneratedUnitRecordKeys:[recordKey],includeAbilitySourcePhases:true,includeMelee:true,canonicalResourceTypes:true,
    ...(linkedParent?{unitLifecycleDefinitionIds:[summonId]}:{}),
    ...(infestedDetonation?{reactionDefinitionIds:DETONATION_IDS,includeBeforeCasualtyBatch:true,
      beforeCasualtyPolicyVersion:OFFICIAL_BEFORE_CASUALTY_FIRE_WALL_POLICY_V1.version}:{}),
    candidatesBySide:{player1:roster('player1','nerazim','gateway','reaver','reaver',linkedParent?[{upgradeName:spec.unit==='phasing_scarab'?'Phasing Scarab':'Solarite Scarab'}]:[]),
      player2:infestedDetonation?roster('player2','stukov_s_forces','healing_pathogen','enemy','infested_marine')
        :roster('player2','terran_armed_forces','armory','enemy','marauder')}});
  let state={...scope.state,board:structuredClone(base.board),engagementScale:base.engagementScale,
    armyBuildingEngagementScale:base.armyBuildingEngagementScale,officialModelGapTransitPolicy:base.officialModelGapTransitPolicy,
    officialMissionRuntimeDescriptor:base.officialMissionRuntimeDescriptor,supplyLossLedger:base.supplyLossLedger,
    ...(linkedParent?{officialMissionSupplyProfile:base.officialMissionSupplyProfile}:{}),
    ...(infestedDetonation?{officialFaqReactionPolicy:structuredClone(OFFICIAL_FAQ_REACTION_POLICY_V13),
      officialMissionRuntimeState:structuredClone(base.officialMissionRuntimeState)}:{}),
    round:1,phase:'assault',stage:'activation_phases',activeSideKey:firstSide,firstPlayerSideKey:firstSide,
    phaseFirstActorByRound:{'1:assault':{round:1,phase:'assault',chosenFirstActorSideKey:firstSide}},log:[]};
  const scarab=createOfficialSpecialUnitPieceV1(state,'player1',recordKey,'scarab');
  if(linkedParent)Object.assign(scarab,{isSummoned:true,summonParentPieceId:'reaver',summonSourceDefinitionId:summonId,
    summonedInRound:1,summonedInPhase:'movement'});
  state.pieces.push(scarab);
  const enemy=state.pieces.find(row=>row.id==='enemy'), y=12, x=20;
  const radii=(scarab.models[0].baseWidthInches+enemy.models[0].baseWidthInches)/2;
  const gap=spec.failedCharge?13:charge?2.5:spec.outOfRange?2.1:1.8;
  const positions={scarab:[x-radii-gap,y],enemy:[x,y],reaver:[8,28]};
  for(const piece of state.pieces){
    const [cx,cy]=positions[piece.id];
    Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
    for(const [i,model] of piece.models.entries())Object.assign(model,{isOnField:true,elevation:'ground_level',
      xInches:cx,yInches:cy+i*(model.baseWidthInches+0.05)});
  }
  if(infestedDetonation){
    bindWave4TokenBoard(inputs,state);
    const enemySpacing=enemy.models[0].baseWidthInches+0.05;
    const enemyFormation=[[0,0],[1,0],[0,-1],[1,-1],[0,1],[1,1]];
    assert.equal(enemy.models.length,enemyFormation.length);
    for(const [index,model] of enemy.models.entries()){
      const [dx,dy]=enemyFormation[index];
      Object.assign(model,{xInches:x+dx*enemySpacing,yInches:y+dy*enemySpacing});
    }
    for(const [piece,leaveWounds] of [[scarab,1],[enemy,0]]){
      const {hitPoints}=state.officialCombatProfileBundle.profiles.find(row=>row.recordKey===piece.officialUnitRecordKey);
      piece.damageMarker=piece.id==='scarab'?hitPoints-leaveWounds:hitPoints*(piece.currentModels-1);
      Object.assign(piece.models[0],{damage:piece.damageMarker,remainingWounds:leaveWounds});
    }
  }
  state=refreshOfficialReleaseRosterDerivedStateV2({context:inputs.context,state});
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-scarab-'+id});
  if(!charge||linkedParent)state.selectedRosterActivationWindow={schema:'starcraft_tmg_selected_roster_activation_window_v1',
    round:1,phase:'assault',sideKey:firstSide,pieceId:charge?'reaver':'enemy',stage:'after_action',trainingTruth:false};
  const caseDirectory=path.join(directory,id),roomId='wave4-'+id;
  const bound=await bindWave4TurretRoom({inputs,state,directory:caseDirectory,sourceDefinitionIds:ids,
    characteristicRuntimeDefinitionIds:characteristicDefinitionIds,runtimeOptions:{includeMelee:true,
      includeReleasePhaseControl:true,meleeWeaponDefinitionIds:[weaponId],
      ...(infestedDetonation?{includeRanged:true,includeHits:true,includeArmourChoices:true,includePrecisionChoices:true,
        includeFireWallMovement:true}:{}),
      ...(linkedParent?{includeScarabLinkedDefender:true}:{})},
    scenario:{kind:'wave4_scarab_detonation',declaredInitialPositions:true,
      ...(infestedDetonation?{declaredInitialDamageMarkers:true}:{}),fullMatchAdmission:false}});
  const {runtime}=bound,native=bound.open();
  let final;
  try{
    const credentials=await native.create(roomId,bound.authority);
    const current=()=>native.store.loadRoom(roomId);
    const menu=head=>runtime.enumerate(head.envelope.state,{matchBinding:head.envelope.matchBinding});
    async function action(actionType, parameters, side=firstSide){
      const head=await current();
      const domain=menu(head).parameterDomains.find(row=>row.actionType===actionType
        &&(actionType!=='charge'||row.pieceId==='scarab'));
      assert.ok(domain,id+':'+actionType);
      await native.commit({roomId,credential:credentials[side],operationKey:actionType,
        select:row=>row.domainId===domain.domainId,parameters:()=>parameters});
    }
    if(charge){
      if(linkedParent){
        await action('finish_activation',{});
        assert.deepEqual((await current()).envelope.state.pendingOfficialSummonedAction?.childPieceIds,['scarab']);
      }
      await action('charge',{leadingModelId:scarab.models[0].id,targets:[{unitId:'enemy',modelId:enemy.models[0].id}]});
      await action('resolve_charge',spec.failedCharge?{outcome:'failure',failureProof:{kind:'distance_shortfall'}}
        :{outcome:'success',path:[{xMilliInches:Math.round((x-radii)*1000),
        yMilliInches:y*1000,elevation:'ground',supportTerrainIds:[]}],placements:[]});
    } else await action('finish_activation',{});
    const opened=await current(), world=opened.envelope.state;
    if(linkedParent){
      if(charge)assert.equal(world.pendingOfficialSummonedAction?.purpose,'linked_activation');
      else assert.equal(world.pendingOfficialSummonedAction,undefined);
      assert.equal(world.pieces.find(row=>row.id==='scarab').summonParentPieceId,'reaver');
      assert.equal(world.pieces.find(row=>row.id==='reaver').isOnField,true);
    }
    const domain=menu(opened).parameterDomains.find(row=>row.actionType==='fight');
    assert.equal(Boolean(domain),triggerExpected);
    if(domain){
      assert.equal(menu(opened).releasePhaseControl,'blocked');
      assert.deepEqual(menu(opened).parameterDomains.map(row=>row.actionType),['fight']);
      const raw=domain.sourceDomain||domain;
      assert.equal(raw.constraints.scarabDetonation.definitionId,definitionId);
      assert.equal(raw.constraints.declineCloseRanksAttackDice,spec.dice);
      assert.equal(raw.constraints.enemyReactionAllowed,!spec.instant);
      assert.equal(world.phase,'assault');
      assert.equal(world.pieces.find(row=>row.id==='scarab').isOnField,true);
      const props=raw.parameterSchema.properties,choice=key=>props[key].enum.includes('enemy')?'enemy':props[key].enum[0];
      const parameters={closeRanksMode:'decline',allocations:[{targetUnitId:'enemy',dice:spec.dice}],
        surgeTargetUnitId:choice('surgeTargetUnitId'),criticalTargetUnitId:choice('criticalTargetUnitId')};
      assert.throws(()=>runtime.instantiate(world,domain,{...parameters,closeRanksMode:'move'}),/DIRECT_ATTACK_REQUIRED/);
      assert.throws(()=>runtime.instantiate(world,domain,{...parameters,allocations:[{targetUnitId:'reaver',dice:spec.dice}]}),/FIGHT_ALLOCATION_INVALID/);
      await action('fight',parameters,'player1');
      const rolling=await current();
      if(rolling.envelope.state.pendingOfficialMeleePoolChoice)assert.equal(rolling.envelope.state.pieces.find(row=>row.id==='scarab').isOnField,true);
      await completeWave3MeleePoolsV1({directory:caseDirectory,native,runtime,roomId,credentials,
        operationPrefix:'pools',selectPoolParameters:poolParameters});
    }
    if(infestedDetonation){
      const outstanding=state=>state.officialBeforeCasualtyContinuations?.length;
      assert.ok(outstanding((await current()).envelope.state),'Infested Marine should be able to react before the Scarab attack removes models');
      for(let step=0;step<16;step++){
        const head=await current(), state=head.envelope.state;
        if(!outstanding(state))break;
        const {parameterDomains,candidates}=menu(head);
        const next=parameterDomains.find(row=>row.effectKind==='before_casualty_detonation')??parameterDomains[0];
        const finite=candidates.filter(row=>row.isEnabled!==false);
        assert.ok(next||finite.length===1,JSON.stringify({step,revision:head.stateRevision,
          phase:state.phase,side:state.activeSideKey,stage:state.officialBeforeCasualtyContinuations.at(-1).stage,
          finite:finite.map(row=>row.actionType)}));
        await native.commit({roomId,credential:credentials[state.activeSideKey],operationKey:'detonation-'+head.stateRevision,
          ...(next?{select:row=>row.domainId===next.domainId,parameters:()=>poolParameters(next,state)}:{kind:'finite',select:()=>true})});
      }
      assert.ok(!outstanding((await current()).envelope.state));
    }
    final=await current();
    const settled=final.envelope.state;
    assert.equal(Boolean(settled.pieces.find(row=>row.id==='scarab').isRemoved),triggerExpected);
    assert.equal(settled.pendingOfficialScarabDetonation,undefined);
    assert.equal(settled.pendingOfficialSummonedAction,undefined);
    if(!spec.failedCharge){
      assert.equal(settled.selectedRosterActivationWindow,undefined);
      if(infestedCharge)assert.equal(settled.pieces.find(row=>row.id==='enemy').isDestroyed,true);
      assert.equal(settled.activeSideKey,charge&&!infestedCharge?'player2':'player1');
    }
  }finally{native.close();}
  const cold=bound.open({readOnly:true});
  try{
    await cold.restoreDependencies(roomId,bound.authority);
    const saved=await cold.store.loadReplayBundle(roomId);
    const journal=saved.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
    const events=journal.flatMap(receipt=>receipt.events), attack=events.findIndex(event=>event.type==='close_combat_attack');
    const removed=events.findIndex(event=>event.type==='scarab_detonation_source_removed');
    if(triggerExpected){
      assert.ok(attack>=0&&removed>attack);
      assert.equal(events[attack].weaponName,spec.weapon);
      assert.equal(events[removed].definitionId,definitionId);
      assert.equal(events[removed].opponentKillAttribution,false);
      assert.equal(events.filter(event=>event.type==='scarab_detonation_source_removed').length,1);
    }else assert.deepEqual([attack,removed],[-1,-1]);
    if(spec.failedCharge)assert.ok(events.some(event=>event.type==='charge_failed'));
    let infestedDetonationWitness;
    if(infestedDetonation){
      if(charge){
        const chargeEvents=events.filter(event=>event.type==='charge_succeeded'&&event.pieceId==='scarab');
        assert.equal(chargeEvents.length,1);
        const required=events.findIndex(event=>event.type==='scarab_detonation_attack_required'
          &&event.opportunities.some(row=>row.definitionId===definitionId));
        assert.ok(required>events.indexOf(chargeEvents[0])&&attack>required);
        assert.equal(events[removed].resumeSideKey,'player1');
      }
      const interrupted=events.findIndex(event=>event.type==='before_casualty_batch_interrupted'&&event.targetPieceId==='enemy');
      const reactionReceipt=journal.find(receipt=>receipt.events.some(event=>
        event.type==='reaction_ability_resolved'&&event.definitionId===DETONATION_IDS[0]));
      const reaction=events.indexOf(reactionReceipt?.events.find(event=>event.type==='reaction_ability_resolved'));
      const hits=events.findIndex(event=>event.type==='automatic_hits_damage'&&event.targetId==='scarab');
      assert.ok(interrupted>=0&&reaction>interrupted&&hits>reaction&&attack>hits);
      assert.equal(reactionReceipt.applyingSeatKey,'player2');
      const payment=reactionReceipt.events.find(event=>event.type==='reaction_resource_paid');
      assert.deepEqual([payment.resourceType,payment.resourceCost],['BM',1]);
      const attackEvent=events[attack],pending=events.find(event=>event.type==='melee_attack_roll_resolved_pending_defender_casualty');
      assert.deepEqual(attackEvent.casualtyModelIds,events[interrupted].modelIdsToBeDestroyed);
      assert.deepEqual(attackEvent.stages,pending.stages);
      assert.equal(attackEvent.casualtyDomainHash,pending.casualtyDomainHash);
      assert.equal(events[hits].sourceDefinitionId,DETONATION_IDS[0]);
      assert.deepEqual(events[hits].casualtyModelIds,[scarab.models[0].id]);
      assert.deepEqual(events.filter(event=>event.type==='supply_loss_recorded').map(event=>[event.unitId,event.supplyDelta]),[['enemy',2]]);
      assert.equal(events.filter(event=>event.type==='close_combat_attack').length,1);
      infestedDetonationWitness={definitionId:DETONATION_IDS[0],originalCasualtySelectionRetained:true,
        originalDiceRetained:true,scarabRemovedByReaction:true,completionAfterOriginalAttack:true,
        reactionRevision:reactionReceipt.postStateRevision,biomassPaid:payment.resourceCost,
        scarabPieceId:scarab.id,scarabModelId:scarab.models[0].id,weaponName:spec.weapon,
        targetPieceId:attackEvent.targetId,originalCasualtyModelIds:attackEvent.casualtyModelIds,
        originalResolutionHash:attackEvent.resolutionHash,targetSupplyLost:2};
    }
    const replay=cold.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
    assert.equal(replay.ok,true);
    assert.deepEqual(replay.envelope,final.envelope);
    results.push({id,definitionId,roomId,directoryRef:path.relative(root,caseDirectory),signedActions:journal.length,
      ...(linkedParent?{livingReaverParent:true,attackOutsideLinkedActivation:!charge}:{}),
      ...(infestedDetonationWitness?{infestedDetonationWitness}:{}),
      actualAttack:attack>=0,...(!infestedDetonation?{removedAfterSettlement:removed>attack}:{}),
      stateHash:final.envelope.stateHash,readOnlyColdReplay:true});
    console.log(JSON.stringify(results.at(-1)));
  }finally{cold.close();}
}
assert.ok(results.length);
const report=infestedCharge?path.join(root,'docs/development/wave4/evidence/scarab-infested-detonation-charge-native.public.json')
  :infestedDetonation?path.join(root,'docs/development/wave4/evidence/scarab-infested-detonation-native.public.json')
  :linkedTriggerPair?path.join(root,'docs/development/wave4/evidence/scarab-trigger-pair-linked-native.public.json')
  :linkedParent?path.join(root,'docs/development/wave4/evidence/scarab-proximity-linked-native.public.json')
  :only?path.join(directory,'result.public.json'):path.join(root,'docs/development/wave4/evidence/scarab-detonation.public.json');
await atomicWrite(report,
  JSON.stringify({schema:'starcraft_tmg_wave4_scarab_detonation_v1',status:'passed_scoped',
    ...(linkedTriggerPair?{linkedTriggerPair}:{}),...(infestedDetonation?{infestedDetonation}:{}),results,sourceHeldDefinitions:39,
    fullMatchAdmission:false,modelCalls:0,trainingTruth:false},null,2)+'\n');
