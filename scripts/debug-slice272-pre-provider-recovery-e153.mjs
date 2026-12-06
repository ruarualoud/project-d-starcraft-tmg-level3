import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {projectRosterProviderInstructionsV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {projectRosterUnissuedReadRoleRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=new URL('../',import.meta.url).pathname,read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const out=await fs.mkdtemp(root+'build/slice272-pre-provider-e153-');
const report={checks:[],realProviderCalls:0,nativeActions:0,originalWrites:0};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
const hash=b=>createHash('sha256').update(b).digest('hex');
const base=root+'build/slice272-product-generation-v645-SHfF8N';
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3',workId='review-resolution:r30:decision';
const source=base+'/workspace/decision-workflows/'+id,workspace=out+'/workspace',dir=workspace+'/decision-workflows/'+id;
let product,run;
try{
 const originalBytes=await fs.readFile(source+'/workflow.json'),originalHash=hash(originalBytes);
 let original=JSON.parse(originalBytes),before=original.work.find(x=>x.id===workId);
 const baseline={calls:structuredClone(before.operationState.calls),pending:structuredClone(before.operationState.pending),
  operation:structuredClone(before.operationState),draftRef:original.draftRef,resultRef:before.resultRef,
  failureHistory:structuredClone(before.failureHistory??[])};
 const controller=await read(root+'build/slice272-k3-product-e152-VqZH9H/report.json');
 const session=await read(root+'build/e153-unsent-session-observation.json');
 const journalBytes=await fs.readFile(source+'/provider-dispatches.jsonl');
 const observation={kind:'host_observed_kimi_preflight_only_v1',controller,session,
  providerJournal:{byteHash:hash(journalBytes),contextHash:baseline.pending.contextHash,
   matchingDispatches:journalBytes.toString().trim().split('\n').map(JSON.parse).filter(x=>x.dispatch?.contextHash===baseline.pending.contextHash)},
  processesExited:true,observedAt:new Date().toISOString()};
 await fs.writeFile(out+'/observation.json',JSON.stringify(observation,null,2));
 await fs.mkdir(dir+'/artifacts',{recursive:true});
 for(const name of await fs.readdir(source+'/artifacts'))if(/^[a-f0-9]{64}\.json$/u.test(name))await fs.symlink(source+'/artifacts/'+name,dir+'/artifacts/'+name);
 await fs.writeFile(dir+'/workflow.json',originalBytes);original=null;before=null;
 await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
 for(const name of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/u.test(name))await fs.symlink(base+'/workspace/laboratory-sources/'+name,workspace+'/laboratory-sources/'+name);
 const journey=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 await fs.mkdir(workspace+'/decision-product-journeys/'+id,{recursive:true});
 await fs.writeFile(workspace+'/decision-product-journeys/'+id+'/journey.json',JSON.stringify(journey));
 const env=await read(base+'/product-environment.json');
 const factory={availability:()=>({available:true,kind:'kimi_code_cli_acp_shadow',modelVersion:'k3'}),
  async createForRun(){return {async deliberate(){report.realProviderCalls++;assert.fail('Provider must not be entered');}};}};
 const open=async hooks=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,
  dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:factory});
  run=await product.openDecisionWorkflow({runId:id,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput,
   onTool:()=>{report.nativeActions++;assert.fail('Native forbidden');},...hooks});};
 const recover=obs=>run.reconcileObservedUnissuedRequest({workId,expectedRequestRef:baseline.pending.requestRef,
  expectedContextHash:baseline.pending.contextHash,observation:obs,reason:'E153 offline known callback stop with observed zero model requests'});
 await open({onRequest:()=>{throw Error('E153_INJECTED_CALLBACK_FAILURE');}});
 for(const bad of [
  {...observation,session:{...session,eventTypes:[...session.eventTypes,'llm.request'],recordedModelRequests:1}},
  {...observation,session:{...session,sessionId:'wrong-session'}},
  {...observation,providerJournal:{...observation.providerJournal,matchingDispatches:[{dispatch:{contextHash:baseline.pending.contextHash}}]}}
 ])await assert.rejects(()=>recover(bad),/UNISSUED_OBSERVATION_INVALID/);
 await recover(observation);
 let state=await run.inspect(),work=state.work.find(x=>x.id===workId);
 assert.equal(work.status,'ready');assert.equal(work.operationState.pending,null);
 assert.deepEqual({...work.operationState,pending:baseline.pending},baseline.operation);
 assert.deepEqual(work.failureHistory.slice(0,-1),baseline.failureHistory);
 assert.deepEqual(work.failureHistory.at(-1).originalPending,baseline.pending);
 assert.equal(state.draftRef,baseline.draftRef);assert.equal(work.resultRef,baseline.resultRef);
 state=null;work=null;
 await mark('same-product-observation-recovery-rejects-issued-or-mismatched-proof-and-retains-history');
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});
 state=await run.inspect();work=state.work.find(x=>x.id===workId);
 assert.equal(work.failure.code,'E153_INJECTED_CALLBACK_FAILURE');assert.equal(work.failure.dispatchOutcome,'not_dispatched');
 assert.equal(work.operationState.pending.phase,'prepared');assert.deepEqual(work.operationState.calls,baseline.calls);
 assert.equal(report.realProviderCalls,0);
 // The same request with an entered phase is deliberately NOT safe to resume.
 const ambiguous=structuredClone(work);ambiguous.operationState.pending.phase='provider_entered';ambiguous.failure.dispatchOutcome='unknown';
 assert.equal(await projectRosterUnissuedReadRoleRecoveryV1({state,work:ambiguous,readArtifact:ref=>run.readArtifact(ref)}),null);
 state=null;work=null;await product.closeDecisionWorkflows();product=null;run=null;
 let stop=false,actualRequest;
 await open({shouldStopReadQuery:()=>stop,onRequest:request=>{actualRequest=request;stop=true;}});
 state=await run.inspect();work=state.work.find(x=>x.id===workId);
 assert.equal(work.status,'ready',JSON.stringify(work.failure));assert.equal(work.operationState.pending,null);
 assert.equal(work.failureHistory.at(-1).failure.code,'E153_INJECTED_CALLBACK_FAILURE');
 assert.equal(work.interruptionRecoveries.at(-1).kind,'read_role_prepared_request');
 assert.deepEqual(work.operationState.calls,baseline.calls);state=null;work=null;
 await mark('new-callback-failure-is-unissued-and-cold-product-resumes-without-rebuying');
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});
 assert(actualRequest,'Current source-confirmation request must be delivered');
 assert.equal(actualRequest.promptNodes.find(x=>x.kind==='strategy_semantic_repair')?.stage,'source_confirmation');
 const expected=await read(source+'/artifacts/'+baseline.pending.requestRef+'.json');
 assert.equal(projectRosterProviderInstructionsV1({request:actualRequest,runKind:'teach-framework'}),
  projectRosterProviderInstructionsV1({request:expected,runKind:'teach-framework'}));
 state=await run.inspect();work=state.work.find(x=>x.id===workId);
 assert.equal(work.status,'ready');assert.equal(work.operationState.pending,null);
 assert.deepEqual(work.operationState.calls,baseline.calls);assert.equal(work.resultRef,baseline.resultRef);
 assert.equal(state.draftRef,baseline.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
 assert.equal(report.realProviderCalls,0);assert.equal(report.nativeActions,0);
 report.currentRequestStage='source_confirmation';report.retainedPaidCalls=baseline.calls.length;
 report.retainedDraftRef=baseline.draftRef;report.currentInstructionsHash=hash(projectRosterProviderInstructionsV1({request:actualRequest,runKind:'teach-framework'}));
 await fs.writeFile(out+'/source-request.json',JSON.stringify(actualRequest));
 await mark('current-stage-prompt-prepared-through-product-with-saved-evidence-draft-and-original-D-unchanged');
 report.pass=true;
}catch(error){report.pass=false;report.error={code:error.code,message:error.message,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();}
await save();console.log(JSON.stringify({out,pass:report.pass,checks:report.checks,error:report.error}));
