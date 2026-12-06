import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as contractHash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),source=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';

// Continue only the unpassed lazy-contract read gate from its saved product state.
// No reconstruction of the three passed gates or production/Native dispatch.
if(process.argv.includes('--method-tail')){
 const prior=path.resolve(process.argv[process.argv.indexOf('--method-tail')+1]);
 const checkpoint=JSON.parse(gunzipSync(await fs.readFile(prior+'/checkpoint.json.gz')));
 const previous=JSON.parse(await fs.readFile(prior+'/result.json','utf8'));
 assert.equal(previous.checks.length,3);
 const outputDirectory=await fs.mkdtemp(root+'/build/slice272-interrupted-read-return-e121-tail-');
 const result={checks:[...previous.checks],carriedPassedEvidence:prior,providerCalls:0,nativeCalls:0,originalWrites:0,injectedReplies:0,methodId:previous.methodId};
 let current=checkpoint.state;const saved=new Map(checkpoint.memory);checkpoint.state=null;checkpoint.memory=null;
 const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
 const store={load:async()=>structuredClone(current),save:async v=>{current=structuredClone(v);},
  get:async ref=>saved.has(ref)?structuredClone(saved.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8')),
  put:async v=>{const ref=digest(v);saved.set(ref,structuredClone(v));return ref;}};
 const methodId=previous.methodId,draftBefore=current.draftRef,requests=[];let stop=false;
 const denied=()=>{result.nativeCalls++;assert.fail('No Native or real Provider is authorized by this engineering gate');};
 const journeyId='e121-tail',directory=outputDirectory+'/journeys';await fs.mkdir(directory+'/'+journeyId,{recursive:true});
 await fs.writeFile(directory+'/'+journeyId+'/journey.json',JSON.stringify({workflowId:journeyId,status:'paused',seed:{}}));
 try{
  const journey=await createRosterDecisionProductJourneyV1({directory,openWorkflow:denied,prepareSeed:denied,liveAvailable:()=>false});
  await journey.withWorkflowWriter(journeyId,async()=>{
   const run=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:current.scope,sessionId:journeyId,
    laboratory:{queryJointTemporal:denied,labDescriptor:()=>({sourceStateHash:current.scope.source,rulesRuntimeHash:current.scope.rules})},
    shouldStopReadQuery:()=>stop,onRequest:r=>{requests.push(structuredClone(r));if(result.injectedReplies===1)stop=true;},
    deliberation:{deliberate:async request=>{
     assert.equal(result.injectedReplies,0);const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
     assert.equal(assignment.workId,methodId);
     assert.equal(assignment.inputs.task.value.failure.queryRepair.originalQueryNotAnswered,true);
     const entry=assignment.inputs.tools.value.operations.find(v=>v.operation==='bounded_joint_temporal');
     assert.ok(entry?.contract?.evidenceNumber);assert.equal(entry.contract.pointer,'/operations/0');
     result.selectedRead=structuredClone(entry.contract);
     const output={publicReason:'工程注入：读取当前联合时序操作合同，不提交实验安排或事实结论。',unresolvedQuestions:[],command:{kind:'read',reads:[entry.contract],catalogueQueries:[]}};
     result.injectedReplies++;
     return {output,receipt:{providerKind:'offline_injected_read_command',paidProviderCall:false,contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:contractHash(output),outputContractRef:request.responseFormat.outputContractRef}};
    }}});
   await run.advance({concurrency:1,priorityComparisonPurposeWorkId:methodId});
   if(requests.length===1){assert.equal(result.injectedReplies,1);await run.advance({concurrency:1,priorityComparisonPurposeWorkId:methodId});}
   assert.equal(requests.length,2,'Capture exactly the directory request then post-read prompt, without sending the latter');
   const actual=requests[1],assignment=actual.promptNodes.find(n=>n.kind==='workflow_role_assignment');
   assert.equal(assignment.workId,methodId);assert.equal(assignment.inputs.task.value.failure.queryRepair.originalQueryNotAnswered,true);
   assert.ok(JSON.stringify(actual.promptNodes).includes('preferredAnchorTarget'),'Current Native target-reference contract must actually reach the post-read prompt');
   const method=(await run.inspect()).work.find(w=>w.id===methodId);
   assert.equal(method.operationState.pending,null);assert.equal(method.operationState.calls.length,1);
   assert.equal(method.operationState.correction,null);assert.equal(current.draftRef,draftBefore);
   result.reads=method.operationState.reads;result.promptKinds=actual.promptNodes.map(n=>n.kind);
   result.checks.push('actual-method-lazy-contract-read-delivers-target-reference-and-preserves-unanswered-status-zero-provider');
  });
  result.pass=true;
 }catch(error){result.pass=false;result.error=error.message;result.stack=error.stack?.split('\n').slice(0,8);process.exitCode=1;}
 await fs.writeFile(outputDirectory+'/result.json',JSON.stringify(result,null,2));
 await fs.writeFile(outputDirectory+'/checkpoint.json.gz',gzipSync(JSON.stringify({state:current,memory:[...saved]})));
 for(const [index,request]of requests.entries())await fs.writeFile(outputDirectory+'/method-request-'+index+'.json',JSON.stringify(request));
 console.log(JSON.stringify({out:outputDirectory,...result}));process.exit(process.exitCode??0);
}

const out=await fs.mkdtemp(root+'/build/slice272-interrupted-read-return-e121-');
const remaining=process.argv.includes('--remaining');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0,preparationReconstructed:remaining};
if(remaining)report.checks.push('same-product-leased-interruption-retains-pending-attempts-and-draft-without-native-result-or-query-replay');
const hash=b=>createHash('sha256').update(b).digest('hex');
const original=JSON.parse(await fs.readFile(source+'/workflow.json','utf8'));
const target=original.work.find(w=>w.status==='running'&&w.role==='roster_workflow_tool'&&w.operationState?.pending);
assert.ok(target,'Original active query required as the real interrupted-dispatch fixture');
const id='e121-isolated',directory=out+'/journeys',folder=path.join(directory,id);await fs.mkdir(folder,{recursive:true});
await fs.writeFile(folder+'/journey.json',JSON.stringify({workflowId:id,status:'paused',seed:{}}));
const forbidden=()=>assert.fail('Gate must not dispatch Provider/Native');
const makeJourney=()=>createRosterDecisionProductJourneyV1({directory,openWorkflow:forbidden,prepareSeed:forbidden,liveAvailable:()=>false});
let state=structuredClone(original);state.events=state.events.filter(e=>e.type==='dispatch');
// Isolate only the real writer/interruption/handoff seam, not Native replay.
const memory=new Map(),store={load:async()=>structuredClone(state),save:async v=>{state=structuredClone(v);},
 get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8')),
 put:async value=>{const ref=hash(JSON.stringify(value));memory.set(ref,structuredClone(value));return ref;}};
let stop=true,captured=null;
const openRun=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:original.scope,
 laboratory:{queryJointTemporal:forbidden,labDescriptor:()=>({sourceStateHash:original.scope.source,rulesRuntimeHash:original.scope.rules})},
 deliberation:{deliberate:forbidden},sessionId:id,shouldStopReadQuery:()=>stop,
 onRequest:request=>{captured=structuredClone(request);stop=true;}});
const save=async()=>{await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));await fs.writeFile(out+'/checkpoint.json.gz',gzipSync(JSON.stringify({state,memory:[...memory]})));};
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 const journey=await makeJourney();let command,escaped;
 await journey.withWorkflowWriter(id,async({ownership})=>{
  escaped=ownership;const run=await openRun();assert.equal(typeof run.returnInterruptedReadToMethod,'function','No product path returns an interrupted read without repeating its old parameters');
  command={workId:target.id,requestRef:target.operationState.pending.requestRef,reason:'Engineering fixture: intent contract repaired; stop old read without claiming its unrecorded result',ownership};
  if(!remaining){
  await assert.rejects(()=>run.returnInterruptedReadToMethod({...command,requestRef:'0'.repeat(64)}),/INTERRUPTED_READ_RETURN_INVALID/);
  await assert.rejects(()=>run.returnInterruptedReadToMethod({...command,ownership:{kind:'product_single_writer_lease',held:false}}),/INTERRUPTED_READ_RETURN_INVALID/);
  }
  const result=await run.returnInterruptedReadToMethod(command),current=(await run.inspect()).work.find(w=>w.id===target.id);
  if(!remaining){
  assert.equal(current.status,'needs_model_choice');assert.equal(current.operationState.pending,null);
  assert.deepEqual(current.interruptedReadReturn.originalPending,target.operationState.pending);
  assert.equal(current.attempt,target.attempt);assert.deepEqual(current.inputs,target.inputs);assert.deepEqual(current.operationState.interruptedQueryAttempts,target.operationState.interruptedQueryAttempts);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.draftRevision,original.draftRevision);
  const record=await store.get(result.resultRef);assert.equal(record.kind,'interpretation');assert.equal(record.value.status,'returned_to_model');assert.equal(record.value.receipt,undefined);
  assert.equal(record.value.queryRepair.originalQueryNotAnswered,true);assert.equal(record.value.queryRepair.nativeRetryAuthorized,false);
  await mark('same-product-leased-interruption-retains-pending-attempts-and-draft-without-native-result-or-query-replay');
  }
  const sync=await run.advance({concurrency:1});assert.equal(sync.pausedBeforeDispatch,true);
  const child=(await run.inspect()).work.find(w=>w.repairOf===target.id);assert.ok(child,'Normal product synchronization must route the unresolved read to its method owner');
  assert.equal(child.inputs.task.value.failure.code,'ROSTER_READ_QUERY_RETURNED_UNFINISHED');
  assert.ok(JSON.stringify(child.inputs.tools).includes('preferredAnchorTarget'));
  assert.deepEqual(child.inputs.task.value.originalWork,target.inputs.request.value);
  report.methodId=child.id;await fs.writeFile(out+'/handoff.json',JSON.stringify(child));
  await mark('ordinary-product-sync-delivers-old-request-and-new-source-contract-to-method-not-factual-success');
 });
 assert.equal(escaped.held,false);state=JSON.parse(JSON.stringify(state));
 const cold=await makeJourney();await cold.withWorkflowWriter(id,async({ownership})=>{
  const run=await openRun();await assert.rejects(()=>run.returnInterruptedReadToMethod({...command,ownership:escaped}),/INTERRUPTED_READ_RETURN_INVALID/);
  const same=await run.returnInterruptedReadToMethod({...command,ownership});assert.equal(same.alreadyReturned,true);
  assert.deepEqual((await run.recoverInterruptedQueries({ownership})).queued,[]);
  assert.equal(state.events.filter(e=>e.type==='interrupted_read_returned_to_method').length,1);
  await mark('cold-product-reuses-one-return-and-never-recovers-the-abandoned-query');
  stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:report.methodId});
  assert.ok(captured,'Must capture the actual read-role request before Provider dispatch');
  const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');assert.equal(assignment.workId,report.methodId);
  assert.ok(JSON.stringify(assignment).includes('preferredAnchorTarget'));
  assert.equal(assignment.inputs.task.value.failure.queryRepair.originalQueryNotAnswered,true);
  await fs.writeFile(out+'/method-request.json',JSON.stringify(captured));
  await mark('actual-method-request-preserves-unanswered-status-and-target-reference-capability-zero-provider');
 });
 report.pass=true;
}catch(error){report.pass=false;report.error=error.message.slice(0,2000);report.stack=error.stack?.split('\n').slice(0,6);process.exitCode=1;}
await save();console.log(JSON.stringify({out,...report}));
