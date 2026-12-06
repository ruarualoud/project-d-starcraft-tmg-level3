// Actual D repair loop: read-only single-unit legs share one batch scope.
// No Native execution or model call; validate the actual product handoff first.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterDecisionWorkspaceRunV1,prepareRosterWorkflowMethodCompilationV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'/build/slice272-temporal-batch-e51-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const bytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(bytes),memory=new Map();let state=copy(original);
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async value=>{state=copy(value);},get,put:async value=>{
  const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
try{
  const repair=state.work.findLast(w=>w.status==='ready'&&w.inputs?.task?.value?.error?.code==='ROSTER_WORKFLOW_TEMPORAL_SINGLE_PARTICIPANT_REQUIRED');
  assert.ok(repair);const order=copy(repair.inputs.task.value.failedOrder);
  const context=await prepareRosterWorkflowMethodCompilationV1({state,work:repair,result:{value:{workOrders:[order]}},readArtifact:get});
  const compile=o=>compileRosterWorkflowExperimentV1({order:o,scope:repair.bindings,namespace:repair.id+':order0',evidenceDirectory:state.evidence,...context});
  const jobs=compile(order),temporal=jobs.filter(j=>j.inputs.request.value.operation==='bounded_unit_temporal');
  assert.equal(temporal.length,8);assert.equal(jobs.length,order.steps.length);
  for(const job of temporal){const request=job.inputs.request.value;
    assert.deepEqual(request.experimentScope.participantUnitIds,[request.args.unitId]);
    assert.equal(request.temporalBatchScope.jointWitness,false);
    assert.deepEqual(request.temporalBatchScope.participantUnitIds,order.experimentScope.participantUnitIds);
    assert.deepEqual(request.args,JSON.parse(order.steps.find(s=>job.id.endsWith(':'+s.stepId)).argumentsJson));
  }
  report.checks.push('真实四单位八腿原订单编译为独立单单位请求；参数不改，不构成联合到达或战史');
  const foreign=copy(order);foreign.steps.find(s=>s.operation==='bounded_unit_temporal').argumentsJson=JSON.stringify({...JSON.parse(foreign.steps.find(s=>s.operation==='bounded_unit_temporal').argumentsJson),unitId:'not-authorized'});
  assert.throws(()=>compile(foreign));
  const linked=copy(order);linked.steps.find(s=>s.operation==='bounded_unit_temporal').bindings[0]={argumentPointer:'/stateRef',fromStepId:'temporal-marine-1-marker-1',fromEvidenceNumber:0,resultPointer:'/stateRef'};
  assert.throws(()=>compile(linked));
  const action=copy(order);action.steps[0]={...action.steps[0],operation:'native_action',argumentsJson:'{}'};assert.throws(()=>compile(action));
  report.checks.push('未授权单位、把前一时序结果接成共同战史、混入原生动作均拒绝');
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native');};
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),
    readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e51-temporal-batch',laboratory,
    builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
    deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('Mechanical scope repair must not call a model');}}});
  let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:repair.id});
  const after=state.work.find(w=>w.id===repair.id),result=await get(after.resultRef);
  await fs.writeFile(out+'/product-result.json',JSON.stringify(result,null,2));
  assert.equal(after.status,'evidence_ready');assert.equal(result.value.mechanicalOrderRecovery.providerCalled,false);
  assert.deepEqual(result.value.workOrders,[order]);
  const queued=state.work.filter(w=>w.experimentOwnerId===repair.id&&w.role==='roster_workflow_tool');
  assert.equal(queued.length,order.steps.length);assert.equal(queued.filter(j=>j.inputs.request.value.temporalBatchScope).length,8);
  assert.equal(state.draftRef,original.draftRef);assert.deepEqual(original.work.filter(w=>w.operationState?.calls?.length).map(w=>[w.id,w.operationState.calls]),state.work.filter(w=>w.operationState?.calls?.length).map(w=>[w.id,w.operationState.calls]));
  const count=state.work.length;run=await make();assert.equal(state.work.length,count);
  assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);
  report.checks.push('原产品修复子任务确定性重编译→八腿工具排队→冷恢复不重复；旧调用/Plan/生产字节保留，0模型/Native');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
