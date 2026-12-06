// C's saved investigate command was rejected solely for one extra null.
// Replay that concrete reply at the Product Run boundary, never into production.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterComparisonControlCommandV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2');
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes);
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const request=await get('02c20260935096140562a390da523170440dbb3db8b85ea98f9b1f670e4de0d9');
const reply=await get('1f34da1795ac3746c5fc4e47954350b6a1f1457968daf8fa3f94b8ba7853496b');
const beforeReply=copy(reply),out=await fs.mkdtemp(path.join(root,'build/slice272-null-command-e35-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,injectedReplies:0,productionWrites:0};
let saveCheckpoint=null;
try{
 const mapped=projectRosterComparisonControlCommandV1({request,output:reply.output});
 assert.deepEqual(mapped.errors,[],'A schema-unknown null must not force strategic re-authoring');
 const expected=copy(reply.output.operation.request);delete expected.proofContract.obligations[0].planClaimPathNote;
 assert.equal(mapped.output.decisions[0].disposition,'investigate');
 assert.deepEqual(mapped.output.decisions[0].nextInvestigation,expected);
 assert.deepEqual(mapped.projection.filter(p=>p.rule==='schema_unknown_null_projection_v1').map(p=>p.from),
  ['/operation/request/proofContract/obligations/0/planClaimPathNote']);
 assert.deepEqual(reply,beforeReply);
 report.checks.push('原付费回复不变；仅投影一个无合同意义的null；调查操作、候选与证明范围逐值保留');
 // Concrete error variants: non-null unknown data or invalid required fields
 // cannot be silently repaired by the new projection.
 for(const value of ['change the candidate',false,0,{},[]]){
  const bad=copy(reply.output);bad.operation.request.proofContract.obligations[0].planClaimPathNote=value;
  assert.equal(projectRosterComparisonControlCommandV1({request,output:bad}).errors[0]?.code,'comparison_control_schema');
 }
 const required=copy(reply.output);required.operation.request.proofContract.obligations[0].questionNumber=null;
 assert.equal(projectRosterComparisonControlCommandV1({request,output:required}).errors[0]?.code,'comparison_control_schema');
 report.checks.push('未知非空字段及必填字段null仍拒绝，不吞战略内容或生成必填值');

 let state=copy(original),captured=null,stop=false,captureOnly=false;const memory=new Map();
 const store={load:async()=>copy(state),save:async s=>{state=copy(s);},
  get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),
  put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
 const id=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId;
 // Isolated pre-first-author state. No paid later correction/source reads leak
 // into this replay; only already-present source artifacts are readable.
 state.work=state.work.filter(w=>!w.id.startsWith(id+':')&&!w.id.endsWith(':decision-value:2b9c19ed665db2164dea'));
 const firstContext=state.evidence.findIndex(e=>e.id.startsWith('role-context:'+id+':'));
 assert(firstContext>=0);state.evidence=state.evidence.slice(0,firstContext);
 const owner=state.work.find(w=>w.id===id);owner.status='ready';owner.resultRef=null;
 for(const key of ['draftOutcomeRef','inputRef','dispatchKey','failure','branchReturnRef'])delete owner[key];
 owner.operationState={version:1,turn:0,reads:[],calls:[],deliveredReads:[],correction:null,consecutiveCorrections:0,pending:null};
 state.events=[];const beforeDraft=state.draftRef;
 const descriptor=await get(original.evidence.find(e=>e.id==='tool-contract:f78f94e6356987e1fe12599a20a1982055c55a6a0f3c4718df0f0b10a256e94f').artifactRef);
 const participants=await get(original.evidence.find(e=>e.id==='participant-source:366c1312c7abfff06fa5961aaed997a7cf323f5a9d134ab879d08cc721fa75bc').artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder/paid Provider in the engineering handoff gate');};
 const lab={...Object.fromEntries(descriptor.operations.map(row=>[row.method,deny])),
  labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
  describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries)};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e35-saved-null-command',
  laboratory:lab,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,
  onRequest:r=>{captured=copy(r);if(captureOnly)stop=true;},onReply:()=>{stop=true;},
  deliberation:{async deliberate(){report.injectedReplies++;assert(report.injectedReplies<=2,'No correction loop');
   return {output:copy(reply.output),receipt:{...copy(reply.receipt),sessionId:captured.sessionId,contextHash:captured.contextHash,
    roundKind:captured.roundKind,roundIndex:captured.roundIndex,outputContractRef:copy(captured.responseFormat.outputContractRef),
    providerKind:'saved_reply_engineering_replay',paidProviderCall:false}};}}});
 const run=await make();saveCheckpoint=()=>fs.writeFile(path.join(out,'checkpoint.json'),JSON.stringify({state,artifacts:[...memory],captured}));
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
 let actual=state.work.find(w=>w.id===id);
 if(actual.status==='needs_model_choice'){
  const pending=await store.get(actual.resultRef);
  assert(['evidence_reads_pending_recheck','reads_completed'].includes(pending.value?.status),JSON.stringify(pending).slice(0,1500));
  stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});actual=state.work.find(w=>w.id===id);
 }
 assert.equal(actual.status,'evidence_ready',JSON.stringify(actual.operationState?.correction??actual.failure??{}).slice(0,1800));
 const result=await store.get(actual.resultRef);
 assert.deepEqual(result.value.decisions[0].nextInvestigation,expected);
 assert.equal(result.value.decisions[0].mutation,null);
 const child=state.work.find(w=>w.investigationFor===id);assert(child,'Product must dispatch the model-selected candidate inquiry');
 assert.equal(state.draftRef,beforeDraft);
 report.checks.push('同Product原命令经必要补读后入队原候选事实调查，不走战略重写／不改Plan和军表');
 captureOnly=true;stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:child.id});
 const next=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');assert.equal(next.workId,child.id);
 assert.deepEqual(next.inputs.builderCandidateAuthority.value.query,expected.candidateQuery);
 assert.deepEqual(next.inputs.question.value.necessaryQuestions,[expected.expectedNewObservation]);
 const beforeCold=copy(state.work);const cold=await make();assert.deepEqual((await cold.inspect()).work,beforeCold);
 assert.equal(state.draftRef,beforeDraft);assert.equal(report.nativeCalls,0);
 report.checks.push('实际后继请求的候选与局部问题一致；冷恢复不重复派发，不授予合法性或策略通过');
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
if(saveCheckpoint)await saveCheckpoint();
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
assert.deepEqual(reply,beforeReply);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
