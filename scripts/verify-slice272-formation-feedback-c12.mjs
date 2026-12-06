import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import * as facts from '../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=path.join(root,'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0');
const bytes=await fs.readFile(path.join(base,'workflow.json'),'utf8'),state=JSON.parse(bytes);
const read=ref=>fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const work=state.work.find(w=>w.failure?.detail?.repeatedReplyRef==='217fb87f0d6f011f3ce758593fc7c49dda83dc2874d3292bd9844300cd13b6a8');
const call=work.operationState.calls.at(-1),request=await read(call.requestRef),reply=await read(call.replyRef);
const out=await fs.mkdtemp(path.join(root,'build/slice272-formation-feedback-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const recovery=projectRosterWorkflowFeedbackRecoveryV1({work,request,reply});
  assert.equal(recovery?.repairKind,'formation_fact_address_feedback');
  assert.equal(recovery.additionalInvalidResultLimit,1);assert.equal(recovery.historyReset,false);
  const entries=state.evidence.map((e,i)=>({...e,number:i+1,validity:'current'}));
  const refreshed=await Promise.all(work.operationState.correction.errors.map(error=>facts.refreshRosterNativeFactNavigationV1({
    error,directory:entries,readArtifact:read,currentScope:state.scope})));
  assert.ok(refreshed.every(e=>e.sourceNavigation.version===2&&e.sourceNavigation.exactFieldHandles.length));
  assert.deepEqual(refreshed.map(e=>({code:e.code,pointer:e.pointer,number:e.number})),work.operationState.correction.errors.map(e=>({code:e.code,pointer:e.pointer,number:e.number})));
  const current=structuredClone(request);current.promptNodes.find(n=>n.kind==='local_contract_feedback').errors=refreshed;
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,request:current,reply}),null,'New feedback cannot reauthorize itself');
  const pending=structuredClone(work);pending.operationState.pending={requestRef:'pending'};
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:pending,request,reply}),null);
  const unrelated=structuredClone(work);unrelated.operationState.correction.errors.push({code:'native_fact_value_mismatch'});
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:unrelated,request,reply}),null);
  assert.equal(await fs.readFile(path.join(base,'workflow.json'),'utf8'),bytes);
  report.checks.push('actual stopped old contract gets one author correction; stored diagnostics refresh via current original-source navigation; new feedback/pending/unrelated failure cannot renew; no source or reply edits');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
