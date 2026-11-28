import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadWave4ReaverInputs} from './compile-wave4-reaver.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {createOfficialReleaseRosterStateV2} from '../packages/product-composition/official-release-roster-state-v2.mjs';
import {OFFICIAL_FAQ_REACTION_POLICY_V13} from '../packages/rule-atoms/official-faq-reaction-policy-v13.mjs';
import {OFFICIAL_PROXY_PYLON_DEFINITION_ID} from '../packages/rule-atoms/official-spawn-round-ability-lock-v1.mjs';
import {OFFICIAL_TAL_DARIM_PYLON_OVERWATCH_ID,OFFICIAL_TAL_DARIM_PYLON_WEAPON_ID}
  from '../packages/rule-atoms/official-overwatch-attack-policy-v1.mjs';
import {inspectOfficialAutoTurretOverwatchShotV1} from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inputs=await loadWave4ReaverInputs(root,{includeScarabGeometry:true,includeTalDarimVariantGeometry:true});
const read=async file=>JSON.parse(await fs.readFile(path.join(root,file),'utf8'));
const foundation=await read('docs/development/wave4/evidence/tal-darim-variants.public.json');
const base=(await read(foundation.directoryRef+'/authority.json')).state;
const proxy=OFFICIAL_PROXY_PYLON_DEFINITION_ID;
const watch=OFFICIAL_TAL_DARIM_PYLON_OVERWATCH_ID;
const weapon=OFFICIAL_TAL_DARIM_PYLON_WEAPON_ID;
const squadron='unit:slayer__stalker_/squadron-any-phase@1';
const structure='unit:tal_darim_pylon/structure-any-phase@1';
const ids=[proxy,watch,weapon,squadron,structure];
const unit=(unitInstanceId,key,compositionKind='small')=>({unitInstanceId,recordKey:'army_units:'+key,compositionKind,upgrades:[]});
const built=createOfficialReleaseRosterStateV2({
  context:inputs.context,sourceDefinitionIds:ids,characteristicDefinitionIds:[squadron],
  unitLifecycleDefinitionIds:[proxy],structureDefinitionIds:[structure],reactionDefinitionIds:[watch],
  includeAbilitySourcePhases:true,includeMelee:true,canonicalResourceTypes:true,
  candidatesBySide:{
    player1:{sideKey:'player1',scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:tal_darim',
      tacticalCardRecordKeys:['tactical_cards:forge'],units:[unit('slayer','slayer__stalker_','large'),unit('core','zealot')]},
    player2:{sideKey:'player2',scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:terran_armed_forces',
      tacticalCardRecordKeys:['tactical_cards:armory'],units:[unit('enemy','marine')]},
  },
});
const retainedFields=['round','firstPassSideByPhase','scores','gameOver','terminal','engagementScale','armyBuildingEngagementScale','board',
  'officialModelGapTransitPolicy','officialMissionRuntimeDescriptor','officialMissionSupplyProfile','supplyLossLedger',
  'officialMissionRuntimeState','officialMissionDeploymentDraftDataBundle','officialMissionEffectCatalogue','phase','stage','activeSideKey',
  'firstPlayerSideKey','phaseFirstActorByRound','log'];
const state={...Object.fromEntries(retainedFields.map(key=>[key,base[key]])),...built.state,
  officialFaqReactionPolicy:structuredClone(OFFICIAL_FAQ_REACTION_POLICY_V13),officialTurretActivationEndOwner:'overwatch_v1'};
const pieceFacts=['isOnField','isInReserves','deploymentStatus','leadingModelId','inCoherency','coherencyStatus'];
for(const piece of state.pieces){
  const original=base.pieces.find(prior=>prior.id===piece.id);
  for(const key of pieceFacts)piece[key]=structuredClone(original[key]);
  for(const model of piece.models){
    const prior=original.models.find(row=>row.id===model.id);
    for(const key of ['isOnField','xInches','yInches','elevation'])model[key]=prior[key];
  }
}
const prefix=path.join(root,'build/wave4-web/tal-darim-variants/overwatch-');
const resume=process.argv.find(arg=>arg.startsWith('--resume='))?.slice(9);
const directory=resume?path.resolve(root,resume):await fs.mkdtemp(prefix);
assert.ok(directory.startsWith(prefix));
const roomId='wave4-tal-darim-pylon-overwatch';
const bound=await bindWave4TurretRoom({inputs,state,directory,sourceDefinitionIds:ids,characteristicRuntimeDefinitionIds:[squadron],
  roundDefinitionIds:ids,roundControl:true,runtimeOptions:{includeRanged:true,includeMelee:true,includeReleasePhaseControl:true,
    includeArmourChoices:true,includePrecisionChoices:true,weaponDefinitionIds:[weapon]},
  scenario:{kind:'wave4_tal_darim_pylon_overwatch',engineeringVariantGeometry:true,fullMatchAdmission:false}});
console.log(JSON.stringify({directoryRef:path.relative(root,directory)}));
const acceptedReceipts=bundle=>bundle.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
const pylonPiece=world=>world.pieces.find(piece=>piece.officialUnitRecordKey==='army_units:tal_darim_pylon');
function movementParameters(world,deltaMilliInches){
  const actor=world.pieces.find(piece=>piece.id==='enemy');
  const leader=actor.models[0];
  const toPoint=model=>({xMilliInches:Math.round(model.xInches*1000)+deltaMilliInches,yMilliInches:Math.round(model.yInches*1000),
    elevation:'ground',supportTerrainIds:[]});
  return {leadingModelId:leader.id,path:[toPoint(leader)],placements:actor.models.slice(1).map(model=>({modelId:model.id,...toPoint(model),rotationDegrees:0}))};
}
let native=bound.open(),final;
try{
  const seats=await native.create(roomId,bound.authority);
  for(let step=0;step<75;step++){
    const head=await native.store.loadRoom(roomId);
    const world=head.envelope.state;
    if(world.round===3&&world.phase==='movement')break;
    const menu=bound.runtime.enumerate(world,{matchBinding:head.envelope.matchBinding});
    const pending=world.pendingOfficialAutoTurretOverwatch;
    let domain,parameters,finite;
    if(pending?.stage==='reaction'){
      domain=menu.parameterDomains.find(row=>row.definitionId===watch)
        ||menu.parameterDomains.find(row=>row.actionType==='pass_reaction_family_window');
    }else if(pending?.stage==='attack'){
      domain=menu.parameterDomains.find(row=>row.actionType==='ranged_attack'&&row.pieceId===pylonPiece(world).id);
      if(domain)parameters={targetUnitId:'enemy'};
    }
    if(!domain&&!pending&&world.round===1&&!pylonPiece(world)){
      domain=menu.parameterDomains.find(row=>row.definitionId===proxy&&row.pieceId==='slayer');
      if(domain)parameters={activeUnitId:'slayer',paymentCardInstanceIds:[],coordinate:{xMilliInches:20000,yMilliInches:17000}};
    }
    if(!domain&&!pending&&world.activeSideKey==='player2'&&['movement','assault'].includes(world.phase)){
      const actionType=world.phase==='movement'?'move':'run';
      domain=menu.parameterDomains.find(row=>row.actionType===actionType&&row.pieceId==='enemy');
      if(domain)parameters=movementParameters(world,world.round===1&&world.phase==='movement'?-4000:-750);
    }
    if(!domain)domain=menu.parameterDomains.find(row=>row.parameterKind?.includes('casualty'))
      ||menu.parameterDomains.find(row=>row.actionType==='finish_activation');
    if(!domain)finite=menu.candidates.find(row=>row.actionType==='choose_first_actor'&&row.sourceAction.chosenFirstActorSideKey==='player1')
      ||menu.candidates.find(row=>row.actionType==='finish_ranged_attack_sequence')
      ||menu.candidates.find(row=>row.actionType==='pass')||menu.candidates[0];
    if(!domain&&!finite)domain=menu.parameterDomains[0];
    const action=domain||finite;
    assert.ok(action,'TAL_DARIM_OVERWATCH_SUCCESSOR_REQUIRED');
    const finishingEnemy=world.phase==='assault'&&action.actionType==='finish_activation'&&action.pieceId==='enemy';
    if(finishingEnemy&&world.round===1){
      assert.equal(inspectOfficialAutoTurretOverwatchShotV1(world,{sourcePieceId:pylonPiece(world).id,targetPieceId:'enemy'}).ruleCode,
        'SPAWN_ROUND_ABILITY_LOCKED');
    }
    const accepted=await native.commit({roomId,credential:seats[action.sideKey||world.activeSideKey],
      operationKey:'step-'+head.stateRevision,...(domain?{select:row=>row.domainId===domain.domainId,parameters:()=>parameters||timingParameters(domain)}
        :{kind:'finite',select:row=>row.action.actionType===finite.actionType
          &&(finite.actionType!=='choose_first_actor'||row.action.sourceAction.chosenFirstActorSideKey==='player1')})});
    assert.equal(accepted.idempotentReplayVerified,true);
    if(finishingEnemy){
      const after=(await native.store.loadRoom(roomId)).envelope.state;
      assert.equal(Boolean(after.pendingOfficialAutoTurretOverwatch),world.round===2);
    }
    console.log(JSON.stringify({revision:head.stateRevision+1,round:world.round,phase:world.phase,actionType:action.actionType,definitionId:action.definitionId||null}));
  }
  final=await native.store.loadRoom(roomId);
  const world=final.envelope.state;
  assert.equal(world.round,3);
  assert.equal(world.phase,'movement');
  assert.ok(!world.pendingOfficialAutoTurretOverwatch);
  const history=world.officialTalDarimPylonOverwatchHistory;
  assert.equal(history.length,1);
  assert.equal(history[0].outcome,'ranged_attack_completed');
}finally{native.close();}
native=bound.open({readOnly:true});
try{
  await native.restoreDependencies(roomId,bound.authority);
  const saved=await native.store.loadReplayBundle(roomId);
  const journal=acceptedReceipts(saved);
  const replay=native.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
  assert.equal(replay.ok,true);
  assert.deepEqual(replay.envelope,final.envelope);
  const events=journal.flatMap(row=>row.events);
  const shot=events.find(event=>event.type==='ranged_attack'&&event.weaponName==='Overcharged Pylon');
  assert.ok(shot&&shot.targetId==='enemy');
  assert.equal(events.filter(event=>event.type==='tal_darim_pylon_overwatch_completed').length,1);
  await atomicWrite(path.join(root,'docs/development/wave4/evidence/tal-darim-pylon-overwatch.public.json'),JSON.stringify({
    schema:'starcraft_tmg_wave4_tal_darim_pylon_overwatch_v1',status:'passed_scoped',roomId,directoryRef:path.relative(root,directory),
    definitionIds:[watch,weapon],signedActions:journal.length,readOnlyColdReplay:true,stateHash:final.envelope.stateHash,
    spawnRoundSuppressionVerified:true,followingRoundAttackAndResumeVerified:true,fullNativeRounds:2,newCompleteAtoms:0,
    sourceHeldDefinitions:39,fullMatchAdmission:false,modelCalls:0,trainingTruth:false,
  },null,2)+'\n');
}finally{native.close();}
