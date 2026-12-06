// Real E7Jbhw author repeatedly selected answered question 1. Check precise
// diagnostics and the actual author command; never alter a paid reply/ledger.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {rosterDecisionInvestigationErrorV1} from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
import {prepareRosterAuthorCommandV1,projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {focusRosterWorkflowCorrectionRequestV1} from '../packages/roster-strategist/roster-workflow-correction-context-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),dir=root+'/build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const read=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const work=state.work.find(w=>w.id==='product:initial-army-and-plan:investigation:decision');
const call=work.operationState.calls.at(-1),request=await read(call.requestRef),reply=await read(call.replyRef);
const mapped=projectRosterAuthorCommandV1({request,output:reply.output});assert.deepEqual(mapped.errors,[]);
const decision=mapped.output.decisions[0],before=JSON.stringify(decision);
const out=await fs.mkdtemp(root+'/build/slice272-inquiry-selection-feedback-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  if(!process.argv.includes('--remaining')){
  const error=rosterDecisionInvestigationErrorV1(decision);
  assert.equal(error.code,'bounded_investigation_authorization_invalid');
  assert.equal(error.selection?.selectedQuestions[0]?.classification,'answered_fact',
    'The actual invalid selection must identify the already-answered predicate, not only return a generic instruction');
  assert.deepEqual(error.pendingQuestionNumbers,[1]);
  assert.deepEqual(error.selection.eligibleQuestionNumbers,[]);
  assert.equal(error.selection.nextAppendedQuestionNumber,4);
  report.checks.push('actual answered-fact selection has exact identity/classification and append address; remains invalid');
  }else report.reusedPassedEvidence='build/slice272-inquiry-selection-feedback-c12-MpPU9F/report.json: checks[0]';
  const base={...request,responseFormat:request.strategyRepairState.originalResponseFormat,
    promptNodes:request.promptNodes.filter(n=>n.kind!=='strategy_semantic_repair').map(n=>n.kind==='local_contract_feedback'
      ?{...n,originalOutput:structuredClone(request.strategyRepairState.originalOutput)}:n)};
  const command=prepareRosterAuthorCommandV1(base);assert(command);
  const node=command.promptNodes.find(n=>n.kind==='strategy_semantic_repair');
  assert.equal(node.inquirySelectionVersion,1);
  assert.equal(node.inquirySelection.selectedQuestions[0].questionNumber,1);
  assert.equal(node.inquirySelection.nextAppendedQuestionNumber,4);
  const focus=await focusRosterWorkflowCorrectionRequestV1({request:base,
    publishContext:async()=>({id:'synthetic-context',evidenceNumber:9999,title:'fixture',kind:'interpretation'})});
  assert(focus.request.promptNodes.find(n=>n.kind==='local_correction_context').questionNumbers.includes(1),
    'The chosen question and its evidence must remain in focus, including old diagnostics missing explicit numbers');
  const recovery=projectRosterWorkflowFeedbackRecoveryV1({work,request,reply});
  assert.equal(recovery?.repairKind,'inquiry_selection_feedback');
  assert.equal(recovery.additionalInvalidResultLimit,1);
  const upgraded=structuredClone(request);upgraded.promptNodes.find(n=>n.kind==='strategy_semantic_repair').inquirySelectionVersion=1;
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,request:upgraded,reply}),null,'no repeated recovery under the repaired contract');
  report.checks.push('author command and focused context show selected predicate; old feedback gets one nonrenewable recovery');
  const next=structuredClone(decision);
  next.dataQuestions.push({question:'Synthetic different candidate fact, not strategic proof',classification:'necessary_fact',publicReason:'Fixture only',evidenceNumbers:[]});
  next.nextInvestigation.questionNumbers=[4];next.nextInvestigation.proofContract.obligations[0].questionNumber=4;
  assert.equal(rosterDecisionInvestigationErrorV1(next),null,'explicit new query allowed without reopening an answered predicate');
  assert.equal(JSON.stringify(decision),before);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('explicit new predicate accepted; original paid answer and workflow unchanged');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
