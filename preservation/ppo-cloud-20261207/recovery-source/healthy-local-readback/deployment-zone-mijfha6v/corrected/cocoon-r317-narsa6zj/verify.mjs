import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [w,d]=process.argv.slice(2),imp=f=>import(pathToFileURL(path.join(w,f))),read=f=>fs.readFile(f,'utf8').then(JSON.parse);
import {registerHooks} from 'node:module';
const useTrial=process.argv.includes('--trial');
const modules=new Map();
for(const [rel,base] of [['scripts/support/starcraft-ppo-spatial-candidates-v4.mjs','spatial'],['packages/ppo/knowledge-features-v2.mjs','features']]){
 const href=pathToFileURL(path.join(w,rel)).href;
 const current=await fs.readFile(path.join(w,rel),'utf8'),changed=await fs.readFile(path.join(d,base+'-trial.mjs'),'utf8');
 if(useTrial)assert.equal(current,await fs.readFile(path.join(d,base+'-before.mjs'),'utf8'));
 else assert.equal(current,changed);
 modules.set(href,changed);
}
if(useTrial)registerHooks({load(id,opts,next){const r=next(id,opts);return modules.has(id)?{...r,source:modules.get(id)}:r;}});
const {loadPpoV31Inputs,openPpoV31Room,enumeratePpoCandidates,knowledgeAtEnvelope}=await imp('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {applyAndReplayPpoBranch}=await imp('scripts/support/starcraft-ppo-recovery-branch.mjs');
const {projectStarcraftTmgStateForViewerV3:project}=await imp('packages/room-runtime/in-memory-room-v1.mjs');
const {encodeVisibleDecision}=await imp('packages/ppo/decision-port-v1.mjs');
const {sample,seatSamplingStreams,replaySampledDecision,verifyPolicy}=await imp('packages/ppo/actor-critic-v1.mjs');
const {hashStarcraftTmgContract:hash}=await imp('packages/authoritative-engine/referee-crypto-v1.mjs');
const {verifyPpoSeatKnowledge}=await imp('scripts/support/starcraft-ppo-seat-visibility-audit.mjs');
const restored=await read(path.join(d,'restored.public.json')),dir=restored.restoredRoom,roomId=restored.room,policy=await read(path.join(dir,'behavior-checkpoint.json'));
const before=await read(path.join(d,'reproduced.public.json'));assert.equal(before.actualNativeSubset.length,1);assert.ok(before.actualNativeSubset.every(r=>r.accepted===0));
verifyPolicy(policy);const streams=seatSamplingStreams(2102),digest=createHash('sha256');let total=0;
for await(const line of createInterface({input:createReadStream(path.join(dir,'samples.ndjson')),crlfDelay:Infinity})){
 const s=JSON.parse(line);assert.equal(s.stateRevision,total++);assert.equal(s.policyId,policy.policyId);replaySampledDecision(policy,s.observation,streams[s.toPlay],s);digest.update(line+'\n');
}
assert.equal(total,restored.revision);console.log('authenticated draws',total);
const loaded=await loadPpoV31Inputs(w),host=await openPpoV31Room({loaded,directory:dir,roomId,matchId:roomId+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try{
 const aggregate=await host.native.store.loadOwnedRoom(roomId),start=aggregate.envelope,{engine}=host.native,actor=before.seat;
 assert.equal(start.stateHash,restored.stateHash);assert.equal(start.journalHeadHash,restored.receiptHash);
 function view(env,seat){
  const roomProjection={viewer:{seatKey:seat},room:{roomId,stateHash:env.stateHash,stateRevision:env.stateRevision},matchBinding:{bindingHash:env.matchBindingHash},state:project(env.state,seat)};
  const knowledge=knowledgeAtEnvelope(env,roomProjection,loaded.inputs.dataset,policy.freeze.candidateVersion,policy.encoderVersion);verifyPpoSeatKnowledge(env,knowledge,loaded.inputs.dataset,'closed');
  return {roomProjection,knowledge};
 }
 const legal=engine.legalSpace(start,{internalServerAuthority:true,sideKey:actor});
 const menu=enumeratePpoCandidates(host.rulePort,start,legal,policy.freeze.candidateVersion);

 const targets=before.actualNativeSubset.map(row=>row.id);
 const found=targets.map(id=>menu.candidates.filter(row=>row.proposal.domainId===id));
 assert.ok(found.every(options=>options.length>0),'missing respawn domain must become selectable');
 for(const seat of ['player1','player2'])view(start,seat);
 const observation=encodeVisibleDecision({...view(start,actor),legalSpace:legal,candidates:menu.candidates,freeze:policy.freeze});
 const draw=sample(policy,observation,streams[actor]),chosen=menu.candidates[draw.index];
 const gapOptions=found[0];const distinct=new Map(gapOptions.map(row=>[row.proposal.parameters.placementPlan.placements.length,row]));
 assert.ok(distinct.has(1),'expected a real return');
 console.log('menu',menu.candidates.length,'respawn options',gapOptions.length,'counts',Array.from(distinct.keys()),'chosen',chosen.semantic.actionType);
 const branches=[];
 for(const row of new Map([chosen,...distinct.values()].map(row=>[row.key,row])).values()){
   const post=applyAndReplayPpoBranch({engine,aggregate,start,legal,proposal:row.proposal,actor,purpose:'r317-'+row.key.slice(0,12)});
   assert.equal(post.stateRevision,318);
   for(const seat of ['player1','player2'])view(post,seat);
   if(gapOptions.some(option=>option.key===row.key)){
     const params=row.proposal.parameters,own=id=>start.state.pieces.find(p=>p.id===id),changed=post.state.pieces.find(p=>p.id===params.activeUnitId);
     const prior=own(params.activeUnitId);
     const gain=changed.currentModels-prior.currentModels;
     if(gain!==params.placementPlan.placements.length)console.log('post respawn events',post.state.log.slice(start.state.log.length).flatMap(e=>(e.events??[]).map(x=>x.type)));
     assert.equal(gain,params.placementPlan.placements.length);
     assert.equal(changed.currentSupply,prior.currentSupply);
     for(const placement of params.placementPlan.placements){
       const child=changed.models.find(m=>m.id===placement.modelId);
       assert.ok(child.isOnField&&!child.isDestroyed);
       assert.equal(Math.round(child.xInches*1000),placement.xMilliInches);assert.equal(Math.round(child.yInches*1000),placement.yMilliInches);
     }
   }
   branches.push({key:row.key,action:row.semantic.actionType,domainId:row.proposal.domainId,postStateHash:post.stateHash,events:post.state.log.slice(start.state.log.length).flatMap(e=>(e.events??[]).map(x=>x.type))});
   console.log('replayed',row.semantic.actionType);
 }
 assert.equal((await host.native.store.loadOwnedRoom(roomId)).envelope.journalHeadHash,start.journalHeadHash);
 const sourceHashes={};
 for(const [url,source] of modules){
   sourceHashes[url]=createHash('sha256').update(source).digest('hex');
 }
 const proof={room:roomId,revision:317,seed:2102,previousDraws:total,originalSamplesSha256:digest.digest('hex'),stateHash:start.stateHash,receiptHash:start.journalHeadHash,
   legalSpaceHash:legal.legalSpaceHash,actor,sourceHashes,accepted:found.map(options=>({action:options[0].semantic.actionType,count:options.length})),
   chosenKey:chosen.key,proposal:chosen.proposal,rngAfter:streams[actor].state,probabilities:draw.probabilities,
   postStateHash:branches.find(b=>b.key===chosen.key).postStateHash,postRevision:318,branches,respawnCounts:[...distinct.keys()],trialOverlay:useTrial,
   bothSeatsAudited:true,independentNativeReplay:true,trainingTruth:false};
 await fs.writeFile(path.join(d,useTrial?'verification-trial.public.json':'verification.public.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
}finally{host.native.store.close();}
