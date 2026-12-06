// Actual B stopped after its third value review. Exercise the explicit product
// continuation API, never edit production checkpoints or invoke a Provider.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {authorizeRosterComparisonContinuationV1,assessRosterProductHypothesisCycleV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {assessRosterComparisonValueReviewV1,createRosterComparisonValueReviewWorkV1} from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f');
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const draft=await readArtifact(original.draftRef);
const policy={authorizationId:'test-explicit-current-feedback-once',sourceReviewResultRef:'36a9050d814993ebd8016d363ac606229bed64ad2bf6cd7d99383aa06ae06740'};
const out=await fs.mkdtemp(path.join(root,'build/slice272-value-continuation-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const state=structuredClone(original),queued=[];
  const run={readArtifact,requestDecision:async input=>queued.push(input)};
  const result=await authorizeRosterComparisonContinuationV1({run,state,draft,policy});
  assert.equal(queued.length,1);assert.equal(result.additionalReviewLimit,1);
  const job=queued[0],grant=job.inputs.comparisonReviewAuthorization.value;
  assert.equal(grant.stage,'decision_value');assert.equal(grant.sourceReviewResultRef,policy.sourceReviewResultRef);
  assert.equal(grant.previousReviewCount,6);assert.equal(grant.previousAttemptCount,3);
  assert.equal(grant.expectedDraftRevision,draft.revision);assert.equal(grant.expectedPlanHash,state.scope.plan);
  assert.equal(job.inputs.comparisonOwnerReturn.value.decisionValueResultRef,policy.sourceReviewResultRef);
  assert.equal(job.inputs.comparisonOwnerReturn.value.findings.filter(c=>c.verdict==='requires_revision').length,1);
  // Only the next author output below is synthetic: test Host grant consumption,
  // not whether the model made a strategically valid change.
  state.work.push({...job,role:'roster_workflow_strategy_decision',status:'evidence_ready',bindings:structuredClone(state.scope)});
  const duplicate=await authorizeRosterComparisonContinuationV1({run,state,draft,policy});
  assert.equal(duplicate.alreadyAuthorized,true);assert.equal(queued.length,1);
  await assert.rejects(authorizeRosterComparisonContinuationV1({run,state,draft,policy:{...policy,authorizationId:'another-grant'}}),/ALREADY_AUTHORIZED/);
  const cycle=await assessRosterProductHypothesisCycleV1({state:original,draft,readArtifact});
  const oldSource=await resolveRosterComparisonDesignRequestV1({state:original,cycle,readArtifact});
  const source={...oldSource,authorWorkId:job.id,authorResultRef:'test-only-author-result',request:structuredClone(oldSource.request)};
  source.request.tradeoff.rationale+=' [Test-only changed subject; not a strategy verdict.]';
  const assessment=await assessRosterComparisonValueReviewV1({state,draft,source,readArtifact});
  assert.equal(assessment.status,'required');assert.equal(assessment.reviewAttempt,4);
  const purpose=state.work.find(w=>w.id===source.purposeWorkId);
  const review=createRosterComparisonValueReviewWorkV1({state,draft,source,catalogue:purpose.inputs.comparisonCapabilities.value});
  assert.equal(review.reviewRound,7);assert.equal(review.reviewAttempt,4);
  assert.equal(review.comparisonReviewAuthorizationId,policy.authorizationId);
  state.work.push({...review,status:'ready'});
  assert.equal((await assessRosterComparisonValueReviewV1({state,draft,source,readArtifact})).status,'pending');
  assert.throws(()=>createRosterComparisonValueReviewWorkV1({state,draft,source,catalogue:purpose.inputs.comparisonCapabilities.value}),/STOPPED_AFTER_THREE/);
  const wrong=structuredClone(original);wrong.work.push({...job,role:'roster_workflow_strategy_decision',status:'evidence_ready'});
  wrong.work.at(-1).inputs.comparisonReviewAuthorization.value.sourceReviewResultRef='wrong';
  assert.equal((await assessRosterComparisonValueReviewV1({state:wrong,draft,source,readArtifact})).status,'stopped');
  const busy=structuredClone(original);busy.work.at(-1).status='running';
  await assert.rejects(authorizeRosterComparisonContinuationV1({run,state:busy,draft,policy}),/WRITER_BUSY/);
  await assert.rejects(authorizeRosterComparisonContinuationV1({run,state:original,draft,policy:{...policy,sourceReviewResultRef:'wrong'}}),/SOURCE_MISMATCH/);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.checks.push('actual stop accepts one explicit bound continuation; idempotent grant; second grant/wrong source/busy writer refused; exactly one extra review; history and production bytes unchanged');
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
