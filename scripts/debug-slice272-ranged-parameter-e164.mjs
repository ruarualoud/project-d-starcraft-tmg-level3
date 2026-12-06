// Concrete bug: E158 DS32 repeats four empty attack parameters after DS25.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {prepareRosterWorkflowMethodCompilationV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {rosterSavedSceneChoicesV1} from '../packages/roster-strategist/roster-saved-scene-choice-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek';
const source=base+'/workspace/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const out=await fs.mkdtemp(root+'/build/slice272-ranged-parameter-e164-');
const report={mode:process.argv[2],status:'running',out,checks:[],realProviderCalls:0,nativeMeasurements:0,injectedCalls:0};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,stop=true,captured;
try{
 const sourceReport=await read(base+'/report.json');assert.equal(sourceReport.status,'closed');
 const turn=sourceReport.turns.find(t=>t.index===32),state=await read(source+'/workflow.json');
 const owner=state.work.find(w=>w.id===turn.workId),result=await read(source+'/artifacts/'+owner.resultRef+'.json');
 const order=result.value.workOrders[0];assert.equal(result.value.workOrders.length,1);
 assert(JSON.parse(order.steps[0].argumentsJson).queryArguments.steps.every(s=>Object.keys(s.parameters).length===0));
 const context=await prepareRosterWorkflowMethodCompilationV1({state,work:owner,result,readArtifact:r=>read(source+'/artifacts/'+r+'.json')});
 const pointers=[0,1,2,3].map(i=>`/steps/${i}/parameters/targetUnitId`);
 assert.throws(()=>compileRosterWorkflowExperimentV1({order,scope:owner.bindings,namespace:owner.id+':e164-preflight',evidenceDirectory:state.evidence,...context}),e=>
   e.code==='RANGED_ACTIVATION_EXPLICIT_UNIQUE_PROFILE_SEQUENCE_REQUIRED'&&e.dispatchOutcome==='not_dispatched'
   &&JSON.stringify(e.detail?.issues?.map(x=>x.pointer))===JSON.stringify(pointers),
   'New literal method must identify all four missing targetUnitId fields before Native dispatch');
 assert.equal(report.mode,'green','RED unexpectedly passed');
 const {assertRangedActivationSequenceV1}=await import('../packages/online-agent-session/ranged-activation-query-contract-v1.mjs');
 const originalArgs=JSON.parse(order.steps[0].argumentsJson),corrected=structuredClone(order);
 const goodArgs=JSON.parse(corrected.steps[0].argumentsJson);
 goodArgs.queryArguments.steps.forEach(s=>{s.parameters.targetUnitId='player2-stalker-2';});
 corrected.steps[0].argumentsJson=JSON.stringify(goodArgs);
 assert.doesNotThrow(()=>assertRangedActivationSequenceV1(goodArgs.queryArguments.steps));
 assert.throws(()=>assertRangedActivationSequenceV1(originalArgs.queryArguments.steps),e=>JSON.stringify(e.detail.issues.map(x=>x.pointer))===JSON.stringify(pointers));
 assert.throws(()=>assertRangedActivationSequenceV1([goodArgs.queryArguments.steps[0],goodArgs.queryArguments.steps[0]]),e=>e.detail.issues.some(x=>x.problem==='duplicate_profile_key'));
 // A declared dynamic whole sequence must be checked after binding, not rejected as absent now.
 const dynamic=structuredClone(order),da=JSON.parse(dynamic.steps[0].argumentsJson);delete da.queryArguments.steps;
 dynamic.steps[0].argumentsJson=JSON.stringify(da);
 assert.doesNotThrow(()=>assertRangedActivationSequenceV1(undefined,{boundArgumentPointers:['/steps']}));
 const accepted=compileRosterWorkflowExperimentV1({order:corrected,scope:owner.bindings,namespace:owner.id+':e164-valid',evidenceDirectory:state.evidence,...context});assert.equal(accepted.length,1);
 await mark('same-native-sequence-diagnostic-and-new-method-preflight');
 const original=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/'+id;
 const sourceHash=hash(await fs.readFile(source+'/workflow.json')),originalHash=hash(await fs.readFile(original+'/workflow.json'));
 const workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
 await fs.mkdir(isolated+'/artifacts',{recursive:true});
 const names=(await fs.readdir(source+'/artifacts')).filter(n=>/^[a-f0-9]{64}\.json$/.test(n));
 for(let i=0;i<names.length;i+=128)await Promise.all(names.slice(i,i+128).map(n=>fs.symlink(source+'/artifacts/'+n,isolated+'/artifacts/'+n)));
 await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
 for(const n of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/.test(n))await fs.symlink(base+'/workspace/laboratory-sources/'+n,workspace+'/laboratory-sources/'+n);
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 const target=owner.id+':order0:'+order.steps[0].stepId;assert.equal(state.work.find(w=>w.id===target)?.status,'ready');
 function injectedReply(request){
   const choices=rosterSavedSceneChoicesV1(request),scene=choices.find(s=>s.stateRef.stateHash===goodArgs.stateRef.stateHash);assert(scene,'Exact retained scene must be delivered');
   const {experimentScope,...selected}=structuredClone(corrected);
   const args=JSON.parse(selected.steps[0].argumentsJson);delete args.stateRef;
   selected.steps[0]={...selected.steps[0],kind:'spatial_query',sceneSource:{kind:'saved_scene',sceneId:scene.sceneId},argumentsJson:JSON.stringify(args)};
   return {publicReason:'OFFLINE injection: choose the explicit menu target for each of four unchanged weapons; retain parent, sampler, sequence and comparison.',unresolvedQuestions:[],command:{kind:'submit_work_orders',workOrders:[selected]}};
 }
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e164-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e164'}),close:async()=>{},send:async()=>{
   assert(report.injectedCalls<2,'Only choice and normal source confirmation');
   const output=injectedReply(captured),i=report.injectedCalls++;
   await fs.writeFile(out+'/step-'+i+'-request.json',JSON.stringify(captured));await fs.writeFile(out+'/step-'+i+'-reply.json',JSON.stringify(output));
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};}})});
 async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=r;},onReply:()=>{stop=true;},onTool:()=>{stop=true;}});}
 await open();stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});stop=true;
 let current=await run.inspect(),bad=current.work.find(w=>w.id===target),badResult=await run.readArtifact(bad.resultRef);
 await fs.writeFile(out+'/preflight-result.json',JSON.stringify(badResult));
 assert.equal(badResult.value.dispatchOutcome,'not_dispatched');assert.equal(badResult.value.executed,false);
 assert.deepEqual(badResult.value.detail.issues.map(x=>x.pointer),pointers);assert.equal(badResult.value.receipt,undefined);
 const repair=current.work.find(w=>w.repairOf===target&&w.status==='ready');assert(repair,'Original product must own the exact rejected tool repair');
 stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:repair.id});stop=true;
 current=await run.inspect();let repaired=current.work.find(w=>w.id===repair.id),artifact=await run.readArtifact(repaired.resultRef);
 assert(JSON.stringify(captured.promptNodes).includes('/steps/3/parameters/targetUnitId'),'All precise Native-owned issues must reach the actual author request');
 if(artifact.value.status==='evidence_reads_pending_recheck'){
   await product.closeDecisionWorkflows();product=null;await open();stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:repair.id});stop=true;
   current=await run.inspect();repaired=current.work.find(w=>w.id===repair.id);artifact=await run.readArtifact(repaired.resultRef);
 }
 await fs.writeFile(out+'/repaired-work.json',JSON.stringify(repaired));await fs.writeFile(out+'/repaired-result.json',JSON.stringify(artifact));
 assert.equal(repaired.status,'evidence_ready');assert.equal(artifact.value.failedWorkOrders.length,0,JSON.stringify(artifact.value.failedWorkOrders.map(x=>x.error)));
 const jobs=current.work.filter(w=>w.repairFor===target);assert.equal(jobs.length,1);assert.equal(jobs[0].status,'ready');
 const queued=jobs[0].inputs.request.value.args;assert.deepEqual(JSON.parse(queued.argumentsJson??JSON.stringify(queued.queryArguments)).steps,goodArgs.queryArguments.steps);
 await mark('same-product-old-queue-diagnostic-author-delivery-and-replacement');
 await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
 assert.deepEqual(cold.work.filter(w=>w.repairFor===target),jobs);assert.equal(cold.draftRef,current.draftRef);assert.equal(cold.events.length,current.events.length);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),sourceHash);assert.equal(hash(await fs.readFile(original+'/workflow.json')),originalHash);
 await mark('cold-recovery-originals-and-paid-history-preserved');report.status='passed';
}catch(e){report.status='failed';report.failure={code:e.code??null,message:e.message,stack:e.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();await fs.writeFile(root+'/build/e164-current.json',JSON.stringify({out,pid:process.pid},null,2));console.log(JSON.stringify(report));}
