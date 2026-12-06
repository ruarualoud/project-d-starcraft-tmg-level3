import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
const [w,d]=process.argv.slice(2),load=f=>import(pathToFileURL(path.join(w,f))),read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const save=(file,o)=>fs.writeFile(path.join(d,file),JSON.stringify(o,null,2)+'\n',{flag:'wx',mode:0o600});
const mods=new Map(),digests={},hits={reused:0,rechecked:0};
globalThis.r424CacheHit=()=>hits.reused++;globalThis.r424CacheMiss=()=>hits.rechecked++;
for(const [name,file] of [['features','packages/ppo/knowledge-features-v2.mjs'],['host','scripts/support/starcraft-ppo-v31-host-v1.mjs'],['attack','packages/product-composition/official-blast-template-attack-runtime-v1.mjs']]){
 const url=pathToFileURL(path.join(w,file)).href,before=await fs.readFile(path.join(d,name+'-before.mjs'),'utf8');
 assert.equal(await fs.readFile(path.join(w,file),'utf8'),before);
 let code=await fs.readFile(path.join(d,name+'-trial.mjs'),'utf8');
 digests[file]=createHash('sha256').update(code).digest('hex');
 if(name==='attack'){
   const hit='=== hash(state)) return lastBlastDomain;', miss='    if (isBlast && current?.parameterKind';
   assert.ok(code.includes(hit)&&code.includes(miss));
   const capture='    const current = currentDomain(state, domain);';assert.ok(code.includes(capture));
   code=code.replace(capture,"    if(domain.actionType==='blast_template_attack' && !globalThis.r424Native)globalThis.r424Native={instantiate,state,domain,parameters};\n"+capture);
   code=code.replace(hit,'=== hash(state)) {globalThis.r424CacheHit();return lastBlastDomain;}').replace(miss,'    if(isBlast)globalThis.r424CacheMiss();\n'+miss);
 }
 mods.set(url,code);
}
registerHooks({load(url,ct,next){const row=next(url,ct);return mods.has(url)?{...row,source:mods.get(url)}:row;}});
const {loadPpoV31Inputs,openPpoV31Room,discreteParameters,enumeratePpoCandidates,knowledgeAtEnvelope}=await load('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {projectStarcraftTmgStateForViewerV3:project}=await load('packages/room-runtime/in-memory-room-v1.mjs');
const {encodeVisibleDecision}=await load('packages/ppo/decision-port-v1.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {encodeKnowledgeDecision}=await load('packages/ppo/knowledge-features-v2.mjs');
const {verifyPpoSeatKnowledge}=await load('scripts/support/starcraft-ppo-seat-visibility-audit.mjs');
const {applyAndReplayPpoBranch}=await load('scripts/support/starcraft-ppo-recovery-branch.mjs');
const {sample,seatSamplingStreams,replaySampledDecision,verifyPolicy}=await load('packages/ppo/actor-critic-v1.mjs');
const src=await read(path.join(d,'restored.public.json')),base=await read(path.join(d,'native-encoding.public.json')),witness=await read(path.join(d,'witness.private.json'));
assert.equal(base.encoded,false);assert.equal(base.acceptedNativeTarget,true);
const policy=await read(path.join(src.restoredRoom,'behavior-checkpoint.json'));verifyPolicy(policy);
const rng=seatSamplingStreams(2101),prefix=createHash('sha256');let previous=0;
for await(const line of createInterface({input:createReadStream(path.join(src.restoredRoom,'samples.ndjson')),crlfDelay:Infinity})){
 const s=JSON.parse(line);assert.equal(s.stateRevision,previous++);assert.equal(s.policyId,policy.policyId);
 replaySampledDecision(policy,s.observation,rng[s.toPlay],s);prefix.update(line+'\n');
}
assert.equal(previous,424);console.log('authenticated historical draws',previous);
const loaded=await loadPpoV31Inputs(w);
const host=await openPpoV31Room({loaded,directory:src.restoredRoom,roomId:src.room,matchId:src.room+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try {
 const aggregate=await host.native.store.loadOwnedRoom(src.room),start=aggregate.envelope,actor=witness.seat;
 assert.equal(start.stateHash,src.stateHash);assert.equal(start.journalHeadHash,src.receiptHash);
 const {engine}=host.native,legal=engine.legalSpace(start,{internalServerAuthority:true,sideKey:actor});
 assert.equal(legal.legalSpaceHash,base.legalSpaceHash);
 const outer=legal.parameterDomains[0],domain=outer.constraints?.delegateDomain??outer;
 const actual=new Set(domain.constraints.targets.filter(x=>!x.spotterModelId).map(x=>JSON.stringify([x.unitId,x.modelId])));
 assert.equal(actual.size,13);
 const all=discreteParameters(outer).rows,filtered=all.filter(p=>actual.has(JSON.stringify([p.primaryTargetUnitId,p.primaryTargetModelId])));
 const ownership=new Map(start.state.pieces.flatMap(p=>(p.models??[]).map(m=>[m.id,p.id])));
 assert.ok(all.every(p=>actual.has(JSON.stringify([p.primaryTargetUnitId,p.primaryTargetModelId]))===(ownership.get(p.primaryTargetModelId)===p.primaryTargetUnitId)));
 const beforeCpu=process.cpuUsage(),beforeMs=performance.now(),offered=[];
 const port={...host.rulePort,bindParameterQuery(state,seat){
   const q=host.rulePort.bindParameterQuery(state,seat);return (d,p)=>{offered.push(p);return q(d,p);};
 }};
 const menu=enumeratePpoCandidates(port,start,legal,policy.freeze.candidateVersion),cpu=process.cpuUsage(beforeCpu);
 assert.deepEqual(offered,filtered);assert.equal(menu.candidates.length,filtered.length);
 assert.ok(menu.candidates.some(c=>c.key===witness.candidate.key && hash(c.proposal)===hash(witness.candidate.proposal)));
 const timing={elapsedSeconds:(performance.now()-beforeMs)/1000,cpuSeconds:(cpu.user+cpu.system)/1e6,observedCache:{...hits}};
 function view(e,seat){
  const roomProjection={viewer:{seatKey:seat},room:{roomId:src.room,stateHash:e.stateHash,stateRevision:e.stateRevision},matchBinding:{bindingHash:e.matchBindingHash},state:project(e.state,seat)};
  const knowledge=knowledgeAtEnvelope(e,roomProjection,loaded.inputs.dataset,policy.freeze.candidateVersion,policy.encoderVersion);
  verifyPpoSeatKnowledge(e,knowledge,loaded.inputs.dataset,'open');return {roomProjection,knowledge};
 }
 for(const side of ['player1','player2'])view(start,side);
 const frame={...view(start,actor),freeze:policy.freeze,legalSpace:legal},obs=encodeVisibleDecision({...frame,candidates:menu.candidates});
 const visibleChoices=[];assert.deepEqual(encodeKnowledgeDecision({...frame,candidates:menu.candidates,onVisibleChoice:choice=>visibleChoices.push(choice)}),obs);
 assert.equal(visibleChoices.length,13);
 for(const v of visibleChoices){
   const p=v.parameters;assert.ok(p.primaryTargetUnitId.startsWith('opponent/unit/')&&p.primaryTargetModelId.startsWith(p.primaryTargetUnitId+'/model/'));
   assert.ok(Number.isSafeInteger(p.templateCenter.xMilliInches)&&Number.isSafeInteger(p.templateCenter.yMilliInches));
 }
 const bad=structuredClone(menu.candidates[0]);bad.proposal.parameters.primaryTargetModelId='undisclosed-model';
 assert.throws(()=>encodeVisibleDecision({...frame,candidates:[bad]}));
 const draw=sample(policy,obs,rng[actor]),chosen=menu.candidates[draw.index];
 await save('menu-trial.public.json',{previous,types:menu.coverage.map(x=>x.actionType),cartesian:all.length,queried:offered.length,accepted:menu.candidates.length,timing,featuresDiffer:new Set(obs.candidates.map(x=>JSON.stringify(x.features))).size,source:digests,trainingTruth:false});
 console.log('menu and observed features',JSON.stringify(timing));
 const post=applyAndReplayPpoBranch({engine,aggregate,start,legal,proposal:chosen.proposal,actor,purpose:'shock-cannon-r424'});
 assert.equal(post.stateRevision,425);
 for(const side of ['player1','player2'])view(post,side);
 assert.equal((await host.native.store.loadOwnedRoom(src.room)).envelope.journalHeadHash,start.journalHeadHash);
 await save('verification-trial.public.json',{room:src.room,revision:424,seed:2101,actor,previousDraws:previous,originalSamplesSha256:prefix.digest('hex'),stateHash:start.stateHash,receiptHash:start.journalHeadHash,legalSpaceHash:legal.legalSpaceHash,chosenKey:chosen.key,proposal:chosen.proposal,probabilities:draw.probabilities,rngAfter:rng[actor].state,postRevision:425,postStateHash:post.stateHash,action:chosen.semantic.actionType,sourceHashes:digests,timing,independentNativeReplay:true,bothSeatsAudited:true,trainingTruth:false});console.log('independent branch passed');
 const c=globalThis.r424Native;assert.ok(c);const minRejected=all.find(x=>!actual.has(JSON.stringify([x.primaryTargetUnitId,x.primaryTargetModelId])));
 assert.throws(()=>c.instantiate(c.state,c.domain,minRejected),/BLAST_TEMPLATE_PRIMARY_MODEL_INVALID/);
 const forged=structuredClone(c.domain);forged.weaponName+='!';
 assert.throws(()=>c.instantiate(c.state,forged,c.parameters),/BLAST_TEMPLATE_DOMAIN_STALE/);
 const altered=structuredClone(c.state);altered.scores.player1++;
 assert.notEqual(hash(altered),hash(c.state));
 assert.throws(()=>c.instantiate(altered,c.domain,c.parameters),/BLAST_TEMPLATE_DOMAIN_STALE/);
 await save('cache-boundaries.public.json',{revision:424,illegalModelStillRejected:true,forgedDomainWithValidIdRejected:true,changedBoardWithOldDomainRejected:true,hits,trainingTruth:false});console.log('cache boundaries passed');

}finally{host.native.store.close();}
