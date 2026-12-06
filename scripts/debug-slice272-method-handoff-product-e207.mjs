import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
const root=process.cwd(),out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const hash=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),fixture=await read(out+'/semantic-fixture.json');
const source=c.base+'/workspace/decision-workflows/'+c.id,workspace=out+'/product/workspace';
const isolated=workspace+'/decision-workflows/'+c.id;
let report=await read(out+'/product.json').catch(()=>({checks:[],realProviderCalls:0,nativeCalls:0,injectedCalls:0}));
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
report.status='running';
const save=()=>fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,journey,stop=true,captured;
try{
 const originalHash=hash(await fs.readFile(source+'/workflow.json'));
 const state=await read(source+'/workflow.json'),original=state.work.find(w=>w.id===c.target);
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n).catch(e=>{if(e.code!=='EEXIST')throw e;});};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
  await link(source+'/artifacts',isolated+'/artifacts');
  await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
  await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
  await fs.mkdir(workspace+'/decision-product-journeys/'+c.id,{recursive:true});
  await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',workspace+'/decision-product-journeys/'+c.id+'/journey.json');
 }
 const env=await read(c.base+'/product-environment.json');
 const meta=await read(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({
  profile:{providerProfileId:'e207-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e207'}),close:async()=>{},send:async()=>{
   assert(report.injectedCalls<2,'Only original step repair and explicit retained-proposal confirmation are injected.');
   assert.equal(captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId,c.target);
   let output;
   if(captured.operationStepRepairState){
    const choices=captured.promptNodes.find(n=>n.kind==='experiment_operation_command').savedSceneChoices;
    const selected=choices.find(s=>s.stateRef.stateHash===c.sceneStateHash);assert(selected,'Actual successor request must expose the completed same-study scene.');
    report.selectedStateRef=selected.stateRef;
    output={publicReason:'OFFLINE explicit original semantic choices; no strategic approval.',unresolvedQuestions:fixture.unresolvedQuestions,
     command:{kind:'repair_steps',repairs:{step1:{operation:'spatial',sceneSource:{kind:'saved_scene',sceneId:selected.sceneId},parameters:fixture.parameters}}}};
   }else{
    const schema=captured.responseFormat.schema.properties.command;
    assert((schema.anyOf??[schema]).some(s=>s.properties.kind.enum.includes('submit_retained_work_orders')),'Only a real retained-proposal confirmation may follow the source read.');
    output={publicReason:'OFFLINE confirm the previously compiled proposal after actual saved-source delivery.',unresolvedQuestions:fixture.unresolvedQuestions,command:{kind:'submit_retained_work_orders'}};
   }
   await fs.writeFile(out+'/product/request-'+report.injectedCalls+'.json',JSON.stringify(captured));
   await fs.writeFile(out+'/product/reply-'+report.injectedCalls+'.json',JSON.stringify(output));
   report.injectedCalls++;await save();
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})
 });
 const open=async()=>{
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,
   onRequest:r=>{captured=r;},onReply:()=>{stop=true;},onTool:()=>{report.nativeCalls++;throw Error('UNEXPECTED_NATIVE');}});
 };
 const advance=async()=>{stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:c.target});}finally{stop=true;}return run.inspect();};
 await open();
 if(!report.checks.includes('outer-product-authorizes-precise-repair')){
  journey=await createRosterDecisionProductJourneyV1({directory:workspace+'/decision-product-journeys',liveAvailable:()=>true,
   openWorkflow:async()=>({...run,resumeRoleCorrection:async args=>{assert.equal(args.workId,c.target);const result=await run.resumeRoleCorrection(args);await journey.pause(c.id);return result;}})});
  await journey.start(c.id);await journey.close();journey=null;
  const queued=(await run.inspect()).work.find(w=>w.id===c.target);
  await fs.writeFile(out+'/product/queued-work.json',JSON.stringify(queued));
  assert.deepEqual(queued.operationState.calls,original.operationState.calls);
  assert(!queued.operationState.pending);assert.equal(queued.status,'ready');
  await mark('outer-product-authorizes-precise-repair');
 }
 if(!report.checks.includes('actual-request-parameters-to-successor-tool')){
  let after=await run.inspect(),work=after.work.find(w=>w.id===c.target),result;
  if(work.status!=='evidence_ready'){
   after=await advance();work=after.work.find(w=>w.id===c.target);result=work.resultRef?await run.readArtifact(work.resultRef):null;
   await fs.writeFile(out+'/product/first-consumption.json',JSON.stringify({work,result}));
   if(result?.value?.status==='evidence_reads_pending_recheck'){
    after=await advance();work=after.work.find(w=>w.id===c.target);result=work.resultRef?await run.readArtifact(work.resultRef):null;
   }
  }else result=await run.readArtifact(work.resultRef);
  await fs.writeFile(out+'/product/consumption.json',JSON.stringify({work,result}));
  assert.equal(work.status,'evidence_ready',JSON.stringify(work.operationState?.correction??work.failure));
  assert.equal(result.value.failedWorkOrders.length,0,JSON.stringify(result.value.failedWorkOrders));
  const tools=after.work.filter(w=>w.id.startsWith(c.target+':order')&&w.role==='roster_workflow_tool');
  const tool=tools.find(w=>w.inputs.request.value.operation==='spatial'&&w.inputs.request.value.args.queryKind==='ranged_activation_probability');
  assert(tool);await fs.writeFile(out+'/product/next-tool.json',JSON.stringify(tool));
  const args=tool.inputs.request.value.args;assert.deepEqual(args.stateRef,report.selectedStateRef);
  assert.deepEqual(args.queryArguments.steps,fixture.parameters.shots.map(({profileKey,targetUnitId})=>({profileKey,parameters:{targetUnitId}})));
  assert.equal(args.queryArguments.sampleCount,fixture.parameters.sampleCount);assert.equal(args.queryArguments.seed,fixture.parameters.seed);
  assert.deepEqual(args.queryArguments.casualtyPolicy,{kind:'ordered_model_ids',byTarget:Object.fromEntries(fixture.parameters.casualtyPreferences.map(p=>[p.targetUnitId,p.modelIds]))});
  const parents=after.work.filter(w=>w.id.startsWith(c.target+':order')&&w.role==='roster_workflow_fact_summary');assert(parents.length);
  assert(parents.every(w=>w.status==='waiting_dependency'));
  report.successorIds=[...tools,...parents].map(w=>w.id);
  assert.deepEqual(work.operationState.calls.slice(0,original.operationState.calls.length),original.operationState.calls);
  assert.equal(after.draftRef,state.draftRef);
  await mark('actual-request-parameters-to-successor-tool');
 }
 if(!report.checks.includes('cold-recovery-and-original-preserved')){
  const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
  for(const id of [c.target,...report.successorIds])assert.deepEqual(cold.work.find(w=>w.id===id),before.work.find(w=>w.id===id));
  assert.equal(cold.draftRef,before.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
  assert.equal(report.realProviderCalls,0);assert.equal(report.nativeCalls,0);
  await mark('cold-recovery-and-original-preserved');
 }
 report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,injectedCalls:report.injectedCalls,failure:report.failure}));}
