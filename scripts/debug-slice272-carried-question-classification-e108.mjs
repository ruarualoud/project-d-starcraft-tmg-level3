import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=new URL('../',import.meta.url).pathname,source=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'build/slice272-carried-question-classification-e108-'),oldId='final-review:r25:plan_continuity',qid='review-resolution:r24:decision:required:1',copy=structuredClone;
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);let state=copy(original),memory=new Map();
const resume=process.argv[2]??null;
if(resume){state=JSON.parse(await fs.readFile(resume+'/checkpoint.json','utf8'));for(const f of await fs.readdir(resume+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(resume+'/artifacts/'+f,'utf8')));}
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedReplies:0};
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref;}};
let mode='capture',captured,stop=false,output;
try{
 const old=state.work.find(w=>w.id===oldId),oldResult=await get(old.resultRef),paid=await get(oldResult.value.originalReplyRef);
 assert.equal(old.status,'evidence_ready');assert.equal(oldResult.value.checks.find(c=>c.checkId===qid).dataQuestions.length,0);
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('Native/Builder must not execute');},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e108-carried-question',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);if(mode==='capture')stop=true;},onReply:()=>{stop=true;},deliberation:{deliberate:async request=>{assert.equal(mode,'inject');report.injectedReplies++;let delivered=copy(output);if(request.responseFormat.schemaName==='roster_workflow_review_semantic_repair_v1'){const patch=request.promptNodes.find(n=>n.kind==='review_semantic_repair');delivered={action:'repair',publicReason:output.publicReason,reads:[],catalogueQueries:[],checkPatches:output.checks.filter(c=>patch.flaggedCheckIds.includes(c.checkId)).map(replacement=>({checkId:replacement.checkId,reasonKind:'reported_error',changeReason:'Offline injection supplies the previously omitted explicit question classification; no new fact or strategy claim.',replacement}))};}return {output:delivered,receipt:{providerKind:'offline_injected_review',paidProviderCall:false,contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(delivered),outputContractRef:request.responseFormat.outputContractRef}};}}});
 let run=await make(),upgraded;
 if(!resume){const assessment=await run.finalAssessment();
 assert(assessment.semanticIssues.some(i=>i.checkId===qid&&i.code==='carried_question_resolution_missing'),'Original paid supported verdict silently discharges the author necessary_fact without classifying it');
 assert.equal(assessment.readyForRelease,false);
 report.checks.push('Same Product does not accept the actual empty-classification carried-question verdict; original paid result preserved');
 await run.requestFinalReviews();upgraded=state.work.filter(w=>w.reviewDomain==='plan_continuity'&&w.draftRevision===25).at(-1);
 assert.equal(upgraded.reviewRound,2);assert.equal(upgraded.inputs.review.value.carriedQuestionResolutionVersion,1);
 const obligation=upgraded.inputs.review.value.obligations.find(o=>o.checkId===qid);
 assert(obligation.carriedQuestionOrigins.some(o=>o.classification==='necessary_fact'&&o.publicReason.includes('adopted round-2 hold claim')));
 mode='capture';stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:upgraded.id});
 const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assert.equal(captured.roleCommunication.workId,upgraded.id);
 assert(JSON.stringify(assignment).includes('adopted round-2 hold claim'));
 await fs.writeFile(out+'/request.json',JSON.stringify(captured));
 // This injection is the real prior reply, not a fresh model or fabricated Rules receipt.
 mode='inject';output=copy(paid.output);stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:upgraded.id});
 // Existing automatic source reads can require a confirmation boundary.
 let current=state.work.find(w=>w.id===upgraded.id);
 if(!current.operationState.correction){stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:upgraded.id});current=state.work.find(w=>w.id===upgraded.id);}
 assert(current.operationState.correction?.errors.some(e=>e.code==='carried_question_resolution_missing'));
 assert.equal(current.status,'needs_model_choice');assert.equal(state.draftRef,original.draftRef);
 report.checks.push('Same Product delivers original classification/reason and rejects the saved empty-classification reply through the existing local correction lane');
 await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts');
 for(const[ref,value]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(value));
 state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));memory=new Map();
 for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
 run=await make();mode='capture';stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:upgraded.id});
 assert(JSON.stringify(captured).includes('carried_question_resolution_missing'));await fs.writeFile(out+'/cold-request.json',JSON.stringify(captured));
 }else{upgraded=state.work.filter(w=>w.reviewDomain==='plan_continuity'&&w.draftRevision===25).at(-1);report.reusedPassedEvidence=resume;}
 // Explicit synthetic reviewer interpretation: leave each carried obligation unresolved.
 // This tests routing only; it does not decide production semantics or invent Native facts.
 output=copy(paid.output);
 for(let i=0;i<upgraded.inputs.review.value.obligations.length;i++){
  const o=upgraded.inputs.review.value.obligations[i];if(!o.originQuestionIds?.length)continue;
  output.checks[i].verdict='needs_evidence';
  output.checks[i].publicReason='E108 offline injection: preserve this original question as unresolved; no claim of new evidence or production verdict.';
  output.checks[i].dataQuestions=[{question:o.question,classification:'necessary_fact',publicReason:'E108 routing injection: the original obligation remains open; do not infer truth or approve Plan.',evidenceNumbers:[]}];
 }
 mode='inject';stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:upgraded.id});
 let finalWork=state.work.find(w=>w.id===upgraded.id);
 await fs.writeFile(out+'/after-injected-reply.json',JSON.stringify({status:finalWork.status,correction:finalWork.operationState.correction,result:finalWork.resultRef?await get(finalWork.resultRef):null},null,2));
 if(finalWork.status==='needs_model_choice'&&!finalWork.operationState.correction){
   // A source-read result is a normal operation boundary, not a failed verdict.
   const intermediate=await get(finalWork.resultRef);
   assert.equal(intermediate.value?.status,'reads_completed');
   stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:upgraded.id});
   finalWork=state.work.find(w=>w.id===upgraded.id);
 }
 const current=finalWork;
 assert.equal(current.status,'evidence_ready');assert.equal(current.operationState.correction,null);
 const final=await run.finalAssessment();const issue=final.semanticIssues.find(i=>i.workId===upgraded.id&&i.checkId===qid);
 assert(issue);assert.equal(issue.dataQuestions[0].classification,'necessary_fact');
 assert.equal(final.readyForRelease,false);assert.equal(state.draftRef,original.draftRef);assert.equal(report.nativeCalls,0);
 assert.equal(state.work.find(w=>w.id===oldId).resultRef,old.resultRef);assert.deepEqual(await get(old.resultRef),oldResult);
 await fs.writeFile(out+'/final-assessment.json',JSON.stringify(final));
 report.checks.push('Cold Product retains correction and accepts explicit unresolved classification; parent assessment preserves the exact necessary question, no Plan approval or old verdict rewriting');
 report.status='passed';
}catch(e){await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,value]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(value));report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
