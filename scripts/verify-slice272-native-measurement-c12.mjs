// Reproduce the real design-return gap: saved Native charge/IMPACT results
// cannot be selected by the product measurement comparator. No old action runs.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {compareRosterMeasuredObservationsV1,describeRosterMeasuredComparisonV1,
  projectRosterMeasuredComparisonMeaningV1,projectRosterMeasuredDecisionEvaluationV2}
  from '../packages/roster-strategist/roster-measured-comparison-v1.mjs';
import {rosterToolCapabilityCatalogueV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const refs={charge:'2d8db6a46023dca9b774ddf39a0fff7c621a1d5e9174b17693c8af6c07f894a2',
  pending:'7747afd525e05876dcec83f37d5b5aae7debc4f5dfe619eee492b493ef830f14',
  settled:'8946d858a1f1fb86a54113c668e89bd3989f71cdf012db2b1cb843783269c55a'};
const originals={},values={};
for(const [key,ref]of Object.entries(refs)){
  originals[key]=await fs.readFile(base+'/artifacts/'+ref+'.json','utf8');
  values[key]=JSON.parse(originals[key]);
}
const workflow=await fs.readFile(base+'/workflow.json','utf8');
const out=await fs.mkdtemp(path.join(root,'build/slice272-native-measurement-c12-'));
const report={checks:[],sourceRefs:refs,providerCalls:0,nativeCalls:0,productionWrites:0,
  strategicExperiment:false,syntheticChangesLabelled:true};
const selector={attackerUnitId:'player2-raptor',targetUnitId:'marine-1'};
const spec=metric=>({metric,operator:'less_than',minimumDifference:0,
  left:{...selector,fromEvidenceNumber:1},right:{...selector,fromEvidenceNumber:2}});
const source=(key,value=values[key])=>({value,resultRef:refs[key]});
const compare=(metric,left,right=left)=>compareRosterMeasuredObservationsV1({spec:spec(metric),sources:{left,right}});
try{
  const charge=compare('chargeSucceeded',source('charge'));
  assert.equal(charge.resultStatus,'ok','actual Native charge outcome must be available without recomputing Rules');
  assert.equal(charge.sources.left.value,true);
  assert.equal(charge.observation.difference,0);
  assert.equal(charge.comparisonMeaning.status,'observed');
  assert.equal(charge.sources.left.outcomeProbability,null);
  assert.equal(charge.sources.left.probabilityClaimed,false);
  // Synthetic failure branch checks boolean transport only, not an actual
  // failed charge or a strategy result. The source file is never modified.
  const failed=structuredClone(values.charge);
  failed.receipt.nativeEvents=[{...failed.receipt.nativeEvents[0],type:'charge_failed',modelPositionsChanged:false}];
  failed.receipt.nativeAction.sourceAction.chargeResolutionPlan.outcome='failure';
  const different=compare('chargeSucceeded',source('charge'),source('charge',failed));
  assert.equal(different.sources.right.value,false);assert.equal(different.observation.difference,-1);
  assert.equal(different.predicate.satisfied,true);
  assert.throws(()=>compareRosterMeasuredObservationsV1({spec:{...spec('chargeSucceeded'),minimumDifference:0.5},
    sources:{left:source('charge'),right:source('charge')}}),/ROSTER_MEASUREMENT_ARGUMENT_INVALID/);
  report.checks.push('real single-target charge success is a conditional boolean, not a probability');

  const impact=compare('resolvedImpactCasualties',source('settled'));
  assert.equal(impact.sources.left.value,1);
  assert.deepEqual(impact.sources.left.casualtyModelIds,['marine-1-model-6']);
  assert.equal(compare('resolvedImpactSupplyLoss',source('settled')).sources.left.value,0);
  assert.equal(compare('resolvedImpactSupplyAfter',source('settled')).sources.left.value,1);
  const pending=compare('resolvedImpactCasualties',source('pending'));
  assert.equal(pending.resultStatus,'unknown');assert.equal(pending.observation,null);
  assert.equal(pending.sources.left.value,undefined);
  assert.equal(compare('resolvedImpactCasualties',source('charge')).resultStatus,'unknown');
  assert.equal(compare('expectedCasualties',source('settled')).resultStatus,'unknown');
  const defender=structuredClone(values.settled);
  Object.assign(defender.receipt.nativeAction.sourceAction,{resolutionStage:'defender_casualty_selection',
    pieceId:'marine-1',attackerPieceId:'player2-raptor'});
  defender.receipt.nativeAction.pieceId='marine-1';
  assert.equal(compare('resolvedImpactCasualties',source('settled',defender)).sources.left.value,1,
    'injected defender-owned removal retains the original attacker identity');
  report.checks.push('actual settled casualty IDs and Supply are projected; pending/triggered IMPACT never becomes zero or expected casualties');

  // Fault injections exercise identity/endpoint rejection, not new game facts.
  const faults=[value=>{value.operation='scenario';},value=>{value.receipt.nativeAction.actionType='shoot';},
    value=>{value.receipt.nativeEvents.push(structuredClone(value.receipt.nativeEvents[0]));},
    value=>{value.receipt.nativeEvents[0].targetId='unrelated-unit';},
    value=>{value.receipt.nativeEvents[0].currentSupplyAfter=99;},
    value=>{value.receipt.nativeEvents[0].casualtyModelIds.push('invented-model');}];
  for(const fault of faults){const changed=structuredClone(values.settled);fault(changed);
    assert.equal(compare('resolvedImpactCasualties',source('settled',changed)).resultStatus,'unknown');}
  const multi=structuredClone(values.charge);multi.receipt.nativeEvents[0].declaredTargetUnitIds.push('other-target');
  assert.equal(compare('chargeSucceeded',source('charge',multi)).resultStatus,'unknown',
    'overall success against multiple targets cannot imply contact with the selected target');
  const altered=structuredClone(impact);altered.sources.left.value=999;
  assert.equal(projectRosterMeasuredComparisonMeaningV1(altered).status,'invalid_contract');
  report.checks.push('injected wrong operation/actor/target, duplicate events, inconsistent post-state and multi-target ambiguity are rejected');

  const catalogue=rosterToolCapabilityCatalogueV1({schema:'roster_workflow_tools_v1',operations:[
    {operation:'native_action'},{operation:'probability'},{operation:'scenario'},
    {operation:'compare_observations',...describeRosterMeasuredComparisonV1()}]});
  const native=catalogue.capabilities.find(c=>c.operation==='native_action').decisionMeasurements;
  assert.equal(native.find(m=>m.observable==='chargeSucceeded').valueType,'boolean');
  assert.equal(native.find(m=>m.observable==='resolvedImpactCasualties').unit,'models');
  assert.equal(catalogue.capabilities.find(c=>c.operation==='scenario').decisionMeasurements.length,0);
  assert(!catalogue.capabilities.find(c=>c.operation==='probability').decisionMeasurements.some(m=>m.observable==='chargeSucceeded'));
  report.checks.push('current executable descriptor exposes native endpoints only to native_action; scene construction and estimates retain their distinct scope');

  const test={version:2,hypothesis:'Injected comparator check, not an approved strategic design',decisionTarget:'plan',
    decisionSubject:'One conditional charge',scenarioRelevance:'Fixture only',controlledConditions:['Injected'],changedFactor:'Injected',
    measurements:[{id:'charge',toolOperation:'native_action',queryKind:null,mathKind:null,observable:'chargeSucceeded',
      valueType:'boolean',unit:'boolean',endpoint:'Resolved single-target charge',criterion:'Conditional outcome only'}],
    comparisonRule:{measurementId:'charge',direction:'lower',minimumDifference:0,thresholdRationale:'Boolean comparison'},
    outcomes:{supports:{choiceEffect:'prefer_alternative',consequence:'Conditional defense'},
      refutes:{choiceEffect:'prefer_current',consequence:'Reject conditional defense'},
      no_material_difference:{choiceEffect:'discard_rationale',consequence:'No distinction on this endpoint'}},
    claimBoundary:'Injection only; no strategy or actual causal conclusion'};
  const binding={purposeSource:{artifactRef:'injected-design'},decisionTest:test};
  const paired={left:source('charge'),right:source('charge')};
  for(const [side,arm]of [['left','current'],['right','alternative']]){
    paired[side]=structuredClone(paired[side]);
    paired[side].value.experimentOrigin={comparisonBinding:{...binding,arm,role:'observation_candidate'}};
  }
  const receipt=compareRosterMeasuredObservationsV1({spec:spec('chargeSucceeded'),sources:paired});
  const evaluated=projectRosterMeasuredDecisionEvaluationV2({receipt,sources:paired,binding});
  assert.equal(evaluated.branch,'no_material_difference');assert.equal(evaluated.strategyApproved,false);
  assert.equal(evaluated.mechanismEndpointVerified,false);
  paired.right.value.experimentOrigin.comparisonBinding.arm='current';
  assert.equal(projectRosterMeasuredDecisionEvaluationV2({receipt,sources:paired,binding}).branch,null);
  report.checks.push('same-source boolean comparison classifies only the declared arithmetic; wrong arm cannot classify, strategy and mechanism stay unapproved');

  assert.equal(await fs.readFile(base+'/workflow.json','utf8'),workflow);
  for(const [key,ref]of Object.entries(refs))assert.equal(await fs.readFile(base+'/artifacts/'+ref+'.json','utf8'),originals[key]);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
