import {projectRosterEmptyCandidateFieldsV1} from '../packages/roster-strategist/roster-comparison-candidate-choice-v1.mjs';
import {assertStarcraftTmgProviderJsonSchemaSubsetV1 as assertSchema} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {projectRosterHostStepKindRecoveryV1} from '../packages/roster-strategist/roster-host-step-recovery-v1.mjs';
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
 const recovery=await projectRosterHostStepKindRecoveryV1({state,work,readArtifact:ref=>read(source+'/artifacts/'+ref+'.json')});
 if(!report.checks.includes('shared-first-contract-and-original-reply')){
  assert(recovery,'saved paid kind-only failure must be recoverable');
  const mapped=projectRosterExperimentOperationCommandV1({request,output:reply.output});
  assert.deepEqual(mapped.errors,[]);
  assert.equal(mapped.projection.filter(p=>p.rule==='host_step_kind_from_unique_schema_v1').length,2);
  const steps=mapped.output.workOrders[0].steps;
  assert.deepEqual(JSON.parse(steps[0].argumentsJson).selection,{sourceEvidenceNumber:2818,optionIndex:0});
  assert.equal(JSON.parse(steps[1].argumentsJson).spec.preservePositions,true);
  assert.equal(steps[1].bindings[0].fromStepId,'apply-formation-option-0');
  const malformed=structuredClone(reply.output);malformed.command.workOrders[0].steps[1].parameters.spec.preservePositions='guess';
  assert(projectRosterExperimentOperationCommandV1({request,output:malformed}).errors.length,'semantic invalidity must not be coerced');
  const baseRequest={...request,strategyRepairState:undefined,responseFormat:request.strategyRepairState.originalResponseFormat,
    promptNodes:request.promptNodes.filter(n=>n.kind!=='experiment_operation_command')};
  const fresh=prepareRosterExperimentOperationCommandV1(baseRequest);assert(fresh);
  const wire=structuredClone(reply.output);for(const s of wire.command.workOrders[0].steps)delete s.kind;
  assert.deepEqual(projectRosterExperimentOperationCommandV1({request:fresh,output:wire}).output,mapped.output);
  assertNoStepKinds(fresh.responseFormat.schema);
  const ambiguous=structuredClone(fresh.responseFormat.schema);
  const submitted=(ambiguous.properties.command.anyOf??[ambiguous.properties.command]).find(v=>v.properties.kind.enum.includes('submit_work_orders'));
  const variants=submitted.properties.workOrders.items.properties.steps.items.anyOf;
  variants.push(structuredClone(variants[0]));
  assert.throws(()=>assertSchema(ambiguous),/disjoint/,'overlapping semantic alternatives remain rejected');
  report.sourceRequestRef=last.requestRef;report.sourceReplyRef=last.replyRef;report.projection=mapped.projection;
  await mark('shared-first-contract-and-original-reply');
 }
 if(!report.checks.includes('shared-edit-contract')){
  const oldEditRequest=await read(source+'/artifacts/2db37507f2beb2834cbba09fb11a4a0d0d350f5cc3d0e3207e72ea6d158561a2.json');
  const oldEditReply=await read(source+'/artifacts/8a674c3216a9266b689ff95eff04471c3b5f1792bfc0063324f38550e0d5f298.json');
  const freshEdit=prepareRosterWorkOrderEditCommandV1({...oldEditRequest,strategyRepairState:undefined,
    responseFormat:oldEditRequest.strategyRepairState.originalResponseFormat,
    promptNodes:oldEditRequest.promptNodes.filter(n=>n.kind!=='work_order_edit_command')});
  assert(freshEdit,'real retained failedOrder must prepare the editor');
  assertNoStepKinds(freshEdit.responseFormat.schema);
  const editWire=projectRosterEmptyCandidateFieldsV1(oldEditReply.output).output;for(const e of editWire.command.stepEdits.upsert)delete e.step.kind;
  const editMapped=projectRosterWorkOrderEditCommandV1({request:freshEdit,output:editWire});
  assert.deepEqual(editMapped.errors,[]);
  const oldMapped=projectRosterWorkOrderEditCommandV1({request:oldEditRequest,output:oldEditReply.output});
  assert.deepEqual(editMapped.output,oldMapped.output);
  await mark('shared-edit-contract');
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
  assert.equal(after.hostStepKindRecoveryHistory.at(-1).failure.code,work.failure.code);
  const trace=await journey.trace(id);
  const queued=trace.find(e=>e.workId===target&&e.replyRef===last.replyRef&&
    (e.kind==='saved_schema_revalidation_queued'||e.kind===recovery.kind&&e.repairKind===recovery.repairKind));
  assert(queued,'persisted exact recovery event must match the paid reply');
  report.queueEvidence={at:queued.at,kind:queued.kind,replyRef:queued.replyRef,
    legacyEventKind:queued.kind!=='saved_schema_revalidation_queued',recoveryWasAlreadyQueued:beforeQueue.operationState.revalidateReplyRef===last.replyRef};
  await mark('outer-product-automatically-queues-saved-reply');
 }
 if(!report.checks.includes('saved-choice-consumed-to-source-confirmation')){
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
  // The saved proposal selected a formation whose exact source was not yet
  // delivered. The normal product successor is source delivery + confirmation,
  // not execution before the author has seen the selected evidence.
  assert.equal(current.status,'needs_model_choice');
  assert.equal(result.value.status,'evidence_reads_pending_recheck');
  assert.equal(result.value.conclusionAccepted,false);
  assert.equal(current.operationState.correction,null);
  const delivery=current.operationState.evidenceDelivery;
  assert.equal(delivery.originalReplyRef,last.replyRef);
  assert.equal(delivery.reads.length,result.value.readCount);
  assert(delivery.reads.some(r=>r.pointer==='/receipt/queryReceipt/result/formationOptions/0'));
  assert.equal(current.operationState.evidenceReadHandoffs.at(-1).remainingErrors.length,0);
  const children=currentState.work.filter(w=>w.experimentOwnerId===target);
  assert.equal(children.length,0,'unconfirmed proposal must not issue Native children');
  report.childIds=[];report.workResultRef=current.resultRef;
  report.nextBoundary={status:current.status,resultStatus:result.value.status,readCount:delivery.reads.length,
    formationOption:0,newProviderCalls:0,nativeIssued:false};
  await mark('saved-choice-consumed-to-source-confirmation');
 }
 if(!report.checks.includes('cold-restore-retains-next-step-and-originals')){
  const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
  for(const wid of [target,...report.childIds])assert.deepEqual(cold.work.find(w=>w.id===wid),before.work.find(w=>w.id===wid));
  assert.equal(cold.draftRef,report.originalDraft);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
  assert.equal(await projectRosterHostStepKindRecoveryV1({state:cold,work:cold.work.find(w=>w.id===target),readArtifact:run.readArtifact}),null);
  await mark('cold-restore-retains-next-step-and-originals');
 }
 report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message,stack:error.stack};process.exitCode=1;}
finally{await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure?.message}));}
