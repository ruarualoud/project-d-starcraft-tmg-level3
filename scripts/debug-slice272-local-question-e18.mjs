import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-local-question-e18-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes),copy=structuredClone;
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const id='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433';
const report={status:'running',checks:[],injectedReplies:0,paidProviderCalls:0,nativeCalls:0,productionWrites:0};
const controlOnly=process.argv.includes('--control-only');
try{
  const source=copy(original.work.find(w=>w.id===id));assert(source);
  const producer=original.evidence.find(e=>e.id===source.inputs.decision.id);
  const saved=await get(producer.artifactRef),decision=(saved.value??saved).decisions[0];
  const local=[decision.nextInvestigation.expectedNewObservation];
  const parent=decision.nextInvestigation.questionNumbers.map(n=>decision.dataQuestions[n-1].question);
  assert.notDeepEqual(local,parent,'The concrete failure must have different local/parent predicates');
  // Reconstruct only the pre-request fixture. Production bytes and paid history stay unchanged.
  source.status='ready';delete source.operationState;delete source.inputRef;delete source.resultRef;
  let state={...copy(original),work:[source],events:[]},stop=false,mode='method';
  const artifacts=new Map(),store={load:async()=>copy(state),save:async next=>{state=copy(next);},
    get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
  const descriptor=source.inputs.tools.value.laboratory;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e18-exact-local-inquiry',
    shouldStopReadQuery:()=>stop,onReply:()=>{stop=true;},laboratory:{labDescriptor:()=>copy(descriptor)},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Native');}},
    createDraftContext(){assert.fail('No draft mutation');},deliberation:{deliberate:async request=>{
      assert.equal(mode,'method','No additional model role may execute in this engineering gate');
      const inputs=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
      report.deliveredQuestions=copy(inputs.question.value.necessaryQuestions);
      assert.deepEqual(report.deliveredQuestions,local,'Method active question is the parent obligation, not its authorized observation');
      assert.deepEqual(inputs.question.value.parentObligations.necessaryQuestions,parent);
      assert.deepEqual(inputs.question.value.parentObligations.proofContract,decision.nextInvestigation.proofContract);
      assert.deepEqual(inputs.question.value.authorization,decision.nextInvestigation);
      assert.deepEqual(inputs.originalNecessaryQuestions.value,local);
      const output={publicReason:'工程注入：只结束已观察的本次菜单问题，父级控点仍未证明。',unresolvedQuestions:[],
        command:{kind:'conclude',conclusion:{status:'answered',answer:'工程注入：来源1455列出当前先手后菜单；只作该保存菜单的解释，不证明部署、到达或父级联合控制。',
          evidenceNumbers:[1455],nativeFacts:[],conditions:['私有条件场景；父级双点控制仍未证明'],hypothesisAssessments:[]}}};
      report.injectedReplies++;
      return {output,receipt:{providerKind:'explicit_engineering_injection',paidProviderCall:false,contextHash:request.contextHash,
        roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(output),
        outputContractRef:request.responseFormat.outputContractRef,usage:{inputUnits:0,outputUnits:0,totalUnits:0},trainingTruth:false}};
    }}});
  let run;
  if(!controlOnly){
  run=await make();
  for(let turn=0;turn<2;turn++){
    stop=false;await run.advance({concurrency:1});stop=true;
    assert.deepEqual(report.deliveredQuestions,local,'Actual product request delivered wrong question');
    if(state.work.find(w=>w.id===id).status==='evidence_ready')break;
  }
  const work=state.work.find(w=>w.id===id);assert.equal(work.status,'evidence_ready',JSON.stringify(work.operationState?.correction??work.failure));
  const review=state.work.find(w=>w.experimentSourceReviewOf===id);assert(review,'Independent source review required');
  assert.deepEqual(review.inputs.question.value.necessaryQuestions,local);
  assert.deepEqual(review.inputs.question.value.parentObligations.necessaryQuestions,parent);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  report.checks.push('同产品方法请求与独立来源审核使用同一本次观察；父级问题/原授权保留；局部答案不发布Plan');
  run=await make();const cold=await run.inspect();assert.equal(cold.work.find(w=>w.id===id).resultRef,work.resultRef);
  assert.deepEqual(cold.work.find(w=>w.id===review.id).inputs,review.inputs);
  report.checks.push('局部答案及待审核状态冷恢复保持，未重发Provider或执行Native');
  }
  // Exact saved work/evidence queue in a scheduler-only fixture. Historical
  // Native hydration is not under test: omit its replay events, not receipts,
  // work statuses or successful prefixes. The real product still restores them.
  state=copy(original);state.events=state.events.filter(e=>e.type!=='result_saved');
  stop=true;mode='control';run=await make();
  report.scope='Control gate excludes historical Native branch hydration; source/evidence and work queue retained';
  const held=await run.returnInvestigation({goalId:source.experimentGoalId,
    reason:'Engineering fixture: saved local question was answered, but the method proposed an unissued deployment beyond its author stop boundary. Return control without approving facts.'});
  assert(held?.decisionId);const graph=createRosterWorkflowGraphV1(state);
  const queued=original.work.filter(w=>w.id.startsWith(id+':order0:'));
  assert(queued.length);assert(queued.every(w=>!graph.canRun(w.id)));
  const author=state.work.find(w=>w.id===held.decisionId);
  assert.equal(author.role,'roster_workflow_strategy_decision');assert(author.inputs.wholeDraft);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  for(const old of original.work.filter(w=>w.role==='roster_workflow_tool'&&w.status==='evidence_ready'))
    assert.equal(state.work.find(w=>w.id===old.id).resultRef,old.resultRef);
  const beforeCount=state.events.length;run=await make();const again=await run.returnInvestigation({goalId:source.experimentGoalId,reason:'Same explicit control return after cold open'});
  assert.equal(again.decisionId,held.decisionId);assert.equal(state.events.length,beforeCount);
  report.checks.push('原未执行队列经现有产品控制回交后不可派发；已成功Native/原稿不变；冷恢复不重复回交');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,9)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
