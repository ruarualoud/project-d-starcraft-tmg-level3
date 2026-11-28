import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWave4ReaverInputs } from './compile-wave4-reaver.mjs';
import { createWave4TurretRoundScene } from './support/wave4-turret-round-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { OFFICIAL_BLOODSHARD_BLINK_ID, OFFICIAL_SLAYER_DIRECTED_ACTIONS_POLICY, projectOfficialBloodshardBlinkRateV1 }
  from '../packages/product-composition/official-slayer-bloodshard-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inputs=await loadWave4ReaverInputs(root,{includeScarabGeometry:true,includeTalDarimVariantGeometry:true});
const {state:base}=createWave4TurretRoundScene(inputs);
const directory=await fs.mkdtemp(path.join(root,'build/wave4-web/reaver/slayer-placement-'));
const blink='unit:slayer__stalker_/blink-movement-phase@1';
const phase='card:warp_prism/phase-any@1';
const squadron='unit:slayer__stalker_/squadron-any-phase@1';
const characteristicDefinitionIds=[OFFICIAL_BLOODSHARD_BLINK_ID,squadron];
const ids=[...characteristicDefinitionIds,blink,phase];
const side=(sideKey,faction,cards,id,key,compositionKind)=>({sideKey,scaleId:'Standard',mineralBudget:2000,
  factionRecordKey:'tactical_cards:'+faction,tacticalCardRecordKeys:cards.map(card=>'tactical_cards:'+card),
  units:[{unitInstanceId:id,recordKey:'army_units:'+key,compositionKind,upgrades:[]}]});
const rows=[];
for(const definitionId of [blink,phase]){
  const caseName=definitionId===blink?'blink':'warp-prism';
  const roomId='wave4-slayer-multi-'+caseName;
  const dir=path.join(directory,caseName);
  const {state:roster}=createOfficialReleaseRosterStateV2({context:inputs.context,sourceDefinitionIds:ids,
    characteristicDefinitionIds,relocationDefinitionIds:[blink,phase],
    includeAbilitySourcePhases:true,includeMelee:true,includeCharacteristicConsumers:true,canonicalResourceTypes:true,
    candidatesBySide:{player1:side('player1','tal_darim',['forge','warp_prism'],'slayer','slayer__stalker_','large'),
      player2:side('player2','terran_armed_forces',['armory'],'target','goliath','small')}});
  const state={...roster,board:structuredClone(base.board),engagementScale:base.engagementScale,
    armyBuildingEngagementScale:base.armyBuildingEngagementScale,officialModelGapTransitPolicy:base.officialModelGapTransitPolicy,
    officialMissionRuntimeDescriptor:base.officialMissionRuntimeDescriptor,supplyLossLedger:base.supplyLossLedger,
    officialSlayerDirectedActionsPolicy:OFFICIAL_SLAYER_DIRECTED_ACTIONS_POLICY,
    round:1,phase:'movement',stage:'activation_phases',activeSideKey:'player1',firstPlayerSideKey:'player1',
    phaseFirstActorByRound:{'1:movement':{round:1,phase:'movement',chosenFirstActorSideKey:'player1'}},log:[]};
  for(const piece of state.pieces){
    Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
    for(const [index,model] of piece.models.entries())Object.assign(model,{isOnField:true,elevation:'ground_level',
      xInches:piece.id==='slayer'?11:16.7,yInches:12+index*3.27});
  }
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:roomId,coherencyRangeForPiece:piece=>piece.id==='slayer'?4000:3000});
  const bound=await bindWave4TurretRoom({inputs,state,directory:dir,sourceDefinitionIds:ids,
    characteristicRuntimeDefinitionIds:characteristicDefinitionIds,humanConfirmed:true,
    runtimeOptions:{includeRanged:true,includeMelee:true,includeArmourChoices:true,includePrecisionChoices:true},
    scenario:{kind:'wave4_slayer_direct_place_multimodel',declaredInitialPositions:true,fullMatchAdmission:false}});
  const {runtime}=bound,native=bound.open();
  let final;
  try{
    const seats=await native.create(roomId,bound.authority);
    const head=await native.store.loadRoom(roomId);
    const menu=runtime.enumerate(head.envelope.state,{matchBinding:head.envelope.matchBinding});
    const domain=menu.parameterDomains.find(row=>row.definitionId===definitionId&&row.pieceId==='slayer');
    assert.ok(domain,'SLAYER_PLACE_DOMAIN_REQUIRED:'+caseName);
    let raw=domain;
    while(raw.sourceDomain)raw=raw.sourceDomain;
    assert.deepEqual(raw.parameterSchema.bloodshardTargetUnitId.enum,['target']);
    const slayer=state.pieces.find(row=>row.id==='slayer'),[leader,follower]=slayer.models;
    const target=state.pieces.find(row=>row.id==='target').models[0];
    assert.equal(target.baseShape,'round');
    const radius=(follower.baseWidthInches+target.baseWidthInches)*500+1002;
    const point=(modelId,xMilliInches,yMilliInches)=>({modelId,xMilliInches,yMilliInches,rotationDegrees:0});
    const fixed={leadingModelId:leader.id,bloodshardTargetUnitId:'target',
      ...(raw.parameterSchema.paymentCardInstanceIds?{paymentCardInstanceIds:raw.parameterSchema.paymentCardInstanceIds.enum[0]}:{})};
    const leadPoint=point(leader.id,12200,12000);
    const accepts=(parameters)=>runtime.instantiate(head.envelope.state,domain,parameters);
    let witness;
    for(let degrees=135;degrees<=165;degrees+=0.2){
      const angle=degrees*Math.PI/180;
      const trailing=point(follower.id,Math.round(16700+radius*Math.cos(angle)),Math.round(12000+radius*Math.sin(angle)));
      const parameters={...fixed,placements:[leadPoint,trailing]};
      try{accepts(parameters);witness=parameters;break;}
      catch(error){
        if(!/COHERENCY|GEOMETRY|BLOODSHARD|RELOCATION_ENEMY_GAP_REQUIRED/u.test(error.message))throw error;
      }
    }
    assert.ok(witness,'SLAYER_PLACE_FORMATION_WITNESS_REQUIRED:'+caseName);
    assert.throws(()=>accepts({...witness,placements:[{...leadPoint,yMilliInches:12300},witness.placements[1]]}),/DIRECTLY_TOWARDS_REQUIRED/u);
    assert.throws(()=>accepts({...witness,placements:[leadPoint,{...witness.placements[1],yMilliInches:witness.placements[1].yMilliInches+250}]}),
      /CLOSEST_FORMATION_REQUIRED/u);
    await native.commit({roomId,credential:seats.player1,operationKey:caseName,
      select:row=>row.domainId===domain.domainId,parameters:()=>witness});
    final=await native.store.loadRoom(roomId);
    const settled=final.envelope.state, actor=settled.pieces.find(row=>row.id==='slayer');
    assert.equal(projectOfficialBloodshardBlinkRateV1(settled,actor,'target'),1);
    for(const model of actor.models){
      const placed=witness.placements.find(row=>row.modelId===model.id);
      assert.equal(Math.round(model.xInches*1000),placed.xMilliInches);
      assert.equal(Math.round(model.yInches*1000),placed.yMilliInches);
    }
  }finally{native.close();}
  const cold=bound.open({readOnly:true});
  try{
    await cold.restoreDependencies(roomId,bound.authority);
    const saved=await cold.store.loadReplayBundle(roomId);
    const journal=saved.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
    const replay=cold.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
    assert.equal(replay.ok,true);
    assert.deepEqual(replay.envelope,final.envelope);
    assert.ok(journal[0].events.some(row=>row.type==='bloodshard_blink_target_marked'));
    rows.push({definitionId,roomId,modelsPlaced:2,signedActions:journal.length,stateHash:final.envelope.stateHash,
      directoryRef:path.relative(root,dir),readOnlyColdReplay:true});
    console.log(JSON.stringify(rows.at(-1)));
  }finally{cold.close();}
}
await atomicWrite(path.join(root,'docs/development/wave4/evidence/slayer-placement-v2.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_slayer_placement_v2',status:'passed_scoped',results:rows,fullMatchAdmission:false,modelCalls:0,
},null,2)+'\n');
