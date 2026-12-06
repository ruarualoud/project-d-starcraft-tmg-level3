import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createKimiCodeShadowDeliberationV1} from '../packages/roster-planning-workspace/kimi-code-shadow-deliberation-v1.mjs';
import {createRosterWorkflowProviderBoundaryV1} from '../packages/roster-planning-workspace/roster-workflow-provider-boundary-v1.mjs';
import {projectRosterProviderInstructionsV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const resumed=Boolean(process.argv[2]);
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-provider-handoff-e152-');
const report=resumed?JSON.parse(await fs.readFile(out+'/result.json','utf8')):{checks:[],realProviderCalls:0,nativeActions:0,originalWrites:0};
if(resumed){report.previousFailures=[...(report.previousFailures??[]),report.error];delete report.error;}
const kimiDirectory=out+(resumed?'/kimi-remainder':'/kimi');
const hash=v=>createHash('sha256').update(v).digest('hex');
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
const base=root+'build/slice272-product-generation-v645-SHfF8N';
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const workId='review-resolution:r30:decision',source=base+'/workspace/decision-workflows/'+id;
const workspace=out+'/workspace',dir=workspace+'/decision-workflows/'+id;
const handoff={providerKind:'kimi_code_cli_acp_shadow',modelVersion:'k3'};
let product,adapter;
try{
 let bytes=await fs.readFile(source+'/workflow.json'),originalHash=hash(bytes),state=JSON.parse(bytes);bytes=null;
 const work=state.work.find(x=>x.id===workId),op=work.operationState;
 assert.equal(work.failure.providerRejection.httpStatus,503);
 const pending=structuredClone(op.pending),calls=structuredClone(op.calls),dispatch=structuredClone(work.failure.providerDispatch);
 const request=JSON.parse(await fs.readFile(source+'/artifacts/'+pending.requestRef+'.json'));
 const beforeDraft=state.draftRef,otherWorks=state.work.filter(x=>x.id!==workId).map(x=>[x.id,hash(JSON.stringify(x))]);
 const coverage=request.promptNodes.find(x=>x.kind==='builder_menu_source_coverage');
 assert.equal(coverage.ruleSources.find(x=>x.evidenceNumber===47).recordKey,'tactical_cards:academy');
 const output={action:'read',publicReason:'E152 offline injected read of the existing Academy source; no strategic approval.',
  reads:[{evidenceNumber:47,pointer:'/rule'}],decisions:[],catalogueQueries:[]};
 const journey=JSON.parse(await fs.readFile(base+'/workspace/decision-product-journeys/'+id+'/journey.json'));
 if(!resumed){
 await fs.mkdir(dir+'/artifacts',{recursive:true});
 for(const name of await fs.readdir(source+'/artifacts'))
  if(/^[a-f0-9]{64}\.json$/u.test(name))await fs.symlink(source+'/artifacts/'+name,dir+'/artifacts/'+name);
 await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
 for(const name of await fs.readdir(base+'/workspace/laboratory-sources'))
  if(/^[a-f0-9]{64}\.json\.gz$/u.test(name))await fs.symlink(base+'/workspace/laboratory-sources/'+name,workspace+'/laboratory-sources/'+name);
 await fs.writeFile(dir+'/workflow.json',JSON.stringify(state));state=null;
 await fs.mkdir(workspace+'/decision-product-journeys/'+id,{recursive:true});
 await fs.writeFile(workspace+'/decision-product-journeys/'+id+'/journey.json',JSON.stringify(journey));
 }
 const env=JSON.parse(await fs.readFile(base+'/product-environment.json'));
 const open=factory=>createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,
  dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,
  deliberationFactory:factory});
 let run,retry;
 if(!resumed){
 product=await open();
 run=await product.openDecisionWorkflow({runId:id,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput});
 await run.retryProviderDispatch({workId,dispatch,allowUnknownCharge:true,authorizationId:'offline-e152-explicit-k3-handoff',
  providerHandoff:handoff,reason:'Offline reproduction of explicitly authorized provider handoff; keep original logical request and unknown fees.'});
 let saved=await run.inspect(),current=saved.work.find(x=>x.id===workId);
 assert.deepEqual(current.operationState.retryProviderDispatch.providerHandoff,handoff,
  'Explicit K3 target lost at same-product recovery boundary');
 assert.deepEqual(current.operationState.pending,pending);
 assert.deepEqual(current.operationState.calls,calls);
 assert.equal(current.failureHistory.at(-1).dispatch.costStatus,'unknown');
 assert.equal(saved.draftRef,beforeDraft);
 assert.deepEqual(saved.work.filter(x=>x.id!==workId).map(x=>[x.id,hash(JSON.stringify(x))]),otherWorks);
 retry=structuredClone(current.operationState.retryProviderDispatch);saved=null;current=null;run=null;
 await mark('same-product-authorizes-and-persists-explicit-target-with-original-request-failure-fees');
 await product.closeDecisionWorkflows();product=null;

 }else{const retained=JSON.parse(await fs.readFile(dir+'/workflow.json'));retry=structuredClone(retained.work.find(x=>x.id===workId).operationState.retryProviderDispatch);}
 let saved,current;
 // Fake external ACP, no model or network. Only external inference is injected.
 const executable=out+'/fake-kimi.mjs';
 await fs.writeFile(executable,'#!'+process.execPath+'\n'+await fs.readFile(root+'scripts/fixture-slice272-kimi-acp-e152.mjs','utf8'),{mode:0o700});
 await fs.writeFile(out+'/fake-output.json',JSON.stringify(output));
 adapter=await createKimiCodeShadowDeliberationV1({directory:kimiDirectory,executable,maxCalls:1,timeoutMs:10000,
  instructions:projectRosterProviderInstructionsV1({request,runKind:'teach-framework'})});
 const events=[];
 const boundary=await createRosterWorkflowProviderBoundaryV1({factory:adapter.factory,sessionId:id,runKind:'teach-framework',
  planHash:'unplanned',onEvent:e=>events.push(e)});
 if(!resumed){
 await assert.rejects(()=>boundary.retry(request,{...retry,providerHandoff:{...handoff,modelVersion:'wrong-model'}}),
  /PROVIDER_HANDOFF_TARGET_MISMATCH/);
 const bare=await adapter.factory.createForRun({sessionId:id,runKind:'teach-framework',planHash:'unplanned',retryDispatch:{...retry,providerHandoff:undefined}});
 await assert.rejects(()=>bare.deliberate(request),/KIMI_PROVIDER_HANDOFF_INVALID/);
 assert.equal(adapter.metadata().logicalCalls,0);
 }
 product=await open(adapter.factory);let stop=false;
 run=await product.openDecisionWorkflow({runId:id,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput,
  shouldStopReadQuery:()=>stop,onRequest:actual=>assert.deepEqual(actual,request),
  onReply:()=>{stop=true;},onEvent:e=>events.push(e),onTool:()=>{report.nativeActions++;assert.fail('Native forbidden');}});
 const ran=[];
 for(let step=0;step<2&&adapter.metadata().logicalCalls===0;step++){
  const advanced=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});ran.push(...advanced.ran);
  if(!adapter.metadata().logicalCalls)assert(advanced.ran.length>0&&advanced.ran.every(x=>x.status==='evidence_ready'),'Only deterministic parent housekeeping may precede the exact saved request');
 }
 report.advanced=ran.map(x=>({id:x.id,status:x.status,failure:x.failure?.code??null}));
 saved=await run.inspect();current=saved.work.find(x=>x.id===workId);
 assert.equal(current.status,'needs_model_choice',JSON.stringify(current.failure));
 assert.equal(current.operationState.pending,null);assert.equal(current.operationState.retryProviderDispatch,undefined);
 assert.deepEqual(current.operationState.calls.slice(0,-1),calls);
 assert.equal(current.operationState.calls.length,calls.length+1);
 const read=await run.readArtifact(current.resultRef);assert.equal(read.value.newReadCount,1);
 const sent=events.filter(e=>e.type==='provider_dispatch').at(-1).dispatch;
 assert.equal(sent.status,'completed');assert.equal(sent.retryOfRequestId,dispatch.requestId);
 assert.equal(sent.providerHandoff.previousRequestBodyHash,dispatch.requestBodyHash);
 assert.equal(sent.providerHandoff.originalCostStatus,'unknown');
 assert.equal(sent.providerHandoff.wireBodyPreserved,false);
 assert.notEqual(sent.requestBodyHash,dispatch.requestBodyHash);
 assert.equal(sent.contextHash,dispatch.contextHash);assert.deepEqual(sent.outputContractRef,dispatch.outputContractRef);
 const promptRows=(await fs.readFile(kimiDirectory+'/fake-prompts.jsonl','utf8')).trim().split('\n').map(JSON.parse);
 assert.equal(promptRows.length,1);assert.equal(adapter.metadata().logicalCalls,1);
 const payload=JSON.parse(promptRows[0].prompt[0].text);
 assert.deepEqual(payload.input,JSON.parse(JSON.stringify({promptPack:request.promptPack,promptNodes:request.promptNodes,userMessage:request.userMessage,responseContract:request.responseContract})));
 assert.deepEqual(payload.outputJsonSchema,request.responseFormat.schema);
 report.savedResultRef=current.resultRef;report.dispatch=sent;report.injectedCalls=1;
 const afterCalls=structuredClone(current.operationState.calls),resultRef=current.resultRef;saved=null;current=null;run=null;
 await mark('actual-kimi-adapter-injected-acp-reply-consumed-by-product-with-same-logical-input-and-distinct-wire');
 await product.closeDecisionWorkflows();product=null;await adapter.close();adapter=null;
 product=await open();
 run=await product.openDecisionWorkflow({runId:id,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput});
 saved=await run.inspect();current=saved.work.find(x=>x.id===workId);
 assert.equal(current.resultRef,resultRef);assert.deepEqual(current.operationState.calls,afterCalls);
 assert.equal(current.failureHistory.at(-1).dispatch.costStatus,'unknown');
 assert.deepEqual(current.operationState.calls.slice(0,-1),calls);
 assert.equal(saved.draftRef,beforeDraft);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
 await mark('cold-product-retains-return-and-old-unknown-fee-with-original-D-byte-identical');
 report.pass=true;
}catch(error){report.pass=false;report.error={code:error.code,message:error.message,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await adapter?.close();}
await save();console.log(JSON.stringify({out,...report}));
