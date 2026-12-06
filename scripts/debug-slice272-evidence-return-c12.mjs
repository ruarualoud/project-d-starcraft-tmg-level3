// Continue the saved negative-boundary fixture with actual omitted Native
// lineage. Replies are explicit offline injections, never Provider evidence.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const contextOnly=process.argv[2]==='--owner-context-from-saved';
const strategyOnly=process.argv[2]==='--strategy-from-saved'||contextOnly;
const parentOnly=process.argv[2]==='--parent-from-saved';
assert.ok(!process.argv[2]||strategyOnly||parentOnly,'Unknown debug argument');
const prefix=strategyOnly||parentOnly?path.resolve(process.argv[3]):path.join(root,'build/slice272-paused-owner-chain-c12-0QEzSM');
if(strategyOnly||parentOnly){
  assert.ok(prefix.startsWith(path.join(root,'build/slice272-evidence-return-c12-')));
  assert.equal(JSON.parse(await fs.readFile(path.join(prefix,'result.json'),'utf8')).status,'passed');
}
const out=await fs.mkdtemp(path.join(root,'build/slice272-evidence-return-c12-'));
const originalBytes=await fs.readFile(path.join(base,'workflow.json'));
const sourceBytes=await fs.readFile(path.join(prefix,'isolated-checkpoint.json.gz'));
let state=JSON.parse(gunzipSync(sourceBytes)),stop=false;
const initial=structuredClone(state),memory=new Map(JSON.parse(gunzipSync(await fs.readFile(path.join(prefix,'new-artifacts.json.gz')))));
const inheritedRefs=new Set(memory.keys());
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8'));
const store={load:async()=>structuredClone(state),save:async next=>{state=structuredClone(next);},get,
  put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
const target=state.work.find(w=>w.status==='ready'||strategyOnly&&w.role==='roster_workflow_strategy_decision'&&w.status==='needs_model_choice'&&!w.operationState?.pending);
assert.equal(target?.role,strategyOnly?'roster_workflow_strategy_decision':'roster_workflow_experiment_planner');
if(!strategyOnly)assert.ok(parentOnly?target.resumesStrategyFrontierOf:target.id.endsWith(':source-revision'));
const descriptor=await get(state.evidence.filter(e=>e.id.startsWith('tool-contract:')).at(-1).artifactRef);
const native=await get(state.evidence[501].artifactRef),map=await get(state.evidence[441].artifactRef);
const arrival=(await get('2d845dd834797abb3af1dd26a302009e31c62b52ca3271c2a9c3840cee251e1b')).value;
const sourceNumbers=[442,502,522],sourceObjects=new Map([[442,map],[502,native],[522,arrival]]);
// wholeDraft is an actual inline product projection, not an evidence handle.
// Read/cite the saved draft summary and assert the delivered complete body below.
const strategySourceNumbers=strategyOnly?[...sourceNumbers,...['draft','newFacts0','newFacts1','priorAuthorDecision'].map(key=>{
  const input=target.inputs[key],index=state.evidence.findIndex(e=>e.id===input.id);
  assert.ok(index>=0,'Saved strategy input must resolve: '+key);return index+1;
})]:[];
const priorAuthor=strategyOnly?await get(state.work.find(w=>w.id===target.strategyContinuationOf).resultRef):null;
let priorQuestions=strategyOnly?structuredClone((priorAuthor.value??priorAuthor).decisions[0].dataQuestions):[];
// Answer only the originally delegated arrival/entry predicates. A higher
// strategic owner may also carry authored budget/component/counter choices;
// these do not become measured facts because this child experiment returned.
const sourcePrefix=JSON.parse(gunzipSync(await fs.readFile(path.join(root,'build/slice272-paused-owner-chain-c12-0QEzSM/isolated-checkpoint.json.gz'))));
const knownQuestions=new Set(sourcePrefix.work.find(w=>w.status==='ready').inputs.sourceRepairStage.value.necessaryQuestions.map(q=>q.question));
const rootOwner=strategyOnly&&target.id==='product:after-teach:r2:subject-v1:followup:r3:decision';
if(rootOwner&&!contextOnly){
  // This saved author explicitly authorized ONE early Marine witness, not a
  // whole-army rehearsal. Keep the broader wording but its declared stop scope.
  const selected=(priorAuthor.value??priorAuthor).decisions[0].nextInvestigation;
  assert.equal(selected.stopWhen,'Return one bounded single-unit arrival witness for one early Marine squad to the nearest marker through round 2; do not simulate a full match, whole-army schedule or multi-round army rehearsal.');
  assert.equal(priorQuestions.length,5);
  knownQuestions.add('Can the declared early/mid activation order physically reach and hold a mission marker before the round-2 scoring window on the bound map?');
  assert.equal(target.inputs.requirements.value.mechanicalFacts.actualMineralSpend,2000);
  const updates=[null,
    {classification:'decided_here',evidenceNumbers:[343,342],publicReason:'离线注入：保留已实际提交的2000矿军表；当前Builder审核343已满足目标，不重复选择或提交旧1980分支。'},
    {classification:'authored_choice',evidenceNumbers:[352],publicReason:'离线注入：当前r3的Goliath用途保留为通用重火力支援，不宣称已测反载具优势。'},
    {classification:'authored_choice',evidenceNumbers:[362],publicReason:'离线注入：保留当前r3的r1条件反制声明；并非已测收益。'},
    {classification:'authored_choice',evidenceNumbers:[346,347],publicReason:'离线注入：保留当前r3已声明的VP目标和损失预算；仅为有条件计划，不是未来实得分。'}];
  priorQuestions=priorQuestions.map((q,i)=>updates[i]?{...q,...updates[i]}:q);
}
const answersArrival=q=>q.classification==='necessary_fact'&&knownQuestions.has(q.question);
if(strategyOnly&&!contextOnly){
  assert.ok(priorQuestions.filter(q=>q.classification==='necessary_fact').every(answersArrival),'Do not fabricate answers to a different required question');
  for(const q of priorQuestions.filter(q=>!answersArrival(q)))for(const n of q.evidenceNumbers??[])if(!strategySourceNumbers.includes(n))strategySourceNumbers.push(n);
}
const reason='离线注入：442给出同地图player1入口red-entry-1；502原生choose_first_actor把79e51458直接转换到6928322d，仅设置先手并记日志。522从该后态得到marine-1在R2 Assault到mission-marker-1并条件控点的见证。保留对手不干预及合法阶段选择假设；不证明持续守点、VP、全军到达或策略最优。';
const facts=[
  [442,'/receipt/deploymentGeometry/entryEdgesByPlayer/player1/segments/0/segmentId','red-entry-1'],
  [502,'/receipt/parentStateHash','79e51458796c350d1db280a4dc8154021dfb14c349e520c2cb401fd9be706515'],
  [502,'/receipt/branchStateHash','6928322d3680613014e687a7b143bf1e60144a63eb13b69c4f6d1d98b42d9d9a'],
  [502,'/receipt/nativeAction/actionType','choose_first_actor'],
  [522,'/receipt/outcome','witness_found'],[522,'/receipt/witnesses/0/arrivalRound',2],
  [522,'/receipt/witnesses/0/arrivalPhase','assault'],[522,'/receipt/witnesses/0/sideControls',true],
  [522,'/receipt/randomness/randomDraws',0],[522,'/receipt/futureVictoryPointsProven',false]];
const report={status:'running',prefix,sourceCheckpointSha256:createHash('sha256').update(sourceBytes).digest('hex'),
  sourceWorkflowSha256:createHash('sha256').update(originalBytes).digest('hex'),sourceEvent:initial.events.at(-1).sequence,
  providerCalls:0,nativeCalls:0,productionWrites:0,trainingTruth:false,injectedReplies:0,steps:[],boundaries:[],checks:[],
  scope:'Missing-evidence repair to strategy-owner handoff on actual saved product state; no strategy or release approval'};
const save=async()=>{
  await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
  await fs.writeFile(path.join(out,'isolated-checkpoint.json.gz'),gzipSync(JSON.stringify(state)));
  await fs.writeFile(path.join(out,'new-artifacts.json.gz'),gzipSync(JSON.stringify([...memory])));
};
async function registerOnly({receipt}){assert.equal(typeof receipt.branchStateHash,'string');}
const deliberation={async deliberate(request){
  const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  const work=state.work.find(w=>w.id===assignment.workId);
  if(contextOnly)await fs.writeFile(path.join(out,'actual-author-request.json.gz'),gzipSync(JSON.stringify(request)));
  const review=work.materialClaimReviewOf===target.id||work.experimentSourceReviewOf===target.id;
  assert.ok(work.id===target.id||!strategyOnly&&review,'Unexpected owner; do not invent unrelated answers: '+work.id);
  const feedback=request.promptNodes.find(n=>n.kind==='local_contract_feedback');
  assert.ok(!feedback,'Stop first unexpected fixture/engineering feedback: '+JSON.stringify(feedback?.errors));
  const read=request.promptNodes.find(n=>n.kind==='citation_access')?.directlyReadEvidenceNumbers??[];
  const missing=(strategyOnly?strategySourceNumbers:sourceNumbers).filter(n=>!read.includes(n));
  let reply;
  if(contextOnly){
    const draft=await get(state.draftRef);
    assert.ok(assignment.inputs.wholeDraft?.value,'Current complete army/Plan missing at the ACTUAL strategy request');
    assert.deepEqual(assignment.inputs.wholeDraft.value.candidateInput,draft.candidateInput);
    assert.deepEqual(assignment.inputs.wholeDraft.value.plan,draft.plan);
    assert.equal(assignment.inputs.wholeDraft.value.revision,draft.revision);
    report.authorContextVerified={draftRef:state.draftRef,revision:draft.revision,mode:draft.mode,
      rosterEditAuthority:assignment.inputs.wholeDraft.value.rosterEditAuthority,planHash:draft.plan.planHash};
    reply={action:'read',publicReason:'显式离线输入验收：当前完整军表/Plan逐值相等；仅读草案，不作策略结论。',
      reads:[{evidenceNumber:strategySourceNumbers[3],pointer:''}],catalogueQueries:[],decisions:[]};
  }else if(strategyOnly){
    const draft=await get(state.draftRef);
    assert.deepEqual(assignment.inputs.wholeDraft.value.candidateInput,draft.candidateInput);
    assert.deepEqual(assignment.inputs.wholeDraft.value.plan,draft.plan);
    const command=request.responseFormat.outputContractRef.id==='roster.workflow_author_command';
    const publicReason=reason+' 据此保留marine-1向marker1推进的条件意图，不因已解决的入口问题改表；替代为先集结支援。未测持续持守、敌方反制及全军同时到达，不能据此提高VP承诺或宣称全Plan通过。';
    const decision={disposition:'retain',publicReason,evidenceNumbers:strategySourceNumbers,
      alternatives:['先集结Marauder/Goliath支援后争点；本次仅有单队条件路径证据，不足以证明该替代更优'],
      mutation:null,strategicChanges:[],workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,nextInvestigation:null};
    const dataQuestions=priorQuestions.map(q=>answersArrival(q)?{...q,classification:'answered_fact',publicReason:reason,evidenceNumbers:sourceNumbers}:structuredClone(q));
    if(command){
      const ledger=request.promptNodes.find(n=>n.kind==='strategy_semantic_repair')?.questions;
      assert.ok(ledger,'Actual command needs its actual saved ledger');
      reply={action:missing.length?'read':'decide',publicReason,reads:missing.map(evidenceNumber=>({evidenceNumber,pointer:''})),catalogueQueries:[],
        questionUpdates:missing.length?[]:ledger.filter(q=>knownQuestions.has(q.question)).map(q=>({questionNumber:q.questionNumber,
          classification:'answered_fact',publicReason:reason,evidenceNumbers:sourceNumbers})),newQuestions:[],decision:missing.length?null:decision,
        ...(request.responseFormat.schema.properties.questionMerges?{questionMerges:[]}:{})};
    }else reply={action:missing.length?'read':'finish',publicReason,reads:missing.map(evidenceNumber=>({evidenceNumber,pointer:''})),catalogueQueries:[],
      decisions:missing.length?[]:[{...decision,dataQuestions}]};
  }else if(missing.length){
    const reads=missing.map(evidenceNumber=>({evidenceNumber,pointer:''}));
    reply=review?{action:'read',publicReason:'离线注入：读取真实原件，不重算。',reads,checks:[]}:
      {publicReason:'离线注入：补读既存入口和79e→692原生转换；不重新调用工具。',unresolvedQuestions:[],command:{kind:'read',reads,catalogueQueries:[]}};
  }else if(!review){
    assert.equal(request.responseFormat.outputContractRef.id,'roster.experiment_operation_command');
    reply={publicReason:reason,unresolvedQuestions:[],command:{kind:'conclude',conclusion:{status:'answered',answer:reason,
      evidenceNumbers:sourceNumbers,nativeFacts:facts.map(([evidenceNumber,pointer,value])=>({evidenceNumber,pointer,
        expectedValueJson:JSON.stringify(value),purpose:'实际保存的同源事实；不把模型回复当Native回执'})),
      conditions:['指定单单位、入口、目标、回合上限及对手不干预；R2到达/当时控制非未来VP或持续守点保证'],hypothesisAssessments:[]}}};
  }else{
    const questions=assignment.inputs.question?.value?.necessaryQuestions??[];
    reply={action:'finish',publicReason:'显式离线审核注入；按同源转换和条件见证检查原问题覆盖，非真实模型审核。',reads:[],
      checks:assignment.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:questions.length?'conditional':'supported',
        publicReason:reason,evidenceNumbers:sourceNumbers,conditions:['仅指定单单位条件到达；持守及未来VP未证明'],
        dataQuestions:questions.map(question=>({question,classification:'answered_fact',publicReason:reason,evidenceNumbers:sourceNumbers}))}))};
  }
  report.injectedReplies++;
  const value={output:reply,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
    contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(reply)}};
  const file=`step-${report.injectedReplies}-communication.json.gz`;
  await fs.writeFile(path.join(out,file),gzipSync(JSON.stringify({request,reply:value})));
  report.steps.push({step:report.injectedReplies,workId:work.id,role:assignment.role,contract:request.responseFormat.outputContractRef,
    action:reply.action??reply.command?.kind,sourcesRead:read,file});
  stop=true;return value;
}};
async function make(){return createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'offline-evidence-return-c12',deliberation,
  shouldStopReadQuery:()=>stop,laboratory:{labDescriptor:()=>structuredClone(descriptor.laboratory),
    describeComparisonInterventions:()=>structuredClone(descriptor.nativeInterventions),describeMapQueries:()=>structuredClone(descriptor.mapQueries),
    restoreHypotheticalBranch:registerOnly,restoreNativeActionBranch:registerOnly,restoreProjectedScenarioBranch:registerOnly,restoreFormationSelectionBranch:registerOnly,
    describeQueryContext(){report.nativeCalls++;assert.fail('No Native replay');}},
  builderPort:{evaluateRosterCandidate(){assert.fail('No draft mutation in a fact return');}},createDraftContext(){assert.fail('No scene recreation');}});}
try{
  for(const [n,p,v]of facts){let a=sourceObjects.get(n);for(const k of p.slice(1).split('/'))a=a[k];assert.deepEqual(a,v);}
  assert.equal(native.receipt.branchStateHash,arrival.receipt.baseStateHash);
  assert.deepEqual(native.receipt.stateChanges.map(c=>c.key).sort(),['log','phaseFirstActorByRound']);
  assert.equal(map.receipt.mapBinding.sourceStateHash,arrival.receipt.sourceStateHash);
  report.checks.push('原件直接证明79e→692先手转换及同地图入口，不凭hash差异推定冲突，不重算Native');
  for(let i=0;i<(strategyOnly?4:12);i++){
    stop=false;const app=await make();await app.advance({concurrency:1});
    const current=await app.inspect(),newWork=current.work.filter(w=>!initial.work.some(old=>old.id===w.id));
    report.boundaries.push({step:i+1,event:current.events.at(-1).sequence,draftRef:current.draftRef,
      work:[current.work.find(w=>w.id===target.id),...newWork].map(w=>({id:w.id,role:w.role,status:w.status,resultRef:w.resultRef,failure:w.failure}))});
    await save();console.log(JSON.stringify({step:i+1,event:current.events.at(-1).sequence,injectedReplies:report.injectedReplies,
      ready:current.work.filter(w=>w.status==='ready').map(w=>({id:w.id,role:w.role}))}));
    assert.equal(current.draftRef,initial.draftRef,'fact-only lane cannot edit Plan');
    const failure=[current.work.find(w=>w.id===target.id),...newWork].find(w=>w.status==='needs_repair');
    assert.ok(!failure,'First failed step: '+JSON.stringify(failure?.failure));
    if(contextOnly){assert.ok(report.authorContextVerified);report.checks.push('实际根级作者请求含当前完整军表/Plan及编辑权限；仅读取、不作策略/发布批准');break;}
    if(strategyOnly&&current.work.find(w=>w.id===target.id).draftOutcomeRef){
      const author=current.work.find(w=>w.id===target.id);
      report.strategyOutcome={workId:author.id,resultRef:author.resultRef,draftOutcomeRef:author.draftOutcomeRef,
        outcome:await get(author.draftOutcomeRef),reply:await get(author.resultRef)};
      report.nextWork=current.work.filter(w=>w.status==='ready').map(w=>({id:w.id,role:w.role,inputs:w.inputs}));
      report.finalAssessment=await app.finalAssessment();
      report.checks.push('同产品战略角色读取当前完整草案及新事实/审核，实际保存有依据retain；未再发同项调查、不修改军表/Plan');
      break;
    }
    const coverage=newWork.find(w=>w.experimentSourceReviewOf===target.id&&w.status==='evidence_ready');
    if(coverage){
      const result=await get(coverage.resultRef);report.coverage={id:coverage.id,resultRef:coverage.resultRef,checks:result.value.checks};
      assert.ok(result.value.checks.every(c=>['supported','conditional'].includes(c.verdict)));
      report.nextWork=current.work.filter(w=>w.status==='ready').map(w=>({id:w.id,role:w.role,inputs:w.inputs}));
      assert.ok(report.nextWork.length,'Verified facts must return to an owner, not end silently');
      report.checks.push('原问题逐题有来源，覆盖通过且实际生成下一负责人任务；不是正式Plan/比较批准');
      break;
    }
  }
  assert.ok(contextOnly?report.authorContextVerified:strategyOnly?report.strategyOutcome:report.coverage,'Requested product boundary not reached');
  for(const old of initial.work.filter(w=>w.status==='evidence_ready')){
    const now=state.work.find(w=>w.id===old.id);assert.equal(now.resultRef,old.resultRef);assert.deepEqual(now.operationState?.calls,old.operationState?.calls);
  }
  assert.deepEqual(await fs.readFile(path.join(base,'workflow.json')),originalBytes);
  report.status='passed';report.checks.push('已通过作者/来源审核/纠错不重放；原生产与费用不变');
}catch(error){report.status='failed';report.error={code:error.code,message:error.message,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
report.newArtifactCount=[...memory.keys()].filter(ref=>!inheritedRefs.has(ref)).length;
report.cacheRegistrationFixtureOnly=true;await save();
console.log(JSON.stringify({out,status:report.status,checks:report.checks,error:report.error,injectedReplies:report.injectedReplies,providerCalls:0,nativeCalls:report.nativeCalls}));
