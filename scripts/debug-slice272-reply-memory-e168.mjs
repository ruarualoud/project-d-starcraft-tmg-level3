// Read-only diagnosis of K3 turn39. Same role executor, saved wire reply;
// no Provider, Native operation, source-state write, or acceptance result.
import fs from 'node:fs/promises';
import {appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-provider-convergence-e158-zB9Dje/kimi/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const target='product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:method:b3b12a389cbdb69c';
const out=root+'build/e168-read-only-diagnosis.jsonl';
const stringify=JSON.stringify;
const record=value=>appendFileSync(out,stringify({at:new Date().toISOString(),heapMiB:process.memoryUsage().heapUsed/1048576,...value})+'\n');
const memory=new Map();
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
let state=await read(dir+'/workflow.json');
const work=state.work.find(w=>w.id===target);
const assignment=await read(dir+'/artifacts/'+work.inputRef+'.json');
const operation=structuredClone(work.operationState);
operation.revalidateReplyRef=operation.calls.at(-1).replyRef;
operation.savedRevalidationRequestRef=operation.calls.at(-1).requestRef;
state=null;
JSON.stringify=function(value,...args){
 const heapMiB=process.memoryUsage().heapUsed/1048576;
 if(heapMiB>1500){record({stage:'guard',stack:new Error().stack});throw Error('E168_MEMORY_GUARD');}
 const bytes=stringify(value,...args);
 if(bytes?.length>2000000)record({stage:'large_serialization',chars:bytes.length,stack:new Error().stack});
 return bytes;
};
const store={load:()=>read(dir+'/workflow.json'),get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(dir+'/artifacts/'+ref+'.json'),put:async value=>{
 const bytes=JSON.stringify(value),ref=createHash('sha256').update(bytes).digest('hex');
 memory.set(ref,structuredClone(value));record({stage:'put',bytes:Buffer.byteLength(bytes)});return ref;
}};
record({stage:'start',replyRef:operation.revalidateReplyRef,providerCalls:0,nativeCalls:0});
try{
 const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'e168-read-only',deliberation:{deliberate(){throw Error('E168_NO_PROVIDER');}}});
 const result=await execute(assignment,{operationState:operation,
  checkpointOperation:async op=>record({stage:'operation_checkpoint',reads:op.reads.length,correction:op.correction?.errors?.map(e=>e.code)}),
  readEvidence:async(evidenceId,pointer)=>{record({stage:'first_evidence_read',evidenceId,pointer});throw Error('E168_REACHED_EVIDENCE_READ');},
  publishContext:async()=>{throw Error('E168_UNEXPECTED_PUBLISH');}});
 record({stage:'returned',kind:result.kind,status:result.value?.status,errors:result.value?.errors});
}catch(error){record({stage:'stopped',message:error.message,stack:error.stack});}
finally{JSON.stringify=stringify;}
