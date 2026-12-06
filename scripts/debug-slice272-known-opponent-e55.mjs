// Concrete C r18 false approval: a configured open reference army was treated
// as unknown future composition. Memory-only product replay; no live Provider.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterWorkflowReviewAssignmentsV1,assessRosterWorkflowFinalReviewsV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
const out=await fs.mkdtemp(root+'/build/slice272-known-opponent-e55-');
const memory=new Map(),get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedCalls:0};
let state=copy(original),captured,stop=false,mode='capture';
try{
  assert.equal(state.draftRevision,18);
  const prior=state.work.find(w=>w.id==='final-review:r18:opponent_and_counters');
  assert.equal(prior.resultRef,'3a57d7248441ab9224e94156a36b98be25aa25f72a323e2e85257dfa8dbcc21b');
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get,
    put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
  const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder or draft mutation');};
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,
    restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
    sessionId:'e55-known-opponent',shouldStopReadQuery:()=>stop,laboratory,
    builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
    onRequest:request=>{captured=copy(request);if(mode==='capture')stop=true;},
    deliberation:{deliberate:async request=>{assert.equal(mode,'inject');report.injectedCalls++;
      const participantId=state.work.find(w=>w.id==='final-review:r18:opponent_and_counters:round2').inputs.frozenParticipantSource.id;
      const evidenceNumbers=[state.evidence.findIndex(e=>e.id===participantId)+1];
      const output={action:'finish',publicReason:'Explicit engineering injection, not an actual model verdict.',reads:[],catalogueQueries:[],checks:[{checkId:'q1',verdict:'requires_revision',
        publicReason:'Engineering injection: the known frozen opponent is provided; do not treat its purchased composition as unknown. Return the generic current hypothesis to its author.',
        evidenceNumbers,conditions:[],dataQuestions:[{question:'Reconcile the opponent hypothesis with the delivered known reference army.',
          classification:'author_decision',publicReason:'Known input was treated as future unknown.',evidenceNumbers}]}]};
      return {output,receipt:{sessionId:request.sessionId,roundKind:request.roundKind,roundIndex:request.roundIndex,
        contextHash:request.contextHash,outputHash:hash(output),outputContractRef:request.responseFormat.outputContractRef,injectedEngineeringFixture:true}};}}});
  let run=await make();const resolved=await run.resolveFinalReviews(),id='final-review:r18:opponent_and_counters:round2';
  assert.deepEqual(resolved.scheduled,[id],'Known opponent omitted from the old review: schedule its existing next round, not accept the old verdict');
  const job=state.work.find(w=>w.id===id);assert.equal(job.inputs.review.value.participantContextVersion,1);
  assert.ok(job.inputs.frozenParticipantSource);assert.deepEqual(state.work.find(w=>w.id===prior.id),prior);
  report.checks.push('同Product旧遗漏审核保留，仅对手域进入现有下一轮');
  const readiness=await run.readiness();
  for(const guard of ['pending','three_round_stop','wrong_source']){
    const guarded=copy(original),old=guarded.work.find(w=>w.id===prior.id);
    if(guard==='pending')old.operationState.pending={requestRef:'existing-in-flight'};
    else if(guard==='three_round_stop')old.reviewRound=3;
    else for(const e of guarded.evidence.filter(e=>e.id.startsWith('participant-source:')))e.bindings={source:'different-source'};
    const selected=createRosterWorkflowReviewAssignmentsV1({state:guarded,readiness}).find(w=>w.reviewDomain==='opponent_and_counters');
    if(guard!=='wrong_source')assert.equal(selected.id,prior.id);
    else assert.equal(selected.inputs.frozenParticipantSource,undefined);
    const assessment=assessRosterWorkflowFinalReviewsV1({state:guarded,readiness,reviews:[{workId:prior.id,resultRef:prior.resultRef,value:(await get(prior.resultRef)).value}]});
    assert.equal(assessment.readyForRelease,false);
    assert.ok(assessment.semanticIssues.some(i=>i.code==='review_participant_context_missing'));
  }
  report.checks.push('在途/三轮停止不重置；异源参战信息不送达、不冒通过');
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  const delivered=captured?.promptNodes.find(n=>n.kind==='workflow_role_assignment');assert.equal(delivered?.workId,id);
  const actual=delivered.inputs.frozenParticipantSource;assert.equal(actual.status,'read');
  assert.deepEqual(actual.value,participants);assert.ok(actual.value.units.some(u=>u.selection.unitInstanceId==='player2-corpser'));
  assert.match(delivered.inputs.opponentContextContract.value.instruction,/known/i);
  await fs.writeFile(out+'/next-review-request.json',JSON.stringify(captured)+'\n');
  report.checks.push('真实下一请求交付完整冻结双边选择与已知/未来边界，非仅目录标签');
  mode='inject';stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  const reviewed=state.work.find(w=>w.id===id),result=await get(reviewed.resultRef);
  assert.equal(reviewed.status,'evidence_ready');assert.equal(result.value.checks[0].verdict,'requires_revision');
  assert.equal(result.value.checks[0].requiredDecisions.length,1);
  await make();assert.deepEqual(state.work.find(w=>w.id===prior.id).operationState.calls,prior.operationState.calls);
  assert.equal(state.draftRef,original.draftRef);assert.equal(report.injectedCalls,1);
  report.checks.push('一次明确注入的反驳保留为未解并冷恢复；原草案/旧调用不变');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
