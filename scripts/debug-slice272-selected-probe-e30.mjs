// Reproduce C's exact optional-probe candidate inquiry at the product boundary.
// Only the external model is replayed; Native, paid Provider and source writes are forbidden.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterComparisonControlCommandV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
import {rosterDecisionInvestigationErrorV1,rosterDecisionInquiryDispatchV1} from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
import {rosterComparisonRedesignErrorsV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2');
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes);
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const request=await get('1b054052ab78984d8d5c5faec118d2b82fd34d0039c4d1c31664e7344bcc3bd5');
const reply=await get('7c1c69e67fbd287ab2320cd77e574c59cd7fa9afdc6c6425dbe3601a8d129823');
const out=await fs.mkdtemp(path.join(root,'build/slice272-selected-probe-e30-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,injectedReplies:0,productionWrites:0};
let saveCheckpoint=null;
try{
 const projected=projectRosterComparisonControlCommandV1({request,output:reply.output});
 assert.deepEqual(projected.errors,[]);const decision=projected.output.decisions[0];
 if(!process.argv.includes('--product-only')&&!process.argv.includes('--handoff-only')){
 assert.equal(decision.dataQuestions[0].classification,'optional_probe');
 const issue=rosterDecisionInvestigationErrorV1(decision,{requiredProofContractVersion:1,requiredCandidateQueryVersion:1});
 assert.equal(issue,null,'Explicit bounded candidate audit must not require relabelling its optional parent as a release-blocking fact');
 report.checks.push('原7c1c69e的具体候选及完整局部事实授权不因父optional_probe被误拦');
 const missing=copy(decision);delete missing.nextInvestigation.proofContract;
 assert.equal(rosterDecisionInvestigationErrorV1(missing)?.code,'investigation_proof_contract_required');
 for(const classification of ['answered_fact','author_decision','future_condition']){
  const negative=copy(decision);negative.dataQuestions[0].classification=classification;
  assert.equal(rosterDecisionInvestigationErrorV1(negative)?.code,'bounded_investigation_authorization_invalid');
 }
 const retained=copy(decision);retained.disposition='retain';retained.nextInvestigation=null;
 assert.equal(rosterDecisionInquiryDispatchV1(retained).dispatch,false);
 }else report.reusedChecks='lPabvI: selected-probe authorization, missing-proof/classification negatives and no implicit dispatch; not rerun';
 const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 if(!process.argv.includes('--handoff-only')){
 // C has not reached a frozen experiment design yet. Inject a NOT AUTHORIZED
 // preflight state for this negative; do not misreport C's value-review stop as
 // a preflight contract it never received.
 const contract={...copy(request.promptNodes.find(n=>n.kind==='comparison_redesign_contract')),
  executionAuthority:{status:'not_authorized'}},paired=copy(decision);
 paired.nextInvestigation.proofContract.obligations[0].observation='conditional_comparison';
 paired.nextInvestigation.proofContract.obligations[0].proofRequirement='paired_comparison';
 assert.equal(rosterComparisonRedesignErrorsV1({contract,decision:paired})[0]?.code,'comparison_preflight_blocks_measurement');
 report.checks.push('显式注入NOT_AUTHORIZED前置状态，paired comparison不被旁路放行');
 }else report.reusedPreflight='cqS3OH: unauthorized paired-comparison negative passed; not rerun';

 let state=copy(original),captured=null,stop=false,captureOnly=false;
 const memory=new Map(),rawHash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
 const store={load:async()=>copy(state),save:async s=>{state=copy(s);},get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),
  put:async v=>{const ref=rawHash(v);memory.set(ref,copy(v));return ref;}};
 const id=assignment.workId,sourceWork=original.work.find(w=>w.id===id);
 // Isolated replay of the pre-author boundary, not recovery of production.
 // Remove only consequences of this already-observed turn and hold no new source facts.
 state.work=state.work.filter(w=>!w.id.startsWith(id+':')&&!w.id.endsWith(':decision-value:d22ec8d752449552823c'));
 const firstContext=state.evidence.findIndex(e=>e.id.startsWith('role-context:'+id+':'));
 assert(firstContext>=0);state.evidence=state.evidence.slice(0,firstContext);
 const owner=state.work.find(w=>w.id===id);owner.status='ready';owner.resultRef=null;
 for(const key of ['draftOutcomeRef','inputRef','dispatchKey','failure','branchReturnRef'])delete owner[key];
 owner.operationState={version:1,turn:0,reads:copy(sourceWork.operationState.reads),calls:[],
  deliveredReads:copy(sourceWork.operationState.deliveredReads),correction:null,consecutiveCorrections:0,pending:null};
 state.events=[];
 const beforeDraft=state.draftRef;
 const descriptor=await get(original.evidence.find(e=>e.id==='tool-contract:f78f94e6356987e1fe12599a20a1982055c55a6a0f3c4718df0f0b10a256e94f').artifactRef);
 const participants=await get(original.evidence.find(e=>e.id==='participant-source:366c1312c7abfff06fa5961aaed997a7cf323f5a9d134ab879d08cc721fa75bc').artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder execution in this handoff gate');};
 const lab={...Object.fromEntries(descriptor.operations.map(row=>[row.method,deny])),
  labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
  describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries)};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e30-selected-probe-injected',
  laboratory:lab,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
  shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);if(captureOnly)stop=true;},onReply:()=>{stop=true;},
  deliberation:{async deliberate(){report.injectedReplies++;assert(report.injectedReplies<=2,'No indefinite replay');
   return {output:copy(reply.output),receipt:{...copy(reply.receipt),sessionId:captured.sessionId,contextHash:captured.contextHash,
    roundKind:captured.roundKind,roundIndex:captured.roundIndex,outputContractRef:copy(captured.responseFormat.outputContractRef),
    providerKind:'saved_reply_engineering_replay',paidProviderCall:false}};}}});
 const run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
 saveCheckpoint=()=>fs.writeFile(path.join(out,'handoff-checkpoint.json'),JSON.stringify({state,artifacts:[...memory],captured})+'\n');
 let actual=state.work.find(w=>w.id===id);
 if(actual.status==='needs_model_choice'){
  const pending=await store.get(actual.resultRef);
  assert(['evidence_reads_pending_recheck','reads_completed'].includes(pending.value?.status),JSON.stringify(pending).slice(0,1200));
  stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});actual=state.work.find(w=>w.id===id);
 }
 assert.equal(actual.status,'evidence_ready',JSON.stringify(actual.operationState?.correction??actual.failure??{}).slice(0,1600));
 const result=await store.get(actual.resultRef);assert.deepEqual(result.value.decisions[0].nextInvestigation,decision.nextInvestigation);
 assert.equal(result.value.decisions[0].dataQuestions[0].classification,'optional_probe');
 const child=state.work.find(w=>w.investigationFor===id);assert(child,'Actual Product must enqueue the selected local inquiry');
 assert.equal(state.draftRef,beforeDraft);
 await fs.writeFile(path.join(out,'parent-checkpoint.json'),JSON.stringify({state,artifacts:[...memory],childId:child.id})+'\n');
 report.checks.push('同Product真实作者回放→同候选事实子任务入队，父可选分类／军表／Plan不变');
 captureOnly=true;stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:child.id});
 const next=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');assert.equal(next.workId,child.id);
 assert.deepEqual(next.inputs.builderCandidateAuthority.value.query,decision.nextInvestigation.candidateQuery);
 assert.deepEqual(next.inputs.question.value.necessaryQuestions,[decision.nextInvestigation.expectedNewObservation]);
 assert.equal(next.inputs.question.value.parentObligations.decisionRelevance[0].classification,'optional_probe');
 assert.equal(next.inputs.question.value.parentObligations.resolvedByLocalAnswer,false);
 const beforeCold=copy(state.work);const cold=await make();assert.deepEqual((await cold.inspect()).work,beforeCold);
 assert.equal(state.draftRef,beforeDraft);assert.equal(report.nativeCalls,0);
 report.checks.push('方法实际请求仅收到局部审计谓词与作者候选；父比较未解；冷读取不重复派发／改稿');
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
if(saveCheckpoint)await saveCheckpoint();
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
