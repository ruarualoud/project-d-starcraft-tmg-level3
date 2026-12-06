// C11 continuous product trace, not a model/strategy or Native result.
// Concrete integration boundary: C10 role correction -> C06 commit -> C07
// pending-fact handoff must preserve the original question across cold restore.
// The saved C06 army/audit is read-only; all replies are labelled injections.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {projectRosterWorkflowDraftV1,ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1} from '../packages/roster-strategist/roster-workflow-draft-v1.mjs';
import {publishRosterWorkflowPlanBlocksV1} from '../packages/roster-strategist/roster-workflow-plan-blocks-v1.mjs';

const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c11-product-handoff-'));
const store=createRosterDecisionWorkflowStoreV1({directory:path.join(output,'workflow')});
const report={status:'running',checks:[],steps:[],injectedReplies:0,providerCalls:0,nativeCalls:0,productionWrites:0,
  scope:'Continuous product scheduling and cold recovery only; no real strategic inference or final release'};
const resumeFrom=process.argv[2]?path.resolve(process.argv[2]):null;
const continuation=process.argv[3]==='investigator-continuation';
if(resumeFrom&&!resumeFrom.startsWith(path.join(root,'build/slice272-convergence-c11-product-handoff-')))
  throw Error('C11_FIXTURE_PATH_INVALID');
if(resumeFrom){
  const prior=JSON.parse(await fs.readFile(path.join(resumeFrom,'result.json'),'utf8'));
  if(continuation)assert.ok([0,2].includes(prior.checks.length));
  else {assert.equal(prior.checks.length,1);assert.equal(prior.injectedReplies,2);}
  const oldStore=createRosterDecisionWorkflowStoreV1({directory:path.join(resumeFrom,'workflow')}),ownGet=store.get;
  const inheritedStores=[],visited=new Set([resumeFrom]);let inherited=prior.reusedPassedPrefix?.directory;
  while(inherited){
    if(!inherited.startsWith(path.join(root,'build/slice272-convergence-c11-product-handoff-'))||visited.has(inherited))
      throw Error('C11_INHERITED_FIXTURE_PATH_INVALID');
    visited.add(inherited);inheritedStores.push(createRosterDecisionWorkflowStoreV1({directory:path.join(inherited,'workflow')}));
    inherited=JSON.parse(await fs.readFile(path.join(inherited,'result.json'),'utf8')).reusedPassedPrefix?.directory;
  }
  store.get=async ref=>{
    for(const get of [ownGet,oldStore.get,...inheritedStores.map(s=>s.get)]){
      try{return await get(ref);}catch(error){if(error.code!=='ENOENT')throw error;}
    }
    throw Object.assign(Error('C11_SOURCE_ARTIFACT_MISSING: '+ref),{code:'ENOENT'});
  };
  await store.save(await oldStore.load());
  report.reusedPassedPrefix={directory:resumeFrom,checks:prior.checks,reexecuted:false};
  report.fixtureCorrection=continuation?'Complete the injected blocked conclusion nativeFacts field; no assertion that a measurement occurred'
    :'Add explicit intent delta and the spatial method missing from the labelled laboratory fixture; no production code changed';
}
const prepared=JSON.parse(await fs.readFile(path.join(root,'build/slice272-convergence-c06-commit-k000hn/prepared.json'),'utf8'));
const initial=copy(prepared.initial),verdict=copy(prepared.fixedTransition.verdict);
initial.revision=Math.max(initial.revision,...initial.plan.revisions.map(r=>Number(/^workflow-revision-(\d+)$/u.exec(r.revisionId)?.[1]??0)));
initial.builderVerdictRef=await store.put(verdict);
const initialScope={army:hash(initial.candidateInput),plan:initial.plan.planHash,rules:'c11-injected-rules',map:'c11-injected-map',source:'c11-injected-source'};
const question='注入案例：当前选定状态下该单位的有效控点Supply是多少？';
const reason='注入作者选择：声明一个条件性计分目标；有效Supply仍需查询，不把计划值当规则事实。';
const mutation={unitsToUpsert:[],unitIdsToRemove:[],tacticalCardRecordKeys:null,rosterBranchSelection:null,rosterCandidateSelection:null,
  plan:{...Object.fromEntries(Object.keys(ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1.properties.plan.properties).map(k=>[k,null])),
    scoreRoute:{...copy(initial.plan.scoreRoute),scheduleStatus:'declared',targetVpSchedule:[{window:'注入的条件目标，不是实得分预测',plannedCumulativeVp:1}]}},retainedSectionReasons:[]};
const decision={disposition:'revise',publicReason:reason,evidenceNumbers:[],alternatives:['先保留高层路线，待必要事实查明再决定后续细节'],
  strategicChanges:[{intentPath:'/scoreRoute/targetVpSchedule',beforeIntent:'尚未声明可执行的条件计分窗口',
    afterIntent:'明确一个待事实核验的计分目标窗口',decisionConsequence:'后续按该条件目标检查控点Supply前提，不保证未来实得分'}],
  mutation,workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,
  dataQuestions:[{question,classification:'necessary_fact',publicReason:'控点部署选择依赖这个当前状态事实',evidenceNumbers:[]}],
  nextInvestigation:{questionNumbers:[1],decisionToEnable:'核对条件控点路线的当前Supply前提',whyExistingEvidenceInsufficient:'当前保存审计不包含该场景控点Supply',
    expectedNewObservation:'同状态下有效Supply和其来源',stopWhen:'返回这一当前状态的结论，不推演未来回合',
    proofContract:{version:1,obligations:[{questionNumber:1,planClaimPath:'/plan/deploymentConcept',observation:'contextual_supply',
      proofRequirement:'state_verdict',conditions:['仅限显式注入的当前状态；不等于已得分'],roundScope:{kind:'current_state',throughRound:null},
      ifSupported:'据此选择该条件路线',ifRefuted:'修改该路线前提'}]}}};
let authorCalls=continuation?3:resumeFrom?2:0;
let investigatorCalls=continuation?(await store.load()).work.find(w=>w.role==='roster_workflow_experiment_planner').operationState.calls.length:0;
const expectedInvestigatorCalls=investigatorCalls+1;
const expectedAuthorCalls=resumeFrom?3:2;
const requests=[];
const deliberation={deliberate:async request=>{
  const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.ok(assignment,'actual product role assignment must be sent');
  let response;
  if(assignment.workId==='c11-author'){
    authorCalls++;
    assert.ok(authorCalls<=expectedAuthorCalls,'no unbounded correction retry');
    const value=copy(decision);
    if(authorCalls===1)value.mutation=null; // Concrete missing revise payload.
    response={action:'finish',publicReason:reason,reads:[],catalogueQueries:[],decisions:[value]};
  }else if(assignment.role==='roster_workflow_experiment_planner'){
    investigatorCalls++;
    assert.equal(investigatorCalls,expectedInvestigatorCalls,'only execute the specifically selected investigator boundary');
    response={action:'conclude',publicReason:'注入流程停点：当前案例没有提供原生测量，不编造结果。',reads:[],catalogueQueries:[],workOrders:[],
      unresolvedQuestions:[question],conclusion:{status:'blocked',answer:'此注入案例故意未执行测量；该必要事实仍待真实工具。',evidenceNumbers:[],conditions:['offline injection only'],hypothesisAssessments:[]}};
    if(continuation){
      response.conclusion.nativeFacts=[];
      const read=request.promptNodes.find(n=>n.kind==='citation_access').directlyReadEvidenceNumbers;
      const source=request.promptNodes.find(n=>n.kind==='available_evidence_directory').entries.find(e=>read.includes(e.number)
        &&e.outline?.some(p=>p.pointer==='/revision'));
      assert.ok(source,'use the actually delivered draft only, not an invented receipt');
      response.conclusion.evidenceNumbers=[source.number];
      response.conclusion.answer='当前草案是条件目标而非控点测量；本注入停点没有测量结果，必要事实未解。只引用草案，不据此宣称工具不存在。';
    }
  }else assert.fail('Unexpected role dispatch: '+assignment.role+' '+assignment.workId);
  report.injectedReplies++;
  requests.push(copy(request));
  return {output:response,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
    contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(response)}};
}};
const builderPort={evaluateRosterCandidate(candidate){assert.deepEqual(candidate,initial.candidateInput);return copy(verdict);}};
const laboratory={labDescriptor:()=>({schema:'starcraft_tmg_pregame_scene_laboratory_descriptor_v1',laboratoryId:'c11-injected',
  sourceStateHash:initialScope.source,rulesRuntimeHash:initialScope.rules}),describeQueryContext(){report.nativeCalls++;assert.fail('No new Native query in this fixture');},
  querySpatial(){report.nativeCalls++;assert.fail('Only capability delivery is exercised; no injected result may masquerade as Native');}};
const make=async()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:(await store.load()).scope,sessionId:'c11-continuous-product',builderPort,laboratory,
  deliberation,createDraftContext(){assert.fail('Plan-only edit must not rebuild the scene');}});
async function trace(label,app){
  const state=await store.load();
  const entry={step:report.steps.length+1,label,draftRevision:state.draftRevision,draftRef:state.draftRef,scope:state.scope,
    work:state.work.map(w=>({id:w.id,role:w.role,status:w.status,draftRevision:w.draftRevision,resultRef:w.resultRef,
      draftOutcomeRef:w.draftOutcomeRef,bindings:w.bindings,investigationFor:w.investigationFor,afterAppliedRevision:w.afterAppliedRevision,
      calls:w.operationState?.calls??[],pending:w.operationState?.pending,correction:w.operationState?.correction,failure:w.failure})),
    readiness:await app.readiness()};
  report.steps.push(entry);await fs.writeFile(path.join(output,'trace.json'),JSON.stringify(report.steps,null,2)+'\n');
  console.log(JSON.stringify({step:entry.step,label,revision:entry.draftRevision,work:entry.work.map(w=>({id:w.id,status:w.status}))}));
  return state;
}
try{
  let app;
  if(continuation){
    const before=await store.load(),original=before.work.find(w=>w.role==='roster_workflow_experiment_planner');
    assert.equal(original.status,'needs_model_choice');
    assert.ok(original.operationState.correction.errors.some(e=>e.issues?.some(i=>i.path==='$.conclusion.nativeFacts')
      ||e.code==='experiment_conclusion_requires_answer_evidence_and_no_queries'));
    const priorReplyRef=original.operationState.calls.at(-1).replyRef;
    app=await make();await app.advance({concurrency:1});
    const state=await trace('调查角色局部纠错后明确blocked，交给实际来源审核而非放行',app);
    const investigator=state.work.find(w=>w.id===original.id);
    assert.equal(investigatorCalls,expectedInvestigatorCalls);assert.equal(authorCalls,3);
    assert.equal(investigator.status,'evidence_ready',JSON.stringify(investigator.operationState?.correction??investigator.failure));
    const result=await store.get(investigator.resultRef);
    assert.equal(result.value.experimentConclusion.status,'blocked');
    assert.deepEqual(result.value.experimentConclusion.nativeFacts,[]);
    assert.ok(await store.get(priorReplyRef));
    assert.equal(state.draftRef,before.draftRef);
    assert.ok(state.work.some(w=>w.experimentSourceReviewOf===investigator.id),'blocked method needs source/coverage review, not automatic strategy approval');
    assert.ok((await app.readiness()).strategyQuestions.some(q=>q.question===question));
    assert.equal((await app.finalAssessment()).readyForRelease,false);
    assert.ok(requests[0].promptNodes.some(n=>n.kind==='local_contract_feedback'));
    report.checks.push('saved investigator schema fault is corrected through actual product role dispatch; blocked conclusion and original reply survive, question stays open, independent source review is queued, no Plan/army replay');
    report.status='passed';
  }else{
  if(!resumeFrom){
  await store.save({schema:'roster_decision_workflow_v1',scope:initialScope,draftRef:await store.put(initial),draftRevision:initial.revision,
    evidence:[],events:[],reads:[],work:[],acceptanceGranted:false});
  const core=await createRosterDecisionWorkflowV1({store,execute(){assert.fail('Fixture preparation cannot execute');}});
  await core.dispatch({type:'publish_evidence',id:`draft:r${initial.revision}:summary`,kind:'proposal',title:'Saved historical army/Plan; injected workflow scope',
    bindings:initialScope,conditions:['Historical input, not fresh generation'],value:projectRosterWorkflowDraftV1(initial)});
  await core.dispatch({type:'publish_evidence',id:`draft:r${initial.revision}:builder`,kind:'tool_receipt',title:'Exact saved audit, no Native replay',
    bindings:initialScope,conditions:['Saved C06 preparation result'],value:verdict});
  await publishRosterWorkflowPlanBlocksV1(core,{plan:initial.plan,bindings:initialScope,prefix:`draft:r${initial.revision}:plan`});
  app=await make();
  await app.requestDecision({id:'c11-author',question:'明确注入的连续调度测试：作者填写条件性计分目标，同时保留需要查证的Supply；不批准策略。'});
  await trace('作者任务经产品入口排队',app);
  await app.advance({concurrency:1});
  const state=await trace('第一条注入回复缺少revise载荷',app),author=state.work.find(w=>w.id==='c11-author');
  assert.equal(author.status,'needs_model_choice',JSON.stringify(author.failure));
  assert.ok(author.operationState.correction?.errors.length,'missing revise payload must remain a specific correction');
  assert.equal(state.draftRevision,initial.revision);assert.equal(authorCalls,1);
  report.checks.push('real product executor records malformed author reply and typed correction, without mutation or dispatching an investigator');
  }
  const before=await store.load(),originalReplyRef=before.work.find(w=>w.id==='c11-author').operationState.calls[0].replyRef;
  app=await make(); // Cold reconstruction, not direct state/result editing.
  await app.advance({concurrency:1});
  let state=await trace('冷恢复纠错后，实际提交Plan并保留必要调查',app),author=state.work.find(w=>w.id==='c11-author');
  assert.equal(authorCalls,expectedAuthorCalls);assert.equal(investigatorCalls,0);
  const correctedRequest=requests.at(-1);
  assert.ok(correctedRequest.promptNodes.some(n=>n.kind==='local_contract_feedback'),'correction must reach the real role input');
  const current=await store.get(state.draftRef);
  assert.equal(state.draftRevision,initial.revision+1);
  assert.deepEqual(current.candidateInput,initial.candidateInput);
  assert.equal(current.plan.scoreRoute.targetVpSchedule[0].plannedCumulativeVp,1);
  assert.deepEqual(current.plan.componentPurposes,initial.plan.componentPurposes);
  assert.deepEqual((await store.get(author.resultRef)).value.decisions[0].dataQuestions,decision.dataQuestions);
  assert.ok(await store.get(originalReplyRef),'original malformed reply remains immutable and readable');
  const followups=state.work.filter(w=>w.investigationFor==='c11-author');
  assert.equal(followups.length,1,'exactly one necessary-fact investigator after an applied revision');
  assert.equal(followups[0].afterAppliedRevision,state.draftRevision);
  assert.deepEqual(followups[0].bindings,state.scope);
  assert.equal(followups[0].inputs.draft.id,`draft:r${state.draftRevision}:summary`);
  assert.deepEqual(followups[0].inputs.decision.value.decisions[0].dataQuestions,decision.dataQuestions);
  assert.equal((await app.finalAssessment()).readyForRelease,false);
  report.checks.push('corrected actual role output commits only its intended Plan block; one new-scope investigator receives exact original pending predicate, not approval');
  app=await make();
  await app.advance({concurrency:1});
  state=await trace('第二次冷恢复实际发送调查任务，未伪造测量',app);
  assert.equal(authorCalls,expectedAuthorCalls);assert.equal(investigatorCalls,1);
  assert.equal(state.work.filter(w=>w.investigationFor==='c11-author').length,1);
  assert.ok(JSON.stringify(requests.at(-1)).includes(question),'original question must be present in actual investigator request');
  assert.equal((await app.finalAssessment()).readyForRelease,false);
  assert.equal((await store.get(state.draftRef)).plan.planHash,current.plan.planHash);
  report.checks.push('cold product scheduling dispatches the pending investigator once with original question/current draft, does not replay author or approve an unanswered fact');
  report.status='passed';
  }
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
report.requestRefs=[];
for(const request of requests)report.requestRefs.push(await store.put(request));
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,status:report.status,checks:report.checks,error:report.error,injectedReplies:report.injectedReplies,providerCalls:0,nativeCalls:report.nativeCalls,productionWrites:0}));
