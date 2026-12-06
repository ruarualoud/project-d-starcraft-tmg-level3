import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
const {hashStarcraftTmgContract:hash}=await import(pathToFileURL(path.resolve('packages/authoritative-engine/referee-crypto-v1.mjs')));
const out=import.meta.dirname,read=async(f)=>JSON.parse(await fs.readFile(path.join(out,f),'utf8'));
const bindings=await read('arm-bindings.public.json'),fixture=await read('fixture.public.json');
assert.ok(bindings.previousStateHashesChecked>0);assert.equal(fixture.window,'before_armour_roll');
const results={},first={};
for(const m of ['record_only','visible']){
 const r=await read(m+'/result.public.json');assert.equal(r.inputHash,bindings.commonInputHash);assert.ok(r.decisionOk&&r.originalUnchanged);
 assert.equal(r.sourceStateHash,fixture.stateHash);assert.equal(r.applied.preRevision,fixture.revision);assert.equal(r.applied.postRevision,fixture.revision+1);
 assert.equal(r.applied.postHash,r.applied.replayHash);assert.equal(r.candidateId,r.proposal.domainId??r.proposal.actionKey);
 assert.ok(r.promptMeta.length>=2);assert.deepEqual(r.attempts.map(a=>a.prompt_assembly_hash),r.promptMeta.map(p=>p.hash));assert.ok(r.attempts.every(a=>a.status==='completed'));
 for(const p of r.promptMeta){
  const artifact=JSON.parse(gunzipSync(await fs.readFile(path.join(out,m,p.hash+'.prompt.private.gz'))));const {promptArtifactHash,...body}=artifact;assert.equal(hash(body),p.hash);assert.equal(promptArtifactHash,p.hash);
  const node=artifact.nodes.find(n=>n.nodeId==='follow-up-menu-evidence');assert.equal(!!node,m==='visible');
  if(node){assert.equal(node.content.unlistedCandidateStatus,'not_checked');assert.deepEqual(node.content.checked,[]);}
  if(!first[m])first[m]=artifact;
 }
 const rows=r.firstAndFinalSubmissions.filter(t=>['submit_planning','submit_decision'].includes(t.tool));
 results[m]={firstPlanning:rows.find(x=>x.stage==='planning'),finalPlanning:rows.filter(x=>x.stage==='planning').at(-1),finalAction:rows.filter(x=>x.stage==='action').at(-1),candidateId:r.candidateId,
  actualAction:r.applied.action.actionType,actualParameters:r.proposal.parameters,postHash:r.applied.postHash,successor:r.actualSuccessor,ms:r.wholeMs,decisionMs:r.decisionMs,providerCalls:r.attempts.length};
}
const old=first.record_only,newer=first.visible;
const ids=a=>a.nodes.map(n=>n.nodeId);assert.deepEqual(ids(newer).filter(id=>id!=='follow-up-menu-evidence'),ids(old));
const changedSharedNodes=old.nodes.filter(n=>n.nodeHash!==newer.nodes.find(x=>x.nodeId===n.nodeId).nodeHash).map(n=>n.nodeId);
const strip=a=>a.agentLoop.tools.map(t=>{const c=structuredClone(t);const p=c.function.parameters.properties?.lifecycleAssessment?.properties?.successorEvidenceRef;if(p)delete p.enum;return c;});
assert.deepEqual(strip(old),strip(newer));
const audit={verified:true,firstPromptAddedNodes:['follow-up-menu-evidence'],firstPromptOtherNodeDifferences:changedSharedNodes,firstPromptToolsOtherwiseIdentical:true,allProviderPromptHashesVerified:true,
 sourceInputHash:bindings.commonInputHash,sourceStateHash:fixture.stateHash,sourceLedgerRows:bindings.sourceHead.originalProviderRows.map(r=>[r.seat,r.count]),results,
 sameChosenDomain:results.visible.candidateId===results.record_only.candidateId,sameCanonicalProposal:hash(results.visible.actualParameters)===hash(results.record_only.actualParameters)&&results.visible.candidateId===results.record_only.candidateId,
 samePostHash:results.visible.postHash===results.record_only.postHash,memoryScope:'P2 original common pre-fork history only',model:bindings.model,clock:'per arm',trainingTruth:false};
await fs.writeFile(path.join(out,'comparison.public.json'),JSON.stringify(audit,null,2));
console.log(JSON.stringify({verified:true,changedSharedNodes,sameChosenDomain:audit.sameChosenDomain,samePostHash:audit.samePostHash,calls:Object.values(results).map(x=>x.providerCalls)}));