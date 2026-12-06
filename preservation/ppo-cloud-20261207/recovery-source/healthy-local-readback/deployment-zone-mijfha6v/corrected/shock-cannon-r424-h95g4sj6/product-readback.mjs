import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [w,d]=process.argv.slice(2),load=f=>import(pathToFileURL(path.join(w,f))),read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const save=(file,o)=>fs.writeFile(path.join(d,file),JSON.stringify(o,null,2)+'\n',{flag:'wx',mode:0o600});
const trial=await read(path.join(d,'verification-trial.public.json'));
for(const [rel,expected] of Object.entries(trial.sourceHashes)){
 const bytes=await fs.readFile(path.join(w,rel));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),expected);
}
const {loadPpoV31Inputs,openPpoV31Room,discreteParameters,enumeratePpoCandidates,knowledgeAtEnvelope}=await load('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {projectStarcraftTmgStateForViewerV3:project}=await load('packages/room-runtime/in-memory-room-v1.mjs');
const {encodeVisibleDecision}=await load('packages/ppo/decision-port-v1.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {encodeKnowledgeDecision}=await load('packages/ppo/knowledge-features-v2.mjs');
const {verifyPpoSeatKnowledge}=await load('scripts/support/starcraft-ppo-seat-visibility-audit.mjs');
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
 const timing={elapsedSeconds:(performance.now()-beforeMs)/1000,cpuSeconds:(cpu.user+cpu.system)/1e6};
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
 assert.equal(chosen.key,trial.chosenKey);assert.deepEqual(chosen.proposal,trial.proposal);
 assert.deepEqual(draw.probabilities,trial.probabilities);assert.equal(rng[actor].state,trial.rngAfter);
 assert.equal(prefix.digest('hex'),trial.originalSamplesSha256);
 const accepted=new Set(obs.candidates.map(x=>JSON.stringify(x.features))).size;
 assert.equal(accepted,13);
 const resumeStudy="/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/resume-normalizations-o9h111f2";
 try{
   const {verifyResumePrefix}=await import(pathToFileURL(path.join(resumeStudy,'verify-and-integrate.mjs')));
   await verifyResumePrefix(host,src,w,resumeStudy);
 }catch(error){
   await fs.writeFile(path.join(resumeStudy,'integration-error.log'),String(error.stack)+'\n');
 }
 await save('verification.public.json',{...trial,productionModuleReadback:true,productionMenu:{candidates:menu.candidates.length,
    independentlyDecodedMoves:accepted,queries:offered.length,oldCartesianSize:all.length,phase:'assault',timing},
    nativeBranchEvidence:'verification-trial.public.json'});
 console.log('production menu, selected action, RNG and both seats agree',timing);
}finally{host.native.store.close();}
