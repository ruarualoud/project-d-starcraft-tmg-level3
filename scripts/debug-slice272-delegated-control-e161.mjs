// Concrete E158 control-field duplication. No real model/Native calls.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
import {projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),mode=process.argv[2];
assert(['red','green','remainder','finish'].includes(mode));
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3',base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek';
const source=base+'/workspace/decision-workflows/'+id;
const original=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/'+id;
const workId='product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:order-repair0:order-repair0:order-repair0:order0:current-scene:input-repair';
const out=['remainder','finish'].includes(mode)?process.argv[3]:await fs.mkdtemp(root+'/build/slice272-delegated-control-e161-');
assert(out?.startsWith(root+'/build/slice272-delegated-control-e161-'));
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const report={mode,status:'running',out,checks:[],injectedCalls:0,realProviderCalls:0,nativeCalls:0,originalWrites:0};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
await fs.writeFile(root+'/build/e161-current.json',JSON.stringify({out,mode,pid:process.pid},null,2));
let product,secure,run,captured,stop=true;
try{
 if(mode==='finish'){
  const previous=await read(out+'/result.json');assert.equal(previous.checks.length,3);assert.equal(previous.injectedCalls,3);
  await fs.writeFile(out+'/prior-source-confirmation-assertion.json',JSON.stringify(previous,null,2));
  report.checks=previous.checks;report.injectedCalls=previous.injectedCalls;report.reusedPassedChecks=true;
  report.negativeEvidence=previous.negativeEvidence;
  const saved=await read(out+'/repair-work.json'),handoff=await read(out+'/repair-result.json');
  assert.equal(handoff.value.status,'evidence_reads_pending_recheck');assert.equal(saved.operationState.correction,null);
  const retained=saved.operationState.workOrderEditPreparation;assert(retained);
  const workspace=out+'/repair-valid',target=workId+':order-repair0';
  const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
  const sourceHash=hash(await fs.readFile(source+'/workflow.json')),originalHash=hash(await fs.readFile(original+'/workflow.json'));
  secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e161-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
   readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
   createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
   createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e161-finish'}),close:async()=>{},send:async()=>{
    assert.equal(report.injectedCalls,3);assert.equal(captured.promptNodes.find(n=>n.kind==='work_order_edit_command').delegatedControlVersion,1);
    assert.deepEqual(captured.strategyRepairState.preparation.order.steps,retained.order.steps);
    const output={publicReason:'Offline explicit confirmation after the saved source-return boundary; parameters unchanged.',command:{kind:'confirm'}};
    await fs.writeFile(out+'/repair-confirm-request.json',JSON.stringify(captured));report.injectedCalls++;
    return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
   }})});
  async function openTail(){
   product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
   run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,
    onRequest:r=>{captured=r;},onReply:()=>{stop=true;},onTool:()=>{report.nativeCalls++;assert.fail('No Native call authorized');}});
  }
  await openTail();stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});stop=true;
  const state=await run.inspect(),work=state.work.find(w=>w.id===target),result=await run.readArtifact(work.resultRef);
  await fs.writeFile(out+'/repair-confirm-work.json',JSON.stringify(work,null,2));await fs.writeFile(out+'/repair-confirm-result.json',JSON.stringify(result,null,2));
  assert.equal(work.status,'evidence_ready',JSON.stringify(work.operationState?.correction??work.failure));
  assert.equal(result.value.failedWorkOrders.length,0,JSON.stringify(result.value.failedWorkOrders.map(f=>f.error)));
  const jobs=state.work.filter(w=>w.id.startsWith(target+':order')&&w.id!==target),tool=jobs.filter(w=>w.role==='roster_workflow_tool');
  assert.equal(tool.length,1);assert.equal(tool[0].inputs.request.value.comparisonBinding.stage,'prerequisite');
  assert.equal(tool[0].inputs.request.value.comparisonBinding.arm,'current');
  assert.deepEqual(tool[0].inputs.request.value.comparisonBinding.observationStepIds,[]);
  assert(jobs.some(w=>w.role==='roster_workflow_fact_summary'&&w.status==='waiting_dependency'));
  await mark('repair-same-product-derived-prerequisite-compiled-without-model-identity');
  await product.closeDecisionWorkflows();product=null;await openTail();const cold=await run.inspect();
  assert.deepEqual(cold.work.filter(w=>w.id.startsWith(target+':order')&&w.id!==target),jobs);
  assert.equal(cold.draftRef,state.draftRef);assert.equal(cold.events.length,state.events.length);
  assert.equal(hash(await fs.readFile(source+'/workflow.json')),sourceHash);assert.equal(hash(await fs.readFile(original+'/workflow.json')),originalHash);
  assert.equal(report.nativeCalls,0);assert.equal(report.injectedCalls,4);
  await mark('repair-cold-recovery-preserves-parent-queue');report.status='passed';
 }else{
 if(mode==='remainder'){
  const prior=await read(out+'/result.json');
  assert.equal(prior.checks.length,1);assert.equal(prior.injectedCalls,1);
  await fs.writeFile(out+'/prior-missing-state-fixture.json',JSON.stringify(prior,null,2));
  report.checks=prior.checks;report.injectedCalls=prior.injectedCalls;report.reusedPassedChecks=true;
  const rejected=await read(out+'/method-result.json');
  assert.equal(rejected.value.failedWorkOrders.length,1);
  assert.equal(rejected.value.failedWorkOrders[0].error.code,'ROSTER_COMPARISON_SCENE_SOURCE_REQUIRED');
  assert.equal(rejected.value.failedWorkOrders[0].error.dispatchOutcome,'not_dispatched');
  report.negativeEvidence='Recorded reply omits parent state; control inheritance does not fill a strategic scene choice or waive the refusal.';
 }
 const prior=await read(source+'/artifacts/46a449e14da76ded6de752c7dc327b560698e5d181e9100139a0ed8418cd76ba.json');
 const priorReply=await read(source+'/artifacts/988b0286e59ef0b14efd094f3f233b0b1f47a5528c199833dca6ce0c9a6425bb.json');
 const raw={...prior,responseFormat:prior.strategyRepairState.originalResponseFormat,
  promptNodes:prior.promptNodes.filter(n=>n.kind!=='experiment_operation_command')};delete raw.strategyRepairState;
 const prepared=prepareRosterExperimentOperationCommandV1(raw);
 const submitSchema=prepared.responseFormat.schema.properties.command.anyOf.find(s=>s.properties.kind.enum.includes('submit_work_orders'));
 if(mode!=='remainder'){
 assert(!Object.hasOwn(submitSchema.properties.workOrders.items.properties,'experimentScope'),'Delegated local methods must not ask the model to retype fixed experimentScope');
 assert.equal(mode,'green','RED unexpectedly passed');
 }
 const output=structuredClone(priorReply.output);delete output.command.workOrders[0].experimentScope;
 if(mode!=='remainder'){
 const projected=projectRosterExperimentOperationCommandV1({request:prepared,output});
 assert.deepEqual(projected.errors,[]);assert.equal(projected.output.workOrders[0].experimentScope.comparisonBinding,null);
 assert.deepEqual(projected.output.workOrders[0].steps,priorReply.output.command.workOrders[0].steps.map(({kind,...s})=>s));
 const foreign=structuredClone(output);foreign.command.workOrders[0].experimentScope={kind:'invented'};
 assert(projectRosterExperimentOperationCommandV1({request:prepared,output:foreign}).errors.length);
 const rootRequest={...raw,promptNodes:raw.promptNodes.filter(n=>n.kind!=='pending_operation_choice_contract')};
 const rootPrepared=prepareRosterExperimentOperationCommandV1(rootRequest);
 const rootSubmit=rootPrepared.responseFormat.schema.properties.command.anyOf.find(s=>s.properties.kind.enum.includes('submit_work_orders'));
 assert(Object.hasOwn(rootSubmit.properties.workOrders.items.properties,'experimentScope'));
 assert(!prior.promptNodes.some(n=>n.delegatedControlVersion));
 await mark('delegated-wire-owned-fields-removed-with-root-and-legacy-boundaries');
 }
 // Positive fixture explicitly selects the EXISTING Native state. This is a
 // labelled injected model choice, never a source mutation or production default.
 const stateRef=prior.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.failedObservation.value.stateRef;
 const explicitState=step=>({...step,argumentsJson:JSON.stringify({...JSON.parse(step.argumentsJson),stateRef})});
 output.command.workOrders[0].steps=output.command.workOrders[0].steps.map(explicitState);
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 const sourceHash=hash(await fs.readFile(source+'/workflow.json')),originalHash=hash(await fs.readFile(original+'/workflow.json'));
 async function cloneWorkspace(from,name,labFrom){
  const workspace=out+'/'+name,isolated=workspace+'/decision-workflows/'+id;
  await fs.mkdir(isolated+'/artifacts',{recursive:true});
  const names=(await fs.readdir(from+'/artifacts')).filter(n=>/^[a-f0-9]{64}\.json$/.test(n));
  for(let i=0;i<names.length;i+=128)await Promise.all(names.slice(i,i+128).map(n=>fs.symlink(from+'/artifacts/'+n,isolated+'/artifacts/'+n)));
  await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
  for(const n of await fs.readdir(labFrom))if(/^[a-f0-9]{64}\.json\.gz$/.test(n))await fs.symlink(labFrom+'/'+n,workspace+'/laboratory-sources/'+n);
  await fs.copyFile(from+'/workflow.json',isolated+'/workflow.json');return workspace;
 }
 let lane;
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e161-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e161'}),close:async()=>{},send:async()=>{
   assert(report.injectedCalls<3);const n=captured.promptNodes.find(n=>n.kind===(lane==='method'?'experiment_operation_command':'work_order_edit_command'));
   assert.equal(n.delegatedControlVersion,1);
   let wire=output;
   if(lane==='repair'){
    const retained={publicReason:'Offline resubmission keeps parameters unchanged; it does not repair their missing parent state.',command:{kind:'resubmit'}};
    const p=projectRosterWorkOrderEditCommandV1({request:captured,output:retained});assert.deepEqual(p.errors,[]);
    assert.equal(p.output.workOrders[0].experimentScope.comparisonBinding,null);
    assert.deepEqual(p.output.workOrders[0].steps,captured.strategyRepairState.failedOrder.steps);
    const variant=captured.responseFormat.schema.properties.command.anyOf.find(v=>v.properties.kind.enum.includes('patch'));
    const fields=Object.fromEntries(Object.keys(variant.properties).map(k=>[k,['reads','catalogueQueries'].includes(k)?[]:null]));
    wire={publicReason:'Offline positive fixture explicitly selects the recorded Native state; Host retains control metadata.',command:{...fields,kind:'patch',stepEdits:{
     upsert:captured.strategyRepairState.failedOrder.steps.map(step=>({step:explicitState(step),beforeStepId:null})),remove:[]}}};
   }
   await fs.writeFile(out+'/'+lane+'-request.json',JSON.stringify(captured));await fs.writeFile(out+'/'+lane+'-reply.json',JSON.stringify(wire));
   report.injectedCalls++;
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(wire))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(wire)}]}]}};
  }})});
 async function open(workspace){
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,
   onRequest:r=>{captured=r;},onReply:()=>{stop=true;},onTool:()=>{report.nativeCalls++;assert.fail('No Native call authorized');}});
 }
 for(const name of ['method','repair']){
  lane=name;
  const repairBase=root+'/build/slice272-contract-delivery-e160-GnmK1w/workspace';
  const from=name==='method'?source:repairBase+'/decision-workflows/'+id;
  const workspace=await cloneWorkspace(from,name+'-valid',name==='method'?base+'/workspace/laboratory-sources':repairBase+'/laboratory-sources');
  await open(workspace);const target=name==='method'?workId:workId+':order-repair0';
  stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});stop=true;
  const state=await run.inspect(),work=state.work.find(w=>w.id===target),result=await run.readArtifact(work.resultRef);
  await fs.writeFile(out+'/'+name+'-work.json',JSON.stringify(work,null,2));await fs.writeFile(out+'/'+name+'-result.json',JSON.stringify(result,null,2));
  assert.equal(work.status,'evidence_ready',JSON.stringify(work.operationState?.correction??work.failure));
  assert.equal(result.value.failedWorkOrders.length,0,JSON.stringify(result.value.failedWorkOrders.map(f=>f.error)));
  const jobs=state.work.filter(w=>w.id.startsWith(target+':order')&&w.id!==target);
  const tools=jobs.filter(w=>w.role==='roster_workflow_tool');assert.equal(tools.length,1);
  const binding=tools[0].inputs.request.value.comparisonBinding;
  assert.equal(binding.arm,'current');assert.equal(binding.stage,'prerequisite');assert.deepEqual(binding.observationStepIds,[]);
  assert.equal(binding.sourceApproved,false);
  assert(jobs.some(w=>w.role==='roster_workflow_fact_summary'&&w.status==='waiting_dependency'));
  await mark(name+'-same-product-derived-prerequisite-compiled-without-model-identity');
  await product.closeDecisionWorkflows();product=null;await open(workspace);
  const cold=await run.inspect();assert.deepEqual(cold.work.filter(w=>w.id.startsWith(target+':order')&&w.id!==target),jobs);
  assert.equal(cold.draftRef,state.draftRef);assert.equal(cold.events.length,state.events.length);
  await product.closeDecisionWorkflows();product=null;await mark(name+'-cold-recovery-preserves-parent-queue');
 }
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),sourceHash);assert.equal(hash(await fs.readFile(original+'/workflow.json')),originalHash);
 assert.equal(report.nativeCalls,0);assert.equal(report.injectedCalls,mode==='remainder'?3:2);report.status='passed';
 }
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message.slice(0,8000),stack:error.stack?.split('\n').slice(0,4)};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify(report));}
