import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {projectRosterDecisionEnvelopeV1,projectRosterDecisionEnvelopeRecoveryV1} from '../packages/roster-strategist/roster-decision-envelope-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const c=await read(out+'/case.json'),dir=c.base+'/workspace/decision-workflows/'+c.id;
const readArtifact=ref=>read(dir+'/artifacts/'+ref+'.json');
const report={status:'running',checks:[],realProviderCalls:0,nativeCalls:0};
try{
 for(let i=0;i<c.requests.length;i++){
  const request=await readArtifact(c.requests[i]),reply=await readArtifact(c.replies[i]),before=JSON.stringify(reply);
  const result=projectRosterStrategyRepairOutputV1({request,output:reply.output});
  await fs.writeFile(out+'/compiled-'+i+'.json',JSON.stringify(result));
  assert.deepEqual(result.errors,[]);assert.equal(result.output.action,'finish');
  assert.equal(result.wireOutput.action,'finish');assert.equal(result.output.decisions[0].disposition,'investigate');
  assert.deepEqual(result.output.decisions[0].nextInvestigation,reply.output.decisions[0].nextInvestigation);
  assert.deepEqual(result.output.decisions[0].alternatives,reply.output.decisions[0].alternatives);
  assert.equal(JSON.stringify(reply),before);report.checks.push('actual-paid-reply-'+i);
 }
 const request=await readArtifact(c.requests.at(-1)),reply=await readArtifact(c.replies.at(-1));
 for(const [name,change] of [
  ['conflicting-read',o=>{o.reads=[{evidenceNumber:1,pointer:'/'}];}],
  ['conflicting-disposition',o=>{o.decisions[0].disposition='retain';}],
  ['missing-choice',o=>{delete o.decisions[0].disposition;}],
  ['explicit-read-action',o=>{o.action='read';}],
 ]){
  const value=structuredClone(reply.output);change(value);
  const result=projectRosterDecisionEnvelopeV1({request,output:value});
  assert.deepEqual(result.projection,[]);assert.deepEqual(result.output,value);report.checks.push(name+'-not-reinterpreted');
 }
 const state=await read(dir+'/workflow.json'),work=state.work.find(w=>w.id===c.target);
 assert.equal(work.status,'ready');
 const recovery=await projectRosterDecisionEnvelopeRecoveryV1({state,work,readArtifact});
 await fs.writeFile(out+'/recovery-plan.json',JSON.stringify(recovery));
 assert.equal(recovery.originalReplyRef,c.replies.at(-1));report.checks.push('actual-paused-ready-eligible');
 for(const [name,change] of [
  ['pending',w=>{w.operationState.pending={phase:'provider_entered'};}],
  ['no-progress-stop',w=>{w.operationState.noProgressStop={reason:'retained'};}],
  ['already-revalidated',w=>{w.decisionEnvelopeRecoveryHistory=[recovery];}],
  ['stale-binding',w=>{const key=Object.keys(w.bindings)[0];assert(key);w.bindings[key]='changed';}],
 ]){
  const altered=structuredClone(work);change(altered);
  assert.equal(await projectRosterDecisionEnvelopeRecoveryV1({state,work:altered,readArtifact}),null);
  report.checks.push(name+'-recovery-rejected');
 }
 report.status='passed';
}catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/green.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
