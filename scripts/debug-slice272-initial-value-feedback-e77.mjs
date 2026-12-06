// Concrete C: initial value-review feedback missing until a method design exists.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {authorizeRosterComparisonContinuationV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {rosterComparisonRedesignContractV1,rosterComparisonRedesignErrorsV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=new URL('../',import.meta.url).pathname,source=root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const out=await fs.mkdtemp(root+'build/slice272-initial-value-feedback-e77-'),bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes),copy=structuredClone,memory=new Map();let state=copy(original),stop=false,captured;
const reviewRef='3bce8115a0d6ef2909a629b0961c2de0811db122194544816c4bf134dbd3c995',report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const resume=process.argv[2];
if(resume){state=JSON.parse(await fs.readFile(resume+'/checkpoint.json','utf8'));captured=JSON.parse(await fs.readFile(resume+'/request.json','utf8'));stop=true;for(const f of await fs.readdir(resume+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(resume+'/artifacts/'+f,'utf8')));}
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref}};
try{
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef),deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder')},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e77-initial-feedback',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true},deliberation:{deliberate:async()=>{report.providerCalls++;assert.fail('No Provider')}}});
 let run=await make();
 if(!resume){
const recovery=await authorizeRosterComparisonContinuationV1({run,state,draft:await get(state.draftRef),policy:{authorizationId:'OFFLINE-E77-engineering-injection-only',sourceReviewResultRef:reviewRef}});
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:recovery.authorWorkId});
 const assignment=captured?.promptNodes.find(n=>n.kind==='workflow_role_assignment'),contract=captured?.promptNodes.find(n=>n.kind==='comparison_redesign_contract');
 assert.equal(assignment?.workId,recovery.authorWorkId);assert.equal(contract.phase,'initial');assert.equal(contract.purposeWorkId,null);
 assert.ok(contract.currentReviewFeedback,'Initial value-review return must carry exact current feedback before any new decision');
 assert.equal(contract.currentReviewFeedback.reviewResultRef,reviewRef);
 assert.deepEqual(contract.executionAuthority.unresolvedCheckIds,['decision_opportunity_cost']);
 assert.deepEqual(contract.executionAuthority.resolvedCheckIds,['decision_objective_consequence','decision_result_discrimination']);
 assert.ok(contract.currentReviewFeedback.revisionTargets.some(t=>t.pointer==='/decisionPolicy/criterion/thresholdRationale'));
 report.checks.push('同Product当前第四审→一次作者回交→初始阶段实际请求含精确未解项/修订字段，无虚构方法');
 const current=state.work.find(w=>w.id===recovery.authorWorkId),prior=(await get('7bd25e59035a3d998beeab8a278d7f7e32dd0f6995b3a78f9a01a855c992197e')).value.decisions[0];
 const duplicate={...copy(prior),workflowBlocker:null,comparisonClosureRequest:null};duplicate.publicReason+=' OFFLINE metadata-only retry';duplicate.comparisonDesignRequest.reason+=' OFFLINE metadata-only retry';
 const error=rosterComparisonRedesignErrorsV1({contract,decision:duplicate,plan:(await get(state.draftRef)).plan});
 assert.ok(error.some(e=>e.code==='comparison_rejected_subject_unchanged'),JSON.stringify(error));
 const revised=copy(duplicate);revised.comparisonDesignRequest.decisionPolicy.criterion.thresholdRationale+=' OFFLINE FIELD-CHANGE INJECTION ONLY: not strategy validation.';
 assert.ok(!rosterComparisonRedesignErrorsV1({contract,decision:revised,plan:(await get(state.draftRef)).plan}).some(e=>e.code==='comparison_rejected_subject_unchanged'));
 const closure=copy(duplicate);closure.comparisonDesignRequest=null;assert.deepEqual(rosterComparisonRedesignErrorsV1({contract,decision:closure}),[]);

 }else report.checks.push("复用MVdNLI已过的真实请求与重复提交守卫，不重派已过步骤");
 const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 for(const kind of ['wrong-return-owner','wrong-review-source','fresh-no-return']){
  const bad=copy(assignment);bad.inputs.currentToolCapabilities={source:'literal',value:copy(descriptor)};if(kind==='wrong-return-owner')bad.inputs.comparisonOwnerReturn.value.id='another-author';
  if(kind==='wrong-review-source')bad.inputs.decisionValueReview.id='role:another-review';
  if(kind==='fresh-no-return')delete bad.inputs.comparisonOwnerReturn;
  assert.equal(rosterComparisonRedesignContractV1(bad)?.currentReviewFeedback,undefined,kind);
 }
 report.checks.push('同提案仅换总理由拒绝；实际阈值理由变化可独立再审；可选比较结束通路保留；错归属/来源不提升');
 const saved=copy(state.work.find(w=>w.id===assignment.workId));run=await make();assert.deepEqual((await run.inspect()).work.find(w=>w.id===assignment.workId),saved);
 assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
 for(const w of original.work.filter(w=>w.comparisonValueReviewCycleId))assert.deepEqual(state.work.find(x=>x.id===w.id),w);
 report.checks.push('保存/冷恢复同作者输入；旧审核与军表Plan不改，0模型/Native/原生产写');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split(String.fromCharCode(10)).slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const [ref,value]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(value));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
