// Actual retained scope is invalid, while step-only edits cannot change it.
// Offline product execution of the saved reply; never modify the source run.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {isRosterWorkOrderCapabilityReturnV1,createRosterWorkOrderCapabilityReturnV1} from '../packages/roster-strategist/roster-workflow-order-failure-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1,projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {projectRosterExperimentControlReturnsV1} from '../packages/roster-strategist/roster-workflow-experiment-owner-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=root+'/build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes),memory=new Map();
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const put=async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;};
const work=state.work.find(w=>w.inputRef==='98f55292e49383f48057accda4bcc1737a62eadce6830e7073e3f30fab79f741');
const failure=work.failure.detail.errors[0].repeatedFailure,call=work.operationState.calls.at(-1);
const request=await get(call.requestRef),reply=await get(call.replyRef),assignment=await get(work.inputRef);
const out=await fs.mkdtemp(root+'/build/slice272-scope-owner-c12-');
let providerCalls=0,operation;
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  assert.equal(isRosterWorkOrderCapabilityReturnV1(failure),true,'invalid immutable scope wrongly sent to step-only repair');
  const validScope=copy(failure);validScope.order.experimentScope.participantConfigurations[1].compositionKind='small';
  assert.equal(isRosterWorkOrderCapabilityReturnV1(validScope),false,'a step-only error must not be promoted to scope authority');
  for(const mutate of [f=>f.error.dispatchOutcome='unknown',f=>f.error.code='OTHER',f=>f.error.detail.unit.unitInstanceId='other']){
    const changed=copy(failure);mutate(changed);assert.equal(isRosterWorkOrderCapabilityReturnV1(changed),false);
  }
  report.checks.push('actual immutable-scope failure returns control; valid-scope, unknown-dispatch and mismatched diagnostics do not');
  const recovery=projectRosterWorkflowSavedSchemaRevalidationV1({work,request,reply});
  assert.equal(recovery?.repairKind,'immutable_scope_owner_return');
  assert.equal(recovery.providerReplayed,false);
  operation={...copy(work.operationState),revalidateReplyRef:call.replyRef,savedRevalidationRequestRef:call.requestRef};
  // Simulate only the existing explicit recovery command's removal of its stop;
  // calls, reply and counters are retained, no production checkpoint is edited.
  delete operation.noProgressStop;
  const execute=createRosterWorkflowReadRoleExecutorV1({store:{get,put,load:async()=>copy(state)},sessionId:request.sessionId,
    deliberation:{deliberate:async()=>{providerCalls++;throw Error('NO_PROVIDER');}}});
  const result=await execute(assignment,{get operationState(){return copy(operation);},
    checkpointOperation:async value=>{operation=copy(value);},
    readEvidence:async(id,pointer)=>{const e=assignment.evidenceDirectory.find(e=>e.id===id);assert(e);
      let value=await get(e.artifactRef);for(const t of pointer.split('/').slice(1))value=value[t.replaceAll('~1','/').replaceAll('~0','~')];
      return {status:'read',evidenceId:id,pointer,kind:e.kind,conditions:e.conditions??[],validity:e.validity,value};},
    publishContext:async()=>{throw Error('Saved-reply revalidation must not publish new context');}});
  assert.equal(result.value.failedWorkOrders.length,1);assert.equal(result.value.workOrders.length,0);
  assert.equal(result.value.experimentConclusion,null);assert.equal(providerCalls,0);
  const returned=createRosterWorkOrderCapabilityReturnV1({assignment:{role:work.role,workId:work.id+':order-repair0',
    inputs:{orderFailureReturn:{value:{version:1,sourceWorkId:work.id,sourceResultRef:hash(result),failure:result.value.failedWorkOrders[0]}}}},directory:[]});
  assert.equal(returned.value.coordination.kind,'work_order_scope_return');
  assert.equal(returned.value.experimentConclusion.status,'strategy_required');
  assert.deepEqual(returned.value.coordination.failure.order.experimentScope,failure.order.experimentScope);
  const resultRef=await put(returned);
  const controls=await projectRosterExperimentControlReturnsV1({state:{work:[{id:'returned',resultRef}]},summaryIds:['returned'],readArtifact:get});
  assert.equal(controls.returnReason,'experimental_scope_requires_revision');
  assert.equal(controls.scopeRevisionRequests.length,1);
  report.checks.push('saved paid reply passes unchanged to zero-model typed scope return and parent fan-in; no invented configuration or measurement');
  assert.deepEqual(operation.calls,work.operationState.calls);
  assert.deepEqual(await get(call.replyRef),reply);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
report.providerCalls=providerCalls;await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
