import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-saved-edit-revalidation-e23-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes);
const id='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation:strategy-frontier:investigation:order-repair0';
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  let state=copy(original);state.events=[];const before=copy(state.work.find(w=>w.id===id)),memory=new Map();
  const store={load:async()=>copy(state),save:async s=>{state=copy(s);},get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;}};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e23-saved-edit-revalidation',
    laboratory:{labDescriptor:()=>copy(before.inputs.tools.value.laboratory)},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Native');}},
    createDraftContext(){assert.fail('No draft mutation');},onRequest(){assert.fail('No new request');},
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}}});
  let run=await make();
  await run.revalidateRoleReply({workId:id,reason:'E23 original-position atomic edit fixed; revalidate this saved reply only, no counter/budget reset or Provider request.'});
  let work=state.work.find(w=>w.id===id);
  assert.equal(work.operationState.revalidateReplyRef,before.operationState.correction.originalReplyRef);
  assert.equal(work.operationState.consecutiveCorrections,before.operationState.consecutiveCorrections);
  assert.equal(work.operationState.correctionLimit,before.operationState.correctionLimit);
  assert.deepEqual(work.operationState.calls,before.operationState.calls);
  report.checks.push('当前已付费局部纠错可显式重验；旧计数/预算/调用不重置');
  await run.advance({concurrency:1});work=state.work.find(w=>w.id===id);
  const result=await store.get(work.resultRef);
  await fs.writeFile(path.join(out,'step-result.json'),JSON.stringify({work,result},null,2)+'\n');
  await fs.writeFile(path.join(out,'checkpoint.json'),JSON.stringify({state,artifacts:[...memory]},null,2)+'\n');
  assert.equal(work.status,'evidence_ready');assert.deepEqual(result.value.failedWorkOrders,[]);
  assert.equal(result.value.originalReplyRef,before.operationState.correction.originalReplyRef);
  assert.deepEqual(work.operationState.calls,before.operationState.calls);
  assert.equal(result.value.experimentConclusion,null);assert.equal(state.acceptanceGranted,false);
  assert.equal(state.draftRef,original.draftRef);
  const child=state.work.find(w=>w.id===id+':order0:inspect-successor-0100d6e0');
  assert(child);assert.equal(child.status,'ready');assert.equal(child.resultRef,null);
  report.checks.push('原付费回复经过同角色/原schema/新mapper/编译成功；只入队明确inspect，不视作部署或最终结论');
  const checkpoint=copy(work.operationState);run=await make();const cold=await run.inspect();
  assert.deepEqual(cold.work.find(w=>w.id===id).operationState,checkpoint);
  await assert.rejects(()=>run.revalidateRoleReply({workId:id,reason:'Do not replay completed method'}),{code:'ROSTER_WORKFLOW_CORRECTION_RESUME_INVALID'});
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.checks.push('冷构造无重发，已完成方法拒绝重复重验，原生产不变');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
