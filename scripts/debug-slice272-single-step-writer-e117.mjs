import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),source=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'/build/slice272-single-step-writer-e117-');
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const hash=b=>createHash('sha256').update(b).digest('hex');
const originalBytes=await fs.readFile(source+'/workflow.json'),before=hash(originalBytes),original=JSON.parse(originalBytes);
const target=original.work.find(w=>w.status==='running'&&w.role==='roster_workflow_tool'&&w.operationState?.pending);
const id='e117-isolated',directory=out+'/journeys';
const folder=path.join(directory,id);await fs.mkdir(folder,{recursive:true});
await fs.writeFile(folder+'/journey.json',JSON.stringify({workflowId:id,status:'paused',seed:{}}));
const forbidden=()=>assert.fail('This lease/recovery gate must not dispatch Provider/Native');
const make=()=>createRosterDecisionProductJourneyV1({directory,openWorkflow:forbidden,prepareSeed:forbidden,liveAvailable:()=>false});
let state=structuredClone(original);state.events=state.events.filter(e=>e.type==='dispatch');
// Keep real work graph, identities and requests; omit historical Native restore
// events solely to isolate the interrupted-dispatch boundary. No receipt invented.
const memory=new Map(),store={load:async()=>structuredClone(state),save:async v=>{state=structuredClone(v);},
 get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8')),
 put:async value=>{const ref=hash(JSON.stringify(value));memory.set(ref,structuredClone(value));return ref;}};
const openRun=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:original.scope,
 laboratory:{labDescriptor:()=>({sourceStateHash:original.scope.source,rulesRuntimeHash:original.scope.rules})},
 deliberation:{deliberate:forbidden},sessionId:id});
try{
 const journey=await make();
 assert.equal(typeof journey.withWorkflowWriter,'function','Single-step controller has no actual product writer lease boundary');
 let escaped;await journey.withWorkflowWriter(id,async({ownership})=>{
   escaped=ownership;assert.equal(ownership.held,true);
   const lock=JSON.parse(await fs.readFile(folder+'/writer.lock','utf8'));assert.equal(lock.pid,process.pid);
   await assert.rejects(()=>journey.withWorkflowWriter(id,forbidden),{code:'ROSTER_DECISION_JOURNEY_WRITER_BUSY'});
   const peer=await make();await assert.rejects(()=>peer.withWorkflowWriter(id,forbidden),{code:'ROSTER_DECISION_JOURNEY_WRITER_BUSY'});
   report.checks.push('Real product filesystem lease blocks same-instance and second-instance writers');
   const run=await openRun();let w=(await run.inspect()).work.find(w=>w.id===target.id);
   assert.equal(w.status,'needs_repair');assert.equal(w.failure.code,'DISPATCH_OUTCOME_UNKNOWN');
   assert.deepEqual(w.operationState.pending,target.operationState.pending);
   const recovered=await run.recoverInterruptedQueries({ownership});assert.deepEqual(recovered.queued,[target.id]);
   w=(await run.inspect()).work.find(w=>w.id===target.id);
   assert.equal(w.status,'ready');assert.deepEqual(w.operationState.pending,target.operationState.pending);
   assert.equal(w.operationState.retryInterruptedQuery.requestRef,target.operationState.pending.requestRef);
   assert.equal(w.attempt,target.attempt);assert.equal(state.draftRef,original.draftRef);assert.equal(state.draftRevision,original.draftRevision);
   report.checks.push('Actual WorkspaceRun queues exact joint query once, retains pending/attempt/draft and original unknown failure');
 });
 assert.equal(escaped.held,false);await assert.rejects(()=>fs.access(folder+'/writer.lock'),{code:'ENOENT'});
 state=JSON.parse(JSON.stringify(state));
 const cold=await make();await cold.withWorkflowWriter(id,async({ownership})=>{
   const run=await openRun();assert.deepEqual((await run.recoverInterruptedQueries({ownership})).queued,[]);
   await assert.rejects(()=>run.recoverInterruptedQueries({ownership:escaped}),/OWNERSHIP_REQUIRED/);
   assert.equal(state.events.filter(e=>e.type==='interrupted_read_only_query_queued').length,1);
 });
 report.checks.push('Cold product/Run reuse the queued pending; expired ownership and duplicate grant cannot recover');
 await assert.rejects(()=>cold.withWorkflowWriter(id,async()=>{throw Error('E117_INJECTED_CLIENT_FAILURE');}),/E117_INJECTED_CLIENT_FAILURE/);
 await assert.rejects(()=>fs.access(folder+'/writer.lock'),{code:'ENOENT'});
 await cold.withWorkflowWriter(id,async({ownership})=>assert.equal(ownership.held,true));
 report.checks.push('Client exception releases the original lease and permits the next single-step owner');
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),before);report.pass=true;
}catch(e){report.pass=false;report.error=e.message;report.stack=e.stack?.split('\n').slice(0,5);process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
