// Concrete DS37 failure: actual three-shot prefix, unavailable fourth profile,
// but no failing-state Native diagnostic reached the method author.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek',source=base+'/workspace/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const out=process.argv[3]??await fs.mkdtemp(root+'/build/slice272-native-failure-context-e167-');
const report=process.argv[3]?await read(out+'/result.json'):{out,status:'running',checks:[],realProviderCalls:0,injectedCalls:0,nativeQueries:0};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,stop=true,captured;
try{
 const old=await read(source+'/artifacts/4bcb1d0394a59f49ad09823333ce6ef8af4ded427a27853b4d16e8ec977df4fe.json');
 const originalPartial=old.receipt.queryReceipt.repairContext.partialResult;
 if(process.argv[2]==='red')assert(originalPartial.failures[0].detail.nativeStepContext,'Real saved failure omitted the failing-state Native context');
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
 const target='offline-e167-native-failure-context';
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e167-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
 readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
 createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
 createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e167'}),close:async()=>{},send:async()=>{
 assert.equal(report.injectedCalls,0,'Only one source-delivery check, no strategy generation');
 const inputs=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs,observation=inputs.failedObservation;
 const context=observation.value.receipt.queryReceipt.repairContext.partialResult.failures[0].detail.nativeStepContext;
 assert(context);assert.equal(context.stateHash,originalPartial.samples[0].steps.at(-1).afterStateHash);
 const entry=captured.roleCommunication.evidenceNumbers.find(e=>e.id===observation.evidenceId);assert(entry);
 const output={publicReason:'OFFLINE E167: read the actual failing-state diagnostics; no inferred replacement, zero damage, or strategy decision.',unresolvedQuestions:[],command:{kind:'read',reads:[{evidenceNumber:entry.number,pointer:'/receipt/queryReceipt/repairContext/partialResult/failures/0/detail/nativeStepContext'}],catalogueQueries:[]}};
 await fs.writeFile(out+'/repair-request.json',JSON.stringify(captured));await fs.writeFile(out+'/repair-reply.json',JSON.stringify(output));report.injectedCalls++;
 return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
 }})});
 async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=r},onReply:()=>{stop=true},onTool:()=>{report.nativeQueries++;stop=true}});}
 const advance=async focus=>{stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:focus});}finally{stop=true;}return run.inspect();};
 await open();let state=await run.inspect();
 if(!state.work.some(w=>w.id===target)){
 const original=state.work.find(w=>w.role==='roster_workflow_tool'&&w.id.endsWith(':current-ranged-activation-target-repaired'));assert(original);
 const request=structuredClone(original.inputs.request.value);request.args.queryArguments.sampleCount=1;
 request.publicReason='OFFLINE E167 one-sample reproduction only; unchanged seed, scene, actors, weapon and casualty order. Not a comparison measurement.';
 // Diagnostic probe is not a new comparison arm or replacement of original work.
 delete request.comparisonBinding;
 await run.enqueue([{id:target,role:original.role,bindings:structuredClone(original.bindings),inputs:{request:{source:'literal',value:request}}}]);
 }
 if(!report.checks.includes('same-native-prefix-and-failing-state-diagnostic')){
 state=await advance(target);const work=state.work.find(w=>w.id===target),result=await run.readArtifact(work.resultRef);
 await fs.writeFile(out+'/native-result.json',JSON.stringify(result));await fs.writeFile(out+'/native-work.json',JSON.stringify(work));
 const partial=result.value.receipt.queryReceipt.repairContext.partialResult,detail=partial.failures[0].detail,ctx=detail.nativeStepContext;
 assert.equal(partial.status,'incomplete');assert.equal(partial.estimates,null);assert.equal(partial.distribution.completedSamples,0);
 assert.deepEqual(partial.samples[0].steps,originalPartial.samples[0].steps,'Diagnostics must not change any original transition or die outcome');
 assert.equal(partial.failures[0].code,originalPartial.failures[0].code);assert(ctx,'Actual Native failure context must survive the Product adapter');
 assert.equal(ctx.stateHash,partial.samples[0].steps.at(-1).afterStateHash);
 assert.deepEqual(ctx.target.remainingModelIds,['player2-stalker-2-model-2']);
 assert(ctx.nativeProfileDiagnostics.length>0);assert(ctx.nativeProfileDiagnostics.every(d=>d.isEnabled===false&&d.profileKey===detail.profileKey&&d.pieceId===partial.pieceId));
 report.nativeContext=ctx;await mark('same-native-prefix-and-failing-state-diagnostic');
 }
 const repairId=target+':input-repair';
 if(!report.checks.includes('same-product-repair-role-receives-and-reads-context')){
 state=await run.inspect();assert(state.work.some(w=>w.id===repairId&&w.status==='ready'));
 state=await advance(repairId);const work=state.work.find(w=>w.id===repairId),result=await run.readArtifact(work.resultRef);
 await fs.writeFile(out+'/repair-result.json',JSON.stringify(result));assert.equal(result.value.status,'reads_completed');assert.equal(work.operationState.correction,null);
 await mark('same-product-repair-role-receives-and-reads-context');
 }
 const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
 for(const workId of [target,repairId])assert.deepEqual(cold.work.find(w=>w.id===workId),before.work.find(w=>w.id===workId));
 assert.equal(cold.draftRef,before.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
 await mark('cold-recovery-with-original-workflow-unchanged');report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message,stack:error.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();await fs.writeFile(root+'/build/e167-current.json',JSON.stringify({out,pid:process.pid,status:report.status},null,2));console.log(JSON.stringify(report));}
