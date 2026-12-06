import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';

const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-read-window-e16-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes),copy=structuredClone;
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const id='product:after-teach:r23:subject-v1:investigation:method:fc7ca14315b2288f';
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const source=copy(original.work.find(w=>w.id===id));
  assert.equal(source.status,'needs_model_choice');
  assert.equal(source.operationState.calls.length,3);
  for(const call of source.operationState.calls){
    const reply=await get(call.replyRef);
    assert.equal(reply.output.command.kind,'read');
    assert.equal(reply.output.action,undefined);
  }
  const descriptor=original.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  let state={...copy(original),work:[source],events:[]};
  const artifacts=new Map(),store={load:async()=>copy(state),save:async next=>{state=copy(next);},
    get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
  let stop=false,captured;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e16-original-read-window',
    shouldStopReadQuery:()=>stop,onRequest:request=>{captured=copy(request);stop=true;},
    laboratory:{labDescriptor:()=>copy(descriptor.laboratory)},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Builder');}},
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}},
    createDraftContext(){assert.fail('No draft mutation');}});
  let run=await make();await run.advance({concurrency:1});assert(captured,'Same product request must be captured');
  const window=captured.promptNodes.find(n=>n.kind==='experiment_evidence_window');
  report.observedWindow=window;
  assert.equal(window.usedReadBatches,3,'Three saved compact read commands must count');
  assert.equal(window.phase,'synthesize');
  const command=captured.promptNodes.find(n=>n.kind==='experiment_operation_command');
  assert(command.allowedCommands.includes('submit_work_orders'));
  assert(command.allowedCommands.includes('conclude'));
  assert(!command.allowedCommands.includes('read'));
  assert(!command.allowedCommands.includes('catalogue'));
  assert.equal(state.draftRef,original.draftRef);
  assert.equal(state.acceptanceGranted,false);
  assert.deepEqual(state.work.find(w=>w.id===id).operationState.calls,source.operationState.calls);
  assert.deepEqual(state.work.find(w=>w.id===id).operationState.reads,source.operationState.reads);
  report.checks.push('原三次紧凑读取经产品请求计为3，既有决策合同不再继续资料窗口，旧调用/原稿保留');
  // A new runtime over the same isolated checkpoint must not reset the window.
  stop=false;captured=null;run=await make();await run.advance({concurrency:1});assert(captured);
  assert.equal(captured.promptNodes.find(n=>n.kind==='experiment_evidence_window').usedReadBatches,3);
  assert.equal(captured.promptNodes.find(n=>n.kind==='experiment_evidence_window').phase,'synthesize');
  assert.equal(state.draftRef,original.draftRef);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.checks.push('同一保存状态冷打开仍3/synthesize，0 Provider/Native/生产写');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
