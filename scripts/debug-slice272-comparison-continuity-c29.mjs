// Actual C r14: a Plan-only revision restarted the initial question without
// the three completed value reviews, regressing to the rejected ability proxy.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1,authorizeRosterComparisonContinuationV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {assessRosterComparisonValueReviewV1} from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
import {rosterWorkflowResourceChoiceContractV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const out=await fs.mkdtemp(root+'build/slice272-comparison-continuity-c29-');
const read=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes),draft=await read(state.draftRef);
  assert.equal(draft.revision,14);
  const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:read});
  const id=cycle.id+':question:decision:plan-r14',old=state.work.find(w=>w.id===id);
  assert(old.resultRef);assert.equal(old.inputs.comparisonProgress,undefined);
  const source=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:read});
  const historyReviews=state.work.filter(w=>w.comparisonValueReviewCycleId===cycle.id&&w.resultRef);
  assert.equal(historyReviews.length,3);
  const before=structuredClone(state);before.work=before.work.filter(w=>w.id!==id);
  const beforeCycle=await assessRosterProductHypothesisCycleV1({state:before,draft,readArtifact:read});
  let issued;
  await progressRosterProductComparisonV1({state:before,draft,cycle:beforeCycle,allowDecision:true,
    run:{readArtifact:read,requestDecision:async q=>{issued=q;}}});
  assert(issued?.inputs.comparisonProgress,'Plan successor must receive completed comparison progress, not only original Teach');
  const progress=issued.inputs.comparisonProgress.value;
  assert.deepEqual(progress.reviewHistory.map(r=>r.resultRef),historyReviews.map(w=>w.resultRef));
  assert.equal(progress.currentPlanApproved,false);
  assert.equal(issued.inputs.previousComparisonProposal.scopeUsage,'historical_reference');
  assert.equal(progress.latestReview.resultRef,historyReviews.at(-1).resultRef);
  report.checks.push('Actual initial-author successor retains all three review references and the last reviewed proposal');
  const currentAssessment=await assessRosterComparisonValueReviewV1({state,draft,source,readArtifact:read});
  assert.equal(currentAssessment.status,'history_delivery_required');
  // Exercise the exact repair projection, not a newly invented proposal.
  const repaired=structuredClone(state),author=repaired.work.find(w=>w.id===source.authorWorkId);
  author.inputs={...author.inputs,...currentAssessment.repair.inputs};
  const stopped=await assessRosterComparisonValueReviewV1({state:repaired,draft,source,readArtifact:read});
  assert.equal(stopped.status,'stopped');assert.equal(stopped.reviewAttempt,4);
  let recovery;
  const policy={authorizationId:'c29-test-once',sourceReviewResultRef:historyReviews.at(-1).resultRef};
  const authorized=await authorizeRosterComparisonContinuationV1({state,draft,policy,
    run:{readArtifact:read,requestDecision:async q=>{recovery=q;}}});
  assert.equal(authorized.additionalReviewLimit,1);assert.equal(authorized.previousReviewCount,3);
  const granted=structuredClone(state),next={...author,id:recovery.id,inputs:recovery.inputs};
  granted.work.push(next);
  const after=await assessRosterComparisonValueReviewV1({state:granted,draft,
    source:{...source,authorWorkId:next.id},readArtifact:read});
  assert.equal(after.status,'required');assert.equal(after.reviewAttempt,4);
  assert.equal(after.reviewWindow.lifetimeRound,4,'Lifetime reviews must never reset');
  assert.equal(after.reviewWindow.maximumAttempts,4);assert.equal(after.mayDesign,false);
  const wrong=structuredClone(granted);wrong.work.at(-1).inputs.comparisonReviewAuthorization.value.sourceReviewResultRef='wrong';
  assert.equal((await assessRosterComparisonValueReviewV1({state:wrong,draft,source:{...source,authorWorkId:next.id},readArtifact:read})).status,'stopped');
  assert.equal((await authorizeRosterComparisonContinuationV1({state:granted,draft,policy,
    run:{readArtifact:read,requestDecision:()=>assert.fail('must be idempotent')}})).alreadyAuthorized,true);
  report.checks.push('Three failed reviews stay stopped; exact authorized recovery permits only fourth review, mismatched source stays stopped and authorization is idempotent');
  const rubric=rosterWorkflowResourceChoiceContractV1({role:'roster_workflow_final_review',inputs:{review:{value:{domainId:'component_choices'}}}});
  assert(rubric.calibration.some(c=>c.case.includes('selected subset')&&c.verdict==='requires_revision'));
  assert.equal(rubric.forceResourceExhaustion,false);report.checks.push('Resource reviewer distinguishes selected cards from unselected additions; no forced spending');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
