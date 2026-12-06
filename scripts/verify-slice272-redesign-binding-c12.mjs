// Concrete C12 failure: a paid, accepted redesign was skipped because the
// fact-to-strategy handoff omitted Plan identity. Never mutate the source run.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {createRosterExperimentOwnerContinuationV1} from '../packages/roster-strategist/roster-workflow-experiment-owner-v1.mjs';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const read=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes),draft=await read(state.draftRef);
const author=state.work.find(w=>w.resultRef==='e3f5bfcee5b5a938481727fedcd83deca607fe2575c9e28404858dfcdac00b0f');
const requestRef='98fd1e9755827e22a5750fa58c7843518378efa0975d264f27834a8f73422388';
const request=await read(requestRef),requestBefore=JSON.stringify(request);
const out=await fs.mkdtemp(path.join(root,'build/slice272-redesign-binding-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:read});
  assert.equal(cycle.comparisonPurposeReady,true,'fixture must identify the actual active comparison');
  assert.equal(author.bindings.plan,undefined,'actual failed producer did not bind Plan');
  const resolved=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:read,authorWorkId:author.id});
  assert.ok(resolved,'accepted paid redesign is silently skipped despite an exact current Plan in its saved request');
  assert.equal(resolved.designRevision,3);assert.equal(resolved.authorRequestRef,requestRef);
  assert.deepEqual(resolved.request,(await read(author.resultRef)).value.comparisonDesignHandoff.request);
  report.checks.push('actual accepted redesign resolves using its immutable delivered Plan, without another Provider call');
  for(const mutate of [
    s=>s.scope.plan='different-plan',s=>s.scope.army='different-army',s=>s.draftRevision++,
    s=>s.work.find(w=>w.id===author.id).bindings.plan='different-plan',
    s=>s.work.find(w=>w.id===author.id).bindings.map='different-map',
    s=>s.work.push({id:'in-flight',status:'running'}),
    s=>s.work.push({id:'already-designed',comparisonRedesignOf:author.id}),
  ]){
    const changed=structuredClone(state);mutate(changed);
    assert.equal(await resolveRosterComparisonDesignRequestV1({state:changed,cycle,readArtifact:read,authorWorkId:author.id}),null);
  }
  for(const mutate of [
    q=>q.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.wholeDraft.value.plan.planHash='different-plan',
    q=>q.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.wholeDraft.value.revision++,
    q=>q.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId='other-author',
    q=>delete q.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.wholeDraft,
  ]){
    const changed=structuredClone(request);mutate(changed);
    assert.equal(await resolveRosterComparisonDesignRequestV1({state,cycle,
      readArtifact:ref=>ref===requestRef?changed:read(ref),authorWorkId:author.id}),null);
  }
  report.checks.push('changed/missing/misattributed Plan, stale scope/revision, in-flight work and duplicate successors remain rejected');
  const method=state.work.find(w=>w.id===author.investigationOwnerId);
  const summaryIds=Object.entries(author.inputs).filter(([key])=>/^batchFacts\d+$/u.test(key)).map(([,input])=>input.id.replace(/^role:/u,''));
  const next=createRosterExperimentOwnerContinuationV1({state,owner:method,result:await read(method.resultRef),
    summaryIds,draft,returnReason:'comparison_design_required'});
  assert.equal(next.id,author.id);assert.equal(next.role,'roster_workflow_strategy_decision');
  assert.deepEqual(next.bindings,state.scope,'new strategic owner must bind the current Plan, not inherit the fact-only scope');
  assert.equal(next.inputs.wholeDraft.value.plan.planHash,state.scope.plan);
  const fresh=structuredClone(state);fresh.work.find(w=>w.id===author.id).bindings=next.bindings;
  assert.ok(await resolveRosterComparisonDesignRequestV1({state:fresh,cycle,readArtifact:read,authorWorkId:author.id}));
  report.checks.push('real fact-to-strategy constructor binds all current dependencies and preserves the delivered whole draft');
  const queued=[];
  const progressed=await progressRosterProductComparisonV1({run:{readArtifact:read,
    requestStrategicComparisonDesign:async args=>queued.push(args)},state,draft,cycle,allowDecision:true});
  assert.deepEqual(progressed.scheduled,[cycle.id+':purpose:v3']);assert.equal(queued.length,1);
  assert.equal(queued[0].authorWorkId,author.id);assert.equal(queued[0].previousPurposeWorkId,cycle.comparisonPurposeWorkId);
  assert.equal(state.acceptanceGranted,false);assert.equal(JSON.stringify(request),requestBefore);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('actual product comparison scheduler requests v3 rather than falling through to an unrelated writer; no approvals or source changes');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
