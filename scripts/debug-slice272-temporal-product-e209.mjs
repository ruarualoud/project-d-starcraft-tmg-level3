import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {prepareRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
const out=process.argv[2],consume=process.argv.includes('--consume-selected-entry'),root=process.cwd(),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),workspace=out+'/product/workspace',path=workspace+'/decision-workflows/'+c.id+'/workflow.json';
const before=await read(path),parent=before.work.find(w=>w.id===c.target),repair=before.work.find(w=>w.id===c.target+':order-repair0');
assert.equal(parent.status,'evidence_ready');assert.equal(repair.inputs.task.value.error.code,'PREGAME_JOINT_TEMPORAL_INPUT_INVALID');
const originalPath=c.base+'/workspace/decision-workflows/'+c.id+'/workflow.json',originalHash=hash(await fs.readFile(originalPath));
const dest=out+'/temporal-interface/product.json';
let report=await read(dest).catch(()=>({status:'running',checks:[],realProviderCalls:0,nativeCalls:0}));
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const save=()=>fs.writeFile(dest,JSON.stringify(report,null,2));const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,captured,selectedEntry,stop=true;
try{
 if(!report.checks.includes('first-submit-schema-exposes-semantic-entry')){
  const old=await read(c.base+'/workspace/decision-workflows/'+c.id+'/artifacts/'+c.requests.at(-1)+'.json');
  const request={...old,responseFormat:old.strategyRepairState.originalResponseFormat,strategyRepairState:undefined,promptNodes:old.promptNodes.filter(n=>n.kind!=='experiment_operation_command')};
  const first=prepareRosterExperimentOperationCommandV1(request);assert(first);
  const variants=first.responseFormat.schema.properties.command.anyOf;
  const orders=variants.find(v=>v.properties.kind.enum.includes('submit_work_orders')).properties.workOrders;
  const joint=orders.items.properties.steps.items.anyOf.find(v=>v.properties.operation.enum.includes('bounded_joint_temporal'));
  assert(joint.properties.parameters);assert(!joint.properties.argumentsJson);assert(!joint.properties.kind);
  const deploy=joint.properties.parameters.properties.actionSchedule.items.anyOf.find(v=>v.properties.actionType.enum.includes('deploy'));
  assert(deploy.required.includes('entrySegmentId'));
  await fs.writeFile(out+'/temporal-interface/first-submit-request.json',JSON.stringify(first));await mark('first-submit-schema-exposes-semantic-entry');
 }
 const env=await read(c.base+'/product-environment.json'),meta=await read(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e209-temporal-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e209-temporal'}),close:async()=>{},send:async()=>{
  if(!consume||!selectedEntry||(report.injectedCalls??0)!==0){report.unexpectedProviderAttempts=(report.unexpectedProviderAttempts??0)+1;throw Error('Unexpected Provider attempt');}
  const node=captured.promptNodes.find(n=>n.kind==='tool_parameter_command');assert.equal(node.operation,'bounded_joint_temporal');
  const output={publicReason:'OFFLINE fixture explicitly selects the current product map entry for each retained deployment. This is not a real model decision or a route witness.',command:{kind:'supply_parameters',values:Object.fromEntries(Object.keys(node.parameters).map(k=>[k,selectedEntry]))}};
  await fs.writeFile(out+'/temporal-interface/product-injected-reply.json',JSON.stringify(output));report.injectedCalls=1;await save();
  return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
 }})});
 const open=async()=>{
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:async request=>{captured=request;stop=!consume;await fs.writeFile(out+'/temporal-interface/product-repair-request.json',JSON.stringify(request));},onReply:()=>{stop=true;},onTool:()=>{report.nativeCalls++;throw Error('Unexpected Native execution');}});
 };
 await open();
 if(!report.checks.includes('saved-compile-failure-to-actual-three-choice-request')){
  const saved=await read(out+'/temporal-interface/product-repair-request.json').catch(()=>null);
  if(saved)captured=saved;
  else {stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:repair.id});}finally{stop=true;}}
  assert(captured,'Actual repair request must be prepared');
  const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');assert.equal(assignment.workId,repair.id);
  const node=captured.promptNodes.find(n=>n.kind==='tool_parameter_command');assert.equal(node.operation,'bounded_joint_temporal');
  assert.equal(Object.keys(node.parameters).length,3);
  assert.deepEqual(captured.strategyRepairState.failedOrder,repair.inputs.task.value.failedOrder);
  assert(captured.promptNodes.some(n=>n.kind==='evidence_catalogue_search'));
  assert.deepEqual(captured.responseFormat.schema.properties.command.anyOf.find(v=>v.properties.kind.enum.includes('supply_parameters')).properties.values.required,['deploymentEntry1','deploymentEntry2','deploymentEntry3']);
  assert.equal(report.unexpectedProviderAttempts??0,0);
  const after=await run.inspect();await fs.writeFile(out+'/temporal-interface/product-after.json',JSON.stringify({work:after.work.find(w=>w.id===repair.id),parent:after.work.find(w=>w.id===c.target),draftRef:after.draftRef}));
  assert.deepEqual(after.work.find(w=>w.id===c.target),parent);
  assert.deepEqual(after.work.find(w=>w.id===repair.id).operationState?.calls??[],repair.operationState?.calls??[]);
  assert.equal(after.draftRef,before.draftRef);await mark('saved-compile-failure-to-actual-three-choice-request');
 }
 if(!report.checks.includes('prepared-handoff-cold-recovery-and-original-preserved')){
  const saved=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
  for(const id of [c.target,repair.id])assert.deepEqual(cold.work.find(w=>w.id===id),saved.work.find(w=>w.id===id));
  assert.equal(hash(await fs.readFile(originalPath)),originalHash);assert.equal(cold.draftRef,before.draftRef);
  assert.equal(report.nativeCalls,0);assert.equal(report.realProviderCalls,0);await mark('prepared-handoff-cold-recovery-and-original-preserved');
 }
 if(consume&&!report.checks.includes('selected-entry-consumed-to-unchanged-schedule-tool')){
  const map=product.mapEvidencePort.deploymentGeometry({queryId:'e209-offline-source-selection'});
  await fs.writeFile(out+'/temporal-interface/current-product-deployment.json',JSON.stringify(map));
  assert.equal(map.resultStatus,'certified_deployment_geometry');
  const entries=map.deploymentGeometry.entryEdgesByPlayer.player1.segments;
  assert.equal(entries.length,1,'Fixture must explicitly select a real entry, not invent a policy across options.');selectedEntry=entries[0].segmentId;
  const existing=await run.inspect(),oldWork=existing.work.find(w=>w.id===repair.id);
  if(oldWork.status!=='evidence_ready'){stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:repair.id});}finally{stop=true;}}
  const after=await run.inspect(),work=after.work.find(w=>w.id===repair.id),result=work.resultRef?await run.readArtifact(work.resultRef):null;
  await fs.writeFile(out+'/temporal-interface/selected-consumption.json',JSON.stringify({work,result}));
  assert.equal(work.status,'evidence_ready',JSON.stringify(work.failure??work.operationState?.correction));
  assert.equal(result.value.failedWorkOrders.length,0,JSON.stringify(result.value.failedWorkOrders));
  const tool=after.work.find(w=>w.id.startsWith(repair.id+':order')&&w.role==='roster_workflow_tool'&&w.inputs.request.value.operation==='bounded_joint_temporal');assert(tool);
  const originalArgs=JSON.parse(repair.inputs.task.value.failedOrder.steps[0].argumentsJson),expected=structuredClone(originalArgs);
  for(const s of expected.actionSchedule)if(s.actionType==='deploy')s.entrySegmentId=selectedEntry;
  assert.deepEqual(tool.inputs.request.value.args,expected);assert.equal(after.draftRef,before.draftRef);
  await fs.writeFile(out+'/temporal-interface/selected-next-tool.json',JSON.stringify(tool));report.selectedToolId=tool.id;
  await mark('selected-entry-consumed-to-unchanged-schedule-tool');
 }
 if(consume&&!report.checks.includes('selected-successor-cold-recovery')){
  const saved=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
  for(const id of [c.target,repair.id,report.selectedToolId])assert.deepEqual(cold.work.find(w=>w.id===id),saved.work.find(w=>w.id===id));
  assert.equal(hash(await fs.readFile(originalPath)),originalHash);assert.equal(report.nativeCalls,0);await mark('selected-successor-cold-recovery');
 }
 report.status='passed';
}catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;}
finally{stop=true;await product?.closeDecisionWorkflows();await secure?.close();await save();}
console.log(JSON.stringify(report));
