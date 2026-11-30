import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadWave4ReaverInputs} from './compile-wave4-reaver.mjs';
import {createWave4TurretRoundScene} from './support/wave4-turret-round-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {createOfficialReleaseRosterStateV2} from '../packages/product-composition/official-release-roster-state-v2.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4ReaverInputs(root);
const indomitable = 'unit:reaver/indomitable-assault-phase@1';
const large = 'unit:reaver/large-any-phase@1';
const crawl = 'unit:reaver/crawl-over-combat-phase@1';
const rifle = 'unit:marine/c-14-rifle-assault-phase@1';
const ids = [indomitable,large,crawl,rifle];
const unit = (unitInstanceId,key) => ({unitInstanceId,recordKey:'army_units:'+key,compositionKind:'small',upgrades:[]});
const built = createOfficialReleaseRosterStateV2({
  context:inputs.context,sourceDefinitionIds:ids,characteristicDefinitionIds:[indomitable,large],
  includeMelee:true,includeAbilitySourcePhases:true,includeCharacteristicConsumers:true,canonicalResourceTypes:true,
  candidatesBySide:{
    player1:{sideKey:'player1',scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:nerazim',
      tacticalCardRecordKeys:['tactical_cards:gateway'],units:[unit('reaver','reaver'),unit('core','zealot')]},
    player2:{sideKey:'player2',scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:terran_armed_forces',
      tacticalCardRecordKeys:['tactical_cards:armory'],units:[unit('shooter','marine'),unit('blocker','marine')]},
  },
});
const {state: template} = createWave4TurretRoundScene(inputs);
const roundFields = ['round','firstPassSideByPhase','scores','gameOver','terminal','engagementScale','armyBuildingEngagementScale','board',
  'officialModelGapTransitPolicy','officialMissionRuntimeDescriptor','officialMissionSupplyProfile','supplyLossLedger',
  'officialMissionRuntimeState','officialMissionDeploymentDraftDataBundle','officialMissionEffectCatalogue'];
const state = {...Object.fromEntries(roundFields.map(key=>[key,structuredClone(template[key])])),...built.state,
  phase:'start_of_round',stage:'mission_start_of_round',activeSideKey:'player1',firstPlayerSideKey:'player1',phaseFirstActorByRound:{},log:[]};
const positions = {reaver:[12,12],core:[7,25],shooter:[12,21],blocker:[16.25,12]};
for (const piece of state.pieces) {
  const [x,y] = positions[piece.id];
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
  piece.models.forEach((model,index)=>{
    const spacing = model.baseWidthInches + 0.05;
    const slot = piece.models.length===6 ? [1,0,2,3,4,5][index] : index;
    const triangle = piece.models.length===3;
    const dx = triangle&&index===2 ? spacing/2 : slot%3*spacing;
    const dy = triangle&&index===2 ? spacing*Math.sqrt(3)/2 : Math.floor(slot/3)*spacing;
    Object.assign(model,{isOnField:true,elevation:'ground_level',xInches:x+dx,yInches:y+dy});
  });
}
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-reaver-combat'});
const roomId = 'wave4-reaver-combat';
const runPrefix = path.join(root,'build/wave4-web/reaver/combat-');
const resume = process.argv.find(arg=>arg.startsWith('--resume='))?.slice(9);
const directory = resume ? path.resolve(root,resume) : await fs.mkdtemp(runPrefix);
assert.ok(directory.startsWith(runPrefix));
console.log(JSON.stringify({directoryRef:path.relative(root,directory)}));
const bound = await bindWave4TurretRoom({inputs,state,directory,sourceDefinitionIds:ids,
  characteristicRuntimeDefinitionIds:[indomitable,large],roundDefinitionIds:ids,roundControl:true,
  runtimeOptions:{includeRanged:true,includeMelee:true,includePrecisionChoices:true,includeArmourChoices:true,includeReleasePhaseControl:true,
    weaponDefinitionIds:[rifle],meleeWeaponDefinitionIds:[crawl]},
  scenario:{kind:'wave4_reaver_combat',declaredEngineeringPositions:true,fullMatchAdmission:false}});
const nativeAction = item => {
  while (item?.sourceAction || item?.attackAction) item = item.sourceAction || item.attackAction;
  return item;
};
const acceptedReceipts = bundle => bundle.privateJournal.filter(row=>row.payload.type==='accepted_transition')
  .map(row=>row.payload.payload.receipt);
function fightParameters(domain,target) {
  let raw=domain;
  while (raw.sourceDomain) raw=raw.sourceDomain;
  const props=raw.parameterSchema.properties;
  const defender=target||raw.constraints.targetUnitIds[0];
  return {closeRanksMode:'decline',allocations:[{targetUnitId:defender,dice:raw.constraints.declineCloseRanksAttackDice}],
    surgeTargetUnitId:props.surgeTargetUnitId.enum[0],criticalTargetUnitId:props.criticalTargetUnitId.enum[0]};
}
let native = bound.open(), final;
try {
  const seats = await native.create(roomId,bound.authority);
  const signed = acceptedReceipts(await native.store.loadReplayBundle(roomId));
  let shot = signed.some(row=>{
    const action=nativeAction(row.action);
    return action?.pieceId==='shooter'&&action.actionType==='ranged_attack';
  });
  let fought = signed.some(row=>{
    const action=nativeAction(row.action);
    return action?.pieceId==='reaver'&&action.actionType==='fight';
  });
  for (let step=0;step<48;step++) {
    const head = await native.store.loadRoom(roomId);
    const world = head.envelope.state;
    if (world.round===2 && world.phase==='movement') break;
    const menu = bound.runtime.enumerate(world,{matchBinding:head.envelope.matchBinding});
    let domain, parameters, finite;
    const first = world.phase==='assault' ? 'player2' : 'player1';
    finite = menu.candidates.find(row=>row.actionType==='choose_first_actor'&&row.sourceAction.chosenFirstActorSideKey===first);
    if (!finite && !shot && world.phase==='assault' && world.activeSideKey==='player2') {
      domain = menu.parameterDomains.find(row=>row.actionType==='ranged_attack'&&row.pieceId==='shooter');
      assert.ok(domain,'REAVER_INDOMITABLE_SHOT_DOMAIN_REQUIRED');
      parameters = {targetUnitId:'reaver'};
      const preview = nativeAction(bound.runtime.instantiate(world,domain,parameters).action);
      assert.deepEqual(preview.rangedPlan.indomitableCrossEngagement,{sourcePieceId:'reaver',sourceDefinitionId:indomitable,
        direction:'unengaged_enemy_attacks_engaged_source',defenderGainsEvadeEligibility:true});
    }
    if (!finite && !fought && world.phase==='combat' && world.activeSideKey==='player1') {
      domain = menu.parameterDomains.find(row=>row.actionType==='fight'&&row.pieceId==='reaver');
      assert.ok(domain,'REAVER_CRAWL_OVER_FIGHT_DOMAIN_REQUIRED');
      parameters = fightParameters(domain,'blocker');
      assert.equal(parameters.allocations[0].dice,2);
    }
    if (!finite && !domain) {
      domain = menu.parameterDomains.find(row=>row.parameterKind?.includes('casualty'))
        || menu.parameterDomains.find(row=>row.actionType==='finish_activation');
      finite = !domain && (menu.candidates.find(row=>row.actionType==='finish_ranged_attack_sequence')
        || menu.candidates.find(row=>row.actionType==='pass') || menu.candidates[0]);
      domain ||= !finite && menu.parameterDomains[0];
      if (domain?.actionType==='fight') parameters=fightParameters(domain);
    }
    const choice = domain || finite;
    assert.ok(choice,'REAVER_COMBAT_NATIVE_SUCCESSOR_REQUIRED');
    const accepted = await native.commit({roomId,credential:seats[choice.sideKey || world.activeSideKey],
      operationKey:'step-'+head.stateRevision,...(domain ? {select:row=>row.domainId===domain.domainId,
        parameters:()=>parameters||timingParameters(domain)} : {kind:'finite',select:row=>row.action.actionType===finite.actionType
          && (finite.actionType!=='choose_first_actor'||row.action.sourceAction.chosenFirstActorSideKey===first)})});
    assert.equal(accepted.idempotentReplayVerified,true);
    if (choice.pieceId==='shooter'&&choice.actionType==='ranged_attack') shot=true;
    if (choice.pieceId==='reaver'&&choice.actionType==='fight') fought=true;
    console.log(JSON.stringify({revision:head.stateRevision+1,action:choice.actionType,phase:world.phase}));
  }
  final = await native.store.loadRoom(roomId);
  assert.ok(shot&&fought);
  assert.equal(final.envelope.state.round,2);
  assert.equal(final.envelope.state.phase,'movement');
  assert.equal(final.envelope.state.officialMissionRuntimeState.scoringHistory.length,1);
} finally {native.close();}
native = bound.open({readOnly:true});
try {
  await native.restoreDependencies(roomId,bound.authority);
  const cold = await native.store.loadReplayBundle(roomId);
  const journal = acceptedReceipts(cold);
  const replay = native.engine.replay({initialEnvelope:cold.initialEnvelope,journal});
  assert.equal(replay.ok,true);
  assert.deepEqual(replay.envelope,final.envelope);
  const riflePlan=journal.map(row=>nativeAction(row.action)).find(action=>action?.actionType==='ranged_attack'&&action.pieceId==='shooter')?.rangedPlan;
  assert.equal(riflePlan?.indomitableCrossEngagement.sourceDefinitionId,indomitable);
  assert.ok(journal.flatMap(row=>row.events).some(event=>event.type==='close_combat_attack'&&event.pieceId==='reaver'&&event.weaponName==='Crawl Over'));
  const actionTypes = journal.map(row=>row.action.actionType);
  await atomicWrite(path.join(root,'docs/development/wave4/evidence/reaver-combat.public.json'),JSON.stringify({
    schema:'starcraft_tmg_wave4_reaver_combat_v1',status:'passed_scoped',roomId,directoryRef:path.relative(root,directory),
    signedActions:journal.length,stateHash:final.envelope.stateHash,definitionIds:[indomitable,crawl],actionTypes,
    fullNativeRound:true,inboundIndomitableVerified:true,crawlOverNativeVerified:true,readOnlyColdReplay:true,
    sourceHeldDefinitions:39,newCompleteAtoms:0,fullMatchAdmission:false,modelCalls:0,trainingTruth:false,
  },null,2)+'\n');
} finally {native.close();}
