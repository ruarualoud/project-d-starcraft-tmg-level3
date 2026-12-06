import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-atomic-order-edit-e23-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes);
const id='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation:strategy-frontier:investigation:order-repair0';
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const report={status:'running',checks:[],providerCalls:0,injectedReplies:0,nativeCalls:0,productionWrites:0};
try{
  const saved=original.work.find(w=>w.id===id),call=saved.operationState.calls.at(-1);
  assert.equal(call.replyRef,'0baf8dabb65b7061920bf97e82c0c035229e9f4c63978fc8e369c65b0fdecdd8');
  const request=await get(call.requestRef),reply=await get(call.replyRef),before=copy(reply.output);
  const productOnly=process.argv.includes('--product-only');
  const mapped=productOnly?null:projectRosterWorkOrderEditCommandV1({request,output:reply.output});
  const order=productOnly?JSON.parse(await fs.readFile(path.join(root,'build/slice272-atomic-order-edit-e23-B7f2OQ/step-result.json'),'utf8')).result.value.workOrders[0]:mapped.output?.workOrders[0];
  if(!productOnly){
  assert.deepEqual(mapped.errors,[],'An explicit insertion before a removed original anchor must remain a deterministic atomic edit');
  assert.deepEqual(order.steps,[reply.output.stepEdits.upsert[0].step]);
  assert.deepEqual(order.experimentScope,request.strategyRepairState.failedOrder.experimentScope);
  assert.deepEqual(reply.output,before);
  assert(mapped.projection.some(p=>p.rule==='removed_original_step_position_anchor_v1'));
  const absent=copy(before);absent.stepEdits.upsert[0].beforeStepId='not-an-existing-step';
  assert.equal(projectRosterWorkOrderEditCommandV1({request,output:absent}).errors[0].code,'work_order_edit_invalid_before');
  const conflict=copy(before);conflict.stepEdits.upsert[0].step.stepId='deploy-marine-1';
  assert.equal(projectRosterWorkOrderEditCommandV1({request,output:conflict}).errors[0].code,'work_order_edit_conflicting_id');
  report.checks.push('原付费patch按原锚点合并，参数/scope/原件不变；不存在与冲突ID仍拒绝');
  }else report.checks.push('复用B7f2OQ已通过定位/冲突门，不重复执行mapper检查');
  let state=copy(original);state.events=[];const memory=new Map();let stop=false,captured;
  const store={load:async()=>copy(state),save:async s=>{state=copy(s);},get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;}};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e23-atomic-edit-injection',
    shouldStopReadQuery:()=>stop,laboratory:{labDescriptor:()=>copy(saved.inputs.tools.value.laboratory)},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Native');}},
    createDraftContext(){assert.fail('No draft mutation');},
    onRequest:async r=>{captured=copy(r);await fs.writeFile(path.join(out,'request.json'),JSON.stringify(r,null,2)+'\n');},
    onReply:async()=>{stop=true;},deliberation:{deliberate:async r=>{
      report.injectedReplies++;assert.equal(report.injectedReplies,1);assert.equal(r.roundKind,'roster_workflow_experiment_planner');
      return {output:copy(reply.output),receipt:{fixture:true,contextHash:r.contextHash,roundKind:r.roundKind,
        sessionId:r.sessionId,roundIndex:r.roundIndex,outputHash:hash(reply.output)}};
    }}});
  let run=await make();await run.advance({concurrency:1});assert(captured);
  assert.equal(captured.promptNodes.find(n=>n.kind==='work_order_edit_command').positionContractVersion,3);
  const work=state.work.find(w=>w.id===id),result=await store.get(work.resultRef);
  await fs.writeFile(path.join(out,'step-result.json'),JSON.stringify({work:copy(work),result},null,2)+'\n');
  await fs.writeFile(path.join(out,'checkpoint.json'),JSON.stringify({state,artifacts:[...memory]},null,2)+'\n');
  assert(!work.failure,JSON.stringify(work.failure));assert(!work.operationState.correction,JSON.stringify(work.operationState.correction));
  assert.equal(work.status,'evidence_ready');assert.deepEqual(result.value.failedWorkOrders,[]);
  assert.deepEqual(result.value.workOrders[0].steps,order.steps);
  assert.deepEqual(result.value.workOrders[0].experimentScope,order.experimentScope);
  assert.equal(result.value.experimentConclusion,null);
  const child=state.work.find(w=>w.id===id+':order0:inspect-successor-0100d6e0');
  assert(child);assert.equal(child.status,'ready');assert.equal(child.resultRef,null);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  assert.deepEqual(work.operationState.calls.slice(0,saved.operationState.calls.length),saved.operationState.calls);
  report.checks.push('同Product角色/编译接受方法并入队inspect，原问题/稿/旧调用保留，无Native或新费用；不是事实问题完成');
  const checkpoint=copy(work.operationState);run=await make();const cold=await run.inspect();
  assert.deepEqual(cold.work.find(w=>w.id===id).operationState,checkpoint);assert.equal(report.injectedReplies,1);
  assert.equal(cold.work.find(w=>w.id===child.id).resultRef,null);
  report.checks.push('冷构造保持未执行子步骤且不重发/执行，不将inspect当部署后问题完成');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
