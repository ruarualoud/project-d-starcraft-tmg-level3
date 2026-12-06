// Exact stopped A/B sources, not a blanket no-progress retry grant.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),out=await fs.mkdtemp(path.join(root,'build/slice272-postfix-recovery-c12-'));
const cases=[['A','slice272-product-generation-v645-t3ajbN','decision-462f5bda-8a48-4637-b720-e106a6d4edc0','current_read_availability'],
  ['B','slice272-product-generation-v645-UqljZ4','decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7','delegated_comparison_binding_edit']];
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  for(const [arm,dir,id,kind] of cases){
    const base=path.join(root,'build',dir,'workspace/decision-workflows',id);
    const bytes=await fs.readFile(path.join(base,'workflow.json'),'utf8'),state=JSON.parse(bytes);
    const work=state.work.find(w=>w.failure),call=work.operationState.calls.at(-1);
    const request=JSON.parse(await fs.readFile(path.join(base,'artifacts',call.requestRef+'.json'),'utf8'));
    const reply=JSON.parse(await fs.readFile(path.join(base,'artifacts',call.replyRef+'.json'),'utf8'));
    const recovery=projectRosterWorkflowFeedbackRecoveryV1({work,request,reply});
    assert.equal(recovery?.repairKind,kind,arm+' needs the precise post-fix handoff');
    assert.equal(recovery.additionalInvalidResultLimit,1);assert.equal(recovery.historyReset,false);
    assert.equal(recovery.finalApprovalGranted,false);assert.equal(recovery.nativeReplayed,false);
    const newRequest=structuredClone(request);
    if(arm==='A')Object.assign(newRequest.promptNodes.find(n=>n.kind==='immutable_read_progress'),{version:2,scope:'current_request'});
    else newRequest.promptNodes.find(n=>n.kind==='work_order_edit_command').comparisonBindingEditVersion=1;
    assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,request:newRequest,reply}),null,'New contract must not renew grant');
    const pending=structuredClone(work);pending.operationState.pending={requestRef:call.requestRef};
    assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:pending,request,reply}),null,'Never duplicate an in-flight request');
    const other=structuredClone(work);other.failure.detail.reason='unrelated_no_progress';
    assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:other,request,reply}),null);
    assert.equal(await fs.readFile(path.join(base,'workflow.json'),'utf8'),bytes);
    report.checks.push(arm+': precise old failure gets one confirmation; repaired/other/pending cases do not; original state unchanged');
  }
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
