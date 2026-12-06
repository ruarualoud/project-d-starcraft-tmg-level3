import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterWorkflowToolRepairV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import * as scene from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';

const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'build/slice272-scenario-phase-e91-');
const bytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(bytes),copy=structuredClone,memory=new Map();
let state=copy(original),stop=true,captured;
const read=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get:read,
  put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref;}};
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const mark=async label=>{
  report.checks.push(label);
  await fs.writeFile(out+'/progress.json',JSON.stringify(report,null,2));
  console.log(label);
};
try{
  const workId='review-resolution:r24:combat_and_losses:order0:scene-1:input-repair:order0:scene-1';
  const work=original.work.find(w=>w.id===workId),failure=(await read(work.resultRef)).value;
  const repair=projectRosterWorkflowToolRepairV1(failure);
  if(process.argv[2]){
    const prior=JSON.parse(await fs.readFile(process.argv[2]+'/result.json','utf8'));
    report.reusedPassedEvidence={directory:process.argv[2],checks:prior.checks};
  }else{
  assert.equal(repair?.correctable,true,'saved start_of_round with arbitrary placements has no recoverable source diagnosis');
  let fresh;
  try{scene.assertPregameStartOfRoundScenarioInputV1(failure.request.spec);}catch(error){fresh=error;}
  assert.equal(fresh.code,failure.code);assert.deepEqual(repair,fresh.queryRepair);
  assert.equal(repair.originalQueryNotAnswered,true);
  assert.ok(repair.failureTargets.some(t=>t.requestPointer==='/toolRequest/spec'));
  const validParameters={kind:'hypothetical_geometry',preservePositions:true,phase:'start_of_round',
    activeSideKey:'player1',placements:[]};
  assert.equal(projectRosterWorkflowToolRepairV1({...failure,
    submittedArguments:{...failure.submittedArguments,spec:validParameters},
    request:{...failure.request,spec:validParameters}}),null,
  'do not invent parameter diagnosis for unknown source-eligibility failure');
  assert.throws(()=>scene.assertPregameStartOfRoundScenarioInputV1({
    kind:'hypothetical_geometry',preservePositions:true,phase:'start_of_round',
    activeSideKey:'player2',placements:[]},{firstPlayerSideKey:'player1'}),
  e=>e.queryRepair?.failureTargets?.[0].requestPointer==='/toolRequest/spec/activeSideKey');
  await mark('原保存失败与新调用共用诊断；参数正确但来源未知不伪造可修原因，真实先手由来源约束');
  }
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const participants=await read(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder execution authorized in E91');};
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,
    restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const make=()=>createRosterDecisionWorkspaceRunV1({
    workflowStore:store,scope:state.scope,sessionId:'e91-source-diagnosis',laboratory,
    builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
    shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
    deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider');}}});
  let run=await make();
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});
  const id=workId+':input-repair',job=state.work.find(w=>w.id===id);
  assert.ok(job,'Product synchronize must enqueue the method repair');
  assert.equal(job.repairOf,workId);assert.deepEqual(job.inputs.task.value.failure.queryRepair,repair);
  assert.deepEqual(job.inputs.task.value.originalWork,work.inputs.request.value);
  assert.equal(state.draftRef,original.draftRef);
  assert.equal(state.work.find(w=>w.id===workId).status,'needs_model_choice');
  for(const old of original.work.filter(w=>w.status==='waiting_dependency'
    &&w.id.startsWith('review-resolution:r24:combat_and_losses:order0:')))
    assert.equal(state.work.find(w=>w.id===old.id).status,'waiting_dependency');
  await mark('同Product同步唯一修复任务；原失败/原问题保持，后继占点和Supply测量不抢跑');
  await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts');
  for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));
  state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));memory.clear();
  for(const file of await fs.readdir(out+'/artifacts'))
    memory.set(file.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+file,'utf8')));
  run=await make();stop=false;
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  assert.equal(captured?.roleCommunication?.workId,id);
  const task=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.task.value;
  assert.deepEqual(task.failure.queryRepair,repair);assert.equal(task.failure.code,failure.code);
  assert.equal(state.work.filter(w=>w.id===id).length,1);assert.equal(state.draftRef,original.draftRef);
  await fs.writeFile(out+'/request.json',JSON.stringify(captured));
  await mark('保存/冷恢复实际方法请求收到准确源合同且不重复排队；0模型/Native/表Plan写入');
  report.status='passed';
}catch(error){
  report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};
  process.exitCode=1;
}
assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
await fs.writeFile(out+'/last-checkpoint.json',JSON.stringify(state));
console.log(JSON.stringify({directory:out,...report}));
