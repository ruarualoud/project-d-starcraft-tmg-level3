// Concrete C failure: supported resource total admitted an unexplained gas
// trade-off. Test the observable three-check contract and same product routing;
// injected judgments are not proof of semantic quality or Native results.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {assessRosterWorkflowReadinessV1,createRosterWorkflowReviewAssignmentsV1,
  rosterWorkflowResourceChoiceContractV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
import {ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1} from '../packages/roster-strategist/roster-workflow-draft-v1.mjs';

const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=path.join(root,'build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv');
const counterexample=path.join(root,'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/630d25bc85e70d48e0e1d4a392284ce02060d7c2991e99be0bab94c8c52df089.json');
const output=await fs.mkdtemp(path.join(root,'build/slice272-review-dimensions-e4-'));
const sourceBytes=await fs.readFile(path.join(source,'workflow.json')),original=JSON.parse(sourceBytes);
const resume=process.argv[2]?path.resolve(process.argv[2]):null;
const checkpoint=resume?JSON.parse(await fs.readFile(path.join(resume,'checkpoint.json'),'utf8')):null;
const prior=resume?JSON.parse(await fs.readFile(path.join(resume,'result.json'),'utf8')):null;
const commitMode=process.argv.includes('--plan-commit');
if(commitMode)assert.equal(prior?.status,'passed','only continue the already passed isolated contract checkpoint');
let state={...copy(original),work:[],events:[],reads:[],acceptanceGranted:false};
const artifacts=new Map(),requests=[],steps=[];
if(checkpoint){
  assert.equal(checkpoint.source,source);state=copy(checkpoint.state);
  for(const [ref,body]of Object.entries(checkpoint.derivedArtifacts))artifacts.set(ref,copy(body));
}
const store={load:async()=>copy(state),save:async next=>{state=copy(next);},
  get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8')),
  put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
const draft=await store.get(state.draftRef),verdict=await store.get(draft.builderVerdictRef);
const intentId=`draft:r${state.draftRevision}:plan:publicSummaryText`;
const intentNumber=state.evidence.findIndex(e=>e.id===intentId)+1;
const builderNumber=state.evidence.findIndex(e=>e.id===`draft:r${state.draftRevision}:builder`)+1;
const intentEntry=state.evidence[intentNumber-1];
const names=['budget_facts','declared_choice','opportunity_cost'];
const ids=names.map(n=>'resource_allocation:'+n);
const question='当前已声明的气体保留选择，理由是否足以支持其对当前目标的取舍？';
const reason='工程注入：声明存在，但取舍理由仍不足；不是要求工具替作者排名。';
const q={question,classification:'authored_choice',publicReason:reason,evidenceNumbers:[intentNumber]};
const report={status:'running',checks:[],steps,providerCalls:0,nativeCalls:0,productionWrites:0,
  ...(resume?{continuedFrom:resume,reusedChecks:copy(prior.checks)}:{}),
  fixture:{sourceDraftRef:state.draftRef,counterexample,judgmentsInjected:true,
    continuationKind:commitMode?'plan_revision_through_product':'review_contract_and_routing',
    nativeReceiptsReusedNotInvented:true,modelQualityProven:false,liveReleaseGranted:false}};
let stop=false,reviewCalls=prior?.injections.reviewCalls??0,authorCalls=prior?.injections.authorCalls??0,factCalls=prior?.injections.factCalls??0;
let commitAuthorCalls=0,commitReviewCalls=0;
const revisedSummary=draft.plan.publicSummaryText+'\n【离线工程注入，非真实策略批准】资源保留改为条件决策：只在既定核心单位不变且实际备选的额外作用不服务当前得分路线时保留；若实际对手或路线变化使该作用相关，重新比较该项机会成本。';
const descriptor=original.work.map(w=>w.inputs?.tools?.value?.laboratory).find(d=>d?.sourceStateHash===state.scope.source);
assert.ok(descriptor);
const note=label=>steps.push({label,draftRef:state.draftRef,draftRevision:state.draftRevision,
  work:state.work.map(w=>({id:w.id,role:w.role,status:w.status,resultRef:w.resultRef??null,
    draftOutcomeRef:w.draftOutcomeRef??null,correction:w.operationState?.correction??null})),acceptanceGranted:state.acceptanceGranted});
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
  sessionId:'e4-dimension-contract-offline',laboratory:{labDescriptor:()=>copy(descriptor)},
  builderPort:{evaluateRosterCandidate(candidate){
    if(!commitMode){report.nativeCalls++;assert.fail('No new candidate is proposed in this gate');}
    assert.deepEqual(candidate,draft.candidateInput,'only exact saved Native input can reuse the recorded verdict');
    report.exactNativeAuditReplays=(report.exactNativeAuditReplays??0)+1;
    return copy(verdict);
  }},
  createDraftContext(){assert.fail('No draft mutation in this gate');},shouldStopReadQuery:()=>stop,
  deliberation:{deliberate:async request=>{
    requests.push(copy(request));const a=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    let value;
    if(commitMode){
      const currentIntent=state.evidence.findIndex(e=>e.id===`draft:r${state.draftRevision}:plan:publicSummaryText`)+1;
      const currentBuilder=state.evidence.findIndex(e=>e.id===`draft:r${state.draftRevision}:builder`)+1;
      assert.ok(currentIntent>0&&currentBuilder>0);
      if(a.role==='roster_workflow_strategy_decision'){
        commitAuthorCalls++;assert.ok(commitAuthorCalls<=2);
        if(commitAuthorCalls===1)value={action:'read',publicReason:'工程注入：先读取当前Plan作为实际修订基线。',
          reads:[{evidenceNumber:currentIntent,pointer:''}],catalogueQueries:[],decisions:[]};
        else{
          const schema=ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1;
          const mutation={unitsToUpsert:[],unitIdsToRemove:[],tacticalCardRecordKeys:null,
            rosterBranchSelection:null,rosterCandidateSelection:null,
            plan:Object.fromEntries(Object.keys(schema.properties.plan.properties).map(key=>[key,key==='publicSummaryText'?revisedSummary:null])),
            retainedSectionReasons:schema.properties.retainedSectionReasons.items.properties.section.enum
              .filter(section=>section!=='publicSummaryText').map(section=>({section,publicReason:'本次仅改资源取舍声明，其余字段逐值保留。'}))};
          value={action:'finish',publicReason:'工程注入：执行具名条件化Plan修订，不冒充新工具事实。',reads:[],catalogueQueries:[],decisions:[{
            disposition:'revise',publicReason:'工程注入：将保留决定与路线条件及重开条件绑定；不是证明战略更优。',
            evidenceNumbers:[currentIntent],alternatives:['原样保留；本次选择显式修改条件'],mutation,
            strategicChanges:[{intentPath:'/publicSummaryText',beforeIntent:draft.plan.publicSummaryText,afterIntent:revisedSummary,
              decisionConsequence:'资源保留只在所述条件下成立，条件变化时重开；工程注入不升为实战结论。'}],
            nextInvestigation:null,workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,dataQuestions:[]}]};
        }
      }else{
        assert.equal(a.role,'roster_workflow_final_review');assert.equal(a.inputs.review.value.domainId,'component_choices');
        commitReviewCalls++;assert.ok(commitReviewCalls<=2);
        if(commitReviewCalls===1)value={action:'read',publicReason:'新版本审核显式读取新Plan和同一真实审计。',
          reads:[{evidenceNumber:currentIntent,pointer:''},{evidenceNumber:currentBuilder,pointer:''}],catalogueQueries:[],checks:[]};
        else{
          const handles=new Map(request.roleCommunication.reviewHandles.map(h=>[h.handle,h.checkId]));
          value={action:'finish',publicReason:'标注的组件分项正向注入，其他域仍未审。',reads:[],catalogueQueries:[],
            checks:a.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:handles.get(o.checkId)===ids[2]?'conditional':'supported',
              publicReason:'仅本维度的工程注入，不证明真实模型/策略质量。',
              evidenceNumbers:[handles.get(o.checkId)===ids[0]?currentBuilder:currentIntent],
              conditions:['仅验证新版本提交和审核绑定，非实战验收'],dataQuestions:[]}))};
        }
      }
    }else{
    if(a.role==='roster_workflow_experiment_planner'){factCalls++;assert.fail('Reason adequacy must not call a fact model');}
    if(a.role==='roster_workflow_final_review'){
      reviewCalls++;assert.ok(reviewCalls<=5);
      const handles=new Map(request.roleCommunication.reviewHandles.map(h=>[h.handle,h.checkId]));
      const obligations=a.inputs.review.value.obligations;
      assert.deepEqual(obligations.map(o=>handles.get(o.checkId)).filter(id=>ids.includes(id)),ids,
        'all three dimensions must reach the actual Provider boundary under distinct short handles');
      if(reviewCalls===1||reviewCalls===4)value={action:'read',publicReason:'离线注入：本角色先读取当前实际审计及Plan，不把前一角色已读当自己已读。',
        reads:[{evidenceNumber:builderNumber,pointer:''},{evidenceNumber:intentNumber,pointer:''}],catalogueQueries:[],checks:[]};
      else if(reviewCalls===2)value={action:'finish',publicReason:'工程反例：只返回旧单总标签，不满足新分项义务。',reads:[],catalogueQueries:[],
        checks:[{checkId:obligations[0].checkId,verdict:'supported',publicReason:'工程注入的非资源条目。',evidenceNumbers:[intentNumber],conditions:[],dataQuestions:[]},
          {checkId:'resource_allocation',verdict:'supported',publicReason:reason,evidenceNumbers:[intentNumber],conditions:[],dataQuestions:[copy(q)]}]};
      else value={action:'finish',publicReason:'标注的逐项审核注入；不是实际策略验收。',reads:[],catalogueQueries:[],
        checks:obligations.map(o=>{
          const id=handles.get(o.checkId),bad=id===ids[2]&&reviewCalls===3;
          return {checkId:o.checkId,verdict:bad?'requires_revision':id===ids[2]?'conditional':'supported',
            publicReason:bad?reason:id===ids[2]?'工程正向注入：在明确条件和代价下保留该选择；不证明实战优势。':'工程注入：仅此维度通过，不代表其他维度。',
            evidenceNumbers:[id===ids[0]?builderNumber:intentNumber],
            conditions:id===ids[2]?['仅用于验证产品控制流的假设判断，不是实际模型结论']:[],
            dataQuestions:id===ids[2]?[{...q,publicReason:bad?reason:'注入的有条件理由已满足；仍不赋予真实策略批准。'}]:[]};})};
    }else{
      assert.equal(a.role,'roster_workflow_strategy_decision');authorCalls++;assert.ok(authorCalls<=2);
      assert.equal(a.inputs.wholeDraft.value.rosterEditAuthority,'agent_may_reselect_after_evidence');
      value={action:'finish',publicReason:'离线注入保留原案，交独立复审。',reads:[],catalogueQueries:[],decisions:[{
        disposition:'retain',publicReason:'工程注入：当前选择保持不变，仅由独立复审判定所给理由；没有新事实或策略胜率证明。',
        evidenceNumbers:[intentNumber],alternatives:['另选方案或补足理由；工程不代选'],mutation:null,strategicChanges:[],
        nextInvestigation:null,workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,dataQuestions:[copy(q)]}]};
    }
    }
    return {output:value,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
      contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(value)}};
  }}});
try{
  let run=await make();
  if(commitMode){
    const oldRef=state.draftRef,oldRevision=state.draftRevision,oldWork=copy(state.work);
    const id=`e4-plan-revision:r${oldRevision}`;
    await run.requestDecision({id,question:'工程单步：保持原军表，只把资源保留改成具名条件及重开条件，走正式结构化修订。'});
    await run.advance({concurrency:1});note('作者实际读取当前Plan');
    await run.advance({concurrency:1});note('通过原产品联合提交Plan新版本，军表仍逐值相同');
    assert.equal(state.draftRevision,oldRevision+1);assert.notEqual(state.draftRef,oldRef);
    const changed=await store.get(state.draftRef);
    assert.deepEqual(changed.candidateInput,draft.candidateInput);
    assert.equal(changed.plan.publicSummaryText,revisedSummary);
    for(const key of ['componentPurposes','scoreRoute','lossResourceBudget','deploymentConcept','opponentHypotheses','counterResponses','invalidationTriggers'])
      assert.deepEqual(changed.plan[key],draft.plan[key],`unmodified ${key} must remain exact`);
    assert.equal(report.exactNativeAuditReplays,1);assert.equal(state.acceptanceGranted,false);
    report.checks.push('Plan-only修改实际经Builder精确原件重放和commit_draft提交；未改字段/军表逐值保留，未新建Native场景');
    await run.requestFinalReviews();
    const next=state.work.find(w=>w.draftRevision===state.draftRevision&&w.reviewDomain==='component_choices');
    assert.equal(next.inputs.review.value.resourceAllocationReviewVersion,2);
    assert.deepEqual(next.inputs.review.value.obligations.map(o=>o.checkId).filter(id=>ids.includes(id)),ids);
    assert.ok(!next.resultRef,'r8 approval must not stand in for the changed r9 claim');
    await run.advance({concurrency:1});note('r9组件审核读新声明/真实审计');
    await run.advance({concurrency:1});note('r9组件分项结果保存，其他域保持待审核');
    const reviewed=state.work.find(w=>w.id===next.id);
    assert.equal(reviewed.status,'evidence_ready',JSON.stringify(reviewed.operationState?.correction));
    const assessment=await run.finalAssessment();
    assert.ok(!assessment.semanticIssues.some(i=>i.workId===next.id));assert.equal(assessment.readyForRelease,false);
    for(const old of oldWork.filter(w=>w.resultRef))assert.equal(state.work.find(w=>w.id===old.id).resultRef,old.resultRef);
    report.checks.push('新Plan确实重新审核三个维度，旧结果保留不冒充新批准，其余未审域仍阻止发布');
    stop=true;const count=requests.length;run=await make();await run.advance({concurrency:1});
    assert.equal(requests.length,count);assert.equal(state.draftRef,hash(changed));
    assert.equal((await run.finalAssessment()).readyForRelease,false);
    report.checks.push('提交后冷重建保持新Plan/未审项；不重复Builder/模型，不自动准出');
  }else{
  if(!resume){
  const actual=JSON.parse(await fs.readFile(counterexample,'utf8')).value.checks.find(c=>c.checkId==='resource_allocation');
  assert.equal(actual.verdict,'supported');
  assert.ok(actual.dataQuestions.some(q=>q.classification==='authored_choice'&&q.publicReason.includes('does not explicitly justify')));
  await run.requestFinalReviews();
  let review=state.work.find(w=>w.reviewDomain==='component_choices');
  assert.deepEqual(review.inputs.review.value.obligations.map(o=>o.checkId).filter(id=>ids.includes(id)),ids,
    'a single aggregate currently hides the separately missing adequacy verdict');
  assert.equal(review.inputs.review.value.resourceAllocationReviewVersion,2);
  assert.deepEqual(review.inputs.reviewScope.value.obligations,review.inputs.review.value.obligations);
  report.checks.push('产品调度/保存scope有三个独立既有check，不新增模型角色');
  // Other domains are labelled pass fixtures to isolate the changed boundary,
  // not rerun tests or claims that those domains genuinely passed this Plan.
  for(const work of state.work.filter(w=>w.reviewDomain!=='component_choices')){
    const checks=work.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:'supported',
      publicReason:'隔离工程夹具，不是实际语义判断',evidenceNumbers:[intentNumber],evidenceRefs:[{id:intentId,artifactRef:intentEntry.artifactRef}],conditions:[],dataQuestions:[]}));
    work.status='evidence_ready';work.resultRef=await store.put({kind:'interpretation',value:{checks,acceptanceGranted:false},conditions:['offline injection']});
  }
  run=await make();
  await run.advance({concurrency:1});note('先读当前审计与Plan');
  await run.advance({concurrency:1});note('旧单总标签被原义务覆盖校验拒绝');
  review=state.work.find(w=>w.id===review.id);
  assert.equal(review.status,'needs_model_choice');
  assert.ok(review.operationState.correction.errors.some(e=>e.code==='review_obligation_coverage'));
  report.checks.push('实际旧形状不能替代三个判断；原回复保留，使用既有局部纠错');
  await run.advance({concurrency:1});note('分项回复：事实/声明过，取舍不足');
  const assessment=await run.finalAssessment();
  assert.deepEqual(assessment.semanticIssues.map(i=>i.checkId),[ids[2]]);
  assert.equal(assessment.readyForRelease,false);
  await run.advance({concurrency:1});note('只有理由缺口由Host回作者，无事实模型');
  const owner=state.work.find(w=>w.resolutionGroupId&&w.status==='evidence_ready');
  assert.ok(owner);assert.equal((await store.get(owner.resultRef)).value.coordination.questions[0].resolutionRequired,'author_rationale_revision');
  await run.advance({concurrency:1});note('作者保留提案触发实际原文读取，尚未采纳');
  const awaiting=state.work.find(w=>w.role==='roster_workflow_strategy_decision');
  if(awaiting?.status==='needs_model_choice'&&awaiting.operationState.evidenceReadHandoffs?.length){
    await run.advance({concurrency:1});note('作者在原文读取后明确确认保留');
  }
  }else{
    const awaiting=state.work.find(w=>w.role==='roster_workflow_strategy_decision');
    assert.equal(awaiting?.status,'needs_model_choice');
    assert.ok(awaiting.operationState.evidenceDelivery||awaiting.operationState.evidenceReadHandoffs?.length,
      'resume only the saved ordinary evidence-read/confirmation boundary');
    assert.equal(awaiting.operationState.pending,null);
    await run.advance({concurrency:1});note('原读取完成后由同一作者确认，不重跑已过分项/路由前缀');
  }
  const author=state.work.find(w=>w.role==='roster_workflow_strategy_decision');
  assert.equal(author.status,'evidence_ready',JSON.stringify(author.operationState?.correction));assert.ok(author.draftOutcomeRef);
  const next=state.work.find(w=>w.reviewDomain==='component_choices'&&w.reviewRound===2);
  assert.equal(next.inputs.review.value.resourceAllocationReviewVersion,2);
  await run.advance({concurrency:1});note('新复审角色显式读取当前原件');
  await run.advance({concurrency:1});note('三项均过才结束本域，不自动发布或改表');
  const assessment=await run.finalAssessment();assert.deepEqual(assessment.semanticIssues,[]);assert.equal(assessment.readyForRelease,true);
  assert.equal(state.acceptanceGranted,false);assert.equal(state.draftRef,original.draftRef);
  report.checks.push('分项负面精确回作者；注入条件性正面可结束本域，工程不强制消费/改表/最终发布');
  stop=true;const count=requests.length;run=await make();await run.advance({concurrency:1});
  assert.equal(requests.length,count);assert.equal((await run.finalAssessment()).readyForRelease,true);
  report.checks.push('冷重建保留当前分项结果与原草案，零重复请求');
  // Old requests keep their own sent obligations. A new contract is not a
  // reinterpretation of a paid old reply or an invalidation of old acceptance.
  const old=original.work.find(w=>w.reviewDomain==='component_choices'&&w.inputs.review?.value?.obligations.some(o=>o.checkId==='resource_allocation'));
  assert.ok(old);
  const oldState={...state,work:[copy({...old,draftRevision:state.draftRevision})]};
  const readiness=assessRosterWorkflowReadinessV1({draft,verdict,state:oldState});
  const saved=createRosterWorkflowReviewAssignmentsV1({state:oldState,readiness}).find(w=>w.reviewDomain==='component_choices');
  assert.deepEqual(saved.inputs,old.inputs);
  const fixed=rosterWorkflowResourceChoiceContractV1({role:'roster_workflow_strategy_decision',inputs:{requirements:{value:{mechanicalFacts:{resourceAllocation:{
    ...readiness.mechanicalFacts.resourceAllocation,rosterEditsAllowed:false}}}}}});
  assert.equal(fixed.resourceFacts.rosterEditsAllowed,false);assert.equal(fixed.forceResourceExhaustion,false);
  report.checks.push('旧任务义务/原回复不改，固定表仍不获改表权或强制花气要求');
  }
  report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message.slice(0,3500),stack:e.stack?.split('\n').slice(0,5)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(source,'workflow.json')),sourceBytes);
report.injections={reviewCalls,authorCalls,factCalls,...(commitMode?{commitAuthorCalls,commitReviewCalls}:{})};
for(const [i,request]of requests.entries())await fs.writeFile(path.join(output,`request-${i+1}.json`),JSON.stringify(request,null,2)+'\n');
await fs.writeFile(path.join(output,'checkpoint.json'),JSON.stringify({state,derivedArtifacts:Object.fromEntries(artifacts),source},null,2)+'\n');
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,status:report.status,checks:report.checks,error:report.error,injections:report.injections}));
