// Actual review 3b951c9a rejects /plan/... despite the shared criterion validator
// accepting it. Reproduce the missing engineering fact in the same role request.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {prepareRosterComparisonValueReviewRequestV1} from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
import {rosterComparisonOwnerCriterionErrorsV1} from '../packages/roster-strategist/roster-comparison-intent-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f');
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const work=state.work.find(w=>w.id.endsWith('decision-value:d99cd8327801f72149a2'));
const request=JSON.parse(await fs.readFile(dir+'/artifacts/d44010ba391ad69cc4e723d1a312dd71f5e8ae820c6fac1df3713707b42128ad.json','utf8'));
const out=await fs.mkdtemp(path.join(root,'build/slice272-review-plan-address-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const context=work.inputs.decisionValueContext.value;
  assert.deepEqual(rosterComparisonOwnerCriterionErrorsV1({policy:context.proposal.decisionPolicy,plan:context.currentPlan}),[]);
  const project=inputs=>prepareRosterComparisonValueReviewRequestV1({request,inputs});
  const prepared=project(work.inputs),proof=prepared.promptNodes.find(n=>n.kind==='comparison_plan_target_resolution');
  assert.ok(proof,'shared validator accepts real /plan aliases, but reviewer never receives their resolved identity');
  assert.equal(proof.strategicUseApproved,false);
  assert.deepEqual(proof.targets.map(t=>[t.authoredPointer,t.planPointer,t.status]),[
    ['/plan/componentPurposes','/componentPurposes','resolved'],
    ['/plan/scoreRoute','/scoreRoute','resolved'],
    ['/plan/deploymentConcept','/deploymentConcept','resolved']]);
  const inputs=structuredClone(work.inputs);
  inputs.decisionValueContext.value.currentPlan={nested:{'a/b':null},empty:[]};
  inputs.decisionValueContext.value.proposal.decisionPolicy.criterion.decisionUse.planPaths=['/plan/nested/a~1b','/nested/a~1b','/empty','/plan/missing','/plan/nested/a~2b'];
  const changed=project(inputs).promptNodes.find(n=>n.kind==='comparison_plan_target_resolution');
  assert.deepEqual(changed.targets.map(t=>t.status),['resolved','resolved','resolved','missing','invalid_pointer']);
  assert.equal(changed.targets[0].valueKind,'null');assert.equal(changed.targets[2].valueKind,'array');
  const errors=rosterComparisonOwnerCriterionErrorsV1({policy:inputs.decisionValueContext.value.proposal.decisionPolicy,plan:inputs.decisionValueContext.value.currentPlan});
  assert.deepEqual(errors.filter(e=>e.code==='comparison_owner_plan_target_missing').map(e=>e.pointer),['/plan/missing','/plan/nested/a~2b']);
  const twice=prepareRosterComparisonValueReviewRequestV1({request:prepared,inputs:work.inputs});
  assert.equal(twice.promptNodes.filter(n=>n.kind==='comparison_plan_target_resolution').length,1);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('actual alias passed to reviewer by shared resolver; no strategy approval; missing/invalid/null/empty/escaped fields distinguished; idempotent projection');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
