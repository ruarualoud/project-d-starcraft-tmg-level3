// Actual A r4: accepted design handoff stalled because criterion paths had a
// draft /plan prefix while the next consumer silently used a Plan-relative base.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {rosterComparisonOwnerCriterionErrorsV1} from '../packages/roster-strategist/roster-comparison-intent-v1.mjs';
import {resolveRosterComparisonDesignRequestV1,rosterComparisonRedesignErrorsV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import * as valueReview from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12');
const readArtifact=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes),draft=await readArtifact(state.draftRef);
const work=state.work.find(w=>w.id.endsWith('397b0368ac0eb03b766e:question:decision:plan-r4'));
const result=await readArtifact(work.resultRef),before=JSON.stringify(result);
const decision=result.value.decisions[0],policy=decision.comparisonDesignRequest.decisionPolicy;
const request=await readArtifact(work.operationState.calls.find(c=>c.replyRef===result.value.originalReplyRef).requestRef);
const contract=request.promptNodes.find(n=>n.kind==='comparison_redesign_contract');
const out=await fs.mkdtemp(path.join(root,'build/slice272-comparison-plan-address-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  assert.deepEqual(rosterComparisonOwnerCriterionErrorsV1({policy,plan:draft.plan}),[],
    'A current /plan addresses must resolve to the same actual Plan sections at submission and question admission');
  const relative=structuredClone(policy);relative.criterion.decisionUse.planPaths=relative.criterion.decisionUse.planPaths.map(p=>p.slice(5));
  assert.deepEqual(rosterComparisonOwnerCriterionErrorsV1({policy:relative,plan:draft.plan}),[]);
  const invalid=structuredClone(policy);invalid.criterion.decisionUse.planPaths=['/plan/not_a_section'];
  const errors=rosterComparisonOwnerCriterionErrorsV1({policy:invalid,plan:draft.plan});
  assert.equal(errors[0].code,'comparison_owner_plan_target_missing');
  const badDecision=structuredClone(decision);badDecision.comparisonDesignRequest.decisionPolicy=invalid;
  assert.ok(rosterComparisonRedesignErrorsV1({contract,decision:badDecision,plan:draft.plan}).some(e=>e.code===errors[0].code),
    'same Plan check must reject invalid targets before a source handoff is published');
  const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact});
  const source=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact});
  assert.equal(source?.authorWorkId,work.id);
  const assessment=await valueReview.assessRosterComparisonValueReviewV1({state,draft,source,readArtifact});
  assert.equal(assessment.status,'required');assert.equal(assessment.mayDesign,false);
  const scheduled=[];
  const run={readArtifact,requestComparisonDecisionValueReview:async args=>{scheduled.push(args);return {scheduled:['value-review']};}};
  assert.deepEqual((await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true})).scheduled,['value-review']);
  assert.deepEqual(scheduled,[{cycleId:cycle.id,authorWorkId:work.id}]);
  const badSource=structuredClone(source);badSource.request.decisionPolicy=invalid;
  const badAssessment=await valueReview.assessRosterComparisonValueReviewV1({state,draft,source:badSource,readArtifact});
  assert.equal(badAssessment.status,'decision_contract_required');
  const repair=valueReview.createRosterComparisonCriterionRepairInputV1({source:badSource,assessment:badAssessment,cycle});
  assert.deepEqual(repair.inputs.comparisonCriterionRepair.value.errors,badAssessment.errors);
  assert.equal(repair.inputs.initialComparisonQuestion.value.cycleId,cycle.id);
  assert.equal(repair.inputs.priorAuthorDecision.id,'role:'+work.id);
  assert.equal(repair.id,valueReview.createRosterComparisonCriterionRepairInputV1({source:badSource,assessment:badAssessment,cycle}).id);
  assert.equal(repair.inputs.comparisonCriterionRepair.value.acceptanceGranted,false);
  assert.equal(JSON.stringify(result),before);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('actual A r4 handoff reaches ordinary independent question review, not another author/model rewrite',
    'draft-root and Plan-relative addresses resolve identically; nonexistent fields still fail at the source',
    'legacy invalid criterion has a single source-bound author-return task carrying exact diagnostics, not silent NO_READY_WORK',
    'no source, policy, Plan, draft, reply, receipt, history or counters rewritten; no review/strategy approval');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
