import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import * as communication from '../packages/roster-strategist/roster-role-communication-v1.mjs';
import {projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {rosterStrategyProgressErrorsV1} from '../packages/roster-strategist/roster-strategy-progress-contract-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e137-current.json'));
const source=nav.workflowDirectory,original=await fs.readFile(source+'/workflow.json');
const byteHash=v=>createHash('sha256').update(v).digest('hex'),originalHash=byteHash(original);
const out=await fs.mkdtemp(root+'build/slice272-rejected-rationale-e138-');
const report={checks:[],providerCalls:0,injectedReplies:0,nativeCalls:0,originalWrites:0,
 fixture:'Original D read-only; same Product Run, actual retained sources; one explicit offline read command, no fabricated Native facts.'};
let state=JSON.parse(original),memory=new Map(),stop=false,captured=null,mode='capture',selectedRead=null;
state.events=state.events.filter(e=>e.type==='dispatch');
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const store={load:async()=>copy(state),save:async s=>{state=copy(s)},get,
 put:async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e138-rationale',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);if(mode==='capture')stop=true;},onReply:()=>{stop=true;},
 deliberation:{deliberate:async request=>{
   assert.equal(mode,'read-once');assert.equal(++report.injectedReplies,1,'Only the specifically injected read is permitted');
   const output={action:'read',publicReason:'工程注入：通过既有reader读回上一失败提案的公开理由，不把它当事实或当前权限。',
     reads:[selectedRead],catalogueQueries:[],questionUpdates:[],newQuestions:[],decision:null,
     ...(request.responseFormat.schema.properties.questionMerges?{questionMerges:[]}:{})};
   return {output,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
     contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(output)}};
 }}});
const mark=async name=>{report.checks.push(name);await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
 await fs.writeFile(out+'/checkpoint.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured,selectedRead,report})));
 console.log(name);};
const assignmentOf=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const commandOf=r=>r.promptNodes.find(n=>n.kind==='strategy_semantic_repair');
const at=(value,pointer)=>pointer.split('/').slice(1).reduce((v,key)=>v?.[key.replaceAll('~1','/').replaceAll('~0','~')],value);
try{
 const before=copy(state.work.find(w=>w.id===nav.taskId)),saved=await get(nav.lastLive.requestRef);
 let run=await make();
 await run.resumeRoleCorrection({workId:nav.taskId,reason:'Isolated E138 input-view bug reproduction; no real Provider or production recovery.'});
 const advanced=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.taskId});
 assert.ok(captured,JSON.stringify({advanced,failure:state.work.find(w=>w.id===nav.taskId)?.failure}));
 const command=commandOf(captured),prior=command.questions;
 assert.equal(command.rationaleViewVersion,1,'Rejected public reasons still occupy the current author command body');
 assert.ok(prior.every(q=>!Object.hasOwn(q,'publicReason')&&q.priorReason?.source==='deferred_context'));
 const originalQuestions=captured.strategyRepairState.retainedQuestionLedger??captured.strategyRepairState.originalOutput.decisions[0].dataQuestions;
 for(const q of prior){
   const old=originalQuestions[q.questionNumber-1],{priorReason,questionNumber,...shown}=q;
   const {publicReason,...unchanged}=old;assert.deepEqual(shown,unchanged);
   const entry=captured.roleCommunication.evidenceNumbers.find(e=>e.number===priorReason.evidenceNumber);
   assert.equal(at(await get(entry.artifactRef),priorReason.pointer),publicReason);
 }
 assert.deepEqual(assignmentOf(captured).inputs.wholeDraft,assignmentOf(saved).inputs.wholeDraft);
 assert.deepEqual(captured.promptNodes.find(n=>n.kind==='authoritative_decision_facts'),saved.promptNodes.find(n=>n.kind==='authoritative_decision_facts'));
 assert.deepEqual(captured.responseFormat,saved.responseFormat);
 assert.deepEqual(state.work.find(w=>w.id===nav.taskId).operationState.calls,before.operationState.calls);
 await fs.writeFile(out+'/request.json.gz',gzipSync(JSON.stringify(captured)));
 await mark('same-product-current-ledger-retained-historical-reasons-exactly-readable');
 // View eligibility is structural, never a natural-language deletion rule.
 const directory=saved.roleCommunication.evidenceNumbers;
 const project=r=>communication.prepareRosterAuthorDecisionViewV1({request:r,directory,readArtifact:get});
 for(const change of ['other-role','other-error','wrong-source','wrong-original-reply']){
   const input=copy(saved);
   if(change==='other-role'){input.roundKind='roster_workflow_fact_summary';assignmentOf(input).role=input.roundKind;}
   if(change==='other-error')input.promptNodes.find(n=>n.kind==='local_contract_feedback').errors=[{code:'evidence_not_read'}];
   if(change==='wrong-source')input.promptNodes.find(n=>n.kind==='local_correction_context').source.evidenceId='wrong';
   if(change==='wrong-original-reply')commandOf(input).originalReplyRef='wrong';
   assert.deepEqual(await project(input),input,change+' must preserve its original role/input');
 }
 const oldReply=await get(nav.lastLive.replyRef),mapped=projectRosterAuthorCommandV1({request:captured,output:oldReply.output});
 assert.deepEqual(mapped.errors,[]);
 assert.ok(rosterStrategyProgressErrorsV1({contract:captured.promptNodes.find(n=>n.kind==='strategy_progress_contract'),
   decision:mapped.output.decisions[0]}).some(e=>e.code==='strategy_required_work_has_no_next_step'));
 await mark('wrong-role-error-source-reply-unmodified-old-no-next-step-still-rejected');
 const ref=prior[0].priorReason;selectedRead={evidenceNumber:ref.evidenceNumber,pointer:ref.pointer};
 const sourceEntry=captured.roleCommunication.evidenceNumbers.find(e=>e.number===ref.evidenceNumber);
 const expected=at(await get(sourceEntry.artifactRef),ref.pointer);
 mode='read-once';stop=false;captured=null;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.taskId});
 const w=state.work.find(w=>w.id===nav.taskId),read=w.operationState.reads.find(r=>r.evidenceId===sourceEntry.id&&r.pointer===ref.pointer);
 assert.ok(read,JSON.stringify({status:w.status,failure:w.failure,correction:w.operationState.correction}));
 const readResult=await get(read.resultRef);assert.equal(readResult.status,'read');assert.equal(readResult.value,expected);
 assert.equal(state.draftRef,JSON.parse(original).draftRef);
 await mark('same-product-injected-read-fetches-exact-history-without-draft-or-fact-approval');
 const cold=JSON.parse(gunzipSync(await fs.readFile(out+'/checkpoint.json.gz')));state=cold.state;memory=new Map(cold.memory);
 mode='capture';stop=false;captured=null;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.taskId});
 assert.ok(captured,'Cold product did not return to the author');
 const coldWork=state.work.find(w=>w.id===nav.taskId);
 assert.ok(coldWork.operationState.reads.some(r=>r.evidenceId===sourceEntry.id&&r.pointer===ref.pointer));
 assert.equal(coldWork.operationState.calls.length,before.operationState.calls.length+1);
 assert.equal(state.draftRef,JSON.parse(original).draftRef);
 assert.equal(byteHash(await fs.readFile(source+'/workflow.json')),originalHash);
 assert.equal(report.injectedReplies,1);assert.equal(report.providerCalls,0);
 await fs.writeFile(out+'/cold-request.json.gz',gzipSync(JSON.stringify(captured)));
 await mark('cold-author-return-preserves-read-original-calls-and-original-D-bytes');report.pass=true;
}catch(error){await fs.writeFile(out+'/failure-state.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured,selectedRead,report})));
 report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
