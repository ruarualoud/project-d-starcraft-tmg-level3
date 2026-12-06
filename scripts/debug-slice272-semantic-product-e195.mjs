import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=process.cwd(),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek',source=base+'/workspace/decision-workflows/'+id;
const out=process.argv[2],workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
let report=await read(out+'/result.json').catch(()=>({out,status:'running',checks:[],realProviderCalls:0,injectedCalls:0,nativeQueries:0}));
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)),mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,stop=true,captured;
try{
 const originalHash=hash(await fs.readFile(source+'/workflow.json'));
 const checkpoint=await read(root+'/build/e194-compiled-checkpoint.json');
 const parentId=checkpoint.edit.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId,target=parentId+':offline-e195';
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n).catch(e=>{if(e.code!=='EEXIST')throw e;});};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
  await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
  await link(base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
 }
 const env=await read(base+'/product-environment.json'),journey=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e195-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e195'}),close:async()=>{},send:async()=>{
   assert(report.injectedCalls<3,'one retained fixture error, then one proposal and source confirmation');
   assert.equal(captured.promptNodes.find(n=>n.kind==='work_order_edit_command')?.semanticParameterVersion,2);
   const output=structuredClone(checkpoint.authored);
   output.command.stepEdits.upsert.splice(1,0,{step:{stepId:'map-prerequisite',operation:'map_summary',kind:'map_summary_parameters',contextSource:{kind:'formal_draft'},guards:[],publicReason:'OFFLINE: read exact frozen map for source transport verification only.'},beforeStepId:'alternative-candidate'});
   output.publicReason='OFFLINE injected values from saved DS method. No new model strategy or source approval.';
   await fs.writeFile(out+'/request-'+report.injectedCalls+'.json',JSON.stringify(captured));
   await fs.writeFile(out+'/reply-'+report.injectedCalls+'.json',JSON.stringify(output));report.injectedCalls++;await save();
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})});
 const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:id,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=r;},onReply:()=>{stop=true;},onTool:value=>{assert.equal(value.operation,'map_summary');report.nativeQueries++;stop=true;}});};
 const advance=async()=>{stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});}finally{stop=true;}return run.inspect();};
 await open();let state=await run.inspect();
 if(!state.work.some(w=>w.id===target)){
  const actual=state.work.find(w=>w.id===parentId);assert(actual);
  const copy=Object.fromEntries(['role','bindings','repairOf','repairGeneration','inputs'].filter(k=>actual[k]!==undefined).map(k=>[k,structuredClone(actual[k])]));
  await run.enqueue([{...copy,id:target}]);
 }
 if(!report.checks.includes('product-compiled-semantic-values')){
  state=await advance();let work=state.work.find(w=>w.id===target),result=work.resultRef?await run.readArtifact(work.resultRef):null;
  await fs.writeFile(out+'/step-result.json',JSON.stringify({work,result}));
  if(result?.value?.status==='evidence_reads_pending_recheck'){state=await advance();work=state.work.find(w=>w.id===target);result=await run.readArtifact(work.resultRef);await fs.writeFile(out+'/step-result.json',JSON.stringify({work,result}));}
  assert.equal(work.status,'evidence_ready',JSON.stringify(work.operationState?.correction??work.failure));
  assert.equal(result.value.failedWorkOrders.length,0,JSON.stringify(result.value.failedWorkOrders));
  const tools=state.work.filter(w=>w.id.startsWith(target+':order')&&w.role==='roster_workflow_tool');
  const map=tools.find(w=>w.inputs.request.value.operation==='map_summary');assert(map);report.mapId=map.id;
  assert.deepEqual(map.inputs.request.value.args,{});
  const schemaEntry=captured.promptNodes.find(n=>n.kind==='work_order_edit_command');assert.equal(schemaEntry.semanticParameterVersion,2);
  report.toolIds=tools.map(w=>w.id);

  const parents=state.work.filter(w=>w.id.startsWith(target+':order')&&w.role==='roster_workflow_fact_summary');assert(parents.length);
  assert(parents.every(p=>p.status==='waiting_dependency'));report.parentIds=parents.map(p=>p.id);
  await mark('product-compiled-semantic-values');
 }
 if(!report.checks.includes('map-receipt-through-product')){
  stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:report.mapId});}finally{stop=true;}
  const state=await run.inspect(),map=state.work.find(w=>w.id===report.mapId);
  await fs.writeFile(out+'/map-state.json',JSON.stringify(map));
  assert.equal(map.status,'evidence_ready');const result=await run.readArtifact(map.resultRef);
  await fs.writeFile(out+'/map-result.json',JSON.stringify(result));
  assert.equal(result.kind,'tool_receipt');assert.equal(result.value.operation,'map_summary');assert(result.value.receipt);assert.notEqual(result.value.status,'returned_to_model');
  report.mapResultRef=map.resultRef;await mark('map-receipt-through-product');
 }
 if(!report.checks.includes('cold-store-and-parent-dependencies-retained')){
  const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
  for(const workId of [target,...report.toolIds,...report.parentIds])assert.deepEqual(cold.work.find(w=>w.id===workId),before.work.find(w=>w.id===workId));
  assert.equal(cold.draftRef,before.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);assert.equal(report.nativeQueries,1);
  await mark('cold-store-and-parent-dependencies-retained');
 }
 report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message,stack:error.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,injectedCalls:report.injectedCalls,failure:report.failure?.message}));}
