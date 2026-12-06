// A's actual fully delivered repeated read stopped before the existing finite
// preparation->decision transition. Reproduce in memory; production is read-only.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1,projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=root+'/build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),memory=new Map();let state=JSON.parse(bytes);
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const put=async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;};
const work=state.work.find(w=>w.id.endsWith('method:c44635edd3b4ec25:source-revision'));
const productSchema=process.argv.includes('--product-saved-schema');
if(productSchema){
  const original=work.failureHistory.find(h=>h.failure?.detail?.reason==='already_delivered_immutable_reads');assert(original);
  work.failure=copy(original.failure);work.operationState=copy(original.operationState);work.status='needs_repair';
}
const call=work.operationState.calls.at(-1),reply=await get(call.replyRef),request=await get(call.requestRef),assignment=await get(work.inputRef);
assignment.inputs=copy(request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs);
let operation=copy(work.operationState),nextRequest=null,providerCalls=0;
// Reconstruct the exact saved-read handling BEFORE its old terminal marker.
delete operation.noProgressStop;operation.correction=null;
operation.revalidateReplyRef=call.replyRef;operation.savedRevalidationRequestRef=call.requestRef;
const out=await fs.mkdtemp(root+'/build/slice272-read-decision-handoff-c12-');
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[],failures:[]};
async function check(name,fn){
  if(productSchema&&name.startsWith('only exact old'))return;
  try{await fn();report.checks.push(name);}catch(e){report.failures.push({name,message:e.message,stack:e.stack});}}
const store={get,put,load:async()=>copy(state),save:async value=>{state=copy(value);}};
if(productSchema){
  const workflow=await createRosterDecisionWorkflowV1({store,execute:async()=>{throw Error('No dispatch expected');}});
  await workflow.dispatch({type:'revalidate_role_reply',workId:work.id,reason:'Offline reproduction of product saved-read schema restoration'});
  operation=copy((await workflow.inspect()).work.find(w=>w.id===work.id).operationState);
  assert.equal(operation.savedRevalidationRequestRef,undefined);
}
const control={get operationState(){return copy(operation);},checkpointOperation:async v=>{operation=copy(v);},
  readEvidence:async()=>{throw Error('No already-delivered source should be reread');},
  publishContext:async(value,metadata={})=>{const ref=await put(value),id='offline-read-decision:'+ref;
    let index=assignment.evidenceDirectory.findIndex(e=>e.id===id);
    if(index<0){index=assignment.evidenceDirectory.length;assignment.evidenceDirectory.push({id,artifactRef:ref,title:metadata.title??'Offline context',
      kind:metadata.kind??'interpretation',validity:'current',bindings:copy(assignment.scope),conditions:metadata.conditions??[],availability:'available',readPaths:[]});}
    return {...assignment.evidenceDirectory[index],evidenceNumber:index+1,...(metadata.includeDirectory?{evidenceDirectory:copy(assignment.evidenceDirectory)}:{})};}};
const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:request.sessionId,
  deliberation:{deliberate:async req=>{nextRequest=copy(req);throw Error('CAPTURE_NEXT_REQUEST_NO_PROVIDER');}}});
await check('actual redundant A read closes preparation instead of a terminal loop; no reads/Native replayed',async()=>{
  const result=await execute(assignment,control);
  assert.equal(result.value.status,'evidence_preparation_closed');assert.equal(result.continuation,true);
  assert.equal(operation.readPreparationReturnRequired.reason,'already_delivered_immutable_reads');
  assert.equal(operation.readPreparationReturnRequired.originalReplyRef,call.replyRef);
  assert.deepEqual(operation.calls,work.operationState.calls);assert.deepEqual(operation.reads,work.operationState.reads);
  assert.equal(operation.consecutiveCorrections,work.operationState.consecutiveCorrections);
  assert.equal(operation.noProgressStop,undefined);assert.equal(result.value.acceptanceGranted,false);
  delete operation.savedRevalidationRequestRef;
  await assert.rejects(()=>execute(assignment,control),/CAPTURE_NEXT_REQUEST_NO_PROVIDER/);
  assert.deepEqual(nextRequest.responseFormat.schema.properties.action.enum,['finish','conclude']);
  assert.ok(nextRequest.promptNodes.some(n=>n.kind==='immutable_read_decision_transition'&&n.version===1));
  assert.match(nextRequest.userMessage,/necessary unresolvedQuestions/);
  report.nextActionEnum=nextRequest.responseFormat.schema.properties.action.enum;
});
await check('only exact old terminal repeat can re-enter saved-reply handling once, never a new request',async()=>{
  const directory=state.evidence.map((e,i)=>({...e,number:i+1}));
  const recovery=projectRosterWorkflowSavedSchemaRevalidationV1({work,reply,request,directory});
  assert.equal(recovery?.repairKind,'immutable_reads_decision_handoff');assert.equal(recovery.providerReplayed,false);
  for(const mutate of [
    x=>x.work.operationState.pending={requestRef:call.requestRef},
    x=>x.work.operationState.readPreparationReturnRequired={reason:'already_delivered_immutable_reads'},
    x=>x.request.promptNodes.push({kind:'immutable_read_decision_transition',version:1}),
    x=>x.request.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId='other',
    x=>x.reply.output.reads.push({evidenceNumber:331,pointer:'/not-delivered'}),
  ]){const x={work:copy(work),reply:copy(reply),request:copy(request)};mutate(x);
    assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({...x,directory}),null);}
});
assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
report.providerCalls=providerCalls;report.status=report.failures.length?'failed':'passed';
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
if(report.failures.length)process.exitCode=1;
