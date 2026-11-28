import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadWave4ReaverInputs} from './compile-wave4-reaver.mjs';
import {createWave4TurretRoundScene} from './support/wave4-turret-round-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {commitWave3RangedBatchV1,completeWave3MeleePoolsV1,declareWave3EngineeringCoherencyV1}
  from './support/wave3-room-boundary-fixture-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {createOfficialReleaseRosterStateV2,refreshOfficialReleaseRosterDerivedStateV2} from '../packages/product-composition/official-release-roster-state-v2.mjs';
import {createOfficialSpecialUnitPieceV1} from '../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';
import {projectOfficialCharacteristicStatusFamilyModifiersV1} from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inputs=await loadWave4ReaverInputs(root,{includeScarabGeometry:true});
const {state:base}=createWave4TurretRoundScene(inputs);
const directory=await fs.mkdtemp(path.join(root,'build/wave4-web/reaver/nimble-'));
const shadow='unit:zeratul/shadow-strike-combat-phase@1';
const rifle='unit:marine/c-14-rifle-assault-phase@1';
const unit=(unitInstanceId,key)=>({unitInstanceId,recordKey:'army_units:'+key,compositionKind:'small',upgrades:[]});
const result=[];
for(const {kind,variant} of [{kind:'ranged',variant:'scarab'},{kind:'melee',variant:'solarite_scarab'},
  {kind:'hits',variant:'phasing_scarab'}]){
  const ranged=kind==='ranged',hits=kind==='hits';
  const nimble=`unit:${variant}/nimble-any-phase@1`;
  const recordKey=`army_units:${variant}`;
  const characteristicIds=[nimble,...(hits?[shadow]:[])];
  const ids=[...characteristicIds,...(ranged?[rifle]:[])];
  const built=createOfficialReleaseRosterStateV2({context:inputs.context,sourceDefinitionIds:ids,
    characteristicDefinitionIds:characteristicIds,additionalGeneratedUnitRecordKeys:[recordKey],includeAbilitySourcePhases:true,
    includeMelee:!ranged,includeCharacteristicConsumers:true,canonicalResourceTypes:true,
    candidatesBySide:{
      player1:{sideKey:'player1',scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:nerazim',
        tacticalCardRecordKeys:['tactical_cards:gateway'],units:[unit('parent','reaver')]},
      player2:{sideKey:'player2',scaleId:'Standard',mineralBudget:2000,
        factionRecordKey:ranged?'tactical_cards:terran_armed_forces':'tactical_cards:nerazim',
        tacticalCardRecordKeys:[ranged?'tactical_cards:armory':'tactical_cards:gateway'],units:[unit('enemy',ranged?'marine':'zeratul')]},
    },
  });
  const phase=ranged?'assault':'combat';
  let state={...built.state,board:structuredClone(base.board),engagementScale:base.engagementScale,
    armyBuildingEngagementScale:base.armyBuildingEngagementScale,officialModelGapTransitPolicy:base.officialModelGapTransitPolicy,
    supplyLossLedger:base.supplyLossLedger,officialMissionRuntimeDescriptor:base.officialMissionRuntimeDescriptor,
    round:1,phase,stage:'activation_phases',activeSideKey:'player2',firstPlayerSideKey:'player2',
    phaseFirstActorByRound:{['1:'+phase]:{round:1,phase,chosenFirstActorSideKey:'player2'}},log:[]};
  const target=createOfficialSpecialUnitPieceV1(state,'player1',recordKey,'scarab');
  state.pieces.push(target);
  const enemy=state.pieces.find(piece=>piece.id==='enemy');
  const distance=ranged?6:(enemy.models[0].baseWidthInches+target.models[0].baseWidthInches)/2+0.15;
  for(const [piece,x,y] of [[target,21,18],[enemy,21-distance,18],[state.pieces.find(p=>p.id==='parent'),9,12]]){
    Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
    for(const [index,model] of piece.models.entries()){
      const slot=piece.models.length===6?[1,0,2,3,4,5][index]:index;
      const spacing=model.baseWidthInches+0.05;
      Object.assign(model,{isOnField:true,xInches:x-slot%3*spacing,yInches:y+Math.floor(slot/3)*spacing,elevation:'ground_level'});
    }
  }
  state=refreshOfficialReleaseRosterDerivedStateV2({context:inputs.context,state});
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-nimble-'+kind});
  const modifiers=projectOfficialCharacteristicStatusFamilyModifiersV1(state.officialCharacteristicStatusFamilySourceBundle,state,{pieceId:target.id});
  assert.equal(modifiers.eligibleEvadeAgainstAllAttacks,true);
  assert.ok(modifiers.applicableDefinitionIds.includes(nimble));
  assert.equal(projectOfficialCharacteristicStatusFamilyModifiersV1(state.officialCharacteristicStatusFamilySourceBundle,state,{pieceId:enemy.id}).eligibleEvadeAgainstAllAttacks,false);
  const caseDirectory=path.join(directory,kind);
  const roomId='wave4-nimble-'+kind;
  const bound=await bindWave4TurretRoom({inputs,state,directory:caseDirectory,sourceDefinitionIds:ids,
    characteristicRuntimeDefinitionIds:characteristicIds,runtimeOptions:{includeRanged:ranged,includeMelee:!ranged,includeHits:hits,
      includePrecisionChoices:ranged,includeArmourChoices:ranged,weaponDefinitionIds:ranged?[rifle]:[]},
    scenario:{kind:'wave4_scarab_nimble',engineeringGeometry:true,declaredInitialPositions:true,fullMatchAdmission:false}});
  const runtime=bound.runtime;
  const native=bound.open();
  let final,defence;
  try{
    const credentials=await native.create(roomId,bound.authority);
    const common={directory:caseDirectory,native,runtime,roomId,credentials};
    if(ranged){
      const attack=await commitWave3RangedBatchV1({...common,attackerSideKey:'player2',attackerPieceId:'enemy',
        targetPieceId:target.id,weaponName:'C-14 rifle',operationKey:'nimble',selectPoolParameters:timingParameters});
      assert.ok(attack.event.stages.evade.eligible);
      defence={threshold:attack.event.stages.evade.effectiveThreshold,rolls:attack.event.stages.evade.rolls};
    }else{
      const menu=runtime.enumerate(state);
      const domain=menu.parameterDomains.find(row=>hits?row.definitionId===shadow:row.actionType==='fight'&&row.pieceId==='enemy');
      assert.ok(domain,'SCARAB_NIMBLE_ATTACK_SOURCE_REQUIRED:'+kind);
      const raw=domain.sourceDomain||domain;
      const parameters=hits?{activeUnitId:'enemy',paymentCardInstanceIds:raw.parameterSchema.paymentCardInstanceIds.enum[0]}
        :{closeRanksMode:'decline',allocations:[{targetUnitId:target.id,dice:raw.constraints.declineCloseRanksAttackDice}],
          surgeTargetUnitId:raw.parameterSchema.properties.surgeTargetUnitId.enum[0],
          criticalTargetUnitId:raw.parameterSchema.properties.criticalTargetUnitId.enum[0]};
      await native.commit({roomId,credential:credentials.player2,operationKey:'attack',select:row=>row.domainId===domain.domainId,parameters:()=>parameters});
      if(hits){
        for(let step=0;step<12;step++){
          const {envelope}=await native.store.loadRoom(roomId);
          const world=envelope.state;
          if(!runtime.hits.hasPending(world))break;
          const pending=runtime.enumerate(world);
          const next=pending.parameterDomains[0];
          await native.commit({roomId,credential:credentials[world.activeSideKey],operationKey:'hits-'+envelope.stateRevision,
            ...(next?{select:row=>row.domainId===next.domainId,parameters:()=>timingParameters(next)}
              :{kind:'finite',select:row=>row.action.actionType===pending.candidates[0].actionType})});
        }
      }else await completeWave3MeleePoolsV1({...common,operationPrefix:'melee',selectPoolParameters:timingParameters});
      const {envelope}=await native.store.loadRoom(roomId);
      const damage=envelope.state.log.flatMap(row=>row.events||[]).find(row=>row.targetId===target.id
        &&row.type===(hits?'automatic_hits_damage':'close_combat_attack'));
      assert.equal(damage?.stages.evadeEligible,true);
      defence={threshold:damage.stages.evadeThreshold,rolls:damage.stages.evadeRolls};
    }
    final=await native.store.loadRoom(roomId);
    assert.ok(Number.isSafeInteger(defence.threshold)&&Array.isArray(defence.rolls));
  }finally{native.close();}
  const cold=bound.open({readOnly:true});
  try{
    await cold.restoreDependencies(roomId,bound.authority);
    const saved=await cold.store.loadReplayBundle(roomId);
    const journal=saved.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
    const replay=cold.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
    assert.equal(replay.ok,true);
    assert.deepEqual(replay.envelope,final.envelope);
    result.push({kind,definitionId:nimble,roomId,directoryRef:path.relative(root,caseDirectory),evade:defence,
      signedActions:journal.length,stateHash:final.envelope.stateHash,readOnlyColdReplay:true});
    console.log(JSON.stringify(result.at(-1)));
  }finally{cold.close();}
}
await atomicWrite(path.join(root,'docs/development/wave4/evidence/scarab-nimble.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_scarab_nimble_v1',status:'passed_scoped',results:result,
  newCompleteAtoms:0,sourceHeldDefinitions:39,fullMatchAdmission:false,modelCalls:0,trainingTruth:false,
},null,2)+'\n');
