// The runtime reconciler had a valid saved-reply proof, but core duplicated an
// error-string allowlist and never called it for the actual A/B receiver stop.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectRosterUnissuedReadRoleRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dirs=[['A',root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0'],
  ['B',root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7']];
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[],failures:[]};
for(const [arm,dir]of dirs)try{
  const original=JSON.parse(await fs.readFile(dir+'/workflow.json','utf8')),originalHash=hash(original);
  let state=structuredClone(original);const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
  const work=state.work.find(w=>w.failure?.code==='Assignment to constant variable.'&&w.role==='roster_workflow_strategy_decision');assert(work);
  const originalWork=structuredClone(work),calls=structuredClone(work.operationState.calls),call=calls.at(-1),memory=new Map();
  const store={load:async()=>structuredClone(state),save:async v=>{state=structuredClone(v);},get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):get(ref),
    put:async v=>{const ref=hash(v);memory.set(ref,structuredClone(v));return ref;}};
  const options={store,execute:async()=>assert.fail('Cold recovery must not dispatch'),reconcileReadOnlyInterruption:projectRosterUnissuedReadRoleRecoveryV1};
  await createRosterDecisionWorkflowV1(options);
  const after=state.work.find(w=>w.id===work.id);assert.equal(after.status,'ready');
  assert.equal(after.operationState.revalidateReplyRef,call.replyRef);assert.deepEqual(after.operationState.calls,calls);
  assert.equal(after.failureHistory.at(-1).failure.code,'Assignment to constant variable.');
  assert(state.events.some(e=>e.type==='saved_read_role_reply_resumed'&&e.workId===work.id));
  const count=after.interruptionRecoveries.length;await createRosterDecisionWorkflowV1(options);
  assert.equal(state.work.find(w=>w.id===work.id).interruptionRecoveries.length,count,'second cold open does not renew recovery');
  state=structuredClone(original);state.work.find(w=>w.id===work.id).failure.code='Unproved external failure';
  await createRosterDecisionWorkflowV1(options);assert.equal(state.work.find(w=>w.id===work.id).status,'needs_repair');
  state=structuredClone(original);await createRosterDecisionWorkflowV1({...options,reconcileReadOnlyInterruption:async()=>null});
  assert.deepEqual(state.work.find(w=>w.id===work.id),originalWork,'no proof preserves the exact stop');
  assert.equal(hash(JSON.parse(await fs.readFile(dir+'/workflow.json','utf8'))),originalHash);
  report.checks.push(arm+' real cold open queues only the paid reply; idempotent reopen and unproved stop preserved');
}catch(e){report.failures.push({arm,error:e.stack});}
report.status=report.failures.length?'failed':'passed';process.exitCode=report.failures.length?1:0;
const out=await fs.mkdtemp(root+'build/slice272-author-cold-recovery-c12-');await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
