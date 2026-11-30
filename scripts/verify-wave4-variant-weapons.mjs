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
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inputs=await loadWave4ReaverInputs(root,{includeScarabGeometry:true,includeTalDarimVariantGeometry:true});
const {state:base}=createWave4TurretRoundScene(inputs);
const prefix=path.join(root,'build/wave4-web/reaver/variant-weapons-');
const resume=process.argv.find(arg=>arg.startsWith('--resume='))?.slice(9);
const directory=resume?path.resolve(root,resume):await fs.mkdtemp(prefix);
assert.ok(directory.startsWith(prefix));
const specs=[
  {id:'scarab',unit:'scarab',key:'scarab-detonation',weapon:'Scarab Detonation',roa:12,damage:1},
  {id:'solarite',unit:'solarite_scarab',key:'solarite-blast',weapon:'Solarite Blast',roa:5,damage:2,instant:true},
  {id:'phasing',unit:'phasing_scarab',key:'phase-blast',weapon:'Phase Blast',roa:6,damage:2,surge:true},
  {id:'slayer-ranged',unit:'slayer__stalker_',key:'particle-disruptors',weapon:'Particle Disruptors',roa:4,damage:2,ranged:true},
  {id:'slayer-melee',unit:'slayer__stalker_',key:'stomp',weapon:'Stomp',roa:2,damage:1},
];
const rosterUnit=(unitInstanceId,key)=>({unitInstanceId,recordKey:'army_units:'+key,compositionKind:'small',upgrades:[]});
const results=[];
for(const spec of specs){
  const ranged=!!spec.ranged,phase=ranged?'assault':'combat',generated=!spec.unit.startsWith('slayer');
  const definitionId=`unit:${spec.unit}/${spec.key}-${phase}-phase@1`,recordKey='army_units:'+spec.unit;
  const ids=[definitionId];
  const {state:rosterState}=createOfficialReleaseRosterStateV2({context:inputs.context,sourceDefinitionIds:ids,
    ...(generated?{additionalGeneratedUnitRecordKeys:[recordKey]}:{}),
    ...(ranged?{rangedWeaponDefinitionIds:ids}:{meleeWeaponDefinitionIds:ids}),
    includeAbilitySourcePhases:true,includeMelee:!ranged,canonicalResourceTypes:true,
    candidatesBySide:{
      player1:{sideKey:'player1',scaleId:'Standard',mineralBudget:2000,factionRecordKey:generated?'tactical_cards:nerazim':'tactical_cards:tal_darim',
        tacticalCardRecordKeys:generated?['tactical_cards:gateway']:['tactical_cards:forge'],units:[generated?rosterUnit('parent','reaver'):rosterUnit('actor',spec.unit)]},
      player2:{sideKey:'player2',scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:terran_armed_forces',
        tacticalCardRecordKeys:['tactical_cards:armory'],units:[rosterUnit('target','marauder')]},
    },
  });
  let state={...rosterState,board:structuredClone(base.board),engagementScale:base.engagementScale,
    armyBuildingEngagementScale:base.armyBuildingEngagementScale,officialModelGapTransitPolicy:base.officialModelGapTransitPolicy,
    officialMissionRuntimeDescriptor:base.officialMissionRuntimeDescriptor,supplyLossLedger:base.supplyLossLedger,
    round:1,phase,stage:'activation_phases',activeSideKey:'player1',firstPlayerSideKey:'player1',
    phaseFirstActorByRound:{['1:'+phase]:{round:1,phase,chosenFirstActorSideKey:'player1'}},log:[]};
  if(generated)state.pieces.push(createOfficialSpecialUnitPieceV1(state,'player1',recordKey,'actor'));
  const actor=state.pieces.find(row=>row.id==='actor'),target=state.pieces.find(row=>row.id==='target');
  const distance=ranged?6:(actor.models[0].baseWidthInches+target.models[0].baseWidthInches)/2+0.15;
  const positions={actor:[20-distance,18],target:[20,18],parent:[9,12]};
  for(const piece of state.pieces){
    const [x,y]=positions[piece.id];
    Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
    for(const [index,model] of piece.models.entries())Object.assign(model,{isOnField:true,elevation:'ground_level',
      xInches:x,yInches:y+index*(model.baseWidthInches+0.05)});
  }
  state=refreshOfficialReleaseRosterDerivedStateV2({context:inputs.context,state});
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-variant-'+spec.id});
  const caseDirectory=path.join(directory,spec.id),roomId='wave4-variant-weapon-'+spec.id;
  const bound=await bindWave4TurretRoom({inputs,state,directory:caseDirectory,sourceDefinitionIds:ids,characteristicRuntimeDefinitionIds:[],
    runtimeOptions:{includeRanged:ranged,includeMelee:!ranged,includeArmourChoices:ranged,includePrecisionChoices:ranged,
      ...(ranged?{weaponDefinitionIds:ids}:{meleeWeaponDefinitionIds:ids})},
    scenario:{kind:'wave4_variant_numeric_weapon',declaredInitialPositions:true,fullMatchAdmission:false}});
  const runtime=bound.runtime,native=bound.open();
  let final;
  try{
    const credentials=await native.create(roomId,bound.authority);
    const common={directory:caseDirectory,native,runtime,roomId,credentials};
    const starting=await native.store.loadRoom(roomId);
    const alreadyResolved=starting.envelope.state.log.flatMap(row=>row.events||[]).some(event=>
      event.type===(ranged?'ranged_attack':'close_combat_attack')&&event.weaponName===spec.weapon);
    if(ranged&&!alreadyResolved){
      const played=await commitWave3RangedBatchV1({...common,attackerSideKey:'player1',attackerPieceId:'actor',targetPieceId:'target',
        weaponName:spec.weapon,operationKey:'shot',selectPoolParameters:timingParameters});
      assert.equal(played.event.weaponName,spec.weapon);
    }else if(!alreadyResolved){
      const domain=runtime.enumerate(state).parameterDomains.find(row=>row.actionType==='fight'&&row.pieceId==='actor'&&row.weaponName===spec.weapon);
      assert.ok(domain,'WAVE4_VARIANT_FIGHT_DOMAIN_REQUIRED:'+spec.id);
      const raw=domain.sourceDomain||domain;
      assert.equal(raw.constraints.declineCloseRanksAttackDice,spec.roa);
      assert.equal(raw.constraints.enemyReactionAllowed,!spec.instant);
      const parameters={closeRanksMode:'decline',allocations:[{targetUnitId:'target',dice:spec.roa}],
        surgeTargetUnitId:spec.surge?'target':raw.parameterSchema.properties.surgeTargetUnitId.enum[0],
        criticalTargetUnitId:raw.parameterSchema.properties.criticalTargetUnitId.enum.at(-1)};
      await native.commit({roomId,credential:credentials.player1,operationKey:'fight',select:row=>row.domainId===domain.domainId,
        parameters:()=>parameters});
      await completeWave3MeleePoolsV1({...common,operationPrefix:'pools',selectPoolParameters:timingParameters});
    }
    final=await native.store.loadRoom(roomId);
  }finally{native.close();}
  const cold=bound.open({readOnly:true});
  try{
    await cold.restoreDependencies(roomId,bound.authority);
    const saved=await cold.store.loadReplayBundle(roomId);
    const journal=saved.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
    const event=journal.flatMap(row=>row.events).find(row=>row.type===(ranged?'ranged_attack':'close_combat_attack')&&row.weaponName===spec.weapon);
    assert.ok(event);
    const attack=journal.map(row=>{
      let action=row.action;
      while(action&&!action.meleePlan&&!action.rangedPlan)action=action.sourceAction||action.attackAction;
      return action;
    }).find(Boolean);
    const melee=ranged?null:attack.meleePlan.fightChancePlan.targets[0];
    const damagePerDie=ranged?event.stages.damage.damagePerDie:melee.damagePerDie;
    const dice=ranged?event.stages.hit.thresholdByDieIndex.length:melee.layout.hit;
    const attackers=ranged?attack.rangedPlan.eligibleAttackerModelIds.length:1;
    assert.equal(damagePerDie,spec.damage);
    assert.equal(dice,spec.roa*attackers);
    if(spec.surge){assert.equal(melee.pierceMatched,true);assert.equal(melee.layout.surge,1);}
    const replay=cold.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
    assert.equal(replay.ok,true);
    assert.deepEqual(replay.envelope,final.envelope);
    results.push({id:spec.id,definitionId,weaponName:event.weaponName,rateOfAttack:spec.roa,damagePerDieAgainstArmoured:damagePerDie,
      armouredTarget:true,nativeAttackResolved:true,roomId,directoryRef:path.relative(root,caseDirectory),signedActions:journal.length,
      stateHash:final.envelope.stateHash,readOnlyColdReplay:true});
    console.log(JSON.stringify(results.at(-1)));
  }finally{cold.close();}
}
await atomicWrite(path.join(root,'docs/development/wave4/evidence/variant-weapons.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_variant_weapons_v1',status:'passed_scoped',results,newCompleteAtoms:0,sourceHeldDefinitions:39,
  fullMatchAdmission:false,modelCalls:0,trainingTruth:false,
},null,2)+'\n');
