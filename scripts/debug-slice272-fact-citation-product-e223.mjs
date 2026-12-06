import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const coldOnly=process.argv.includes('--cold-only');
const out=process.argv[2],root=process.cwd(),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id,jdir=workspace+'/decision-product-journeys';
const report={status:'running',checks:[],realProviderCalls:0,nativeExperiments:0,readOnlyQueries:0};
const save=()=>fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));
let product,secure,run,journey,stopped=false,request;
try{
 const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
 if(!coldOnly){await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
 await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
 await fs.mkdir(jdir+'/'+c.id,{recursive:true});await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',jdir+'/'+c.id+'/journey.json');}
 const env=await read(c.base+'/product-environment.json'),meta=await read(jdir+'/'+c.id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e223-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},readCredential:async()=>({credentialBytes:Buffer.from('offline-not-a-key')}),createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e223'}),close:async()=>{},send:async()=>{throw Error('NO_PROVIDER_CALL_ALLOWED');}})});
 const open=async()=>{
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stopped,onTool:async v=>{if(!['inspect','mission_scoring'].includes(v.operation)){report.nativeExperiments++;throw Error('NO_NATIVE_EXPERIMENT_ALLOWED');}report.readOnlyQueries++;},onRequest:async r=>{request=r;await fs.writeFile(out+'/successor-request.json',JSON.stringify(r));stopped=true;journey.pause(c.id).catch(()=>{});throw new RosterWorkflowDispatchPause('e223_actual_successor_boundary');}});
 };
 if(!coldOnly){await open();journey=await createRosterDecisionProductJourneyV1({directory:jdir,liveAvailable:()=>true,openWorkflow:async()=>run});
 await journey.start(c.id);while((await journey.read(c.id)).running)await new Promise(r=>setTimeout(r,200));await journey.close();journey=null;}else{request=await read(out+'/successor-request.json');report.fixtureRecovery='Only remaining assertions/cold read; saved automatic closure and actual request not replayed. First process exited13 due awaiting pause/read inside locked onRequest.';}
 const state=await read(isolated+'/workflow.json'),closure=state.work.find(w=>w.comparisonClosure?.reviewResultRef===c.reviewResultRef)?.comparisonClosure;
 report.closure=closure;report.boundary=await read(jdir+'/'+c.id+'/journey.json');
 assert(closure,'Saved review must be settled by the actual Product dispatcher');
 assert(request,'The Product must reach the next request without re-buying the review');
 assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
 for(const old of original.work.filter(w=>w.resultRef))assert.equal(state.work.find(w=>w.id===old.id).resultRef,old.resultRef);
 report.checks.push('saved-original-review-closes-comparison-through-product-without-author-or-review-replay');await save();
 const review=state.work.find(w=>w.resultRef===c.reviewResultRef),before=coldOnly?state:await run.inspect();
 await product?.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
 assert.deepEqual(cold.work.find(w=>w.id===review.id),before.work.find(w=>w.id===review.id));
 assert.equal(cold.draftRef,original.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(bytes));
 assert.equal(report.nativeExperiments,0);assert.equal(report.realProviderCalls,0);
 report.checks.push('cold-product-preserves-original-review-closure-and-untouched-production');report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
finally{stopped=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({status:report.status,checks:report.checks,failure:report.failure?.message}));}
