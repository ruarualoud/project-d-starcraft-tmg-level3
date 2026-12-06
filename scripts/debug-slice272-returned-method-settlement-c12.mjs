// Regression for the three orphaned method jobs in the saved event2882 run.
// No replayed prefix, Provider, Native, production write, or synthetic success.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const prefix=path.join(root,'build/slice272-evidence-return-c12-9yOhEr');
const base=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const out=await fs.mkdtemp(path.join(root,'build/slice272-returned-method-settlement-c12-'));
const originalBytes=await fs.readFile(path.join(base,'workflow.json'));
const initial=JSON.parse(gunzipSync(await fs.readFile(path.join(prefix,'isolated-checkpoint.json.gz'))));
let state=structuredClone(initial);
const memory=new Map(JSON.parse(gunzipSync(await fs.readFile(path.join(prefix,'new-artifacts.json.gz')))));
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8'));
const store={load:async()=>structuredClone(state),save:async value=>{state=structuredClone(value);},get,
  put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
const report={status:'running',source:prefix,sourceEvent:initial.events.at(-1).sequence,
  providerCalls:0,nativeCalls:0,productionWrites:0,injectedReplies:0,trainingTruth:false,checks:[]};
try{
  const oldActive=createRosterWorkflowGraphV1(initial).activeWork();
  assert.equal(oldActive.length,3,'Use the actual blocked checkpoint');
  report.before=oldActive;
  const workflow=await createRosterDecisionWorkflowV1({store,execute:()=>assert.fail('No replay')});
  const settled=await workflow.inspect();
  assert.deepEqual(createRosterWorkflowGraphV1(settled).activeWork(),[],
    'Completed delegated return must settle all three orphaned jobs, not fabricate a query result');
  const changed=settled.work.filter(w=>oldActive.some(old=>old.id===w.id));
  for(const work of changed){
    const old=initial.work.find(w=>w.id===work.id);
    assert.equal(work.status,'returned_to_owner');assert.ok(work.branchReturnRef);
    for(const field of ['resultRef','inputRef','operationState','failure','attempt','inputs'])assert.deepEqual(work[field],old[field]);
    const result=await get(work.branchReturnRef);
    assert.equal(result.kind,'delegated_method_control_return');
    assert.equal(result.nativeQueryAutomaticallyResolved,false);assert.equal(result.planApproved,false);
  }
  for(const old of initial.work.filter(w=>w.status==='evidence_ready'))assert.deepEqual(settled.work.find(w=>w.id===old.id),old);
  assert.equal(settled.draftRef,initial.draftRef);assert.equal(settled.acceptanceGranted,false);
  report.checks.push('三条活动旧方法真实终止；原失败、输入、结果、次数、已完成来源逐值不变');
  const cold=await createRosterDecisionWorkflowV1({store,execute:()=>assert.fail('No replay')});
  assert.deepEqual(await cold.inspect(),settled,'Cold resume must be idempotent');
  report.checks.push('冷恢复不重新收尾、不重放已过前缀');
  const {projectRosterReturnedMethodSettlementsV1:project}=await import('../packages/roster-strategist/roster-workflow-returned-method-settlement-v1.mjs');
  const plans=await project({state:initial,readArtifact:get});assert.equal(plans.length,1);
  const plan=plans[0];
  for(const [name,mutate]of [
    ['在途旧操作',s=>{s.work.find(w=>w.id===oldActive[0].id).operationState.pending={requestRef:'unresolved'};}],
    ['丢失明确回交记录',s=>{s.work.find(w=>w.id===plan.goalId).investigationHandoffHistory=[];}],
    ['回交错绑',s=>{s.work.find(w=>w.id===plan.replacementOwnerId).completedStrategicDecisionId='other';}],
    ['版本过期',s=>{s.work.find(w=>w.id===plan.replacementOwnerId).bindings.map='different-map';}],
    ['其他活跃消费者',s=>{s.work.push({id:'unrelated-consumer',role:'roster_workflow_fact_summary',status:'waiting_dependency',
      bindings:{...s.scope},inputs:{receipt:{source:'work',id:oldActive[0].id,pointer:''}}});}],
  ]){
    const s=structuredClone(initial);mutate(s);
    assert.deepEqual(await project({state:s,readArtifact:get}),[],name+' must not be silently retired');
    report.checks.push(name+'仍拒绝自动收尾');
  }
  const descriptor=await get(state.evidence.filter(e=>e.id.startsWith('tool-contract:')).at(-1).artifactRef);
  const registerOnly=async()=>{};
  const app=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'offline-method-settlement',
    deliberation:{deliberate(){assert.fail('No Provider');}},
    laboratory:{labDescriptor:()=>structuredClone(descriptor.laboratory),
      describeComparisonInterventions:()=>structuredClone(descriptor.nativeInterventions),describeMapQueries:()=>structuredClone(descriptor.mapQueries),
      restoreHypotheticalBranch:registerOnly,restoreNativeActionBranch:registerOnly,restoreProjectedScenarioBranch:registerOnly,restoreFormationSelectionBranch:registerOnly,
      describeQueryContext(){assert.fail('No Native');}},
    builderPort:{evaluateRosterCandidate(){assert.fail('No mutation');}},createDraftContext(){assert.fail('No recreation');}});
  report.beforeReview=await app.finalAssessment();
  assert.deepEqual(report.beforeReview.activeWork,[]);assert.equal(report.beforeReview.readyForRelease,false);
  report.reviewScheduling=await app.requestFinalReviews();
  assert.equal(report.reviewScheduling.scheduled.length,6,'All six final domains must remain required');
  const current=await app.inspect();
  assert.ok(report.reviewScheduling.scheduled.every(id=>current.work.find(w=>w.id===id)?.status==='ready'));
  report.checks.push('同产品入口实际排入六域终审；没有审核回复/发布批准');
  assert.deepEqual(await fs.readFile(path.join(base,'workflow.json')),originalBytes);
  report.status='passed';report.finalEvent=state.events.at(-1).sequence;
}catch(error){report.status='failed';report.error={code:error.code,message:error.message,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
await fs.writeFile(path.join(out,'isolated-checkpoint.json.gz'),gzipSync(JSON.stringify(state)));
await fs.writeFile(path.join(out,'new-artifacts.json.gz'),gzipSync(JSON.stringify([...memory])));
console.log(JSON.stringify({out,status:report.status,checks:report.checks,error:report.error}));
