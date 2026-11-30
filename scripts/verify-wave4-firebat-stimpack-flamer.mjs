import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadWave4FirebatInputs} from './compile-wave4-firebat.mjs';
import {createWave4FirebatScene} from './support/wave4-firebat-room-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {OFFICIAL_FIREBAT_FLAMER_DEFINITION_IDS,OFFICIAL_FIREBAT_STIMPACK_ID} from '../packages/source-data/official-firebat-source-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const melee=process.argv.includes('--melee');
const inputs=await loadWave4FirebatInputs(root);
const scene=createWave4FirebatScene(inputs,melee
  ?{kind:'melee',upgrades:[{upgradeName:'Need A Light?'}],alliedRecordKey:'marine'}
  :{kind:'ranged',compositionKind:'large',alliedRecordKey:'marine'});
if(melee){
  for(const model of scene.state.pieces.find(piece=>piece.id==='ally').models)model.xInches-=14.5;
}else{
  for(const [pieceId,x] of [['enemy',18.3],['ally',22.1]]){
    for(const [index,model] of scene.state.pieces.find(piece=>piece.id===pieceId).models.entries()){
      const slot=[2,0,1,3,4,5][index];
      Object.assign(model,{xInches:x+(slot%2)*1.35,yInches:10.65+Math.floor(slot/2)*1.35});
    }
  }
}
declareWave3EngineeringCoherencyV1(scene.state,{planIdPrefix:'wave4-stimpack-flamer'});
scene.sourceDefinitionIds.push(...OFFICIAL_FIREBAT_FLAMER_DEFINITION_IDS);
scene.roundDefinitionIds=[...scene.sourceDefinitionIds];
scene.runtimeOptions.includeFirebatFlamerAttack=true;
if(melee)scene.runtimeOptions.includeFirebatFlamerFight=true;
scene.scenario={...scene.scenario,flamerSubstitutionIncluded:true,fullRound:true};

const prefix=path.join(root,'build/wave4-web/firebat/stimpack-flamer-'+(melee?'melee-':''));
const resume=process.argv.find(arg=>arg.startsWith('--resume='))?.slice(9);
const directory=resume?path.resolve(root,resume):await fs.mkdtemp(prefix);
assert.ok(directory.startsWith(prefix)&&/^[a-z0-9]{6}$/iu.test(directory.slice(prefix.length)));
const roomId='wave4-firebat-'+path.basename(directory);
console.log(JSON.stringify({directoryRef:path.relative(root,directory),roomId}));
const bound=await bindWave4TurretRoom({...scene,inputs,directory});
const native=bound.open();

function rawDomain(domain){
  while(domain.sourceDomain)domain=domain.sourceDomain;
  return domain;
}
function rawAction(action){
  while(action.sourceAction)action=action.sourceAction;
  return action;
}
function batchId(action){
  const batch=action.attackAction||action;
  return batch.selectedBatchId||batch.meleePlan?.firebatBatchId;
}
function chooseBatch(candidate){
  const id=batchId(rawAction(candidate));
  if(id?.endsWith('::ally'))return 0;
  if(id==='numeric')return 1;
  return 2;
}
function selectAction(state,menu){
  const stimpack=menu.parameterDomains.find(row=>row.definitionId===OFFICIAL_FIREBAT_STIMPACK_ID);
  if(stimpack)return {domain:stimpack};
  if(state.pendingOfficialBlastTemplateAttack||state.pendingOfficialRangedPrecisionChoice||state.pendingOfficialFirebatMeleeAttack){
    const [domain]=menu.parameterDomains;
    if(domain)return {domain};
    return {candidate:melee?menu.candidates[0]:[...menu.candidates].sort((left,right)=>chooseBatch(left)-chooseBatch(right))[0]};
  }
  const flamer=menu.parameterDomains.find(row=>row.actionType===(melee?'firebat_flamer_fight':'firebat_flamer_attack')
    &&row.pieceId==='firebat');
  if(flamer){
    const [targetModel]=state.pieces.find(piece=>piece.id==='enemy').models;
    if(melee){
      const {declineCloseRanksEffectiveRateOfAttack,declineCloseRanksContributingModelIds,
        declineCloseRanksFightingModelIds}=rawDomain(flamer).constraints;
      const dice=(declineCloseRanksContributingModelIds.length-1)*declineCloseRanksEffectiveRateOfAttack;
      assert.ok(dice>0);
      return {domain:flamer,parameters:{closeRanksMode:'decline',primaryTargetUnitId:'enemy',
        attackerModelId:declineCloseRanksFightingModelIds[0],targetModelId:targetModel.id,
        allocations:[{targetUnitId:'enemy',dice}]}};
    }
    const attacker=state.pieces.find(piece=>piece.id==='firebat');
    const [front]=attacker.models.filter(model=>model.yInches===12).sort((a,b)=>b.xInches-a.xInches);
    return {domain:flamer,parameters:{primaryTargetUnitId:'enemy',
      shots:[{attackerModelId:front.id,targetModelId:targetModel.id}]}};
  }
  const first=menu.candidates.find(row=>row.actionType==='choose_first_actor'&&rawAction(row).chosenFirstActorSideKey==='player1');
  if(first)return {candidate:first};
  const finish=menu.parameterDomains.find(row=>row.actionType==='finish_activation');
  if(finish)return {domain:finish};
  const fight=menu.parameterDomains.find(row=>row.actionType==='fight');
  if(fight){
    const raw=rawDomain(fight);
    if(!Array.isArray(raw.constraints.targetUnitIds))return {domain:fight};
    const [targetUnitId]=raw.constraints.targetUnitIds;
    const effectTarget=key=>{
      const targets=raw.parameterSchema.properties[key].enum;
      return targets.includes(targetUnitId)?targetUnitId:targets[0];
    };
    return {domain:fight,parameters:{closeRanksMode:'decline',
      allocations:[{targetUnitId,dice:raw.constraints.declineCloseRanksAttackDice}],
      surgeTargetUnitId:effectTarget('surgeTargetUnitId'),criticalTargetUnitId:effectTarget('criticalTargetUnitId')}};
  }
  if(menu.parameterDomains.length===1)return {domain:menu.parameterDomains[0]};
  return {candidate:menu.candidates.find(row=>row.actionType==='pass')||menu.candidates[0]};
}

let final,journal;
try {
  const seats=await native.create(roomId,bound.authority);
  for(let step=0;step<45;step++){
    const head=await native.store.loadRoom(roomId);
    const state=head.envelope.state;
    if(state.round===2&&state.phase==='movement')break;
    const menu=bound.runtime.enumerate(state,{matchBinding:head.envelope.matchBinding});
    const {domain,candidate,parameters}=selectAction(state,menu);
    const selected=domain||candidate;
    assert.ok(selected,'FIREBAT_STIMPACK_FLAMER_SUCCESSOR_REQUIRED:'+state.phase+':'+state.activeSideKey+':'
      +menu.parameterDomains.map(row=>row.actionType).join(','));
    const result=await native.commit({roomId,credential:seats[selected.sideKey||state.activeSideKey],operationKey:'step-'+head.stateRevision,
      ...(domain?{select:row=>row.domainId===domain.domainId,parameters:()=>parameters||timingParameters(rawDomain(domain))}
        :{kind:'finite',select:row=>rawAction(row.action).actionType===rawAction(candidate).actionType
          &&rawAction(row.action).chosenFirstActorSideKey===rawAction(candidate).chosenFirstActorSideKey
          &&batchId(rawAction(row.action))===batchId(rawAction(candidate))})});
    assert.equal(result.idempotentReplayVerified,true);
    console.log(JSON.stringify({revision:head.stateRevision+1,phase:state.phase,actionType:selected.actionType}));
  }
  final=await native.store.loadRoom(roomId);
  const bundle=await native.store.loadReplayBundle(roomId);
  journal=bundle.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
}finally{native.close();}

const state=final.envelope.state;
assert.equal(state.round,2);
assert.equal(state.phase,'movement');
assert.equal(state.officialMissionRuntimeState.scoringHistory.length,1);
if(!melee)assert.equal(state.pieces.find(piece=>piece.id==='firebat').damageMarker,2);
assert.ok(state.pieces.every(piece=>!piece.officialAbilityEffects?.some(effect=>effect.sourceDefinitionId===OFFICIAL_FIREBAT_STIMPACK_ID)));
assert.ok(!state.pendingOfficialBlastTemplateAttack&&!state.pendingOfficialRangedPrecisionChoice&&!state.pendingOfficialFirebatMeleeAttack);
const events=journal.flatMap(row=>row.events);
const [stimpack]=events.filter(row=>row.type==='stimpack_resolved');
assert.equal(stimpack?.damageMarkerAfter-stimpack?.damageMarkerBefore,2);
const completedType=melee?'firebat_melee_weapon_completed':'ranged_weapon_completed';
assert.equal(events.filter(row=>row.type===completedType&&row.pieceId==='firebat').length,1);
const [declaration]=events.filter(row=>row.type===(melee?'firebat_flamer_fight_declared':'firebat_flamer_declared'));
const templateModelIds=melee?[declaration?.templateModelId]:declaration?.flamerModelIds;
assert.ok(templateModelIds.length===1&&templateModelIds[0]);
assert.ok(declaration.numericModelIds.length>0);
assert.ok(templateModelIds.every(id=>!declaration.numericModelIds.includes(id)));
const hitPools=journal.map(row=>({revision:row.postStateRevision,action:rawAction(row.action)}))
  .filter(row=>row.action.pieceId==='firebat'&&row.action.actionType===(melee?'roll_melee_attack_hit_pool':'roll_ranged_attack_hit_pool'))
  .map(({revision,action})=>({revision,precision:melee
    ?action.attackAction?.meleePlan?.fightChancePlan.activePrecisionValue:action.precisionValue,batchId:batchId(action)}));
assert.ok(hitPools.length&&hitPools[0].precision===3);
const choices=events.filter(row=>row.type===(melee?'melee_precision_choice_committed':'ranged_precision_choice_committed'));
assert.ok(choices.some(row=>row.convertedFailedHitDieIndices.length>0));
if(melee){
  assert.ok(choices.every(row=>row.futureDiceRolled===false));
  assert.ok(choices.reduce((total,row)=>total+row.convertedFailedHitDieIndices.length,0)<=3);
}else{
  assert.ok(hitPools.length>=3&&hitPools.every(row=>row.precision===3));
  assert.ok(choices.every(row=>row.convertedFailedHitDieIndices.length<=3&&row.defenceDiceRolled===false));
}
const attacks=events.filter(row=>row.type===(melee?'close_combat_attack':'ranged_attack')&&row.pieceId==='firebat');
if(!melee)assert.equal(attacks[0]?.targetId,'ally');
assert.equal(attacks.filter(row=>!row.templateBatch).length,1);
assert.ok(attacks.some(row=>row.templateBatch?.mainTarget&&row.targetId==='enemy'));
assert.ok(attacks.some(row=>row.casualtyModelIds.length||row.postDamageMarker>0));
const batches=attacks.map(({targetId,templateBatch,firebatBatchKind,firebatBatchId,stages,casualtyModelIds})=>({
  targetId,kind:melee?(templateBatch?'flamer':'numeric'):firebatBatchKind,batchId:firebatBatchId,
  attackDice:melee?stages.hitRolls.length:stages.hit.dice,armourDice:melee?stages.armourRolls.length:stages.armour.dice,
  surgeRolls:melee?stages.surgeRolls:stages.effects.surgeRolls,
  surgeResults:melee?(stages.surgeResult?[stages.surgeResult]:[]):stages.effects.surgeResults,casualtyModelIds}));
assert.ok(batches.filter(row=>row.kind==='flamer').every(row=>row.surgeRolls.length===0));
const spillover=batches.find(row=>row.targetId==='ally');
assert.deepEqual(spillover?.surgeResults,[]);
const cold=bound.open({readOnly:true});
try {
  await cold.restoreDependencies(roomId,bound.authority);
  const {initialEnvelope}=await cold.store.loadReplayBundle(roomId);
  const replay=cold.engine.replay({initialEnvelope,journal});
  assert.ok(replay.ok);
  assert.deepEqual(replay.envelope,final.envelope);
}finally{cold.close();}

const proof={schema:'starcraft_tmg_wave4_firebat_stimpack_flamer_v1',status:'passed_scoped_full_round',
  directoryRef:path.relative(root,directory),roomId,signedActions:journal.length,stateHash:final.envelope.stateHash,
  round:state.round,phase:state.phase,stimpackNonLethalDamage:2,precisionUsedBeforeDefence:true,
  precisionPools:hitPools,batches,...(melee?{melee:true,sharedPrecisionSpent:choices.reduce(
    (total,row)=>total+row.convertedFailedHitDieIndices.length,0)}:{}),
  weaponCompletions:1,cleanupRemovedStimpack:true,coldReplay:true,geometryMillimetres:[190,60],
  engineeringOnly:true,sourceHeldDefinitions:39,newGameAtoms:0,fullMatchAdmission:false,modelCalls:0,trainingTruth:false};
const evidence=melee?'firebat-stimpack-flamer-melee.public.json':'firebat-stimpack-flamer.public.json';
await atomicWrite(path.join(root,'docs/development/wave4/evidence',evidence),JSON.stringify(proof,null,2)+'\n');
console.log(JSON.stringify(proof));
