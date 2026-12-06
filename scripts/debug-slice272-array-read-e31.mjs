// D fetched six formation options but delivered none because the array itself
// exceeded the per-child size. Replay the actual Product request preparation.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes);
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const out=await fs.mkdtemp(path.join(root,'build/slice272-array-read-e31-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
 let state=copy(original),captured=null,stop=false;const memory=new Map();
 const source=state.work.find(w=>w.resultRef==='51032c37cec58159b09d1fa2c014f2e95f88c1ffd5bcb849b58121b7faae22ae');
 const id=source.id,descriptor=copy(source.inputs.tools.value);
 const handoffOnly=process.argv.includes('--handoff');
 const fetched=await get('91b744c384427f76502f347c55294b3ae894acc5638efdd2c7b88b4cfd0424b2');
 assert.equal(fetched.status,'read');assert.equal(fetched.value.length,6);
 if(!handoffOnly){
 state.work=state.work.filter(w=>!w.id.startsWith(id+':'));
 const work=state.work.find(w=>w.id===id);work.status='needs_model_choice';work.resultRef='9d660a26075702e7bf4a24050f6d88b8c1685af621093d1d69ef1d9b0aec1753';
 work.operationState.calls=work.operationState.calls.slice(0,1);work.operationState.turn=1;
 work.operationState.pending=null;work.operationState.correction=null;work.operationState.consecutiveCorrections=0;
 }
 state.events=[];
 const store={load:async()=>copy(state),save:async s=>{state=copy(s);},get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),
  put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
 const deny=()=>{report.nativeCalls++;assert.fail('No Native query/action/Builder in this request-delivery gate');};
 const ps=original.evidence.findLast(e=>e.id.startsWith('participant-source:')),participants=ps?await get(ps.artifactRef):null;
 const lab={...Object.fromEntries(descriptor.operations.map(row=>[row.method,deny])),
  labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
  describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries)};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e31-read-delivery-only',
  laboratory:lab,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
  shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
  deliberation:{deliberate(){report.providerCalls++;assert.fail('Stop before Provider');}}});
 const run=await make();
 if(handoffOnly){
  const before=copy(state),goalId=createRosterWorkflowGraphV1(state).owner(id).goalId;
  const badTool=state.work.find(w=>w.id===id+':order0:read-formation-options');
  assert.equal(badTool.status,'ready');assert.equal(badTool.inputRef??null,null);
  const returned=await run.returnInvestigation({goalId,reason:'E31 source-delivery repair: saved six-option formation array was fetched but omitted from the actual method request. The pending inspect order cannot read that saved array and has not executed. Return the exact original local predicate and saved sources to their responsible author; no new Native observation or strategy approval is claimed.'});
  assert(returned?.decisionId);report.handoff=returned;
  const graph=createRosterWorkflowGraphV1(state);
  assert.equal(graph.canRun(badTool.id),false);assert.equal(state.draftRef,before.draftRef);
  assert.equal(state.work.find(w=>w.id===id).resultRef,source.resultRef);
  report.checks.push('现有Product回交暂停未执行inspect分支，保留旧回复/候选/事实及原稿');
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:returned.decisionId});
  await fs.writeFile(path.join(out,'handoff-checkpoint.json'),JSON.stringify({state,artifacts:[...memory],captured})+'\n');
  const assignment=captured?.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(assignment?.workId,returned.decisionId);
  assert.equal(assignment.inputs.wholeDraft.value.revision,23);
  assert(assignment.inputs.investigationFrontier.value.returnReason.includes('E31 source-delivery repair'));
  assert(assignment.inputs.unfinishedMethods.value.some(w=>w.workId===badTool.id));
  const retained=await store.get('8c15b0d04ac05f26a1eaad5861e314696b71a3803490736f96f08c63b0bbbd25');
  assert.deepEqual(retained,await get('8c15b0d04ac05f26a1eaad5861e314696b71a3803490736f96f08c63b0bbbd25'));
  const oldWork=copy(state.work),cold=await make();assert.deepEqual((await cold.inspect()).work,oldWork);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.checks.push('实际作者请求承接原问题/未执行方法/当前r23，保存队形原件保持，冷构造不执行工具或模型');
  report.status='passed';
 }else{
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
 await fs.writeFile(path.join(out,'request.json'),JSON.stringify(captured)+'\n');
 assert.equal(captured?.promptNodes.find(n=>n.kind==='workflow_role_assignment')?.workId,id);
 const rows=captured.promptNodes.filter(n=>n.kind==='exact_read_results').flatMap(rosterExactReadRowsV1);
 const selected=rows.filter(r=>r.evidenceId===fetched.evidenceId&&r.pointer.startsWith(fetched.pointer+'/'));
 report.observed={fetchedCharacters:JSON.stringify(fetched.value).length,requestedItems:6,deliveredChildPointers:selected.map(r=>r.pointer)};
 for(const [i,option]of fetched.value.entries()){
  const delivered=selected.find(r=>r.pointer===fetched.pointer+'/'+i);
  assert(delivered,'Fetched formation option '+i+' must be delivered as an exact child in the actual Product request');
  assert.deepEqual(delivered.value,option);assert.equal(delivered.requestedPointer,fetched.pointer);
 }
 assert(!rows.some(r=>r.evidenceId===fetched.evidenceId&&r.pointer===fetched.pointer),'Do not claim a whole-parent read');
 assert(!captured.promptNodes.find(n=>n.kind==='fetched_source_read_navigation')?.entries.some(e=>e.evidenceId===fetched.evidenceId&&e.pointer===fetched.pointer));
 report.checks.push('原6项队形在实际下一请求中逐项原值交付、索引不变；不伪装成整父节点读取');
 const before=copy(state.work),draft=state.draftRef,cold=await make();assert.deepEqual((await cold.inspect()).work,before);
 assert.equal(state.draftRef,draft);assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
 report.checks.push('Provider前停止，冷读取不派发／改稿／调用Native；原D字节保持');report.status='passed';
 }
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
