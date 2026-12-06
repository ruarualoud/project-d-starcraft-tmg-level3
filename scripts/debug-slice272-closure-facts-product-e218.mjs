import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const out=process.argv[2],root=process.cwd(),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id,journeyDirectory=workspace+'/decision-product-journeys';
const prior=await read(out+'/product.json').catch(()=>null);
const report={...prior,status:'running',checks:prior?.checks??[],realProviderCalls:prior?.realProviderCalls??0,nativeCalls:prior?.nativeCalls??0,injectedCalls:prior?.injectedCalls??0};
delete report.failure;
const save=()=>fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));
const mark=async s=>{report.checks.push(s);await save();console.log(s);};
let product,secure,run,journey,stop=false,pausePromise,captured,nextRequest;
let requestIndex=Math.max(0,...(await fs.readdir(out)).map(n=>Number(/^provider-step-(\d+)\.request\.json$/.exec(n)?.[1]??0)));
try{
 const originalBytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(originalBytes);
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
  await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
  await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
  await fs.mkdir(journeyDirectory+'/'+c.id,{recursive:true});await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',journeyDirectory+'/'+c.id+'/journey.json');
 }
 const env=await read(c.base+'/product-environment.json'),meta=await read(journeyDirectory+'/'+c.id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e218-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e218'}),close:async()=>{},send:async()=>{
   assert(requestIndex<=6,'Bounded engineering fixture, not an autonomous model loop');
   const file=out+'/provider-step-'+requestIndex+'.reply.json',until=Date.now()+600000;
   let output;while(!stop&&Date.now()<until){try{output=await read(file);break;}catch(e){if(e.code!=='ENOENT')throw e;}await new Promise(r=>setTimeout(r,250));}
   assert(output,'A step-specific offline reply must be supplied');report.injectedCalls++;await save();
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})});
 const open=async()=>{
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,
   onTool:async value=>{
    report.toolNotifications=[...(report.toolNotifications??[]),{operation:value.operation,queryReuse:value.queryReuse??null}];
    if(!['inspect','mission_scoring'].includes(value.operation)){report.nativeCalls++;throw Error('UNEXPECTED_NATIVE_EXPERIMENT');}
    report.readOnlyQueries=(report.readOnlyQueries??0)+1;await save();
   },
   onRequest:async request=>{
    const state=await read(isolated+'/workflow.json');
    const closed=state.work.find(w=>w.comparisonClosure&&w.comparisonClosure.reviewResultRef!==c.reviewResultRef
      &&state.work.some(r=>r.id===w.comparisonClosure.reviewId&&r.comparisonClosureFactPolicyVersion===1));
    if(closed){nextRequest=request;report.closure=closed.comparisonClosure;await fs.writeFile(out+'/actual-successor-request.json',JSON.stringify(request));
     stop=true;pausePromise=journey.pause(c.id);pausePromise.catch(()=>{});throw new RosterWorkflowDispatchPause('e218_stop_after_closure');}
    captured=request;requestIndex++;await fs.writeFile(out+'/provider-step-'+requestIndex+'.request.json',JSON.stringify(request));
    await fs.writeFile(out+'/awaiting-fixture.json',JSON.stringify({step:requestIndex,role:request.roundKind,workId:request.roleCommunication.workId}));
    console.log(JSON.stringify({stage:'awaiting-offline-fixture',step:requestIndex,role:request.roundKind,workId:request.roleCommunication.workId}));
   }});
 };
 await open();
 if(report.checks.includes('actual-new-fact-review-consumed-and-comparison-closed-with-advisory-preserved')){
  // Resume only the unfinished cold/observer check. Do not replay author, review,
  // source read, closure, or comparison authorization.
  const state=await read(isolated+'/workflow.json'),cold=await run.inspect();
  const consumed=await read(out+'/consumed-review.json');
  const review=state.work.find(w=>w.resultRef===report.closure.reviewResultRef);
  assert.equal(cold.work.find(w=>w.id===review.id).resultRef,report.closure.reviewResultRef);
  assert.equal(consumed.value.comparisonFactPolicyVersion,1);
  assert.equal(cold.draftRef,original.draftRef);assert.equal(cold.acceptanceGranted,false);
  const observations=[];
  for(const work of state.work.filter(w=>w.failure?.code==='UNEXPECTED_NATIVE')){
   const receipt=await read(isolated+'/artifacts/'+work.operationState.completedRef+'.json');
   assert(['inspect','mission_scoring'].includes(receipt.value.operation),'Only read-only discovery was mislabeled');
   observations.push({workId:work.id,operation:receipt.value.operation,artifactRef:work.operationState.completedRef,
    fixtureObserverError:true,readOnlyQuery:true,experimentalSimulation:false});
  }
  const originalObserverReport=await read(out+'/product-attempt2.json');
  assert.equal(observations.length,originalObserverReport.nativeCalls);
  report.readOnlyQueries=observations.length;report.nativeCalls=0;
  report.observerCorrection=observations;report.coldState={reviewId:review.id,reviewResultRef:review.resultRef,draftRef:cold.draftRef,acceptanceGranted:cold.acceptanceGranted};
  assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(originalBytes));assert.equal(report.realProviderCalls,0);
  await mark('cold-product-preserves-consumed-policy-result-and-original-production');report.status='passed';
 }else{
 journey=await createRosterDecisionProductJourneyV1({directory:journeyDirectory,liveAvailable:()=>true,openWorkflow:async()=>run});
 if(!report.checks.includes('formal-product-records-one-recovery-with-original-reviews-and-counts-preserved')){
  const recovery=await journey.recoverComparison(c.id,{authorizationId:'e218-offline-existing-once-only-policy-recovery',sourceReviewResultRef:c.reviewResultRef});
  await fs.writeFile(out+'/product-recovery.json',JSON.stringify(recovery));
  await mark('formal-product-records-one-recovery-with-original-reviews-and-counts-preserved');
 }else{
  // The offline fixture wait expired. Resume its exact Product transport boundary,
  // retaining the already-passed comparison authorization and original counters.
  const recovery=await journey.recoverProvider(c.id,{authorizationId:'e218-offline-fixture-wait-recovery-once',allowUnknownCharge:true});
  await fs.writeFile(out+'/product-fixture-wait-recovery.json',JSON.stringify(recovery));
 }
 await journey.start(c.id);while((await journey.read(c.id)).running)await new Promise(r=>setTimeout(r,500));await pausePromise;
 await journey.close();journey=null;
 assert(nextRequest,'Actual Product must reach a successor after consuming the new review');
 const state=await read(isolated+'/workflow.json'),review=state.work.find(w=>w.resultRef===report.closure.reviewResultRef);
 assert.equal(review.comparisonClosureFactPolicyVersion,1);
 const result=await read(isolated+'/artifacts/'+review.resultRef+'.json');
 assert.equal(result.value.comparisonFactPolicyVersion,1);assert(result.value.premiseAudit.rows.every(r=>Array.isArray(r.factClaims)));
 assert(result.value.premiseAudit.rows.some(r=>r.verdict==='requires_revision'),'An advisory disagreement must survive, not be erased to pass');
 for(const old of original.work.filter(w=>w.comparisonClosureCycleId===review.comparisonClosureCycleId&&w.resultRef)){
  assert.equal(state.work.find(w=>w.id===old.id).resultRef,old.resultRef);
 }
 assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
 await fs.writeFile(out+'/consumed-review.json',JSON.stringify(result));
 await mark('actual-new-fact-review-consumed-and-comparison-closed-with-advisory-preserved');
 const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
 assert.deepEqual(cold.work.find(w=>w.id===review.id),before.work.find(w=>w.id===review.id));
 assert.equal(cold.draftRef,before.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(originalBytes));
 assert.equal(report.nativeCalls,0);assert.equal(report.realProviderCalls,0);
 await mark('cold-product-preserves-consumed-policy-result-and-original-production');report.status='passed';
 }
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure?.message}));}
