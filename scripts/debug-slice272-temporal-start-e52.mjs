// D's actual Native prerequisite was advertised, but not delegated to repair.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {rosterWorkflowChoiceContractV1,rosterWorkflowDelegatedStepKindV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
import {createRosterDecisionWorkspaceRunV1,prepareRosterWorkflowMethodCompilationV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'/build/slice272-temporal-start-e52-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const bytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(bytes),memory=new Map();let state=copy(original);
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async value=>{state=copy(value);},get,put:async value=>{
  const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
try{
  const repair=state.work.findLast(w=>w.status==='ready'&&w.inputs?.orderFailureReturn?.value?.failure?.error?.code==='ROSTER_WORKFLOW_CHOICE_SCOPE_EXCEEDED');
  assert.ok(repair);const order=copy(repair.inputs.orderFailureReturn.value.failure.order);
  const contract=rosterWorkflowChoiceContractV1({state,workId:repair.id});
  assert.equal(contract.preparationScope?.kind,'single_unit_temporal_round_one','The real tool-provided starting procedure must be delegated');
  const context=await prepareRosterWorkflowMethodCompilationV1({state,work:repair,result:{value:{workOrders:[order]}},readArtifact:get});
  const compile=o=>compileRosterWorkflowExperimentV1({order:o,scope:repair.bindings,namespace:repair.id+':order0',evidenceDirectory:state.evidence,...context});
  const jobs=compile(order);assert.equal(jobs.length,1);
  const request=jobs[0].inputs.request.value;
  assert.equal(request.operation,'scenario');assert.deepEqual(request.args,JSON.parse(order.steps[0].argumentsJson));
  assert.ok(request.guards.some(g=>g.name==='temporalInitializationSource'&&g.expected.stateHash===contract.preparationScope.sourceStateRef.stateHash));
  assert.equal(rosterWorkflowDelegatedStepKindV1(contract,{operation:'scenario',args:request.args}),'prerequisite');
  const changed=copy(order);const args=JSON.parse(changed.steps[0].argumentsJson);args.spec.activeSideKey='player2';changed.steps[0].argumentsJson=JSON.stringify(args);assert.throws(()=>compile(changed));
  assert.equal(rosterWorkflowDelegatedStepKindV1(contract,{operation:'native_action',args:{}}),'outside');
  const noSource=copy(order);noSource.steps[0].bindings=[];assert.throws(()=>compile(noSource));
  report.checks.push('原生失败给出的精确准备步骤可用，属于先决条件；改选边/缺来源/直接Native动作不在授权范围');
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native');},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),
    readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e52-start',laboratory,
    builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('Saved setup preparation needs no new model');}}});
  let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:repair.id});
  const after=state.work.find(w=>w.id===repair.id),result=await get(after.resultRef);
  await fs.writeFile(out+'/product-result.json',JSON.stringify(result,null,2));
  assert.equal(after.status,'evidence_ready');assert.equal(result.value.mechanicalOrderRecovery.kind,'single_unit_temporal_round_one');
  assert.deepEqual(result.value.workOrders,[order]);
  const queued=state.work.filter(w=>w.experimentOwnerId===repair.id&&w.role==='roster_workflow_tool');assert.equal(queued.length,1);
  assert.ok(queued[0].inputs.request.value.guards.some(g=>g.name==='temporalInitializationSource'));
  const sourceInput=queued[0].inputs.temporalInitializationSource;
  assert.ok(sourceInput.id&&sourceInput.pointer.endsWith('/stateRef'));
  assert.equal(state.draftRef,original.draftRef);const count=state.work.length;run=await make();assert.equal(state.work.length,count);
  assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);
  report.checks.push('同Product旧失败任务→零模型编译→带精确源守卫的准备工具→冷恢复不重复，原生产/Plan不改');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
