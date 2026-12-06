import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterWorkflowProviderBoundaryV1} from '../packages/roster-planning-workspace/roster-workflow-provider-boundary-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2');
const out=await fs.mkdtemp(path.join(root,'build/slice272-provider-rejection-e39-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes);
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const work=original.work.find(w=>w.operationState?.pending?.requestRef==='3cd085c7e2aee5b0aa2718efb1ea568a32ec32c0e095bda8554c1c05f0b703bd');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedDispatches:0};
try{
  assert.equal(work.failure.code,'ROSTER_WORKSPACE_PROVIDER_RESPONSE_REJECTED');
  assert.equal(work.failure.providerDispatch,undefined);
  const request=await get(work.operationState.pending.requestRef);
  const descriptor=original.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  let state,artifacts,captured;
  const store={load:async()=>copy(state),save:async s=>{state=copy(s);},get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
  const reset=()=>{state={...copy(original),events:[]};artifacts=new Map();captured=null;};
  const rejection={httpStatus:503,providerStatus:'failed',providerErrorCode:'service_unavailable',providerErrorType:'server_error',contextLengthExceeded:false};
  let inject='reject';
  const port=await createRosterWorkflowProviderBoundaryV1({dispatchJournalFile:path.join(out,'provider-dispatches.jsonl'),sessionId:request.sessionId,runKind:'teach-framework',planHash:'unplanned',factory:{async createForRun({onEvent}){return {async deliberate(actual){
    report.injectedDispatches++;captured=copy(actual);
    // Explicit injection, not a historical or newly purchased Provider receipt.
    if(inject==='reject'){
      const dispatch={schemaVersion:'starcraft_tmg_provider_dispatch_record_v1',requestId:'e39-injected-rejection',sessionId:actual.sessionId,
        roundKind:actual.roundKind,roundIndex:actual.roundIndex,contextHash:actual.contextHash,requestBodyHash:hash(actual),
        status:'response_rejected',costStatus:'unknown',rejection:copy(rejection),engineeringInjection:true};
      await onEvent({type:'provider_dispatch',dispatch});
      throw Object.assign(new Error('ROSTER_WORKSPACE_PROVIDER_RESPONSE_REJECTED'),{code:'ROSTER_WORKSPACE_PROVIDER_RESPONSE_REJECTED',providerRejection:copy(rejection)});
    }
    const saved=await get(work.operationState.calls[0].replyRef);
    return {...copy(saved),receipt:{...copy(saved.receipt),sessionId:actual.sessionId,roundKind:actual.roundKind,roundIndex:actual.roundIndex,
      contextHash:actual.contextHash,outputContractRef:copy(actual.responseFormat.outputContractRef),engineeringInjection:true}};
  }};}}});
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:request.sessionId,
    laboratory:{labDescriptor:()=>copy(descriptor.laboratory)},builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Native');}},
    createDraftContext(){assert.fail('No draft mutation');},deliberation:port});
  reset();
  // Reconstruct only the pre-rejection execution boundary in an isolated store.
  const pre=state.work.find(w=>w.id===work.id);pre.status='ready';pre.failure=null;pre.operationState.pending=null;
  let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:work.id});
  let stopped=(await run.inspect()).work.find(w=>w.id===work.id);
  assert.deepEqual(stopped.failure.providerRejection,rejection,'Product core must retain the Adapter rejection classification');
  assert.equal(stopped.failure.providerDispatch.requestId,'e39-injected-rejection');
  assert.equal(stopped.failure.providerDispatch.contextHash,captured.contextHash);
  const journal=JSON.parse((await fs.readFile(path.join(out,'provider-dispatches.jsonl'),'utf8')).trim());
  assert.deepEqual(journal.dispatch,stopped.failure.providerDispatch);
  assert.equal(stopped.operationState.calls.length,work.operationState.calls.length);
  assert.equal(stopped.operationState.consecutiveCorrections,work.operationState.consecutiveCorrections);
  run=await make();assert.deepEqual((await run.inspect()).work.find(w=>w.id===work.id).failure,stopped.failure);
  report.checks.push('无observer也保留同请求真实形状的注入分类/dispatch，冷读取一致，传输失败不消耗语义纠错');
  const policy={workId:work.id,expectedRequestRef:work.operationState.pending.requestRef,expectedContextHash:work.operationState.pending.contextHash,
    authorizationId:'e39-offline-one-reissue',allowUnknownCharge:true,reason:'Explicit isolated legacy missing-diagnostic recovery; do not invent a transport receipt.'};
  await assert.rejects(()=>run.retryUnrecordedRejectedRequest(policy),/UNRECORDED_REJECTION_RECOVERY_INVALID/);
  reset();run=await make();
  await assert.rejects(()=>run.retryUnrecordedRejectedRequest({...policy,allowUnknownCharge:false}),/UNRECORDED_REJECTION_RECOVERY_INVALID/);
  await assert.rejects(()=>run.retryUnrecordedRejectedRequest({...policy,expectedRequestRef:'wrong'}),/UNRECORDED_REJECTION_RECOVERY_INVALID/);
  const originalJob=JSON.parse(await fs.readFile(path.join(dir,'..','..','decision-product-journeys',request.sessionId,'journey.json'),'utf8'));
  const journey=async(tag,withJournal)=>{
    const base=path.join(out,tag,'workspace'),directory=path.join(base,'decision-product-journeys');
    await fs.mkdir(path.join(directory,request.sessionId),{recursive:true});
    await fs.writeFile(path.join(directory,request.sessionId,'journey.json'),JSON.stringify({schema:originalJob.schema,
      workflowId:request.sessionId,seed:originalJob.seed,status:'blocked',failure:copy(work.failure)}));
    if(withJournal){const jf=path.join(base,'decision-workflows',request.sessionId,'provider-dispatches.jsonl');
      await fs.mkdir(path.dirname(jf),{recursive:true});
      await fs.writeFile(jf,JSON.stringify({at:new Date().toISOString(),dispatch:{...journal.dispatch,contextHash:policy.expectedContextHash}})+'\n');}
    return createRosterDecisionProductJourneyV1({directory,openWorkflow:async()=>run,liveAvailable:()=>true});
  };
  const recorded=await journey('with-journal',true);
  await assert.rejects(()=>recorded.recoverUnrecordedRejectedRequest(request.sessionId,policy),/UNRECORDED_REJECTION_RECOVERY_INVALID/);
  const product=await journey('legacy-missing',false);
  const recovery=await product.recoverUnrecordedRejectedRequest(request.sessionId,policy);
  assert.equal(recovery.recovery.originalWireIdentityKnown,false);
  assert.equal(recovery.workflow.formalPlanAccepted,false);
  await assert.rejects(()=>run.retryUnrecordedRejectedRequest(policy),/UNRECORDED_REJECTION_RECOVERY_INVALID/);
  const prepared=(await run.inspect()).work.find(w=>w.id===work.id);
  assert.deepEqual(prepared.operationState.pending,work.operationState.pending);
  assert.equal(prepared.operationState.retryProviderDispatch.kind,'legacy_unrecorded_rejection_v1');
  assert.equal(prepared.operationState.retryProviderDispatch.requestId,undefined);
  run=await make();inject='read';await run.advance({concurrency:1,priorityComparisonPurposeWorkId:work.id});
  assert.deepEqual(captured,request,'The original semantic request must be reused without regeneration');
  const recovered=(await run.inspect()).work.find(w=>w.id===work.id);
  assert.equal(recovered.status,'needs_model_choice');
  assert.equal(recovered.operationState.pending,null);
  assert.equal(recovered.operationState.calls.length,work.operationState.calls.length+1);
  assert.deepEqual(recovered.operationState.calls.slice(0,-1),work.operationState.calls);
  assert.equal(recovered.operationState.unrecordedRejectionRecoveries.length,1);
  assert.equal(recovered.failureHistory.at(-1).originalPending.requestRef,policy.expectedRequestRef);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  run=await make();const cold=await run.inspect();assert.equal(cold.draftRef,original.draftRef);
  assert.equal(cold.work.find(w=>w.id===work.id).operationState.unrecordedRejectionRecoveries.length,1);
  await assert.rejects(()=>run.retryUnrecordedRejectedRequest(policy),/UNRECORDED_REJECTION_RECOVERY_INVALID/);
  report.checks.push('旧缺诊断请求仅一次明确重发，原请求逐值相同、读后续交/冷恢复成立；拒绝错身份/无未知费授权/重复恢复/已有诊断');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
