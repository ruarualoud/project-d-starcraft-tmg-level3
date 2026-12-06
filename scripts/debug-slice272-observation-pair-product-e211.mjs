import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
const root=process.cwd(),out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const target=c.target+':order-repair0',workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id;
const report=await read(out+'/product.json').catch(()=>({checks:[],realProviderCalls:0,nativeCalls:0,comparisonCalls:0}));
if(report.failure){(report.previousFailures??=[]).push(report.failure);delete report.failure;}report.status='running';
const save=()=>fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,journey,stop=true,captured;
try{
const originalHash=hash(await fs.readFile(source+'/workflow.json')),state=await read(source+'/workflow.json'),original=state.work.find(w=>w.id===target),call=original.operationState.calls.at(-1);
const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n).catch(e=>{if(e.code!=='EEXIST')throw e;});};
if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
 await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
 await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
 await fs.mkdir(workspace+'/decision-product-journeys/'+c.id,{recursive:true});
 await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',workspace+'/decision-product-journeys/'+c.id+'/journey.json');
}
const env=await read(c.base+'/product-environment.json'),meta=await read(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json');
secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e211-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
 readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
 createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
 createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e211'}),close:async()=>{},send:async()=>{throw Error('UNEXPECTED_PROVIDER_SEND');}})});
const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,
 onRequest:async r=>{captured=r;await fs.writeFile(out+'/product/consumer-request.json',JSON.stringify(r));stop=true;throw Object.assign(Error('E211_CAPTURED_CONSUMER_REQUEST'),{dispatchOutcome:'not_dispatched'});},
 onTool:async value=>{if(value.operation!=='compare_observations'){report.nativeCalls++;throw Error('UNEXPECTED_NATIVE_MEASUREMENT');}report.comparisonCalls++;stop=true;await fs.writeFile(out+'/product/comparison-value.json',JSON.stringify(value));}});};
const advance=async()=>{stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});}finally{stop=true;}return run.inspect();};
const storedBeforeOpen=await read(isolated+'/workflow.json');
await open();
if(!report.checks.includes('outer-product-reuses-original-reply')){
 journey=await createRosterDecisionProductJourneyV1({directory:workspace+'/decision-product-journeys',liveAvailable:()=>true,
 openWorkflow:async()=>({...run,revalidateRoleReply:async args=>{assert.equal(args.workId,target);const result=await run.revalidateRoleReply(args);await journey.pause(c.id);return result;}})});
 await journey.start(c.id);await journey.close();journey=null;
 const queued=(await run.inspect()).work.find(w=>w.id===target);await fs.writeFile(out+'/product/queued-work.json',JSON.stringify(queued));
 assert.equal(queued.operationState.revalidateReplyRef,call.replyRef);assert.deepEqual(queued.operationState.calls,original.operationState.calls);
 await mark('outer-product-reuses-original-reply');
}
if(!report.checks.includes('old-reply-consumed-and-comparison-executed')){
 let s=await advance(),w=s.work.find(w=>w.id===target);const result=await run.readArtifact(w.resultRef);
 await fs.writeFile(out+'/product/consumed.json',JSON.stringify({work:w,result}));
 assert.equal(w.status,'evidence_ready',JSON.stringify({status:w.status,failure:w.failure,errors:w.operationState.correction?.errors}));
 assert.deepEqual(result.value.failedWorkOrders,[]);assert.deepEqual(w.operationState.calls,original.operationState.calls);
 const tool=s.work.find(w=>w.id.startsWith(target+':order')&&w.role==='roster_workflow_tool'&&w.inputs.request.value.operation==='compare_observations');assert(tool);
 report.toolId=tool.id;
 if(tool.status!=='evidence_ready')s=await advance();const done=s.work.find(w=>w.id===tool.id),measured=await run.readArtifact(done.resultRef);
 await fs.writeFile(out+'/product/measured.json',JSON.stringify(measured));assert.equal(done.status,'evidence_ready',JSON.stringify(measured));
 assert.equal(measured.value.status,'completed');assert.equal(measured.value.receipt.resultStatus,'ok');
 assert.equal(measured.value.receipt.observation.difference,-0.4609375);assert.equal(measured.value.participantConfigurationCheck.mode,'saved_observation_pair_v1');
 assert.equal(measured.value.comparisonDecisionEvaluation.status,'classified',JSON.stringify(measured.value.comparisonDecisionEvaluation));
 report.toolResultRef=done.resultRef;report.decisionEvaluation=measured.value.comparisonDecisionEvaluation;
 assert.equal(s.draftRef,state.draftRef);await mark('old-reply-consumed-and-comparison-executed');
}
if(!report.checks.includes('actual-consumer-receives-measurement')){
 if(!captured)try{await advance();}catch(e){if(!String(e.message).includes('E211_CAPTURED_CONSUMER_REQUEST'))throw e;}
 captured??=await read(out+'/product/consumer-request.json');const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assert.equal(assignment.role,'roster_workflow_fact_summary');assert(assignment.workId.startsWith(target+':order'));
 const delivered=JSON.stringify(assignment.inputs);assert(delivered.includes('expectedActivationSupplyLoss'));assert(delivered.includes('-0.4609375'));
 assert(delivered.includes('0.55859375')&&delivered.includes('0.09765625'));report.consumerId=assignment.workId;
 await mark('actual-consumer-receives-measurement');
}
if(!report.checks.includes('cold-recovery-retains-result-and-originals')){
 const cold=await run.inspect();
 for(const id of [target,report.toolId])assert.deepEqual(cold.work.find(w=>w.id===id),storedBeforeOpen.work.find(w=>w.id===id));
 const consumer=cold.work.find(w=>w.id===report.consumerId),prior=storedBeforeOpen.work.find(w=>w.id===report.consumerId);
 const capturedRequest=await read(out+'/product/consumer-request.json');
 assert.equal(consumer.status,'ready');assert.equal(consumer.operationState.pending,null);
 assert.deepEqual(consumer.inputs,prior.inputs);assert.deepEqual(consumer.operationState.calls,prior.operationState.calls);
 assert(consumer.interruptionRecoveries.some(r=>r.kind==='read_role_prepared_request'&&r.contextHash===capturedRequest.contextHash&&r.providerReplayed===false));
 assert(consumer.failureHistory.some(h=>h.failure.code==='E211_CAPTURED_CONSUMER_REQUEST'));
 assert.equal(cold.draftRef,state.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
 assert.equal(report.nativeCalls,0);assert.equal(report.realProviderCalls,0);await mark('cold-recovery-retains-result-and-originals');
}
report.status='passed';
}catch(e){report.status='failed';report.failure={code:e.code,message:e.message,stack:e.stack};process.exitCode=1;}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure}));}
