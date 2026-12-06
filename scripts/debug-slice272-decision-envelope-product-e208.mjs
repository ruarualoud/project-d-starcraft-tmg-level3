import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const root=process.cwd(),out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const hash=x=>createHash('sha256').update(x).digest('hex'),c=await read(out+'/case.json');
const source=c.base+'/workspace/decision-workflows/'+c.id,workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id;
const sourceBytes=await fs.readFile(source+'/workflow.json'),originalHash=hash(sourceBytes),originalState=JSON.parse(sourceBytes),original=originalState.work.find(w=>w.id===c.target);
const last=original.operationState.calls.at(-1),paid=await read(source+'/artifacts/'+last.replyRef+'.json');
let report=await read(out+'/product.json').catch(()=>({status:'running',checks:[],realProviderCalls:0,nativeCalls:0}));
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const save=()=>fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,journey,stop=true,allowRequest=false,captured;
try{
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
  await link(source+'/artifacts',isolated+'/artifacts');await fs.writeFile(isolated+'/workflow.json',sourceBytes);
  await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
  await fs.mkdir(workspace+'/decision-product-journeys/'+c.id,{recursive:true});
  await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',workspace+'/decision-product-journeys/'+c.id+'/journey.json');
 }
 const env=await read(c.base+'/product-environment.json'),meta=await read(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e208-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e208'}),close:async()=>{},send:async()=>{report.realProviderCalls++;throw Error('UNEXPECTED_PROVIDER');}})});
 const open=async()=>{
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,onTool:()=>{report.nativeCalls++;throw Error('UNEXPECTED_NATIVE');},onRequest:async request=>{
   captured=request;await fs.writeFile(out+'/product/next-request.json',JSON.stringify(request));
   assert(allowRequest,'saved reply must be consumed before a new request');stop=true;
   throw new RosterWorkflowDispatchPause('e208_prepared_boundary_only');
  }});
 };
 await open();
 if(!report.checks.includes('outer-product-reuses-paid-reply-from-actual-ready')){
  assert.equal(original.status,'ready');
  journey=await createRosterDecisionProductJourneyV1({directory:workspace+'/decision-product-journeys',liveAvailable:()=>true,openWorkflow:async()=>({...run,revalidateRoleReply:async args=>{
   assert.equal(args.workId,c.target);const result=await run.revalidateRoleReply(args);await journey.pause(c.id);return result;
  }})});
  await journey.start(c.id);await journey.close();journey=null;
  const queued=(await run.inspect()).work.find(w=>w.id===c.target);
  await fs.writeFile(out+'/product/queued.json',JSON.stringify(queued));
  assert.equal(queued.operationState.revalidateReplyRef,last.replyRef);
  assert.equal(queued.operationState.savedRevalidationRequestRef,last.requestRef);
  assert.deepEqual(queued.operationState.calls,original.operationState.calls);
  assert.equal(queued.operationState.consecutiveCorrections,original.operationState.consecutiveCorrections);
  assert.deepEqual(queued.decisionEnvelopeRecoveryHistory.at(-1).correction,original.operationState.correction);
  await mark('outer-product-reuses-paid-reply-from-actual-ready');
 }
 if(!report.checks.includes('saved-reply-consumed-with-author-choice-intact')){
  const pending=(await run.inspect()).work.find(w=>w.id===c.target);
  const saved=pending.resultRef?await run.readArtifact(pending.resultRef):null;
  const consumed=saved?.value?.originalReplyRef===last.replyRef&&saved.value.status==='evidence_reads_pending_recheck';
  if(!consumed){stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:c.target});}finally{stop=true;}}
  const after=await run.inspect(),work=after.work.find(w=>w.id===c.target),result=work.resultRef?await run.readArtifact(work.resultRef):null;
  await fs.writeFile(out+'/product/after-work.json',JSON.stringify(work));
  await fs.writeFile(out+'/product/result.json',JSON.stringify(result));
  assert.equal(work.failure,null);assert.equal(work.status,'needs_model_choice');
  assert.equal(result.value.originalReplyRef,last.replyRef);
  assert.equal(result.value.status,'evidence_reads_pending_recheck');assert.equal(result.value.conclusionAccepted,false);
  assert.deepEqual(work.operationState.calls,original.operationState.calls);
  assert.equal(after.draftRef,originalState.draftRef);
  assert.equal(work.operationState.correction,null);
  assert.equal(work.operationState.evidenceDelivery.originalReplyRef,last.replyRef);
  assert.equal(work.operationState.evidenceDelivery.conclusionAccepted,false);
  assert.equal(work.operationState.evidenceDelivery.reads.length,2);
  await mark('saved-reply-consumed-with-author-choice-intact');
 }
 if(!report.checks.includes('successor-input-and-cold-recovery')){
  // The selected proposal cites two not-yet-delivered originals. The next real
  // product boundary is author confirmation after those reads, not an approved
  // child investigation. Continue from the saved result; do not replay reads.
  const childId=c.target,before=await run.inspect(),child=before.work.find(w=>w.id===childId);assert(child);
  captured=await read(out+'/product/next-request.json').catch(()=>null);
  if(!captured){allowRequest=true;stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:childId});}finally{stop=true;}}
  assert(captured);const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(assignment.workId,childId);assert.deepEqual(assignment.scope,child.bindings);
  const handoff=captured.promptNodes.find(n=>n.kind==='evidence_delivery_handoff');assert(handoff);
  assert.equal(handoff.originalReplyRef,last.replyRef);assert.equal(handoff.conclusionAccepted,false);
  // The product's author-command stage intentionally removes the old wire
  // template. Its explicit priorOperation carries the preserved semantic choice.
  const confirmation=captured.promptNodes.find(n=>n.kind==='strategy_semantic_repair');
  assert.equal(confirmation.stage,'source_confirmation');assert.equal(confirmation.originalReplyRef,last.replyRef);
  assert.equal(confirmation.priorOperation.disposition,'investigate');
  assert.deepEqual(confirmation.priorOperation.nextInvestigation,paid.output.decisions[0].nextInvestigation);
  const exact=captured.promptNodes.find(n=>n.kind==='exact_read_results').results;
  const delivered=child.operationState.evidenceDelivery.reads.map(r=>before.evidence.findIndex(e=>e.id===r.evidenceId)+1);
  for(const number of delivered)assert(exact.some(r=>r.evidenceNumber===number&&r.status==='read'));
  await fs.writeFile(out+'/product/successor-proof.json',JSON.stringify({workId:childId,authorization:confirmation.priorOperation.nextInvestigation,deliveredEvidenceNumbers:delivered,conclusionAccepted:false},null,2));
  const prepared=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
  assert.deepEqual(cold.work.find(w=>w.id===childId),prepared.work.find(w=>w.id===childId));
  assert.deepEqual(cold.work.find(w=>w.id===c.target),prepared.work.find(w=>w.id===c.target));
  assert.equal(cold.draftRef,originalState.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
  assert.equal(report.realProviderCalls,0);assert.equal(report.nativeCalls,0);
  await mark('successor-input-and-cold-recovery');
 }
 report.status='passed';
}catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();}
console.log(JSON.stringify(report));
