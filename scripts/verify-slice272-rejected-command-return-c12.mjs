// Actual paid A reply decoded to a typed rejection, then the loop detector
// dereferenced its null execution output. Reuse the original, offline only.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1,projectRosterUnissuedReadRoleRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0');
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes),memory=new Map();
let state=copy(original),providerCalls=0,operation;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const put=async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;};
const store={get,put,load:async()=>copy(state),save:async value=>{state=copy(value);}};
const work=state.work.find(w=>w.inputRef==='eac9fa6716ea77c7b59786429426cf8a517e322457a78a4ae143bc0a98e6c27e');
const call=work.operationState.calls.at(-1),assignment=await get(work.inputRef),paid=await get(call.replyRef),paidBefore=hash(paid);
const out=await fs.mkdtemp(path.join(root,'build/slice272-rejected-command-return-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  operation={...copy(work.operationState),revalidateReplyRef:call.replyRef,savedRevalidationRequestRef:call.requestRef};
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:(await get(call.requestRef)).sessionId,
    deliberation:{deliberate:async()=>{providerCalls++;throw Error('NO_PROVIDER_REPLAY');}}});
  const result=await execute(assignment,{get operationState(){return copy(operation);},
    checkpointOperation:async value=>{operation=copy(value);},
    readEvidence:async(id,pointer)=>{const entry=assignment.evidenceDirectory.find(e=>e.id===id);assert(entry);
      let value=await get(entry.artifactRef);for(const token of pointer.split('/').slice(1)){
        const key=token.replaceAll('~1','/').replaceAll('~0','~');assert(Object.hasOwn(value,key));value=value[key];}
      return {status:'read',evidenceId:id,pointer,kind:entry.kind,conditions:entry.conditions??[],validity:entry.validity,value};},
    publishContext:async(value,metadata={})=>{const ref=await put(value),id='offline-rejected-command:'+ref;
      let index=assignment.evidenceDirectory.findIndex(e=>e.id===id);
      if(index<0){index=assignment.evidenceDirectory.length;assignment.evidenceDirectory.push({id,artifactRef:ref,
        title:metadata.title??'Offline saved context',kind:metadata.kind??'interpretation',validity:'current',
        bindings:copy(assignment.scope),conditions:metadata.conditions??[],availability:'available',readPaths:[]});}
      return {...assignment.evidenceDirectory[index],evidenceNumber:index+1,
        ...(metadata.includeDirectory?{evidenceDirectory:copy(assignment.evidenceDirectory)}:{})};}});
  assert.equal(result.value.status,'needs_local_correction');
  assert.ok(result.value.errors.some(e=>e.code==='work_order_edit_requires_patch_only'));
  assert.equal(result.continuation,true);assert.equal(operation.correction.originalReplyRef,call.replyRef);
  assert.equal(operation.consecutiveCorrections,work.operationState.consecutiveCorrections+1);
  assert.deepEqual(operation.calls,work.operationState.calls);assert.equal(providerCalls,0);
  report.checks.push('actual executor returns original typed command error instead of crashing; no missing reads are invented or Native order accepted');
  const recovery=await projectRosterUnissuedReadRoleRecoveryV1({state,work,readArtifact:get});
  assert.equal(recovery?.kind,'read_role_saved_reply');assert.equal(recovery.replyRef,call.replyRef);
  assert.equal(recovery.providerReplayed,false);assert.equal(recovery.countersReset,false);
  for(const mutate of [
    w=>w.operationState.pending={requestRef:call.requestRef},w=>w.failure.code='unrelated unknown failure',
    w=>w.operationState.calls.at(-1).replyRef='missing',w=>w.bindings.map='other-map',
    w=>w.interruptionRecoveries=[copy(recovery)],
  ]){const changed=copy(work);mutate(changed);assert.equal(await projectRosterUnissuedReadRoleRecoveryV1({state,work:changed,readArtifact:get}),null);}
  const flow=await createRosterDecisionWorkflowV1({store,reconcileReadOnlyInterruption:projectRosterUnissuedReadRoleRecoveryV1,
    execute:async()=>{throw Error('Recovery must not dispatch work');}});
  const restored=(await flow.inspect()).work.find(w=>w.id===work.id);
  assert.equal(restored.status,'ready');assert.equal(restored.operationState.revalidateReplyRef,call.replyRef);
  assert.equal(restored.operationState.savedRevalidationRequestRef,call.requestRef);
  assert.deepEqual(restored.operationState.calls,work.operationState.calls);
  assert.equal(restored.operationState.consecutiveCorrections,work.operationState.consecutiveCorrections);
  assert.deepEqual(restored.failureHistory.at(-1).failure,work.failure);
  assert.equal(restored.interruptionRecoveries.at(-1).kind,'read_role_saved_reply');
  assert.equal(hash(await get(call.replyRef)),paidBefore);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('product cold-resume reconstructs only proven saved-response postprocessing; keeps failures/counters/fees and rejects in-flight, stale, unknown or repeated recovery');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
report.providerCalls=providerCalls;
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
