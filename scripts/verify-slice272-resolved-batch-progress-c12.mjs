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
const work=state.work.find(w=>w.failure?.detail?.reason==='repeated_inspection_only_batch');
const out=await fs.mkdtemp(path.join(root,'build/slice272-resolved-batch-progress-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  assert.ok(work,'Saved B summary stop must exist');
  const args={state,workId:work.id,store:{get:read}};
  assert.equal(await progress.projectRepeatedInspectionOnlyBatchV1(args),null,
    'Actual B performed a new Native action through a repair; its logical batch is not inspection-only');
  const repair=await progress.projectResolvedBatchProgressRecoveryV1(args);
  assert.equal(repair?.workId,work.id);assert.equal(repair.providerReplayed,false);
  const leaf=state.work.find(w=>w.id===repair.actualWorkId),result=await read(leaf.resultRef);
  assert.equal(result.value.receipt.nativeEvents[0].type,'charge_declared_and_rolled');
  assert.equal(result.value.receipt.nativeEvents[0].chargeRoll,4);
  assert.equal(result.value.receipt.nativeTransitionsApplied,1);
  const onlyInspect=structuredClone(state);
  onlyInspect.work=onlyInspect.work.filter(w=>!(w.experimentOwnerId===work.experimentOwnerId
    &&w.role==='roster_workflow_tool'&&w.inputs?.request?.value?.operation!=='inspect'));
  assert.equal((await progress.projectRepeatedInspectionOnlyBatchV1({...args,state:onlyInspect})).reason,'repeated_inspection_only_batch');
  assert.equal(await progress.projectResolvedBatchProgressRecoveryV1({...args,state:onlyInspect}),null);
  for(const change of ['missing','pending','stale','cycle']){
    const altered=structuredClone(state),end=altered.work.find(w=>w.id===repair.actualWorkId);
    if(change==='missing')altered.work=altered.work.filter(w=>w.id!==end.id);
    if(change==='pending')end.operationState={pending:{requestRef:'in-flight'}};
    if(change==='stale')end.bindings.rules='different-rules';
    if(change==='cycle')end.resolvedByWorkId=repair.logicalWorkId;
    assert.equal(await progress.projectResolvedBatchProgressRecoveryV1({...args,state:altered}),null,change);
  }
  report.checks.push('actual mixed inspect/action batch is not a loop; true inspection-only batch still stops; absent/pending/stale/cyclic resolution cannot authorize recovery');
  let memory=structuredClone(state),executions=0;const artifacts=new Map();
  const store={load:async()=>structuredClone(memory),save:async value=>{memory=structuredClone(value);},
    get:async ref=>artifacts.has(ref)?structuredClone(artifacts.get(ref)):read(ref),
    put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');artifacts.set(ref,structuredClone(value));return ref;}};
  const workflow=await createRosterDecisionWorkflowV1({store,execute:async()=>{executions++;throw Error('No dispatch in recovery check');}});
  const recovered=(await workflow.inspect()).work.find(w=>w.id===work.id);
  assert.equal(recovered.status,'ready');assert.equal(recovered.failure,null);
  assert.equal(recovered.operationState.noProgressStop,undefined);
  assert.deepEqual(recovered.operationState.calls,work.operationState.calls);
  assert.deepEqual(recovered.operationState.reads,work.operationState.reads);
  assert.deepEqual(recovered.failureHistory.at(-1).failure,work.failure);
  assert.equal(recovered.failureHistory.at(-1).operationState.noProgressStop.reason,'repeated_inspection_only_batch');
  const count=memory.events.filter(e=>e.type==='resolved_batch_progress_reconciled').length;
  assert.equal(count,1);assert.equal(executions,0);
  await createRosterDecisionWorkflowV1({store,execute:async()=>{executions++;}});
  assert.equal(memory.events.filter(e=>e.type==='resolved_batch_progress_reconciled').length,count);
  assert.equal(memory.acceptanceGranted,false);assert.equal(memory.draftRef,state.draftRef);
  assert.equal(await fs.readFile(path.join(base,'workflow.json'),'utf8'),bytes);
  report.checks.push('same product scheduler cold recovery retains original stop/calls/reads/army/Plan, performs zero tool/model dispatches and is idempotent; source checkpoint unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
