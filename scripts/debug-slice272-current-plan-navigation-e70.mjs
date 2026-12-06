// Actual C: a Teach summary cannot establish a current Plan declaration.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {rosterAuthoredChoiceSourceErrorV1} from '../packages/roster-strategist/roster-review-data-questions-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone,source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const out=await fs.mkdtemp(root+'/build/slice272-current-plan-navigation-e70-'),bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
let state=copy(original),stop=false,mode='capture',captured;const memory=new Map(),report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedReplies:0};
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8')),store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref}};
const target=original.work.find(w=>w.id==='product:strategy-hypothesis:v1:ee1d04857658b4815c06:question:decision'),oldRequest=await get(target.operationState.calls.at(-1).requestRef),oldReply=await get(target.operationState.calls.at(-1).replyRef);
try{
 const row=oldReply.output.questionUpdates.find(q=>q.questionNumber===2),question={...row,question:target.operationState.correction.errors[0].question};
 const error=rosterAuthoredChoiceSourceErrorV1({question,entries:state.evidence,draftRevision:state.draftRevision});
 assert.equal(error.code,'authored_choice_requires_current_plan_source');
 assert.ok(error.sourceNavigation.availableCurrentPlanSources?.some(x=>x.evidenceId==='draft:r21:plan:deploymentConcept'),'Actual Teach-citation failure returns no directly readable current Plan directory');
 const nav=error.sourceNavigation.availableCurrentPlanSources.find(x=>x.evidenceId==='draft:r21:plan:deploymentConcept'),number=nav.evidenceNumber;
 assert.equal(nav.bodyRead,false);assert.equal(error.sourceNavigation.sourcesAutomaticallyRebound,false);assert.equal(error.sourceNavigation.claimApproved,false);
 assert.equal(rosterAuthoredChoiceSourceErrorV1({question:{...question,evidenceNumbers:[number]},entries:state.evidence,draftRevision:21}),null);
 assert.equal(rosterAuthoredChoiceSourceErrorV1({question:{...question,evidenceNumbers:[1531]},entries:state.evidence,draftRevision:21}).code,error.code);
 report.checks.push('真实错误仍拒绝；当前Plan精确目录可读但不自动重绑或批准；正确来源与Teach负例分开');
 const recovery=projectRosterWorkflowFeedbackRecoveryV1({work:target,reply:oldReply,request:oldRequest,sourceRequest:oldRequest});
 assert.equal(recovery?.feedbackVersion,70);assert.equal(recovery.additionalInvalidResultLimit,1);
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native/Builder')},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e70-plan-navigation',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);if(mode==='capture')stop=true},onReply:()=>{stop=true},deliberation:{deliberate:async r=>{
  report.injectedReplies++;assert.notEqual(mode,'capture');let output;
  if(mode==='read')output={action:'read',publicReason:'ENGINEERING FIXTURE: read the exact current declaration before deciding.',reads:[{evidenceNumber:number,pointer:''}],catalogueQueries:[],questionUpdates:[],newQuestions:[],evidenceNumbers:[],alternatives:[],operation:null};
  else {output=copy(oldReply.output);delete output.strategicChanges;output.questionUpdates.find(q=>q.questionNumber===2).evidenceNumbers=[number];output.evidenceNumbers=[...new Set([...output.evidenceNumbers,number])];}
  return {output,receipt:{providerKind:'offline_injection',paidProviderCall:false,contextHash:r.contextHash,roundKind:r.roundKind,sessionId:r.sessionId,roundIndex:r.roundIndex,outputHash:hash(output),outputContractRef:r.responseFormat.outputContractRef}};
 }}});
 let run=await make();await run.resumeRoleCorrection({workId:target.id,reason:'E70 offline source-navigation repair; preserve original stopped workflow and charges.'});
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 const fb=captured.promptNodes.find(n=>n.kind==='local_contract_feedback'),nextError=fb.errors.find(e=>e.code===error.code);
 assert.equal(nextError.sourceNavigation.version,2);assert.ok(nextError.sourceNavigation.availableCurrentPlanSources.some(s=>s.evidenceNumber===number));
 assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:target,reply:oldReply,request:captured,sourceRequest:oldRequest}),null,'Delivered v2 must not grant endless recovery');
 await fs.writeFile(out+'/request.json',JSON.stringify(captured));report.checks.push('同Product原停止角色收到新目录；只给一次源修复额度，已送达新版不再刷新');
 mode='read';stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 const readWork=state.work.find(w=>w.id===target.id);assert.equal(readWork.status,'needs_model_choice',JSON.stringify({failure:readWork.failure,correction:readWork.operationState.correction}));
 report.checks.push('明确注入read通过同Product真实artifact读取；没有Native或模型调用');
 mode='operate';stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 const after=state.work.find(w=>w.id===target.id);assert.equal(after.status,'evidence_ready',JSON.stringify({failure:after.failure,correction:after.operationState.correction}));assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,original.acceptanceGranted);assert.deepEqual(after.operationState.calls.slice(0,target.operationState.calls.length),target.operationState.calls);
 const result=await get(after.resultRef);await fs.writeFile(out+'/result-artifact.json',JSON.stringify(result));const snapshot=copy(after);run=await make();assert.deepEqual((await run.inspect()).work.find(w=>w.id===target.id),snapshot);
 report.checks.push('原作者比较操作在真实读后保存且冷恢复一致；原付费回复/草案/必要未解不改，不批准Plan');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
