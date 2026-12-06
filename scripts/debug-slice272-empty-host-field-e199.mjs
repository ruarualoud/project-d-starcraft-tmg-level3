import fs from 'node:fs/promises';
import {projectRosterWorkOrderEditCommandV1,projectRosterEmptyCandidateRecoveryV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=process.cwd(),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3',out=process.argv[2];
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek',source=base+'/workspace/decision-workflows/'+id,workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
let plan; const target='product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:order-repair0:order-repair1';
let report=await read(out+'/result.json').catch(()=>({status:'running',checks:[],realProviderCalls:0,nativeCalls:0}));
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)),mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,stop=true;
try{
 const nativeState=await read(source+'/workflow.json'),nativeWork=nativeState.work.find(w=>w.id===target),last=nativeWork.operationState.calls.at(-1);
 const request=await read(source+'/artifacts/'+last.requestRef+'.json'),reply=await read(source+'/artifacts/'+last.replyRef+'.json');
 if(!report.checks.includes('original-paid-reply-compiles')){
  const mapped=projectRosterWorkOrderEditCommandV1({request,output:reply.output});
  assert.deepEqual(mapped.errors,[],'original paid reply must compile without rewriting semantic values');
  assert(mapped.output?.workOrders?.length===1);
  assert.equal(mapped.output.workOrders[0].steps.find(s=>s.stepId==='alternative-candidate').operation,'candidate_context');
  assert.equal(reply.output.command.stepEdits.upsert[0].step.argumentsJson,'');
  const conflict=structuredClone(reply.output);conflict.command.stepEdits.upsert[0].step.argumentsJson='{"candidateInput":{"units":[]}}';
  assert(projectRosterWorkOrderEditCommandV1({request,output:conflict}).errors.length>0,'nonempty competing candidate rejected');
  report.sourceRequestRef=last.requestRef;report.sourceReplyRef=last.replyRef;report.projection=mapped.projection;
  await mark('original-paid-reply-compiles');
 }
 plan=await projectRosterEmptyCandidateRecoveryV1({state:nativeState,work:nativeWork,readArtifact:ref=>read(source+'/artifacts/'+ref+'.json')});
 assert(plan,'new paid reply can recover independently of a previous recovered reply');assert.equal(plan.replyRef,last.replyRef);
 const marked=structuredClone(nativeWork);marked.candidateEmptyFieldRecoveryHistory.push(plan);
 assert.equal(await projectRosterEmptyCandidateRecoveryV1({state:nativeState,work:marked,readArtifact:ref=>read(source+'/artifacts/'+ref+'.json')}),null,'same paid reply cannot recover twice');
 const originalHash=hash(await fs.readFile(source+'/workflow.json'));
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n).catch(e=>{if(e.code!=='EEXIST')throw e;});};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');await link(base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');}
 const env=await read(base+'/product-environment.json'),journey=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e199-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e199'}),close:async()=>{},send:async()=>{throw Error('UNEXPECTED_NEW_PROVIDER_REQUEST');}})});
 const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:()=>{throw Error('UNEXPECTED_NEW_REQUEST');},onTool:()=>{throw Error('UNEXPECTED_NATIVE_QUERY');}});};
 await open();let state=await run.inspect();
 if(!report.checks.includes('saved-reply-revalidation-queued')){
  const before=state.work.find(w=>w.id===target);assert.equal(before.status,'needs_repair');
  report.originalCalls=structuredClone(before.operationState.calls);report.originalFailure=structuredClone(before.failure);report.originalDraft=state.draftRef;
  await run.revalidateRoleReply({workId:target,reason:plan.instruction});
  const after=(await run.inspect()).work.find(w=>w.id===target);
  assert.equal(after.operationState.revalidateReplyRef,plan.replyRef);assert.deepEqual(after.operationState.calls,report.originalCalls);
  assert.deepEqual(after.candidateEmptyFieldRecoveryHistory.at(-1).failure,report.originalFailure);
  await mark('saved-reply-revalidation-queued');
 }
 if(!report.checks.includes('paid-method-consumed-without-model')){
  const already=(await run.inspect()).work.find(w=>w.id===target);
  const stored=already.resultRef?await run.readArtifact(already.resultRef):null;
  // A prior assertion failure may occur AFTER successful consumption. Resume
  // from that actual stored boundary; never consume the paid reply twice.
  if(stored?.value?.originalReplyRef!==plan.replyRef){
   stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});}finally{stop=true;}
  }
  state=await run.inspect();const work=state.work.find(w=>w.id===target);await fs.writeFile(out+'/work-result.json',JSON.stringify(work));
  assert.equal(work.failure,null,JSON.stringify(work.failure));assert.deepEqual(work.operationState.calls,report.originalCalls);assert.equal(work.operationState.pending,null);
  const result=await run.readArtifact(work.resultRef);await fs.writeFile(out+'/result-artifact.json',JSON.stringify(result));
  assert.equal(result.value.originalReplyRef,plan.replyRef);
  if(result.value.status==='evidence_reads_pending_recheck'){
   assert.equal(work.operationState.workOrderEditPreparation?.sourceReplyRef,plan.replyRef);
   assert.equal(work.operationState.workOrderEditPreparation.approved,false);
   report.outcome='source_confirmation_required';
  }else{
   assert.equal(work.status,'evidence_ready');assert.equal(result.value.failedWorkOrders.length,0);assert.equal(result.value.workOrders.length,1);
   const children=state.work.filter(w=>w.id.startsWith(target+':order'));assert(children.length);report.childIds=children.map(w=>w.id);report.outcome='method_compiled';
  }
  report.workResultRef=work.resultRef;await mark('paid-method-consumed-without-model');
 }
 if(!report.checks.includes('cold-restore-keeps-history-and-next-step')){
  const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
  for(const workId of [target,...(report.childIds??[])])assert.deepEqual(cold.work.find(w=>w.id===workId),before.work.find(w=>w.id===workId));
  assert.equal(cold.draftRef,report.originalDraft);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);await mark('cold-restore-keeps-history-and-next-step');
 }
 report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message,stack:error.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,outcome:report.outcome,failure:report.failure?.message}));}
