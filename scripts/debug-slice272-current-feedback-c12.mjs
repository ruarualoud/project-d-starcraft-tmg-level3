// Actual author repeated retired Plan-path complaints after the latest review
// had supported those paths. Check the precise contract it was given.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {rosterComparisonRedesignContractV1,rosterComparisonRedesignErrorsV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f');
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const readArtifact=async r=>JSON.parse(await fs.readFile(dir+'/artifacts/'+r+'.json','utf8'));
const work=state.work.find(w=>w.id.endsWith('decision-value:9bdbf2b08108449cd7f0:decision'));
const result=await readArtifact(work.resultRef),call=work.operationState.calls.find(c=>c.replyRef===result.value.originalReplyRef);
const request=await readArtifact(call.requestRef),assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const out=await fs.mkdtemp(path.join(root,'build/slice272-current-feedback-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const returned=assignment.inputs.comparisonOwnerReturn.value;
  const contract=rosterComparisonRedesignContractV1(assignment);
  assert.equal(contract.executionAuthority.sourceReviewId,returned.decisionValueReviewId,'author is bound to retired method feedback rather than current value feedback');
  assert.equal(contract.executionAuthority.sourceReviewResultRef,returned.decisionValueResultRef);
  assert.deepEqual(contract.executionAuthority.unresolvedCheckIds,['decision_opportunity_cost']);
  assert.deepEqual(contract.executionAuthority.resolvedCheckIds,['decision_objective_consequence','decision_result_discrimination']);
  assert.equal(contract.currentReviewFeedback.openChecks.length,1);
  assert.equal(contract.currentReviewFeedback.openChecks[0].publicReason,returned.findings[1].publicReason);
  assert.deepEqual(contract.currentReviewFeedback.revisionTargets.map(t=>t.pointer),['/tradeoff','/decisionPolicy/criterion/decisionUse/opportunityCost','/decisionPolicy/outcomes']);
  assert.equal(contract.currentReviewFeedback.reviewApprovedStrategy,false);
  const duplicate=structuredClone(result.value.decisions[0]);
  assert.ok(rosterComparisonRedesignErrorsV1({contract,decision:duplicate}).some(e=>e.code==='comparison_rejected_subject_unchanged'));
  const revised=structuredClone(duplicate);
  revised.comparisonDesignRequest.tradeoff.rationale+=' [Test-only substantive-field change; this does not assert strategy approval.]';
  assert.ok(!rosterComparisonRedesignErrorsV1({contract,decision:revised}).some(e=>e.code==='comparison_rejected_subject_unchanged'));
  const closure=structuredClone(duplicate);closure.comparisonDesignRequest=null;
  assert.deepEqual(rosterComparisonRedesignErrorsV1({contract,decision:closure}),[]);
  const historical=structuredClone(assignment);
  delete historical.inputs.comparisonOwnerReturn.value.decisionValueReviewId;
  delete historical.inputs.comparisonOwnerReturn.value.decisionValueResultRef;
  historical.inputs.comparisonOwnerReturn.value.findings=[{checkId:'method-needs-source',verdict:'needs_evidence',publicReason:'source missing'}];
  const older=rosterComparisonRedesignContractV1(historical);
  assert.equal(older.executionAuthority.sourceReviewId,returned.reviewId);
  assert.deepEqual(older.executionAuthority.unresolvedCheckIds,['method-needs-source']);
  assert.equal(older.currentReviewFeedback,undefined);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.checks.push('current value review identity; supported items not reopened; exact unresolved rationale/field targets; metadata-only repeat rejected; real-field change remains reviewable; closure remains open; method-only history unchanged; no strategy selection');
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
