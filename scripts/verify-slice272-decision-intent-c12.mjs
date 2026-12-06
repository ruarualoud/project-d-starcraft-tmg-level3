// Regression for actual r11: raw charge success was labelled as its reduction.
// Injected designs/numbers below are engineering fixtures, never strategy proof.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {assessRosterComparisonDesignSubmissionV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
import {rosterComparisonDecisionContractV1,rosterComparisonDecisionTestErrorsV1,classifyRosterComparisonObservationV2} from '../packages/roster-strategist/roster-comparison-decision-test-v1.mjs';
import {compileRosterComparisonExecutionQuestionV1} from '../packages/roster-strategist/roster-comparison-execution-question-v1.mjs';
import {rosterComparisonValidityContractV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {compareRosterMeasuredObservationsV1,projectRosterMeasuredDecisionEvaluationV2} from '../packages/roster-strategist/roster-measured-comparison-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const dir=root+'/build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12';
const before=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(before),artifact=r=>read(dir+'/artifacts/'+r+'.json');
const work=state.work.find(w=>w.id.endsWith(':purpose:v11'));
const purpose=(await artifact(work.resultRef)).value.proposals[0].comparisonPurpose;
const out=await fs.mkdtemp(root+'/build/slice272-decision-intent-c12-');
const report={status:'running',sourceDesign:work.resultRef,checks:[],providerCalls:0,nativeActions:0,productionWrites:0};
try{
  const rejected=await assessRosterComparisonDesignSubmissionV1({state,work,purpose,readArtifact:artifact});
  report.actualR11=rejected;
  assert.equal(rejected.status,'decision_contract_invalid','Actual r11 must not execute with an independent higher field contradicting its stated prevention goal');
  assert.ok(rejected.decisionErrors.some(e=>e.code==='comparison_decision_intent_required'));
  report.checks.push('actual paid r11 is historical only, not executable under the shared intent contract');
  const {rosterComparisonMetricSemanticsV1}=await import('../packages/roster-strategist/roster-comparison-intent-v1.mjs');
  const catalogue=structuredClone(work.operationState.comparisonCapabilityContext.catalogue);
  catalogue.intentContractVersion=1;
  for(const cap of catalogue.capabilities)for(const m of cap.decisionMeasurements??[])m.decisionSemantics=rosterComparisonMetricSemanticsV1(m.observable);
  const test=structuredClone(purpose.decisionTest);test.version=5;delete test.outcomes;
  test.comparisonRule={measurementId:'chargeSuccess',intent:'prevent_event',minimumDifference:0,
    thresholdRationale:'Injected test policy only: any decrease; NOT an actual CP value judgment.',tieChoice:'current',
    subjectsByArm:{current:{attackerUnitId:'player2-raptor',targetUnitId:'marine-1'},
      alternative:{attackerUnitId:'player2-raptor',targetUnitId:'marine-1'}}};
  test.decisionUse={kind:'conditional_ability_use',condition:'Injected fixed scene only.',
    opportunityCost:'1 CP, whose strategic value still requires author justification.',
    planPaths:['/counterResponses/2']};
  const fresh={...structuredClone(purpose),decisionTest:test},freshWork=structuredClone(work);
  freshWork.operationState.comparisonCapabilityContext.catalogue=catalogue;
  assert.deepEqual(rosterComparisonDecisionTestErrorsV1(fresh,{catalogue,requireCapabilities:true}),[]);
  const admitted=await assessRosterComparisonDesignSubmissionV1({state,work:freshWork,purpose:fresh,readArtifact:artifact});
  assert.equal(admitted.status,'matched');
  const compiled=compileRosterComparisonExecutionQuestionV1({test,catalogue});
  assert.equal(compiled.status,'compiled');assert.equal(compiled.decisionIntent.rule.direction,'lower');
  assert.equal(compiled.decisionIntent.event,'charge_succeeded');
  assert.equal(compiled.decisionIntent.permittedConclusion,'conditional_ability_use');
  const contract=rosterComparisonDecisionContractV1({purpose:fresh,designResultRef:work.resultRef,catalogue});
  assert.equal(contract.resultPartition.expression,'current - alternative');
  const review=rosterComparisonValidityContractV1({role:'roster_workflow_final_review',inputs:{
    comparisonPurpose:{value:fresh},comparisonDecisionContract:{value:contract}}});
  assert.deepEqual(review.executionQuestion.decisionIntent,compiled.decisionIntent);
  for(const [current,alternative,branch,choiceEffect]of [[1,0.5,'supports','prefer_alternative'],[0.5,1,'refutes','prefer_current'],[0.5,0.5,'no_material_difference','prefer_current']]){
    const result=classifyRosterComparisonObservationV2({test,measurementId:'chargeSuccess',
      current:{status:'observed',value:current,unit:'probability'},alternative:{status:'observed',value:alternative,unit:'probability'}});
    assert.equal(result.branch,branch);assert.equal(result.declaredConsequence.choiceEffect,choiceEffect);
    assert.equal(result.strategyApproved,false);
  }
  report.checks.push('prevent-event compiles the only lower predicate and three outcomes; design/result review share it, no independent direction or winner text');
  for(const [name,change]of [
    ['independent direction',t=>t.comparisonRule.direction='higher'],
    ['independent outcome',t=>t.outcomes=structuredClone(purpose.decisionTest.outcomes)],
    ['quantity goal for event',t=>t.comparisonRule.intent='decrease_quantity'],
    ['investment conclusion from reaction use',t=>t.decisionUse.kind='participant_configuration_choice'],
  ]){const altered=structuredClone(test);change(altered);assert.ok(rosterComparisonDecisionTestErrorsV1({...fresh,decisionTest:altered},{catalogue,requireCapabilities:true}).length,name);}
  const absent=structuredClone(fresh);absent.decisionTest.comparisonRule.subjectsByArm.alternative.attackerUnitId='not-a-participant';
  assert.equal((await assessRosterComparisonDesignSubmissionV1({state,work:freshWork,purpose:absent,readArtifact:artifact})).status,'mismatch');
  report.checks.push('conflicting direction/outcome, wrong event type, changed conclusion scope and missing measured participant are rejected');
  const promote=structuredClone(test);promote.comparisonRule.intent='promote_event';
  assert.equal(compileRosterComparisonExecutionQuestionV1({test:promote,catalogue}).decisionIntent.rule.direction,'higher');
  report.checks.push('author can deliberately promote an event; compiler does not impose a tactical preference');
  const charge=await artifact('2d8db6a46023dca9b774ddf39a0fff7c621a1d5e9174b17693c8af6c07f894a2');
  const event=charge.receipt.nativeEvents.find(e=>e.type==='charge_succeeded'),consumerTest=structuredClone(test);
  const m=consumerTest.measurements.find(m=>m.id==='chargeSuccess');
  Object.assign(m,{toolOperation:'native_action',observable:'chargeSucceeded',valueType:'boolean',unit:'boolean'});
  consumerTest.executionQuestion.inference='difference_of_conditional_native_outcomes';
  consumerTest.comparisonRule.subjectsByArm={current:{attackerUnitId:event.pieceId,targetUnitId:event.declaredTargetUnitIds[0]},alternative:{attackerUnitId:event.pieceId,targetUnitId:event.declaredTargetUnitIds[0]}};
  const binding={decisionTest:consumerTest,purposeSource:{artifactRef:work.resultRef}};
  const sources=Object.fromEntries([['left','current'],['right','alternative']].map(([side,arm])=>[side,{resultRef:'injected-'+arm,
    value:{...structuredClone(charge),experimentOrigin:{comparisonBinding:{...binding,arm,role:'observation_candidate'}}}}]));
  const spec={metric:'chargeSucceeded',operator:'less_than',minimumDifference:0,left:{fromEvidenceNumber:1,...consumerTest.comparisonRule.subjectsByArm.current},right:{fromEvidenceNumber:2,...consumerTest.comparisonRule.subjectsByArm.alternative}};
  const receipt=compareRosterMeasuredObservationsV1({spec,sources});
  const consumed=projectRosterMeasuredDecisionEvaluationV2({receipt,sources,binding,nativeInterventions:catalogue.nativeInterventions});
  assert.equal(consumed.status,'classified');assert.equal(consumed.branch,'no_material_difference');assert.equal(consumed.mechanismEndpointVerified,false);
  const opposite=compareRosterMeasuredObservationsV1({spec:{...spec,operator:'greater_than'},sources});
  assert.equal(projectRosterMeasuredDecisionEvaluationV2({receipt:opposite,sources,binding,nativeInterventions:catalogue.nativeInterventions}).reason,'predicate_differs_from_predeclared_rule');
  const wrongBinding=structuredClone(binding);wrongBinding.decisionTest.comparisonRule.subjectsByArm.current.targetUnitId='other-unit';
  assert.equal(projectRosterMeasuredDecisionEvaluationV2({receipt,sources,binding:wrongBinding,nativeInterventions:catalogue.nativeInterventions}).reason,'measurement_subject_differs_from_design');
  report.checks.push('actual event consumer and opposite-predicate/subject injections use the same intent; mirrored receipts do not prove causal improvement');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),before);report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,status:report.status,checks:report.checks,error:report.error}));
