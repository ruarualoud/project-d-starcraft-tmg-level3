// C11 integration regression for saved v999/2358 old-menu confusion and
// repeated result delivery. Continue a COPY of the completed joint-return
// fixture; never repeat its successful author/Builder/Native prefix.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {isDeepStrictEqual as equal} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';

const root=path.resolve(import.meta.dirname,'..');
const priorDirectory=path.join(root,'build/slice272-convergence-c11-joint-return-D5teAu');
const originalStore=createRosterDecisionWorkflowStoreV1({directory:path.join(priorDirectory,'workflow')});
const sourceCheckpointBytes=await fs.readFile(path.join(priorDirectory,'workflow/workflow.json'));
const resume=process.argv[2]?path.resolve(process.argv[2]):null;
if(resume&&!resume.startsWith(path.join(root,'build/slice272-convergence-c11-scope-replay-')))throw Error('C11_TEST_PATH_REQUIRED');
const output=resume??await fs.mkdtemp(path.join(root,'build/slice272-convergence-c11-scope-replay-'));
const report=resume?JSON.parse(await fs.readFile(path.join(output,'result.json'),'utf8')):{status:'running',phase:'duplicate_delivery',checks:[],steps:[],injectedReplies:0,
  providerCalls:0,nativeCalls:0,productionWrites:0,trainingTruth:false,
  reusedPrefix:{directory:priorDirectory,reexecuted:false},
  scope:'Actual product scheduling with injected model mistakes/corrections; not strategy acceptance'};
if(resume){
  assert.equal(report.status,'failed');assert.equal(report.phase,'stale_claim');assert.equal(report.injectedReplies,1);
  report.attempts=[...(report.attempts??[]),{phase:report.phase,error:report.error}];
  delete report.error;report.status='running';
  report.fixtureCorrection='A rejected role reply has a persisted interpretation/needs_local_correction result, not null. Resume only its correction; passed delivery/menu rejection prefixes are not executed again.';
}
const store=createRosterDecisionWorkflowStoreV1({directory:path.join(output,'workflow')});
const ownGet=store.get;
store.get=async ref=>{try{return await ownGet(ref);}catch(e){if(e.code!=='ENOENT')throw e;return originalStore.get(ref);}};
if(!resume)await store.save(await originalStore.load());
const save=()=>fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
const question='当前状态下Marine能否执行move？旧能力目录不能代替当前菜单。';
const historicalId='c11-historical-menu-2358';
const sourcePointer='/receipt/actionSpace/actionCapabilityReference/routes/17';
let historicalBody;
const deliberate=async request=>{
  const a=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(report.phase,'stale_claim','duplicate delivery must not call a role');
  assert.equal(a.workId,'c11-menu-consumer','only the explicitly added investigator may execute');
  const state=await store.load(),work=state.work.find(w=>w.id===a.workId);
  const priorCalls=work.operationState?.calls?.length??0;
  assert.ok(priorCalls<2,'only one stale-claim injection and its targeted correction are authorized here');
  const number=state.evidence.findIndex(e=>e.id===historicalId)+1;
  assert.ok(number>0);
  const correction=request.promptNodes.find(n=>n.kind==='local_contract_feedback');
  if(priorCalls===1){
    assert.ok(correction,'the actual next request must contain the original local error');
    assert.match(JSON.stringify(correction),/native_fact_source_not_current/);
  }
  const answer={action:'conclude',publicReason:priorCalls===0
    ?'显式故障注入：把旧能力目录当作当前move许可。'
    :'显式纠错注入：旧目录只能说明历史能力，当前许可仍未查清；不能重读旧来源冒充当前结果。',
    reads:[],catalogueQueries:[],workOrders:[],unresolvedQuestions:priorCalls===0?[]:[question],
    conclusion:{status:priorCalls===0?'answered':'blocked',
      answer:priorCalls===0?'错误注入：Marine当前可以move。':'旧2358来源不属于当前状态，当前move许可未解。本停点没有新当前测量，不修改Plan或声称全局无法移动。',
      evidenceNumbers:[number],nativeFacts:priorCalls===0?[{evidenceNumber:number,pointer:sourcePointer,
        expectedValueJson:JSON.stringify(historicalBody.receipt.actionSpace.actionCapabilityReference.routes[17]),
        purpose:'错误注入：以历史executable_exact能力证明当前动作许可'}]:[],
      conditions:['Offline injection only; old source remains historical, not current legality'],hypothesisAssessments:[]}};
  report.injectedReplies++;
  return {output:answer,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
    contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,
    roundIndex:request.roundIndex,outputHash:hash(answer)}};
};
async function make(){
  const scope=(await store.load()).scope;
  return createRosterDecisionWorkspaceRunV1({workflowStore:store,scope,sessionId:'c11-scope-replay',
    laboratory:{labDescriptor:()=>({schema:'starcraft_tmg_pregame_scene_laboratory_descriptor_v1',
      laboratoryId:'c11-joint-'+scope.army.slice(0,12),sourceStateHash:scope.source,rulesRuntimeHash:scope.rules}),
      describeQueryContext(){report.nativeCalls++;assert.fail('No new Native query in this boundary');}},
    builderPort:{evaluateRosterCandidate(){assert.fail('No army/Plan change, no new Builder evaluation');}},
    createDraftContext(){assert.fail('No draft context rebuild');},deliberation:{deliberate}});
}
async function trace(label,app){
  const s=await store.load();
  report.steps.push({label,draftRevision:s.draftRevision,draftRef:s.draftRef,scope:s.scope,
    work:s.work.map(w=>({id:w.id,status:w.status,resultRef:w.resultRef,draftOutcomeRef:w.draftOutcomeRef,
      calls:w.operationState?.calls,correction:w.operationState?.correction,failure:w.failure})),
    outcomes:await app.experimentOutcomes()});await save();return s;
}
try{
  const prior=JSON.parse(await fs.readFile(path.join(priorDirectory,'result.json'),'utf8'));
  assert.equal(prior.status,'passed');assert.equal(prior.phase,'complete');
  const before=await store.load(),draftRef=before.draftRef;
  let app=await make();
  if(!resume){
  const entry=before.evidence.find(e=>e.id===`draft:r${before.draftRevision}:builder`);
  const publication={id:entry.id,title:entry.title,kind:entry.kind,conditions:entry.conditions,
    bindings:entry.planningBindings??entry.bindings,value:await store.get(entry.artifactRef)};
  // Retransmit the exact same result through the product ingress, then cold
  // reconstruct and advance: old work must not be redispatched as new progress.
  await app.publishEvidence(publication);await app.publishEvidence(publication);
  await app.advance({concurrency:2});
  app=await make();await app.advance({concurrency:2});
  const after=await trace('同一审计重复交付及冷恢复；旧角色不重新执行',app);
  assert.equal(after.draftRef,draftRef);assert.equal(after.draftRevision,before.draftRevision);
  assert.equal(after.evidence.filter(e=>e.id===entry.id).length,1);
  assert.ok(equal(after.work,before.work),'completed work records must not be replayed or rewritten');
  assert.equal(report.injectedReplies,0);
  report.checks.push('exact saved audit redelivery and cold product advance do not replay roles, Native, commits or source reviews');
  report.phase='prepare_stale_source';await save();
  }

  const request=JSON.parse(await fs.readFile(path.join(root,'docs/handoffs/2026-10-24-roster-plan-optimization/evidence/latest-request.json'),'utf8'));
  const original=request.promptNodes.find(n=>n.kind==='registered_native_measurement_supplements').sources.find(s=>s.sourceEvidenceNumber===2358);
  const sourcePath=path.join(root,'build/slice272-product-generation-v645-8aBuEV/workspace/decision-workflows/decision-7f410254-23ff-42dd-8470-e63d4e2c3dac/artifacts',original.sourceArtifactRef+'.json');
  const sourceBytes=await fs.readFile(sourcePath);historicalBody=JSON.parse(sourceBytes);
  const ref=await store.put(historicalBody);assert.equal(ref,original.sourceArtifactRef);
  // Explicit fixture metadata: attach the unmodified saved receipt as a
  // historical reference to this isolated test, never relabel it current.
  if(!resume){
  const s=await store.load();
  s.evidence.push({id:historicalId,title:'Actual saved2358, explicitly historical in C11 test',kind:'tool_receipt',
    conditions:['Unmodified original Native receipt; injected historical registry binding, not a new execution'],
    bindings:{source:historicalBody.receipt.baseStateHash},artifactRef:ref,availability:'available',
    outline:Object.entries(historicalBody).map(([k,v])=>({pointer:'/'+k,type:Array.isArray(v)?'array':v===null?'null':typeof v}))});
  await store.save(s);report.historicalSource={artifactRef:ref,path:sourcePath,registryBindingInjected:true};
  app=await make();
  await app.requestExperiment({id:'c11-menu-consumer',question,inputs:{historicalMenu:{source:'evidence',id:historicalId,pointer:sourcePointer,scopeUsage:'historical_reference'}}});
  report.phase='stale_claim';await save();
  await app.advance({concurrency:1});
  const failed=await trace('旧能力被冒充当前许可：实际角色校验应拒绝',app),bad=failed.work.find(w=>w.id==='c11-menu-consumer');
  assert.equal(bad.status,'needs_model_choice',JSON.stringify(bad.failure));
  assert.ok(bad.operationState.correction.errors.some(e=>e.code==='native_fact_source_not_current'),JSON.stringify(bad.operationState.correction));
  assert.equal(failed.draftRef,draftRef);
  assert.ok(!failed.work.some(w=>w.experimentSourceReviewOf===bad.id),'invalid current-fact claim must not be sent as accepted result');
  }
  const bad=(await store.load()).work.find(w=>w.id==='c11-menu-consumer');
  const rejectedResult=await store.get(bad.resultRef);
  assert.equal(rejectedResult.kind,'interpretation');
  assert.equal(rejectedResult.value.status,'needs_local_correction');
  assert.equal(rejectedResult.continuation,true);
  assert.ok(rejectedResult.conditions.includes('not accepted'));
  const rejectedReply=bad.operationState.calls.at(-1).replyRef;
  report.checks.push('actual investigator rejects historical menu as current permission and stores the original invalid reply without editing the draft');
  await save();
  app=await make();await app.advance({concurrency:1});
  const fixed=await trace('冷恢复局部纠错：必要问题保持未解，交来源审核',app),good=fixed.work.find(w=>w.id==='c11-menu-consumer');
  assert.equal(good.status,'evidence_ready',JSON.stringify(good.operationState?.correction??good.failure));
  const result=await store.get(good.resultRef);
  assert.equal(result.value.experimentConclusion.status,'blocked');
  assert.deepEqual(result.value.experimentConclusion.nativeFacts,[]);
  assert.equal(good.inputs.question.value,question);assert.equal(fixed.draftRef,draftRef);
  assert.ok(fixed.work.some(w=>w.experimentSourceReviewOf===good.id));
  assert.ok(!(await app.experimentOutcomes()).some(o=>o.goalId===good.id&&o.acceptedForStrategy));
  assert.equal((await app.finalAssessment()).readyForRelease,false);
  assert.ok(await store.get(rejectedReply));
  assert.ok(equal(await fs.readFile(sourcePath),sourceBytes));
  assert.ok(equal(await fs.readFile(path.join(priorDirectory,'workflow/workflow.json')),sourceCheckpointBytes));
  assert.equal(report.injectedReplies,2);assert.equal(report.nativeCalls,0);
  report.checks.push('cold local correction preserves question, original receipt/reply and prior checkpoint; blocked conclusion queues review, not Plan approval or a repeated query');
  report.status='passed';report.phase='complete';
}catch(e){report.status='failed';report.error={message:e.message,code:e.code,stack:e.stack?.split('\n').slice(0,5)};process.exitCode=1;}
await save();console.log(JSON.stringify({output,status:report.status,phase:report.phase,checks:report.checks,error:report.error,
  injectedReplies:report.injectedReplies,providerCalls:0,nativeCalls:report.nativeCalls,productionWrites:0}));
