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
import {projectOfficialHorizontalCoherencyV1} from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import {getOfficialReleaseModelBaseGeometryBundleV2,verifyOfficialModelBaseGeometryDataBundleV2}
  from '../packages/source-data/official-model-base-geometry-data-bundle-v1.mjs';
import {allowsOfficialSpawnRoundSpecialAbilityV1,OFFICIAL_PROXY_PYLON_DEFINITION_ID}
  from '../packages/rule-atoms/official-spawn-round-ability-lock-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inputs=await loadWave4ReaverInputs(root,{includeScarabGeometry:true,includeTalDarimVariantGeometry:true});
const slayer='army_units:slayer__stalker_';
const pylon='army_units:tal_darim_pylon';
const squadron='unit:slayer__stalker_/squadron-any-phase@1';
const blink='unit:slayer__stalker_/blink-movement-phase@1';
const structure='unit:tal_darim_pylon/structure-any-phase@1';
const proxy=OFFICIAL_PROXY_PYLON_DEFINITION_ID;
const ids=[squadron,blink,structure,proxy];
const rulesGeometry=getOfficialReleaseModelBaseGeometryBundleV2(inputs.context);
const references=rulesGeometry.profiles.filter(profile=>profile.engineeringReferenceBaseSource);
assert.deepEqual(references.map(profile=>profile.recordKey),[slayer,pylon]);
assert.deepEqual(references.map(profile=>profile.engineeringReferenceBaseSource.referenceRecordKey),['army_units:stalker','army_units:pylon']);
assert.ok(references.every(profile=>profile.baseShape==='round'&&profile.baseWidthMillimetres===80&&profile.baseDepthMillimetres===80&&!profile.p2pSource));
assert.throws(()=>getOfficialReleaseModelBaseGeometryBundleV2({...inputs.context,allowEngineeringEstimatedGeometry:false}),
  /ENGINEERING_IMAGE_GEOMETRY_NOT_ADMITTED/);
const tampered=structuredClone(rulesGeometry);
tampered.profiles.find(row=>row.recordKey===pylon).engineeringReferenceBaseSource.referenceRecordKey='army_units:stalker';
delete tampered.bundleHash;
assert.throws(()=>verifyOfficialModelBaseGeometryDataBundleV2({...tampered,bundleHash:hash(tampered)}),
  /ENGINEERING_REFERENCE_GEOMETRY_PROFILE_INVALID/);
const eligible=inputs.artifacts.armyBuilder.armyResourceBudgetDataBundle.factionArmyEligibilityDataBundle;
assert.ok(eligible.armyCandidateProfiles.some(profile=>profile.recordKey===slayer));
assert.ok(!eligible.armyCandidateProfiles.some(profile=>profile.recordKey===pylon));
assert.ok(eligible.nonArmyBuildingUnitProfiles.some(profile=>profile.recordKey===pylon));
const sourceHeld=inputs.inventory.definitions.filter(row=>row.sourceHolds.length);
assert.equal(sourceHeld.length,39);
assert.ok(sourceHeld.every(row=>!inputs.artifacts.armyBuilder.catalogueSelection.selectedRecordKeys.includes(row.recordKey)));
const unit=(unitInstanceId,key,compositionKind='small')=>({unitInstanceId,recordKey:'army_units:'+key,compositionKind,upgrades:[]});
const build=(scaleId,mineralBudget)=>createOfficialReleaseRosterStateV2({
  context:inputs.context,sourceDefinitionIds:ids,characteristicDefinitionIds:[squadron],
  unitLifecycleDefinitionIds:[proxy],structureDefinitionIds:[structure],relocationDefinitionIds:[blink],
  includeAbilitySourcePhases:true,includeMelee:true,canonicalResourceTypes:true,
  candidatesBySide:{
    player1:{sideKey:'player1',scaleId,mineralBudget,factionRecordKey:'tactical_cards:tal_darim',
      tacticalCardRecordKeys:['tactical_cards:forge'],units:[unit('slayer','slayer__stalker_','large'),unit('core','zealot')]},
    player2:{sideKey:'player2',scaleId,mineralBudget,factionRecordKey:'tactical_cards:terran_armed_forces',
      tacticalCardRecordKeys:['tactical_cards:armory'],units:[unit('enemy','marine')]},
  },
});
const skirmish=build('Skirmish',500);
const standard=build('Standard',2000);
assert.ok([skirmish,standard].every(({state})=>state.pieces.find(piece=>piece.id==='slayer').models.every(model=>model.baseWidthInches===3.15)));
const {state:template}=createWave4TurretRoundScene(inputs);
const roundFields=['round','firstPassSideByPhase','scores','gameOver','terminal','engagementScale','armyBuildingEngagementScale','board',
  'officialModelGapTransitPolicy','officialMissionRuntimeDescriptor','officialMissionSupplyProfile','supplyLossLedger',
  'officialMissionRuntimeState','officialMissionDeploymentDraftDataBundle','officialMissionEffectCatalogue'];
const state={...Object.fromEntries(roundFields.map(key=>[key,structuredClone(template[key])])),...standard.state,
  phase:'start_of_round',stage:'mission_start_of_round',activeSideKey:'player1',firstPlayerSideKey:'player1',phaseFirstActorByRound:{},log:[]};
const positions={slayer:[8,12],core:[11,24],enemy:[33,14]};
for(const piece of state.pieces){
  const [x,y]=positions[piece.id];
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
  piece.models.forEach((model,index)=>{
    const slot=piece.models.length===6?[1,0,2,3,4,5][index]:index;
    const spacing=piece.id==='slayer'?3.5:model.baseWidthInches+0.05;
    const triangle=piece.models.length===3;
    Object.assign(model,{isOnField:true,elevation:'ground_level',xInches:x+(triangle&&index===2?spacing/2:slot%3*spacing),
      yInches:y+(triangle&&index===2?spacing*Math.sqrt(3)/2:Math.floor(slot/3)*spacing)});
  });
}
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-tal-darim-variants',
  coherencyRangeForPiece:piece=>piece.id==='slayer'
    ? projectOfficialHorizontalCoherencyV1(state.officialCharacteristicStatusFamilySourceBundle,state,{pieceId:piece.id}).horizontalCoherencyMilliInches
    : undefined});
const runPrefix=path.join(root,'build/wave4-web/tal-darim-variants/native-');
const resume=process.argv.find(arg=>arg.startsWith('--resume='))?.slice(9);
const directory=resume?path.resolve(root,resume):await fs.mkdtemp(runPrefix);
assert.ok(directory.startsWith(runPrefix));
const roomId='wave4-tal-darim-variants';
console.log(JSON.stringify({directoryRef:path.relative(root,directory)}));
const bound=await bindWave4TurretRoom({inputs,state,directory,sourceDefinitionIds:ids,characteristicRuntimeDefinitionIds:[squadron],
  roundDefinitionIds:ids,roundControl:true,
  runtimeOptions:{includeRanged:true,includeMelee:true,includeReleasePhaseControl:true},
  scenario:{kind:'wave4_tal_darim_variants_foundation',engineeringVariantGeometry:true,fullMatchAdmission:false}});
const receipts=bundle=>bundle.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
let native=bound.open(),final;
try{
  const seats=await native.create(roomId,bound.authority);
  for(let step=0;step<48;step++){
    const head=await native.store.loadRoom(roomId);
    const world=head.envelope.state;
    if(world.round===2&&world.phase==='movement')break;
    const menu=bound.runtime.enumerate(world,{matchBinding:head.envelope.matchBinding});
    let domain,parameters,finite;
    if(world.phase==='movement'&&world.activeSideKey==='player1'){
      const pylonPiece=world.pieces.find(piece=>piece.officialUnitRecordKey===pylon);
      if(!pylonPiece){
        domain=menu.parameterDomains.find(row=>row.definitionId===proxy&&row.pieceId==='slayer');
        if(domain){
          parameters={activeUnitId:'slayer',paymentCardInstanceIds:[],coordinate:{xMilliInches:5000,yMilliInches:14000}};
          assert.throws(()=>bound.runtime.instantiate(world,domain,{...parameters,coordinate:{xMilliInches:27000,yMilliInches:14000}}),
            /UNIT_LIFECYCLE.*ENEMY/u);
        }
      }else{
        assert.equal(pylonPiece.officialSpawnRoundAbilityLock.policy.definitionId,proxy);
        assert.ok(pylonPiece.isStructure&&pylonPiece.isOnField&&!pylonPiece.isSummoned);
        assert.equal(pylonPiece.models[0].baseWidthInches,3.15);
        assert.equal(allowsOfficialSpawnRoundSpecialAbilityV1(world,pylonPiece,'Overwatch'),false);
        assert.equal(allowsOfficialSpawnRoundSpecialAbilityV1(world,pylonPiece,'Structure'),true);
        assert.ok(!menu.parameterDomains.some(row=>row.definitionId===proxy||row.pieceId===pylonPiece.id));
        domain=menu.parameterDomains.find(row=>row.definitionId===blink&&row.pieceId==='slayer');
        if(domain){
          let raw=domain;
          while(raw.sourceDomain)raw=raw.sourceDomain;
          assert.equal(raw.constraints.coherencyRangeMilliInches,4000);
          const actor=world.pieces.find(piece=>piece.id==='slayer');
          parameters={leadingModelId:actor.models[0].id,paymentCardInstanceIds:raw.parameterSchema.paymentCardInstanceIds.enum[0],
            placements:actor.models.map((model,index)=>({modelId:model.id,xMilliInches:index===0?14000:17750,
              yMilliInches:12000,rotationDegrees:0}))};
        }
      }
    }
    if(!domain)domain=menu.parameterDomains.find(row=>row.actionType==='finish_activation');
    if(!domain)finite=menu.candidates.find(row=>row.actionType==='choose_first_actor'&&row.sourceAction.chosenFirstActorSideKey==='player1')
      ||menu.candidates.find(row=>row.actionType==='pass')||menu.candidates[0];
    const action=domain||finite;
    assert.ok(action,'TAL_DARIM_VARIANT_SUCCESSOR_REQUIRED');
    const accepted=await native.commit({roomId,credential:seats[action.sideKey||world.activeSideKey],operationKey:'step-'+head.stateRevision,
      ...(domain?{select:row=>row.domainId===domain.domainId,parameters:()=>parameters||timingParameters(domain)}
        :{kind:'finite',select:row=>row.action.actionType===finite.actionType
          &&(finite.actionType!=='choose_first_actor'||row.action.sourceAction.chosenFirstActorSideKey==='player1')})});
    assert.equal(accepted.idempotentReplayVerified,true);
  }
  final=await native.store.loadRoom(roomId);
  const world=final.envelope.state;
  assert.equal(world.round,2);
  assert.equal(world.phase,'movement');
  assert.equal(world.officialMissionRuntimeState.scoringHistory.length,1);
  const deployed=world.pieces.find(piece=>piece.officialUnitRecordKey===pylon);
  assert.equal(deployed.currentSupply,0);
  assert.equal(allowsOfficialSpawnRoundSpecialAbilityV1(world,deployed,'Overwatch'),true);
  assert.deepEqual(world.pieces.find(piece=>piece.id==='slayer').models.map(model=>model.xInches),[14,17.75]);
}finally{native.close();}
native=bound.open({readOnly:true});
try{
  await native.restoreDependencies(roomId,bound.authority);
  const saved=await native.store.loadReplayBundle(roomId);
  const journal=receipts(saved);
  const replay=native.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
  assert.equal(replay.ok,true);
  assert.deepEqual(replay.envelope,final.envelope);
  const events=journal.flatMap(row=>row.events);
  assert.equal(events.filter(event=>event.type==='special_unit_deployed'&&event.recordKey===pylon).length,1);
  assert.equal(events.filter(event=>event.type==='relocation_ability_resolved'&&event.definitionId===blink).length,1);
  await atomicWrite(path.join(root,'docs/development/wave4/evidence/tal-darim-variants.public.json'),JSON.stringify({
    schema:'starcraft_tmg_wave4_tal_darim_variants_v1',status:'passed_scoped',roomId,directoryRef:path.relative(root,directory),
    candidateRecordCount:inputs.artifacts.armyBuilder.catalogueSelection.selectedRecordKeys.length,
    definitionIds:ids,engineeringBaseReferences:references.map(profile=>profile.engineeringReferenceBaseSource),
    rosterBudgetsVerified:[500,2000],pylonGeneratedOnly:true,pylonSetAndSpawnRoundSuppressionVerified:true,
    exactSlayerPlaceAndCoherencyVerified:true,fullNativeRounds:1,signedActions:journal.length,stateHash:final.envelope.stateHash,
    readOnlyColdReplay:true,sourceHeldDefinitions:39,newCompleteAtoms:0,fullMatchAdmission:false,modelCalls:0,trainingTruth:false,
  },null,2)+'\n');
  console.log(JSON.stringify({status:'passed_scoped',signedActions:journal.length}));
}finally{native.close();}
