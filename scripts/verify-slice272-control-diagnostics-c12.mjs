// Reproduce A's paid blocked return through its product verifier and role.
// No Provider/Native calls, no writes to the live workflow or its artifacts.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {verifyRosterNativeFactsV1,projectRosterControlDiagnosticsRevalidationV1} from '../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes),memory=new Map();
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const put=async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;};
const replyRef='d7e7a963c12b979ac1cd1c51850add053af9933c189bc5deaea60ff49e1f0892';
const requestRef='5f072bccf812c74359ab9625f0cc2a0d55fe6818e365ae49bd56dc5080489e20';
const reply=await get(replyRef),request=await get(requestRef);
const work=state.work.find(w=>w.operationState?.calls?.some(c=>c.replyRef===replyRef));
const directory=state.evidence.map((e,i)=>({...e,number:i+1,validity:Object.entries(e.bindings??{}).every(([k,v])=>state.scope[k]===v)?'current':'stale'}));
const check=conclusion=>verifyRosterNativeFactsV1({conclusion,lookup:n=>directory[n-1],lookupById:id=>directory.find(e=>e.id===id),readArtifact:get,isRead:()=>true,currentScope:state.scope});
const result={providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const verified=await check(reply.output.conclusion);
  result.originalVerdict=verified;
  assert.equal(verified.errors.length,0,'an exact failure diagnostic must be returned as diagnostic, not retried as a computed measurement');
  assert.equal(verified.diagnostics.length,4);
  assert.equal(verified.facts.length,1);
  assert(verified.diagnostics.every(d=>d.questionAnswered===false&&d.nativeFactEligible===false));
  const forged=structuredClone(reply.output.conclusion);forged.nativeFacts[0].expectedValueJson='"ok"';
  assert((await check(forged)).errors.length,'false diagnostic is rejected');
  const answered={...structuredClone(reply.output.conclusion),status:'answered'};
  assert((await check(answered)).errors.length,'diagnostic does not close a factual question');
  const recovery=await projectRosterControlDiagnosticsRevalidationV1({state,work,reply,readArtifact:get});
  assert.equal(recovery?.repairKind,'typed_control_diagnostics');
  assert.equal(recovery.providerReplayed,false);
  const assignment={...await get(work.inputRef),...request.promptNodes.find(n=>n.kind==='workflow_role_assignment')};
  let operation={...structuredClone(work.operationState),revalidateReplyRef:replyRef,savedRevalidationRequestRef:requestRef,pending:null};
  const execute=createRosterWorkflowReadRoleExecutorV1({sessionId:request.sessionId,store:{get,put,load:async()=>structuredClone(state)},
    deliberation:{deliberate:async()=>{result.providerCalls++;throw Error('NO_PROVIDER');}}});
  const actual=await execute(assignment,{get operationState(){return structuredClone(operation);},checkpointOperation:async v=>{operation=structuredClone(v);},
    readEvidence:async(id,pointer)=>{const e=state.evidence.find(e=>e.id===id);assert(e);let v=await get(e.artifactRef);
      for(const t of pointer.split('/').slice(1))v=v[t.replaceAll('~1','/').replaceAll('~0','~')];
      return {status:'read',evidenceId:id,pointer,kind:e.kind,conditions:e.conditions??[],validity:'current',value:v};},
    publishContext:async()=>{throw Error('NO_CONTEXT_WRITE');}});
  result.returned=actual;
  assert.equal(actual.value.experimentConclusion.status,'blocked');
  assert.deepEqual(actual.value.unresolvedQuestions,reply.output.unresolvedQuestions);
  assert.equal(actual.value.experimentConclusion.verifiedNativeFacts.length,1);
  assert.equal(actual.value.experimentConclusion.verifiedControlDiagnostics.length,4);
  assert.equal(actual.value.experimentConclusion.nativeFacts.length,1);
  assert.equal(actual.value.acceptanceGranted,false);
  assert.equal(result.providerCalls,0);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  result.status='passed';
}catch(error){result.status='failed';result.error=error.message;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-control-diagnostics-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({out,status:result.status,error:result.error,providerCalls:result.providerCalls,nativeCalls:0,productionWrites:0}));
