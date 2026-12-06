import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import * as Native from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-inspect-input-e20-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes),copy=structuredClone;
const id='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation:order0:deploy-marine-1:input-repair:order0:solve-deploy-formation:input-repair:order0:read-inspect-post-first-actor';
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const report={status:'running',checks:[],providerCalls:0,injectedProviderAttempts:0,nativeCalls:0,productionWrites:0,dispatchCaptures:0};
try{
  const tool=original.work.find(w=>w.id===id),owner=original.work.find(w=>w.id===tool.experimentOwnerId);
  const saved=await get(owner.resultRef),order=saved.value.workOrders[0];
  const compile=next=>compileRosterWorkflowExperimentV1({order:next,scope:original.scope,namespace:'e20-injected-order'});
  if(!process.argv.includes('--execution-only')){
  assert.throws(()=>compile(order),{code:'PREGAME_LAB_INSPECT_INPUT_INVALID'},
    'The actual evidenceNumber request is accepted and can silently inspect the initial scene');
  report.checks.push('真实错误请求在纯编译阶段拒绝；没有新查询或伪造结果');
  const base={kind:'branch',branchStateHash:'0100d6e0f18576cc61fbb9579721f38f8b698527ae42b84e19797a5f1a882657'};
  const valid=copy(order);valid.steps[0].argumentsJson=JSON.stringify({base,seatKey:'player1'});
  const compiled=compile(valid);assert.deepEqual(compiled[0].inputs.request.value.args,{base,seatKey:'player1'});
  assert.doesNotThrow(()=>Native.assertPregameInspectInputV1({base,seatKey:'player1'}));
  assert.doesNotThrow(()=>Native.assertPregameInspectInputV1({}));
  assert.throws(()=>Native.assertPregameInspectInputV1({evidenceNumber:1454}),error=>
    error.code==='PREGAME_LAB_INSPECT_INPUT_INVALID'&&error.queryRepair?.originalQueryNotAnswered===true);
  assert.throws(()=>Native.assertPregameInspectInputV1({base,seatKey:'player1',stateRef:{}}),
    {code:'PREGAME_LAB_INSPECT_INPUT_INVALID'});
  report.checks.push('源头合同拒绝未消费字段；合法原场景与指定父态输入不变');
  }
  // Retained execution fixture: scheduler-only, omit historical Native hydration
  // events. All source artifacts and the exact invalid request remain unchanged.
  let state=copy(original),stop=false;state.events=[];
  // Preserve every retained order step. Removing unrelated ready/held steps
  // breaks the product's atomic-order restoration, even though they cannot run.
  const target=state.work.find(w=>w.id===id);target.status='ready';
  delete target.operationState;delete target.inputRef;delete target.resultRef;
  const artifacts=new Map(),store={load:async()=>copy(state),save:async next=>{state=copy(next);},
    get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e20-inspect-boundary',
    shouldStopReadQuery:()=>stop,laboratory:{labDescriptor:()=>copy(owner.inputs.tools.value.laboratory),
      describeQueryContext:async args=>{report.dispatchCaptures++;stop=true;
        throw Object.assign(Error('E20_CAPTURE_ONLY'),{code:'E20_CAPTURE_ONLY'});}},
    builderPort:{evaluateRosterCandidate(){assert.fail('No Builder');}},
    createDraftContext(){assert.fail('No draft mutation');},
    deliberation:{deliberate(){report.injectedProviderAttempts++;stop=true;
      throw Object.assign(Error('E20_REPAIR_REQUEST_CAPTURE_ONLY'),{code:'E20_REPAIR_REQUEST_CAPTURE_ONLY'});}}});
  let run=await make();await run.advance({concurrency:1});stop=true;
  assert.equal(report.dispatchCaptures,0,'Retained work reached Native with unconsumed evidenceNumber');
  const done=state.work.find(w=>w.id===id),result=await store.get(done.resultRef);
  assert.equal(result.value.code,'PREGAME_LAB_INSPECT_INPUT_INVALID');
  assert.equal(result.value.status,'returned_to_model');assert.equal(result.value.executed,false);
  assert.equal(result.value.nativeSuccess,false);assert.equal(result.value.request.evidenceNumber,1454);
  assert(state.work.some(w=>w.repairOf===id),'Same query must retain its parameter-repair owner');
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  report.checks.push('同Product Run旧队列绑定后拒绝，保留原请求并交参数修复；不生成初始场景成功菜单');
  run=await make();const cold=await run.inspect();
  assert.equal(cold.work.find(w=>w.id===id).resultRef,done.resultRef);
  assert.equal(report.dispatchCaptures,0);assert.equal(report.providerCalls,0);
  assert(report.injectedProviderAttempts<=1);
  report.checks.push('拒绝与修复责任冷恢复保持，原稿不动，无重发');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,9)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
