// Concrete D failure: a singular diagnostic question was omitted from the
// product correction focus. Offline capture only; no Provider or Native calls.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-correction-addresses-e38-'));
const bytes=await fs.readFile(path.join(source,'workflow.json')),original=JSON.parse(bytes);
const get=ref=>fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const work=original.work.find(w=>w.operationState?.calls?.at(-1)?.replyRef==='f45bc23ea34f704e878d226b9e73e19da56ae8a0788c4e255772ff5755948256');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  assert(work,'Exact stopped D author must still exist');
  const old=await get(work.operationState.calls.at(-1).requestRef);
  const oldFocus=old.promptNodes.find(n=>n.kind==='local_correction_context');
  assert.deepEqual(oldFocus.questionNumbers,[1]);
  assert(old.promptNodes.find(n=>n.kind==='local_contract_feedback').errors.some(e=>e.question));
  let state={...copy(original),events:[]},captured,stop=false;
  const artifacts=new Map(),descriptor=original.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const store={load:async()=>copy(state),save:async next=>{state=copy(next);},
    get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
    sessionId:'e38-correction-addresses',shouldStopReadQuery:()=>stop,
    laboratory:{labDescriptor:()=>copy(descriptor.laboratory)},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Native');}},
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}},
    createDraftContext(){assert.fail('No draft mutation');},
    onRequest:async request=>{captured=copy(request);stop=true;}});
  let run=await make();
  await run.resumeRoleCorrection({workId:work.id,reason:'Offline E38 capture after concrete diagnostic-address loss; original production stays stopped.'});
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:work.id});
  assert(captured,'Same product must assemble the next author request');
  await fs.writeFile(path.join(out,'request.json'),JSON.stringify(captured,null,2)+'\n');
  const focus=captured.promptNodes.find(n=>n.kind==='local_correction_context');
  assert.deepEqual(focus.questionNumbers,[1,2],'Both plural/pending and singular diagnostic questions must remain in focus');
  const command=captured.promptNodes.find(n=>n.kind==='strategy_semantic_repair');
  const selected=command.questions.filter(q=>focus.questionNumbers.includes(q.questionNumber));
  for(const question of selected)for(const number of question.evidenceNumbers??[])
    assert(focus.focusEvidenceNumbers.includes(number),'All addressed-question sources must stay in focus');
  assert.equal(command.questions.length,5);
  assert.equal(command.questions[0].classification,'necessary_fact');
  assert.equal(command.questions[1].classification,'decided_here');
  assert.equal(command.priorOperation.disposition,'record_facts');
  assert(captured.promptNodes.find(n=>n.kind==='local_contract_feedback').errors.some(e=>e.code==='strategy_required_work_has_no_next_step'));
  assert.equal(state.draftRef,original.draftRef);
  assert.equal(state.acceptanceGranted,false);
  assert.deepEqual(state.work.find(w=>w.id===work.id).operationState.calls,work.operationState.calls);
  report.checks.push('同Product恢复请求同时聚焦两个真实诊断及其来源；五个问题/必要未解/原操作和原稿不改');
  run=await make();const cold=await run.inspect();
  assert.equal(cold.draftRef,original.draftRef);
  assert.deepEqual(cold.work.find(w=>w.id===work.id).operationState.calls,work.operationState.calls);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.checks.push('冷读取保留原付费调用和停止前事实；不代替作者选下一操作，不批准Plan');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(source,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
