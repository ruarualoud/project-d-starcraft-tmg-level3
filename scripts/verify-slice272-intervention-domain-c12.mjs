// Exact r10 deterministic-admission regression. Injections below exercise the
// contract, not model decisions, approved strategies or new Native outcomes.
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {assessRosterComparisonDesignSubmissionV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
import {rosterComparisonPurposeFromProposalV1,rosterComparisonValidityContractV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {rosterToolCapabilityCatalogueV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {compareRosterMeasuredObservationsV1,projectRosterMeasuredDecisionEvaluationV2} from '../packages/roster-strategist/roster-measured-comparison-v1.mjs';
import {rosterComparisonDecisionTestErrorsV1,rosterComparisonDecisionContractV1} from '../packages/roster-strategist/roster-comparison-decision-test-v1.mjs';
import {compileRosterComparisonExecutionQuestionV1} from '../packages/roster-strategist/roster-comparison-execution-question-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=path.join(root,'build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12');
const out=await fs.mkdtemp(path.join(root,'build/slice272-intervention-domain-c12-'));
const original=await fs.readFile(path.join(base,'workflow.json'),'utf8'),state=JSON.parse(original);
const readArtifact=ref=>fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const work=state.work.find(w=>w.resultRef==='4e1cee989f892e9ec3189cdc66fbf5186758d6dcceef25a21d926dd5dff3e4f7');
assert.ok(work,'Exact real r10 must exist');
const purpose=rosterComparisonPurposeFromProposalV1(await readArtifact(work.resultRef));
const currentCatalogue=structuredClone(work.inputs.comparisonCapabilities.value);
currentCatalogue.interventionContractVersion=1;
const report={sourceDesign:work.resultRef,status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const afterDomain=process.argv.includes('--after-domain');
if(afterDomain){
  const prior=JSON.parse(await fs.readFile(path.join(root,'build/slice272-intervention-domain-c12-No8Ogq/result.json'),'utf8'));
  assert.equal(prior.sourceDesign,work.resultRef);assert.equal(prior.checks.length,2);
  report.previouslyPassed={result:'build/slice272-intervention-domain-c12-No8Ogq/result.json',checks:prior.checks,rerun:false};
}
try{
  const newWork=structuredClone(work);newWork.inputs.comparisonCapabilities.value=currentCatalogue;
  if(!afterDomain){
  const prior=await assessRosterComparisonDesignSubmissionV1({state,work:newWork,purpose,readArtifact});
  assert.equal(prior.status,'decision_contract_invalid','r10 is admitted without a source-bound intervention although it excludes the process the intervention changes');
  assert.ok(prior.decisionErrors.some(e=>e.code==='comparison_intervention_required'));
  report.checks.push('actual r10 cannot enter new execution with only self-reported fixedMeasurements=[]');
  }
  const {projectRosterComparisonInterventionsV1}=await import('../packages/roster-strategist/roster-comparison-intervention-v1.mjs');
  const sourcePath=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/laboratory-sources/d5019f47cf22db0e1549c0a1eab84a6da2d45af5f788dadd787f3ee8d4a86839.json.gz');
  const saved=JSON.parse(zlib.gunzipSync(await fs.readFile(sourcePath))),native=saved.authority.state;
  const catalogue={...currentCatalogue,nativeInterventions:projectRosterComparisonInterventionsV1({state:native,
    sourceStateHash:hash(native),rulesRuntimeHash:state.scope.rules})};
  const effect=catalogue.nativeInterventions.definitions.find(d=>d.recordKey==='army_units:marauder'&&d.effectKind==='charge_speed_debuff');
  assert.ok(effect);assert.equal(effect.resourceCost,1);assert.equal(effect.resourceType,'CP');
  const revised=structuredClone(purpose);revised.decisionTest.version=4;
  revised.decisionTest.executionQuestion.intervention={kind:'native_ability_use',definitionId:effect.definitionId,
    actorUnitId:effect.unitIds[0],current:'omit',alternative:'use'};
  if(!afterDomain){
  const invalid=compileRosterComparisonExecutionQuestionV1({test:revised.decisionTest,catalogue});
  assert.equal(invalid.status,'not_executable');
  assert.ok(invalid.errors.some(e=>e.code==='comparison_intervention_process_not_covered'));
  report.checks.push('same actual charge-speed intervention rejects post-success IMPACT endpoint from Native effect kind, not name/prose');
  }
  const offer=catalogue.capabilities.find(c=>c.operation==='summarize_native_outcomes').decisionMeasurements.find(m=>m.observable==='chargeSuccessProbability');
  const primary=revised.decisionTest.measurements.find(m=>m.id===revised.decisionTest.comparisonRule.measurementId);
  Object.assign(primary,{toolOperation:'summarize_native_outcomes',queryKind:null,mathKind:null,observable:offer.observable,
    valueType:offer.valueType,unit:offer.unit,endpoint:offer.endpoint,criterion:'Contract fixture: both Native success and failure, not a strategic verdict.'});
  revised.decisionTest.measurements=[primary];
  Object.assign(revised.decisionTest.executionQuestion,{observationDomain:offer.observationDomain.id,inference:offer.supportedInference});
  revised.decisionTest.comparisonRule.minimumDifference=0;
  const compiled=compileRosterComparisonExecutionQuestionV1({test:revised.decisionTest,catalogue});
  assert.equal(compiled.status,'compiled');assert.equal(compiled.intervention.sourceDefinition.resourceCost,1);
  assert.deepEqual(compiled.requiredBranches,offer.observationDomain.terminalBranches);
  assert.equal(compiled.strategyApproved,false);assert.equal(compiled.causalityProven,false);
  assert.deepEqual(rosterComparisonDecisionTestErrorsV1(revised,{catalogue,requireCapabilities:true}),[]);
  newWork.inputs.comparisonCapabilities.value=catalogue;
  assert.equal((await assessRosterComparisonDesignSubmissionV1({state,work:newWork,purpose:revised,readArtifact})).status,'matched');
  const stale=structuredClone(newWork);stale.inputs.comparisonCapabilities.value.nativeInterventions.sourceStateHash='different-source';
  assert.equal((await assessRosterComparisonDesignSubmissionV1({state,work:stale,purpose:revised,readArtifact})).reason,'comparison_intervention_source_mismatch');
  const wrongParticipants=structuredClone(revised);
  wrongParticipants.participantConfigurationsByArm.current=wrongParticipants.participantConfigurationsByArm.current
    .filter(unit=>unit.unitInstanceId!==effect.unitIds[0]);
  assert.ok((await assessRosterComparisonDesignSubmissionV1({state,work:newWork,purpose:wrongParticipants,readArtifact})).arms
    .some(arm=>arm.error?.code==='ROSTER_COMPARISON_INTERVENTION_PARTICIPANT_MISSING'));
  const contract=rosterComparisonDecisionContractV1({purpose:revised,designResultRef:work.resultRef,catalogue});
  assert.deepEqual(contract.executionQuestion.intervention,compiled.intervention);
  const reviewed=rosterComparisonValidityContractV1({role:'roster_workflow_final_review',inputs:{
    comparisonPurpose:{value:revised},comparisonDecisionContract:{value:contract}}});
  assert.deepEqual(reviewed.executionQuestion.intervention,compiled.intervention);
  // Real executor/discovery projection, read-only laboratory port stub holding
  // the actual Native definitions. No claim that a Native action was applied.
  const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:{
    labDescriptor:()=>({sourceStateHash:hash(native),rulesRuntimeHash:state.scope.rules}),
    describeComparisonInterventions:()=>catalogue.nativeInterventions},store:{}});
  const delivered=rosterToolCapabilityCatalogueV1(executor.descriptor());
  assert.deepEqual(delivered.nativeInterventions,catalogue.nativeInterventions);
  assert.equal(delivered.interventionContractVersion,1);
  report.checks.push('complete Native probability domain compiles with exact source cost; never claims strategy approval');
  report.checks.push('product descriptor/discovery and result-review projection preserve exact Native intervention source');
  for(const [name,mutate,code] of [
    ['same choice',t=>t.executionQuestion.intervention.alternative='omit','comparison_intervention_no_change'],
    ['invented ability',t=>t.executionQuestion.intervention.definitionId='not-a-native-definition','comparison_intervention_source_unresolved'],
    ['wrong actor',t=>t.executionQuestion.intervention.actorUnitId='marine-1','comparison_intervention_actor_mismatch'],
  ]){
    const test=structuredClone(revised.decisionTest);mutate(test);
    assert.ok(compileRosterComparisonExecutionQuestionV1({test,catalogue}).errors.some(e=>e.code===code),name);
  }
  const absent=structuredClone(catalogue);delete absent.nativeInterventions;
  assert.ok(compileRosterComparisonExecutionQuestionV1({test:revised.decisionTest,catalogue:absent}).errors
    .some(e=>e.code==='comparison_intervention_source_required'));
  report.checks.push('same choices, invented definition, wrong actor and missing host source cannot compile');
  // Consumer compatibility only: mirror ONE real old charge on both arms.
  // These are not actual contrasting intervention arms or strategic evidence.
  const charge=await readArtifact('2d8db6a46023dca9b774ddf39a0fff7c621a1d5e9174b17693c8af6c07f894a2');
  const event=charge.receipt.nativeEvents.find(e=>e.type==='charge_succeeded');
  const consumerTest=structuredClone(revised.decisionTest),consumerPrimary=consumerTest.measurements[0];
  const chargeOffer=catalogue.capabilities.find(c=>c.operation==='native_action').decisionMeasurements.find(m=>m.observable==='chargeSucceeded');
  Object.assign(consumerPrimary,{toolOperation:'native_action',observable:'chargeSucceeded',valueType:'boolean',unit:'boolean',endpoint:chargeOffer.endpoint});
  consumerTest.executionQuestion.inference=chargeOffer.supportedInference;
  const binding={decisionTest:consumerTest,purposeSource:{artifactRef:work.resultRef}};
  const sources=Object.fromEntries([['left','current'],['right','alternative']].map(([side,arm])=>[side,{resultRef:'injected-identity-'+arm,
    value:{...structuredClone(charge),experimentOrigin:{comparisonBinding:{...binding,arm,role:'observation_candidate'}}}}]));
  const selector=n=>({fromEvidenceNumber:n,attackerUnitId:event.pieceId,targetUnitId:event.declaredTargetUnitIds[0]});
  const receipt=compareRosterMeasuredObservationsV1({spec:{metric:'chargeSucceeded',operator:consumerTest.comparisonRule.direction==='higher'?'greater_than':'less_than',
    minimumDifference:0,left:selector(1),right:selector(2)},sources});
  const consumer=projectRosterMeasuredDecisionEvaluationV2({receipt,sources,binding,nativeInterventions:catalogue.nativeInterventions});
  assert.equal(consumer.status,'classified');assert.equal(consumer.branch,'no_material_difference');
  assert.equal(consumer.mechanismEndpointVerified,false);assert.equal(consumer.strategyApproved,false);
  const noSource=projectRosterMeasuredDecisionEvaluationV2({receipt,sources,binding});
  assert.equal(noSource.status,'not_evaluated');assert.ok(noSource.errors.some(e=>e.code==='comparison_intervention_source_required'));
  report.checks.push('v4 measured-result consumer uses real Native event values and source lookup; mirrored fixture is not causal/strategy approval');
  const raw=JSON.stringify(catalogue.nativeInterventions);
  assert.ok(!raw.includes('strategyImprovementProven":true'));
  assert.equal(await fs.readFile(path.join(base,'workflow.json'),'utf8'),original);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
