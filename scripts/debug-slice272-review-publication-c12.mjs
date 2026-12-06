// Concrete connected-boundary regression: finalAssessment accepts proven
// unchanged-domain reviews, while publication formerly required fresh reviews.
// Reuse a saved passed prefix. Only explicit offline replies; no production IO.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {createRosterWorkflowAcceptanceV1,verifyRosterDecisionSessionReceiptV1} from '../packages/roster-planning-workspace/roster-workflow-acceptance-v1.mjs';
import {ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1} from '../packages/roster-strategist/roster-workflow-draft-v1.mjs';

const root=path.resolve(import.meta.dirname,'..');
const sources=['slice272-convergence-c11-product-review-i1h3Bt','slice272-convergence-c09-review-reuse-eTsmMS']
  .map(name=>path.join(root,'build',name,'workflow'));
const output=process.argv[2]?path.resolve(process.argv[2]):await fs.mkdtemp(path.join(root,'build/slice272-review-publication-c12-'));
assert.ok(output.startsWith(path.join(root,'build/slice272-review-publication-c12-')));
const reportFile=path.join(output,'result.json');
const report=process.argv[2]?JSON.parse(await fs.readFile(reportFile,'utf8')):{status:'running',phase:'edit',checks:[],steps:[],injectedReplies:0,
  providerCalls:0,nativeCalls:0,productionWrites:0,passedPrefixReexecuted:false,scope:'工程离线注入；不证明策略质量，不发布生产Plan'};
if(process.argv[2]){assert.equal(report.status,'failed');report.previousFailure=report.error;delete report.error;report.status='running';}
const save=()=>fs.writeFile(reportFile,JSON.stringify(report,null,2)+'\n');
const store=createRosterDecisionWorkflowStoreV1({directory:path.join(output,'workflow')});
const ownGet=store.get;
store.get=async ref=>{
  try{return await ownGet(ref);}catch(error){if(error.code!=='ENOENT')throw error;}
  for(const source of sources)try{return JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'));}
    catch(error){if(error.code!=='ENOENT')throw error;}
  throw Error('Missing saved test artifact '+ref);
};
if(!process.argv[2])await store.save(JSON.parse(await fs.readFile(path.join(sources[0],'workflow.json'),'utf8')));
const initial=await store.get((await store.load()).draftRef);
const verdict=await store.get(initial.builderVerdictRef);
const builderPort={evaluateRosterCandidate(candidate){assert.deepEqual(candidate,initial.candidateInput);return structuredClone(verdict);}};
const requests=[];
const deliberation={async deliberate(request){
  requests.push(request);report.injectedReplies++;
  const a=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  const read=request.promptNodes.find(n=>n.kind==='citation_access').directlyReadEvidenceNumbers;
  const draftEntry=request.promptNodes.find(n=>n.kind==='available_evidence_directory').entries
    .find(e=>read.includes(e.number)&&e.outline?.some(p=>p.pointer==='/revision'));
  assert.ok(draftEntry,'current actual draft must be delivered');
  let reply;
  if(a.workId.startsWith('c12-local-plan-edit')){
    const draft=await store.get((await store.load()).draftRef);
    const mutation={unitsToUpsert:[],unitIdsToRemove:[],tacticalCardRecordKeys:null,rosterBranchSelection:null,rosterCandidateSelection:null,
      plan:Object.fromEntries(Object.keys(ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1.properties.plan.properties).map(k=>[k,null])),retainedSectionReasons:[]};
    mutation.plan.lossResourceBudget={lossBudgetStatus:'declared',lossWindowConvention:null,
      plannedLossBudget:draft.plan.lossResourceBudget.plannedLossBudget.map((row,i)=>({...row,plannedMaximumLoss:row.plannedMaximumLoss+(i===0?1:0)}))};
    reply={action:'finish',publicReason:'显式离线注入：只改变损失预算条件，其他策略不变。',reads:[],catalogueQueries:[],decisions:[{
      disposition:'revise',publicReason:'测试局部Plan变更后的受影响审核和发布连接；不宣称战略改善。',evidenceNumbers:[draftEntry.number],alternatives:['保持原条件'],
      mutation,strategicChanges:[{intentPath:'/lossResourceBudget/plannedLossBudget',beforeIntent:'第一个窗口上限为'+draft.plan.lossResourceBudget.plannedLossBudget[0].plannedMaximumLoss,
        afterIntent:'第一个窗口上限为'+mutation.plan.lossResourceBudget.plannedLossBudget[0].plannedMaximumLoss,decisionConsequence:'损失相关部分重新审核；无关地图及对手条件不改变'}],
      workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,dataQuestions:[],nextInvestigation:null}]};
  }else{
    assert.equal(a.role,'roster_workflow_final_review');
    reply={action:'finish',publicReason:'显式离线审核注入，不是实际策略评估。',reads:[],catalogueQueries:[],
      checks:a.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:'supported',publicReason:'仅测试当前域审核结果的传递。',
        evidenceNumbers:[draftEntry.number],conditions:['offline injection'],dataQuestions:[]}))};
  }
  return {output:reply,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
    contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(reply)}};
}};
async function make(){
  const scope=(await store.load()).scope;
  return createRosterDecisionWorkspaceRunV1({workflowStore:store,scope,sessionId:'c12-review-publication',builderPort,deliberation,
    laboratory:{labDescriptor:()=>({schema:'starcraft_tmg_pregame_scene_laboratory_descriptor_v1',laboratoryId:'c11-review-injected',sourceStateHash:scope.source,rulesRuntimeHash:scope.rules}),
      describeQueryContext(){assert.fail('No new Native query');}},createDraftContext(){assert.fail('Plan-only edit cannot recreate a scene');}});
}
async function trace(label,app){
  const state=await store.load();report.steps.push({label,revision:state.draftRevision,draftRef:state.draftRef,assessment:await app.finalAssessment(),
    work:state.work.map(w=>({id:w.id,status:w.status,revision:w.draftRevision,resultRef:w.resultRef,draftOutcomeRef:w.draftOutcomeRef}))});await save();
}
try{
  // The saved prefix used an earlier executable tool descriptor. The first
  // run correctly invalidated it; do not rewrite that contract or rerun the
  // committed edit. Complete its already queued current-contract reviews once.
  if(process.argv[2]&&report.phase==='edit'&&(await store.load()).work.some(w=>w.id==='c12-local-plan-edit'&&w.draftOutcomeRef)){
    const app=await make();await app.advance({concurrency:2});
    await trace('旧夹具合同已变；只完成已排入的当前合同审核，不重做已提交修改',app);
    assert.equal((await app.finalAssessment()).readyForRelease,true);
    report.checks.push('旧合同审核不能伪装当前审核；六份新合同注入审核正常完成，原提交未重跑');
    report.phase='edit_after_contract';await save();
  }
  if(report.phase==='edit'||report.phase==='edit_after_contract'){
    const app=await make();report.originalDraftRef=(await store.load()).draftRef;
    await app.requestDecision({id:report.phase==='edit'?'c12-local-plan-edit':'c12-local-plan-edit-current-contract',question:'仅离线注入局部损失预算修订，验证审核复用后实际发布。'});
    await app.advance({concurrency:1});await trace('实际作者执行器提交局部Plan修改',app);
    const state=await store.load();assert.equal(state.draftRevision,initial.revision+1);
    assert.deepEqual((await store.get(state.draftRef)).candidateInput,initial.candidateInput);
    const selection=await app.requestFinalReviews();
    assert.deepEqual(selection.reused.map(r=>r.reviewDomain).sort(),['map_and_arrival','opponent_and_counters']);
    assert.equal(selection.scheduled.length,4);
    report.checks.push('已通过前缀未重跑；实际作者局部修改；只新排四域、复用两域');
    report.phase='review';await save();
  }
  if(report.phase==='review'){
    const app=await make();await app.advance({concurrency:2});await trace('四域注入返回与两域原审核合流',app);
    const assessment=await app.finalAssessment();assert.equal(assessment.readyForRelease,true,JSON.stringify(assessment.semanticIssues));
    assert.equal(assessment.reviewRefs.filter(r=>r.reuseProof).length,2);
    report.checks.push('实际finalAssessment通过，六域结论保留原身份');report.phase='publication';await save();
  }
  if(report.phase==='publication'){
    const app=await make(),state=await app.inspect(),draft=await app.currentDraft(),assessment=await app.finalAssessment();
    const inputs={workflowId:'offline-c12-publication',state,draft,assessment,builderVerdict:verdict,acceptedAt:'2026-10-27T00:00:00.000Z',
      // This explicitly controlled semantic prerequisite isolates the final
      // review/publication boundary; it is NOT a fabricated saved work item.
      strategyCycle:{ownerReturned:true,comparisonResolved:true,ownerWorkId:'OFFLINE_INJECTION',outcomeRef:'OFFLINE_INJECTION',comparisonResolutionKind:'offline_fixture'}};
    const bundle=createRosterWorkflowAcceptanceV1(inputs);
    assert.equal(verifyRosterDecisionSessionReceiptV1(bundle.sessionReceipt),true);
    assert.equal(bundle.sessionReceipt.reviewRefs.length,6);
    assert.equal(bundle.sessionReceipt.reviewRefs.filter(r=>r.reuseProof).length,2);
    assert.deepEqual(bundle.candidateInput,draft.candidateInput);assert.deepEqual(bundle.plan.componentPurposes,draft.plan.componentPurposes);
    assert.equal(bundle.sessionReceipt.trainingTruth,false);assert.equal(bundle.sessionReceipt.strategyImprovementProven,false);
    report.checks.push('真实发布器接受同一审核器的两份有效复用证明，保留原审核ID，不伪造新审核');
    const altered=change=>{const value=structuredClone(inputs);change(value);return value;};
    const reused=assessment.reviewRefs.find(r=>r.reuseProof),index=assessment.reviewRefs.indexOf(reused);
    for(const [label,change] of [
      ['wrong target revision',v=>v.assessment.reviewRefs[index].reuseProof.appliesToRevision++],
      ['wrong target draft',v=>v.assessment.reviewRefs[index].reuseProof.appliesToDraftRef='wrong'],
      ['wrong original result',v=>v.assessment.reviewRefs[index].reuseProof.originResultRef='wrong'],
      ['wrong target work',v=>v.assessment.reviewRefs[index].appliesToWorkId='wrong'],
      ['original still pending',v=>v.state.work.find(w=>w.id===reused.workId).operationState.pending={unknown:true}],
      ['different current review owns domain',v=>v.state.work.push({...structuredClone(v.state.work.find(w=>w.id===reused.workId)),id:reused.appliesToWorkId,
        draftRevision:v.draft.revision,status:'needs_repair'})],
      ['open semantic issue',v=>v.assessment.semanticIssues.push({code:'not_answered'})],
    ]){assert.throws(()=>createRosterWorkflowAcceptanceV1(altered(change)),label);report.checks.push('拒绝：'+label);}
    await fs.writeFile(path.join(output,'offline-acceptance.json'),JSON.stringify(bundle,null,2)+'\n');
    report.status='passed';report.phase='complete';
  }
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
for(const request of requests)await store.put(request);
await save();console.log(JSON.stringify({output,status:report.status,phase:report.phase,checks:report.checks,error:report.error,injectedReplies:report.injectedReplies,
  providerCalls:0,nativeCalls:0,productionWrites:0}));
