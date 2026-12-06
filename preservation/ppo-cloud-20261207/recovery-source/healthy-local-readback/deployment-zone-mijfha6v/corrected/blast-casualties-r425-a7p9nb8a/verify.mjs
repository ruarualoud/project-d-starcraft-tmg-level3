import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
const [w,d]=process.argv.slice(2),product=process.argv.includes('--product'),load=rel=>import(pathToFileURL(path.join(w,rel))),read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const output=(file,data)=>fs.writeFile(path.join(d,file),JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600});
const rel='packages/ppo/defender-casualty-v1.mjs',url=pathToFileURL(path.join(w,rel)).href;
const before=await fs.readFile(path.join(d,'casualties-before.mjs'),'utf8'),updated=await fs.readFile(path.join(d,'casualties-trial.mjs'),'utf8');
assert.equal(await fs.readFile(path.join(w,rel),'utf8'),product?updated:before);
const sourceHashes={[rel]:createHash('sha256').update(updated).digest('hex')};
const baselineUrl=url+'?casualtyBefore',encoderFile=path.join(w,'packages/ppo/knowledge-features-v2.mjs'),encoderUrl=pathToFileURL(encoderFile).href;
const encoderBefore=encoderUrl+'?casualtyBefore';
registerHooks({load(id,ct,next){const res=next(id,ct);
 if(id===url && !product)return {...res,source:updated};
 if(id===baselineUrl)return {...res,source:before};
 if(id===encoderBefore)return {...res,source:String(res.source).replace("'./defender-casualty-v1.mjs'","'./defender-casualty-v1.mjs?casualtyBefore'")};
 return res;}});
const old=await import(baselineUrl),{encodeKnowledgeDecision:oldEncode}=await import(encoderBefore);
const {loadPpoV31Inputs,openPpoV31Room,enumeratePpoCandidates,knowledgeAtEnvelope,discreteParameters}=await load('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {readDefenderCasualtySelection}=await load(rel);
const {projectStarcraftTmgStateForViewerV3:project}=await load('packages/room-runtime/in-memory-room-v1.mjs');
const {encodeKnowledgeDecision:encode}=await load('packages/ppo/knowledge-features-v2.mjs');
const {sample,seatSamplingStreams,replaySampledDecision,verifyPolicy}=await load('packages/ppo/actor-critic-v1.mjs');
const {verifyPpoSeatKnowledge}=await load('scripts/support/starcraft-ppo-seat-visibility-audit.mjs');
const {applyAndReplayPpoBranch}=await load('scripts/support/starcraft-ppo-recovery-branch.mjs');
const src=await read(path.join(d,'restored.public.json')),pending=await read(path.join(d,'pending.public.json')),room=src.room,policy=await read(path.join(src.restoredRoom,'behavior-checkpoint.json'));
assert.equal(pending.actingSeat,pending.nativeDefendingSeat);verifyPolicy(policy);const actor=pending.actingSeat;
const streams=seatSamplingStreams(2101),prefix=createHash('sha256');let total=0;
for await(const line of createInterface({input:createReadStream(path.join(src.restoredRoom,'samples.ndjson')),crlfDelay:Infinity})){
 const s=JSON.parse(line);assert.equal(s.stateRevision,total++);replaySampledDecision(policy,s.observation,streams[s.toPlay],s);prefix.update(line+'\n');
}
assert.equal(total,425);console.log('samples reproduced',total);
const loaded=await loadPpoV31Inputs(w),host=await openPpoV31Room({loaded,directory:src.restoredRoom,roomId:room,matchId:room+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try{
 const a=await host.native.store.loadOwnedRoom(room),start=a.envelope,engine=host.native.engine;
 assert.equal(start.stateHash,src.stateHash);assert.equal(start.journalHeadHash,src.receiptHash);
 const legal=engine.legalSpace(start,{internalServerAuthority:true,sideKey:actor});assert.equal(legal.parameterDomains.length,1);
 const outer=legal.parameterDomains[0],native=outer.constraints?.delegateDomain??outer;assert.equal(native.parameterKind,'official_blast_template_casualty_selection_v1');
 assert.equal(native.constraints.defenderSideKey,actor);assert.equal(native.sideKey,actor);
 const menu=enumeratePpoCandidates(host.rulePort,start,legal,policy.freeze.candidateVersion);assert.ok(menu.candidates.length>0);
 function frame(e,seat){
  const roomProjection={viewer:{seatKey:seat},room:{roomId:room,stateHash:e.stateHash,stateRevision:e.stateRevision},matchBinding:{bindingHash:e.matchBindingHash},state:project(e.state,seat)};
  const knowledge=knowledgeAtEnvelope(e,roomProjection,loaded.inputs.dataset,policy.freeze.candidateVersion,policy.encoderVersion);
  verifyPpoSeatKnowledge(e,knowledge,loaded.inputs.dataset,'open');return {roomProjection,knowledge};
 }
 for(const side of ['player1','player2'])frame(start,side);
 const ctx={...frame(start,actor),freeze:policy.freeze,legalSpace:legal,candidates:menu.candidates};
 let oldError=null;try{oldEncode(ctx);}catch(e){oldError=e.message;}
 const missing=old.explicitDefenderCasualtySamples(native,actor)===null && !discreteParameters(outer).rows.length;
 assert.ok(oldError||missing,'original decision must have a real encoding or selection gap');
 const visible=[];const obs=encode({...ctx,onVisibleChoice:value=>visible.push(value)});
 const chosenModels=menu.candidates.map((row,index)=>{
  const selection=readDefenderCasualtySelection(native,row.proposal.parameters,actor);
  assert.ok(selection);const ids=selection.casualtyModelIds;assert.ok(ids.length && ids.length===native.constraints.casualtyCount);
  const refs=ids.map(id=>ctx.knowledge.refs.get(id));
  assert.ok(refs.every(v=>v?.startsWith(ctx.knowledge.refs.get(native.pieceId)+'/model/')&&v.startsWith('self/unit/')));
  assert.ok(refs.every(v=>JSON.stringify(visible[index]).includes(JSON.stringify(v))));
  for(const id of ids)assert.ok(!JSON.stringify(visible[index]).includes(JSON.stringify(id)));
  if(row.proposal.parameters.casualtySelectionHash)assert.ok(!JSON.stringify(visible[index]).includes(row.proposal.parameters.casualtySelectionHash));
  return ids;
 });
 const fake=structuredClone(menu.candidates[0]);
 if('casualtySelectionHash' in fake.proposal.parameters)fake.proposal.parameters.casualtySelectionHash='unbound-selection';
 else fake.proposal.parameters.casualtyModelIds=['unbound-model'];
 assert.throws(()=>encode({...ctx,candidates:[fake]}));
 const draw=sample(policy,obs,streams[actor]),chosen=menu.candidates[draw.index],ids=chosenModels[draw.index];
 const base={room,revision:425,postRevision:426,seed:2101,actor,previousDraws:total,stateHash:start.stateHash,receiptHash:start.journalHeadHash,legalSpaceHash:legal.legalSpaceHash,
  originalSamplesSha256:prefix.digest('hex'),originalEncodingError:oldError,originalCandidateGap:missing,nativeMode:native.constraints.selectionMode,optionCount:menu.candidates.length,
  casualtyCount:ids.length,visibleOwnSelections:true,invalidSelectionRejected:true,action:chosen.semantic.actionType,sourceHashes,chosenKey:chosen.key,proposal:chosen.proposal,rngAfter:streams[actor].state,probabilities:draw.probabilities,trainingTruth:false};
 console.log('admitted native defender options',base.optionCount,base.nativeMode,'original issue',oldError||'empty menu');
 if(product){
  const verified=await read(path.join(d,'verification-trial.public.json'));
  for(const [k,v] of Object.entries(base))assert.deepEqual(v,verified[k],k);
  await output('verification.public.json',{...verified,productionModuleReadback:true});
 }else{
  const post=applyAndReplayPpoBranch({engine,aggregate:a,start,legal,proposal:chosen.proposal,actor,purpose:'blast-casualties-r425'});
  assert.equal(post.stateRevision,426);
  for(const side of ['player1','player2'])frame(post,side);
  const target=start.state.pieces.find(p=>p.id===native.pieceId),after=post.state.pieces.find(p=>p.id===native.pieceId);
  assert.ok(ids.every(id=>target.models.some(m=>m.id===id && !m.isDestroyed && m.isOnField)));
  assert.ok(ids.every(id=>!after?.models.some(m=>m.id===id&&!m.isDestroyed&&m.isOnField)));
  assert.equal((await host.native.store.loadOwnedRoom(room)).envelope.journalHeadHash,start.journalHeadHash);
  await output('verification-trial.public.json',{...base,postStateHash:post.stateHash,removedSelectedModels:true,bothSeatsAudited:true,independentNativeReplay:true});
 }
 console.log('verified',product?'product':'independent branch');
}finally{host.native.store.close();}
