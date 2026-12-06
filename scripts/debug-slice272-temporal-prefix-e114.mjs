import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectPregameTemporalOutcomeV1} from '../packages/roster-strategist/pregame-temporal-outcome-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {projectRosterWorkflowRoleSourceInputsV1} from '../packages/roster-strategist/roster-workflow-evidence-lineage-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const sourceRef='c31fa31af06476f173844968f6f2f79342dd54c95065fb3d1c3c172d0f789350';
const bytes=await fs.readFile(dir+'/artifacts/'+sourceRef+'.json'),receipt=JSON.parse(bytes).value.receipt;
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const out=await fs.mkdtemp(root+'build/slice272-temporal-prefix-e114-');
try{
 const diagnostic=projectPregameTemporalOutcomeV1(receipt),group=diagnostic.scheduledFailures?.[0];
 assert.equal(group?.recordedPrefix?.complete,true,'Repair summary must show the connected executed prefix, not only the initial reserve menu');
 assert.equal(group.scheduleIndex,4);assert.equal(group.recordedPrefix.executedScheduledSteps.length,4);
 assert.deepEqual(group.recordedPrefix.executedScheduledSteps.map(s=>s.actionType),['deploy','deploy','deploy','deploy']);
 assert.deepEqual(group.recordedPrefix.executedScheduledSteps.map(s=>s.unitId),receipt.actionSchedule.slice(0,4).map(s=>s.unitId));
 assert.equal(group.failureCount,72);assert.equal(diagnostic.originalQuestionAnswered,false);
 for(const s of group.recordedPrefix.executedScheduledSteps){const row=receipt.nativeTransitions[s.transitionIndex];assert.equal(row.nativeAction.pieceId,s.unitId);assert.equal(s.nativeActionPointer,'/receipt/nativeTransitions/'+s.transitionIndex+'/nativeAction');}
 report.checks.push('actual failed D receipt projects its four successful deploy steps with exact source pointers; no arrival approval');
 for(const mode of ['broken_chain','ambiguous_predecessor','schedule_mismatch']){
  const r=structuredClone(receipt);const last=r.nativeTransitions.find(t=>t.stateHash===r.failures[0].stateHash);
  if(mode==='broken_chain')last.parentStateHash='missing-native-parent';
  if(mode==='ambiguous_predecessor')r.nativeTransitions.push({...structuredClone(last),parentStateHash:'other-native-parent'});
  if(mode==='schedule_mismatch')r.actionSchedule[0].unitId='unrelated-unit';
  const g=projectPregameTemporalOutcomeV1(r).scheduledFailures[0];assert.equal(g.recordedPrefix.complete,false,mode);assert.equal(g.recordedPrefix.executedScheduledSteps,undefined,mode);
 }
 report.checks.push('broken/ambiguous/mismatched traces cannot fabricate a prefix');
 let local=JSON.parse(await fs.readFile(dir+'/workflow.json','utf8'));const memory=new Map();
 const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
 const put=async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;};
 const store={get,put,load:async()=>structuredClone(local),save:async state=>{local=structuredClone(state);}};
 const target=local.work.find(w=>w.id.endsWith(':joint-temporal:input-repair'));
 // Explicit local BEFORE-DISPATCH fixture. Original workflow is not written.
 for(const w of local.work)if(w.status==='running'){w.status='waiting_dependency';delete w.operationState;}
 target.status='ready';target.resultRef=null;delete target.operationState;delete target.inputRef;target.attempt=0;
 const checkpoint=JSON.stringify(local);
 async function capture(){
  let request;const execute=createRosterWorkflowReadRoleExecutorV1({sessionId:'e114-product-capture',store,
   deliberation:{deliberate:async value=>{request=value;throw Error('E114_CAPTURE_ONLY');}}});
  const kernel=await createRosterDecisionWorkflowV1({store,execute:async(assignment,control)=>{
   const inputs=await projectRosterWorkflowRoleSourceInputsV1({assignment,state:await store.load(),readArtifact:get});
   return execute({...assignment,inputs},control);
  }});
  try{await kernel.dispatch({type:'run_ready',concurrency:1,workIds:[target.id]});}catch(error){if(!request)throw error;}
  assert.ok(request,'Actual product role must reach the Provider boundary');
  const inputs=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
  const r=inputs.task.value.failure.receipt;
  assert.equal(r.schema,'pregame_temporal_receipt_directory_v1');assert.equal(r.originalReceiptUnchanged,true);
  assert.deepEqual(r.outcomeDiagnostics.scheduledFailures,diagnostic.scheduledFailures);
  assert.equal(r.deferredSections.nativeTransitions.bodyDelivered,false);
  return r.outcomeDiagnostics.scheduledFailures;
 }
 const warm=await capture();report.checks.push('actual Product source projection/read-role request receives the complete failure-prefix diagnostic');
 local=JSON.parse(checkpoint);const cold=await capture();assert.deepEqual(cold,warm);
 report.checks.push('new Product kernel after serialized-state reload delivers the identical prefix; no whole-array read grant');
 assert.deepEqual(await fs.readFile(dir+'/artifacts/'+sourceRef+'.json'),bytes);report.pass=true;
}catch(error){report.pass=false;report.error=error.message;report.stack=error.stack?.split('\n').slice(0,5);process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
