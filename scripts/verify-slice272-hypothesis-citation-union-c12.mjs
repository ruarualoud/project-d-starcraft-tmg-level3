// Actual A paid control return: 325 is explicitly cited in its assessment but
// omitted from the parent inventory. Revalidate through the complete role.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1,projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {projectRosterQuestionSourceUnionV1} from '../packages/roster-strategist/roster-review-data-questions-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes),memory=new Map();
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const put=async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;};
const replyRef='536e918693f7c7bb00414788ed34a86cfa07fff51c8a09ad05d36b35cc31602a';
const requestRef='336914e06d22be4b29d2c3bc92cc240e3361f4f4a379625913fe3b5ee6c77ad7';
const request=await get(requestRef),reply=await get(replyRef),work=state.work.find(w=>w.operationState?.calls?.some(c=>c.replyRef===replyRef));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,sourceRequest:requestRef,sourceReply:replyRef};
try{
  const assignment={...await get(work.inputRef),...request.promptNodes.find(n=>n.kind==='workflow_role_assignment')};
  let operation={...structuredClone(work.operationState),revalidateReplyRef:replyRef,savedRevalidationRequestRef:requestRef,pending:null};
  const execute=createRosterWorkflowReadRoleExecutorV1({sessionId:request.sessionId,store:{get,put,load:async()=>structuredClone(state)},
    deliberation:{deliberate:async()=>{report.providerCalls++;throw Error('NO_PROVIDER');}}});
  const actual=await execute(assignment,{get operationState(){return structuredClone(operation);},checkpointOperation:async v=>{operation=structuredClone(v);},
    readEvidence:async(id,pointer)=>{const e=state.evidence.find(e=>e.id===id);assert(e);let v=await get(e.artifactRef);
      for(const t of pointer.split('/').slice(1))v=v[t.replaceAll('~1','/').replaceAll('~0','~')];
      return {status:'read',evidenceId:id,pointer,kind:e.kind,conditions:e.conditions??[],validity:'current',value:v};},
    publishContext:async()=>{throw Error('NO_CONTEXT_WRITE');}});
  assert.equal(actual.value.experimentConclusion.status,'strategy_required');
  assert(actual.value.experimentConclusion.evidenceNumbers.includes(325));
  assert.deepEqual(actual.value.unresolvedQuestions,reply.output.unresolvedQuestions);
  assert.equal(actual.value.experimentConclusion.verifiedNativeFacts.length,6);
  assert.equal(actual.value.acceptanceGranted,false);
  const recovery=projectRosterWorkflowSavedSchemaRevalidationV1({work,reply,request,directory:state.evidence.map((e,i)=>({...e,number:i+1}))});
  assert.equal(recovery?.repairKind,'explicit_hypothesis_citation_union');assert.equal(recovery.providerReplayed,false);
  const blank={action:'conclude',conclusion:{evidenceNumbers:[1],hypothesisAssessments:[]}};
  assert.deepEqual(projectRosterQuestionSourceUnionV1(blank,'workOrders').output,blank,'no invented source without an explicit child citation');
  assert.equal(report.providerCalls,0);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.verifiedNativeFacts=6;report.returnStatus=actual.value.experimentConclusion.status;
  report.remainingQuestions=actual.value.unresolvedQuestions.length;report.originalReplyUnchanged=true;
}catch(error){report.status='failed';report.error=error.message;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-hypothesis-citation-union-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
