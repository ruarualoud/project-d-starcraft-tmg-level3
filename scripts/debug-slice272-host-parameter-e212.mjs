import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectRosterExperimentOperationCommandV1 as map} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
import {projectRosterUnissuedReadRoleRecoveryV1 as recovery} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as wireValidate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const out=process.argv[2],root=process.cwd(),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const report=await read(out+'/green.json').catch(()=>({checks:[],providerCalls:0,toolCalls:0}));
if(report.failure){(report.previousFailures??=[]).push(report.failure);delete report.failure;}report.status='running';
const save=()=>fs.writeFile(out+'/green.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,stop=true,captured;
try{
 const sourceBytes=await fs.readFile(source+'/workflow.json'),state=JSON.parse(sourceBytes),originalHash=hash(sourceBytes);
 const original=state.work.find(w=>w.id===c.target),latest=original.operationState.calls.at(-1);
 const artifact=ref=>read(source+'/artifacts/'+ref+'.json');
 if(!report.checks.includes('real-first-and-repair-intake')){
  const outputs=[];
  for(const call of c.calls){const [request,reply]=await Promise.all([artifact(call.requestRef),artifact(call.replyRef)]);
   const mapped=map({request,output:reply.output});assert.deepEqual(mapped.errors,[]);assert.equal(mapped.output.action,'finish');
   assert.equal(mapped.output.workOrders.length,1);const step=mapped.output.workOrders[0].steps[0];
   assert.equal(step.operation,'map_deployment');outputs.push(mapped);
  }
  assert.deepEqual(outputs[0].output.workOrders,outputs[1].output.workOrders);
  assert(outputs[0].projection.some(p=>p.rule==='inactive_operation_parameters_v1'));
  const first=await artifact(c.calls[0].requestRef),reply=await artifact(c.calls[0].replyRef),invalid=structuredClone(reply.output);
  invalid.command.workOrders[0].steps[0].parameters={invented:1};assert(map({request:first,output:invalid}).errors.length);
  const missing=structuredClone(reply.output);delete missing.command.workOrders[0].steps[0].contextSource;
  assert(map({request:first,output:missing}).errors.length);
  const repair=await artifact(latest.requestRef),answer=await artifact(latest.replyRef);
  assert.throws(()=>wireValidate(repair.operationStepRepairState.internalSchema,answer.output),/too large/);
  await fs.writeFile(out+'/decoded.json',JSON.stringify(outputs,null,2));await mark('real-first-and-repair-intake');
 }
 if(!report.checks.includes('durable-reply-recovery-and-negative-cases')){
  const proof=await recovery({state,work:original,readArtifact:artifact});assert.equal(proof?.replyRef,latest.replyRef);
  const pending=structuredClone(original);pending.operationState.pending={phase:'provider_entered',requestRef:latest.requestRef};
  assert.equal(await recovery({state,work:pending,readArtifact:artifact}),null);
  const consumed=structuredClone(state);consumed.events.push({type:'result_saved',workId:c.target,providerReplyRef:latest.replyRef,
   resultRef:original.resultRef,sequence:Math.max(...state.events.map(e=>e.sequence))+1});
  assert.equal(await recovery({state:consumed,work:original,readArtifact:artifact}),null);
  const repeated=structuredClone(original);repeated.interruptionRecoveries=[...(repeated.interruptionRecoveries??[]),proof];
  assert.equal(await recovery({state,work:repeated,readArtifact:artifact}),null);
  const mismatched=async ref=>{const value=await artifact(ref);if(ref===latest.replyRef)value.receipt.contextHash='b'.repeat(64);return value;};
  assert.equal(await recovery({state,work:original,readArtifact:mismatched}),null);
  await fs.writeFile(out+'/recovery-proof.json',JSON.stringify(proof,null,2));await mark('durable-reply-recovery-and-negative-cases');
 }
 const workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id;
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n).catch(e=>{if(e.code!=='EEXIST')throw e;});};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
  await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
  await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
 }
 const env=await read(c.base+'/product-environment.json'),meta=await read(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e212-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e212'}),close:async()=>{},send:async()=>{
   assert.equal(captured?.promptNodes.find(n=>n.kind==='workflow_role_assignment')?.workId,c.target);
   assert.equal(report.injectedCalls??0,0);
   assert(captured.promptNodes.find(n=>n.kind==='experiment_operation_command')?.allowedCommands.includes('submit_retained_work_orders'));
   const prior=await artifact(latest.replyRef),output={publicReason:'OFFLINE confirmation fixture: accept the exact retained map read after receiving its source contract; no strategic change or real model claim.',
    unresolvedQuestions:prior.output.unresolvedQuestions,command:{kind:'submit_retained_work_orders'}};
   await fs.writeFile(out+'/product/injected-confirmation.json',JSON.stringify(output));report.injectedCalls=1;await save();
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},
    output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})});
 const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,
   onRequest:async request=>{captured=request;const assigned=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    if(assigned.workId===c.target){await fs.writeFile(out+'/product/confirmation-request.json',JSON.stringify(request));return;}
    await fs.writeFile(out+'/product/consumer-request.json',JSON.stringify(request));stop=true;throw Object.assign(Error('E212_CAPTURED_CONSUMER'),{dispatchOutcome:'not_dispatched'});},
   onReply:()=>{stop=true;},
   onTool:async value=>{assert.equal(value.operation,'map_deployment');report.toolCalls++;stop=true;await fs.writeFile(out+'/product/tool.json',JSON.stringify(value));}});};
 const advance=async()=>{stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:c.target});}finally{stop=true;}return run.inspect();};
 await open();
 if(!report.checks.includes('product-autorecovery-consumes-saved-repair')){
  const queued=await read(out+'/product/queued.json').catch(()=>null)??(await run.inspect()).work.find(w=>w.id===c.target);await fs.writeFile(out+'/product/queued.json',JSON.stringify(queued));
  assert.equal(queued.operationState.revalidateReplyRef,latest.replyRef);assert.deepEqual(queued.operationState.calls,original.operationState.calls);
  let saved=await read(out+'/product/consumed.json').catch(()=>null);
  if(!saved){const s=await advance(),w=s.work.find(w=>w.id===c.target);saved={work:w,result:await run.readArtifact(w.resultRef)};}
  const {work:w,result}=saved;
  await fs.writeFile(out+'/product/consumed.json',JSON.stringify({work:w,result}));
  assert.equal(w.status,'needs_model_choice');assert.equal(result.value.status,'evidence_reads_pending_recheck');assert.equal(result.value.originalReplyRef,latest.replyRef);
  assert.equal(w.operationState.correction,null);assert(w.operationState.evidenceDelivery.reads.length>0);
  assert.deepEqual(w.operationState.calls,original.operationState.calls);assert(w.failureHistory.some(h=>h.failure.code==='Provider output schema is too large'));
  await mark('product-autorecovery-consumes-saved-repair');
 }
 if(!report.checks.includes('retained-confirmation-to-map-tool')){
  const s=await advance(),w=s.work.find(w=>w.id===c.target),result=await run.readArtifact(w.resultRef);
  await fs.writeFile(out+'/product/confirmed.json',JSON.stringify({work:w,result}));
  assert.equal(w.status,'evidence_ready',JSON.stringify({status:w.status,failure:w.failure,result}));assert.deepEqual(result.value.failedWorkOrders,[]);
  assert.deepEqual(w.operationState.calls.slice(0,original.operationState.calls.length),original.operationState.calls);
  const tool=s.work.find(w=>w.id.startsWith(c.target+':order')&&w.role==='roster_workflow_tool'&&w.inputs.request.value.operation==='map_deployment');
  assert(tool);report.toolId=tool.id;captured=null;await mark('retained-confirmation-to-map-tool');
 }
 if(!report.checks.includes('actual-map-query-and-consumer')){
  let s=await run.inspect(),tool=s.work.find(w=>w.id===report.toolId);
  if(tool.status!=='evidence_ready'){s=await advance();tool=s.work.find(w=>w.id===report.toolId);}
  const measured=await run.readArtifact(tool.resultRef);await fs.writeFile(out+'/product/measured.json',JSON.stringify(measured));
  assert.equal(tool.status,'evidence_ready',JSON.stringify(measured));report.toolResultRef=tool.resultRef;
  if(!captured)try{await advance();}catch(e){if(!String(e.message).includes('E212_CAPTURED_CONSUMER'))throw e;}
  captured??=await read(out+'/product/consumer-request.json');
  const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(assignment.role,'roster_workflow_fact_summary');assert(assignment.workId.startsWith(c.target+':order'));
  assert(JSON.stringify(assignment.inputs).includes('deploymentGeometry'));report.consumerId=assignment.workId;
  await mark('actual-map-query-and-consumer');
 }
 if(!report.checks.includes('cold-product-retains-values-costs-and-history')){
  const before=await run.inspect();await fs.writeFile(out+'/product/before-cold.json',JSON.stringify({draftRef:before.draftRef,
   work:before.work.filter(w=>[c.target,report.toolId,report.consumerId].includes(w.id))}));
  stop=true;await product.closeDecisionWorkflows();await open();const after=await run.inspect();
  for(const id of [c.target,report.toolId])assert.deepEqual(after.work.find(w=>w.id===id),before.work.find(w=>w.id===id));
  const prior=before.work.find(w=>w.id===report.consumerId),consumer=after.work.find(w=>w.id===report.consumerId);
  assert.equal(consumer.status,'ready');assert.equal(consumer.operationState.pending,null);
  assert.deepEqual(consumer.inputs,prior.inputs);assert.deepEqual(consumer.operationState.calls,prior.operationState.calls);
  assert.equal(after.draftRef,state.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
  assert.equal(report.providerCalls,0);assert.equal(report.toolCalls,1);await mark('cold-product-retains-values-costs-and-history');
 }
 report.status='passed';
}catch(e){report.status='failed';report.failure={code:e.code,message:e.message,stack:e.stack};process.exitCode=1;}
finally{stop=true;await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure}));}
