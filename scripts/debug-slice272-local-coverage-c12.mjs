// Actual A1564: the local Goliath observation was answered, but coverage
// classified its whole parent ledger and sent the method to another unit.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {rosterScopedInquiryReviewErrorsV1,rosterWorkflowAcceptanceStageV1} from '../packages/roster-strategist/roster-review-data-questions-v1.mjs';
import {rosterInquiryReviewStageMismatchV1} from '../packages/roster-strategist/roster-inquiry-review-stage-v1.mjs';
import {projectRosterSourceReviewRepairHandoffV1} from '../packages/roster-strategist/roster-source-review-repair-handoff-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes);
const readArtifact=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const event=state.events.find(e=>e.sequence===1564),review=state.work.find(w=>w.id===event.workId);
const owner=state.work.find(w=>w.id===review.experimentSourceReviewOf),checks=(await readArtifact(event.resultRef)).value.checks;
const checksOut=[];
try{
  const question=review.inputs.question.value,local=question.authorization.expectedNewObservation;
  assert.notEqual(local,question.necessaryQuestions[0]);
  const errors=rosterScopedInquiryReviewErrorsV1({inputs:review.inputs,checks});
  assert.ok(errors.some(e=>e.code==='inquiry_review_unassigned_blocker'),'Original reply wrongly made the parent ledger a local blocker');
  const stage=rosterWorkflowAcceptanceStageV1(review);
  assert.deepEqual(stage.predicateOwnership.questions,[local]);
  assert.deepEqual(stage.predicateOwnership.parentQuestions,question.necessaryQuestions);
  assert.equal(stage.predicateOwnership.parentQuestionsResolved,false);
  const scoped=structuredClone(checks);
  scoped[0].dataQuestions=[{...checks[0].dataQuestions[0],question:local,classification:'answered_fact'}];
  assert.deepEqual(rosterScopedInquiryReviewErrorsV1({inputs:review.inputs,checks:scoped}),[]);
  const mismatch=await rosterInquiryReviewStageMismatchV1({review,readArtifact});
  assert.ok(mismatch?.unassignedPredicateErrors?.length);
  const repair=await projectRosterSourceReviewRepairHandoffV1({state,owner,review,failedClaimReviewIds:[],readArtifact});
  assert.ok(repair,'Actual unfinished downstream method must return to its source judge');
  assert.equal(repair.nativeReplay,false);assert.equal(repair.factsApproved,false);assert.equal(repair.historyReset,false);
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
  checksOut.push({name:'local_observation_not_parent_ledger_is_coverage_identity_and_old_misroute_is_reassessed',pass:true});
}catch(e){checksOut.push({name:'local_observation_not_parent_ledger_is_coverage_identity_and_old_misroute_is_reassessed',pass:false,message:e.message,code:e.code});}
const out=await fs.mkdtemp(path.resolve('build/slice272-local-coverage-c12-'));
const report={status:checksOut.every(c=>c.pass)?'passed':'failed',checks:checksOut,providerCalls:0,nativeCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
