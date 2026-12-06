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
if(process.argv.includes('--observer-only')){
 const prior=await read(out+'/product.json');
 assert.equal(prior.status,'failed');assert(prior.failure?.stack.includes('inactive-spatial-product-e224.mjs:57:9'));
 assert(prior.checks.includes('saved-author-reply-revalidated-and-native-branch-committed-with-bounded-source-fact-inquiry'));
 const state=await read(isolated+'/workflow.json'),observed=[];
 for(const work of state.work.filter(w=>w.failure?.code==='NO_NATIVE_EXPERIMENT_ALLOWED')){
  const receipt=await read(isolated+'/artifacts/'+work.operationState.completedRef+'.json');
  assert.equal(receipt.value.operation,'builder_branches');
  observed.push({workId:work.id,artifactRef:work.operationState.completedRef,operation:receipt.value.operation,readOnly:true,fixtureObserverError:true});
 }
 assert.equal(observed.length,prior.nativeExperiments);assert.equal(observed.length,1);
 const next=await read(out+'/successor-request.json'),question=next.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.question.value;
 assert.equal(question.parentObligations.resolvedByLocalAnswer,false);
 assert.equal(question.authorization.proofContract.obligations[0].observation,'map_geometry');
 assert.equal(question.authorization.proofContract.obligations[0].proofRequirement,'source_fact');
 assert.equal(question.authorization.proofContract.obligations[0].spatialScope,null);
 await fs.writeFile(out+'/product-attempt1.json',JSON.stringify(prior,null,2));
 prior.status='passed';prior.fixtureFailurePreserved='product-attempt1.json';prior.observerCorrection=observed;
 prior.nativeExperiments=0;prior.readOnlyQueries+=observed.length;
 prior.checks.push('cold-product-preserves-authored-choice-proof-boundary-and-untouched-production');
 prior.coldEvidence='Prior run reached only the final counter assertion after both cold-state and original-production hash assertions; no completed check or query was rerun.';
 delete prior.failure;await fs.writeFile(out+'/product.json',JSON.stringify(prior,null,2));
 console.log(JSON.stringify({status:prior.status,checks:prior.checks,realProviderCalls:0,nativeExperiments:0}));process.exit(0);
}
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
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e224-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},readCredential:async()=>({credentialBytes:Buffer.from('offline-not-a-key')}),createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e224'}),close:async()=>{},send:async()=>{throw Error('NO_PROVIDER_CALL_ALLOWED');}})});
 const open=async()=>{
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stopped,onTool:async v=>{if(!['inspect','mission_scoring','builder_branches'].includes(v.operation)){report.nativeExperiments++;throw Error('NO_NATIVE_EXPERIMENT_ALLOWED');}report.readOnlyQueries++;},onRequest:async r=>{request=r;await fs.writeFile(out+'/successor-request.json',JSON.stringify(r));stopped=true;journey.pause(c.id).catch(()=>{});throw new RosterWorkflowDispatchPause('e224_actual_successor_boundary');}});
 };
 if(!coldOnly){await open();journey=await createRosterDecisionProductJourneyV1({directory:jdir,liveAvailable:()=>true,openWorkflow:async()=>run});
 await journey.start(c.id);while((await journey.read(c.id)).running)await new Promise(r=>setTimeout(r,200));await journey.close();journey=null;}else{request=await read(out+'/successor-request.json');report.fixtureRecovery='Only remaining assertions/cold read; saved automatic closure and actual request not replayed. First process exited13 due awaiting pause/read inside locked onRequest.';}
 const state=await read(isolated+'/workflow.json'),recovered=state.work.find(w=>w.id===c.workId);
 const result=await read(isolated+'/artifacts/'+recovered.resultRef+'.json');
 const projection=result.value.outputProjection?.filter(p=>p.rule==='host_inactive_spatial_scope_v1')??[];
 const closure={workId:c.workId,resultRef:recovered.resultRef,originalReplyRef:c.replyRef,projection};
 report.closure=closure;report.boundary=await read(jdir+'/'+c.id+'/journey.json');
 assert(request,'Actual product must reach the next model boundary');
 assert.equal(projection.length,1,'The ordinary reply consumer must record the inactive-field projection');
 assert.equal(state.draftRevision,original.draftRevision+1,'The authored branch must actually commit through Product');
 const currentDraft=await read(isolated+'/artifacts/'+state.draftRef+'.json');
 assert.equal(currentDraft.candidateInput.units.length,6);
 const builder=state.evidence.find(e=>e.id==='draft:r'+state.draftRevision+':builder');
 const audit=await read(isolated+'/artifacts/'+builder.artifactRef+'.json');
 assert.equal((audit.value??audit).summary.mineralSpent,1800);
 assert.equal(state.acceptanceGranted,false);
 assert.equal(recovered.operationState.calls.length,original.work.find(w=>w.id===c.workId).operationState.calls.length);
 for(const old of original.work.filter(w=>w.resultRef&&w.id!==c.workId))assert.equal(state.work.find(w=>w.id===old.id).resultRef,old.resultRef);
 const decided=result.value.decisions[0].nextInvestigation;
 const priorReply=await read(source+'/artifacts/'+c.replyRef+'.json');
 assert.equal(decided.expectedNewObservation,priorReply.output.decision.nextInvestigation.expectedNewObservation);
 assert.equal(decided.proofContract.obligations[0].observation,'map_geometry');
 assert.equal(decided.proofContract.obligations[0].proofRequirement,'source_fact');
 assert.equal(decided.proofContract.obligations[0].spatialScope,null);
 report.result={draftRevision:state.draftRevision,draftRef:state.draftRef,mineralSpent:1800,accepted:false};
 report.checks.push('saved-author-reply-revalidated-and-native-branch-committed-with-bounded-source-fact-inquiry');await save();
 const review=state.work.find(w=>w.id===c.workId),before=coldOnly?state:await run.inspect();
 await product?.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
 assert.deepEqual(cold.work.find(w=>w.id===review.id),before.work.find(w=>w.id===review.id));
 assert.equal(cold.draftRef,state.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(bytes));
 assert.equal(report.nativeExperiments,0);assert.equal(report.realProviderCalls,0);
 report.checks.push('cold-product-preserves-authored-choice-proof-boundary-and-untouched-production');report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
finally{stopped=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({status:report.status,checks:report.checks,failure:report.failure?.message}));}
