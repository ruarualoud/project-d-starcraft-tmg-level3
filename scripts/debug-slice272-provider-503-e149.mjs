import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
import {isExplicitlyRecoverableProviderDispatchV1} from '../packages/secure-provider-runtime/provider-dispatch-recovery-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const out=await fs.mkdtemp(root+'build/slice272-provider-503-e149-');
const report={checks:[],realProviderCalls:0,newNativeActions:0,injectedWorkerCalls:0};
const hash=v=>createHash('sha256').update(v).digest('hex');
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
const base=root+'build/slice272-product-generation-v645-SHfF8N';
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const workId='review-resolution:r30:decision';
const source=base+'/workspace/decision-workflows/'+id;
const workspace=out+'/workspace',dir=workspace+'/decision-workflows/'+id;
let secure,product,originalHash,originalPending,originalCalls;
const events=[],sends=[];
try{
 let bytes=await fs.readFile(source+'/workflow.json');originalHash=hash(bytes);
 let state=JSON.parse(bytes);bytes=null;
 const work=state.work.find(x=>x.id===workId);
 assert.equal(work.failure.providerRejection.httpStatus,503);
 assert.equal(work.status,'needs_repair');assert.equal(work.operationState.pending.contextHash,'51ee3f527bd38c3f8bb531dcf47497608279bc02d1128c8c2f6dff3bb2e25d95');
 originalPending=structuredClone(work.operationState.pending);
 originalCalls=structuredClone(work.operationState.calls);
 const request=JSON.parse(await fs.readFile(source+'/artifacts/'+originalPending.requestRef+'.json'));
 // A genuine readable source, no strategy choice or acceptance.
 const sourceEntry=request.promptNodes.find(n=>n.kind==='builder_menu_source_coverage').ruleSources.find(x=>x.evidenceNumber===47);
 assert.equal(sourceEntry.recordKey,'tactical_cards:academy');
 const output={action:'read',publicReason:'Offline recovery fixture: read the existing Academy rule. No strategic acceptance.',
  reads:[{evidenceNumber:47,pointer:'/rule'}],decisions:[],catalogueQueries:[]};
 secure=await createRosterPlanningSecureDeliberationFactoryV1({
  profile:{providerProfileId:'e149-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:2048}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e149'}),close:async()=>{},
   async send(input){report.injectedWorkerCalls++;sends.push(input);
    if(sends.length===1)return {status:503,transportReceipt:{receiptHash:'b'.repeat(64)},
     payload:{error:{type:'service_unavailable_error',code:'service_unavailable_error',message:'offline injected 503'}}};
    assert.equal(sends.length,2,'Only one recovery send permitted');
    return {status:200,transportReceipt:{receiptHash:'c'.repeat(64)},payload:{status:'completed',model:'fake',
     usage:{input_tokens:3,output_tokens:1,total_tokens:4},
     output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};}})
 });
 const port=await secure.factory.createForRun({sessionId:id,runKind:'teach-framework',planHash:'unplanned',onEvent:e=>events.push(e)});
 await assert.rejects(()=>port.deliberate(request),/ROSTER_WORKSPACE_PROVIDER_RESPONSE_REJECTED/);
 const dispatch=structuredClone(events.filter(e=>e.type==='provider_dispatch').at(-1).dispatch);
 assert.equal(dispatch.status,'response_rejected');assert.equal(dispatch.rejection.httpStatus,503);
 assert.equal(dispatch.costStatus,'unknown');
 report.originalProductionFailureHash=hash(JSON.stringify(work.failure));
 // Test-only dispatch has its own wire hash. Never overwrite original paid data.
 work.failure={...work.failure,providerDispatch:dispatch,providerRejection:dispatch.rejection};
 const beforeIdentity=state.work.filter(x=>x.id!==workId).map(x=>[x.id,hash(JSON.stringify(x))]);
 const beforeDraft=state.draftRef;
 await fs.mkdir(dir+'/artifacts',{recursive:true});
 for(const name of await fs.readdir(source+'/artifacts'))
  if(/^[a-f0-9]{64}\.json$/u.test(name))await fs.symlink(source+'/artifacts/'+name,dir+'/artifacts/'+name);
 await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
 for(const name of await fs.readdir(base+'/workspace/laboratory-sources'))
  if(/^[a-f0-9]{64}\.json\.gz$/u.test(name))await fs.symlink(base+'/workspace/laboratory-sources/'+name,workspace+'/laboratory-sources/'+name);
 await fs.writeFile(dir+'/workflow.json',JSON.stringify(state));state=null;
 const journey=JSON.parse(await fs.readFile(base+'/workspace/decision-product-journeys/'+id+'/journey.json'));
 await fs.mkdir(workspace+'/decision-product-journeys/'+id,{recursive:true});
 await fs.writeFile(workspace+'/decision-product-journeys/'+id+'/journey.json',JSON.stringify(journey));
 await fs.writeFile(dir+'/provider-dispatches.jsonl',JSON.stringify({at:new Date().toISOString(),dispatch})+'\n');
 const env=JSON.parse(await fs.readFile(base+'/product-environment.json'));
 async function open(){return createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,
  dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,
  deliberationFactory:secure.factory});}
 product=await open();
 const policy={allowUnknownCharge:true,authorizationId:'offline-e149-single-recovery'};
 const route={method:'POST',pathname:prefix+'/workflows/'+id+'/recover-provider'};
 const denied=await product.handle({...route,body:{...policy,allowUnknownCharge:false}});
 assert(denied.status>=400,'Unknown fees require explicit authorization');
 const recovery=await product.handle({...route,body:policy});
 report.httpStatus=recovery.status;report.recoveryError=recovery.body?.error??null;
 assert.equal(recovery.status,202,'Same product HTTP rejected the retained recoverable 503');
 let saved=JSON.parse(await fs.readFile(dir+'/workflow.json'));
 let current=saved.work.find(x=>x.id===workId);
 assert.equal(current.status,'ready');assert.deepEqual(current.operationState.pending,originalPending);
 assert.deepEqual(current.operationState.calls,originalCalls);
 assert.equal(current.failureHistory.at(-1).dispatch.requestId,dispatch.requestId);
 assert.equal(current.failureHistory.at(-1).dispatch.costStatus,'unknown');
 assert.equal(current.operationState.retryProviderDispatch.explicitSingleRetry,true);
 assert.equal(saved.draftRef,beforeDraft);
 assert.deepEqual(saved.work.filter(x=>x.id!==workId).map(x=>[x.id,hash(JSON.stringify(x))]),beforeIdentity);
 saved=null;current=null;
 await mark('product-http-core-authorizes-exact-503-once-keeps-other-work-draft-replies-and-unknown-fees');
 const duplicate=await product.handle({...route,body:policy});assert(duplicate.status>=400);
 assert.equal(sends.length,1);
 await product.closeDecisionWorkflows();product=null;
 product=await open();let stop=false;
 const run=await product.openDecisionWorkflow({runId:id,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput,
  shouldStopReadQuery:()=>stop,onRequest:actual=>assert.deepEqual(actual,request),
  onReply:()=>{stop=true;},onTool:()=>{report.newNativeActions++;assert.fail('Native forbidden');}});
 const advanced=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});
 report.advanced=advanced.ran.map(x=>({id:x.id,status:x.status,failure:x.failure?.code??null}));
 assert.equal(sends.length,2);
 assert.deepEqual(sends[1].body,sends[0].body,'Wire body must be identical after cold recovery');
 saved=await run.inspect();current=saved.work.find(x=>x.id===workId);
 assert.equal(current.operationState.pending,null);
 assert.equal(current.operationState.retryProviderDispatch,undefined);
 assert.equal(current.operationState.calls.length,originalCalls.length+1);
 assert.deepEqual(current.operationState.calls.slice(0,-1),originalCalls);
 assert.equal(current.status,'needs_model_choice',JSON.stringify(current.failure));
 const result=await run.readArtifact(current.resultRef);
 report.readResult=result;
 assert.equal(result.value.newReadCount,1);
 assert.equal(saved.draftRef,beforeDraft);
 const returnedRef=current.resultRef,callsAfter=structuredClone(current.operationState.calls);
 saved=null;current=null;
 await mark('cold-product-advance-sends-identical-request-once-and-consumes-injected-source-read-normally');
 await product.closeDecisionWorkflows();product=null;
 product=await open();
 const cold=await product.openDecisionWorkflow({runId:id,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput});
 saved=await cold.inspect();current=saved.work.find(x=>x.id===workId);
 assert.equal(current.resultRef,returnedRef);assert.deepEqual(current.operationState.calls,callsAfter);
 assert.equal(current.failureHistory.at(-1).dispatch.costStatus,'unknown');
 assert.equal(saved.draftRef,beforeDraft);assert.equal(sends.length,2);
 for(const httpStatus of [400,401,403,429])assert.equal(isExplicitlyRecoverableProviderDispatchV1({...dispatch,rejection:{...dispatch.rejection,httpStatus}}),false);
 for(const httpStatus of [502,503,504])assert.equal(isExplicitlyRecoverableProviderDispatchV1({...dispatch,rejection:{...dispatch.rejection,httpStatus}}),true);
 assert.equal(isExplicitlyRecoverableProviderDispatchV1({...dispatch,rejection:{...dispatch.rejection,contextLengthExceeded:true}}),false);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
 await mark('cold-result-preserves-original-failure-no-second-send-original-D-unchanged');
 report.pass=true;
}catch(error){report.pass=false;report.error={code:error.code,message:error.message,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();}
await save();console.log(JSON.stringify({out,...report}));
