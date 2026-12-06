// Concrete D sibling source bug. A local duplicate leg exercises the real
// Product executor/cache against saved real receipts, never a fake Native result.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'/build/slice272-temporal-preparation-e54-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,unexpectedNativeDispatches:[]};
const bytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(bytes),memory=new Map();let state=copy(original);
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async value=>{state=copy(value);},get,put:async value=>{
  const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
try{
  const first=state.work.find(w=>w.resolvedByWorkId&&w.inputs?.request?.value?.temporalBatchScope
    &&w.inputs.request.value.args.unitId==='player1-marine-1'&&w.inputs.request.value.args.markerId==='mission-marker-1');
  assert.ok(first);const saved=await get(first.resultRef);assert.equal(saved.value.receipt.outcome,'witness_found');
  const id='e54:injected-same-batch-duplicate-leg';
  const fixture={id,role:first.role,bindings:copy(first.bindings),inputs:copy(first.inputs),experimentOwnerId:first.experimentOwnerId,status:'ready',resultRef:null};
  state.work.push(fixture);const initialRequest=copy(fixture.inputs.request.value);
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const deny=args=>{report.unexpectedNativeDispatches.push(copy(args));throw Error('E54_UNEXPECTED_NATIVE_DISPATCH');};
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),
    readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e54-preparation',laboratory,
    builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,deliberation:{deliberate:()=>{report.providerCalls++;throw Error('No model belongs to source preparation reuse');}}});
  let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  const work=state.work.find(w=>w.id===id),result=await get(work.resultRef);
  await fs.writeFile(out+'/product-result.json',JSON.stringify(result,null,2));
  assert.equal(report.unexpectedNativeDispatches.length,0,'Shared verified preparation must bind before the Native query, not rediscover the setup failure');
  assert.equal(work.status,'evidence_ready');assert.equal(result.value.status,'completed');
  assert.equal(result.value.queryReuse.newObservation,false);assert.equal(result.value.receipt.receiptHash,saved.value.receipt.receiptHash);
  const binding=result.value.inputBindings.find(b=>b.normalization==='same_batch_temporal_preparation_v1');assert.ok(binding);
  assert.equal(result.value.submittedArguments.stateRef.stateHash,binding.priorValue.stateHash);
  assert.equal(result.value.stateRef.stateHash,binding.value.stateHash);
  assert.deepEqual(state.work.find(w=>w.id===id).inputs.request.value,initialRequest);
  const {resolveRosterTemporalPreparationReuseV1:resolve}=await import('../packages/roster-strategist/roster-temporal-preparation-reuse-v1.mjs');
  const args=copy(result.value.submittedArguments),baseState=copy(original);
  const prepared=await resolve({state:baseState,workId:first.id,selected:initialRequest,args,readArtifact:get});assert.ok(prepared);
  for(const kind of ['other_batch','changed_source','stale_binding','changed_preparation','missing_evidence']){
    const local=copy(baseState),query=copy(initialRequest),a=copy(args);let reader=get;
    if(kind==='other_batch')query.experimentId+=':other';
    if(kind==='changed_source')a.stateRef.stateHash='different-source';
    if(kind==='stale_binding')local.scope.rules='different-runtime';
    if(kind==='changed_preparation')reader=async ref=>{const value=await get(ref);if(ref===prepared.binding.preparationResultRef){value.value.submittedArguments.spec.activeSideKey='player2';}return value;};
    if(kind==='missing_evidence')local.evidence=local.evidence.filter(e=>e.id!==prepared.binding.preparationEvidenceId);
    assert.equal(await resolve({state:local,workId:first.id,selected:query,args:a,readArtifact:reader}),null,kind);
  }
  const before=copy(state.work.find(w=>w.id===id));run=await make();assert.deepEqual(state.work.find(w=>w.id===id),before);
  assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);
  report.checks.push('同Product参数绑定→同源准备复用→既有精确查询缓存→保存结果/原请求不变→冷恢复，不执行Native/模型');
  report.checks.push('不同批次/起点/规则绑定/准备程序/缺证据均不自动替换来源');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report,unexpectedNativeDispatches:report.unexpectedNativeDispatches.length}));
