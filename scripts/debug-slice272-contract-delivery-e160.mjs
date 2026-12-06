// E158 turn 7: exact children were delivered, but E157 required their parent.
// Only the recorded defect is exercised; no real Provider or Native execution.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {rosterUnreadMethodContractsV1} from '../packages/roster-strategist/roster-method-tool-contract-v1.mjs';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),mode=process.argv[2];
assert(['red','green','remainder'].includes(mode));
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek';
const source=base+'/workspace/decision-workflows/'+id;
const original=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/'+id;
const out=mode==='remainder'?process.argv[3]:await fs.mkdtemp(root+'/build/slice272-contract-delivery-e160-');
assert(out?.startsWith(root+'/build/slice272-contract-delivery-e160-'));
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const report={mode,status:'running',out,checks:[],injectedCalls:0,realProviderCalls:0,nativeCalls:0,originalWrites:0};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
await fs.writeFile(root+'/build/e160-current.json',JSON.stringify({out,mode,pid:process.pid},null,2));
let product,secure,run,captured,stop=true;
try{
 if(mode==='remainder'){
  const prior=await read(out+'/result.json');
  assert.equal(prior.injectedCalls,1);assert.equal(prior.checks.length,2);
  await fs.writeFile(out+'/prior-product-assertion-failure.json',JSON.stringify(prior,null,2));
  report.checks=prior.checks;report.injectedCalls=prior.injectedCalls;
  report.reusedPassedChecks=true;
  const savedWork=await read(out+'/after-work.json'),result=await read(out+'/after-result.json');
  assert.equal(savedWork.status,'evidence_ready');assert.equal(savedWork.operationState.correction,null);
  assert.equal(result.value.workOrders.length,0);assert.equal(result.value.failedWorkOrders.length,1);
  const failure=result.value.failedWorkOrders[0];
  assert.equal(failure.error.code,'ROSTER_COMPARISON_BINDING_INVALID');
  assert.equal(failure.error.detail.reason,'delegated_prerequisite_identity_conflict');
  assert.equal(failure.error.detail.expected.stage,'prerequisite');
  assert.equal(failure.error.detail.actual.stage,'effect_endpoint');
  assert.equal(failure.error.dispatchOutcome,'not_dispatched');
  const workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
  const before=await read(isolated+'/workflow.json');
  const children=before.work.filter(w=>w.id.startsWith(savedWork.id+':'));
  assert.equal(children.length,1);assert.equal(children[0].role,'roster_workflow_experiment_planner');
  assert.equal(children[0].status,'ready');
  await mark('same-product-false-read-block-cleared-real-binding-conflict-delegated');
  const sourceHash=hash(await fs.readFile(source+'/workflow.json'));
  const originalHash=hash(await fs.readFile(original+'/workflow.json'));
  const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,
   mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,
   deliberationFactory:async()=>{assert.fail('No additional injected or real Provider in cold-only remainder');}});
  run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,
   shouldStopReadQuery:()=>true});
  const cold=await run.inspect();
  assert.deepEqual(cold.work.filter(w=>w.id.startsWith(savedWork.id)),before.work.filter(w=>w.id.startsWith(savedWork.id)));
  assert.equal(cold.draftRef,before.draftRef);assert.equal(cold.events.length,before.events.length);
  assert.equal(hash(await fs.readFile(source+'/workflow.json')),sourceHash);
  assert.equal(hash(await fs.readFile(original+'/workflow.json')),originalHash);
  report.boundary='Interface delivery fixed; actual saved reply still has a distinct prerequisite/endpoint binding error, correctly rejected and delegated. No successful experiment or strategy claimed.';
  await mark('cold-failure-handoff-and-original-checkpoints-unchanged');report.status='passed';
 }else{
 const sourceBytes=await fs.readFile(source+'/workflow.json'),state=JSON.parse(sourceBytes);
 const originalHash=hash(await fs.readFile(original+'/workflow.json'));
 const recorded=await read(base+'/report.json'),turn=recorded.turns.find(t=>t.index===7),workId=turn.workId;
 const request=await read(source+'/artifacts/'+turn.after.lastCall.requestRef+'.json');
 const reply=await read(source+'/artifacts/'+turn.after.lastCall.replyRef+'.json');
 const policy=request.promptNodes.find(n=>n.kind==='method_operation_contract_delivery_policy');
 const entry=state.evidence.find(e=>e.id===policy.currentEvidenceId);
 const descriptor=await read(source+'/artifacts/'+entry.artifactRef+'.json');
 const toolSource={id:entry.id,number:policy.currentEvidenceNumber};
 const rows=request.promptNodes.filter(n=>n.kind==='exact_read_results').flatMap(rosterExactReadRowsV1);
 const orders=reply.output.command.workOrders;
 const check=reads=>rosterUnreadMethodContractsV1({orders,descriptor,toolSource,isRead:row=>reads.some(r=>
  r.status==='read'&&r.evidenceId===row.evidenceId&&(!r.pointer||r.pointer===row.pointer||row.pointer.startsWith(r.pointer+'/')))});
 const errors=check(rows);
 await fs.writeFile(out+'/recorded-reproduction.json',JSON.stringify({requestRef:turn.after.lastCall.requestRef,
  replyRef:turn.after.lastCall.replyRef,errors,deliveredPointers:rows.filter(r=>r.evidenceId===entry.id).map(r=>r.pointer)},null,2));
 assert.deepEqual(errors,[],'Actual prompt delivered all selected spatial contract children; parent-pointer rejection is false');
 assert.equal(mode,'green','RED unexpectedly passed');
 await mark('actual-turn7-complete-child-delivery-accepted');
 const missing='/operations/4/queryContracts/space.solve_static_formation';
 assert.deepEqual(check(rows.filter(r=>r.pointer!==missing)).map(e=>e.requiredPointer),[missing]);
 assert(check(rows.map(r=>({...r,evidenceId:'wrong-source'}))).length);
 assert(check(rows.map(r=>({...r,status:'fetched_not_delivered'}))).length);
 assert.deepEqual(check([{status:'read',evidenceId:entry.id,pointer:'/operations/4',value:descriptor.operations[4]}]),[]);
 await mark('missing-field-other-source-and-unread-status-still-rejected');
 const workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
 await fs.mkdir(isolated+'/artifacts',{recursive:true});
 const artifacts=(await fs.readdir(source+'/artifacts')).filter(n=>/^[a-f0-9]{64}\.json$/.test(n));
 for(let i=0;i<artifacts.length;i+=128)await Promise.all(artifacts.slice(i,i+128).map(n=>fs.symlink(source+'/artifacts/'+n,isolated+'/artifacts/'+n)));
 await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
 for(const n of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/.test(n))
  await fs.symlink(base+'/workspace/laboratory-sources/'+n,workspace+'/laboratory-sources/'+n);
 await fs.writeFile(isolated+'/workflow.json',sourceBytes);
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e160-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e160'}),close:async()=>{},send:async()=>{
   assert.equal(report.injectedCalls,0,'Only one recorded reply; no auto-retry');
   assert.equal(captured.roundKind,'roster_workflow_experiment_planner');
   await fs.writeFile(out+'/product-request.json',JSON.stringify(captured));
   report.injectedCalls++;
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(reply.output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(reply.output)}]}]}};
  }})});
 async function open(){
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,
   mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,
   shouldStopReadQuery:()=>stop,onRequest:r=>{captured=r;},onReply:()=>{stop=true;},
   onTool:()=>{report.nativeCalls++;assert.fail('Native execution is outside this interface delivery gate');}});
 }
 await open();stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});stop=true;
 const after=await run.inspect(),work=after.work.find(w=>w.id===workId);
 const result=await run.readArtifact(work.resultRef);
 await fs.writeFile(out+'/after-work.json',JSON.stringify(work,null,2));
 await fs.writeFile(out+'/after-result.json',JSON.stringify(result,null,2));
 assert.equal(work.status,'evidence_ready',JSON.stringify(work.operationState.correction??work.failure));
 assert.equal(result.value.failedWorkOrders.length,0);assert.equal(result.value.workOrders.length,1);
 const jobs=after.work.filter(w=>w.id.startsWith(workId+':order'));
 assert.equal(jobs.filter(w=>w.role==='roster_workflow_tool').length,1);
 assert(jobs.some(w=>w.role==='roster_workflow_fact_summary'&&w.status==='waiting_dependency'));
 await mark('same-product-recorded-method-compiles-without-repeat-read');
 await product.closeDecisionWorkflows();product=null;await open();
 const cold=await run.inspect();
 assert.deepEqual(cold.work.filter(w=>w.id.startsWith(workId+':order')),jobs);
 assert.equal(cold.draftRef,after.draftRef);assert.equal(cold.events.length,after.events.length);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(sourceBytes));
 assert.equal(hash(await fs.readFile(original+'/workflow.json')),originalHash);
 assert.equal(report.nativeCalls,0);assert.equal(report.injectedCalls,1);
 await mark('cold-recovery-and-original-checkpoints-unchanged');report.status='passed';
 }
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message.slice(0,5000)};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify(report));}
