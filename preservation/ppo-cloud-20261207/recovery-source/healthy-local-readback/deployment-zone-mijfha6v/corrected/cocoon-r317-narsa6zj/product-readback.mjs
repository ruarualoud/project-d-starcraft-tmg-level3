import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const [work, dir]=process.argv.slice(2);
const read=async f=>JSON.parse(await fs.readFile(f,'utf8'));
const moduleAt=file=>import(pathToFileURL(path.join(work,file)));
const [proof,src,gap]=await Promise.all(['verification-trial.public.json','restored.public.json','reproduced.public.json'].map(p=>read(path.join(dir,p))));
for(const [url,expected] of Object.entries(proof.sourceHashes)){
  assert.equal(createHash('sha256').update(await fs.readFile(fileURLToPath(url))).digest('hex'),expected);
}
const {loadPpoV31Inputs,openPpoV31Room,enumeratePpoCandidates,knowledgeAtEnvelope}=await moduleAt('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {projectStarcraftTmgStateForViewerV3:project}=await moduleAt('packages/room-runtime/in-memory-room-v1.mjs');
const {encodeVisibleDecision}=await moduleAt('packages/ppo/decision-port-v1.mjs');
const {evaluate}=await moduleAt('packages/ppo/actor-critic-v1.mjs');
const {verifyPpoSeatKnowledge}=await moduleAt('scripts/support/starcraft-ppo-seat-visibility-audit.mjs');
const policy=await read(path.join(src.restoredRoom,'behavior-checkpoint.json')),loaded=await loadPpoV31Inputs(work);
const host=await openPpoV31Room({loaded,directory:src.restoredRoom,roomId:src.room,matchId:src.room+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try{
 const {envelope}=await host.native.store.loadOwnedRoom(src.room),actor=proof.actor;
 assert.equal(envelope.stateHash,proof.stateHash);assert.equal(envelope.journalHeadHash,src.receiptHash);
 const legal=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:actor});
 assert.equal(legal.legalSpaceHash,gap.legalSpaceHash);
 const domain=legal.parameterDomains.find(x=>x.domainId===gap.actualNativeSubset[0].id);
 assert.ok(domain);
 const small=enumeratePpoCandidates(host.rulePort,envelope,{...legal,finiteActions:[],parameterDomains:[domain]},policy.freeze.candidateVersion);
 assert.equal(small.candidates.length,proof.accepted[0].count);
 assert.ok(small.candidates.some(row=>proof.branches.some(branch=>branch.key===row.key&&branch.domainId===domain.domainId)));
 const roomProjection={viewer:{seatKey:actor},room:{roomId:src.room,stateHash:envelope.stateHash,stateRevision:envelope.stateRevision},matchBinding:{bindingHash:envelope.matchBindingHash},state:project(envelope.state,actor)};
 const knowledge=knowledgeAtEnvelope(envelope,roomProjection,loaded.inputs.dataset,policy.freeze.candidateVersion,policy.encoderVersion);
 verifyPpoSeatKnowledge(envelope,knowledge,loaded.inputs.dataset,'closed');
 const observation=encodeVisibleDecision({roomProjection,knowledge,legalSpace:legal,candidates:small.candidates,freeze:policy.freeze});
 const out=evaluate(policy,observation);
 assert.ok(Number.isFinite(out.value)&&out.probabilities.length===small.candidates.length&&out.probabilities.every(Number.isFinite));
 const result={...proof,productionModuleReadback:true,normalEntryCoverage:{nativeFullLegalSpaceHash:legal.legalSpaceHash,isolatedActionDomain:domain.domainId,actingSeatEncodedAndScored:true,matchingBranch:true,candidateCount:small.candidates.length},fullMenuAndIndependentReplaysSource:'verification-trial.public.json'};
 await fs.writeFile(path.join(dir,'verification.public.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log('production features and native proposals verified',small.candidates.length);
}finally{host.native.store.close();}
