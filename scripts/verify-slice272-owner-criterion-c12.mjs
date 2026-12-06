// Actual v22/207 regression: the owner chose only prose while the designer
// selected the metric/tolerance/Plan use. Synthetic policy below exercises the
// shared handoff; it is NOT a strategy endorsement or a measured game result.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {rosterComparisonPurposeFromProposalV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {rosterComparisonDecisionTestErrorsV1,classifyRosterComparisonObservationV2} from '../packages/roster-strategist/roster-comparison-decision-test-v1.mjs';
import {compileRosterComparisonIntentV1} from '../packages/roster-strategist/roster-comparison-intent-v1.mjs';
import {resolveRosterComparisonBindingV1} from '../packages/roster-strategist/roster-comparison-observation-v1.mjs';
import {rosterComparisonRedesignContractV1,rosterComparisonRedesignErrorsV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {createRosterComparisonValueReviewWorkV1} from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const original=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(original);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const saved=JSON.parse(await fs.readFile(base+'/request-207.json','utf8')).request;
const assignment=saved.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const catalogue=await readArtifact(assignment.inputs.currentToolCapabilities.artifactRef);
const raw=JSON.parse(await fs.readFile(base+'/reply-207.json','utf8')).output.operation.request;
const ref='ce9b45492b162056372ce2059ec36d61abbff204cd0a24077a849564f13ecf0f';
const purpose=rosterComparisonPurposeFromProposalV1(await readArtifact(ref));
const out=await fs.mkdtemp(root+'/build/slice272-owner-criterion-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeActions:0,originalWrites:0,syntheticInjectionsNotStrategyProof:true};
try{
  assert.ok(purpose?.decisionTest?.version===6,'read actual historical design, not a replacement fixture');
  assert.ok(rosterComparisonDecisionTestErrorsV1(purpose,{catalogue,requireCapabilities:true})
    .some(e=>e.code==='comparison_owner_criterion_required'),
    'a method without an owner-registered metric/tolerance/use must not authorize new execution');
  report.checks.push('actual v22 remains readable but cannot run with a designer-owned decision criterion');
  const p=structuredClone(purpose),t=p.decisionTest,m=t.measurements[0];
  const criterion={measurement:{toolOperation:m.toolOperation,queryKind:m.queryKind,observable:m.observable,valueType:m.valueType,unit:m.unit},
    intent:t.comparisonRule.intent,minimumDifference:0.1,thresholdRationale:'Synthetic threshold, not a real strategic choice.',
    hypothesis:t.hypothesis,controlledConditions:structuredClone(t.controlledConditions),endpoint:m.endpoint,
    decisionUse:structuredClone(t.decisionUse),claimBoundary:t.claimBoundary};
  t.decisionPolicy={...t.decisionPolicy,version:2,criterion};
  t.comparisonRule.minimumDifference=criterion.minimumDifference;
  t.comparisonRule.thresholdRationale=criterion.thresholdRationale;
  assert.deepEqual(rosterComparisonDecisionTestErrorsV1(p,{catalogue,requireCapabilities:true}),[]);
  const compiled=compileRosterComparisonIntentV1({test:t,primary:m});
  assert.equal(compiled.status,'compiled');assert.equal(compiled.strategyApproved,false);
  assert.deepEqual(compiled.decisionCriterion,criterion);
  for(const mutate of [
    x=>x.comparisonRule.minimumDifference=0,
    x=>x.comparisonRule.intent='promote_event',
    x=>x.measurements[0].observable='expectedSupplyAfter',
    x=>x.decisionUse.planPaths=['/counterResponses/0'],
    x=>x.decisionUse.opportunityCost='Synthetic substituted cost',
    x=>x.hypothesis='Synthetic substituted question',
    x=>x.controlledConditions.push('Synthetic new assumption'),
    x=>x.measurements[0].endpoint='Synthetic later scoring outcome',
    x=>x.claimBoundary='Synthetic all-match superiority',
  ]){
    const changed=structuredClone(t);mutate(changed);
    const checked=compileRosterComparisonIntentV1({test:changed,primary:changed.measurements[0]});
    assert.equal(checked.status,'not_executable');
    assert.ok(checked.errors.some(e=>e.code==='comparison_owner_criterion_mismatch'));
  }
  report.checks.push('all decision-changing fields bound before method selection; no narrowed question or changed threshold/use');
  const classify=(current,alternative)=>classifyRosterComparisonObservationV2({test:t,measurementId:m.id,
    current:{status:'observed',unit:m.unit,value:current},alternative:{status:'observed',unit:m.unit,value:alternative}});
  assert.equal(classify(0.8,0.5).branch,'supports');
  assert.equal(classify(0.5,0.8).branch,'refutes');
  assert.equal(classify(0.5,0.5).branch,'no_material_difference');
  assert.equal(classifyRosterComparisonObservationV2({test:t,measurementId:m.id,current:{status:'unmeasured'},
    alternative:{status:'observed',unit:m.unit,value:0}}).status,'unmeasured');
  assert.equal(classify(0.8,0.5).strategyApproved,false);
  const bound=resolveRosterComparisonBindingV1({order:{steps:[],experimentScope:{participantUnitIds:[],participantConfigurations:[],
    comparisonBinding:{purposeEvidenceNumber:1,arm:'current',stage:'prerequisite',measurementNumbers:[1],observationStepIds:[]}}},scope:{},
    evidenceDirectory:[{number:1,id:'fixture:purpose',artifactRef:ref}],
    comparisonPurpose:{status:'read',evidenceId:'fixture:purpose',value:p}});
  assert.deepEqual(bound.decisionTest,t,'v6 binding must not drop the same executable criterion on the way to observation');
  assert.equal(bound.resultPartition.minimumDifference,0.1);
  report.checks.push('result classification uses the registered threshold; missing remains missing; actual observation binding carries v6');
  // The paid correction deliberately deferred the large challenge body. The
  // contract factory runs BEFORE that projection: restore its exact saved
  // input through the existing navigation reference, never invent a memory.
  const nav=saved.promptNodes.find(n=>n.kind==='comparison_context_navigation').source;
  const contextEntry=state.evidence.find(e=>e.id===nav.evidenceId);
  const full=await readArtifact(contextEntry.artifactRef);
  const fullAssignment=full.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  const fresh=rosterComparisonRedesignContractV1({...fullAssignment,inputs:{...fullAssignment.inputs,
    currentToolCapabilities:{source:'literal',value:catalogue}}});
  assert.equal(fresh.version,6);
  const decision={disposition:'retain',mutation:null,strategicChanges:[],nextInvestigation:null,workflowBlocker:null,
    comparisonClosureRequest:null,comparisonDesignRequest:structuredClone(raw),evidenceNumbers:raw.evidenceNumbers};
  assert.ok(rosterComparisonRedesignErrorsV1({contract:fresh,decision}).some(e=>e.code==='comparison_owner_criterion_required'));
  decision.comparisonDesignRequest.decisionPolicy=t.decisionPolicy;
  assert.deepEqual(rosterComparisonRedesignErrorsV1({contract:fresh,decision}),[]);
  const unavailable=structuredClone(decision);unavailable.comparisonDesignRequest.decisionPolicy.criterion.measurement.observable='markerWinProbability';
  assert.ok(rosterComparisonRedesignErrorsV1({contract:fresh,decision:unavailable}).some(e=>e.code==='comparison_owner_measurement_unavailable'));
  const draft=await readArtifact(state.draftRef),source={authorWorkId:assignment.workId,authorResultRef:'synthetic-not-receipt',cycleId:'synthetic-gate-only',request:decision.comparisonDesignRequest};
  const review=createRosterComparisonValueReviewWorkV1({state,draft,source,catalogue});
  assert.deepEqual(review.inputs.decisionValueContext.value.decisionCriterion,criterion);
  const missing=structuredClone(source);missing.request.decisionPolicy.criterion.decisionUse.planPaths=['/nonexistent'];
  assert.throws(()=>createRosterComparisonValueReviewWorkV1({state,draft,source:missing,catalogue}),/DECISION_CRITERION/);
  await import('../packages/roster-strategist/roster-workflow-read-role-v1.mjs');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),original);
  report.checks.push('fresh product author and reviewer share criterion and real capability/Plan paths; old workflow unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
