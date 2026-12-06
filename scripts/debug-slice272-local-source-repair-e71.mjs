// Actual C: a local source-binding correction must not reopen the comparison operation.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {prepareRosterStrategyRepairRequestV1,projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone,source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const out=await fs.mkdtemp(root+'/build/slice272-local-source-repair-e71-'),bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
const resumeDir=process.argv[2];let state=resumeDir?JSON.parse(await fs.readFile(resumeDir+'/checkpoint.json','utf8')):copy(original),stop=false,mode='capture',captured=resumeDir?JSON.parse(await fs.readFile(resumeDir+'/request.json','utf8')):undefined;const memory=new Map(),report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedReplies:0};
if(resumeDir)for(const name of await fs.readdir(resumeDir+'/artifacts'))memory.set(name.slice(0,-5),JSON.parse(await fs.readFile(resumeDir+'/artifacts/'+name,'utf8')));
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8')),store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref}};
const target=original.work.find(w=>w.id==='product:strategy-hypothesis:v1:ee1d04857658b4815c06:question:decision'),oldRequest=await get(target.operationState.calls.at(-1).requestRef),oldReply=await get(target.operationState.calls.at(-1).replyRef);
const afterRead=process.argv[3]==='--after-read';
if(afterRead){const w=state.work.find(w=>w.id===target.id);w.status='needs_model_choice';w.failure=null;w.operationState.correction=copy(target.operationState.correction);w.operationState.consecutiveCorrections=target.operationState.consecutiveCorrections;delete w.operationState.noProgressStop;report.checks.push('隔离夹具复用已通过真实read产物；仅重建未提交修复边界，不更改原生产或旧失败报告');}
try{
 if(!resumeDir){const base=copy(oldRequest);base.responseFormat=copy(oldRequest.strategyRepairState.originalResponseFormat);base.promptNodes=base.promptNodes.filter(n=>n.kind!=='strategy_semantic_repair');base.promptNodes.find(n=>n.kind==='local_contract_feedback').originalOutput=copy(oldRequest.strategyRepairState.originalOutput);
 const direct=prepareRosterStrategyRepairRequestV1(base);assert.equal(direct.responseFormat.schemaName,'roster_workflow_plan_source_repair_v1','A source-only error still dispatches a whole comparison control command');
 }
 const number=state.evidence.findIndex(e=>e.id==='draft:r21:plan:deploymentConcept')+1;assert.ok(number>0);
 if(!resumeDir){const recovery=projectRosterWorkflowFeedbackRecoveryV1({work:target,reply:oldReply,request:oldRequest,sourceRequest:oldRequest});assert.equal(recovery?.feedbackVersion,71);
 report.checks.push('真实source-only诊断优先进入局部修复，无法改变原比较/军表/Plan');}
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native/Builder')},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e71-local-source',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);if(mode==='capture')stop=true},onReply:()=>{stop=true},deliberation:{deliberate:async r=>{
  report.injectedReplies++;assert.notEqual(mode,'capture');if(afterRead){assert.equal(r.promptNodes.find(n=>n.kind==='comparison_redesign_contract')?.localSourceRepairOnly,true);assert.equal(r.responseFormat.schemaName,'roster_workflow_plan_source_repair_v1');}let output;
  if(mode==='read')output={action:'read',publicReason:'ENGINEERING FIXTURE: read the exact current declaration before deciding.',reads:[{evidenceNumber:number,pointer:''}],catalogueQueries:[],questionRepairs:null};
  else {const prior=oldReply.output.questionUpdates.find(q=>q.questionNumber===2);output={action:'repair',publicReason:'ENGINEERING FIXTURE: bind only the existing declaration to its read current Plan block.',reads:[],catalogueQueries:[],questionRepairs:[{questionNumber:2,classification:prior.classification,publicReason:prior.publicReason,evidenceNumbers:[number]}]};}

  return {output,receipt:{providerKind:'offline_injection',paidProviderCall:false,contextHash:r.contextHash,roundKind:r.roundKind,sessionId:r.sessionId,roundIndex:r.roundIndex,outputHash:hash(output),outputContractRef:r.responseFormat.outputContractRef}};
 }}});
 let run=await make();if(!resumeDir){await run.resumeRoleCorrection({workId:target.id,reason:'E71 offline local-source role repair; preserve original stopped workflow and charges.'});
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.equal(captured.responseFormat.schemaName,'roster_workflow_plan_source_repair_v1');assert.deepEqual(captured.responseFormat.schema.properties.action.enum,['read','catalogue','repair']);assert.deepEqual(captured.responseFormat.schema.properties.questionRepairs.anyOf[0].items.properties.questionNumber.enum,[2]);
 const focus=captured.promptNodes.find(n=>n.kind==='local_correction_context');assert.deepEqual(focus.questionNumbers,[2]);assert.equal(focus.repairScope,'current_plan_source');assert.equal(captured.promptNodes.find(n=>n.kind==='comparison_redesign_contract').localSourceRepairOnly,true);}
 if(!afterRead){assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:target,reply:oldReply,request:captured,sourceRequest:oldRequest}),null);await fs.writeFile(out+'/request.json',JSON.stringify(captured));report.checks.push('同Product只交question2及真实读入口；比较设计按不可变指针保留；新版不重复恢复');
 mode='read';stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 const readWork=state.work.find(w=>w.id===target.id);assert.equal(readWork.status,'needs_model_choice',JSON.stringify({failure:readWork.failure,correction:readWork.operationState.correction}));
 report.checks.push('明确注入read通过同Product真实artifact读取；没有Native或模型调用');}
 mode='operate';stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 const after=state.work.find(w=>w.id===target.id);assert.equal(after.status,'evidence_ready',JSON.stringify({failure:after.failure,correction:after.operationState.correction}));assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,original.acceptanceGranted);assert.deepEqual(after.operationState.calls.slice(0,target.operationState.calls.length),target.operationState.calls);
 const result=await get(after.resultRef);await fs.writeFile(out+'/result-artifact.json',JSON.stringify(result));const snapshot=copy(after);run=await make();assert.deepEqual((await run.inspect()).work.find(w=>w.id===target.id),snapshot);
 report.checks.push('原作者比较操作在真实读后保存且冷恢复一致；原付费回复/草案/必要未解不改，不批准Plan');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1}
await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const [ref,value]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(value));if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
