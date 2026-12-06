// A1770: the wire schema allowed an empty resolution table, while its
// semantic validator required the exact authorized observation in that table.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {prepareRosterSourceReviewRequestV1} from '../packages/roster-strategist/roster-source-review-presentation-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {rosterScopedInquiryReviewErrorsV1,rosterReviewCheckPassedV1} from '../packages/roster-strategist/roster-review-data-questions-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes);
const read=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const event=state.events.find(e=>e.sequence===1770),work=state.work.find(w=>w.id===event.workId);
const call=work.operationState.calls.at(-1),request=await read(call.requestRef),reply=await read(call.replyRef);
const checks=[];
try{
  assert.equal(validate(request.responseFormat.schema,reply.output).ok,true,'Actual old wire accepted empty classification');
  const oldCheck=reply.output.checkPatches[0].replacement;
  assert.equal(oldCheck.dataQuestions.length,0);
  assert.equal(rosterScopedInquiryReviewErrorsV1({inputs:work.inputs,checks:[{...oldCheck,checkId:'question_coverage'}]})[0].code,'inquiry_review_predicate_coverage');
  const next=prepareRosterSourceReviewRequestV1(request);
  assert.equal(validate(next.responseFormat.schema,reply.output).ok,false,'Wire contract must reject the actual empty resolution table');
  const question=work.inputs.question.value.authorization.expectedNewObservation;
  const answer=structuredClone(reply.output);
  answer.checkPatches[0].replacement.dataQuestions=[{question,classification:'answered_fact',publicReason:'INJECTED protocol case: the exact authorized conditional witness is cited, not final Plan approval.',evidenceNumbers:[313,314]}];
  assert.equal(validate(next.responseFormat.schema,answer).ok,true);
  assert.deepEqual(rosterScopedInquiryReviewErrorsV1({inputs:work.inputs,checks:[{...answer.checkPatches[0].replacement,checkId:'question_coverage'}]}),[]);
  answer.checkPatches[0].replacement.dataQuestions[0].classification='necessary_fact';
  assert.equal(validate(next.responseFormat.schema,answer).ok,true);
  assert.equal(rosterReviewCheckPassedV1(answer.checkPatches[0].replacement),false,'Unresolved facts remain blocking');
  const recovery=projectRosterWorkflowFeedbackRecoveryV1({work,reply,request});
  assert.equal(recovery?.repairKind,'scoped_coverage_form');
  assert.equal(recovery.additionalInvalidResultLimit,1);
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,reply,request:next})?.repairKind==='scoped_coverage_form',false);
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
  checks.push({name:'actual_empty_resolution_rejected_and_explicit_answer_or_unresolved_supported',pass:true});
}catch(e){checks.push({name:'actual_empty_resolution_rejected_and_explicit_answer_or_unresolved_supported',pass:false,message:e.message});}
const out=await fs.mkdtemp(path.resolve('build/slice272-coverage-form-c12-'));
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,providerCalls:0,nativeCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
