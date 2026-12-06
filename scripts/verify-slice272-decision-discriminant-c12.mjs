// Concrete regression: the real design had overlapping result branches and
// generic spatial labels, yet reached semantic preflight. No real run is edited.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import * as decision from '../packages/roster-strategist/roster-comparison-decision-test-v1.mjs';
import {assessRosterComparisonDesignSubmissionV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
import {rosterComparisonPurposeFromProposalV1,rosterComparisonValidityContractV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {rosterToolCapabilityCatalogueV1,resolveRosterToolDescriptorV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {compareRosterMeasuredObservationsV1,projectRosterMeasuredDecisionEvaluationV2} from '../packages/roster-strategist/roster-measured-comparison-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const proof=path.join(root,'build/slice272-decision-test-proof-c12-HKuUk3');
const sourceBytes=await fs.readFile(path.join(base,'workflow.json'),'utf8');
const state=JSON.parse(await fs.readFile(path.join(proof,'workflow/workflow.json'),'utf8'));
const get=async ref=>{try{return JSON.parse(await fs.readFile(path.join(proof,'workflow/artifacts',ref+'.json'),'utf8'));}
  catch(e){if(e.code!=='ENOENT')throw e;return JSON.parse(await fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8'));}};
const work=state.work.find(w=>w.id==='decision-test-proof:design'),original=await get(work.resultRef);
const purpose=rosterComparisonPurposeFromProposalV1(original);
const request=JSON.parse(await fs.readFile(path.join(proof,'request-6.json'),'utf8')).request;
const descriptor=await resolveRosterToolDescriptorV1({descriptor:request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.tools.value,
  state,readArtifact:get});
const catalogue=rosterToolCapabilityCatalogueV1(descriptor);
const out=await fs.mkdtemp(path.join(root,'build/slice272-decision-discriminant-c12-'));
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,source:work.resultRef};
const pendingIndex=process.argv.indexOf('--only-pending');
const prior=pendingIndex<0?null:JSON.parse(await fs.readFile(process.argv[pendingIndex+1],'utf8'));
async function check(name,f){
  if(prior?.checks.some(c=>c.name===name&&c.passed)){report.checks.push({name,passed:true,reusedWithoutRerun:process.argv[pendingIndex+1]});return;}
  try{await f();report.checks.push({name,passed:true});}catch(e){report.checks.push({name,passed:false,error:e.message});}}
await check('actual ambiguous design cannot reach executable design acceptance',async()=>{
  const result=await assessRosterComparisonDesignSubmissionV1({state,work,purpose,readArtifact:get});
  assert.equal(result.status,'decision_contract_invalid');
  assert.ok(result.decisionErrors.some(e=>e.code==='comparison_decision_partition_required'));
});
// Injection tests arithmetic/authority only, NOT a model-produced design or a
// claim of real damage, measured benefit, causal validity or strategy quality.
const test={version:2,hypothesis:'Injected one-dimensional conditional comparison.',decisionTarget:'plan',decisionSubject:'One conditional choice',
  scenarioRelevance:'Fixture only',controlledConditions:['Same exact one-attack inputs'],changedFactor:'One declared alternative',
  measurements:[{id:'loss',toolOperation:'probability',queryKind:null,mathKind:null,observable:'expectedCasualties',valueType:'number',unit:'models',
    endpoint:'One selected attack',criterion:'Point estimates only; no population significance'}],
  comparisonRule:{measurementId:'loss',direction:'lower',minimumDifference:0.5,thresholdRationale:'Injection threshold, not a game strategy'},
  outcomes:{supports:{choiceEffect:'prefer_alternative',consequence:'Use the conditional loss rationale'},
    refutes:{choiceEffect:'prefer_current',consequence:'Reject that loss rationale'},
    no_material_difference:{choiceEffect:'discard_rationale',consequence:'Do not distinguish these arms using this estimate'}},
  claimBoundary:'Injected arithmetic fixture, not a valid game experiment'};
const revised={...structuredClone(purpose),decisionTest:test};
await check('typed design reaches actual participant gate; generic or nonexistent tools rejected',async()=>{
  const revisedWork={...work,inputs:{...work.inputs,comparisonCapabilities:{source:'literal',value:catalogue}}};
  assert.equal((await assessRosterComparisonDesignSubmissionV1({state,work:revisedWork,purpose:revised,readArtifact:get})).status,'matched');
  for(const change of [{toolOperation:'spatial'},{toolOperation:'spatial',queryKind:'invented_query'}]){
    const value=structuredClone(revised);Object.assign(value.decisionTest.measurements[0],change);
    const result=await assessRosterComparisonDesignSubmissionV1({state,work:revisedWork,purpose:value,readArtifact:get});
    assert.equal(result.status,'decision_contract_invalid');assert.ok(result.decisionErrors.some(e=>e.code==='comparison_measurement_capability_unbound'));
  }
  const unsupported=structuredClone(revised);unsupported.decisionTest.measurements[0].toolOperation='probability';
  const noTools={...revisedWork,inputs:{...revisedWork.inputs,comparisonCapabilities:{source:'literal',value:{...catalogue,capabilities:[]}}}};
  assert.equal((await assessRosterComparisonDesignSubmissionV1({state,work:noTools,purpose:unsupported,readArtifact:get})).status,'decision_contract_invalid');
  const {ROSTER_WORKFLOW_COMPARISON_DESIGN_CONTRACT_V1:registered}=await import('../packages/roster-strategist/roster-workflow-read-role-v1.mjs');
  assert.equal(registered.version,'1.2.0');
});
await check('same-unit complete partition has exactly one branch including equality and tolerance boundaries',()=>{
  assert.equal(typeof decision.classifyRosterComparisonObservationV2,'function');
  const classify=(a,b)=>decision.classifyRosterComparisonObservationV2({test,measurementId:'loss',current:{status:'observed',value:a,unit:'models'},alternative:{status:'observed',value:b,unit:'models'}});
  for(const [a,b,branch]of [[2,1,'supports'],[1,2,'refutes'],[2,2,'no_material_difference'],[2,1.5,'no_material_difference'],[2,2.5,'no_material_difference']]){
    const result=classify(a,b);assert.equal(result.branch,branch);assert.equal(result.strategyApproved,false);assert.equal(result.trainingTruth,false);
  }
  for(const args of [{status:'unknown',value:0,unit:'models'},{status:'observed',value:1,unit:'damage'},{status:'observed',value:null,unit:'models'},{status:'observed',value:Infinity,unit:'models'}]){
    const result=decision.classifyRosterComparisonObservationV2({test,measurementId:'loss',current:{status:'observed',value:2,unit:'models'},alternative:args});
    assert.notEqual(result.status,'classified');assert.equal(result.branch,null);
  }
  const multiple=structuredClone(test);multiple.comparisonRule.measurementId='not-observed';
  assert.ok(decision.rosterComparisonDecisionTestErrorsV1({decisionTest:multiple}).length);
  for(const tolerance of [-0.1,'0.5',null,Infinity]){
    const invalid=structuredClone(test);invalid.comparisonRule.minimumDifference=tolerance;
    assert.ok(decision.rosterComparisonDecisionTestErrorsV1({decisionTest:invalid}).length);
  }
  const bool=structuredClone(test);Object.assign(bool.measurements[0],{valueType:'boolean',unit:'boolean'});
  Object.assign(bool.comparisonRule,{direction:'higher',minimumDifference:0});
  assert.equal(decision.classifyRosterComparisonObservationV2({test:bool,measurementId:'loss',current:{status:'observed',value:false,unit:'boolean'},alternative:{status:'observed',value:true,unit:'boolean'}}).branch,'supports');
});
await check('source reviewer keeps a local scope and no measurement is auto-approved',()=>{
  const contract=decision.rosterComparisonDecisionContractV1({purpose:revised,designResultRef:work.resultRef});
  assert.ok(contract.resultPartition);assert.equal(contract.strategyImprovementProven,false);
  const inputs={comparisonPurpose:{source:'literal',value:revised},comparisonDecisionContract:{source:'literal',value:contract},claim:{source:'literal',value:{text:'One source claim'}}};
  const result=rosterComparisonValidityContractV1({role:'roster_workflow_final_review',inputs});
  assert.equal(result.stage,'contract_bound_source_review');assert.match(result.instruction,/ONLY the supplied/);
  assert.deepEqual(result.decisionTest,test);
});
await check('product comparison binds source arms and cannot reuse an old-design consequence',()=>{
  const binding={purposeSource:{artifactRef:work.resultRef},decisionTest:test};
  const row=(arm,value)=>({resultRef:'injected-'+arm,value:{operation:'probability',status:'completed',
    experimentOrigin:{comparisonBinding:{...binding,arm,role:'observation_candidate'}},
    receipt:{resultStatus:'ok',attackerUnitId:'fixture-attacker',targetUnitId:'fixture-target',estimate:{outcomes:{expectedCasualties:value}}}}});
  const sources={left:row('current',2),right:row('alternative',1)};
  const selector={attackerUnitId:'fixture-attacker',targetUnitId:'fixture-target'};
  const receipt=compareRosterMeasuredObservationsV1({spec:{metric:'expectedCasualties',operator:'less_than',minimumDifference:0.5,
    left:{...selector,fromEvidenceNumber:1},right:{...selector,fromEvidenceNumber:2}},sources});
  assert.equal(projectRosterMeasuredDecisionEvaluationV2({receipt,sources,binding}).branch,'supports');
  const wrong=structuredClone(sources);wrong.right.value.experimentOrigin.comparisonBinding.arm='current';
  assert.equal(projectRosterMeasuredDecisionEvaluationV2({receipt,sources:wrong,binding}).branch,null);
  const newDesign=structuredClone(binding);newDesign.purposeSource.artifactRef='different-design';
  assert.equal(projectRosterMeasuredDecisionEvaluationV2({receipt,sources,binding:newDesign}).branch,null);
  const altered=structuredClone(receipt);altered.observation.candidateValue=999;
  assert.equal(projectRosterMeasuredDecisionEvaluationV2({receipt:altered,sources,binding}).branch,null);
  const unknown=structuredClone(receipt);unknown.resultStatus='unknown';
  assert.equal(projectRosterMeasuredDecisionEvaluationV2({receipt:unknown,sources,binding}).branch,null);
  assert.equal(receipt.decisionEvaluation,undefined,'Raw reusable receipt cannot retain a caller-specific conclusion');
});
assert.equal(await fs.readFile(path.join(base,'workflow.json'),'utf8'),sourceBytes);
assert.deepEqual(await get(work.resultRef),original);
report.status=report.checks.every(c=>c.passed)?'passed':'failed';
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));if(report.status!=='passed')process.exitCode=1;
