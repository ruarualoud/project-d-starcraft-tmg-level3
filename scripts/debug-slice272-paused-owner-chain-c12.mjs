// Continue an IN-MEMORY copy of the actual event2500 stop through the normal
// product Run. No live Provider/Native/Builder; original artifacts are read-only.
// Inject a known bad source pointer, then its exact correction, then independent
// source review. Never claim that an injected reply is model/strategy evidence.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const reviewOnly=process.argv.includes('--review-only-from-saved');
const coverageOnly=process.argv.includes('--coverage-correction-from-saved');
const fromSaved=reviewOnly||coverageOnly;
assert.ok(!(reviewOnly&&coverageOnly),'Select exactly one saved boundary');
assert.ok(process.argv.slice(2).every(arg=>['--review-only-from-saved','--coverage-correction-from-saved'].includes(arg)),'Unknown debug argument');
const base=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const output=await fs.mkdtemp(path.join(root,'build/slice272-paused-owner-chain-c12-'));
const originalBytes=await fs.readFile(path.join(base,'workflow.json')),original=JSON.parse(originalBytes);
let state=structuredClone(original),stop=false;
const memory=new Map(),calls=new Map();
let inherited=null,rebuildJobs=[];
if(fromSaved){
  const directory=path.join(root,'build',coverageOnly?'slice272-paused-owner-chain-c12-S4Ty18':'slice272-paused-owner-chain-c12-jzYUpd');
  const checkpointBytes=await fs.readFile(path.join(directory,'isolated-checkpoint.json.gz'));
  inherited={directory,report:JSON.parse(await fs.readFile(path.join(directory,'result.json'),'utf8')),
    checkpointSha256:createHash('sha256').update(checkpointBytes).digest('hex')};
  assert.equal(inherited.report.sourceWorkflowSha256,createHash('sha256').update(originalBytes).digest('hex'));
  state=JSON.parse(gunzipSync(checkpointBytes));
  for(const [ref,value] of JSON.parse(gunzipSync(await fs.readFile(path.join(directory,'new-artifacts.json.gz')))))memory.set(ref,value);
  const owner=state.work.find(w=>w.id===inherited.report.targetWorkId);
  const claim=state.work.find(w=>w.materialClaimReviewOf===owner.id);
  const coverage=state.work.find(w=>w.experimentSourceReviewOf===owner.id);
  assert.equal(owner.status,'evidence_ready');assert.equal(owner.operationState.calls.length,3);
  if(coverageOnly){
    assert.equal(claim.status,'evidence_ready');assert.equal(coverage.failure?.code,'ROSTER_WORKFLOW_ROLE_CORRECTION_NOT_CONVERGED');
    assert.equal(coverage.operationState.pending,null);
    inherited.coverageId=coverage.id;inherited.claimResultRef=claim.resultRef;
    inherited.coverageCalls=coverage.operationState.calls.length;
    // Unlike the earlier unknown fixture assertion, this saved failure is a
    // completed invalid reply. Use the existing reasoned correction API later;
    // never reconstruct or reset its state, counters, source review or reads.
  }else{
  assert.equal(claim.failure?.code,'ERR_ASSERTION');assert.equal(claim.operationState.calls.length,0);
  assert.equal(claim.operationState.reads.length,0);assert.equal(coverage.status,'waiting_dependency');
  const enqueue=state.events.findLast(e=>e.type==='work_enqueued'&&e.workIds.includes(claim.id));
  assert.deepEqual(enqueue.workIds,[claim.id,coverage.id]);
  assert.deepEqual(state.events.filter(e=>e.sequence>enqueue.sequence).map(e=>[e.type,e.workId]),
    [['dispatch',claim.id],['work_failed',claim.id]]);
  assert.ok(!state.reads.some(read=>[claim.id,coverage.id].includes(read.consumer)));
  // Authorized TEST-FIXTURE construction, NOT unknown-request recovery. Keep
  // the failed fixture untouched and archive its exact suffix here. Rebuild
  // only the two uncompleted review jobs through the real enqueue API. No
  // successful author/read/correction step or Native query is executed again.
  const runtimeKeys=new Set(['status','resultRef','inputRef','attempt','dispatchKey','operationState','failure']);
  rebuildJobs=[claim,coverage].map(work=>Object.fromEntries(Object.entries(work).filter(([key])=>!runtimeKeys.has(key))));
  await fs.writeFile(path.join(output,'fixture-reconstruction.json'),JSON.stringify({
    testFixtureOnly:true,productRecoveryProven:false,sourceDirectory:inherited.directory,
    sourceCheckpointSha256:inherited.checkpointSha256,completedOwnerRef:owner.resultRef,
    retainedAuthorCalls:owner.operationState.calls.length,removedFixtureSuffix:state.events.filter(e=>e.sequence>=enqueue.sequence),
    originalUncompletedJobs:[claim,coverage],rebuildJobIds:rebuildJobs.map(w=>w.id)},null,2));
  state.work=state.work.filter(work=>![claim.id,coverage.id].includes(work.id));
  state.events=state.events.filter(e=>e.sequence<enqueue.sequence);
  }
}
const restoredBranchRefs=new Set();
// Explicit fixture port for cache registration only: this test never queries
// these states or asserts that Native reconstruction succeeded. All measured
// values below are read from unchanged saved receipts, not this registry.
async function restoreSavedBranch({receipt}){
  assert.equal(typeof receipt.branchStateHash,'string');restoredBranchRefs.add(receipt.branchStateHash);
}
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8'));
const store={load:async()=>structuredClone(state),save:async next=>{state=structuredClone(next);},get,
  put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
const target=fromSaved?state.work.find(w=>w.id===inherited.report.targetWorkId):state.work.find(w=>w.status==='running');
const sourceNumber=522,source=state.evidence[sourceNumber-1];
// 522 is the reader's sectioned view, not the raw receipt object. Validate
// injected scalar values against its actual original completed result; the
// product reader below still resolves the normal 522 paths itself.
const sourceBody=(await get('2d845dd834797abb3af1dd26a302009e31c62b52ca3271c2a9c3840cee251e1b')).value;
const descriptor=await get(state.evidence.filter(e=>e.id.startsWith('tool-contract:')).at(-1).artifactRef);
const report={status:'running',checks:[],steps:[],providerCalls:0,nativeCalls:0,productionWrites:0,trainingTruth:false,
  sourceWorkflowSha256:createHash('sha256').update(originalBytes).digest('hex'),sourceEvent:original.events.at(-1).sequence,
  targetWorkId:target?.id,injectedReplies:0,scope:'Actual paused-role continuation with explicit normal/error reply injection; not a produced Plan'};
if(fromSaved){report.scope=coverageOnly?'Saved completed-invalid coverage correction only; no source-review or author replay'
    :'Authorized review suffix on a reconstructed offline fixture; completed prefix reused, NOT Provider recovery';
  report.prefix={directory:inherited.directory,checkpointSha256:inherited.checkpointSha256,
    ownerResultRef:target.resultRef,authorCalls:target.operationState.calls.length,replayedSteps:0};}
const save=()=>fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
const answerText='离线注入：保存的原生回执证明marine-1从red-entry-1到mission-marker-1在第2回合内有条件路径见证；双方先手分支均有见证，未证明最早到达、后续守点或VP。';
const facts=[['/receipt/resultStatus','ok'],['/receipt/outcome','witness_found'],['/receipt/unitId','marine-1'],
  ['/receipt/markerId','mission-marker-1'],['/receipt/search/throughRound',2],['/receipt/randomness/randomDraws',0],
  ['/receipt/provesEarliestArrival',false],['/receipt/futureVictoryPointsProven',false]];
function pick(body,pointer){for(const key of pointer.slice(1).split('/'))body=body[key];return body;}
const deliberation={async deliberate(request){
  const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment'),work=state.work.find(w=>w.id===assignment.workId);
  const isTarget=work.id===target.id,isSourceReview=work.experimentSourceReviewOf===target.id
    ||work.materialClaimReviewOf===target.id;
  assert.ok(!fromSaved||!isTarget,'Completed author prefix must never be dispatched again');
  assert.ok(!coverageOnly||work.id===inherited.coverageId,'Do not repeat the completed material source review');
  assert.ok(isTarget||isSourceReview,'Do not script an unrelated strategic owner or other goal: '+work.id);
  const n=calls.get(work.id)??0;assert.ok(n<4,'offline case exceeded its planned read/error/correction steps');calls.set(work.id,n+1);
  const read=request.promptNodes.find(n=>n.kind==='citation_access')?.directlyReadEvidenceNumbers??[];
  const feedback=request.promptNodes.find(n=>n.kind==='local_contract_feedback');
  if(isSourceReview&&feedback)assert.ok(coverageOnly&&n===0,'Stop on first UNPLANNED review feedback; never repeat an unchanged invalid fixture reply');
  let reply;
  if(!read.includes(sourceNumber)){
    reply={action:'read',publicReason:'离线注入：通过实际reader读取原生回执，不重新查询。',reads:[{evidenceNumber:sourceNumber,pointer:''}],catalogueQueries:[],
      ...(isTarget?{workOrders:[],unresolvedQuestions:[],conclusion:null}:{checks:[]})};
  }else if(isTarget){
    const bad=!report.badPointerInjected;report.badPointerInjected=true;
    if(!bad)assert.ok(feedback,'correction request must retain the actual pointer error');
    const nativeFacts=facts.map(([pointer,value])=>({evidenceNumber:sourceNumber,
      pointer:bad&&pointer==='/receipt/search/throughRound'?'/receipt/conditions/throughRound':pointer,
      expectedValueJson:JSON.stringify(value),purpose:'只引用同一原生回执的明确字段，非预测/战略评分'}));
    reply={action:'conclude',publicReason:bad?'显式异常注入：一个字段地址沿用旧位置。':'显式纠错注入：按真实字段地址修正，仅保留原始问题结论。',
      reads:[],catalogueQueries:[],workOrders:[],unresolvedQuestions:[],conclusion:{status:'answered',answer:answerText,
        evidenceNumbers:[sourceNumber],nativeFacts,conditions:['原回执条件；不干预对手；非真实战史、非全军到达、非得分保证'],hypothesisAssessments:[]}};
  }else{
    const questions=assignment.inputs.question?.value?.necessaryQuestions??[];
    // This engineering fixture has a real conditional witness at 6928322d,
    // while the delegated premises name 79e51458. It has NOT established their
    // transition/equivalence. Exercise honest unresolved-fact propagation,
    // not a fabricated positive approval of all original predicates.
    const dataQuestions=questions.map(question=>({question,classification:'necessary_fact',evidenceNumbers:[sourceNumber],
      publicReason:'离线注入：保存回执在'+sourceBody.receipt.conditions.startStateHash+'有red-entry-1及R2条件到达见证；本用例尚未核对它与原问题79e51458前提的转换关系。保留该缺证，不把原问题改成已回答，也不声称路径不存在。'}));
    reply={action:'finish',publicReason:'离线独立来源审核注入；实际验证器仍检查引用及原问题覆盖。',reads:[],catalogueQueries:[],
      checks:assignment.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:questions.length?'needs_evidence':'supported',
        publicReason:questions.length?'离线缺证分支：条件到达事实保留；原指定起始态与见证起始态的关系仍需查证，不能据本夹具发布Plan。':answerText,
        evidenceNumbers:[sourceNumber],conditions:['conditional path only; offline reviewer injection'],dataQuestions}))};
  }
  // A review uses its actual classified-review contract, which has no
  // catalogueQueries field. Do not inherit the experiment fixture envelope.
  if(isSourceReview)delete reply.catalogueQueries;
  // The current investigation interface is a single-command tagged union,
  // unlike the legacy read/conclude envelope used by the older C11 fixture.
  // Use the ACTUAL sent contract, not an assumed role-name format.
  const action=reply.action;
  if(request.responseFormat.outputContractRef.id==='roster.experiment_operation_command'){
    const command=action==='read'?{kind:'read',reads:reply.reads,catalogueQueries:reply.catalogueQueries}
      :{kind:'conclude',conclusion:reply.conclusion};
    reply={publicReason:reply.publicReason,unresolvedQuestions:reply.unresolvedQuestions,command};
  }else if(request.responseFormat.outputContractRef.id==='roster.workflow_review_semantic_repair'){
    assert.ok(coverageOnly&&feedback,'Only the explicitly planned saved correction may use the patch lane');
    reply={action:'repair',publicReason:'离线注入：仅补原审核漏掉的三个问题分类，保留缺证，不改调查/Plan。',reads:[],
      checkPatches:reply.checks.map(replacement=>({checkId:replacement.checkId,reasonKind:'reported_error',
        changeReason:'原回复漏了逐项分类，且不能以总判断替代原问题；保留未核对的状态前提。',replacement}))};
  }
  report.injectedReplies++;
  const replyObject={output:reply,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
    contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(reply)}};
  await fs.writeFile(path.join(output,`step-${report.injectedReplies}-communication.json.gz`),gzipSync(JSON.stringify({request,reply:replyObject})));
  report.steps.push({step:report.injectedReplies,workId:work.id,role:assignment.role,inputContextHash:request.contextHash,
    readSourceNumbers:read,action:reply.action??reply.command?.kind,badPointer:isTarget&&action==='conclude'&&!feedback,
    feedbackErrors:feedback?.errors??null,communicationFile:`step-${report.injectedReplies}-communication.json.gz`});
  stop=true;await save();return replyObject;
}};
async function make(){return createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'offline-current-owner-c12',deliberation,
  shouldStopReadQuery:()=>stop,
  laboratory:{labDescriptor:()=>structuredClone(descriptor.laboratory),describeComparisonInterventions:()=>structuredClone(descriptor.nativeInterventions),
    describeMapQueries:()=>structuredClone(descriptor.mapQueries),
    restoreHypotheticalBranch:restoreSavedBranch,restoreNativeActionBranch:restoreSavedBranch,
    restoreProjectedScenarioBranch:restoreSavedBranch,restoreFormationSelectionBranch:restoreSavedBranch,
    describeQueryContext(){report.nativeCalls++;assert.fail('No query replay');}},
  builderPort:{evaluateRosterCandidate(){assert.fail('Fact return must not rewrite the draft');}},createDraftContext(){assert.fail('No scene recreation');}});}
try{
  assert.equal(report.sourceEvent,2500);assert.equal(target.operationState.calls.length,fromSaved?3:0);assert.ok(!target.operationState.pending);
  for(const [pointer,value] of facts)assert.deepEqual(pick(sourceBody,pointer),value,'inject only real saved values');
  let app=await make();
  if(coverageOnly){
    await app.resumeRoleCorrection({workId:inherited.coverageId,reason:'Explicit offline fixture correction: classify every saved original predicate and use the actual semantic-repair patch contract; preserve missing facts and all prior calls.'});
    report.checks.push('仅用产品纠错入口恢复已完成无效覆盖回复；原来源审核、作者和读取前缀不重跑');
  }else if(reviewOnly){
    await app.enqueue(rebuildJobs);
    report.checks.push('新隔离夹具复用已完成作者结果/三次回复，只通过产品enqueue重建未完成审核；不是生产恢复');
  }else{
    assert.equal((await app.inspect()).work.find(w=>w.id===target.id).status,'ready','actual no-provider cold recovery should schedule original work');
    report.checks.push('实际产品从未发请求停点冷恢复，输入/计数/历史保持原样');
  }
  for(let step=0;step<7;step++){
    stop=false;await app.advance({concurrency:1});
    const current=await app.inspect(),owner=current.work.find(w=>w.id===target.id);
    const review=current.work.find(w=>w.experimentSourceReviewOf===target.id);
    const trace={boundary:step+1,ownerStatus:owner.status,ownerResultRef:owner.resultRef,
      correctionCodes:owner.operationState?.correction?.errors?.map(e=>e.code)??[],
      reviewer:review?{id:review.id,status:review.status,resultRef:review.resultRef}:null,draftRef:current.draftRef};
    report.boundaries??=[];report.boundaries.push(trace);await save();console.log(JSON.stringify(trace));
    assert.equal(current.draftRef,original.draftRef);assert.equal(current.draftRevision,original.draftRevision);
    if(fromSaved){assert.equal(owner.resultRef,report.prefix.ownerResultRef);assert.equal(owner.operationState.calls.length,report.prefix.authorCalls);}
    const failedDescendant=current.work.find(w=>w.status==='needs_repair'
      &&(w.id===target.id||w.experimentSourceReviewOf===target.id||w.materialClaimReviewOf===target.id));
    assert.ok(!failedDescendant,'stop on the FIRST failed owned step, not repeated unchanged polling: '+JSON.stringify(failedDescendant?.failure));
    if(owner.operationState?.correction?.errors?.length){
      assert.ok(trace.correctionCodes.some(code=>/pointer|native_fact/u.test(code)));report.badPointerRejected=true;
      assert.ok(!review,'unaccepted fact cannot enter source approval');
    }
    if(review?.status==='evidence_ready'){
      report.acceptedSourceReviewRef=review.resultRef;report.correctedOwnerResultRef=owner.resultRef;
      report.claimReviews=current.work.filter(w=>w.materialClaimReviewOf===target.id).map(w=>({id:w.id,status:w.status,resultRef:w.resultRef}));
      report.coverageChecks=(await get(review.resultRef)).value.checks;
      report.coverageApproved=report.coverageChecks.every(check=>['supported','conditional'].includes(check.verdict));
      if(coverageOnly){
        assert.equal(report.claimReviews[0].resultRef,inherited.claimResultRef);
        assert.equal(review.operationState.calls.length,inherited.coverageCalls+1,'one patch; saved reads/calls remain');
        assert.equal(report.coverageApproved,false,'missing premise must not become approval');
        assert.equal(report.coverageChecks.flatMap(check=>check.requiredData??[]).length,3,'all original unknowns retained');
      }
      report.suffixEvents=current.events.filter(e=>e.sequence>2535).map(e=>({sequence:e.sequence,type:e.type,workId:e.workId,workIds:e.workIds}));
      break;
    }
    app=await make();
  }
  assert.ok(fromSaved?inherited.report.badPointerRejected||inherited.report.prefix:report.badPointerRejected,'the deliberately wrong pointer must not pass');
  assert.ok(report.acceptedSourceReviewRef,'corrected parent answer must reach independent review');
  assert.equal(report.nativeCalls,0);assert.deepEqual(await fs.readFile(path.join(base,'workflow.json')),originalBytes);
  if(!fromSaved)report.checks.push('真实错误地址被拒；同一角色收到纠错，恢复正确地址后通过，原请求/错误保留');
  else report.checks.push('原读取/错误地址拒绝/纠错前缀全部复用，新增作者调用0，原夹具及生产文件未改');
  report.checks.push('审核合同完成不等于问题获准；requiredData/coverageApproved按实际结果保留；未重跑原生查询、未改军表/Plan、未获得发布资格');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
// Only newly produced artifacts are compressed. No 34MB production checkpoint
// copy, history build duplication or rewrite of saved model output.
await fs.writeFile(path.join(output,'new-artifacts.json.gz'),gzipSync(JSON.stringify([...memory])));
await fs.writeFile(path.join(output,'isolated-checkpoint.json.gz'),gzipSync(JSON.stringify(state)));
report.cacheRegistrationFixtureOnly={branches:restoredBranchRefs.size,nativeReconstructionProven:false};
await save();console.log(JSON.stringify({output,status:report.status,checks:report.checks,error:report.error,injectedReplies:report.injectedReplies,providerCalls:0,nativeCalls:report.nativeCalls,productionWrites:0}));
