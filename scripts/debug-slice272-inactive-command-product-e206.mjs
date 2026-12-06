import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const root=process.cwd(),out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=x=>createHash('sha256').update(x).digest('hex');
const fixture=await read(out+'/case.json'),cases=[{...fixture,name:'C'}];
let report=await read(out+'/product.json').catch(()=>({status:'running',checks:[],realProviderCalls:0,nativeCalls:0}));
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}report.status='running';
const save=()=>fs.writeFile(out+'/product.json',JSON.stringify(report,null,2)),mark=async n=>{report.checks.push(n);await save();console.log(n);};
for(const c of cases){if(report.checks.includes(c.name+'-cold-recovery-preserves-history-and-original')&&process.argv[3]!=='successor')continue;let product,secure,run,journey,stop=true,allowBoundary=false,captured;
try{
 const source=c.base+'/workspace/decision-workflows/'+c.id,state=await read(source+'/workflow.json');
 const originalHash=hash(await fs.readFile(source+'/workflow.json')),original=state.work.find(w=>w.id===c.target),last=original.operationState.calls.at(-1);
 const workspace=out+'/'+c.name+'/workspace',isolated=workspace+'/decision-workflows/'+c.id;
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
  await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
  await fs.mkdir(workspace+'/decision-product-journeys/'+c.id,{recursive:true});await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',workspace+'/decision-product-journeys/'+c.id+'/journey.json');
 }
 const env=await read(c.base+'/product-environment.json'),meta=await read(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e206-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e206'}),close:async()=>{},send:async()=>{report.realProviderCalls++;throw Error('UNEXPECTED_PROVIDER');}})});
 const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,onTool:()=>{report.nativeCalls++;throw Error('UNEXPECTED_NATIVE');},onRequest:async request=>{assert(allowBoundary,'saved reply consumption must not buy a request');captured=request;await fs.writeFile(out+'/'+c.name+'/next-request.json',JSON.stringify(request));stop=true;throw new RosterWorkflowDispatchPause('e206_prepared_boundary_only');}});};
 await open();
 if(process.argv[3]==='successor'){
  const childId=c.target+':investigation',before=await run.inspect(),child=before.work.find(w=>w.id===childId);assert(child);
  allowBoundary=true;stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:childId});}finally{stop=true;}
  assert(captured);const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(assignment.workId,childId);assert.equal(assignment.role,child.role);assert.deepEqual(assignment.scope,child.bindings);
  const prepared=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
  assert.deepEqual(cold.work.find(w=>w.id===childId),prepared.work.find(w=>w.id===childId));
  assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);assert.equal(report.realProviderCalls,0);assert.equal(report.nativeCalls,0);
  report.successorInspection={workId:childId,requestFile:c.name+'/next-request.json',status:'prepared_input_content_pending_read'};
  await mark(c.name+'-successor-request-prepared-and-cold-restored');continue;
 }
 if(!report.checks.includes(c.name+'-outer-product-queues-original-paid-reply')){
  journey=await createRosterDecisionProductJourneyV1({directory:workspace+'/decision-product-journeys',liveAvailable:()=>true,openWorkflow:async()=>({...run,revalidateRoleReply:async args=>{assert.equal(args.workId,c.target);const result=await run.revalidateRoleReply(args);await journey.pause(c.id);return result;}})});
  await journey.start(c.id);await journey.close();journey=null;
  const queued=(await run.inspect()).work.find(w=>w.id===c.target);assert.equal(queued.operationState.revalidateReplyRef,last.replyRef);assert.deepEqual(queued.operationState.calls,original.operationState.calls);
  await mark(c.name+'-outer-product-queues-original-paid-reply');
 }
 if(!report.checks.includes(c.name+'-product-consumes-exact-reply')){
  const pending=(await run.inspect()).work.find(w=>w.id===c.target);
  const savedResult=pending.resultRef?await run.readArtifact(pending.resultRef):null;
  const alreadyConsumed=savedResult?.value?.originalReplyRef===last.replyRef&&savedResult.value.status==='reads_completed'&&!pending.failure;
  if(!alreadyConsumed&&!pending.operationState.revalidateReplyRef)await run.revalidateRoleReply({workId:c.target,reason:'E206 inactive command fields must precede all wrappers; reuse saved reply, no Provider or counter reset.'});
  if(!alreadyConsumed){stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:c.target});}finally{stop=true;}}
  const after=await run.inspect(),work=after.work.find(w=>w.id===c.target),result=await run.readArtifact(work.resultRef);
  await fs.writeFile(out+'/'+c.name+'/after-work.json',JSON.stringify(work));await fs.writeFile(out+'/'+c.name+'/result-artifact.json',JSON.stringify(result));
  assert.equal(work.failure,null);assert.deepEqual(work.operationState.calls,original.operationState.calls);assert.equal(after.draftRef,state.draftRef);assert.equal(result.value.originalReplyRef,last.replyRef);
  if(c.name==='C'){assert.equal(work.status,'evidence_ready');assert(result.value.outputProjection.some(p=>p.rule==='inactive_command_field_null_v1'&&p.field==='replacementDecision'));assert.equal(result.value.decisions[0].disposition,'investigate');assert.equal(result.value.decisions[0].mutation,null);assert.deepEqual(result.value.decisions[0].nextInvestigation.questionNumbers,[2]);}
  else{assert.equal(result.value.status,'reads_completed');assert.equal(result.value.newReadCount,1);assert.equal(work.status,'needs_model_choice');assert(work.operationState.readAnnotationDrafts.some(n=>n.replyRef===last.replyRef&&n.accepted===false));assert(!result.value.findings);const rr=await run.readArtifact(work.operationState.reads.at(-1).resultRef);assert.equal(rr.status,'read');}
  await mark(c.name+'-product-consumes-exact-reply');
 }
 if(c.name==='D'&&!report.checks.includes('D-next-prompt-reassesses-notes-with-new-read')){
  allowBoundary=true;stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:c.target});}finally{stop=true;}
  assert(captured);assert.equal(captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId,c.target);
  const notes=captured.promptNodes.find(n=>n.kind==='unapproved_read_phase_notes');assert.equal(notes.draft.replyRef,last.replyRef);assert.equal(notes.draft.accepted,false);
  await mark('D-next-prompt-reassesses-notes-with-new-read');
 }
 if(!report.checks.includes(c.name+'-cold-recovery-preserves-history-and-original')){
  const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();assert.deepEqual(cold.work.find(w=>w.id===c.target),before.work.find(w=>w.id===c.target));assert.equal(cold.draftRef,state.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);assert.equal(report.realProviderCalls,0);assert.equal(report.nativeCalls,0);
  await mark(c.name+'-cold-recovery-preserves-history-and-original');
 }
}catch(e){report.status='failed';report.failure={case:c.name,message:e.message,stack:e.stack};process.exitCode=1;break;}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();}}
if(!report.failure)report.status='passed';await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure}));
