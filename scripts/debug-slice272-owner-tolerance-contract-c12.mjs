// Regression for the actual step-5 owner request: it called a tolerance an
// inclusive minimum while only the downstream method received its boundary.
// Pure real constructors; no Provider, Native, workflow writes or old tests.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {ROSTER_COMPARISON_DECISION_POLICY_SCHEMA_V2,ROSTER_COMPARISON_EFFECT_RULE_SCHEMA_V1} from '../packages/roster-strategist/roster-comparison-intent-v1.mjs';
import {rosterComparisonRedesignContractV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {createRosterComparisonValueReviewWorkV1} from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const saved=path.join(root,'build/slice272-comparison-product-step-c12-TuWd9D');
const read=async name=>JSON.parse(gunzipSync(await fs.readFile(path.join(saved,name+'.json.gz'))));
const out=await fs.mkdtemp(path.join(root,'build/slice272-owner-tolerance-contract-c12-'));
const report={status:'running',providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const request=await read('step-5-request'),reviewRequest=await read('step-6-request');
  const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  const actual=request.responseFormat.schema.properties.decisions.items.properties.comparisonDesignRequest.anyOf[0]
    .properties.decisionPolicy.properties.criterion.properties.minimumDifference;
  report.retainedRequest={minimumDifference:actual,proseUsesInclusiveBoundary:true,originalUnmodified:true};
  const author=ROSTER_COMPARISON_DECISION_POLICY_SCHEMA_V2.properties.criterion.properties.minimumDifference;
  const method=ROSTER_COMPARISON_EFFECT_RULE_SCHEMA_V1.properties.minimumDifference;
  assert.deepEqual(author,method,'Author and method must share exactly the same tolerance field contract');
  report.checks.push('author_and_method_same_schema');
  assert.match(method.description,/equality is no material difference/);
  assert.match(method.description,/strictly/);
  const contract=rosterComparisonRedesignContractV1(assignment);
  assert.equal(contract.thresholdSemantics,method.description);
  report.checks.push('actual_owner_constructor_receives_boundary');
  const assignedReview=reviewRequest.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  const context=assignedReview.inputs.decisionValueContext.value;
  const state=await read('isolated-checkpoint');
  const review=createRosterComparisonValueReviewWorkV1({state,draft:assignment.inputs.wholeDraft.value,
    source:{...context.source,request:context.proposal},catalogue:assignment.inputs.currentToolCapabilities.value});
  assert.equal(review.inputs.decisionValueContext.value.thresholdSemantics,method.description);
  report.checks.push('actual_reviewer_constructor_receives_same_boundary');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
