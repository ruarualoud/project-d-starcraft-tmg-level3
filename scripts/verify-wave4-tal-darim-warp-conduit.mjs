import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadWave4ReaverInputs} from './compile-wave4-reaver.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {createOfficialReleaseRosterStateV2} from '../packages/product-composition/official-release-roster-state-v2.mjs';
import {OFFICIAL_PROXY_PYLON_DEFINITION_ID as proxy} from '../packages/rule-atoms/official-spawn-round-ability-lock-v1.mjs';
import {OFFICIAL_TAL_DARIM_PYLON_WARP_CONDUIT_DEFINITION_ID as conduit,
  resolveOfficialCurrentPylonEntrySourcesV1} from '../packages/product-composition/official-battlefield-asset-family-adapter-v1.mjs';
import {resolveOfficialSelectedRosterDeployStartV1} from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inputs=await loadWave4ReaverInputs(root,{includeScarabGeometry:true,includeTalDarimVariantGeometry:true});
const read=async ref=>JSON.parse(await fs.readFile(path.join(root,ref),'utf8'));
const foundation=await read('docs/development/wave4/evidence/tal-darim-variants.public.json');
const base=(await read(foundation.directoryRef+'/authority.json')).state;
const squadron='unit:slayer__stalker_/squadron-any-phase@1';
const structure='unit:tal_darim_pylon/structure-any-phase@1';
const ids=[proxy,structure,squadron,conduit];
const unit=(unitInstanceId,key,compositionKind='small')=>({unitInstanceId,recordKey:'army_units:'+key,compositionKind,upgrades:[]});
const {state:rosterState}=createOfficialReleaseRosterStateV2({
  context:inputs.context,sourceDefinitionIds:ids,characteristicDefinitionIds:[squadron],
  unitLifecycleDefinitionIds:[proxy],structureDefinitionIds:[structure],battlefieldModifierDefinitionIds:[conduit],
  includeAbilitySourcePhases:true,includeMelee:true,canonicalResourceTypes:true,
  candidatesBySide:{
    player1:{sideKey:'player1',scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:tal_darim',
      tacticalCardRecordKeys:['tactical_cards:forge'],units:[unit('slayer','slayer__stalker_','large'),
        unit('reserve','zealot'),unit('spare','zealot')]},
    player2:{sideKey:'player2',scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:terran_armed_forces',
      tacticalCardRecordKeys:['tactical_cards:armory'],units:[unit('enemy','marine')]},
  },
});
const roundFields=['round','phase','stage','activeSideKey','firstPlayerSideKey','phaseFirstActorByRound','firstPassSideByPhase','scores',
  'gameOver','terminal','engagementScale','armyBuildingEngagementScale','board','officialModelGapTransitPolicy',
  'officialMissionRuntimeDescriptor','officialMissionSupplyProfile','supplyLossLedger','officialMissionRuntimeState',
  'officialMissionDeploymentDraftDataBundle','officialMissionEffectCatalogue','log'];
const state={...Object.fromEntries(roundFields.map(key=>[key,base[key]])),...rosterState,
  officialDeploymentGeometryBinding:inputs.seed.state.officialDeploymentGeometryBinding};
for(const piece of state.pieces){
  const original=base.pieces.find(prior=>prior.id===piece.id);
  if(!original)continue;
  for(const key of ['isOnField','isInReserves','deploymentStatus','leadingModelId','inCoherency','coherencyStatus'])piece[key]=original[key];
  for(const model of piece.models){
    const prior=original.models.find(row=>row.id===model.id);
    for(const key of ['isOnField','xInches','yInches','elevation'])model[key]=prior[key];
  }
}
const prefix=path.join(root,'build/wave4-web/tal-darim-variants/warp-conduit-');
const resume=process.argv.find(arg=>arg.startsWith('--resume='))?.slice(9);
const directory=resume?path.resolve(root,resume):await fs.mkdtemp(prefix);
assert.ok(directory.startsWith(prefix));
const roomId='wave4-tal-darim-warp-conduit';
const bound=await bindWave4TurretRoom({inputs,state,directory,sourceDefinitionIds:ids,characteristicRuntimeDefinitionIds:[squadron],
  roundDefinitionIds:ids,roundControl:true,runtimeOptions:{includeRanged:true,includeMelee:true,includeReleasePhaseControl:true},
  scenario:{kind:'wave4_tal_darim_warp_conduit',engineeringVariantGeometry:true,fullMatchAdmission:false}});
console.log(JSON.stringify({directoryRef:path.relative(root,directory)}));

function reserveParameters(world,domain,entry){
  const piece=world.pieces.find(row=>row.id===domain.pieceId);
  const leadingModelId=piece.models[0].id;
  let raw=domain;
  while(raw.sourceDomain)raw=raw.sourceDomain;
  const profile=raw.constraints.modelProfiles.find(row=>row.modelId===leadingModelId);
  const start=resolveOfficialSelectedRosterDeployStartV1(raw,entry,0,profile);
  const end={...start,xMilliInches:start.xMilliInches+1600};
  const spacing=profile.baseWidthMilliInches+50;
  return {leadingModelId,entrySegmentId:entry.segmentId,entryAlongEdgeMilliInches:0,path:[end],
    placements:piece.models.slice(1).map((model,index)=>({modelId:model.id,...end,
      xMilliInches:end.xMilliInches+Math.round(index*spacing/2),
      yMilliInches:end.yMilliInches+(index===0?-spacing:spacing),rotationDegrees:0}))};
}

const native=bound.open();
let final;
try{
  const seats=await native.create(roomId,bound.authority);
  for(let step=0;step<65;step++){
    const head=await native.store.loadRoom(roomId);
    const world=head.envelope.state;
    if(world.round===3&&world.phase==='movement')break;
    const menu=bound.runtime.enumerate(world,{matchBinding:head.envelope.matchBinding});
    const pylon=world.pieces.find(row=>row.officialUnitRecordKey==='army_units:tal_darim_pylon');
    let domain,parameters,finite;
    if(world.phase==='movement'&&world.activeSideKey==='player1'){
      const entries=resolveOfficialCurrentPylonEntrySourcesV1(world,'player1');
      if(world.round===1&&!pylon){
        domain=menu.parameterDomains.find(row=>row.definitionId===proxy&&row.pieceId==='slayer');
        if(domain)parameters={activeUnitId:'slayer',paymentCardInstanceIds:[],coordinate:{xMilliInches:20000,yMilliInches:17000}};
      }else if(world.round===1){
        assert.equal(entries.length,0,'PROXY_PYLON_SPAWN_ROUND_LOCK');
      }else if(world.round===2&&world.pieces.find(row=>row.id==='reserve').isInReserves){
        assert.deepEqual(entries.map(row=>row.piece.id),[pylon.id]);
        domain=menu.parameterDomains.find(row=>row.actionType==='deploy'&&row.pieceId==='reserve');
        if(domain){
          let raw=domain;
          while(raw.sourceDomain)raw=raw.sourceDomain;
          const entry=raw.constraints.entrySegments.find(row=>row.sourcePieceId===pylon.id);
          assert.equal(entry.definitionId,conduit);
          assert.equal(entry.radiusMilliInches,1575);
          parameters=reserveParameters(world,domain,entry);
          assert.throws(()=>bound.runtime.instantiate(world,domain,{...parameters,entryAlongEdgeMilliInches:entry.maximumAlongEdgeMilliInches+1}),
            /SELECTED_SPATIAL_ENTRY_POINT_INVALID/);
        }
      }else if(world.round===2){
        assert.equal(entries.length,0,'WARP_CONDUIT_ONCE_PER_ROUND');
      }
    }
    if(!domain)domain=menu.parameterDomains.find(row=>row.actionType==='finish_activation');
    if(!domain)finite=menu.candidates.find(row=>row.actionType==='choose_first_actor'&&row.sourceAction.chosenFirstActorSideKey==='player1')
      ||menu.candidates.find(row=>row.actionType==='pass')||menu.candidates[0];
    if(!domain&&!finite)domain=menu.parameterDomains[0];
    const action=domain||finite;
    assert.ok(action,'WARP_CONDUIT_NATIVE_SUCCESSOR_REQUIRED');
    const accepted=await native.commit({roomId,credential:seats[action.sideKey||world.activeSideKey],operationKey:'step-'+head.stateRevision,
      ...(domain?{select:row=>row.domainId===domain.domainId,parameters:()=>parameters||timingParameters(domain)}
        :{kind:'finite',select:row=>row.action.actionType===finite.actionType
          &&(finite.actionType!=='choose_first_actor'||row.action.sourceAction.chosenFirstActorSideKey==='player1')})});
    assert.equal(accepted.idempotentReplayVerified,true);
    if(action.actionType==='deploy'){
      const after=(await native.store.loadRoom(roomId)).envelope.state;
      assert.equal(after.pieces.find(row=>row.id==='reserve').isOnField,true);
      assert.equal(after.pieces.find(row=>row.id==='reserve').activatedPhases.movement,true);
      assert.equal(after.activeSideKey,'player2');
      assert.ok(!after.selectedRosterActivationWindow);
      assert.equal(resolveOfficialCurrentPylonEntrySourcesV1({...after,activeSideKey:'player1'},'player1').length,0);
    }
    console.log(JSON.stringify({revision:head.stateRevision+1,round:world.round,phase:world.phase,actionType:action.actionType}));
  }
  final=await native.store.loadRoom(roomId);
  assert.equal(final.envelope.state.round,3);
  assert.equal(final.envelope.state.phase,'movement');
}finally{native.close();}

const cold=bound.open({readOnly:true});
try{
  await cold.restoreDependencies(roomId,bound.authority);
  const saved=await cold.store.loadReplayBundle(roomId);
  const journal=saved.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
  const replay=cold.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
  assert.equal(replay.ok,true);
  assert.deepEqual(replay.envelope,final.envelope);
  const deployments=journal.flatMap(row=>row.events).filter(event=>event.entrySource?.definitionId===conduit);
  assert.equal(deployments.length,1);
  assert.equal(deployments[0].entrySource.endsActivation,true);
  assert.equal(journal.flatMap(row=>row.events).filter(event=>event.type==='unit_activation_finished'
    &&event.reason==='pylon_warp_conduit'&&event.pieceId==='reserve').length,1);
  await atomicWrite(path.join(root,'docs/development/wave4/evidence/tal-darim-warp-conduit.public.json'),JSON.stringify({
    schema:'starcraft_tmg_wave4_tal_darim_warp_conduit_v1',status:'passed_scoped',roomId,directoryRef:path.relative(root,directory),
    definitionId:conduit,signedActions:journal.length,readOnlyColdReplay:true,stateHash:final.envelope.stateHash,
    spawnRoundSuppressionVerified:true,entrySource:deployments[0].entrySource,spentSourceRejected:true,
    fullNativeRounds:2,newCompleteAtoms:0,sourceHeldDefinitions:39,fullMatchAdmission:false,modelCalls:0,trainingTruth:false,
  },null,2)+'\n');
}finally{cold.close();}
