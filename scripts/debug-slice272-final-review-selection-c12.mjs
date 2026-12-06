// Actual B r5 reached ready_for_release, but publication counted both its
// rejected first component review and the successful second round as current.
// Exercise the product Run's assessment -> exact publication constructor.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {assessRosterProductHypothesisCycleV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {createRosterWorkflowAcceptanceV1} from '../packages/roster-planning-workspace/roster-workflow-acceptance-v1.mjs';

const root=path.resolve(import.meta.dirname,'..');
const workflowId='decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f';
const dir=root+'/build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/'+workflowId;
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),source=JSON.parse(bytes);
const out=await fs.mkdtemp(root+'/build/slice272-final-review-selection-c12-');
const report={status:'running',sourceDraftRef:source.draftRef,checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const read=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
async function fixture(state=structuredClone(source),overrides=new Map()){
  const get=async ref=>overrides.has(ref)?structuredClone(overrides.get(ref)):read(ref);
  const store={load:async()=>structuredClone(state),get,
    save:async()=>assert.fail('Assessment cannot mutate workflow'),put:async()=>assert.fail('Assessment cannot manufacture evidence')};
  const run=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'actual-final-review-selection',
    laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules}),
      restoreHypotheticalBranch:async()=>{},restoreFormationSelectionBranch:async()=>{},restoreProjectedScenarioBranch:async()=>{},restoreNativeActionBranch:async()=>{}},
    builderPort:{evaluateRosterCandidate:()=>{report.nativeCalls++;throw Error('NO_NATIVE_OR_BUILDER_REPLAY');}},
    deliberation:{deliberate:async()=>{report.providerCalls++;throw Error('NO_MODEL_REVIEW_REPLAY');}}});
  const draft=await get(state.draftRef),assessment=await run.finalAssessment();
  const strategyCycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:get});
  return {state,draft,assessment,strategyCycle,builderVerdict:await get(draft.builderVerdictRef)};
}
function publish(f){return createRosterWorkflowAcceptanceV1({workflowId,...f,acceptedAt:'2026-10-29T00:00:00.000Z'});}
try{
  const latestId='final-review:r5:component_choices:round2',firstId='final-review:r5:component_choices';
  const latest=source.work.find(w=>w.id===latestId),first=source.work.find(w=>w.id===firstId);
  assert.equal(source.draftRevision,5);assert.equal(latest.status,'evidence_ready');assert.equal(first.status,'evidence_ready');
  const f=await fixture();assert.equal(f.assessment.readyForRelease,true);
  report.beforePublicationRefs=f.assessment.reviewRefs;
  const accepted=publish(f); // RED: ROSTER_DECISION_CURRENT_FINAL_REVIEW_REQUIRED.
  assert.equal(accepted.sessionReceipt.reviewRefs.length,6);
  const component=accepted.sessionReceipt.reviewRefs.find(r=>r.domain==='component_choices');
  assert.equal(component.workId,latestId);assert.equal(component.resultRef,latest.resultRef);
  assert.ok(!accepted.sessionReceipt.reviewRefs.some(r=>r.workId===firstId));
  assert.equal(accepted.sessionReceipt.strategyImprovementProven,false);
  assert.deepEqual(accepted.candidateInput,f.draft.candidateInput);
  report.checks.push('actual Run assessment and publication agree on six effective domain reviews; exact latest component verdict selected');

  const waiting=structuredClone(source),waitWork=waiting.work.find(w=>w.id===latestId);
  waitWork.status='ready';waitWork.resultRef=null;
  const pending=await fixture(waiting);
  assert.equal(pending.assessment.readyForRelease,false);
  assert.throws(()=>publish(pending),/ROSTER_DECISION_NOT_READY_FOR_ACCEPTANCE/u);
  assert.ok(!pending.assessment.reviewRefs.some(r=>r.workId===firstId),'pending newer round cannot revive old review');

  const rejected=await read(latest.resultRef);
  rejected.value.checks[0]={...rejected.value.checks[0],verdict:'needs_evidence',requiredData:['controlled missing current fact']};
  const failed=await fixture(structuredClone(source),new Map([[latest.resultRef,rejected]]));
  assert.equal(failed.assessment.readyForRelease,false);
  assert.throws(()=>publish(failed),/ROSTER_DECISION_NOT_READY_FOR_ACCEPTANCE/u);
  report.checks.push('pending or rejected latest review still blocks; original first-round result is never a fallback');

  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.status='passed';report.selectedReviews=accepted.sessionReceipt.reviewRefs;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
