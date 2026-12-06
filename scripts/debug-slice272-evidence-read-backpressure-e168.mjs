// Reproduce turn39's concurrent durable reads and interrupted local replay.
// Small injected read boundary only; the separate product gate uses real reads.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterWorkflowReadRoleExecutorV1,projectRosterUnissuedReadRoleRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-provider-convergence-e158-zB9Dje/kimi/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const target='product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:method:b3b12a389cbdb69c';
const mode=process.argv[2];assert(['red','green'].includes(mode));
const out=root+'build/e168-backpressure-'+mode+'.json';
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const memory=new Map();
const store={load:()=>read(dir+'/workflow.json'),get:async ref=>memory.get(ref)??read(dir+'/artifacts/'+ref+'.json'),put:async value=>{
 const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,structuredClone(value));return ref;
}};
let state=await store.load(),work=state.work.find(w=>w.id===target);
const report={mode,checks:[],providerCalls:0,nativeCalls:0,injectedReadBoundaries:0};
try{
 const recovery=await projectRosterUnissuedReadRoleRecoveryV1({state,work,readArtifact:store.get});
 report.recovery={actual:recovery?.kind??null,expected:'read_role_saved_reply'};
 if(mode==='green'){
  assert.equal(recovery?.kind,'read_role_saved_reply');
  assert.equal(recovery.replyRef,work.operationState.calls.at(-1).replyRef);
  const sameDispatch=structuredClone(work);
  sameDispatch.interruptionRecoveries.push({...recovery});
  assert.equal(await projectRosterUnissuedReadRoleRecoveryV1({state,work:sameDispatch,readArtifact:store.get}),null);
  const wrongRequest=structuredClone(work);wrongRequest.operationState.savedRevalidationRequestRef='0'.repeat(64);
  assert.equal(await projectRosterUnissuedReadRoleRecoveryV1({state,work:wrongRequest,readArtifact:store.get}),null);
  const consumed=structuredClone(state);consumed.events.push({type:'result_saved',workId:target,sequence:consumed.events.length+1,resultRef:work.resultRef,providerReplyRef:recovery.replyRef});
  assert.equal(await projectRosterUnissuedReadRoleRecoveryV1({state:consumed,work,readArtifact:store.get}),null);
  report.checks.push('exact-unconsumed-revalidation-only; same-dispatch/wrong-request/completed-result rejected');
 }
 const assignment=await store.get(work.inputRef),operation=structuredClone(work.operationState);
 operation.revalidateReplyRef=operation.calls.at(-1).replyRef;
 operation.savedRevalidationRequestRef=operation.calls.at(-1).requestRef;
 state=null;work=null;
 let active=0,peak=0;const readOrder=[];
 const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'e168-offline-backpressure',deliberation:{deliberate(){throw Error('E168_NO_PROVIDER');}}});
 const result=await execute(assignment,{operationState:operation,checkpointOperation:async()=>{},
  readEvidence:async(evidenceId,pointer)=>{
   active++;peak=Math.max(peak,active);report.injectedReadBoundaries++;readOrder.push({evidenceId,pointer});
   await new Promise(resolve=>setTimeout(resolve,2));active--;
   return {status:'read',evidenceId,pointer,kind:'tool_receipt',conditions:['OFFLINE scheduling boundary; not a real evidence body'],validity:'current',value:{offlineSchedulingProbe:true}};
  },publishContext:async()=>{throw Error('E168_UNEXPECTED_PUBLISH');}});
 report.peakDurableReads=peak;report.readOrder=readOrder;report.resultStatus=result.value?.status;
 assert.equal(readOrder.length,4,'Saved proposal must still require the same four explicit sources');
 assert.equal(peak,1,'Concurrent evidence reads retain multiple full workflow checkpoints');
 assert.equal(result.value?.status,'evidence_reads_pending_recheck');
 report.checks.push('saved-wire-reply-four-reads-in-order-one-durable-read-at-a-time');
 report.status='passed';
}catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;}
finally{await fs.writeFile(out,JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
