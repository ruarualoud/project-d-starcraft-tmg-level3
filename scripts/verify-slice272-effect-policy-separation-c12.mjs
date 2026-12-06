// Actual154: effect improvement was automatically converted to preference.
// This is an engineering regression, NOT proof that an injected policy is good.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {rosterComparisonPurposeFromProposalV1,assessRosterComparisonDecisionPreflightV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {rosterComparisonDecisionTestErrorsV1,classifyRosterComparisonObservationV2} from '../packages/roster-strategist/roster-comparison-decision-test-v1.mjs';
import {rosterComparisonGroundingV1,rosterComparisonOwnerReturnV1} from '../packages/roster-strategist/roster-comparison-grounding-v1.mjs';
import {compileRosterComparisonIntentV1} from '../packages/roster-strategist/roster-comparison-intent-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const directory=base+'/workspace/decision-workflows/native-design-owner-c12';
const bytes=await fs.readFile(directory+'/workflow.json','utf8'),state=JSON.parse(bytes);
const readArtifact=ref=>fs.readFile(directory+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const saved=JSON.parse(await fs.readFile(base+'/result-154.json','utf8'));
const work=state.work.find(w=>w.resultRef===saved.designResultRef),review=state.work.find(w=>w.resultRef===saved.reviewResultRef);
const output=await fs.mkdtemp(root+'/build/slice272-effect-policy-c12-');
const report={sourceReview:saved.reviewResultRef,providerCalls:0,nativeActions:0,originalWrites:0,checks:[]};
try{
  const reuseIndex=process.argv.indexOf('--reuse-passed');
  const prior=reuseIndex<0?null:JSON.parse(await fs.readFile(process.argv[reuseIndex+1],'utf8'));
  const admissionCheck='Actual154 no longer authorizes automatic effect-to-preference mapping';
  if(prior?.sourceReview===saved.reviewResultRef&&prior.checks?.includes(admissionCheck)){
    report.reusedChecks=[{check:admissionCheck,source:process.argv[reuseIndex+1]}];
  }else{
    const actual=await assessRosterComparisonDecisionPreflightV1({state,work,preflight:review,readArtifact});
    assert.notEqual(actual.status,'accepted','Actual154 must not authorize a new study using Host-generated strategic preferences');
    report.checks.push(admissionCheck);
  }
  const purpose=rosterComparisonPurposeFromProposalV1(await readArtifact(work.resultRef));
  assert.ok(purpose,'Historical v5 design remains readable without changing saved bytes');
  const test=structuredClone(purpose.decisionTest);test.version=6;delete test.comparisonRule.tieChoice;
  test.decisionPolicy={version:1,objective:'INJECTED local decision objective',observableRelevance:'INJECTED endpoint relevance, not a game fact',
    outcomes:Object.fromEntries(['supports','refutes','no_material_difference'].map((branch,i)=>[branch,{
      choiceEffect:i===1?'prefer_alternative':'prefer_current',
      consequence:'INJECTED operational Plan change for '+branch,
      tradeoffReason:'INJECTED resource/priority justification for '+branch}]))};
  const p={...purpose,decisionTest:test},catalogue=work.inputs.comparisonCapabilities.value;
  assert.deepEqual(rosterComparisonDecisionTestErrorsV1(p,{catalogue,requireCapabilities:true}),[]);
  const intent=compileRosterComparisonIntentV1({test,primary:test.measurements.find(m=>m.id===test.comparisonRule.measurementId)});
  assert.equal(intent.status,'compiled');assert.deepEqual(intent.outcomes,test.decisionPolicy.outcomes);
  const result=classifyRosterComparisonObservationV2({test,measurementId:test.comparisonRule.measurementId,
    current:{status:'observed',unit:'probability',value:0.6},alternative:{status:'observed',unit:'probability',value:0.4}});
  assert.equal(result.branch,'supports');assert.equal(result.declaredConsequence.choiceEffect,'prefer_current');
  assert.equal(result.strategyApproved,false);assert.equal(result.sourceAuthorityVerified,false);
  report.checks.push('Injected improved observable preserves authored choice rather than choosing alternative; no strategy approval');
  const missing=structuredClone(p);delete missing.decisionTest.decisionPolicy;
  assert.ok(rosterComparisonDecisionTestErrorsV1(missing,{catalogue,requireCapabilities:true}).length);
  const inert=structuredClone(p);for(const row of Object.values(inert.decisionTest.decisionPolicy.outcomes))row.choiceEffect='prefer_current';
  assert.ok(rosterComparisonDecisionTestErrorsV1(inert,{catalogue,requireCapabilities:true}).some(e=>e.code==='comparison_has_no_decision_effect'));
  report.checks.push('Missing policy and prose-only branch differences cannot authorize comparison');
  const changedOwner={...work.inputs.redesignContract.value.source.request,decisionPolicy:structuredClone(test.decisionPolicy)};
  const grounded=rosterComparisonGroundingV1({purpose:p,designResultRef:work.resultRef,catalogue,ownerRequest:changedOwner,draft:await readArtifact(state.draftRef)});
  assert.equal(grounded.ownerDecisionPolicy.status,'declared');assert.equal(grounded.policyMatchesOwner,true);
  changedOwner.decisionPolicy.outcomes.supports.consequence+=' changed by designer';
  const mismatch=rosterComparisonGroundingV1({purpose:p,designResultRef:work.resultRef,catalogue,ownerRequest:changedOwner,draft:await readArtifact(state.draftRef)});
  assert.equal(mismatch.policyMatchesOwner,false);
  const ownerReturn=await rosterComparisonOwnerReturnV1({state,cycle:{id:work.strategyComparisonDesignCycleId,
    comparisonPurposeWorkId:work.id,comparisonPreflightWorkId:review.id,comparisonResolved:false,comparisonPreflightAccepted:false},readArtifact});
  assert.equal(ownerReturn.reason,'strategic_owner_decision_policy_missing');
  assert.equal(ownerReturn.hostChoosesStrategy,false);assert.equal(ownerReturn.designRetryGranted,false);
  assert.ok(!isDeepStrictEqual(grounded.decisionPolicy,mismatch.ownerDecisionPolicy.value));
  report.checks.push('Explicit policy remains owned by strategic author; missing policy returns to owner, not another measurement');
  assert.equal(await fs.readFile(directory+'/workflow.json','utf8'),bytes);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(output+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({output,...report}));
