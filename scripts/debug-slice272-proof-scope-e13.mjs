// Exact D capability-delivery defect, same Product Run, no Provider/Native.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {rosterToolProofScopeV1,rosterInvestigationCapabilityContractV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';

const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-proof-scope-e13-'));
const get=ref=>fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const bytes=await fs.readFile(path.join(source,'workflow.json'));
const original=JSON.parse(bytes),copy=structuredClone;
const request=await get('091748fffd1515d05c887303bd2a0fb6d3f4bfab70fea5b637ad9b131b9441be');
const workId='product:after-teach:r23:subject-v1';
const descriptor=original.work.findLast(w=>w.inputs?.tools?.value?.laboratory)?.inputs.tools.value;
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const old=request.promptNodes.find(n=>n.kind==='investigation_capability_contract');
  assert.equal(old.offers.find(o=>o.operation==='bounded_unit_temporal').proofScope,undefined);
  const current=rosterInvestigationCapabilityContractV1(descriptor);
  for(const offer of current.offers){
    const expected=rosterToolProofScopeV1(offer.operation,{queryKind:offer.queryKind});
    if(expected)assert.deepEqual(offer.proofScope,expected,`${offer.operation}/${offer.queryKind??''} loses source scope`);
  }
  report.checks.push('原付费能力清单确实漏范围；所有有来源范围的offer逐值同源');
  let state={...copy(original),work:[copy(original.work.find(w=>w.id===workId))],events:[]};
  const artifacts=new Map();
  const store={load:async()=>copy(state),save:async next=>{state=copy(next);},
    get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
  let stop=false,captured;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
    sessionId:'e13-delivery-before-provider',shouldStopReadQuery:()=>stop,
    laboratory:{labDescriptor:()=>copy(descriptor.laboratory),
      querySingleUnitTemporal(){report.nativeCalls++;assert.fail('No temporal execution permitted');}},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Native audit');}},
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider permitted');}},
    onRequest:async value=>{captured=copy(value);stop=true;},
    createDraftContext(){assert.fail('No draft mutation');}});
  let run=await make();
  await run.resumeRoleCorrection({workId,reason:'E13 isolated capability scope delivery; original production untouched'});
  await run.advance({concurrency:1});
  assert(captured,'same product must assemble the recovered author request');
  const delivered=captured.promptNodes.find(n=>n.kind==='investigation_capability_contract');
  assert.deepEqual(delivered,rosterInvestigationCapabilityContractV1(run.tools()));
  assert.match(delivered.offers.find(o=>o.operation==='bounded_unit_temporal').proofScope.doesNotProve,/whole-army/);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.draftRevision,23);
  assert.equal(state.acceptanceGranted,false);
  assert.equal(state.work.find(w=>w.id===workId).operationState.calls.length,original.work.find(w=>w.id===workId).operationState.calls.length);
  report.checks.push('同产品恢复作者请求交付完整范围，Provider前暂停，无调查/原稿修改/批准');
  run=await make();const cold=await run.inspect();
  assert.equal(cold.draftRef,original.draftRef);
  assert.equal(cold.work.find(w=>w.id===workId).operationState.calls.length,original.work.find(w=>w.id===workId).operationState.calls.length);
  report.checks.push('冷打开保留原稿与原付费调用，无重放');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(source,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
