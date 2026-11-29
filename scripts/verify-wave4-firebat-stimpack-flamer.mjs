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
const inputs=await loadWave4FirebatInputs(root);
const scene=createWave4FirebatScene(inputs,{kind:'ranged',compositionKind:'large',alliedRecordKey:'marine'});
for(const [pieceId,x] of [['enemy',18.3],['ally',22.1]]){
  for(const [index,model] of scene.state.pieces.find(piece=>piece.id===pieceId).models.entries()){
    const slot=[2,0,1,3,4,5][index];
    Object.assign(model,{xInches:x+(slot%2)*1.35,yInches:10.65+Math.floor(slot/2)*1.35});
  }
}
declareWave3EngineeringCoherencyV1(scene.state,{planIdPrefix:'wave4-stimpack-flamer'});
scene.sourceDefinitionIds.push(...OFFICIAL_FIREBAT_FLAMER_DEFINITION_IDS);
scene.roundDefinitionIds=[...scene.sourceDefinitionIds];
scene.runtimeOptions.includeFirebatFlamerAttack=true;
scene.scenario={...scene.scenario,flamerSubstitutionIncluded:true,fullRound:true};

const prefix=path.join(root,'build/wave4-web/firebat/stimpack-flamer-');
const resume=process.argv.find(arg=>arg.startsWith('--resume='))?.slice(9);
const directory=resume?path.resolve(root,resume):await fs.mkdtemp(prefix);
assert.ok(directory.startsWith(prefix)&&/^stimpack-flamer-[a-z0-9]{6}$/iu.test(path.basename(directory)));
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
function chooseBatch(candidate){
  const action=rawAction(candidate);
  const batch=action.attackAction||action;
  if(batch.selectedBatchId?.endsWith('::ally'))return 0;
  if(batch.selectedBatchId==='numeric')return 1;
  return 2;
}
function selectAction(state,menu){
  const stimpack=menu.parameterDomains.find(row=>row.definitionId===OFFICIAL_FIREBAT_STIMPACK_ID);
  if(stimpack)return {domain:stimpack};
  if(state.pendingOfficialBlastTemplateAttack||state.pendingOfficialRangedPrecisionChoice){
    const [domain]=menu.parameterDomains;
    if(domain)return {domain};
    return {candidate:[...menu.candidates].sort((left,right)=>chooseBatch(left)-chooseBatch(right))[0]};
  }
  const flamer=menu.parameterDomains.find(row=>row.actionType==='firebat_flamer_attack'&&row.pieceId==='firebat');
  if(flamer){
    const attacker=state.pieces.find(piece=>piece.id==='firebat');
    const [targetModel]=state.pieces.find(piece=>piece.id==='enemy').models;
    const [front]=attacker.models.filter(model=>model.yInches===12).sort((a,b)=>b.xInches-a.xInches);
    return {domain:flamer,parameters:{primaryTargetUnitId:'enemy',
      shots:[{attackerModelId:front.id,targetModelId:targetModel.id}]}};
  }
  const first=menu.candidates.find(row=>row.actionType==='choose_first_actor'&&rawAction(row).chosenFirstActorSideKey==='player1');
  if(first)return {candidate:first};
  const finish=menu.parameterDomains.find(row=>row.actionType==='finish_activation');
  if(finish)return {domain:finish};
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
    assert.ok(selected,'FIREBAT_STIMPACK_FLAMER_SUCCESSOR_REQUIRED');
    const result=await native.commit({roomId,credential:seats[selected.sideKey||state.activeSideKey],operationKey:'step-'+head.stateRevision,
      ...(domain?{select:row=>row.domainId===domain.domainId,parameters:()=>parameters||timingParameters(rawDomain(domain))}
        :{kind:'finite',select:row=>rawAction(row.action).actionType===rawAction(candidate).actionType
          &&rawAction(row.action).chosenFirstActorSideKey===rawAction(candidate).chosenFirstActorSideKey
          &&rawAction(row.action).attackAction?.selectedBatchId===rawAction(candidate).attackAction?.selectedBatchId
          &&rawAction(row.action).selectedBatchId===rawAction(candidate).selectedBatchId})});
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
assert.equal(state.pieces.find(piece=>piece.id==='firebat').damageMarker,2);
assert.ok(state.pieces.every(piece=>!piece.officialAbilityEffects?.some(effect=>effect.sourceDefinitionId===OFFICIAL_FIREBAT_STIMPACK_ID)));
assert.ok(!state.pendingOfficialBlastTemplateAttack&&!state.pendingOfficialRangedPrecisionChoice);
const events=journal.flatMap(row=>row.events);
const [stimpack]=events.filter(row=>row.type==='stimpack_resolved');
assert.equal(stimpack?.damageMarkerAfter-stimpack?.damageMarkerBefore,2);
assert.equal(events.filter(row=>row.type==='ranged_weapon_completed'&&row.pieceId==='firebat').length,1);
const [declaration]=events.filter(row=>row.type==='firebat_flamer_declared');
assert.equal(declaration?.flamerModelIds.length,1);
assert.ok(declaration.numericModelIds.length>0);
assert.ok(declaration.flamerModelIds.every(id=>!declaration.numericModelIds.includes(id)));
const hitPools=journal.map(row=>({revision:row.postStateRevision,action:rawAction(row.action)}))
  .filter(row=>row.action.actionType==='roll_ranged_attack_hit_pool');
assert.ok(hitPools.length>=3&&hitPools.every(row=>row.action.precisionValue===3));
const choices=events.filter(row=>row.type==='ranged_precision_choice_committed');
assert.ok(choices.some(row=>row.convertedFailedHitDieIndices.length>0));
assert.ok(choices.every(row=>row.convertedFailedHitDieIndices.length<=3&&row.defenceDiceRolled===false));
const attacks=events.filter(row=>row.type==='ranged_attack'&&row.pieceId==='firebat');
assert.equal(attacks[0]?.targetId,'ally');
assert.equal(attacks.filter(row=>row.firebatBatchKind==='numeric').length,1);
assert.ok(attacks.some(row=>row.templateBatch?.mainTarget&&row.targetId==='enemy'));
assert.ok(attacks.some(row=>row.casualtyModelIds.length||row.postDamageMarker>0));
assert.ok(attacks.filter(row=>row.templateBatch).every(row=>row.stages.effects.surgeRolls.length===0));
assert.deepEqual(attacks[0].stages.effects.surgeResults,[]);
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
  precisionPools:hitPools.map(({revision,action})=>({revision,precision:action.precisionValue,batchId:action.attackAction.selectedBatchId})),
  batches:attacks.map(({targetId,firebatBatchKind,firebatBatchId,stages,casualtyModelIds})=>({
    targetId,kind:firebatBatchKind,batchId:firebatBatchId,attackDice:stages.hit.dice,armourDice:stages.armour.dice,
    surgeRolls:stages.effects.surgeRolls,surgeResults:stages.effects.surgeResults,casualtyModelIds})),
  weaponCompletions:1,cleanupRemovedStimpack:true,coldReplay:true,geometryMillimetres:[190,60],
  engineeringOnly:true,sourceHeldDefinitions:39,newGameAtoms:0,fullMatchAdmission:false,modelCalls:0,trainingTruth:false};
await atomicWrite(path.join(root,'docs/development/wave4/evidence/firebat-stimpack-flamer.public.json'),JSON.stringify(proof,null,2)+'\n');
console.log(JSON.stringify(proof));
