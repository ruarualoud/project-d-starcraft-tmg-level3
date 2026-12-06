// Actual B r5: a reviewed optional comparison may end before a study exists.
// The product Run and cycle assessment must agree without creating an experiment.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {assessRosterProductHypothesisCycleV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {assessRosterComparisonClosureV1,projectRosterComparisonClosureV1} from '../packages/roster-strategist/roster-comparison-closure-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=root+'/build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes);
let state=structuredClone(original);const memory=new Map();
const read=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>structuredClone(state),save:async next=>{state=structuredClone(next);},get:read,
  put:async value=>{const id=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(id,structuredClone(value));return id;}};
const review=state.work.find(w=>w.id==='product:after-teach:r5:subject-v1:closure-review:v1');
const scope=review.inputs.closureScope.value;
const cycle={id:scope.cycleId,comparisonPurposeWorkId:scope.purposeWorkId,comparisonPurposeResultRef:scope.purposeResultRef,
  comparisonExperimentId:scope.purposeWorkId+':study'};
const out=await fs.mkdtemp(root+'/build/slice272-prestudy-closure-c12-');
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[],sourceReviewRef:review.resultRef};
try{
  assert.equal(state.draftRevision,5);assert.ok(!state.work.some(w=>w.id===cycle.comparisonExperimentId));
  assert.equal((await assessRosterComparisonClosureV1({state,cycle,readArtifact:read})).accepted,true);
  const run=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'prestudy-closure-reproduction',
    laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules}),
      restoreHypotheticalBranch:async()=>{},restoreFormationSelectionBranch:async()=>{},restoreProjectedScenarioBranch:async()=>{},restoreNativeActionBranch:async()=>{}},
    builderPort:{evaluateRosterCandidate:()=>{report.nativeCalls++;throw Error('NO_BUILDER_OR_NATIVE_REQUERY');}},
    deliberation:{deliberate:async()=>{report.providerCalls++;throw Error('NO_PROVIDER_REPURCHASE');}}});
  const command={cycleId:cycle.id,authorWorkId:scope.authorWorkId,reviewId:review.id};
  const closed=await run.closeOptionalComparison(command);
  assert.equal(closed.closed,true);assert.equal(closed.nativeQueryAutomaticallyResolved,false);
  const closure=await read(closed.reportRef);
  assert.equal(closure.closureStage,'before_comparison_study');
  assert.equal(closure.goalId,scope.purposeWorkId);assert.equal(closure.planApproved,false);
  assert.equal(closure.strategyImprovementProven,false);assert.equal(closure.reviewResultRef,review.resultRef);
  assert.equal(state.work.length,original.work.length,'no placeholder study or replayed task');
  assert.equal(state.draftRef,original.draftRef);assert.deepEqual(state.scope,original.scope);
  for(const w of original.work){const next=state.work.find(n=>n.id===w.id);
    assert.equal(next.resultRef,w.resultRef);assert.deepEqual(next.operationState,w.operationState);
    if(w.id.startsWith('final-review:r5:'))assert.equal(next.status,'ready');}
  const after=await assessRosterProductHypothesisCycleV1({state,draft:await read(state.draftRef),readArtifact:read});
  assert.equal(after.comparisonResolved,true);assert.equal(after.comparisonEvidenceStatus,'not_proven');
  assert.equal(after.comparisonExperimentAccepted,false);assert.equal(after.strategyImprovementProven,false);
  report.checks.push('same product Run closes actual reviewed pre-study choice; original facts/replies/fees and six pending reviews preserved');
  const count=state.events.length,again=await run.closeOptionalComparison(command);
  assert.equal(again.alreadyClosed,true);assert.equal(state.events.length,count);
  await assert.rejects(()=>run.closeOptionalComparison({...command,reviewId:'unreviewed'}),/ROSTER_COMPARISON_CLOSURE_NOT_REVIEWED/u);
  const preflight=original.work.find(w=>w.strategyComparisonDesignReviewCycleId===cycle.id&&w.comparisonPurposeResultRef===cycle.comparisonPurposeResultRef);
  assert.ok(preflight);
  const busy={...original,work:original.work.map(w=>w.id===preflight.id?{...w,status:'running'}:w)};
  assert.equal(await projectRosterComparisonClosureV1({state:busy,cycle,readArtifact:read}),null);
  const study={id:cycle.comparisonExperimentId,role:'roster_workflow_experiment_planner',status:'evidence_ready',
    experimentGoalId:cycle.comparisonExperimentId,bindings:original.scope,inputs:{comparisonPurpose:{source:'evidence',id:'role:'+cycle.comparisonPurposeWorkId,pointer:''}}};
  const existing={...original,work:[...original.work,study]};
  const studyProof=await projectRosterComparisonClosureV1({state:existing,cycle,readArtifact:read});
  assert.equal(studyProof.goalId,study.id);assert.equal(studyProof.closureStage,'comparison_study');
  const wrongStudy={...existing,work:existing.work.map(w=>w.id===study.id?{...w,inputs:{comparisonPurpose:{source:'evidence',id:'role:wrong'}}}:w)};
  assert.equal(await projectRosterComparisonClosureV1({state:wrongStudy,cycle,readArtifact:read}),null,'existing wrong study cannot fall back to design closure');
  report.checks.push('idempotent close, wrong review rejected, active preflight blocks, existing study uses its real subtree, wrong study does not fall back');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.status='passed';report.reportRef=closed.reportRef;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
