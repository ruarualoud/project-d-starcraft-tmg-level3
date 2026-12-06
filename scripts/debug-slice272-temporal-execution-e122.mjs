import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {projectPregameTemporalOutcomeV1,classifyPregameTemporalObservationV1} from '../packages/roster-strategist/pregame-temporal-outcome-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),source=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const resultRef='f831bfa664a57a01c4cd08a66abb9b331855adf1b6cbed2c43512ca7af483b4d',replyRef='ff76cafb15285e41248f6e3c034da08c9a3a1fa24b6edfe5909677e5a6ce0ecf';
const out=await fs.mkdtemp(root+'/build/slice272-temporal-execution-e122-'),report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0,injectedReplies:0};
const getOriginal=async ref=>JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const native=(await getOriginal(resultRef)).value.receipt,paid=await getOriginal(replyRef);
let state,memory=new Map();const save=async()=>{await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));if(state)await fs.writeFile(out+'/checkpoint.json.gz',gzipSync(JSON.stringify({state,memory:[...memory]})));};
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 const diagnostics=projectPregameTemporalOutcomeV1(native),red=[];
 if(diagnostics?.executedProgress?.transitionRecordCount!==1999)red.push('Successful Native execution is absent from method summary');
 if(!classifyPregameTemporalObservationV1(native,'/receipt/witness'))red.push('Explicit null witness is incorrectly rejected as unknown fact');
 if(!classifyPregameTemporalObservationV1(native,'/receipt/nativeTransitions/0/nativeAction/actionType'))red.push('An exact recorded Native deploy cannot be selected as an observed action');
 assert.deepEqual(red,[]);
 assert.equal(diagnostics.executedProgress.singleTrajectory,false);assert.equal(diagnostics.executedProgress.markerControlObservationCount,184);
 assert.equal(diagnostics.executedProgress.successfulJointGoalCount,0);
 assert.ok(diagnostics.executedProgress.actions.some(a=>a.actionType==='deploy'&&a.unitId==='player1-marine-1'&&a.example.pointer==='/receipt/nativeTransitions/0'));
 assert.equal(classifyPregameTemporalObservationV1({...native,witness:{madeUp:true}},'/receipt/witness'),null);
 assert.equal(classifyPregameTemporalObservationV1(native,'/receipt/nativeTransitions/99999/nativeAction/actionType'),null);
 assert.equal(classifyPregameTemporalObservationV1({...native,resultStatus:'failed'},'/receipt/witness'),null);
 assert.equal(diagnostics.originalQuestionAnswered,false);assert.equal(diagnostics.negativeReachabilityProven,false);
 await mark('real-search-progress-and-null-witness-are-readable-without-global-proof-or-invalid-source-admission');
 const original=JSON.parse(await fs.readFile(source+'/workflow.json','utf8'));
 const target=original.work.find(w=>w.operationState?.calls?.at(-1)?.replyRef===replyRef);
 assert.ok(target);assert.equal(target.status,'needs_model_choice');report.methodId=target.id;
 const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
 const store={load:async()=>structuredClone(state),save:async v=>{state=structuredClone(v);},get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):getOriginal(ref),put:async v=>{const ref=digest(v);memory.set(ref,structuredClone(v));return ref;}};
 let captured=null,stop=false,mode='capture';
 const denied=()=>{report.nativeCalls++;assert.fail('No Native or real Provider call in E122');};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e122-isolated',laboratory:{queryJointTemporal:denied,labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},shouldStopReadQuery:()=>stop,
  onRequest:r=>{captured=structuredClone(r);if(mode==='capture')stop=true;},onReply:()=>{stop=true;},
  deliberation:{deliberate:async r=>{assert.equal(mode,'confirm');report.injectedReplies++;assert.equal(report.injectedReplies,1);return {output:structuredClone(paid.output),receipt:{providerKind:'offline_saved_reply_confirmation',paidProviderCall:false,contextHash:r.contextHash,roundKind:r.roundKind,sessionId:r.sessionId,roundIndex:r.roundIndex,outputHash:hash(paid.output),outputContractRef:r.responseFormat.outputContractRef}};}}});
 // Only the affected current role is driven. Other work and old receipts remain retained.
 state=structuredClone(original);state.events=state.events.filter(e=>e.type==='dispatch');
 let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.ok(captured);const assigned=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 const projected=assigned.inputs.task.value.failure.receipt.outcomeDiagnostics.executedProgress;
 assert.equal(projected.transitionRecordCount,1999);assert.equal(projected.markerControlObservationCount,184);
 assert.equal(projected.singleTrajectory,false);assert.equal(state.draftRef,original.draftRef);
 await fs.writeFile(out+'/actual-method-request.json',JSON.stringify(captured));
 await mark('same-product-method-request-delivers-actual-executed-progress-not-only-start-reserves');
 // Independent saved stop for unchanged paid reply revalidation; capture above grants nothing.
 state=structuredClone(original);state.events=state.events.filter(e=>e.type==='dispatch');memory=new Map();stop=false;mode='confirm';run=await make();
 await run.revalidateRoleReply({workId:target.id,reason:'E122 exact temporal empty-witness source classification; reuse immutable paid reply without Provider replay or strategic acceptance'});
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 let method=state.work.find(w=>w.id===target.id),value=method.resultRef?(await store.get(method.resultRef)).value:null;
 assert.notEqual(value?.status,'needs_local_correction',JSON.stringify(value));
 if(method.status==='needs_model_choice'){
  assert.equal(value.status,'evidence_reads_pending_recheck',JSON.stringify(value));stop=false;
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});method=state.work.find(w=>w.id===target.id);value=(await store.get(method.resultRef)).value;
 }
 assert.equal(method.status,'evidence_ready',JSON.stringify(value));
 assert.equal(value.experimentConclusion.status,'blocked');assert.equal(method.operationState.correction,null);
 assert.equal(state.draftRef,original.draftRef);assert.notEqual(state.acceptanceGranted,true);
 assert.equal(method.operationState.calls.filter(c=>c.replyRef===replyRef).length,1);
 report.returnedConclusionStatus=value.experimentConclusion.status;report.verifiedFacts=method.operationState.verifiedNativeFacts?.length;
 await mark('unchanged-paid-reply-clears-false-null-error-through-product-not-plan-or-strategy-approval');
 const before={draftRef:state.draftRef,resultRef:method.resultRef,calls:method.operationState.calls.length,reads:method.operationState.reads.length};
 state=JSON.parse(JSON.stringify(state));run=await make();const cold=(await run.inspect()).work.find(w=>w.id===target.id);
 assert.deepEqual({draftRef:state.draftRef,resultRef:cold.resultRef,calls:cold.operationState.calls.length,reads:cold.operationState.reads.length},before);
 assert.equal(report.nativeCalls,0);assert.equal(report.providerCalls,0);
 await mark('cold-product-retains-result-reads-calls-and-draft-without-native-or-provider-replay');report.pass=true;
}catch(error){report.pass=false;report.error=error.message;report.stack=error.stack?.split('\n').slice(0,7);process.exitCode=1;}
await save();console.log(JSON.stringify({out,...report}));
