import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {rosterInvestigationCapabilityContractV1,rosterToolCapabilityCatalogueV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';

const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-selection-scope-e15-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes),copy=structuredClone;
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const descriptor=original.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
const id='product:after-teach:r23:subject-v1';
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const inquiry=rosterInvestigationCapabilityContractV1(descriptor),design=rosterToolCapabilityCatalogueV1(descriptor);
  for(const name of ['bounded_arrival_control','bounded_unit_temporal']){
    const row=descriptor.operations.find(o=>o.operation===name);
    const a=inquiry.offers.find(o=>o.operation===name).proofScope.inputScope;
    const b=design.capabilities.find(o=>o.operation===name).proofScope.inputScope;
    assert(a,`${name} drops unit/marker/time selectors from its proof offer`);
    assert.deepEqual(a,b);
    for(const key of ['unitId','markerId','throughRound'])assert.equal(a.arguments[key],row.argumentsShape[key]);
  }
  report.checks.push('调查和设计摘要同源保留实际单值选择器/时间边界');
  // Explicit isolated restoration of the saved E13 failure, never production.
  const sourceWork=copy(original.work.find(w=>w.id===id));
  const old=sourceWork.failureHistory.findLast(h=>h.operationState?.correction?.originalReplyRef==='d2813e08d21fa374c1057d6936059c5814fa59b425bfae8e36a4a0804db5d50d');
  assert(old,'saved exact failure required');
  sourceWork.status='needs_repair';sourceWork.failure=copy(old.failure);sourceWork.operationState=copy(old.operationState);
  let state={...copy(original),work:[sourceWork],events:[]};const artifacts=new Map();
  const store={load:async()=>copy(state),save:async next=>{state=copy(next);},
    get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
  let stop=false,captured;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e15-input-scope-only',
    shouldStopReadQuery:()=>stop,onRequest:request=>{captured=copy(request);stop=true;},
    laboratory:{labDescriptor:()=>copy(descriptor.laboratory),
      queryBoundedArrivalControl(){report.nativeCalls++;assert.fail('No Native query');},
      querySingleUnitTemporal(){report.nativeCalls++;assert.fail('No Native query');}},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Builder');}},
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}},
    createDraftContext(){assert.fail('No mutation');}});
  let run=await make();await run.resumeRoleCorrection({workId:id,reason:'E15 isolated input selector delivery proof'});
  await run.advance({concurrency:1});assert(captured);
  const delivered=captured.promptNodes.find(n=>n.kind==='investigation_capability_contract');
  const value=delivered.offers.find(o=>o.operation==='bounded_arrival_control').proofScope.inputScope;
  assert.equal(value.arguments.unitId,descriptor.operations.find(o=>o.operation==='bounded_arrival_control').argumentsShape.unitId);
  assert.equal(value.futureRoundsSupported,false);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  run=await make();assert.equal((await run.inspect()).draftRef,original.draftRef);
  report.checks.push('产品请求保留选择器和false边界，Provider前停，冷打开/原稿保持');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
