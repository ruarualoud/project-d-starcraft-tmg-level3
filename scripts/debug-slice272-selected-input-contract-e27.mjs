import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {compileRosterWorkflowExperimentV1,resolveRosterWorkflowNativeSelectionV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import * as arrival from '../packages/roster-strategist/pregame-bounded-arrival-control-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-selected-input-contract-e27-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes);
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const owner='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation:strategy-frontier:investigation:order-repair0:strategy-frontier:investigation:source-revision';
const id=owner+':order0:deploy-marine-1',saved=original.work.find(w=>w.id===id);
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const productOnly=process.argv.includes('--product-only');
try{
  assert.equal(original.events.at(-1).sequence,5240);
  if(!productOnly){
  const order=(await get('c9cbe285bb9f9a4512d2fd343d573760084ed31642eb7791fa902987eeb35317')).value.workOrders[0];
  assert.throws(()=>compileRosterWorkflowExperimentV1({order,scope:original.scope,namespace:'e27-new',evidenceDirectory:original.evidence}),
    e=>e.code==='PREGAME_BOUNDED_ARRIVAL_INPUT_INVALID','The incomplete later query must reject the whole new order before deployment');
  const native=await get('3c1fe6233c22bee76b1446c396b8163df5d4d446e966cca1114742459a83e38b');
  const source={workId:'real-inspect',value:native};
  const input=JSON.parse(order.steps[0].argumentsJson);
  assert.throws(()=>resolveRosterWorkflowNativeSelectionV1(input,source,{requireParameters:true}),
    e=>e.code==='ROSTER_WORKFLOW_NATIVE_DOMAIN_PARAMETERS_INVALID'&&e.detail.missingFields.includes('path'));
  assert.equal(resolveRosterWorkflowNativeSelectionV1(input,source).item.domainId,input.selection.match.domainId,
    'Read-only domain selection must not require action execution parameters');
  const valid={seatKey:'player1',unitId:'player1-marine-1',domainId:input.selection.match.domainId,markerId:'mission-marker-1',throughRound:1,formationIntent:{}};
  arrival.assertPregameBoundedArrivalInputV1(valid,{allowWorkflowReferences:true});
  arrival.assertPregameBoundedArrivalInputV1({unitId:valid.unitId,markerId:valid.markerId,throughRound:1,formationIntent:{}},
    {allowWorkflowReferences:true,boundArguments:['seatKey','domainId']});
  assert.throws(()=>arrival.assertPregameBoundedArrivalInputV1({...valid,targetMarkerIds:['mission-marker-1']},{allowWorkflowReferences:true}),/PREGAME_BOUNDED_ARRIVAL_INPUT_INVALID/);
  assert.throws(()=>arrival.assertPregameBoundedArrivalInputV1({...valid,formationIntent:{invented:true}},{allowWorkflowReferences:true}),/PREGAME_BOUNDED_ARRIVAL_INPUT_INVALID/);
  assert.throws(()=>arrival.assertPregameBoundedArrivalInputV1({...valid,queryId:'model-owned'},{allowWorkflowReferences:true}),/PREGAME_BOUNDED_ARRIVAL_INPUT_INVALID/);
  arrival.assertPregameBoundedArrivalInputV1({...valid,queryId:'native-owned'});
  await assert.rejects(()=>arrival.evaluatePregameBoundedArrivalControlV1({query:{unitId:valid.unitId,targetMarkerIds:['mission-marker-1']},context:{},querySpatial(){report.nativeCalls++;assert.fail('No Native');}}),/PREGAME_BOUNDED_ARRIVAL_INPUT_INVALID/);
  report.checks.push('同一源合同：原工作单提前拒绝；原部署缺参拒绝；只读选域不受影响；合法形状/显式绑定保留，未知字段/坏意图/模型queryId拒绝');
  }else report.checks.push('源合同门已通过，本次仅补验未完成的Product交接');
  let state=copy(original),captured;const memory=new Map();
  const nativeIds=new Set(state.work.filter(w=>w.role==='roster_workflow_tool').map(w=>w.id));
  state.events=state.events.filter(e=>e.type!=='result_saved'||!nativeIds.has(e.workId));
  const store={load:async()=>copy(state),save:async s=>{state=copy(s);},get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),put:async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;}};
  const descriptor=original.work.find(w=>w.id===owner).inputs.tools.value.laboratory;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e27-selected-input',
    laboratory:{labDescriptor:()=>copy(descriptor),runScenarioBranch(){report.nativeCalls++;assert.fail('No Native');}},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Native');}},
    createDraftContext(){assert.fail('No draft mutation');},
    onRequest(request){captured=copy(request);throw Object.assign(Error('E27_CAPTURE_ONLY'),{code:'E27_CAPTURE_ONLY'});},
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}}});
  const run=await make();await run.advance({concurrency:1});
  const work=state.work.find(w=>w.id===id);
  assert(work.resultRef,JSON.stringify({status:work.status,failure:work.failure??null}));
  const result=await store.get(work.resultRef);
  assert.equal(result.value.code,'ROSTER_WORKFLOW_NATIVE_DOMAIN_PARAMETERS_INVALID');assert.equal(result.value.executed,false);
  assert(result.value.queryRepair.inputContract.required.includes('placements'));
  assert.equal(work.operationState?.pending??null,null);
  await run.advance({concurrency:1}).catch(e=>{if(e.code!=='E27_CAPTURE_ONLY')throw e;});assert(captured);
  assert(JSON.stringify(captured).includes('ROSTER_WORKFLOW_NATIVE_DOMAIN_PARAMETERS_INVALID'));
  assert(JSON.stringify(captured).includes('entryAlongEdgeMilliInches'));
  await fs.writeFile(path.join(out,'request.json'),JSON.stringify(captured,null,2)+'\n');
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  assert.deepEqual(state.work.find(w=>w.id===owner).operationState.calls,original.work.find(w=>w.id===owner).operationState.calls);
  const before=copy(state.work.find(w=>w.id===id));await make();assert.deepEqual(state.work.find(w=>w.id===id),before);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.checks.push('同Product原保留队列→无Native失败→原参数/方法修复请求→冷构造；源/账/稿不改，未注入成功游戏结果');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message,stack:error.stack?.split('\n').slice(0,9)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
