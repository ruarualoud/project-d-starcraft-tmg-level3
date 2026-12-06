// B event1073: a repeated immutable inspect is a prerequisite of an UNISSUED
// action choice, not a completed attempt at that choice. No Native/Provider.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as progress from '../packages/roster-strategist/roster-experiment-progress-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const bytes=await fs.readFile(path.join(base,'workflow.json'),'utf8'),state=JSON.parse(bytes);
const read=ref=>fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const stopped=state.work.find(w=>w.failure?.detail?.repeatedResultRef==='1d4a9c33a2172c24e5bfb5d940d329ab1cc34691270c3acf2bb588ed69a8f91d');
const choice=state.work.find(w=>w.inputs?.newFacts?.id===stopped.id);
const out=await fs.mkdtemp(path.join(root,'build/slice272-pending-inspection-choice-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const args={state,workId:stopped.id,store:{get:read}};
  assert.equal(await progress.projectRepeatedInspectionOnlyBatchV1(args),null,
    'Saved B has an unissued same-parent action choice; prior menu was not delivered to its repair owner');
  const proof=await progress.projectResolvedBatchProgressRecoveryV1(args);
  assert.equal(proof.reason,'unconsumed_native_menu_prerequisite');
  assert.equal(proof.choiceWorkId,choice.id);assert.equal(proof.historyReset,false);
  report.checks.push('actual saved repeated inspect advances only the existing unissued action choice, not a new experiment');
  for(const mode of ['no-choice','already-called','wrong-parent','stale','already-read']){
    const altered=structuredClone(state),c=altered.work.find(w=>w.id===choice.id);
    if(mode==='no-choice')altered.work=altered.work.filter(w=>w.id!==c.id);
    if(mode==='already-called')c.operationState={turn:1,calls:[{requestRef:'already-issued'}]};
    if(mode==='wrong-parent')altered.work.find(w=>w.id===c.repairOf).inputs.request.value.args.base.branchStateHash='different-parent';
    if(mode==='stale')c.bindings.rules='old-rules';
    if(mode==='already-read')altered.reads.push({consumer:stopped.experimentOwnerId,
      evidenceId:`tool:${proof.originalWorkId}`,pointer:'/receipt/actionSpace'});
    assert.equal((await progress.projectRepeatedInspectionOnlyBatchV1({...args,state:altered}))?.reason,'repeated_inspection_only_batch',mode);
    assert.equal(await progress.projectResolvedBatchProgressRecoveryV1({...args,state:altered}),null,mode);
  }
  report.checks.push('real repeats, consumed menus, missing/issued/stale choices and wrong-state menus still stop');
  let memory=structuredClone(state),executions=0;const artifacts=new Map();
  const store={load:async()=>structuredClone(memory),save:async v=>{memory=structuredClone(v);},
    get:async ref=>artifacts.has(ref)?structuredClone(artifacts.get(ref)):read(ref),
    put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');artifacts.set(ref,structuredClone(v));return ref;}};
  const make=()=>createRosterDecisionWorkflowV1({store,execute:async()=>{executions++;throw Error('No dispatch in recovery proof');}});
  const workflow=await make(),restored=(await workflow.inspect()).work.find(w=>w.id===stopped.id);
  assert.equal(restored.status,'ready');assert.equal(restored.failure,null);
  assert.deepEqual(restored.operationState.calls,stopped.operationState.calls);
  assert.deepEqual(restored.failureHistory.at(-1).failure,stopped.failure);
  assert.equal(restored.operationState.noProgressRecoveryHistory.at(-1).proof.choiceWorkId,choice.id);
  const events=memory.events.length;await make();assert.equal(memory.events.length,events);
  assert.equal(executions,0);assert.equal(memory.draftRef,state.draftRef);assert.equal(memory.acceptanceGranted,false);
  assert.equal(await fs.readFile(path.join(base,'workflow.json'),'utf8'),bytes);
  report.checks.push('product cold recovery preserves failure, paid history and counters; idempotent, zero action/model replay');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
