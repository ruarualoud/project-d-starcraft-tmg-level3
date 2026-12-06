import assert from 'node:assert/strict';
import {prepareRosterRubricQuoteRepairV1 as prepare, projectRosterRubricQuoteRepairRecoveryV1 as recover,
  rosterFinalFactReviewErrorsV1 as validate} from '../packages/roster-strategist/roster-final-fact-policy-v1.mjs';

const rubric='Check the rules and timing of the selected counter.',plan='If the opponent occupies the centre, screen with Marines.';
const id='final-review:r1:opponent_and_counters',error={code:'final_fact_claim_not_current',checkId:'q1'};
const claim={checkId:'q1',assessment:{kind:'current_fact_gap',claimQuote:rubric},evidenceNumbers:[1]};
const request={contextHash:'old',userMessage:'Review.',finalFactReviewState:{version:1},promptNodes:[
  {kind:'workflow_role_assignment',role:'roster_workflow_final_review',workId:id,inputs:{
    draft:{value:{revision:1}},review:{value:{obligations:[{checkId:'q1',originalQuestionContext:rubric}]}},
    claim0:{status:'read',validity:'current',evidenceId:'draft:r1:plan:counterResponses:0',value:{responseText:plan}}}},
  {kind:'local_contract_feedback',errors:[error],originalOutput:{checks:[claim]}}]};
const work={id,role:'roster_workflow_final_review',status:'needs_repair',
  failure:{code:'ROSTER_WORKFLOW_ROLE_CORRECTION_NOT_CONVERGED',dispatchOutcome:'completed_invalid'},
  operationState:{calls:[{replyRef:'paid'}],correction:{originalReplyRef:'paid',errors:[error]}}};
const reply={output:{command:{action:'repair',checkPatches:[{checkId:'q1',replacement:claim}]}}};
const focused=prepare(request),node=focused.promptNodes.at(-1);
assert.equal(node.issues[0].rejectedQuote,rubric);
assert.equal(node.currentPlanSources[0].declaredFields.responseText,plan);
assert.notEqual(focused.contextHash,request.contextHash);
assert.equal(prepare(focused),focused);
assert.equal(recover({work,request,reply}).additionalInvalidResultLimit,1);
assert.equal(recover({work,request:focused,reply}),null);
assert.equal(recover({work:{...work,operationState:{...work.operationState,pending:{}}},request,reply}),null);
const real=structuredClone(request);
real.promptNodes[0].inputs.claim0.value.responseText=rubric;
assert.equal(prepare(real),real);
const other=structuredClone(request);
other.promptNodes[1].originalOutput.checks[0].assessment.claimQuote='A different unsupported claim.';
assert.equal(prepare(other),other);
const verdict=(quote,draft)=>validate({request,checks:[{...claim,assessment:{...claim.assessment,claimQuote:quote}}],
  draft,lookup:()=>({kind:'tool_receipt'})});
assert.ok(verdict(rubric,{plan}).some(e=>e.code==='final_fact_claim_not_current'));
assert.deepEqual(verdict('This ability costs 9 gas.',{plan:'This ability costs 9 gas.'}),[]);
console.log('Rubric origin, single recovery, read-only claims and genuine factual audit verified.');
