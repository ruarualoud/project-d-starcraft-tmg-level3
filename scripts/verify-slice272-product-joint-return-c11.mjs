// C11: full product role -> joint draft/context change -> exact saved Builder
// fact read -> independent source review -> author. Explicit reply injections;
// saved Native audits are reused only for their exact candidates. No new game.
// Optional output argument continues THIS test's failed boundary, never B.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {isDeepStrictEqual as equal} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {projectRosterWorkflowDraftV1} from '../packages/roster-strategist/roster-workflow-draft-v1.mjs';
import {publishRosterWorkflowPlanBlocksV1} from '../packages/roster-strategist/roster-workflow-plan-blocks-v1.mjs';

const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const output=process.argv[2]?path.resolve(process.argv[2]):await fs.mkdtemp(path.join(root,'build/slice272-convergence-c11-joint-return-'));
if(!output.startsWith(path.join(root,'build/slice272-convergence-c11-joint-return-')))throw Error('C11_TEST_PATH_REQUIRED');
const reportPath=path.join(output,'result.json');
const report=process.argv[2]?JSON.parse(await fs.readFile(reportPath,'utf8')):
  {status:'running',phase:'prepare',checks:[],steps:[],attempts:[],injectedReplies:0,contextCreations:0,cachedAuditReads:0,
    providerCalls:0,nativeCalls:0,productionWrites:0,scope:'Injected product communication/control-flow only, not strategy acceptance'};
if(process.argv[2]){
  assert.equal(report.status,'failed','only a failed test boundary can continue');
  report.attempts.push({phase:report.phase,error:report.error,previousInjectedReplies:report.injectedReplies});
  delete report.error;report.status='running';
}
const save=()=>fs.writeFile(reportPath,JSON.stringify(report,null,2)+'\n');
const prepared=JSON.parse(await fs.readFile(path.join(root,'build/slice272-convergence-c06-commit-k000hn/prepared.json'),'utf8'));
const initial=copy(prepared.initial),beforeVerdict=prepared.fixedTransition.verdict,afterVerdict=prepared.joint.verdict;
initial.revision=Math.max(initial.revision,...initial.plan.revisions.map(r=>Number(/^workflow-revision-(\d+)$/u.exec(r.revisionId)?.[1]??0)));
const store=createRosterDecisionWorkflowStoreV1({directory:path.join(output,'workflow')});
const firstScope={army:hash(initial.candidateInput),plan:initial.plan.planHash,map:'c11-joint-map',rules:'c11-rules-before',source:'c11-source-before'};
const question='本次移除Goliath升级后，军表是否合法，实际已花与未花矿是多少？';
const mutatedSummary='离线调度测试：Goliath不带Ares-Class Targeting System；军表1980/2000矿，20矿仍待作者分配。其余既有计划保留，不宣称本次替换更优。';
const mutation=copy(prepared.mutation);mutation.plan.publicSummaryText=mutatedSummary;
const restoredSummary='离线调度测试：同候选审计确认移除升级留下20矿；作者选择恢复Goliath原Ares-Class Targeting System并恢复2000分。只验证证据驱动的联合修订，不宣称优于旧策略。';
const restoreMutation=copy(mutation),oldUnit=initial.candidateInput.units.find(u=>u.unitInstanceId==='goliath-1');
restoreMutation.unitsToUpsert=[{unitInstanceId:oldUnit.unitInstanceId,recordKey:oldUnit.recordKey,compositionKind:oldUnit.compositionKind,
  upgradeSelections:oldUnit.upgrades.map(u=>({upgradeName:u.upgradeName,nominatedModelId:u.nominatedModelId??null}))}];
restoreMutation.plan.publicSummaryText=restoredSummary;
const authorDecision={disposition:'revise',publicReason:'注入的军表/Plan联合变化：取消该升级并明确留下的预算，后续必须读取同候选审计；非策略优越性结论。',
  evidenceNumbers:[],alternatives:['保留原升级，保持2000分'],mutation,
  strategicChanges:[{intentPath:'/candidateInput/units/goliath-1/upgrades',beforeIntent:'保留Ares-Class Targeting System',afterIntent:'移除该升级',decisionConsequence:'Goliath不再依赖该升级，保留20矿待分配'},
    {intentPath:'/publicSummaryText',beforeIntent:'原方案记录2000分',afterIntent:'明确当前1980分与未分配20矿',decisionConsequence:'不能把未满分的中间表发布为成品'}],
  workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,
  dataQuestions:[{question,classification:'necessary_fact',publicReason:'预算后继选择依赖当前候选的合法性与精确费用',evidenceNumbers:[]}],
  nextInvestigation:{questionNumbers:[1],decisionToEnable:'决定剩余预算后续分配',whyExistingEvidenceInsufficient:'旧候选审计不能证明修改后的费用；优先读取已经生成的新Builder审计',
    expectedNewObservation:'同候选合法性和费用',stopWhen:'查清这一候选，不搜索新替换或模拟对局',proofContract:{version:1,obligations:[{
      questionNumber:1,planClaimPath:'/plan/publicSummaryText',observation:'candidate_audit',proofRequirement:'state_verdict',roundScope:{kind:'not_applicable',throughRound:null},
      conditions:['同一当前候选及冻结数据版本'],ifSupported:'据实际余额选择后续分配',ifRefuted:'先修非法候选或错误费用'}]}}};
function laboratory(scope){return {labDescriptor:()=>({schema:'starcraft_tmg_pregame_scene_laboratory_descriptor_v1',laboratoryId:'c11-joint-'+scope.army.slice(0,12),
  sourceStateHash:scope.source,rulesRuntimeHash:scope.rules}),describeQueryContext(){report.nativeCalls++;assert.fail('No new Native query: use saved exact audit');}};}
const builderPort={evaluateRosterCandidate(candidate){
  report.cachedAuditReads++;
  if(equal(candidate,initial.candidateInput))return copy(beforeVerdict);
  assert.deepEqual(candidate,prepared.joint.draft.candidateInput,'cached Native audit is valid only for its exact original candidate');
  return copy(afterVerdict);
}};
const deliberation={deliberate:async request=>{
  const a=request.promptNodes.find(n=>n.kind==='workflow_role_assignment'),s=await store.load();
  assert.ok(a);const w=s.work.find(w=>w.id===a.workId);
  const calls=w.operationState?.calls?.length??0;
  assert.ok(calls<4,'stop the scripted test if one role is looping; never clear its count');
  let answer;
  const currentAudit=s.evidence.find(e=>e.id===`draft:r${s.draftRevision}:builder`);
  const auditNumber=currentAudit?s.evidence.indexOf(currentAudit)+1:null;
  const seen=request.promptNodes.find(n=>n.kind==='citation_access')?.directlyReadEvidenceNumbers??[];
  const readAudit=()=>({action:'read',publicReason:'注入：读同候选原Builder审计，不重算、不引用旧军表事实。',reads:[{evidenceNumber:auditNumber,pointer:''}],catalogueQueries:[]});
  if(a.workId==='c11-joint-author')answer={action:'finish',publicReason:authorDecision.publicReason,reads:[],catalogueQueries:[],decisions:[copy(authorDecision)]};
  else if(a.role==='roster_workflow_experiment_planner'){
    assert.ok(auditNumber,'current audit must be published before investigator runs');
    if(!seen.includes(auditNumber))answer={...readAudit(),workOrders:[],unresolvedQuestions:[question],conclusion:null};
    else answer={action:'conclude',publicReason:'注入：只汇总已读同候选真实保存的Builder输出。',reads:[],catalogueQueries:[],workOrders:[],unresolvedQuestions:[],
      conclusion:{status:'answered',answer:'该候选合法；1980矿已花、20矿未花。只证明构筑合法性/成本，不证明移除升级更优。',
        evidenceNumbers:[auditNumber],nativeFacts:[{evidenceNumber:auditNumber,pointer:'/status',expectedValueJson:JSON.stringify(afterVerdict.status),purpose:'当前候选的原生合法性'},
          {evidenceNumber:auditNumber,pointer:'/summary',expectedValueJson:JSON.stringify(afterVerdict.summary),purpose:'同候选精确费用与余额'}],
        conditions:['冻结Builder候选一致；未证明策略收益，未发布最终军表'],hypothesisAssessments:[]}};
  }else if(a.role==='roster_workflow_final_review'){
    assert.ok(!w.reviewDomain,'only the source/coverage review belongs to this fixture, not final Plan approval');
    if(!seen.includes(auditNumber))answer={...readAudit(),checks:[]};
    else answer={action:'finish',publicReason:'显式注入来源核验，只核对当前候选原审计；不审核战略优越性。',reads:[],catalogueQueries:[],
      checks:a.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:'supported',publicReason:'原审计同候选费用1980/20；仅覆盖构筑合法性和费用问题。',
        evidenceNumbers:[auditNumber],conditions:['offline injected review, not actual model evaluation'],dataQuestions:[]}))};
  }else if(a.role==='roster_workflow_strategy_decision'){
    if(!seen.includes(auditNumber))answer={...readAudit(),decisions:[]};
    else answer={action:'finish',publicReason:'注入作者接收已核查费用，选择恢复原升级填回20矿，并同步修改Plan；不重复查询同一费用。',reads:[],catalogueQueries:[],decisions:[{
      disposition:'revise',publicReason:'当前审计确认余额20；本注入选择恢复已知合法原升级，不把保留未分配预算当完成，也不宣称战略最优。',evidenceNumbers:[auditNumber],
      alternatives:['继续保留1980分中间表，或另查其他用途'],
      strategicChanges:[{intentPath:'/candidateInput/units/goliath-1/upgrades',beforeIntent:'删除升级留下20矿未分配',afterIntent:'恢复原Ares-Class Targeting System',decisionConsequence:'用明确选择替代悬置预算，真实Builder重新校验'},
        {intentPath:'/publicSummaryText',beforeIntent:'1980分中间表',afterIntent:'记录恢复升级与2000分目标',decisionConsequence:'军表与Plan保持同步；不把工具事实变成战略评分'}],
      mutation:copy(restoreMutation),nextInvestigation:null,workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,
      dataQuestions:[{question,classification:'answered_fact',publicReason:'当前同候选Builder原审计及来源检查已回答',evidenceNumbers:[auditNumber]},
        {question:'剩余20矿如何分配？',classification:'decided_here',publicReason:'作者在本次结构化修改中明确恢复原升级；由Builder判断合法性，不交实验室替作者选',evidenceNumbers:[auditNumber]}]}]};
  }else assert.fail('Unexpected role '+a.role);
  report.injectedReplies++;
  return {output:answer,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,contextHash:request.contextHash,
    roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(answer)}};
}};
async function make(){
  const scope=(await store.load()).scope;
  return createRosterDecisionWorkspaceRunV1({workflowStore:store,scope,sessionId:'c11-joint-return',builderPort,laboratory:laboratory(scope),deliberation,
    createDraftContext:async draft=>{
      report.contextCreations++;
      const restored=equal(draft.candidateInput,initial.candidateInput);
      if(!restored)assert.deepEqual(draft.candidateInput,prepared.joint.draft.candidateInput);
      const next={...firstScope,army:hash(draft.candidateInput),plan:draft.plan.planHash,
        rules:restored?firstScope.rules:'c11-rules-after',source:restored?firstScope.source:'c11-source-after'};
      return {scope:next,laboratory:laboratory(next)};
    }});
}
async function observe(app,label){
  const s=await store.load();
  report.steps.push({label,scope:s.scope,draftRef:s.draftRef,draftRevision:s.draftRevision,
    work:s.work.map(w=>({id:w.id,role:w.role,status:w.status,resultRef:w.resultRef,draftOutcomeRef:w.draftOutcomeRef,
      investigationFor:w.investigationFor,experimentSourceReviewOf:w.experimentSourceReviewOf,strategyContinuationOf:w.strategyContinuationOf,
      calls:w.operationState?.calls,correction:w.operationState?.correction,failure:w.failure})),
    readiness:await app.readiness(),outcomes:await app.experimentOutcomes()});
  await save();console.log(JSON.stringify({phase:report.phase,label,revision:s.draftRevision,injectedReplies:report.injectedReplies,
    work:report.steps.at(-1).work.map(w=>({id:w.id,status:w.status}))}));return s;
}
try{
  if(report.phase==='prepare'){
    initial.builderVerdictRef=await store.put(beforeVerdict);
    await store.save({schema:'roster_decision_workflow_v1',scope:firstScope,draftRef:await store.put(initial),draftRevision:initial.revision,evidence:[],events:[],reads:[],work:[],acceptanceGranted:false});
    const core=await createRosterDecisionWorkflowV1({store,execute(){assert.fail('No execution during fixture setup');}});
    await core.dispatch({type:'publish_evidence',id:`draft:r${initial.revision}:summary`,kind:'proposal',title:'Historical draft in isolated injected scope',bindings:firstScope,
      conditions:['Not new production'],value:projectRosterWorkflowDraftV1(initial)});
    await core.dispatch({type:'publish_evidence',id:`draft:r${initial.revision}:builder`,kind:'tool_receipt',title:'Exact original saved Builder audit',bindings:firstScope,
      conditions:['Exact candidate only, no new execution'],value:beforeVerdict});
    await core.dispatch({type:'publish_evidence',id:'c11-old-menu',kind:'tool_receipt',title:'Explicit injected old-scene menu, not Native',bindings:firstScope,
      conditions:['Injected stale-source boundary only'],value:{injected:true,currentState:'before-army-edit',enabled:['old-menu-entry']}});
    await publishRosterWorkflowPlanBlocksV1(core,{plan:initial.plan,bindings:firstScope,prefix:`draft:r${initial.revision}:plan`});
    const app=await make();await app.requestDecision({id:'c11-joint-author',question:'注入联合改表测试：取消一项升级、同步Plan，向同候选审计查合法性和实际费用，不宣称更优。'});
    report.phase='joint_commit';await save();
  }
  if(report.phase==='joint_commit'){
    const app=await make();await app.advance({concurrency:1});
    const s=await observe(app,'作者实际输出后，联合改表与新上下文提交'),draft=await store.get(s.draftRef);
    const author=s.work.find(w=>w.id==='c11-joint-author');
    assert.equal(s.draftRevision,initial.revision+1,JSON.stringify(author.operationState?.correction??author.failure));
    assert.deepEqual(draft.candidateInput,prepared.joint.draft.candidateInput);
    assert.equal(draft.plan.publicSummaryText,mutatedSummary);
    assert.equal(s.scope.army,hash(draft.candidateInput));assert.equal(s.scope.plan,draft.plan.planHash);
    assert.equal(s.scope.rules,'c11-rules-after');assert.equal(s.scope.source,'c11-source-after');assert.equal(report.contextCreations,1);
    const inspect=await app.inspect();assert.notEqual(inspect.evidence.find(e=>e.id==='c11-old-menu').validity,'current');
    assert.equal(inspect.evidence.find(e=>e.id===`draft:r${s.draftRevision}:builder`).validity,'current');
    assert.deepEqual(await store.get(s.evidence.find(e=>e.id==='c11-old-menu').artifactRef),{injected:true,currentState:'before-army-edit',enabled:['old-menu-entry']});
    const follow=s.work.filter(w=>w.investigationFor==='c11-joint-author');assert.equal(follow.length,1);
    assert.deepEqual(follow[0].bindings,s.scope);assert.equal(follow[0].inputs.draft.id,`draft:r${s.draftRevision}:summary`);
    report.committedDraftRef=s.draftRef;report.initialAuthorCallCount=author.operationState.calls.length;report.phase='fact_return';
    report.checks.push('actual author executor commits changed army and Plan together, builds one new context, retires old-scene evidence, and schedules one new-scope inquiry');await save();
  }
  if(report.phase==='fact_return'){
    // Each boundary is checkpointed. This bounds the test driver, NOT product
    // inquiry limits; a stopped test never clears counters or approval state.
    for(let step=0;step<12;step++){
      const app=await make(),before=await store.load();
      const returned=before.work.find(w=>w.role==='roster_workflow_strategy_decision'&&w.id!=='c11-joint-author');
      if(returned?.draftOutcomeRef){report.returnedAuthorId=returned.id;report.phase='verify_return';await save();break;}
      await app.advance({concurrency:2});
      const s=await observe(app,'冷恢复后只推进未完成的事实/审核/作者边');
      const applied=s.work.find(w=>w.role==='roster_workflow_strategy_decision'&&w.id!=='c11-joint-author'&&w.draftOutcomeRef);
      if(applied){
        const outcome=await store.get(applied.draftOutcomeRef);assert.equal(outcome.applied,true,'only an explicit actual author commit may change the draft here');
        report.returnedAuthorId=applied.id;report.phase='verify_return';await save();
      }else{
        assert.equal(s.draftRef,report.committedDraftRef,'fact investigation may not silently alter army/Plan');
        assert.equal(report.contextCreations,1,'cold recovery must not rebuild the already committed source');
      }
      const failures=s.work.filter(w=>w.status==='needs_repair');assert.equal(failures.length,0,JSON.stringify(failures.map(w=>({id:w.id,failure:w.failure}))));
      const corrections=s.work.filter(w=>w.status==='needs_model_choice'&&w.operationState?.correction?.errors?.length);
      assert.equal(corrections.length,0,JSON.stringify(corrections.map(w=>({id:w.id,correction:w.operationState.correction}))));
      if(report.phase==='verify_return')break;
    }
    assert.equal(report.phase,'verify_return','bounded fixture did not reach a saved author outcome; inspect the last boundary, no blind continuation');
  }
  if(report.phase==='verify_return'){
    const app=await make(),s=await store.load(),returned=s.work.find(w=>w.id===report.returnedAuthorId);
    const outcome=await store.get(returned.draftOutcomeRef),result=await store.get(returned.resultRef);
    assert.equal(outcome.applied,true);
    assert.equal(result.value.decisions[0].dataQuestions.find(q=>q.question===question).classification,'answered_fact');
    assert.equal(result.value.decisions[0].dataQuestions.find(q=>q.question==='剩余20矿如何分配？').classification,'decided_here');
    assert.ok(report.steps.some(step=>step.outcomes.some(e=>e.acceptedForStrategy===true)),'independent source approval must precede the second author commit, not be invented after evidence expires');
    assert.equal(s.work.find(w=>w.id==='c11-joint-author').operationState.calls.length,report.initialAuthorCallCount,'no replay of completed initial author');
    const finalDraft=await store.get(s.draftRef);
    assert.deepEqual(finalDraft.candidateInput,initial.candidateInput);assert.equal(finalDraft.plan.publicSummaryText,restoredSummary);
    assert.equal(s.draftRevision,initial.revision+2);assert.equal(report.contextCreations,2);
    assert.equal(s.scope.army,hash(finalDraft.candidateInput));assert.equal(s.scope.plan,finalDraft.plan.planHash);
    assert.equal((await app.finalAssessment()).readyForRelease,false);
    report.checks.push('actual read/source-review/author return leads to a second explicit joint revision; facts remain original, no redundant Native query, replay of completed author or premature final release');
    report.status='passed';report.phase='complete';
  }
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
await save();console.log(JSON.stringify({output,status:report.status,phase:report.phase,checks:report.checks,error:report.error,
  injectedReplies:report.injectedReplies,contextCreations:report.contextCreations,cachedAuditReads:report.cachedAuditReads,providerCalls:0,nativeCalls:report.nativeCalls,productionWrites:0}));
