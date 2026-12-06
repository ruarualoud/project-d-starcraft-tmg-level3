// Explicit one-call K3 continuation of the saved D logical request.
// Same product Run/lock/store/rules; only the external inference Adapter changes.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createKimiCodeShadowDeliberationV1} from '../packages/roster-planning-workspace/kimi-code-shadow-deliberation-v1.mjs';
import {projectRosterProviderInstructionsV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=new URL('../',import.meta.url).pathname,read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const gate=await read(root+'build/e152-current.json');
if(gate.status!=='engineering-passed'||(await read(root+gate.result)).pass!==true)throw Error('E152_ENGINEERING_GATE_REQUIRED');
const sourceReturn=process.argv.includes('--source-return');
const recoverUnissued=process.argv.includes('--recover-unissued');
const normal=process.argv.includes('--normal');
const selectedWorkId=process.argv.find(arg=>arg.startsWith('--work-id='))?.slice('--work-id='.length);
if(normal&&(sourceReturn||recoverUnissued)||selectedWorkId&&!normal)throw Error('INVALID_CONTROLLER_MODE');
let unissuedObservation;
if(recoverUnissued){
 if(!sourceReturn)throw Error('UNISSUED_RECOVERY_REQUIRES_SOURCE_RETURN');
 const recoveryGate=await read(root+'build/e153-current.json');
 if(recoveryGate.status!=='engineering-passed'||(await read(root+recoveryGate.result)).pass!==true)throw Error('E153_ENGINEERING_GATE_REQUIRED');
 unissuedObservation=await read(root+recoveryGate.observation);
}
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3',workId=selectedWorkId??'review-resolution:r30:decision';
const base=root+'build/slice272-product-generation-v645-SHfF8N',dir=base+'/workspace/decision-workflows/'+id;
const out=await fs.mkdtemp(root+'build/slice272-k3-product-e152-');
const report={status:'initializing',pid:process.pid,workId,provider:'kimi_code_cli_acp_shadow',model:'k3',
 deepSeekCalls:0,newNativeTools:0,scope:'one saved logical request, same product role; not a final acceptance',
 events:[],startedAt:new Date().toISOString()};
const save=async()=>{await fs.writeFile(out+'/report.json.tmp',JSON.stringify(report,null,2));await fs.rename(out+'/report.json.tmp',out+'/report.json');};
const log=e=>console.log(JSON.stringify({at:new Date().toISOString(),...e}));
await fs.writeFile(root+'build/e152-live-current.json',JSON.stringify({out,pid:process.pid,workId},null,2));await save();
let adapter,product;
try{
 let state=await read(dir+'/workflow.json'),work=state.work.find(x=>x.id===workId);
 if(normal){
   assert(work,'Named product work item must already exist');
   assert(['ready','needs_model_choice'].includes(work.status));assert.equal(work.operationState?.pending??null,null);
  }else if(sourceReturn){
  if(recoverUnissued){
    assert.equal(work.status,'needs_repair');
    assert.deepEqual(work.operationState.pending,unissuedObservation.controller.after.pending);
   }else{assert(['needs_model_choice','ready'].includes(work.status));assert.equal(work.operationState.pending,null);}
  assert.equal((await read(dir+'/artifacts/'+work.resultRef+'.json')).value.status,'evidence_reads_pending_recheck');
 }else{
  assert.equal(work.status,'needs_repair');assert.equal(work.failure.providerRejection.httpStatus,503);
  assert.equal(work.operationState.pending.requestRef,'1813876622f3e9372bfdcb0377ca7bb3434252d0f1c731e7acc206f7a93cbdd8');
 }
 const requestRef=work.operationState?.pending?.requestRef??work.operationState?.calls?.at(-1)?.requestRef??null;
 const request=requestRef?await read(dir+'/artifacts/'+requestRef+'.json'):null;
 const dispatch=sourceReturn||normal?null:structuredClone(work.failure.providerDispatch);
  report.mode=normal?'normal-scoped-work':sourceReturn?'normal-source-confirmation':'explicit-provider-handoff';
 report.before={revision:state.draftRevision,draftRef:state.draftRef,requestRef,calls:work.operationState?.calls?.length??0,
  oldRequestId:dispatch?.requestId??null,oldCostStatus:dispatch?.costStatus??null};
 state=null;work=null;
 const env=await read(base+'/product-environment.json'),journey=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 // Role instructions belong to the ACTUAL current request, including source confirmation.
 // Opening the product does not start a CLI session or spend a model call.
 const factory={availability:()=>({available:true,kind:'kimi_code_cli_acp_shadow',modelVersion:'k3',paidProvider:true,supportsExplicitProviderHandoff:true}),
  async createForRun(binding){return {async deliberate(actual){
   if(adapter)throw Error('E152_ONE_CALL_BOUNDARY');
   adapter=await createKimiCodeShadowDeliberationV1({directory:out+'/kimi',maxCalls:1,timeoutMs:600000,
    instructions:projectRosterProviderInstructionsV1({request:actual,runKind:binding.runKind}),
    onProgress:async e=>{report.events.push(e);report.status=e.type;await save();log(e);}});
   return (await adapter.factory.createForRun(binding)).deliberate(actual);
  }};}};
 product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:base+'/workspace',
  mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:factory});
 await product.decisionJourney.withWorkflowWriter(id,async()=>{
  let stop=false;
  const run=await product.openDecisionWorkflow({runId:id,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput,
   shouldStopReadQuery:()=>stop,
   onRequest:actual=>{if(!sourceReturn&&!normal)assert.deepEqual(actual,request);report.status='request_prepared';log({type:'request',contextHash:actual.contextHash});},
   onReply:async reply=>{stop=true;report.receipt=reply.receipt;report.outputAction=reply.output?.action;
    report.status='reply_saved';await save();log({type:'reply',action:report.outputAction,usage:reply.receipt?.usage});},
   onTool:()=>{stop=true;report.newNativeTools++;},
   onEvent:async e=>{if(e.type==='provider_dispatch'){report.dispatch=e.dispatch;await save();}if(e.type==='round_failed')log(e);}});
  if(recoverUnissued){
    report.unissuedRecovery=await run.reconcileObservedUnissuedRequest({workId,
     expectedRequestRef:unissuedObservation.controller.after.pending.requestRef,
     expectedContextHash:unissuedObservation.controller.after.pending.contextHash,
     observation:unissuedObservation,reason:'E153 confirmed stopped before Provider; same-product recovery passed. Preserve previous paid reply and unknown DS fee.'});
    await save();
   }
   if(!sourceReturn&&!normal)await run.retryProviderDispatch({workId,dispatch,allowUnknownCharge:true,
   authorizationId:'user-temporary-kimi-code-provider-handoff-e152-20261103',
   providerHandoff:{providerKind:'kimi_code_cli_acp_shadow',modelVersion:'k3'},
   reason:'User authorized temporary Kimi Code/K3 while DeepSeek unavailable. E152 same-product exact input, return and cold-recovery gates passed. One explicit provider handoff, original 503/request/unknown fee/counters retained; no reset or automatic acceptance.'});
  const ran=[];
  for(let step=0;step<2&&!report.receipt;step++){
   const result=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});ran.push(...result.ran);
   if(!report.receipt&&result.ran.some(x=>x.id===workId||x.failure))break;
   if(!report.receipt)assert(result.ran.length>0&&result.ran.every(x=>x.status==='evidence_ready'),'Unexpected housekeeping boundary');
  }
  report.advanced=ran.map(x=>({id:x.id,status:x.status,failure:x.failure}));
  const after=await run.inspect(),current=after.work.find(x=>x.id===workId);
  report.after={revision:after.draftRevision,draftRef:after.draftRef,status:current.status,resultRef:current.resultRef,
   pending:current.operationState.pending,calls:current.operationState.calls.length,
   lastCall:current.operationState.calls.at(-1),failure:current.failure};
  report.status=current.failure?'product_stopped':'product_step_completed';
  if(current.resultRef)await fs.writeFile(out+'/product-result.json',JSON.stringify(await run.readArtifact(current.resultRef),null,2));
 });
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await adapter?.close();report.completedAt=new Date().toISOString();await save();log({out,status:report.status,after:report.after,failure:report.failure});}
