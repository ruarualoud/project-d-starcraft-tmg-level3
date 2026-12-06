// Regression for real r9: a comparison conditions on charge success while
// claiming the Speed intervention prevents charges, yet preflight is green.
// No Provider, Native transition, original workflow write or historical replay.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {assessRosterComparisonDecisionPreflightV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {rosterComparisonDecisionTestErrorsV1,rosterComparisonDecisionContractV1,
  classifyRosterComparisonObservationV2} from '../packages/roster-strategist/roster-comparison-decision-test-v1.mjs';
import {compileRosterComparisonExecutionQuestionV1} from '../packages/roster-strategist/roster-comparison-execution-question-v1.mjs';
import {describeRosterMeasuredComparisonV1,projectRosterMeasuredDecisionEvaluationV2} from '../packages/roster-strategist/roster-measured-comparison-v1.mjs';
import {rosterToolCapabilityCatalogueV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {assessRosterComparisonDesignSubmissionV1,blockedRosterComparisonWorkIdsV1}
  from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=root+'/build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12';
const original=await fs.readFile(base+'/workflow.json','utf8'),state=JSON.parse(original);
const readArtifact=async ref=>JSON.parse(await fs.readFile(base+'/artifacts/'+ref+'.json','utf8'));
const work=state.work.find(w=>w.id.endsWith(':purpose:v9'));
const preflight=state.work.find(w=>w.id===work.id+':native-measurement-preflight');
const out=await fs.mkdtemp(root+'/build/slice272-causal-admission-c12-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWorkflowWrites:0,source:work.resultRef,review:preflight.resultRef};
try{
  const raw=await readArtifact(work.resultRef),review=await readArtifact(preflight.resultRef);
  assert.match(raw.value.publicReason,/charge-success premise shared by both arms/);
  assert.ok(review.value.checks.every(c=>c.verdict==='supported'));
  if(!process.argv.includes('--injections-only')){
    const actual=await assessRosterComparisonDecisionPreflightV1({state,work,preflight,readArtifact});
    report.originalAdmission=actual;
    assert.notEqual(actual.status,'accepted','Actual r9 semantic green must not authorize this uncompiled causal comparison');
    report.checks.push('real r9 cannot authorize an experiment despite all four semantic checks being green');
  }else report.previousPassedCaseNotRepeated='real-r9-admission / NPEBXn';
  // New schema injections are explicitly synthetic, NOT a revised paid answer
  // or proof of strategic usefulness. Metadata comes from the actual adapter.
  const descriptor=structuredClone(preflight.inputs.tools.value);
  Object.assign(descriptor.operations.find(op=>op.operation==='compare_observations'),describeRosterMeasuredComparisonV1());
  const catalogue=rosterToolCapabilityCatalogueV1(descriptor);
  const purpose=structuredClone(raw.value.proposals[0].comparisonPurpose);
  purpose.decisionTest.version=3;
  purpose.decisionTest.executionQuestion={observationDomain:'single_target_charge_resolution',
    inference:'difference_of_conditional_native_outcomes',fixedMeasurements:[]};
  const errors=p=>rosterComparisonDecisionTestErrorsV1(p,{catalogue,requireCapabilities:true});
  const domainError=errors(purpose).find(e=>e.code==='comparison_primary_domain_not_covered');
  assert.ok(domainError,'Removing fixed-success prose cannot make an IMPACT-only metric cover charge outcomes');
  assert.ok(domainError.missingBranches.includes('charge_failed'));
  report.checks.push('charge question + IMPACT-only primary is rejected by actual adapter branch coverage');
  purpose.decisionTest.measurements=[{...purpose.decisionTest.measurements[0],id:'charge',observable:'chargeSucceeded',
    valueType:'boolean',unit:'boolean',endpoint:'Native single-target charge success/failure',criterion:'Conditional outcome difference only'}];
  purpose.decisionTest.comparisonRule={measurementId:'charge',direction:'lower',minimumDifference:0,
    thresholdRationale:'Synthetic wiring fixture: a different boolean outcome; not a resource-utility verdict'};
  purpose.decisionTest.executionQuestion.fixedMeasurements=['chargeSucceeded'];
  assert.ok(errors(purpose).some(e=>e.code==='comparison_authored_measurement_forbidden'));
  report.checks.push('a fixed computed charge result is rejected independently of metric availability');
  purpose.decisionTest.executionQuestion.fixedMeasurements=[];
  purpose.decisionTest.hypothesis='SYNTHETIC INTERFACE FIXTURE: compare Native charge outcomes with matched legal inputs; not an approved strategic experiment.';
  assert.deepEqual(errors(purpose),[]);
  const compiled=compileRosterComparisonExecutionQuestionV1({test:purpose.decisionTest,catalogue});
  assert.equal(compiled.status,'compiled');assert.equal(compiled.causalityProven,false);
  assert.deepEqual(compiled.requiredBranches,['charge_succeeded','charge_failed']);
  report.checks.push('a complete conditional charge outcome contract compiles without claiming causal/strategy approval');
  const sourceWork={...structuredClone(work),resultRef:'injected:design',
    inputs:{...structuredClone(work.inputs),comparisonCapabilities:{source:'literal',value:catalogue}}};
  const contract=rosterComparisonDecisionContractV1({purpose,designResultRef:sourceWork.resultRef,catalogue});
  assert.deepEqual(contract.executionQuestion,compiled);
  const reviewWork={...structuredClone(preflight),comparisonPurposeResultRef:sourceWork.resultRef,resultRef:'injected:review',
    inputs:{...structuredClone(preflight.inputs),comparisonDecisionContract:{source:'literal',value:contract}}};
  const injectedRead=async ref=>ref==='injected:design'?{kind:'proposal',value:{proposals:[{comparisonPurpose:purpose}]}}
    :ref==='injected:review'?structuredClone(review):readArtifact(ref);
  assert.equal((await assessRosterComparisonDecisionPreflightV1({state,work:sourceWork,preflight:reviewWork,readArtifact:injectedRead})).status,'accepted');
  const brokenReview=structuredClone(reviewWork);delete brokenReview.inputs.comparisonDecisionContract.value.executionQuestion;
  assert.equal((await assessRosterComparisonDecisionPreflightV1({state,work:sourceWork,preflight:brokenReview,readArtifact:injectedRead})).status,'contract_mismatch');
  report.checks.push('synthetic green review must bind the exact compiled contract, not only narrative/metric names');
  const wrong=structuredClone(purpose);wrong.decisionTest.executionQuestion.observationDomain='single_native_impact_settlement';
  const submission=await assessRosterComparisonDesignSubmissionV1({state,work:sourceWork,purpose:wrong,readArtifact:injectedRead});
  assert.equal(submission.status,'decision_contract_invalid');
  report.checks.push('same deterministic error returns at model-design submission before any Native work');
  const queued=structuredClone(state),goalId=work.id+':study';
  queued.work.push({id:goalId,role:'roster_workflow_experiment_planner',status:'pending',experimentGoalId:goalId,
    inputs:{comparisonPurpose:{source:'evidence',id:'role:'+work.id},designPreflight:{source:'evidence',id:'role:'+preflight.id},
      comparisonDecisionContract:structuredClone(preflight.inputs.comparisonDecisionContract)},bindings:structuredClone(work.bindings)});
  assert.ok((await blockedRosterComparisonWorkIdsV1({state:queued,readArtifact})).includes(goalId));
  report.checks.push('already-queued r9 experiment is blocked on cold-read assessment without changing its old records');
  for(const [current,alternative,branch] of [[true,false,'supports'],[false,true,'refutes'],[false,false,'no_material_difference']]){
    const row=value=>({status:'observed',value,unit:'boolean'});
    assert.equal(classifyRosterComparisonObservationV2({test:purpose.decisionTest,measurementId:'charge',current:row(current),alternative:row(alternative)}).branch,branch);
  }
  const test=structuredClone(purpose.decisionTest);test.executionQuestion.fixedMeasurements=['chargeSucceeded'];
  const consumer=projectRosterMeasuredDecisionEvaluationV2({receipt:{specification:{metric:'chargeSucceeded'},observation:{unit:'boolean'}},
    sources:{},binding:{decisionTest:test}});
  assert.equal(consumer.reason,'measurement_execution_question_invalid');
  report.checks.push('v3 arithmetic keeps support/refutation/equality distinct; observation consumer rechecks authored-outcome prohibition');
  const historical=raw.value.proposals[0].comparisonPurpose.decisionTest;
  assert.deepEqual(rosterComparisonDecisionTestErrorsV1({decisionTest:historical}),[]);
  report.checks.push('old v2 remains readable for historical arithmetic, never silently promoted to new execution authority');
  report.syntheticInjectionsAreNotModelOrRulesEvidence=true;
  assert.equal(await fs.readFile(base+'/workflow.json','utf8'),original);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,status:report.status,checks:report.checks,error:report.error?.message,
  observedStatus:report.originalAdmission?.status}));
