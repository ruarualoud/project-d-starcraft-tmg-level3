import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWave4ReaverInputs } from './compile-wave4-reaver.mjs';
import { createWave4TurretRoundScene } from './support/wave4-turret-round-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { commitWave3RangedBatchV1, declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { projectOfficialHorizontalCoherencyV1 } from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { OFFICIAL_SEEK_BLOODSHED_ID as definitionId } from '../packages/product-composition/official-slayer-bloodshard-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { compileNativeActionFormValuesV1, describeNativeActionFormV1 } from '../packages/client-domain/native-action-form-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inputs=await loadWave4ReaverInputs(root,{includeScarabGeometry:true,includeTalDarimVariantGeometry:true});
const {state:base}=createWave4TurretRoundScene(inputs);
const directory=await fs.mkdtemp(path.join(root,'build/wave4-web/reaver/slayer-seek-'));
const weapon='unit:goliath/autocannon-assault-phase@1',squadron='unit:slayer__stalker_/squadron-any-phase@1';
const ids=[definitionId,weapon,squadron];
const unit=(unitInstanceId,key,compositionKind='small')=>({unitInstanceId,recordKey:'army_units:'+key,compositionKind,upgrades:[]});
const side=(sideKey,faction,cards,units)=>({sideKey,scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:'+faction,
  tacticalCardRecordKeys:cards.map(card=>'tactical_cards:'+card),units});
const results=[];
const noLossRooms=[];
const unwrap=domain=>{
  while(domain.sourceDomain)domain=domain.sourceDomain;
  return domain;
};
for(const [use,attempt] of [true,false].flatMap(use=>[1,2,3,4].map(attempt=>[use,attempt]))){
  const id=use?'use':'decline';
  if(results.some(row=>row.id===id))continue;
  const {state:roster}=createOfficialReleaseRosterStateV2({context:inputs.context,sourceDefinitionIds:ids,
    reactionDefinitionIds:[definitionId],rangedWeaponDefinitionIds:[weapon],characteristicDefinitionIds:[squadron],
    includeAbilitySourcePhases:true,canonicalResourceTypes:true,
    candidatesBySide:{player1:side('player1','tal_darim',['forge','forge'],[unit('slayer','slayer__stalker_'),unit('friendly','slayer__stalker_','large')]),
      player2:side('player2','terran_armed_forces',['armory'],[unit('attacker','goliath')])}});
  const state={...roster,board:structuredClone(base.board),engagementScale:base.engagementScale,
    armyBuildingEngagementScale:base.armyBuildingEngagementScale,officialModelGapTransitPolicy:base.officialModelGapTransitPolicy,
    officialMissionRuntimeDescriptor:base.officialMissionRuntimeDescriptor,supplyLossLedger:base.supplyLossLedger,
    round:1,phase:'assault',stage:'activation_phases',activeSideKey:'player2',firstPlayerSideKey:'player2',
    phaseFirstActorByRound:{'1:assault':{round:1,phase:'assault',chosenFirstActorSideKey:'player2'}},log:[]};
  const xs={slayer:10,friendly:19,attacker:27};
  for(const piece of state.pieces){
    Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
    for(const [index,model] of piece.models.entries())Object.assign(model,{isOnField:true,elevation:'ground_level',
      xInches:xs[piece.id]+index*(model.baseWidthInches+0.12),yInches:12});
  }
  const friendly=state.pieces.find(row=>row.id==='friendly');
  friendly.damageMarker=8;Object.assign(friendly.models[0],{damage:8,remainingWounds:1});
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-seek-'+id,coherencyRangeForPiece:piece=>
    projectOfficialHorizontalCoherencyV1(state.officialCharacteristicStatusFamilySourceBundle,state,
      {pieceId:piece.id}).horizontalCoherencyMilliInches});
  const caseDirectory=path.join(directory,id+(attempt>1?'-'+attempt:'')),roomId='wave4-slayer-seek-'+path.basename(caseDirectory);
  const bound=await bindWave4TurretRoom({inputs,state,directory:caseDirectory,sourceDefinitionIds:ids,
    characteristicRuntimeDefinitionIds:[squadron],runtimeOptions:{includeRanged:true,includeArmourChoices:true,
      includePrecisionChoices:true,weaponDefinitionIds:[weapon]},
    scenario:{kind:'wave4_seek_bloodshed_after_supply_loss',declaredInitialPositions:true,declaredInitialDamage:true,fullMatchAdmission:false}});
  const {runtime}=bound,native=bound.open();
  let final;
  try{
    const credentials=await native.create(roomId,bound.authority);
    const shot=await commitWave3RangedBatchV1({directory:caseDirectory,native,runtime,roomId,credentials,
      attackerSideKey:'player2',attackerPieceId:'attacker',targetPieceId:'friendly',weaponName:'Autocannon',
      operationKey:'shot',selectPoolParameters:timingParameters});
    if(shot.event.currentSupplyBefore===shot.event.currentSupplyAfter){
      assert.equal(shot.after.envelope.state.pendingOfficialReactionWindow,undefined);
      noLossRooms.push(roomId);
      continue;
    }
    assert.deepEqual([shot.event.currentSupplyBefore,shot.event.currentSupplyAfter],[2,1]);
    let offered=false;
    for(let step=0;step<4;step++){
      const head=await native.store.loadRoom(roomId),world=head.envelope.state;
      if(!world.pendingOfficialReactionWindow)break;
      const menu=runtime.enumerate(world,{matchBinding:head.envelope.matchBinding});
      const seek=menu.parameterDomains.find(row=>row.definitionId===definitionId
        &&unwrap(row).parameterSchema.paymentCardInstanceIds.const.length===1);
      if(seek)offered=true;
      const selected=use&&seek||menu.parameterDomains.find(row=>row.actionType==='pass_reaction_family_window');
      assert.ok(selected);
      const raw=unwrap(selected);
      let parameters={};
      if(selected===seek){
        const form=describeNativeActionFormV1(selected);
        assert.equal(form.supported,true);
        assert.deepEqual(form.fields.targetUnitId.enum,['friendly']);
        const compiled=compileNativeActionFormValuesV1(form,{targetUnitId:'friendly'});
        assert.equal(compiled.complete,true);
        assert.deepEqual(compiled.parameters.paymentCardInstanceIds,raw.parameterSchema.paymentCardInstanceIds.const);
        parameters=compiled.parameters;
      }
      await native.commit({roomId,credential:credentials[selected.sideKey],operationKey:'reaction-'+step,
        select:row=>row.domainId===selected.domainId,parameters:()=>parameters});
    }
    assert.equal(offered,true);
    final=await native.store.loadRoom(roomId);
    const settled=final.envelope.state,slayer=settled.pieces.find(row=>row.id==='slayer');
    assert.equal(slayer.models[0].xInches,use?18:10);
    assert.equal(slayer.activatedPhases.movement,false);
    assert.equal(slayer.activatedPhases.assault,false);
    assert.equal(settled.activeSideKey,'player2');
    assert.equal(settled.pendingOfficialReactionWindow,undefined);
    assert.equal(settled.officialFriendlySupplyLossReactions,undefined);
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
    const movements=events.filter(row=>row.seekBloodshedAuthorization);
    const payments=events.filter(row=>row.type==='reaction_resource_paid');
    assert.equal(movements.length,use?1:0);
    assert.equal(payments.length,use?1:0);
    if(use){
      assert.equal(payments[0].resourceType,'PE');
      assert.equal(payments[0].resourceCost,1);
      assert.equal(payments[0].exhaustedCardInstanceIds.length,1);
      assert.equal(movements[0].seekBloodshedAuthorization.targetPieceId,'friendly');
    }
    results.push({id,roomId,directoryRef:path.relative(root,caseDirectory),signedActions:journal.length,
      nativeSupplyLoss:true,movedInches:use?8:0,psionicEnergyPaid:use?1:0,readOnlyColdReplay:true,stateHash:final.envelope.stateHash});
    console.log(JSON.stringify(results.at(-1)));
  }finally{cold.close();}
}
assert.deepEqual(results.map(row=>row.id),['use','decline'],'Both actual supply loss fixtures must settle');
await atomicWrite(path.join(root,'docs/development/wave4/evidence/slayer-seek.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_slayer_seek_v1',status:'passed_scoped',definitionId,results,noLossRooms,
  singleModelStraightFullSpeedOnly:true,clientFormChoiceVerified:true,fullMatchAdmission:false,modelCalls:0,trainingTruth:false,
},null,2)+'\n');
