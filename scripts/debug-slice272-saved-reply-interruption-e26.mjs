import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectRosterUnissuedReadRoleRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-saved-reply-interruption-e26-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes);
const id='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation:strategy-frontier:investigation:order-repair0:strategy-frontier:investigation:source-revision';
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const saved=original.work.find(w=>w.id===id),last=saved.operationState.calls.at(-1);
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  assert.equal(original.events.at(-1).sequence,5231);
  assert.equal(saved.failure.code,'DISPATCH_OUTCOME_UNKNOWN');
  assert.equal(last.replyRef,'dd8a07e2052cee92457b36fc50340c8503a60feea01325701bbd2deafb36cc76');
  if(!process.argv.includes('--product-only')){
  const project=(work=saved,readArtifact=get)=>projectRosterUnissuedReadRoleRecoveryV1({state:original,work,readArtifact});
  const proof=await project();
  assert.equal(proof?.kind,'read_role_saved_reply','A complete saved reply must resume local consumption, not be treated as an unknown external request');
  assert.equal(proof.replyRef,last.replyRef);assert.equal(proof.providerReplayed,false);
  const running=copy(saved);running.status='running';running.failure=null;
  assert.equal((await project(running))?.kind,'read_role_saved_reply');
  const pending=copy(saved);pending.operationState.pending={requestRef:last.requestRef};assert.equal(await project(pending),null);
  const wrong=copy(saved);wrong.dispatchKey+='-wrong';assert.equal(await project(wrong),null);
  const counted=copy(saved);counted.operationState.turn++;assert.equal(await project(counted),null);
  const replayed=copy(saved);replayed.interruptionRecoveries=[{kind:'read_role_saved_reply',replyRef:last.replyRef}];assert.equal(await project(replayed),null);
  assert.equal(await project(saved,async ref=>{if(ref===last.replyRef)throw Error('missing');return get(ref);}),null);
  assert.equal(await project(saved,async ref=>{const value=await get(ref);if(ref===last.requestRef)value.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId='other-work';return value;}),null);
  report.checks.push('原e5231中断复现修复；在途/错派发/错轮次/错角色/缺原件/重复恢复均拒绝');
  }
  let state=copy(original);const memory=new Map();
  // Isolate this saved role-consumption bug from unrelated historical Native
  // scene rehydration. Keep this role's actual dispatch/result/read events.
  // The real Product Module cold-open is a separate execution, not mocked here.
  const nativeIds=new Set(state.work.filter(w=>w.role==='roster_workflow_tool').map(w=>w.id));
  state.events=state.events.filter(e=>e.type!=='result_saved'||!nativeIds.has(e.workId));
  const store={load:async()=>copy(state),save:async s=>{state=copy(s);},get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),put:async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;}};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e26-saved-reply',
    laboratory:{labDescriptor:()=>copy(saved.inputs.tools.value.laboratory)},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Native');}},
    createDraftContext(){assert.fail('No draft mutation');},
    onRequest(){report.providerCalls++;assert.fail('No Provider request');},
    onTool(){report.nativeCalls++;assert.fail('No Native');},
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}}});
  const run=await make();let w=state.work.find(w=>w.id===id);
  assert.equal(w.status,'ready');assert.equal(w.operationState.revalidateReplyRef,last.replyRef);
  assert.deepEqual(w.operationState.calls,saved.operationState.calls);
  await run.advance({concurrency:1});w=state.work.find(w=>w.id===id);
  assert(['evidence_ready','needs_model_choice','needs_repair'].includes(w.status));
  assert.notEqual(w.failure?.code,'DISPATCH_OUTCOME_UNKNOWN');
  assert.equal(w.operationState.pending,null);assert.deepEqual(w.operationState.calls,saved.operationState.calls);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  assert(state.events.some(e=>e.type==='saved_read_role_reply_resumed'&&e.workId===id&&e.replyRef===last.replyRef));
  report.localResult={status:w.status,resultRef:w.resultRef,failure:w.failure??null};
  const beforeCold=copy(w.operationState);await make();assert.deepEqual(state.work.find(w=>w.id===id).operationState,beforeCold);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.checks.push('同Product冷打开只收尾已保存原回复；调用/费用/稿保留，正常局部校验和再冷构造，无Provider/Native');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
