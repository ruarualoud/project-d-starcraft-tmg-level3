import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadWave4ReaverInputs} from './compile-wave4-reaver.mjs';
import {createWave4TurretRoundScene} from './support/wave4-turret-round-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {bindWave4TokenBoard} from './support/wave4-token-board-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {createOfficialReleaseRosterStateV2} from '../packages/product-composition/official-release-roster-state-v2.mjs';
import {OFFICIAL_REAVER_SHUTTLE_DEFINITION_ID as definitionId,createOfficialCreepCardComponentAdapterV2}
  from '../packages/product-composition/official-battlefield-asset-family-adapter-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inputs=await loadWave4ReaverInputs(root);
const {state:base}=createWave4TurretRoundScene(inputs);
const unit=(unitInstanceId,key,upgrades=[])=>({unitInstanceId,recordKey:'army_units:'+key,compositionKind:'small',upgrades});
const {state:built}=createOfficialReleaseRosterStateV2({context:inputs.context,sourceDefinitionIds:[definitionId],
  battlefieldModifierDefinitionIds:[definitionId],includeAbilitySourcePhases:true,includeMelee:true,canonicalResourceTypes:true,
  candidatesBySide:{
    player1:{sideKey:'player1',scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:nerazim',
      tacticalCardRecordKeys:['tactical_cards:gateway'],units:[unit('reaver','reaver',[{upgradeName:'Shuttle'}]),
        unit('core','zeratul'),unit('other-reserve','zealot')]},
    player2:{sideKey:'player2',scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:terran_armed_forces',
      tacticalCardRecordKeys:['tactical_cards:armory'],units:[unit('enemy','marine')]},
  },
});
const fields=['round','firstPassSideByPhase','scores','gameOver','terminal','engagementScale','armyBuildingEngagementScale','board',
  'officialModelGapTransitPolicy','officialMissionRuntimeDescriptor','officialMissionSupplyProfile','supplyLossLedger',
  'officialMissionRuntimeState','officialMissionDeploymentDraftDataBundle','officialMissionEffectCatalogue'];
const state={...Object.fromEntries(fields.map(key=>[key,structuredClone(base[key])])),...built,
  phase:'start_of_round',stage:'mission_start_of_round',activeSideKey:'player1',firstPlayerSideKey:'player1',phaseFirstActorByRound:{},log:[]};
for(const piece of state.pieces){
  const x=piece.id==='enemy'?37:10,y=piece.id==='enemy'?17:25;
  if(!['core','enemy'].includes(piece.id))continue;
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
  for(const [index,model] of piece.models.entries()){
    const slot=piece.models.length===6?[1,0,2,3,4,5][index]:index;
    const spacing=model.baseWidthInches+0.05;
    const triangle=piece.models.length===3;
    Object.assign(model,{isOnField:true,elevation:'ground_level',xInches:x+(triangle&&index===2?spacing/2:slot%3*spacing),
      yInches:y+(triangle&&index===2?spacing*Math.sqrt(3)/2:Math.floor(slot/3)*spacing)});
  }
}
state.reserveManifestBySide=Object.fromEntries(['player1','player2'].map(side=>[side,state.pieces.filter(p=>p.sideKey===side)
  .map(p=>({pieceId:p.id,currentSupply:p.currentSupply,deploymentStatus:p.deploymentStatus,selectedUpgradeNames:p.selectedUpgradeNames}))]));
bindWave4TokenBoard(inputs,state);
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-reaver-shuttle'});
state.officialEngineeringBeaconRoundEnd=state.officialBattlefieldAssetFamilySourceBundle.bundleHash;
const adapter=createOfficialCreepCardComponentAdapterV2(state.officialBattlefieldAssetFamilySourceBundle);
const prefix=path.join(root,'build/wave4-web/reaver/shuttle-');
const decline=process.argv.includes('--decline');
const resume=process.argv.find(arg=>arg.startsWith('--resume='))?.slice(9);
const directory=resume?path.resolve(root,resume):await fs.mkdtemp(decline?prefix+'decline-':prefix);
assert.ok(directory.startsWith(prefix));
const roomId='wave4-reaver-shuttle'+(decline?'-decline':'');
const bound=await bindWave4TurretRoom({inputs,state,directory,sourceDefinitionIds:[definitionId],characteristicRuntimeDefinitionIds:[],
  roundDefinitionIds:[definitionId],roundControl:true,runtimeOptions:{includeRanged:true,includeMelee:true,
    includeReleasePhaseControl:true,includeReleaseBeaconLifecycle:true},
  scenario:{kind:'wave4_reaver_shuttle_reserve_only_arrival',declaredOpeningPositions:true,fullMatchAdmission:false}});
console.log(JSON.stringify({directoryRef:path.relative(root,directory)}));
const coordinate={xMilliInches:21000,yMilliInches:14000};
const native=bound.open();
let final;
try{
  const seats=await native.create(roomId,bound.authority);
  for(let step=0;step<43;step++){
    const head=await native.store.loadRoom(roomId);
    const world=head.envelope.state;
    if(world.round===2&&world.phase==='movement'&&world.activeSideKey==='player1'
      &&world.phaseFirstActorByRound['2:movement'])break;
    const menu=bound.runtime.enumerate(world,{matchBinding:head.envelope.matchBinding});
    const producer=menu.parameterDomains.find(row=>row.actionType==='resolve_battlefield_asset_ability'&&row.definitionId===definitionId);
    const arrivals=menu.parameterDomains.filter(row=>row.actionType==='resolve_unit_lifecycle_consumer'&&row.definitionId===definitionId);
    let domain,parameters,finite;
    if(producer){
      assert.equal(world.round,1);
      assert.equal(world.pieces.find(row=>row.id==='reaver').isInReserves,true);
      domain=producer;
      parameters={activeUnitId:'reaver',paymentCardInstanceIds:[],coordinate};
      assert.throws(()=>bound.runtime.instantiate(world,domain,{...parameters,coordinate:{xMilliInches:37000,yMilliInches:17000}}),
        /BATTLEFIELD_ASSET_BEACON_ENEMY_GAP_REQUIRED/);
    }else if(arrivals.length){
      assert.deepEqual(arrivals.map(row=>row.pieceId),['reaver']);
      assert.ok(world.pieces.find(row=>row.id==='other-reserve').isInReserves);
      domain=arrivals[0];
      const model=world.pieces.find(row=>row.id==='reaver').models[0];
      const placement={modelId:model.id,xMilliInches:coordinate.xMilliInches-Math.round(model.baseWidthInches*500),
        yMilliInches:coordinate.yMilliInches,rotationDegrees:0};
      parameters={placementPlan:{leadingModelId:model.id,placements:[placement]}};
      assert.throws(()=>bound.runtime.instantiate(world,domain,{placementPlan:{...parameters.placementPlan,
        placements:[{...placement,xMilliInches:placement.xMilliInches-200}]} }),/RESERVE_BEACON_LEADING_BASE_MUST_TOUCH_MARKER/);
      const missing=structuredClone(world);
      missing.pieces.find(row=>row.id==='reaver').isDestroyed=true;
      assert.ok(!adapter.legalSpace(missing,{sideKey:'player1'}).parameterDomains.some(row=>row.definitionId===definitionId));
      if(decline){
        finite=menu.candidates.find(row=>row.actionType==='decline_current_product_round_end_opportunity');
        assert.ok(finite,'SHUTTLE_DECLINE_REQUIRED');
        domain=null;
      }
    }
    if(!domain&&!finite)domain=menu.parameterDomains.find(row=>row.actionType==='finish_activation');
    if(!domain&&!finite)finite=menu.candidates.find(row=>row.actionType==='choose_first_actor'&&row.sourceAction.chosenFirstActorSideKey==='player1')
      ||menu.candidates.find(row=>row.actionType==='pass')||menu.candidates[0];
    if(!domain&&!finite)domain=menu.parameterDomains[0];
    const action=domain||finite;
    assert.ok(action,'REAVER_SHUTTLE_SUCCESSOR_REQUIRED');
    const accepted=await native.commit({roomId,credential:seats[action.sideKey||world.activeSideKey||world.firstPlayerSideKey],
      operationKey:'step-'+head.stateRevision,...(domain?{select:row=>row.domainId===domain.domainId,parameters:()=>parameters||timingParameters(domain)}
        :{kind:'finite',select:row=>row.action.actionType===finite.actionType
          &&(finite.actionType!=='choose_first_actor'||row.action.sourceAction.chosenFirstActorSideKey==='player1')})});
    assert.equal(accepted.idempotentReplayVerified,true);
    const after=(await native.store.loadRoom(roomId)).envelope.state;
    if(producer)assert.ok(!after.selectedRosterActivationWindow&&after.pieces.find(row=>row.id==='reaver').isInReserves);
    if(arrivals.length){
      const source=after.pieces.find(row=>row.id==='reaver');
      if(decline)assert.equal(source.isInReserves,true);
      else assert.equal(source.activatedPhases.movement,true);
      assert.ok(!after.pendingBattlefieldAssetOpportunities.length);
    }
    console.log(JSON.stringify({revision:head.stateRevision+1,phase:world.phase,actionType:action.actionType}));
  }
  final=await native.store.loadRoom(roomId);
  const world=final.envelope.state;
  assert.equal(world.round,2);
  assert.equal(world.phase,'movement');
  assert.equal(world.pieces.find(row=>row.id==='reaver').isOnField,!decline);
  assert.equal(world.pieces.find(row=>row.id==='other-reserve').isInReserves,true);
  assert.ok(!world.board.markers.some(row=>row.markerRole==='reserve_deploy_beacon'));
  assert.ok(!bound.runtime.enumerate(world,{matchBinding:final.envelope.matchBinding}).parameterDomains
    .some(row=>row.definitionId===definitionId));
}finally{native.close();}
const cold=bound.open({readOnly:true});
try{
  await cold.restoreDependencies(roomId,bound.authority);
  const saved=await cold.store.loadReplayBundle(roomId);
  const journal=saved.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
  const replay=cold.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
  assert.equal(replay.ok,true);
  assert.deepEqual(replay.envelope,final.envelope);
  const events=journal.flatMap(row=>row.events);
  assert.equal(events.filter(event=>event.type==='battlefield_asset_created').length,1);
  const [landing]=events.filter(event=>event.type==='reserve_deployed_via_special_entry');
  if(decline){
    assert.equal(landing,undefined);
    assert.equal(events.filter(event=>event.type==='battlefield_asset_round_end_opportunity_declined').length,1);
  }else{
    assert.equal(landing.pieceId,'reaver');
    assert.ok(landing.markerReferenceDistanceMilliInches<=1);
  }
  const proofName=decline?'reaver-shuttle-decline':'reaver-shuttle';
  await atomicWrite(path.join(root,'docs/development/wave4/evidence/'+proofName+'.public.json'),JSON.stringify({
    schema:'starcraft_tmg_wave4_reaver_shuttle_v1',status:'passed_scoped',roomId,directoryRef:path.relative(root,directory),definitionId,
    signedActions:journal.length,stateHash:final.envelope.stateHash,fullNativeRounds:1,readOnlyColdReplay:true,
    sourceOnlyArrival:true,otherReserveExcluded:true,missingSourceRejected:true,purchasedSourceUsedInReserves:true,
    sourceOncePerGameVerified:true,landing:landing??null,declined:decline,sourceHeldDefinitions:39,
    fullMatchAdmission:false,modelCalls:0,trainingTruth:false,
  },null,2)+'\n');
}finally{cold.close();}
