import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {focusRosterWorkflowCorrectionRequestV1} from '../packages/roster-strategist/roster-workflow-correction-context-v1.mjs';
import {projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {rosterStrategyProgressErrorsV1} from '../packages/roster-strategist/roster-strategy-progress-contract-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e138-current.json'));
const source=nav.workflowDirectory,original=await fs.readFile(source+'/workflow.json');
const byteHash=v=>createHash('sha256').update(v).digest('hex'),originalHash=byteHash(original);
const out=await fs.mkdtemp(root+'build/slice272-rejected-rationale-e139-');
const report={checks:[],providerCalls:0,injectedReplies:0,nativeCalls:0,originalWrites:0,
 fixture:'Original D read-only; same Product Run, actual retained sources; one explicit offline read command, no fabricated Native facts.'};
let state=JSON.parse(original),memory=new Map(),stop=false,captured=null,mode='capture',selectedRead=null;
state.events=state.events.filter(e=>e.type==='dispatch');
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const store={load:async()=>copy(state),save:async s=>{state=copy(s)},get,
 put:async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e139-rationale',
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
 const assigned=assignmentOf(captured),local=captured.promptNodes.find(n=>n.kind==='local_correction_context');
 assert.equal(local.scopedOwnerBackground?.version,1,'Scoped correction still inlines the global readiness and prior author ledger');
 const refs=[{name:'requirements.strategyQuestions',value:assigned.inputs.requirements.value.strategyQuestions},
  ...['previousAuthor','completedInquiryDecision0','completedInquiryDecision1','completedInquiryDecision2'].map(name=>({name,value:assigned.inputs[name]}))];
 for(const {name,value}of refs){
   assert.equal(value.source,'deferred_context',name);
   const entry=captured.roleCommunication.evidenceNumbers.find(e=>e.number===value.evidenceNumber);
   const body=await get(entry.artifactRef),originalValue=at(body,value.pointer);
   const expectedValue=name==='requirements.strategyQuestions'?assignmentOf(saved).inputs.requirements.value.strategyQuestions:assignmentOf(saved).inputs[name];
   assert.deepEqual(originalValue,expectedValue,name+' exact recovery');
 }
 const current=copy(assigned.inputs.requirements.value),old=copy(assignmentOf(saved).inputs.requirements.value);
 delete current.strategyQuestions;delete old.strategyQuestions;assert.deepEqual(current,old);
 assert.deepEqual(assigned.inputs.wholeDraft,assignmentOf(saved).inputs.wholeDraft);
 assert.deepEqual(assigned.inputs.reviewIssues,assignmentOf(saved).inputs.reviewIssues);
 assert.deepEqual(captured.promptNodes.find(n=>n.kind==='authoritative_decision_facts'),saved.promptNodes.find(n=>n.kind==='authoritative_decision_facts'));
 assert.deepEqual(captured.responseFormat,saved.responseFormat);
 assert.deepEqual(state.work.find(w=>w.id===nav.taskId).operationState.calls,before.operationState.calls);
 await fs.writeFile(out+'/request.json.gz',gzipSync(JSON.stringify(captured)));
 await mark('same-product-local-owner-background-exact-read-current-plan-facts-mechanical-authority-retained');
 const entry=captured.roleCommunication.evidenceNumbers.find(e=>e.number===local.source.evidenceNumber),full=await get(entry.artifactRef);
 for(const change of ['other-role','wrong-group','no-authority','reviewer-authorizes']){
   const input=copy(full),auth=assignmentOf(input).inputs.reviewResolutionAuthorization;
   if(change==='other-role')assignmentOf(input).role='roster_workflow_fact_summary';
   if(change==='wrong-group')auth.value.groupId='wrong';
   if(change==='no-authority')delete assignmentOf(input).inputs.reviewResolutionAuthorization;
   if(change==='reviewer-authorizes')auth.value.reviewerAuthorizesExperiments=true;
   const result=await focusRosterWorkflowCorrectionRequestV1({request:input,directory:full.roleCommunication?.evidenceNumbers??[],
     publishContext:async()=>({id:'role-context:'+nav.taskId+':offline-negative',evidenceNumber:999999,title:'offline negative source',kind:'interpretation'})});
   assert.equal(result.request.promptNodes.find(n=>n.kind==='local_correction_context')?.scopedOwnerBackground,undefined,change);
   assert.ok(Array.isArray(assignmentOf(result.request).inputs.requirements.value.strategyQuestions),change+' preserves global ledger');
 }
 const oldReply=await get(nav.lastLive.replyRef),mapped=projectRosterAuthorCommandV1({request:captured,output:oldReply.output});
 assert.deepEqual(mapped.errors,[]);
 assert.ok(rosterStrategyProgressErrorsV1({contract:captured.promptNodes.find(n=>n.kind==='strategy_progress_contract'),decision:mapped.output.decisions[0]})
  .some(e=>e.code==='strategy_required_work_has_no_next_step'));
 await mark('wrong-role-and-authority-unchanged-original-required-work-gate-preserved');
 const ref=assigned.inputs.requirements.value.strategyQuestions;
 selectedRead={evidenceNumber:ref.evidenceNumber,pointer:ref.pointer+'/0'};
 const sourceEntry=captured.roleCommunication.evidenceNumbers.find(e=>e.number===ref.evidenceNumber);
 const expected=at(await get(sourceEntry.artifactRef),selectedRead.pointer);
 mode='read-once';stop=false;captured=null;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.taskId});
 const w=state.work.find(w=>w.id===nav.taskId),read=w.operationState.reads.find(r=>r.evidenceId===sourceEntry.id&&r.pointer===selectedRead.pointer);
 assert.ok(read,JSON.stringify({status:w.status,failure:w.failure,correction:w.operationState.correction}));
 const readResult=await get(read.resultRef);assert.equal(readResult.status,'read');assert.deepEqual(readResult.value,expected);
 assert.equal(state.draftRef,JSON.parse(original).draftRef);
 await mark('same-product-injected-read-fetches-exact-old-question-without-reopening-it');
 const cold=JSON.parse(gunzipSync(await fs.readFile(out+'/checkpoint.json.gz')));state=cold.state;memory=new Map(cold.memory);
 mode='capture';stop=false;captured=null;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.taskId});
 assert.ok(captured,'Cold product did not return to the author');
 const coldWork=state.work.find(w=>w.id===nav.taskId);
 assert.ok(coldWork.operationState.reads.some(r=>r.evidenceId===sourceEntry.id&&r.pointer===selectedRead.pointer));
 assert.equal(coldWork.operationState.calls.length,before.operationState.calls.length+1);
 assert.equal(state.draftRef,JSON.parse(original).draftRef);
 assert.equal(byteHash(await fs.readFile(source+'/workflow.json')),originalHash);
 assert.equal(report.injectedReplies,1);assert.equal(report.providerCalls,0);
 await fs.writeFile(out+'/cold-request.json.gz',gzipSync(JSON.stringify(captured)));
 await mark('cold-author-return-preserves-read-original-calls-and-original-D-bytes');report.pass=true;
}catch(error){await fs.writeFile(out+'/failure-state.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured,selectedRead,report})));
 report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
