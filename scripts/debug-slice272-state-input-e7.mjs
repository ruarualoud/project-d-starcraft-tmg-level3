// Actual C e4242: a saved invocation example retained branchIdRef:'', while
// binding a whole stateRef into /base. Test only the pre-Native handoff and the
// current invocation metadata delivered beside immutable historical reads.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterWorkflowToolReturnWorkV1,publishRosterWorkflowUnresolvedSourcesV1} from '../packages/roster-strategist/roster-workflow-tool-return-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const get=ref=>fs.readFile(source+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const bytes=await fs.readFile(source+'/workflow.json'),state=JSON.parse(bytes);
const out=await fs.mkdtemp(root+'/build/slice272-state-input-e7-');
const report={status:'running',checks:[],failures:[],providerCalls:0,nativeCalls:0,productionWrites:0,
  scope:'pre-Native binding failure and actual role request delivery; not complete initialization, strategy or release'};
const original=state.work.find(w=>w.id==='review-resolution:r14:map_and_arrival:method:1dcf206e49852b7e:order-repair0:order0:first-round-init');
assert(original,'exact failed C work required');
const descriptor=await get(state.evidence.filter(e=>e.id.startsWith('tool-contract:')).at(-1).artifactRef);
async function check(name,body){try{await body();report.checks.push(name);}catch(error){report.failures.push({name,message:error.message,stack:error.stack?.split('\n').slice(0,6)});}}

if(process.argv.includes('--legacy-recovery-only')){
  const prior=root+'/build/slice272-state-input-e7-5gugnG';
  await fs.mkdir(out+'/workflow/artifacts',{recursive:true});
  await fs.copyFile(prior+'/workflow/workflow.json',out+'/workflow/workflow.json');
  for(const name of await fs.readdir(prior+'/workflow/artifacts'))
    await fs.link(prior+'/workflow/artifacts/'+name,out+'/workflow/artifacts/'+name);
  await check('原unknown停点经同一纯绑定校验回交；不执行、不重置、不重复迁移',async()=>{
    const store=createRosterDecisionWorkflowStoreV1({directory:out+'/workflow'});
    const tool=createRosterWorkflowLaboratoryExecutorV1({store,laboratory:{
      labDescriptor:()=>structuredClone(descriptor.laboratory),runScenarioBranch:()=>assert.fail('no Native')}});
    const core=await createRosterDecisionWorkflowV1({store,execute:()=>assert.fail('no dispatch'),
      validateToolBindings:(s,i)=>tool.validateBindings(s,i)});
    const before=await core.inspect(),old=before.work.find(w=>w.id===original.id);
    assert.equal(old.failure.dispatchOutcome,'unknown');
    await core.dispatch({type:'reconcile_unissued_bound_inputs'});
    const after=await core.inspect(),work=after.work.find(w=>w.id===old.id);
    assert.equal(work.status,'needs_model_choice');assert.equal(work.attempt,old.attempt);
    assert.deepEqual(work.failureHistory.at(-1).failure,old.failure);
    const value=await store.get(work.resultRef);
    assert.equal(value.value.dispatchOutcome,'not_dispatched');assert.equal(value.value.executed,false);
    const prefix=JSON.parse(await fs.readFile(root+'/build/slice272-state-input-e7-h5ckI8/workflow/workflow.json','utf8'));
    const prefixRef=prefix.work.find(w=>w.id===original.id).resultRef;
    const passed=JSON.parse(await fs.readFile(root+'/build/slice272-state-input-e7-h5ckI8/workflow/artifacts/'+prefixRef+'.json','utf8'));
    assert.deepEqual(value,passed,'retained and fresh inputs must use the same error projection');
    const cold=await createRosterDecisionWorkflowV1({store,execute:()=>assert.fail('no dispatch'),
      validateToolBindings:(s,i)=>tool.validateBindings(s,i)});
    await cold.dispatch({type:'reconcile_unissued_bound_inputs'});
    const reopened=(await cold.inspect()).work.find(w=>w.id===old.id);
    assert.equal(reopened.resultRef,work.resultRef);assert.deepEqual(reopened.failureHistory,work.failureHistory);
  });
  assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);
  report.status=report.failures.length?'failed':'passed';report.continuedFrom=prior;
  await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify({out,...report}));process.exit(report.failures.length?1:0);
}

if(process.argv.includes('--finish-saved')){
  const prior=path.resolve(process.argv[process.argv.indexOf('--finish-saved')+1]);
  await fs.mkdir(out+'/workflow/artifacts',{recursive:true});
  await fs.copyFile(prior+'/workflow/workflow.json',out+'/workflow/workflow.json');
  for(const name of await fs.readdir(prior+'/workflow/artifacts'))
    await fs.link(prior+'/workflow/artifacts/'+name,out+'/workflow/artifacts/'+name);
  await check('仅补已保存的失败证据发布及冷恢复，不重跑绑定前缀',async()=>{
    const store=createRosterDecisionWorkflowStoreV1({directory:out+'/workflow'});
    const core=await createRosterDecisionWorkflowV1({store,execute:()=>assert.fail('no replay allowed')});
    const saved=await core.inspect(),work=saved.work.find(w=>w.id===original.id);
    assert.equal(work.status,'needs_model_choice');
    const failure=await store.get(work.resultRef);
    assert.equal(failure.value.dispatchOutcome,'not_dispatched');
    assert.equal(failure.value.executed,false);assert.equal(failure.value.inputBindings.length,1);
    await publishRosterWorkflowUnresolvedSourcesV1({state:saved,readArtifact:store.get,publish:c=>core.dispatch(c)});
    const cold=await createRosterDecisionWorkflowV1({store,execute:()=>assert.fail('no cold dispatch')});
    const after=await cold.inspect();
    assert.equal(after.work.find(w=>w.id===original.id+':input-repair').status,'ready');
    assert.equal(after.work.find(w=>w.id===original.id).resultRef,work.resultRef);
    assert.equal(after.acceptanceGranted,false);
  });
  await check('复用已捕获请求核对新说明与不可变旧字符串',async()=>{
    const captured=JSON.parse(await fs.readFile(prior+'/request.json','utf8'));
    const node=captured.promptNodes.find(n=>n.kind==='current_saved_source_invocation_contracts');
    const row=node.contracts.find(r=>r.capability==='firstRoundInitialization');
    assert.equal(row.currentContract.version,'shared_official_first_round_setup_v2');
    assert.equal(row.currentContract.workflowStateBinding.argumentPointer,'/stateRef');
    assert.equal(row.currentContract.workflowArguments.branchIdRef,undefined);
    assert.equal(row.originalArtifactUnchanged,true);assert.equal(node.nativeFact,false);
    const parent=state.work.find(w=>w.id.endsWith('method:1dcf206e49852b7e:order-repair0'));
    const read=parent.operationState.reads.find(r=>r.pointer==='/receipt/scenarioConstruction/firstRoundInitialization');
    const retained=await get(read.resultRef);
    assert.notEqual(retained.value.version,row.currentContract.version);
    assert.equal(typeof retained.value.request,'string');assert.match(retained.value.request,/branchIdRef/);
    report.passedRequestPrefix=prior+'/request.json';
  });
  assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);
  report.status=report.failures.length?'failed':'passed';report.continuedFrom=prior;
  await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify({out,...report}));process.exit(report.failures.length?1:0);
}

await check('实际core绑定错误必须进入同问题参数修复；冷恢复不重放',async()=>{
  const store=createRosterDecisionWorkflowStoreV1({directory:out+'/workflow'});
  // These trap ports return NO Rules result. The actual failed request must
  // be rejected before reaching either Native or a provider.
  const laboratory={labDescriptor:()=>structuredClone(descriptor.laboratory),
    runScenarioBranch:()=>{report.nativeCalls++;assert.fail('invalid bound input must not reach Native');}};
  const tool=createRosterWorkflowLaboratoryExecutorV1({laboratory,store});
  const core=await createRosterDecisionWorkflowV1({store,execute:(a,c)=>tool.execute(a,c)});
  await core.dispatch({type:'initialize',scope:state.scope});
  const entry=state.evidence.find(e=>e.id===original.inputs.binding0.id);
  await core.dispatch({type:'publish_evidence',id:entry.id,title:entry.title,kind:entry.kind,bindings:entry.bindings,
    value:await get(entry.artifactRef),conditions:entry.conditions});
  const work={id:original.id,role:original.role,bindings:original.bindings,inputs:structuredClone(original.inputs)};
  await core.dispatch({type:'enqueue',work:[work]});
  await core.dispatch({type:'run_ready',workIds:[work.id],concurrency:1});
  const after=await core.inspect(),actual=after.work.find(w=>w.id===work.id);
  await fs.writeFile(out+'/binding-work.json',JSON.stringify(actual,null,2));
  assert.equal(actual.status,'needs_model_choice','pre-dispatch input must not become unknown/needs_repair');
  const result=await store.get(actual.resultRef);
  assert.equal(result.value.code,'ROSTER_WORKFLOW_STATE_REF_INVALID');
  assert.equal(result.value.dispatchOutcome,'not_dispatched');
  assert.equal(result.value.executed,false);assert.equal(result.value.nativeSuccess,false);
  assert.equal(result.value.request.branchIdRef,'');
  assert.equal(result.value.request.base.schema,'roster_workflow_state_ref_v1');
  assert.equal(result.value.inputBindings.length,1);
  const repair=tool.projectRepair(result.value);
  assert.equal(repair.sourceContract,'roster_workflow_state_ref_v1');
  const returned=createRosterWorkflowToolReturnWorkV1({state:after,work:actual,failure:result.value,
    queryRepair:repair,toolDescriptor:descriptor,sourceInputs:{}});
  assert.equal(returned.repairOf,work.id);
  assert.deepEqual(returned.inputs.task.value.originalWork,original.inputs.request.value);
  await publishRosterWorkflowUnresolvedSourcesV1({state:after,readArtifact:store.get,publish:c=>core.dispatch(c)});
  await core.dispatch({type:'enqueue',work:[returned]});
  const cold=await createRosterDecisionWorkflowV1({store,execute:()=>assert.fail('cold read cannot dispatch')});
  assert.equal((await cold.inspect()).work.find(w=>w.id===returned.id).status,'ready');
  assert.equal((await cold.inspect()).acceptanceGranted,false);
  await fs.writeFile(out+'/repair-handoff.json',JSON.stringify({result,returned},null,2));
});

if(!process.argv.includes('--binding-only'))await check('实际方法角色请求区分旧调用说明与当前接口，保留原读值',async()=>{
  const parent=state.work.find(w=>w.id==='review-resolution:r14:map_and_arrival:method:1dcf206e49852b7e:order-repair0');
  const assignment=await get(parent.inputRef);
  assignment.inputs.tools={source:'literal',value:structuredClone(descriptor)};
  const isolated=structuredClone(state);isolated.work.find(w=>w.id===parent.id).status='ready';
  const memory=new Map();let captured;
  const store={load:async()=>isolated,get:async ref=>memory.has(ref)?memory.get(ref):get(ref),
    put:async value=>{const ref='e7-capture-'+memory.size;memory.set(ref,structuredClone(value));return ref;}};
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'e7-capture',
    deliberation:{deliberate:()=>assert.fail('no live Provider')},
    onRequest:async request=>{captured=request;throw Error('E7_CAPTURED');}});
  await assert.rejects(()=>execute(assignment,{operationState:structuredClone(parent.operationState),
    checkpointOperation:async()=>{},readEvidence:async()=>assert.fail('no unrecorded read required')}),/E7_CAPTURED/);
  await fs.writeFile(out+'/request.json',JSON.stringify(captured,null,2));
  const node=captured.promptNodes.find(n=>n.kind==='current_saved_source_invocation_contracts');
  assert(node,'historical source recipe needs explicit current capability metadata beside it');
  const row=node.contracts.find(r=>r.capability==='firstRoundInitialization');
  assert.equal(row.currentContract.version,'shared_official_first_round_setup_v2');
  assert.equal(row.currentContract.workflowStateBinding.argumentPointer,'/stateRef');
  assert.equal(row.currentContract.workflowArguments.branchIdRef,undefined);
  assert.equal(row.originalArtifactUnchanged,true);assert.equal(node.nativeFact,false);
  const originalRead=parent.operationState.reads.find(r=>r.pointer==='/receipt/scenarioConstruction/firstRoundInitialization');
  const savedRead=await get(originalRead.resultRef);
  assert.notEqual(savedRead.value.version,row.currentContract.version);
  assert.equal(typeof savedRead.value.request,'string');assert.match(savedRead.value.request,/branchIdRef/);
});
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);
report.status=report.failures.length?'failed':'passed';
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));if(report.failures.length)process.exitCode=1;
