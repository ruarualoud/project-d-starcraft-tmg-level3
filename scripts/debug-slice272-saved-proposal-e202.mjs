import {projectRosterEmptyCandidateFieldsV1} from '../packages/roster-strategist/roster-comparison-candidate-choice-v1.mjs';
import {assertStarcraftTmgProviderJsonSchemaSubsetV1 as assertSchema} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {projectRosterSavedProposalRecoveryV1} from '../packages/roster-strategist/roster-host-step-recovery-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
const root=process.cwd(),out=process.argv[2],id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek',source=base+'/workspace/decision-workflows/'+id;
const workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
const target='product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:order-repair0:order-repair1:order0:alternative-scene:input-repair:order0:repair-choice';
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
let report=await read(out+'/result.json').catch(()=>({status:'running',checks:[],realProviderCalls:0,nativeCalls:0}));
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
  const assertNoStepKinds=s=>{if(!s||typeof s!=='object')return;if(s.properties?.stepId&&s.properties.operation)assert(!s.properties.kind);
    for(const value of Object.values(s))if(value&&typeof value==='object')Array.isArray(value)?value.forEach(assertNoStepKinds):assertNoStepKinds(value);};
let product,secure,run,journey,stop=true;
try{
 const state=await read(source+'/workflow.json'),work=state.work.find(w=>w.id===target),last=work.operationState.calls.at(-1);
 const request=await read(source+'/artifacts/'+last.requestRef+'.json'),reply=await read(source+'/artifacts/'+last.replyRef+'.json');
 const recovery=await projectRosterSavedProposalRecoveryV1({state,work,readArtifact:ref=>read(source+'/artifacts/'+ref+'.json')});
 if(!report.checks.includes('saved-confirmation-contract')){
  assert(recovery,'exact saved proposal echo must have a one-time recovery');
  const mapped=projectRosterExperimentOperationCommandV1({request,output:reply.output});
  assert.deepEqual(mapped.errors,[]);
  assert(mapped.projection.some(p=>p.rule==='host_saved_proposal_confirmation_v1'));
  const sourceProposal=request.promptNodes.find(n=>n.kind==='evidence_delivery_handoff').pendingProposal;
  assert.deepEqual(mapped.output.workOrders,sourceProposal.workOrders);
  const changed=structuredClone(reply.output);
  changed.command.workOrders[0].steps[1].argumentsJson=changed.command.workOrders[0].steps[1].argumentsJson.replace('player1','player2');
  assert(projectRosterExperimentOperationCommandV1({request,output:changed}).errors.length,'changed semantic value is not a confirmation');
  const fresh=prepareRosterExperimentOperationCommandV1({...request,strategyRepairState:undefined,
    responseFormat:request.strategyRepairState.originalResponseFormat,
    promptNodes:request.promptNodes.filter(n=>n.kind!=='experiment_operation_command')});
  assert(fresh);
  assert(fresh.promptNodes.find(n=>n.kind==='experiment_operation_command').allowedCommands.includes('submit_retained_work_orders'));
  assert(!Object.hasOwn(fresh.promptNodes.find(n=>n.kind==='evidence_delivery_handoff'),'pendingProposal'));
  assert(fresh.strategyRepairState.savedProposalConfirmation);
  const confirmed=projectRosterExperimentOperationCommandV1({request:fresh,output:{publicReason:reply.output.publicReason,
    unresolvedQuestions:reply.output.unresolvedQuestions,command:{kind:'submit_retained_work_orders'}}});
  assert.deepEqual(confirmed.errors,[]);
  assert.deepEqual(confirmed.output,mapped.output);
  report.sourceRequestRef=last.requestRef;report.sourceReplyRef=last.replyRef;
  await mark('saved-confirmation-contract');
 }
 assert(recovery);const originalHash=hash(await fs.readFile(source+'/workflow.json'));
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n).catch(e=>{if(e.code!=='EEXIST')throw e;});};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
  await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
  await link(base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
  await fs.mkdir(workspace+'/decision-product-journeys/'+id,{recursive:true});
  await fs.copyFile(base+'/workspace/decision-product-journeys/'+id+'/journey.json',workspace+'/decision-product-journeys/'+id+'/journey.json');
 }
 const env=await read(base+'/product-environment.json'),metadata=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e201-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e201'}),close:async()=>{},send:async()=>{throw Error('UNEXPECTED_NEW_PROVIDER_REQUEST');}})});
 const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:id,setup:metadata.seed.setup,candidateInput:metadata.seed.candidateInput,shouldStopReadQuery:()=>stop,
   onRequest:()=>{throw Error('UNEXPECTED_NEW_REQUEST');},onTool:()=>{throw Error('UNEXPECTED_NATIVE_QUERY');}});};
 await open();
 if(!report.checks.includes('outer-product-automatically-queues-saved-reply')){
  report.originalCalls=structuredClone(work.operationState.calls);report.originalDraft=state.draftRef;
  journey=await createRosterDecisionProductJourneyV1({directory:workspace+'/decision-product-journeys',liveAvailable:()=>true,
   openWorkflow:async()=>({...run,revalidateRoleReply:async args=>{const result=await run.revalidateRoleReply(args);await journey.pause(id);return result;}})});
  // Preserve the successfully queued boundary from a prior failed log assertion.
  const beforeQueue=(await run.inspect()).work.find(w=>w.id===target);
  if(beforeQueue.operationState.revalidateReplyRef!==last.replyRef)await journey.start(id);
  await journey.close();
  const after=(await run.inspect()).work.find(w=>w.id===target);
  assert.equal(after.operationState.revalidateReplyRef,last.replyRef);
  assert.deepEqual(after.operationState.calls,report.originalCalls);
  assert.equal(after.hostProposalRecoveryHistory.at(-1).failure.code,work.failure.code);
  const trace=await journey.trace(id);
  const queued=trace.find(e=>e.workId===target&&e.replyRef===last.replyRef&&
    (e.kind==='saved_schema_revalidation_queued'||e.kind===recovery.kind&&e.repairKind===recovery.repairKind));
  assert(queued,'persisted exact recovery event must match the paid reply');
  report.queueEvidence={at:queued.at,kind:queued.kind,replyRef:queued.replyRef,
    legacyEventKind:queued.kind!=='saved_schema_revalidation_queued',recoveryWasAlreadyQueued:beforeQueue.operationState.revalidateReplyRef===last.replyRef};
  await mark('outer-product-automatically-queues-saved-reply');
 }
 if(!report.checks.includes('saved-confirmation-compiles-to-successors')){
  let current=(await run.inspect()).work.find(w=>w.id===target);
  const existing=current.resultRef?await run.readArtifact(current.resultRef):null;
  if(existing?.value?.originalReplyRef!==last.replyRef){
   stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});}finally{stop=true;}
  }
  const currentState=await run.inspect();current=currentState.work.find(w=>w.id===target);
  const result=await run.readArtifact(current.resultRef);
  await fs.writeFile(out+'/result-artifact.json',JSON.stringify(result));
  assert.equal(current.failure,null);assert.deepEqual(current.operationState.calls,report.originalCalls);
  assert.equal(result.value.originalReplyRef,last.replyRef);
  assert.equal(current.status,'evidence_ready',JSON.stringify({status:current.status,result:result.value.status,errors:result.value.errors}));
  assert.deepEqual(result.value.failedWorkOrders,[]);
  const children=currentState.work.filter(w=>w.experimentOwnerId===target);
  assert(children.some(w=>w.id.endsWith(':apply-formation-option-0')));
  assert(children.some(w=>w.id.endsWith(':alternative-scene-preserved')));
  assert(children.every(w=>!w.operationState?.calls?.length&&!w.resultRef),'no Native child may have executed');
  report.childIds=children.map(w=>w.id);report.workResultRef=current.resultRef;
  await mark('saved-confirmation-compiles-to-successors');
 }
 if(!report.checks.includes('cold-restore-retains-next-step-and-originals')){
  const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
  for(const wid of [target,...report.childIds])assert.deepEqual(cold.work.find(w=>w.id===wid),before.work.find(w=>w.id===wid));
  assert.equal(cold.draftRef,report.originalDraft);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
  assert.equal(await projectRosterSavedProposalRecoveryV1({state:cold,work:cold.work.find(w=>w.id===target),readArtifact:run.readArtifact}),null);
  await mark('cold-restore-retains-next-step-and-originals');
 }
 report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message,stack:error.stack};process.exitCode=1;}
finally{await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure?.message}));}
