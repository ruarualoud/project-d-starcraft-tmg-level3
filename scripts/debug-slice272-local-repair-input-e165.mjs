// Reproduce E158 DS34: a delegated four-parameter repair receives whole-army
// facts twice and hundreds of unrelated historical references.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {focusRosterWorkflowCorrectionRequestV1,rosterLocalRepairDeliveryV1} from '../packages/roster-strategist/roster-workflow-correction-context-v1.mjs';
import {projectRosterEvidencePathNavigationV1} from '../packages/roster-strategist/roster-evidence-path-navigation-v1.mjs';
import {rosterRequestCitationErrorsV1} from '../packages/roster-strategist/roster-source-citation-delivery-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {rosterSavedSceneChoicesV1} from '../packages/roster-strategist/roster-saved-scene-choice-v1.mjs';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const pair=root+'/build/slice272-provider-convergence-e158-zB9Dje';
const source=pair+'/deepseek/workspace/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const hash=b=>createHash('sha256').update(b).digest('hex');
const resuming=process.argv[3]??null;
const out=resuming??await fs.mkdtemp(root+'/build/slice272-local-repair-input-e165-');
const report=resuming?await read(out+'/result.json'):{mode:process.argv[2],status:'running',out,checks:[],realProviderCalls:0,nativeMeasurements:0,injectedCalls:0};
if(resuming){await fs.writeFile(out+'/before-remainder-result.json',JSON.stringify(report,null,2));report.previousFailure=report.failure;delete report.failure;report.status='running_remainder';}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,captured,stop=true,respond;
async function productLane(lane){
 const base=pair+'/'+lane,src=base+'/workspace/decision-workflows/'+id;
 const laneReport=await read(base+'/report.json');assert.equal(laneReport.status,'closed');
 const originalHash=hash(await fs.readFile(src+'/workflow.json'));
 const workspace=out+'/'+lane,isolated=workspace+'/decision-workflows/'+id;
 const exists=await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false);
 if(!exists){
 await fs.mkdir(isolated+'/artifacts',{recursive:true});
 const names=(await fs.readdir(src+'/artifacts')).filter(n=>/^[a-f0-9]{64}\.json$/.test(n));
 for(let i=0;i<names.length;i+=128)await Promise.all(names.slice(i,i+128).map(n=>fs.symlink(src+'/artifacts/'+n,isolated+'/artifacts/'+n)));
 await fs.copyFile(src+'/workflow.json',isolated+'/workflow.json');
 await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
 for(const n of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/.test(n))
  await fs.symlink(base+'/workspace/laboratory-sources/'+n,workspace+'/laboratory-sources/'+n);
 }
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 const target=laneReport.turns.at(-1).workId;
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e165-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e165'}),close:async()=>{},send:async()=>{
   const output=await respond(captured),i=report.injectedCalls++;
   await fs.writeFile(out+`/${lane}-step-${i}-request.json`,JSON.stringify(captured));
   await fs.writeFile(out+`/${lane}-step-${i}-reply.json`,JSON.stringify(output));
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})});
 async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,
   onRequest:r=>{captured=r;},onReply:()=>{stop=true;},onTool:()=>{throw Error('E165 must never execute Native');}});}
 await open();
 const advance=async()=>{stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});}finally{stop=true;}
  const state=await run.inspect(),work=state.work.find(w=>w.id===target),result=work.resultRef?await run.readArtifact(work.resultRef):null;
  await fs.writeFile(out+'/'+lane+'-last-work.json',JSON.stringify(work));
  await fs.writeFile(out+'/'+lane+'-last-result.json',JSON.stringify(result));return {state,work,result};};
 const cold=async()=>{await product.closeDecisionWorkflows();product=null;await open();return run.inspect();};
 const close=async()=>{await product.closeDecisionWorkflows();product=null;await secure.close();secure=null;assert.equal(hash(await fs.readFile(src+'/workflow.json')),originalHash);};
 return {advance,cold,close,target,src};
}
try{
 if(!resuming){
 const original=await read(source+'/artifacts/3e58c01832d0405b403b538c4f891e22d868b7252d3dc32b083225867fc9447b.json');
 const before=JSON.stringify(original),directory=original.roleCommunication.evidenceNumbers;
 let background;
 const publishContext=async(value,meta)=>{
  background=structuredClone(value);const artifactRef=hash(JSON.stringify(value));
  await fs.writeFile(out+'/'+artifactRef+'.json',JSON.stringify(value));
  return {id:'role-context:offline-e165:'+artifactRef,evidenceNumber:Math.max(...directory.map(e=>e.number))+1,artifactRef,...meta};
 };
 const focused=await focusRosterWorkflowCorrectionRequestV1({request:original,directory,publishContext});
 const marker=focused.request.promptNodes.find(n=>n.kind==='work_order_repair_context');
 assert(marker,'Concrete DS34 delegated repair must use the same local repair projection as a retained work-order editor');
 assert.equal(report.mode,'green','RED unexpectedly passed');
 assert(!focused.request.promptNodes.some(n=>n.kind==='authoritative_decision_facts'),'Global fact packet must be on demand');
 const assignment=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 const a=assignment(focused.request),old=assignment(original);
 for(const key of ['localObligation','authoritativeDecisionFacts','completedInquiryDecision0']){
  assert.equal(a.inputs[key].bodyOmitted,true);assert.equal(a.inputs[key].status,undefined);
  assert.deepEqual(background.inputs[key],old.inputs[key]);
 }
 for(const key of ['task','failedObservation','comparisonPurpose','currentArmyIdentity'])assert.deepEqual(a.inputs[key],old.inputs[key]);
 for(const kind of ['pending_operation_choice_contract','exact_read_results','delegated_scene_identities','experiment_operation_command'])
  assert.deepEqual(focused.request.promptNodes.find(n=>n.kind===kind),original.promptNodes.find(n=>n.kind===kind));
 assert.deepEqual(focused.request.responseFormat,original.responseFormat);
 assert.equal(JSON.stringify(original),before);
 const unrelated={...original,promptNodes:original.promptNodes.filter(n=>n.kind!=='pending_operation_choice_contract')};
 const noDelegation=await focusRosterWorkflowCorrectionRequestV1({request:unrelated,directory,publishContext});
 assert(!noDelegation.request.promptNodes.some(n=>n.kind==='work_order_repair_context'),'No inferred delegation for a root design');
 report.projection={beforeCharacters:before.length,afterCharacters:JSON.stringify(focused.request).length,
  oldPromptCharacters:JSON.stringify(original.promptNodes).length,newPromptCharacters:JSON.stringify(focused.request.promptNodes).length};
 await fs.writeFile(out+'/projected-request.json',JSON.stringify(focused.request));
 await mark('real-request-local-scope-original-data-and-nondelegated-boundary');
 const delivery=rosterLocalRepairDeliveryV1({request:focused.request});
 const hidden=old.inputs.completedInquiryDecision0;
 assert.equal(hidden.status,'read');
 const entry=directory.find(e=>e.id===hidden.evidenceId);assert(entry);
 const errors=await rosterRequestCitationErrorsV1({request:focused.request,directory,findings:[{evidenceNumbers:[entry.number]}],
  readArtifact:ref=>read(source+'/artifacts/'+ref+'.json'),deliveredReads:delivery.reads,assignmentInputs:delivery.inputs});
 assert(errors.some(e=>e.code==='evidence_not_read'&&e.number===entry.number),'Deferring a source must not grant new read qualification');
 const historical=rosterLocalRepairDeliveryV1({request:focused.request,previousDeliveredReads:[hidden]});
 assert(historical.reads.includes(hidden),'Actual completed delivery remains usable');
 const failureBody=await read(source+'/artifacts/4bcb1d0394a59f49ad09823333ce6ef8af4ded427a27853b4d16e8ec977df4fe.json');
 const originalFailure=JSON.stringify(failureBody),failurePointer='/receipt/queryReceipt/repairContext/partialResult/failures';
 const navigation=projectRosterEvidencePathNavigationV1(failureBody,'/receipt/queryReceipt/result/failures');
 assert(navigation.candidatePointers.includes(failurePointer));assert.equal(navigation.bodyRead,false);
 assert.equal(JSON.stringify(failureBody),originalFailure);
 await mark('deferred-source-read-qualification-and-null-result-navigation');
 }
 const failureBody=await read(source+'/artifacts/4bcb1d0394a59f49ad09823333ce6ef8af4ded427a27853b4d16e8ec977df4fe.json');
 const failurePointer='/receipt/queryReceipt/repairContext/partialResult/failures';
 const ds=await productLane('deepseek');
 let selectedBackground,selectedFailures;
 if(!resuming){
 respond=async request=>{
  const marker=request.promptNodes.find(n=>n.kind==='work_order_repair_context');assert.equal(marker?.version,2);
  const inputs=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
  selectedBackground={evidenceNumber:inputs.localObligation.evidenceNumber,pointer:inputs.localObligation.pointer};
  selectedFailures={evidenceNumber:2784,pointer:failurePointer};
  return {publicReason:'OFFLINE E165: explicitly retrieve the original deferred assignment and actual partial failure, without a measurement or strategic conclusion.',unresolvedQuestions:[],
   command:{kind:'read',reads:[selectedBackground,selectedFailures],catalogueQueries:[]}};
 };
 const readStep=await ds.advance();assert.equal(readStep.result?.value?.status,'reads_completed');
 // A read does not resolve the rejected conclusion. Its original correction
 // must remain until the author actually replaces that conclusion/method.
 await ds.cold();
 }else{
  const previous=await read(out+'/deepseek-step-0-reply.json');
  [selectedBackground,selectedFailures]=previous.command.reads;
  assert.equal((await read(out+'/deepseek-last-result.json')).value.status,'reads_completed');
 }
 const good=(await read(pair+'/deepseek/turn-36-result.json')).value.workOrders[0];
 respond=async request=>{
  const rows=request.promptNodes.filter(n=>n.kind==='exact_read_results').flatMap(rosterExactReadRowsV1);
  assert(rows.some(r=>r.evidenceNumber===selectedBackground.evidenceNumber&&r.pointer.startsWith(selectedBackground.pointer)&&r.status==='read'));
  const failures=rows.find(r=>r.evidenceNumber===selectedFailures.evidenceNumber&&r.pointer===failurePointer&&r.status==='read');assert(failures);
  assert.deepEqual(failures.value,failureBody.receipt.queryReceipt.repairContext.partialResult.failures);
  const {experimentScope,...order}=structuredClone(good),args=JSON.parse(order.steps[0].argumentsJson);
  const scene=rosterSavedSceneChoicesV1(request).find(s=>s.stateRef.stateHash===args.stateRef.stateHash);assert(scene);
  delete args.stateRef;order.orderId+='-offline-e165';
  order.steps[0]={...order.steps[0],kind:'spatial_query',sceneSource:{kind:'saved_scene',sceneId:scene.sceneId},argumentsJson:JSON.stringify(args)};
  return {publicReason:'OFFLINE E165 compilation-only replay of the saved parameter-correct method. This does not establish execution legality or strategy.',unresolvedQuestions:[],command:{kind:'submit_work_orders',workOrders:[order]}};
 };
 let state=await ds.advance();
 if(state.result?.value?.status==='evidence_reads_pending_recheck'){await ds.cold();state=await ds.advance();}
 assert.equal(state.work.status,'evidence_ready',JSON.stringify(state.work.operationState?.correction??state.work.failure));
 assert.equal(state.result.value.failedWorkOrders.length,0,JSON.stringify(state.result.value.failedWorkOrders));
 const jobs=state.state.work.filter(w=>w.repairFor===state.work.repairOf);assert.equal(jobs.filter(w=>w.status==='ready').length,1);
 const restored=await ds.cold();assert.deepEqual(restored.work.filter(w=>w.repairFor===state.work.repairOf),jobs);
 assert.equal(restored.draftRef,state.state.draftRef);await ds.close();
 await mark('same-product-deferred-read-author-compile-parent-queue-and-cold-recovery');
 const k3=await productLane('kimi');
 respond=async request=>{
  assert(request.promptNodes.some(n=>n.kind==='work_order_repair_context'));
  assert(request.promptNodes.some(n=>n.kind==='evidence_delivery_handoff'));
  assert(request.responseFormat.schema.properties.command.anyOf.some(v=>v.properties.kind.enum.includes('confirm')));
  return {publicReason:'OFFLINE E165: confirm the retained already-paid patch after its actual source return; no rewrite of the proposal.',command:{kind:'confirm'}};
 };
 const k=await k3.advance();assert.equal(k.work.status,'evidence_ready',JSON.stringify(k.work.operationState?.correction??k.work.failure));
 assert.equal(k.result.value.failedWorkOrders.length,0,JSON.stringify(k.result.value.failedWorkOrders));
 const kc=await k3.cold();assert.deepEqual(kc.work.find(w=>w.id===k3.target),k.work);assert.equal(kc.draftRef,k.state.draftRef);
 await k3.close();await mark('same-product-retained-kimi-proposal-confirmation-and-cold-recovery');
 report.status='passed';
}catch(e){report.status='failed';report.failure={code:e.code??null,message:e.message,stack:e.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();await fs.writeFile(root+'/build/e165-engineering-current.json',JSON.stringify({out,pid:process.pid},null,2));console.log(JSON.stringify(report));}
