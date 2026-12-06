// Actual A turn2/turn3 repeat a read-tagged executable proposal with no reads.
// Revalidate its saved reply through the product role; zero Provider or live writes.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=new URL('../',import.meta.url).pathname,dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes),memory=new Map();
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const put=async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;};
const prior='b6d83873849000ce5a9c39550180031c87dab993b6d6ea9a2f5ec1e773aba3ba',reply='f52dad6336c1df57c32528a3376dc637fd71b1f3ca8294396ee1c387e96321fd';
const requestRef='12d845b01a9ea2fadfd99b3edcd1a3370b72bc5427afb1eb7a206b994d3639f9',request=await get(requestRef);
const work=state.work.find(w=>w.operationState?.calls?.some(c=>c.replyRef===reply));
const assignment={...await get(work.inputRef),...request.promptNodes.find(n=>n.kind==='workflow_role_assignment')};
const feedback=request.promptNodes.find(n=>n.kind==='local_contract_feedback');
assert.deepEqual((await get(prior)).output,(await get(reply)).output);
let operation={...structuredClone(work.operationState),turn:3,calls:work.operationState.calls.filter(c=>c.turn<=3),
  revalidateReplyRef:reply,savedRevalidationRequestRef:requestRef,pending:null,
  correction:{errors:feedback.errors,originalReplyRef:prior,instruction:feedback.instruction}};
delete operation.noProgressStop;
let providerCalls=0,error;
const execute=createRosterWorkflowReadRoleExecutorV1({sessionId:request.sessionId,store:{get,put,load:async()=>structuredClone(state)},
  deliberation:{deliberate:async()=>{providerCalls++;throw Error('NO_PROVIDER');}}});
try{await execute(assignment,{get operationState(){return structuredClone(operation);},checkpointOperation:async v=>{operation=structuredClone(v);},
  readEvidence:async(id,pointer)=>{const e=state.evidence.find(e=>e.id===id);assert(e);let v=await get(e.artifactRef);
    for(const t of pointer.split('/').slice(1))v=v[t.replaceAll('~1','/').replaceAll('~0','~')];
    return {status:'read',evidenceId:id,pointer,kind:e.kind,conditions:e.conditions??[],validity:e.validity,value:v};},
  publishContext:async()=>{throw Error('NO_CONTEXT_WRITE');}});}catch(e){error=e;}
const out=await fs.mkdtemp(root+'build/slice272-invalid-read-loop-c12-');
const report={providerCalls,nativeCalls:0,productionWrites:0,stop:operation.noProgressStop??null,error:error?.message??null};
try{assert.equal(error?.message,'ROSTER_WORKFLOW_ROLE_NO_PROGRESS','identical invalid read-tagged proposal must stop, not buy another correction');
  assert.equal(operation.noProgressStop.reason,'identical_invalid_reply_and_diagnostics');
  assert.equal(operation.noProgressStop.previousReplyRef,prior);assert.equal(operation.noProgressStop.repeatedReplyRef,reply);
  assert.equal(providerCalls,0);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);report.status='passed';
}catch(e){report.status='failed';report.assertion=e.message;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
