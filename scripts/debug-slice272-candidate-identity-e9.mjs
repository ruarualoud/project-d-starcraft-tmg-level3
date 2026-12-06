// Reproduce D's repeated illegal candidate at the actual next product role turn.
// All injected replies are engineering data; no Provider or Native is called.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {rosterRejectedCandidateContractV1,rosterRejectedCandidateQueryErrorV1,rosterRejectedCandidateSourceV1} from '../packages/roster-strategist/roster-rejected-candidate-identity-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const sourceBytes=await fs.readFile(path.join(source,'workflow.json')),original=JSON.parse(sourceBytes);
const output=await fs.mkdtemp(path.join(root,'build/slice272-candidate-identity-e9-'));
const artifacts=new Map(),requests=[];
const read=async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'));
const target=original.work.find(w=>w.resultRef==='10a823aeffa0bf2e8f455045f16d292285a43352fe1b5bb654a40952848d166c');
assert.ok(target,'exact paused D author boundary');
// A scoped isolated Run uses the actual role, existing reads and immutable
// source directory. No other old work is scheduled or claimed completed.
let state={...copy(original),work:[copy(target)],events:[],acceptanceGranted:false},stop=false;
const continuationPath=process.argv[2]?path.resolve(process.argv[2]):null;
if(continuationPath){
  const prior=JSON.parse(await fs.readFile(path.join(continuationPath,'result.json'),'utf8'));
  assert.equal(prior.checks.length,3);assert.equal(prior.providerCalls,0);
  assert.deepEqual(prior.changedCommandOutcome.correction.errors.map(e=>e.code),['investigation_proof_question_coverage']);
  const checkpoint=JSON.parse(await fs.readFile(path.join(continuationPath,'checkpoint.json'),'utf8'));
  assert.equal(checkpoint.source,source);state=copy(checkpoint.state);
  for(const [ref,value]of Object.entries(checkpoint.derivedArtifacts))artifacts.set(ref,copy(value));
}
const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get:read,
  put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
const descriptor=original.work.map(w=>w.inputs?.tools?.value?.laboratory).find(d=>d?.sourceStateHash===state.scope.source);
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,
  sourceDraftRef:original.draftRef,sourceWorkId:target.id,wholeWorkflowProven:false};
const duplicate=(await read('449969488a7c31efd443758b3eb66d07c94e3acd591569cb4e412cfd06ce9416')).value.decisions[0];
const candidateHash='2304265bed6563ed943b5fef14107023eb0eace0ef3362a4e273369d44c58a1e';
let phase=continuationPath?'changed':'duplicate';
if(continuationPath)report.reusedChecks={path:continuationPath,passedPrefix:3,notRerun:true};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e9-offline',
  laboratory:{labDescriptor:()=>copy(descriptor)},
  builderPort:{evaluateRosterCandidate(){assert.fail('Identity check must not re-audit');}},
  createDraftContext(){assert.fail('No draft mutation is authorized by this gate');},shouldStopReadQuery:()=>stop,
  deliberation:{deliberate:async request=>{
    requests.push(copy(request));
    const contract=request.promptNodes.find(n=>n.kind==='rejected_candidate_identity_contract');
    assert.ok(contract,'the author must receive source-owned rejected-candidate identity, not just prose');
    assert.ok(contract.entries.some(e=>e.candidateHash===candidateHash));
    const a=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    if(phase==='duplicate'){
      const error=await rosterRejectedCandidateQueryErrorV1({request,decision:duplicate,readArtifact:read});
      assert.equal(error?.code,'author_candidate_already_native_illegal');
      assert.equal(error.constraintDiagnostics.usedArmySlots.Core,6);
      assert.equal(error.constraintDiagnostics.availableArmySlots.Core,5);
      const changed=copy(duplicate);
      changed.nextInvestigation.candidateQuery.unitIdsToRemove=[a.inputs.wholeDraft.value.candidateInput.units[0].unitInstanceId];
      assert.equal(await rosterRejectedCandidateQueryErrorV1({request,decision:changed,readArtifact:read}),null);
      const old=copy(request);old.promptNodes=old.promptNodes.filter(n=>n.kind!==contract.kind);
      assert.equal(await rosterRejectedCandidateQueryErrorV1({request:old,decision:duplicate,readArtifact:read}),null);
      assert.equal(rosterRejectedCandidateContractV1({assignment:{...a,role:'roster_workflow_fact_summary'},descriptor:{laboratory:descriptor},rejections:[]}),null);
      const raw=await read('795b391244af58ada9cbd5743002a306203e7401a2310d7c930d0b27f3195220');
      const negative=rosterRejectedCandidateSourceV1(raw);assert.ok(negative);
      const unknown=copy(raw);unknown.queryRepair.baselineAudit.status='unknown';unknown.detail.baselineAudit.status='unknown';
      assert.equal(rosterRejectedCandidateSourceV1(unknown),null);
      const row={...contract.entries[0],rulesHash:a.scope.rules,audit:negative.audit};
      assert.equal(rosterRejectedCandidateContractV1({assignment:a,descriptor:{laboratory:{...descriptor,builderBundleHash:'changed-data'}},rejections:[row]}),null);
      report.checks.push('相同原生候选被识别；实际变更、旧已发送合同、未知失败、规则资料变化不误判；事实角色不扩权');
    }else{
      const feedback=request.promptNodes.find(n=>n.kind==='local_contract_feedback');
      assert.ok(feedback.errors.some(e=>e.code===(continuationPath?'investigation_proof_question_coverage':'author_candidate_already_native_illegal')),
        'cold resume must carry the exact negative candidate back to its author');
    }
    const decision=Object.fromEntries(Object.keys(request.responseFormat.schema.properties.decision.anyOf[0].properties)
      .map(key=>[key,copy(duplicate[key])]));
    decision.nextInvestigation.questionNumbers=[2];
    for(const obligation of decision.nextInvestigation.proofContract.obligations)obligation.questionNumber=2;
    decision.publicReason='离线工程注入：核对候选身份交接，不是新的模型策略或合法性结论。';
    if(phase==='changed')decision.nextInvestigation.candidateQuery.unitIdsToRemove=[a.inputs.wholeDraft.value.candidateInput.units[0].unitInstanceId];
    const value={action:'decide',publicReason:decision.publicReason,reads:[],catalogueQueries:[],questionUpdates:[],newQuestions:[],decision};
    return {output:value,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
      contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,
      roundIndex:request.roundIndex,outputHash:hash(value)}};
  }}});
try{
  if(continuationPath){
    const run=await make();
    await run.resumeRoleCorrection({workId:target.id,
      reason:'E9仅隔离夹具尾段：原问题7映射到当前问题2时漏改proof obligation编号，现已统一；复用三个已过前缀，不改生产/不清历史。'});
    await run.advance({concurrency:1});
    const after=state.work.find(w=>w.id===target.id);
    report.changedCommandOutcome={status:after.status,failure:after.failure??null,
      correction:after.operationState.correction??null,resultRef:after.resultRef??null};
    assert.equal(requests.length,1);
    assert.equal(after.status,'evidence_ready',JSON.stringify(report.changedCommandOutcome));
    assert.equal(state.draftRef,original.draftRef);
    assert.ok(after.failureHistory.length,'fixture failure remains recorded');
    report.checks.push('只续未过尾段：正确编号的不同候选经同产品完成作者决定；未采用/判合法；原夹具失败保留');
    report.status='passed';
  }else{
  const run=await make();await run.advance({concurrency:1});
  assert.equal(requests.length,1,'capture the actual product request');
  const contract=requests[0].promptNodes.find(n=>n.kind==='rejected_candidate_identity_contract');
  assert.ok(contract,'the author must receive source-owned rejected-candidate identity, not just prose');
  assert.ok(contract.entries.some(e=>e.candidateHash===candidateHash));
  report.checks.push('同产品Run从原D读取边界构造作者请求，明确携带已读Native非法候选身份');
  const failed=state.work.find(w=>w.id===target.id);
  assert.ok(failed.operationState.correction?.errors.some(e=>e.code==='author_candidate_already_native_illegal'),JSON.stringify(failed.failure??failed.operationState.correction));
  assert.equal(state.work.length,1,'repeated candidate must not schedule an experiment');
  assert.equal(state.draftRef,original.draftRef);
  report.checks.push('保存重复命令和精确Native拒绝后交回原作者，没有新实验／军表写入');
  phase='changed';
  const cold=await make();await cold.advance({concurrency:1});
  assert.equal(requests.length,2);
  const after=state.work.find(w=>w.id===target.id);
  assert.ok(!after.operationState.correction?.errors.some(e=>e.code==='author_candidate_already_native_illegal'));
  report.changedCommandOutcome={status:after.status,failure:after.failure??null,
    correction:after.operationState.correction??null,resultRef:after.resultRef??null};
  assert.equal(after.status,'evidence_ready',JSON.stringify(report.changedCommandOutcome));
  assert.equal(state.draftRef,original.draftRef);
  report.checks.push('冷恢复向原作者交精确诊断；显式不同候选通过原命令流程，未被代选、采用或判合法');
  report.status='passed';
  }
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(source,'workflow.json')),sourceBytes);
await fs.writeFile(path.join(output,'requests.json'),JSON.stringify(requests,null,2)+'\n');
await fs.writeFile(path.join(output,'checkpoint.json'),JSON.stringify({state,derivedArtifacts:Object.fromEntries(artifacts),source},null,2)+'\n');
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,...report}));
