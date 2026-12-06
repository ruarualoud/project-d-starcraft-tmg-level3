import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const source=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const id='review-resolution:r24:combat_and_losses:method:df868c88d381eaf7:source-revision:order0:scene-reduced-1:input-repair:repair-policy-owner:v1:investigation:method:250062295e6a4ed5:source-revision';
const resume=process.argv[2]??null,out=resume??await fs.mkdtemp(root+'build/slice272-native-choice-boundary-e97-'),memory=new Map();
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const report=resume?JSON.parse(await fs.readFile(out+'/result.json','utf8')):{status:'running',checks:[],providerCalls:0,nativeCalls:0,injectedReplies:0,productionWrites:0};
report.status='running';delete report.error;let bytes,state,captured;
const save=async()=>{if(state)await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const [ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));};
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 const saved=await get('5ebd0c0ec3eded876b24b703b0478c41bdfe5a4a2048d194e29d011fc7b3aa60'),paid=await get('3e56a52fdbb6e971d98fe11725e66c07eb054f284e92f7e214f44d2f1e189173');
 const base={...copy(saved),responseFormat:copy(saved.strategyRepairState.originalResponseFormat)};delete base.strategyRepairState;base.promptNodes=base.promptNodes.filter(n=>n.kind!=='experiment_operation_command');
 const current=prepareRosterExperimentOperationCommandV1(base);
 if(!report.checks.includes('exclusive-native-choice-wire')){
  assert.equal(validate(saved.responseFormat.schema,paid.output).ok,true,'Saved Provider schema accepted the actual missing-selector reply');
  assert.ok(projectRosterExperimentOperationCommandV1({request:saved,output:paid.output}).errors.some(e=>e.code==='native_selection_step_invalid'));
  assert.equal(validate(current.responseFormat.schema,paid.output).ok,false,'Current Provider schema still admits the exact missing-selector reply rejected by its own executor');
  const typed=copy(paid.output),step=typed.command.workOrders[0].steps.find(s=>s.kind==='native_selection');
  step.nativeSelection={source:{kind:'batch_step',stepId:'inspect-successor'},selector:{kind:'index',index:0},kind:'domain',parametersJson:'{}',outcomeJson:null};
  assert.equal(validate(current.responseFormat.schema,typed).ok,true);
  const mapped=projectRosterExperimentOperationCommandV1({request:current,output:typed});assert.deepEqual(mapped.errors,[]);
  assert.deepEqual(JSON.parse(mapped.output.workOrders[0].steps[1].argumentsJson),{selection:{kind:'domain',fromStepId:'inspect-successor',index:0,parameters:{}}});
  const match=copy(typed);match.command.workOrders[0].steps[1].nativeSelection.source={kind:'saved_menu',evidenceNumber:1};match.command.workOrders[0].steps[1].nativeSelection.selector={kind:'match',matchJson:'{"actionType":"select_casualty"}'};
  assert.equal(validate(current.responseFormat.schema,match).ok,true);assert.deepEqual(projectRosterExperimentOperationCommandV1({request:current,output:match}).errors,[]);
  for(const alter of [x=>x.selector=null,x=>x.selector={kind:'index',index:null},x=>x.selector={kind:'index',index:0,matchJson:'{}'},x=>x.source=null,x=>x.source={kind:'saved_menu',evidenceNumber:1,stepId:'inspect-successor'}]){const bad=copy(typed);alter(bad.command.workOrders[0].steps[1].nativeSelection);assert.equal(validate(current.responseFormat.schema,bad).ok,false);}
  const oldGood=copy(paid.output);oldGood.command.workOrders[0].steps[1].nativeSelection.index=0;assert.deepEqual(projectRosterExperimentOperationCommandV1({request:saved,output:oldGood}).errors,[]);
  assert.equal(saved.responseFormat.outputContractRef.version,'1.2.0');assert.equal(current.responseFormat.outputContractRef.version,'1.3.0');
  assert.equal(current.promptNodes.find(n=>n.kind==='experiment_operation_command').nativeActionStepVersion,2);
  assert.ok(current.userMessage.includes('completionStepId=""'));assert.ok(current.userMessage.includes('Do not invent index 0'));
  await mark('exclusive-native-choice-wire');
 }
 bytes=await fs.readFile(source+'/workflow.json');const original=JSON.parse(bytes);state=resume?JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8')):copy(original);
 if(resume)for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
 if(process.argv.includes('--rebuild-unpassed-product')&&!report.checks.includes('same-product-preliminary-dispatch')){await fs.writeFile(out+'/failed-fixture-checkpoint.json',JSON.stringify(state));state=copy(original);report.unpassedFixtureRebuild='Correct the explicit empty-string completion marker, retaining the failed isolated checkpoint; passed wire gate is not rerun.';}
 const originalWork=original.work.find(w=>w.id===id),oldCalls=copy(originalWork.operationState.calls);
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
 const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder execution permitted in this transport/dispatch gate');};
 const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const store={load:async()=>copy(state),save:async value=>{state=copy(value)},get,put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
 let stop=false;
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e97-native-choice-boundary',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r)},onReply:()=>{stop=true},deliberation:{deliberate:async r=>{
  report.injectedReplies++;const output=copy(paid.output),order=output.command.workOrders[0];
  output.publicReason='ENGINEERING INJECTION: obtain the actual pending-choice menu first. This batch has no selected casualty or completed observation.';
  order.orderId='engineering-inspect-before-choice';order.steps=order.steps.filter(s=>s.stepId==='inspect-successor');order.completionStepId='';order.stopAndReturnToModelWhen='Return after this exact saved-successor inspection so the method owner can observe and explicitly select its pending casualty; the original loss question remains unresolved.';
  const validation=validate(r.responseFormat.schema,output);assert.equal(validation.ok,true,JSON.stringify(validation.issues));return {output,receipt:{providerKind:'offline_injection',paidProviderCall:false,contextHash:r.contextHash,roundKind:r.roundKind,sessionId:r.sessionId,roundIndex:r.roundIndex,outputHash:hash(output),outputContractRef:r.responseFormat.outputContractRef}};
 }}});
 let run=await make();
 if(!report.checks.includes('same-product-preliminary-dispatch')){
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});await save();const work=state.work.find(w=>w.id===id);
  assert.equal(work.status,'evidence_ready',JSON.stringify({status:work.status,failure:work.failure,correction:work.operationState?.correction,result:work.resultRef?await get(work.resultRef):null}));
  assert.equal(captured.responseFormat.outputContractRef.version,'1.3.0');assert.ok(captured.userMessage.includes('completionStepId=""')); 
  const children=state.work.filter(w=>w.id.startsWith(id+':order0:')&&!original.work.some(o=>o.id===w.id));
  const inspect=children.find(w=>w.role==='roster_workflow_tool');assert.ok(inspect,'Explicit model-chosen inspect prefix must be scheduled');
  assert.equal(inspect.inputs.request.value.operation,'inspect');assert.equal(inspect.status,'ready');assert.equal(children.filter(w=>w.role==='roster_workflow_tool').length,1);
  assert.deepEqual(state.work.find(w=>w.id===id).operationState.calls.slice(0,oldCalls.length),oldCalls,'Do not reset old call or paid receipt history');
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  assert.deepEqual(state.work.find(w=>w.id===id).inputs.question,originalWork.inputs.question);assert.equal(report.nativeCalls,0);
  report.inspectWorkId=inspect.id;await mark('same-product-preliminary-dispatch');
 }
 const prior=copy(state.work.find(w=>w.id===report.inspectWorkId));await save();state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));run=await make();assert.deepEqual((await run.inspect()).work.find(w=>w.id===report.inspectWorkId),prior);
 assert.equal(state.acceptanceGranted,false);assert.equal(state.draftRef,original.draftRef);assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await mark('cold-recovery-no-production-write');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
if(bytes)assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await save();console.log(JSON.stringify({directory:out,...report}));
