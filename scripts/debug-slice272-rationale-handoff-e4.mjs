// A declared but inadequately justified choice was routed as factual repair.
// Same product Run/core/read-role/retention/review path; Provider replies below
// are explicit engineering injections, never new model or Native evidence.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {assessRosterWorkflowReadinessV1,createRosterWorkflowReviewAssignmentsV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
import {projectRosterWorkflowQuestionRouteV1} from '../packages/roster-strategist/roster-workflow-question-routing-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=path.join(root,'build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv');
const output=await fs.mkdtemp(path.join(root,'build/slice272-rationale-handoff-e4-'));
const sourceBytes=await fs.readFile(path.join(source,'workflow.json')),original=JSON.parse(sourceBytes);
const continuationPath=process.argv[2]?path.resolve(process.argv[2]):null;
const continuation=continuationPath?JSON.parse(await fs.readFile(path.join(continuationPath,'checkpoint.json'),'utf8')):null;
let state={...copy(original),work:[],events:[],reads:[],acceptanceGranted:false};
const artifacts=new Map(),requests=[],trace=[];
if(continuation){
  assert.equal(continuation.source,source);
  const prior=JSON.parse(await fs.readFile(path.join(continuationPath,'result.json'),'utf8'));
  assert.equal(prior.providerCalls,0);assert.equal(prior.injections.authorCalls,0);
  assert.equal(prior.checks.length,1,'reuse only the already passed owner-return prefix');
  state=copy(continuation.state);
  const assertionWork=state.work.find(w=>w.role==='roster_workflow_strategy_decision');
  assert.equal(assertionWork?.failure?.code,'ERR_ASSERTION');
  assert.equal(assertionWork.operationState.calls.length,0);
  // New offline fixture at the saved completed-owner boundary. This does not
  // recover a real Provider failure or edit any saved run/counter. Retain the
  // failed fixture verbatim; the product reconstructs its unissued author job.
  state.work=state.work.filter(w=>w.id!==assertionWork.id);
  for(const [ref,value]of Object.entries(continuation.derivedArtifacts))artifacts.set(ref,copy(value));
}
const store={load:async()=>copy(state),save:async next=>{state=copy(next);},
  get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8')),
  put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
const draft=await store.get(state.draftRef),verdict=await store.get(draft.builderVerdictRef);
const question='当前已经声明的剩余气体保留选择，是否给出了与本军表目标有关的充分取舍理由？';
const reason='工程注入：选择确已声明，但理由仍不足。需要作者论证或修改，不需要工具替作者评价哪种战略更好。';
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,
  fixture:{kind:'same_product_routing_retention_review_injection',sourceDraftRef:state.draftRef,
    reusedOwnerPrefix:continuationPath,unissuedFixtureAssertionExcluded:Boolean(continuation),
    realArmyPlanAndNativeAudit:true,reviewVerdictsInjected:true,fullNativeRestore:false,
    strategyImprovementProven:false,liveReleaseGranted:false},steps:trace};
const intentId=`draft:r${state.draftRevision}:plan:publicSummaryText`;
const intentEntry=state.evidence.find(e=>e.id===intentId);
const intentNumber=state.evidence.indexOf(intentEntry)+1;
const dataQuestion={question,classification:'authored_choice',publicReason:reason,evidenceNumbers:[intentNumber]};
if(!continuation){
const ready=assessRosterWorkflowReadinessV1({draft,verdict,state});
const jobs=createRosterWorkflowReviewAssignmentsV1({state,readiness:ready});
assert.equal(jobs.length,6,'the source draft must already be mechanically reviewable');
for(const job of jobs){
  const checks=job.inputs.review.value.obligations.map(o=>({checkId:o.checkId,
    verdict:o.checkId==='resource_allocation'?'requires_revision':'supported',
    publicReason:o.checkId==='resource_allocation'?reason:'标注的工程调度注入；不是实际语义验收。',
    evidenceNumbers:[intentNumber],conditions:['offline engineering injection, not an accepted Plan'],
    dataQuestions:o.checkId==='resource_allocation'?[copy(dataQuestion)]:[],
    evidenceRefs:[{id:intentId,artifactRef:intentEntry.artifactRef}]}));
  const result={kind:'interpretation',value:{checks,publicReason:'Offline review fixture',acceptanceGranted:false},
    conditions:['Injected model review for routing only, not Rules or live review']};
  const resultRef=await store.put(result);
  state.work.push({...job,status:'evidence_ready',resultRef});
  // Publish through core after every saved seed, keeping the actual store.
}
const seeded=await createRosterDecisionWorkflowV1({store,execute(){assert.fail('Preparation cannot execute');}});
for(const job of [...state.work])await seeded.dispatch({type:'publish_evidence',id:'role:'+job.id,
  title:'Explicit offline review injection',kind:'interpretation',bindings:job.bindings,
  conditions:['Not actual model/Native output'],value:(await store.get(job.resultRef)).value});
}
const sourceTools=original.work.map(w=>w.inputs?.tools?.value?.laboratory)
  .find(d=>d?.sourceStateHash===state.scope.source);
assert.ok(sourceTools,'use the source laboratory identity, not a fabricated Native result');
let stop=false,authorCalls=0,reviewCalls=0,factCalls=0;
const note=label=>trace.push({step:trace.length+1,label,draftRef:state.draftRef,draftRevision:state.draftRevision,
  work:state.work.map(w=>({id:w.id,role:w.role,status:w.status,resultRef:w.resultRef??null,
    draftOutcomeRef:w.draftOutcomeRef??null,failure:w.failure??null})),acceptanceGranted:state.acceptanceGranted});
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
  sessionId:'e4-offline-rationale-handoff',laboratory:{labDescriptor:()=>copy(sourceTools)},
  builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('Retention must not re-audit an unchanged army');}},
  createDraftContext(){assert.fail('Retention must not construct another scene');},shouldStopReadQuery:()=>stop,
  deliberation:{deliberate:async request=>{
    requests.push(copy(request));const a=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    if(a.role==='roster_workflow_experiment_planner'){
      factCalls++;throw Object.assign(Error('E4_AUTHOR_RATIONALE_WAS_SENT_TO_FACT_MODEL'),{dispatchOutcome:'not_dispatched'});
    }
    const e=request.promptNodes.find(n=>n.kind==='available_evidence_directory').entries.find(e=>e.number===intentNumber);
    assert.ok(e,'the exact current Plan must remain available');
    let value;
    if(a.role==='roster_workflow_strategy_decision'){
      authorCalls++;assert.ok(authorCalls<=2,'one explicit Plan read, then one injected author decision');
      value=authorCalls===1?{action:'read',publicReason:'工程注入：先读取当前Plan声明原文，再判断原选择。',
        reads:[{evidenceNumber:e.number,pointer:''}],catalogueQueries:[],decisions:[]}
      :{action:'finish',publicReason:'工程注入：保留当前选择交独立复审；不宣称已解决理由缺口。',reads:[],catalogueQueries:[],
        decisions:[{disposition:'retain',publicReason:'工程注入保留当前已声明的军表与Plan；独立复审仍可认为论证不足。',
          evidenceNumbers:[e.number],alternatives:['补充论证或另选方案，是否充分由独立复审判断'],
          mutation:null,strategicChanges:[],nextInvestigation:null,workflowBlocker:null,
          comparisonDesignRequest:null,comparisonClosureRequest:null,
          dataQuestions:[{...dataQuestion,evidenceNumbers:[e.number]}]}]};
    }else{
      assert.equal(a.role,'roster_workflow_final_review');reviewCalls++;
      assert.equal(reviewCalls,1,'only the affected component domain is rechecked');
      value={action:'finish',publicReason:reason,reads:[],catalogueQueries:[],checks:a.inputs.review.value.obligations.map(o=>({
        checkId:o.checkId,verdict:o.question.includes('vespene')?'requires_revision':'supported',
        publicReason:o.question.includes('vespene')?reason:'工程注入：本次其它原义务未新增问题。',
        evidenceNumbers:[e.number],conditions:['offline injection'],
        dataQuestions:o.question.includes('vespene')?[{...dataQuestion,evidenceNumbers:[e.number]}]:[]}))};
    }
    return {output:value,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
      contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,
      roundIndex:request.roundIndex,outputHash:hash(value)}};
  }}});
try{
  let run=await make();note('真实B草案/Native原件＋显式审核注入');
  let owner;
  if(!continuation){
  const scheduled=await run.resolveFinalReviews();
  assert.equal(scheduled.scheduled.length,1);
  await run.advance({concurrency:1});note('理由不足回交产品父级');
  assert.equal(factCalls,0,'already-authored inadequate rationale must not buy a fact-model request');
  owner=state.work.find(w=>w.id===scheduled.scheduled[0]);
  assert.equal(owner.status,'evidence_ready');
  const returned=await store.get(owner.resultRef);
  assert.equal(returned.value.coordination.kind,'author_decision_return');
  assert.equal(returned.value.coordination.questions[0].classification,'authored_choice');
  assert.equal(returned.value.coordination.questions[0].resolutionRequired,'author_rationale_revision');
  report.checks.push('审核负面verdict＋authored_choice自动回作者，原分类/问题不改、零事实模型/Native');
  }else{
    owner=state.work.find(w=>w.resolutionGroupId&&w.status==='evidence_ready');
    assert.ok(owner);
    report.reusedChecks=['已通过的作者责任回交门不重跑；沿用'+continuationPath+'/result.json'];
  }
  await run.advance({concurrency:1});note('作者经产品读取当前Plan原文');
  await run.advance({concurrency:1});note('作者保留由产品写入非修订结果');
  const author=state.work.find(w=>w.id===owner.resolutionGroupId+':decision');
  assert.equal(author?.status,'evidence_ready',JSON.stringify(author?.operationState?.correction??author?.failure));
  assert.ok(author.draftOutcomeRef);
  assert.equal(state.draftRef,original.draftRef);
  assert.ok(state.work.some(w=>w.reviewDomain==='component_choices'&&w.reviewRound===2));
  await run.advance({concurrency:1});note('独立复审仍拒绝缺理由的保留，不批准Plan');
  const assessment=await run.finalAssessment();
  assert.equal(assessment.readyForRelease,false);
  assert.ok(assessment.semanticIssues.some(i=>i.checkId==='resource_allocation'&&i.code==='requires_revision'));
  assert.equal(authorCalls,2);assert.equal(reviewCalls,1);assert.equal(factCalls,0);
  report.checks.push('作者实际retain结果落盘后只复审受影响域，理由仍不足则不能发布');
  stop=true;const before=capturesCount();run=await make();await run.advance({concurrency:1});
  assert.equal(capturesCount(),before);assert.equal(state.draftRef,original.draftRef);
  assert.equal((await run.finalAssessment()).readyForRelease,false);
  note('冷恢复原保留和复审，停止边界不再派发');
  report.checks.push('冷恢复不改军表/Plan、不重复调用、不清除未解项');
  const mixed=projectRosterWorkflowQuestionRouteV1({reviewIssues:{value:[{code:'requires_revision',dataQuestions:[
    copy(dataQuestion),{question:'一个明确未证支付事实',classification:'necessary_fact',publicReason:'fixture',evidenceNumbers:[]}]}]}});
  assert.equal(mixed.kind,'fact_query');assert.equal(mixed.facts.length,1);assert.equal(mixed.authorDecisions.length,1);
  report.checks.push('混合事实缺口仍走调查，同时保留待作者修订职责');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message.slice(0,5000),stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
function capturesCount(){return requests.length;}
assert.deepEqual(await fs.readFile(path.join(source,'workflow.json')),sourceBytes);
report.injections={authorCalls,reviewCalls,factCalls};
for(const [i,request]of requests.entries())await fs.writeFile(path.join(output,`request-${i+1}.json`),JSON.stringify(request,null,2)+'\n');
// Preserve this exact isolated boundary for later steps, without copying the
// old build/history or pretending it belongs to the original production run.
await fs.writeFile(path.join(output,'checkpoint.json'),JSON.stringify({state,derivedArtifacts:Object.fromEntries(artifacts),source},null,2)+'\n');
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,status:report.status,checks:report.checks,error:report.error,injections:report.injections}));
