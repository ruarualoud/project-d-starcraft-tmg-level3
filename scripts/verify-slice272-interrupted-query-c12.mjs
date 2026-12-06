// Reproduce E7Jbhw event1867 at the real workflow checkpoint boundary.
// Native/Provider executors are forbidden; all writes remain in memory/new out.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {assertRosterInterruptedQueryReplayV1,isRosterReadOnlyObservationV1} from '../packages/roster-strategist/roster-read-only-query-recovery-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const bytes=await fs.readFile(path.join(source,'workflow.json'),'utf8'),original=JSON.parse(bytes);
const target=original.work.find(w=>w.status==='running'&&w.role==='roster_workflow_tool'&&w.operationState?.pending);
assert.equal(target?.inputs.request.value.operation,'bounded_unit_temporal');
const out=await fs.mkdtemp(path.join(root,'build/slice272-interrupted-query-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const fixture=(mutate=()=>{})=>{
  let state=structuredClone(original);mutate(state.work.find(w=>w.id===target.id));const artifacts=new Map();
  return {load:async()=>structuredClone(state),save:async value=>{state=structuredClone(value);},
    put:async value=>{const ref=hash(value);artifacts.set(ref,structuredClone(value));return ref;},
    get:async ref=>artifacts.has(ref)?structuredClone(artifacts.get(ref)):
      JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'))};
};
try{
  if(process.argv.includes('--remaining-guards-only')){
    for(const [name,mutate] of [
      ['already saved result',w=>{w.operationState.completedRef='retained-result-not-for-replay';}],
      ['Native action',w=>{w.inputs.request.value.operation='native_action';}],
      ['Provider role',w=>{w.role='roster_workflow_local_teach';}],
      ['stale source',w=>{w.bindings.source='different-source';}],
      ['already retried',w=>{w.operationState.interruptedQueryAttempts=[{originalPending:structuredClone(w.operationState.pending)}];}],
    ]){
      const store=fixture(mutate),core=await createRosterDecisionWorkflowV1({store,execute:()=>{throw Error('UNEXPECTED_EXECUTION');}});
      await assert.rejects(core.dispatch({type:'recover_read_only_query',workId:target.id,
        requestRef:target.operationState.pending.requestRef,reason:'Injected refusal boundary',
        ownership:{kind:'product_single_writer_lease',held:true}}),{code:'ROSTER_WORKFLOW_READ_ONLY_QUERY_RECOVERY_INVALID'});
      report.checks.push(name+' remains stopped; no execution');
    }
  }else{
  const store=fixture(),core=await createRosterDecisionWorkflowV1({store,
    execute:()=>{throw Error('UNEXPECTED_EXECUTION');}});
  const interrupted=(await store.load()).work.find(w=>w.id===target.id);
  assert.equal(interrupted.status,'needs_repair');
  assert.equal(interrupted.failure.code,'DISPATCH_OUTCOME_UNKNOWN');
  assert.deepEqual(interrupted.operationState.pending,target.operationState.pending);
  report.checks.push('Actual stopped query is cold-reconciled as unknown, never silently declared successful');
  const command={type:'recover_read_only_query',workId:target.id,
    requestRef:target.operationState.pending.requestRef,reason:'Recorded terminal process; isolated concrete retention fix',
    ownership:{kind:'product_single_writer_lease',held:true}};
  await assert.rejects(core.dispatch({...command,ownership:null}));
  await core.dispatch(command);
  const recovered=(await store.load()).work.find(w=>w.id===target.id);
  assert.equal(recovered.status,'ready');
  assert.deepEqual(recovered.operationState.pending,target.operationState.pending,'Keep pending until executor compares bound input');
  assert.equal(recovered.operationState.retryInterruptedQuery.requestRef,command.requestRef);
  assert.equal(recovered.attempt,target.attempt,'No counter reset or fabricated execution');
  await assert.rejects(core.dispatch(command),'No second grant');
  assert.equal((await store.load()).draftRef,original.draftRef);
  report.checks.push('One source-bound read query can be queued without replay, edits or counter reset; repeat/no-lease rejected');
  const request=await store.get(command.requestRef),boundary={pending:recovered.operationState.pending,
    recovery:recovered.operationState.retryInterruptedQuery,savedRequest:request,
    actualRequest:structuredClone(request),sourceStateHash:target.operationState.pending.sourceStateHash};
  const proof=assertRosterInterruptedQueryReplayV1(boundary);
  assert.equal(proof.sameFrozenRequest,true);
  for(const change of [b=>{b.actualRequest.args.maximumStates++;},b=>{b.actualRequest.args.base.branchStateHash='changed';},
    b=>{b.actualRequest.contextRef='changed';},b=>{b.sourceStateHash='changed';},
    b=>{b.recovery.requestRef='changed';},b=>{b.savedRequest.operation=b.actualRequest.operation='native_action';}]){
    const wrong=structuredClone(boundary);change(wrong);
    assert.throws(()=>assertRosterInterruptedQueryReplayV1(wrong),{code:'ROSTER_WORKFLOW_INTERRUPTED_QUERY_INPUT_CHANGED'});
  }
  for(const operation of ['native_action','scenario','formation_scene','candidate_context','project_scene','provider'])
    assert.equal(isRosterReadOnlyObservationV1(operation),false);
  report.checks.push('Actual saved arguments match; altered bound/search/source/context/request and mutations are refused by the executor guard');
  }
  assert.equal(await fs.readFile(path.join(source,'workflow.json'),'utf8'),bytes);
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code??error.message,message:error.message,detail:error.detail??null};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
