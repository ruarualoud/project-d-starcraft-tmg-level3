import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [w,d]=process.argv.slice(2),imp=f=>import(pathToFileURL(path.join(w,f))),read=f=>fs.readFile(f,'utf8').then(JSON.parse);
const {loadPpoV31Inputs,openPpoV31Room,enumeratePpoCandidates,knowledgeAtEnvelope}=await imp('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {applyAndReplayPpoBranch}=await imp('scripts/support/starcraft-ppo-recovery-branch.mjs');
const {projectStarcraftTmgStateForViewerV3:project}=await imp('packages/room-runtime/in-memory-room-v1.mjs');
const {encodeVisibleDecision}=await imp('packages/ppo/decision-port-v1.mjs');
const {sample,seatSamplingStreams,replaySampledDecision,verifyPolicy}=await imp('packages/ppo/actor-critic-v1.mjs');
const {hashStarcraftTmgContract:hash}=await imp('packages/authoritative-engine/referee-crypto-v1.mjs');
const {verifyPpoSeatKnowledge}=await imp('scripts/support/starcraft-ppo-seat-visibility-audit.mjs');
const restored=await read(path.join(d,'restored.public.json')),dir=restored.restoredRoom,roomId=restored.room,policy=await read(path.join(dir,'behavior-checkpoint.json'));
const before=await read(path.join(d,'diagnosis.public.json'));assert.ok(Object.values(before.rows).every(r=>r.policyCandidates.length===0));
verifyPolicy(policy);const streams=seatSamplingStreams(2102),digest=createHash('sha256');let total=0;
for await(const line of createInterface({input:createReadStream(path.join(dir,'samples.ndjson')),crlfDelay:Infinity})){
 const s=JSON.parse(line);assert.equal(s.stateRevision,total++);assert.equal(s.policyId,policy.policyId);replaySampledDecision(policy,s.observation,streams[s.toPlay],s);digest.update(line+'\n');
}
assert.equal(total,restored.revision);console.log('authenticated draws',total);
const loaded=await loadPpoV31Inputs(w),host=await openPpoV31Room({loaded,directory:dir,roomId,matchId:roomId+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try{
 const aggregate=await host.native.store.loadOwnedRoom(roomId),start=aggregate.envelope,{engine}=host.native,actor=before.actual.sideKey;
 assert.equal(start.stateHash,restored.stateHash);assert.equal(start.journalHeadHash,restored.receiptHash);
 function view(env,seat){
  const roomProjection={viewer:{seatKey:seat},room:{roomId,stateHash:env.stateHash,stateRevision:env.stateRevision},matchBinding:{bindingHash:env.matchBindingHash},state:project(env.state,seat)};
  const knowledge=knowledgeAtEnvelope(env,roomProjection,loaded.inputs.dataset,policy.freeze.candidateVersion,policy.encoderVersion);verifyPpoSeatKnowledge(env,knowledge,loaded.inputs.dataset,'closed');
  return {roomProjection,knowledge};
 }
 const legal=engine.legalSpace(start,{internalServerAuthority:true,sideKey:actor});
 const menu=enumeratePpoCandidates(host.rulePort,start,legal,policy.freeze.candidateVersion);
 assert.deepEqual(menu.candidates.map(c=>c.semantic.actionType),['pass']);assert.equal(legal.finiteActions.length,1);
 const other=engine.legalSpace(start,{internalServerAuthority:true,sideKey:'player1'});assert.deepEqual(other.finiteActions,[]);assert.deepEqual(other.parameterDomains,[]);
 const prior=streams[actor].state;
 const observation=encodeVisibleDecision({...view(start,actor),legalSpace:legal,candidates:menu.candidates,freeze:policy.freeze});view(start,'player1');
 const draw=sample(policy,observation,streams[actor]);assert.deepEqual(draw.probabilities,[1]);
 const chosen=menu.candidates[draw.index],after=applyAndReplayPpoBranch({engine,aggregate,start,legal,proposal:chosen.proposal,actor,purpose:'r303-native-pass'});
 assert.equal(after.state.phase,'cleanup');assert.equal(after.stateRevision,304);const t='special:1:infested_missile_turret:1';assert.equal(after.state.pieces.find(p=>p.id===t).activatedPhases.combat,false);
 const events=after.state.log.slice(start.state.log.length).flatMap(entry=>entry.events??[]);
 const pass=events.find(e=>e.type==='combat_pass'&&e.sideKey===actor);
 assert.ok(pass?.engagedUnitIds.includes(t));assert.deepEqual(pass.remainingEngagedUnitIds,[]);
 assert.ok(events.some(e=>e.type==='phase_advanced'&&e.fromPhase==='combat'&&e.phase==='cleanup'&&e.round===start.state.round));
 view(after,'player1');view(after,'player2');
 const next=engine.legalSpace(after,{internalServerAuthority:true,sideKey:after.state.firstPlayerSideKey});assert.ok(next.finiteActions.length+next.parameterDomains.length>0);
 const live=await host.native.store.loadOwnedRoom(roomId);assert.equal(live.envelope.stateHash,start.stateHash);
 const proof={revision:total,room:roomId,stateHash:start.stateHash,receiptHash:start.journalHeadHash,previousDraws:total,originalSamplesSha256:digest.digest('hex'),seed:2102,policyId:policy.policyId,actor,source:'unit:infested_missile_turret/structure-any-phase@1',oldCandidates:0,candidates:menu.candidates.length,legalSpaceHash:legal.legalSpaceHash,proposal:chosen.proposal,actionKey:chosen.key,observationHash:hash(observation),index:draw.index,probabilities:draw.probabilities,rngBefore:prior,rngAfter:streams[actor].state,postRevision:after.stateRevision,postStateHash:after.stateHash,phase:after.state.phase,events:events.map(e=>e.type),ruleSha256:createHash('sha256').update(await fs.readFile(path.join(w,'packages/rule-atoms/official-combat-pass-executor-v2.mjs'))).digest('hex'),nextActions:next.finiteActions.map(i=>i.action.actionType),bothSeatsAudited:true,independentNativeReplay:true,countsAsCampaignMatch:false,trainingTruth:false};await fs.writeFile(path.join(d,'verification.public.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(proof));
}finally{host.native.store.close();}
