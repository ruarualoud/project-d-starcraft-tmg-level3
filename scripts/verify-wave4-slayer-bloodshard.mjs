import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWave4ReaverInputs } from './compile-wave4-reaver.mjs';
import { createWave4TurretRoundScene } from './support/wave4-turret-round-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { OFFICIAL_BLOODSHARD_BLINK_ID as definitionId, projectOfficialBloodshardBlinkRateV1 }
  from '../packages/product-composition/official-slayer-bloodshard-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { createOfficialHumanConfirmedRuntimeV1 } from '../packages/product-composition/official-human-confirmed-runtime-v1.mjs';
import { compileNativeActionFormValuesV1, describeNativeActionFormV1 } from '../packages/client-domain/native-action-form-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inputs=await loadWave4ReaverInputs(root,{includeScarabGeometry:true,includeTalDarimVariantGeometry:true});
const {state:base}=createWave4TurretRoundScene(inputs);
const prefix=path.join(root,'build/wave4-web/reaver/slayer-bloodshard-');
const resume=process.argv.find(arg=>arg.startsWith('--resume='))?.slice(9);
const directory=resume?path.resolve(root,resume):await fs.mkdtemp(prefix);
assert.ok(directory.startsWith(prefix));
const blink='unit:slayer__stalker_/blink-movement-phase@1';
const weapon='unit:slayer__stalker_/particle-disruptors-assault-phase@1';
const stomp='unit:slayer__stalker_/stomp-combat-phase@1';
const ids=[definitionId,blink,weapon,stomp];
const unit=(unitInstanceId,key)=>({unitInstanceId,recordKey:'army_units:'+key,compositionKind:'small',upgrades:[]});
const side=(sideKey,faction,card,units)=>({sideKey,scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:'+faction,
  tacticalCardRecordKeys:['tactical_cards:'+card],units});
const {state:roster}=createOfficialReleaseRosterStateV2({context:inputs.context,sourceDefinitionIds:ids,
  characteristicDefinitionIds:[definitionId],relocationDefinitionIds:[blink],rangedWeaponDefinitionIds:[weapon],meleeWeaponDefinitionIds:[stomp],
  includeAbilitySourcePhases:true,includeMelee:true,canonicalResourceTypes:true,
  candidatesBySide:{player1:side('player1','tal_darim','forge',[unit('slayer','slayer__stalker_')]),
    player2:side('player2','terran_armed_forces','armory',[unit('marked','goliath'),unit('other','marauder')])}});
const fields=['round','firstPassSideByPhase','scores','gameOver','terminal','engagementScale','armyBuildingEngagementScale','board',
  'officialModelGapTransitPolicy','officialMissionRuntimeDescriptor','officialMissionSupplyProfile','supplyLossLedger',
  'officialMissionRuntimeState','officialMissionDeploymentDraftDataBundle','officialMissionEffectCatalogue'];
const state={...Object.fromEntries(fields.map(key=>[key,structuredClone(base[key])])),...roster,
  phase:'start_of_round',stage:'mission_start_of_round',activeSideKey:'player1',firstPlayerSideKey:'player1',phaseFirstActorByRound:{},log:[]};
const positions={slayer:[11,12],marked:[22,12],other:[23,17]};
for(const piece of state.pieces){
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
  for(const [index,model] of piece.models.entries())Object.assign(model,{isOnField:true,elevation:'ground_level',
    xInches:positions[piece.id][0],yInches:positions[piece.id][1]+index*(model.baseWidthInches+0.05)});
}
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-bloodshard'});
const roomId='wave4-slayer-bloodshard';
const runtimeOptions={includeRanged:true,includeMelee:true,includeArmourChoices:true,includePrecisionChoices:true,
  includeReleasePhaseControl:true,weaponDefinitionIds:[weapon],meleeWeaponDefinitionIds:[stomp]};
const bound=await bindWave4TurretRoom({inputs,state,directory,sourceDefinitionIds:ids,
  characteristicRuntimeDefinitionIds:[definitionId],roundControl:true,roundDefinitionIds:ids,
  runtimeOptions,
  scenario:{kind:'wave4_bloodshard_direct_place',declaredInitialPositions:true,fullMatchAdmission:false}});
const runtime=bound.runtime;
const native=bound.open();
let final,marked=false,shot=false,charge=false,fought=false;
const deepest=domain=>{while(domain.sourceDomain)domain=domain.sourceDomain;return domain;};
try{
  const credentials=await native.create(roomId,bound.authority);
  const progress=(await native.store.loadRoom(roomId)).envelope.state.log.flatMap(row=>row.events||[]);
  marked=progress.some(event=>event.type==='bloodshard_blink_target_marked');
  shot=progress.some(event=>event.type==='ranged_attack'&&event.pieceId==='slayer');
  charge=progress.some(event=>event.type==='charge_succeeded'&&event.pieceId==='marked');
  fought=progress.some(event=>event.type==='close_combat_attack'&&event.pieceId==='slayer');
  for(let step=0;step<45;step++){
    const head=await native.store.loadRoom(roomId),world=head.envelope.state;
    if(world.round===2&&world.phase==='movement')break;
    const menu=runtime.enumerate(world,{matchBinding:head.envelope.matchBinding});
    const actor=world.pieces.find(row=>row.id==='slayer');
    let domain,finite,parameters;
    if(world.phase==='movement'&&world.activeSideKey==='player1'&&!marked){
      domain=menu.parameterDomains.find(row=>row.definitionId===blink);
      if(domain){
        const raw=deepest(domain),modelId=actor.models[0].id;
        assert.deepEqual(raw.parameterSchema.bloodshardTargetUnitId.enum,['marked','other']);
        parameters={leadingModelId:modelId,placements:[{modelId,xMilliInches:17000,yMilliInches:12000,rotationDegrees:0}],
          paymentCardInstanceIds:raw.parameterSchema.paymentCardInstanceIds.enum[0],bloodshardTargetUnitId:'marked'};
        const sideways={...parameters,placements:[{...parameters.placements[0],xMilliInches:16000,yMilliInches:13000}]};
        assert.throws(()=>runtime.instantiate(world,domain,sideways),/DIRECTLY_TOWARDS_REQUIRED/);
        const {bloodshardTargetUnitId,...ordinary}=sideways;
        assert.ok(runtime.instantiate(world,domain,ordinary).action);
        marked=true;
      }
    }
    if(!domain&&world.phase==='assault'&&world.activeSideKey==='player1'&&!shot){
      domain=menu.parameterDomains.find(row=>row.actionType==='ranged_attack'&&row.pieceId==='slayer'&&row.weaponName==='Particle Disruptors');
      if(domain){
        assert.equal(projectOfficialBloodshardBlinkRateV1(world,actor,'marked'),1);
        assert.equal(projectOfficialBloodshardBlinkRateV1(world,actor,'other'),0);
        parameters={targetUnitId:'marked'};shot=true;
      }
    }
    if(!domain&&world.phase==='assault'&&world.activeSideKey==='player2'){
      const pending=menu.parameterDomains.find(row=>row.actionType==='resolve_charge'&&row.pieceId==='marked');
      if(pending){
        domain=pending;
        const charger=world.pieces.find(row=>row.id==='marked');
        const radii=(actor.models[0].baseWidthInches+charger.models[0].baseWidthInches)/2;
        parameters={outcome:'success',path:[{xMilliInches:Math.round((17+radii)*1000),yMilliInches:12000,
          elevation:'ground',supportTerrainIds:[]}],placements:[]};
      }else if(!charge&&shot&&world.pieces.find(row=>row.id==='marked').isOnField){
        domain=menu.parameterDomains.find(row=>row.actionType==='charge'&&row.pieceId==='marked');
        if(domain){
          parameters={leadingModelId:world.pieces.find(row=>row.id==='marked').models[0].id,
            targets:[{unitId:'slayer',modelId:actor.models[0].id}]};
          charge=true;
        }
      }
    }
    if(!domain&&world.phase==='combat'&&world.activeSideKey==='player1'&&!fought){
      domain=menu.parameterDomains.find(row=>row.actionType==='fight'&&row.pieceId==='slayer');
      if(domain){
        const raw=deepest(domain);
        assert.deepEqual(raw.constraints.bloodshardTargetUnitIds,['marked']);
        assert.equal(raw.constraints.declineCloseRanksAttackDice,3);
        parameters={closeRanksMode:'decline',allocations:[{targetUnitId:'marked',dice:3}]};
        fought=true;
      }
    }
    if(!domain)domain=menu.parameterDomains.find(row=>row.actionType==='finish_activation'
      ||row.parameterKind?.includes('casualty')||row.parameterKind?.includes('pool_choice'));
    if(!domain)finite=menu.candidates.find(row=>row.actionType==='finish_ranged_attack_sequence')
      ||menu.candidates.find(row=>row.actionType==='choose_first_actor'&&row.sourceAction.chosenFirstActorSideKey==='player1')
      ||menu.candidates.find(row=>row.actionType==='pass')||menu.candidates[0];
    if(!domain&&!finite)domain=menu.parameterDomains[0];
    assert.ok(domain||finite,`BLOODSHARD_SUCCESSOR_REQUIRED:${world.phase}`);
    if(domain?.actionType==='fight'&&!parameters){
      const raw=deepest(domain), targetUnitId=raw.constraints.targetUnitIds[0];
      const props=raw.parameterSchema.properties;
      const pick=key=>props[key].enum.includes(targetUnitId)?targetUnitId:props[key].enum[0];
      parameters={closeRanksMode:'decline',allocations:[{targetUnitId,dice:raw.constraints.declineCloseRanksAttackDice}],
        surgeTargetUnitId:pick('surgeTargetUnitId'),criticalTargetUnitId:pick('criticalTargetUnitId')};
    }
    const common={roomId,credential:credentials[(domain||finite).sideKey||world.activeSideKey],operationKey:'step-'+head.stateRevision};
    await native.commit({...common,...(domain?{select:row=>row.domainId===domain.domainId,parameters:()=>parameters||timingParameters(domain)}
      :{kind:'finite',select:row=>row.action.actionType===finite.actionType
        &&(finite.actionType!=='choose_first_actor'||row.action.sourceAction.chosenFirstActorSideKey==='player1')})});
    console.log(JSON.stringify({phase:world.phase,revision:head.stateRevision+1,actionType:(domain||finite).actionType}));
  }
  final=await native.store.loadRoom(roomId);
  assert.ok(marked&&shot&&charge&&fought);
  assert.equal(final.envelope.state.round,2);
  assert.ok(!final.envelope.state.pieces.find(row=>row.id==='slayer').officialAbilityEffects?.some(row=>row.sourceDefinitionId===definitionId));
}finally{native.close();}
const cold=bound.open({readOnly:true});
try{
  await cold.restoreDependencies(roomId,bound.authority);
  const saved=await cold.store.loadReplayBundle(roomId);
  const journal=saved.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
  const replay=cold.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
  assert.equal(replay.ok,true);
  assert.deepEqual(replay.envelope,final.envelope);
  const events=journal.flatMap(row=>row.events), attack=events.find(row=>row.type==='ranged_attack'&&row.pieceId==='slayer');
  assert.equal(attack.stages.hit.thresholdByDieIndex.length,5);
  assert.ok(events.some(row=>row.type==='close_combat_attack'&&row.pieceId==='slayer'&&row.targetId==='marked'));
  const placementIndex=journal.findIndex(row=>row.events.some(event=>event.type==='bloodshard_blink_target_marked'));
  assert.ok(placementIndex>=0);
  const beforePlace=cold.engine.replay({initialEnvelope:saved.initialEnvelope,journal:journal.slice(0,placementIndex)});
  assert.equal(beforePlace.ok,true);
  const human=createOfficialHumanConfirmedRuntimeV1(runtime);
  const placeDomain=human.enumerate(beforePlace.envelope.state,{matchBinding:beforePlace.envelope.matchBinding})
    .parameterDomains.find(row=>row.definitionId===blink);
  const form=describeNativeActionFormV1(placeDomain);
  assert.equal(form.supported,true);
  assert.deepEqual(form.fields.bloodshardTargetUnitId.enum,['marked','other']);
  assert.ok(!form.required.includes('bloodshardTargetUnitId'));
  const modelId=beforePlace.envelope.state.pieces.find(row=>row.id==='slayer').models[0].id;
  const placement={leadingModelId:modelId,placements:[{modelId,xMilliInches:17000,yMilliInches:12000,rotationDegrees:0}],
    paymentCardInstanceIds:deepest(placeDomain).parameterSchema.paymentCardInstanceIds.enum[0]};
  for(const choice of [{}, {bloodshardTargetUnitId:'marked'}]){
    const compiled=compileNativeActionFormValuesV1(form,{...placement,...choice});
    assert.equal(compiled.complete,true);
    assert.equal(compiled.parameters.bloodshardTargetUnitId,choice.bloodshardTargetUnitId);
    assert.ok(human.instantiate(beforePlace.envelope.state,placeDomain,compiled.parameters).action);
  }
  const proof={schema:'starcraft_tmg_wave4_slayer_bloodshard_v1',status:'passed_scoped',definitionId,roomId,
    directoryRef:path.relative(root,directory),signedActions:journal.length,stateHash:final.envelope.stateHash,
    exactDirectionAndDeclineVerified:true,markedRangedDice:5,markedMeleeDice:3,unmarkedBonus:0,roundCleanupVerified:true,
    readOnlyColdReplay:true,clientFormChoiceVerified:true,singleSurvivingModelOnly:true,fullMatchAdmission:false,modelCalls:0,trainingTruth:false};
  await atomicWrite(path.join(root,'docs/development/wave4/evidence/slayer-bloodshard.public.json'),JSON.stringify(proof,null,2)+'\n');
  console.log(JSON.stringify(proof));
}finally{cold.close();}
