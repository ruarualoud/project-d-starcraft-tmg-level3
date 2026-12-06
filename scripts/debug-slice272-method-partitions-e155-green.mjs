import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-product-generation-v645-SHfF8N';
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3',source=base+'/workspace/decision-workflows/'+id;
const workId='product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:order-repair0';
const red=JSON.parse(await fs.readFile(root+'/build/e155-current.json'));
const resume=process.argv[2]??null;
const confirmOnly=process.argv.includes('--confirm-only');
const coldOnly=process.argv.includes('--cold-only');
if(resume&&!resume.startsWith(root+'/build/slice272-method-partitions-e155-'))throw Error('Invalid resume');
const out=resume??await fs.mkdtemp(root+'/build/slice272-method-partitions-e155-'),workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const report={status:'running',out,redOut:red.out,checks:[],realProviderCalls:0,injectedCalls:0,nativeActions:0,originalWrites:0};
if(resume){const prior=JSON.parse(await fs.readFile(out+'/result.json'));await fs.writeFile(out+(coldOnly?'/before-cold-failure.json':confirmOnly?'/before-confirm-failure.json':'/prior-failure.json'),JSON.stringify(prior,null,2));report.redOut=prior.redOut;report.previousFailure=prior.failure;report.reusedPartialChecks=confirmOnly?'Resume exact persisted evidence-read boundary; preserve prior injection and reuse all passed local checks.':'Prior execution passed partition/step preservation and invalid-case assertions; skip them.';if(confirmOnly||coldOnly){report.checks=prior.checks;report.injectedCalls=prior.injectedCalls;}} 
await fs.writeFile(root+'/build/e155-current.json',JSON.stringify({out,redOut:report.redOut,phase:'green',pid:process.pid},null,2));
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,run,secure,captured,stop=true;
const q=await read(source+'/artifacts/2a859fc13df8e39e049de75c7b008911b4b43efcad5b53fb0ae11a93fec226fc.json');
const raw={...q,responseFormat:q.strategyRepairState.originalResponseFormat,promptNodes:q.promptNodes.filter(n=>n.kind!=='work_order_edit_command')};delete raw.strategyRepairState;
const originalHash=hash(await fs.readFile(source+'/workflow.json'));
const partitions=[
 {arm:'current',stage:'prerequisite',stepIds:['current-scene','current-ranged-activation'],observationStepIds:[],completionStepId:''},
 {arm:'alternative',stage:'prerequisite',stepIds:['alternative-scene','alternative-ranged-activation'],observationStepIds:[],completionStepId:''}
];
function command(req,{reads=[],edits=null,parts=partitions,action='patch'}={}){
 const o=Object.fromEntries(Object.keys(req.responseFormat.schema.properties).map(k=>[k,null]));
 return {...o,action,publicReason:'Offline concrete bug injection: partition the rejected unexecuted method without changing its approved design; preparation only, no measurement claim.',reads,catalogueQueries:[],stepEdits:edits,completionStepId:null,comparisonPartitions:parts,conclusion:null,unresolvedQuestions:[]};
}
async function open(env,job){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
 run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=r;},onReply:()=>{stop=true;},onTool:()=>{report.nativeActions++;assert.fail('This gate stops before Native execution');}});}
try{
 if(!confirmOnly&&!coldOnly){
 const req=prepareRosterWorkOrderEditCommandV1(raw),node=req.promptNodes.find(n=>n.kind==='work_order_edit_command');
 const answer=command(req),mapped=projectRosterWorkOrderEditCommandV1({request:req,output:answer});
 if(!resume){
 assert.equal(node.methodPartitionVersion,1);assert.ok(req.responseFormat.schema.properties.comparisonPartitions);
 assert.deepEqual(mapped.errors,[]);assert.equal(mapped.output.workOrders.length,2);
 assert.deepEqual(mapped.output.workOrders.flatMap(o=>o.steps),q.strategyRepairState.failedOrder.steps);
 for(const [i,arm]of ['current','alternative'].entries()){
  const o=mapped.output.workOrders[i],design=raw.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.comparisonPurpose.value;
  assert.equal(o.experimentScope.comparisonBinding.arm,arm);
  assert.deepEqual(o.experimentScope.participantConfigurations,design.participantConfigurationsByArm[arm]);
  assert.equal(o.experimentScope.comparisonBinding.purposeEvidenceNumber,2714);
 }
 for(const bad of [
  {...answer,comparisonPartitions:[{...partitions[0],stepIds:['current-scene']},partitions[1]]},
  {...answer,comparisonPartitions:[partitions[0],{...partitions[1],stepIds:['current-scene','alternative-ranged-activation']}]},
  {...answer,comparisonPartitions:[partitions[0],{...partitions[1],observationStepIds:['not-a-step']}]},
  {...answer,comparisonStageEdit:{stage:'prerequisite',observationStepIds:[]}},
  {...answer,comparisonPartitions:[{...partitions[0],purposeEvidenceNumber:999},partitions[1]]}
 ])assert.ok(projectRosterWorkOrderEditCommandV1({request:req,output:bad}).errors.length);
 }
 const unauthorized=structuredClone(raw);unauthorized.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.task.value.error.dispatchOutcome='already_dispatched';
 assert.equal(prepareRosterWorkOrderEditCommandV1(unauthorized)?.responseFormat.schema.properties.comparisonPartitions,undefined);
 const preparatory=projectRosterWorkOrderEditCommandV1({request:req,output:command(req,{reads:[{evidenceNumber:2714,pointer:''}]})});
 assert.deepEqual(preparatory.errors,[]);assert.equal(preparatory.output.workOrders.length,0);
 const qr=prepareRosterWorkOrderEditCommandV1({...raw,promptNodes:[...raw.promptNodes,{kind:'work_order_edit_preparation',...preparatory.preparation}]});
 const confirmed=projectRosterWorkOrderEditCommandV1({request:qr,output:command(qr,{action:'confirm',parts:null})});
 assert.deepEqual(confirmed.errors,[]);assert.deepEqual(confirmed.output.workOrders,mapped.output.workOrders);
 await mark('actual-failed-method-partition-and-guarded-read-confirm');
 }
 // Full product injection uses four explicit read-only prerequisite operations.
 // It tests role/compile/queue/cold handoff, not the rejected original Native parameters or damage.
 const env=await read(base+'/product-environment.json');
 const job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 if(!confirmOnly&&!coldOnly){
 const state=await read(source+'/workflow.json');
 await fs.mkdir(isolated+'/artifacts',{recursive:true});
 for(const n of await fs.readdir(source+'/artifacts'))if(/^[a-f0-9]{64}\.json$/.test(n))await fs.symlink(source+'/artifacts/'+n,isolated+'/artifacts/'+n);
 await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
 for(const n of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/.test(n))await fs.symlink(base+'/workspace/laboratory-sources/'+n,workspace+'/laboratory-sources/'+n);
 await fs.writeFile(isolated+'/workflow.json',JSON.stringify(state));
 }
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e155-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e155'}),close:async()=>{},send:async()=>{
  assert.equal(report.injectedCalls,confirmOnly?1:0,'One injection per approved boundary');
  assert.ok(captured.responseFormat.schema.properties.comparisonPartitions,'Current same-product repair must expose the new command');
  const steps=captured.strategyRepairState.failedOrder.steps.map(step=>({step:{...step,operation:'inspect',argumentsJson:'{"base":{"kind":"source"}}',bindings:[],guards:[],publicReason:'Offline prerequisite inspection, not a measurement.'},beforeStepId:null}));
  const output=confirmOnly?command(captured,{action:'confirm',parts:null}):command(captured,{edits:{upsert:steps,remove:[]}});
  if(confirmOnly)assert.deepEqual(captured.strategyRepairState.preparation.comparisonPartitions,partitions);
  await fs.writeFile(out+(confirmOnly?'/confirm-request.json':'/product-request.json'),JSON.stringify(captured));await fs.writeFile(out+(confirmOnly?'/injected-confirm-reply.json':'/injected-public-reply.json'),JSON.stringify(output,null,2));
  report.injectedCalls++;return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};}})});
 await open(env,job);
 if(!coldOnly){stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});stop=true;}
 let actual=await run.inspect();const work=actual.work.find(w=>w.id===workId);
 await fs.writeFile(out+(confirmOnly?'/confirmed-product-work.json':'/product-work.json'),JSON.stringify(work,null,2));
 assert.equal(work.status,'evidence_ready',JSON.stringify(work.failure??work.operationState?.correction));
 const result=await run.readArtifact(work.resultRef);await fs.writeFile(out+'/product-result.json',JSON.stringify(result,null,2));
 assert.equal(result.value.workOrders.length,2,JSON.stringify(result.value.failedWorkOrders));
 assert.equal(result.value.failedWorkOrders.length,0);
 const jobs=actual.work.filter(w=>w.id.startsWith(workId+':order'));
 assert.equal(jobs.filter(w=>w.role==='roster_workflow_tool').length,4);
 assert.equal(jobs.filter(w=>w.role==='roster_workflow_fact_summary').length,2);
 assert.equal(jobs.length,6);
 assert.ok(jobs.filter(w=>w.role==='roster_workflow_fact_summary').every(w=>w.status==='waiting_dependency'));
 await fs.writeFile(out+'/compiled-jobs.json',JSON.stringify(jobs,null,2));
 await mark('same-product-local-repair-produces-two-arm-four-prerequisite-jobs');
 const draftRef=actual.draftRef,eventCount=actual.events.length,ids=jobs.map(w=>w.id);
 await product.closeDecisionWorkflows();product=null;run=null;
 await open(env,job);actual=await run.inspect();
 assert.equal(actual.draftRef,draftRef);assert.equal(actual.events.length,eventCount);
 assert.deepEqual(actual.work.filter(w=>w.id.startsWith(workId+':order')).map(w=>w.id),ids);
 assert.deepEqual(actual.work.filter(w=>w.id.startsWith(workId+':order')),jobs);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);assert.equal(report.nativeActions,0);assert.equal(report.injectedCalls,confirmOnly||coldOnly?2:1);
 await mark('cold-product-read-preserves-both-arms-original-draft-history-and-no-reexecution');
 report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message,detail:error.detail??null};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure}));}
