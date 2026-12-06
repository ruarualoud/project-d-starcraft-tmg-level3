// Concrete DS37: preserve the same three Native batches and casualties, then
// execute the explicitly selected target-loss finish policy through the product.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek',source=base+'/workspace/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const out=process.argv[3]??await fs.mkdtemp(root+'/build/slice272-ranged-product-e170-');
const report=process.argv[3]?await read(out+'/result.json'):{out,status:'running',checks:[],realProviderCalls:0,injectedCalls:0,nativeQueries:0};
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;
 const prior=await fs.readFile(out+'/native-result.json').catch(()=>null);if(prior)await fs.writeFile(out+'/prior-native-result-'+hash(prior)+'.json',prior);}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,stop=true,captured;
try{
 const old=await read(source+'/artifacts/4bcb1d0394a59f49ad09823333ce6ef8af4ded427a27853b4d16e8ec977df4fe.json');
 const originalPartial=old.receipt.queryReceipt.repairContext.partialResult;
 assert.equal(process.argv[2],'green');
 assert.equal((await read(base+'/report.json')).status,'closed');
 const originalHash=hash(await fs.readFile(source+'/workflow.json')),workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
 await fs.mkdir(isolated+'/artifacts',{recursive:true});const names=(await fs.readdir(source+'/artifacts')).filter(n=>/^[a-f0-9]{64}\.json$/.test(n));
 for(let i=0;i<names.length;i+=128)await Promise.all(names.slice(i,i+128).map(n=>fs.symlink(source+'/artifacts/'+n,isolated+'/artifacts/'+n)));
 await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
 for(const n of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/.test(n))await fs.symlink(base+'/workspace/laboratory-sources/'+n,workspace+'/laboratory-sources/'+n);
 }
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 const target='offline-e170-ranged-finish-policy-canonical-return';
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e170-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
 readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
 createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
 createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e170'}),close:async()=>{},send:async()=>{
 assert.fail('E170 is a zero-Provider Native product test; no model role may run');
 }})});
 async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=r},onReply:()=>{stop=true},onTool:()=>{report.nativeQueries++;stop=true}});}
 const advance=async focus=>{stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:focus});}finally{stop=true;}return run.inspect();};
 await open();let state=await run.inspect();
 if(!state.work.some(w=>w.id===target)){
 const original=state.work.find(w=>w.role==='roster_workflow_tool'&&w.id.endsWith(':current-ranged-activation-target-repaired'));assert(original);
 const request=structuredClone(original.inputs.request.value);request.args.queryArguments.sampleCount=1;
 const q=request.args.queryArguments;q.weaponSequence={targetUnitId:q.steps[0].parameters.targetUnitId,profileKeys:q.steps.map(s=>s.profileKey)};delete q.steps;q.finishPolicy='finish_after_list_or_lost_target';
 request.publicReason='OFFLINE E170 one-sample reproduction only; unchanged seed, scene, actors, weapon and casualty order. Not a comparison measurement.';
 // Diagnostic probe is not a new comparison arm or replacement of original work.
 delete request.comparisonBinding;
 await run.enqueue([{id:target,role:original.role,bindings:structuredClone(original.bindings),inputs:{request:{source:'literal',value:request}}}]);
 }
 if(!report.checks.includes('same-native-prefix-explicit-target-loss-and-legal-finish')){
 state=await advance(target);const work=state.work.find(w=>w.id===target),result=await run.readArtifact(work.resultRef);
 await fs.writeFile(out+'/native-result.json',JSON.stringify(result));await fs.writeFile(out+'/native-work.json',JSON.stringify(work));
 const resultQuery=result.value.receipt.queryReceipt;assert.equal(resultQuery.status,'advisory_estimate',JSON.stringify(resultQuery));
 const measured=resultQuery.result;assert.equal(measured.status,'complete');assert.equal(measured.distribution.completedSamples,1);
 assert.deepEqual(measured.samples[0].steps.slice(0,3),originalPartial.samples[0].steps,'Original Native transitions and seeded dice must remain exact');
 const ending=measured.samples[0].steps[3];assert.equal(ending.status,'activation_ended_target_unavailable');
 assert.equal(ending.nativeTargetAvailability.targetUnitId,'player2-stalker-2');assert.equal(ending.nativeTargetAvailability.reason,'SELECTED_RANGED_NO_VISIBLE_TARGET_IN_RANGE');
 assert.equal(measured.estimates.casualties.mean,1);assert.equal(measured.estimates.supplyLost.mean,1);assert.equal(measured.failures.length,0);
 assert.equal(work.status,'evidence_ready');report.measurement={policy:measured.policy,ending,estimates:measured.estimates};
 await mark('same-native-prefix-explicit-target-loss-and-legal-finish');
 }
 const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
 for(const workId of [target])assert.deepEqual(cold.work.find(w=>w.id===workId),before.work.find(w=>w.id===workId));
 assert.equal(cold.draftRef,before.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
 await mark('cold-recovery-with-original-workflow-unchanged');report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message,stack:error.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();await fs.writeFile(root+'/build/e170-current.json',JSON.stringify({out,pid:process.pid,status:report.status},null,2));console.log(JSON.stringify(report));}
