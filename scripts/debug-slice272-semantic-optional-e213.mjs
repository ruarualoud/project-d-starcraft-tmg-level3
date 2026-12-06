import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectRosterWorkOrderEditCommandV1 as map} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {prepareRosterOperationStepRepairV1 as prepare,projectRosterOperationStepFeedbackRecoveryV1 as recovery} from '../packages/roster-strategist/roster-operation-step-repair-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
const out=process.argv[2],root=process.cwd(),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id,artifact=ref=>read(source+'/artifacts/'+ref+'.json');
let report=await read(out+'/green.json').catch(()=>({checks:[],realProviderCalls:0,nativeCalls:0,injectedCalls:0}));
if(report.failure){(report.previousFailures??=[]).push(report.failure);delete report.failure;}
report.status='running';const save=()=>fs.writeFile(out+'/green.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,journey,captured,stop=true;
try{
 const originalBytes=await fs.readFile(source+'/workflow.json'),state=JSON.parse(originalBytes),originalHash=hash(originalBytes);
 const original=state.work.find(w=>w.id===c.target),request=await artifact(c.optional.requestRef),reply=await artifact(c.optional.replyRef);
 const latestRequest=await artifact(c.latest.requestRef),latestReply=await artifact(c.latest.replyRef);
 const selectedStep=reply.output.command.stepEdits.upsert[0].step;
 const selectedScene=request.promptNodes.find(n=>n.kind==='work_order_edit_command').savedSceneChoices.find(s=>s.sceneId===selectedStep.sceneSource.sceneId);
 assert(selectedScene);
 if(!report.checks.includes('typed-source-optionals-and-negative-cases')){
  const mapped=map({request,output:reply.output});assert.deepEqual(mapped.errors,[]);
  assert(mapped.projection.some(p=>p.rule==='source_optional_parameter_placeholders_v1'));
  const args=JSON.parse(mapped.output.workOrders[0].steps[0].argumentsJson);
  assert.deepEqual(args,{...selectedStep.parameters,stateRef:selectedScene.stateRef});
  for(const mutate of [s=>delete s.sceneSource,s=>delete s.parameters.actionSchedule[0].entrySegmentId,
    s=>s.parameters.actionSchedule[0].formationIntent.preferredAnchor='not-coordinates',s=>s.parameters.invented=1]){
   const invalid=structuredClone(reply.output);mutate(invalid.command.stepEdits.upsert[0].step);assert(map({request,output:invalid}).errors.length);
  }
  await fs.writeFile(out+'/decoded.json',JSON.stringify(mapped));await mark('typed-source-optionals-and-negative-cases');
 }
 if(!report.checks.includes('incremental-local-form-and-bounded-recovery')){
  const pending={...latestRequest,promptNodes:latestRequest.promptNodes.map(n=>n.kind==='local_contract_feedback'
   ?{...n,errors:original.operationState.correction.errors,originalOutput:latestReply.output,originalReplyRef:c.latest.replyRef}:n)};
  const next=prepare(pending);assert.equal(next.operationStepRepairState.mode,'patch');assert.equal(next.operationStepRepairState.targets.length,1);
  assert(!next.responseFormat.schema.properties.command.anyOf.some(v=>v.properties.kind.enum.includes('patch')));
  const proof=recovery({work:original,reply:latestReply,request:latestRequest});assert(proof);assert.equal(proof.additionalInvalidResultLimit,1);
  assert.equal(recovery({work:original,reply:latestReply,request:next}),null);
  assert.equal(recovery({work:{...original,operationState:{...original.operationState,pending:{phase:'provider_entered'}}},reply:latestReply,request:latestRequest}),null);
  await fs.writeFile(out+'/local-form.json',JSON.stringify(next));await fs.writeFile(out+'/recovery-proof.json',JSON.stringify(proof));
  await mark('incremental-local-form-and-bounded-recovery');
 }
 const workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id;
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n).catch(e=>{if(e.code!=='EEXIST')throw e;});};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
  await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
  await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
 }
 const env=await read(c.base+'/product-environment.json'),meta=await read(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json');
 const journeyDirectory=workspace+'/decision-product-journeys';await fs.mkdir(journeyDirectory+'/'+c.id,{recursive:true});
 if(!await fs.stat(journeyDirectory+'/'+c.id+'/journey.json').then(()=>true,()=>false))
  await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',journeyDirectory+'/'+c.id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e213-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e213'}),close:async()=>{},send:async()=>{
   assert.equal(report.injectedCalls,0);assert.equal(captured.operationStepRepairState.mode,'patch');
   const node=captured.promptNodes.find(n=>n.kind==='work_order_edit_command');
   const scene=node.savedSceneChoices.find(s=>JSON.stringify(s.stateRef)===JSON.stringify(selectedScene.stateRef));assert(scene);
   const output={publicReason:'OFFLINE fixture: explicitly choose the saved parent from the original semantic proposal and retain its schedule; no real model or reachability claim.',
    command:{kind:'repair_steps',repairs:{step1:{operation:selectedStep.operation,sceneSource:{kind:'saved_scene',sceneId:scene.sceneId},parameters:selectedStep.parameters}}}};
   await fs.writeFile(out+'/product/injected-reply.json',JSON.stringify(output));report.injectedCalls++;await save();
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},
    output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})});
 const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,
   onRequest:async r=>{captured=r;await fs.writeFile(out+'/product/actual-request.json',JSON.stringify(r));
    assert.equal(r.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId,c.target);assert.equal(r.operationStepRepairState.mode,'patch');},
   onReply:()=>{stop=true;},onTool:()=>{report.nativeCalls++;throw Error('E213 stops at the unchanged Native tool input');}});};
 await open();
 if(!report.checks.includes('product-autorecovery-and-local-reply-consumption')){
  journey=await createRosterDecisionProductJourneyV1({directory:journeyDirectory,liveAvailable:()=>true,
   openWorkflow:async()=>({...run,resumeRoleCorrection:async args=>{assert.equal(args.workId,c.target);
    const result=await run.resumeRoleCorrection(args);await journey.pause(c.id);return result;}})});
  await journey.start(c.id);await journey.close();journey=null;
  const queued=(await run.inspect()).work.find(w=>w.id===c.target);await fs.writeFile(out+'/product/queued.json',JSON.stringify(queued));
  assert.equal(queued.status,'ready');assert.deepEqual(queued.operationState.calls,original.operationState.calls);
  const saved=await read(out+'/product/consumed.json').catch(()=>null);
  if(!saved){stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:c.target});}finally{stop=true;}}
  const current=await run.inspect(),work=current.work.find(w=>w.id===c.target),result=await run.readArtifact(work.resultRef);
  await fs.writeFile(out+'/product/consumed.json',JSON.stringify({work,result}));
  assert.equal(work.status,'evidence_ready',JSON.stringify(work.operationState.correction??work.failure));
  assert.deepEqual(result.value.failedWorkOrders,[]);assert.deepEqual(work.operationState.calls.slice(0,original.operationState.calls.length),original.operationState.calls);
  assert.equal(work.operationState.calls.length,original.operationState.calls.length+1);
  assert.equal(current.draftRef,state.draftRef);await mark('product-autorecovery-and-local-reply-consumption');
 }
 if(!report.checks.includes('actual-tool-input-and-cold-recovery')){
  const before=await run.inspect(),tool=before.work.find(w=>w.id.startsWith(c.target+':order')&&w.role==='roster_workflow_tool'&&w.inputs.request.value.operation==='bounded_joint_temporal');
  assert(tool);await fs.writeFile(out+'/product/next-tool.json',JSON.stringify(tool));
  assert.deepEqual(tool.inputs.request.value.args,{...selectedStep.parameters,stateRef:selectedScene.stateRef});
  assert.equal(tool.status,'ready');report.toolId=tool.id;
  await product.closeDecisionWorkflows();await open();const cold=await run.inspect();
  for(const id of [c.target,tool.id])assert.deepEqual(cold.work.find(w=>w.id===id),before.work.find(w=>w.id===id));
  assert.equal(cold.draftRef,state.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
  assert.equal(report.nativeCalls,0);assert.equal(report.realProviderCalls,0);assert.equal(report.injectedCalls,1);
  await mark('actual-tool-input-and-cold-recovery');
 }
 report.status='passed';
}catch(e){report.status='failed';report.failure={code:e.code,message:e.message,stack:e.stack};process.exitCode=1;}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure}));}
