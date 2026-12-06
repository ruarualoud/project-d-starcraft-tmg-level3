// Regression for fresh B: acknowledging the requested output language was
// rejected as an uncited empirical result. Replay the exact paid author reply.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {rosterDecidedHereErrorsV1} from '../packages/roster-strategist/roster-workflow-author-handoff-v1.mjs';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {rosterAuthorOriginalQuestionCoverageErrorV1} from '../packages/roster-strategist/roster-author-question-contract-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1,projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';

const root=path.resolve(process.argv[2]);
const out=await fs.mkdtemp(path.resolve('build/slice272-decision-citation-c12-'));
const get=async ref=>JSON.parse(await fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8'));
const bytes=await fs.readFile(path.join(root,'workflow.json'));
const saved=JSON.parse(bytes),work=saved.work.find(w=>w.id==='product:initial-army-and-plan');
const call=work.operationState.calls.at(-1),request=await get(call.requestRef),reply=await get(call.replyRef);
const checks=[];let state=structuredClone(saved),providerCalls=0;
const report={schema:'slice272_decision_citation_regression_v1',sourceDirectory:root,
  sourceRequestRef:call.requestRef,sourceReplyRef:call.replyRef,checks,providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  if(process.argv.includes('--recovery-only')){
    const eligible=overrides=>projectRosterWorkflowSavedSchemaRevalidationV1({state:saved,work,request,reply,...overrides});
    const recovery=eligible({});
    assert.equal(recovery?.repairKind,'author_commitment_citation');
    assert.equal(recovery.providerReplayed,false);
    assert.equal(recovery.finalApprovalGranted,false);
    const current=structuredClone(request);
    current.promptNodes.find(n=>n.kind==='strategic_question_lanes').version=5;
    assert.equal(eligible({request:current}),null,'New-contract stops do not earn another grant');
    const pending=structuredClone(work);pending.operationState.pending={requestRef:'fixture-inflight'};
    assert.equal(eligible({work:pending}),null);
    const mixed=structuredClone(work);mixed.operationState.correction.errors.push({code:'answered_fact_requires_question_sources'});
    assert.equal(eligible({work:mixed}),null);
    const wrong=structuredClone(request);wrong.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId='another-work';
    assert.equal(eligible({request:wrong}),null);
    assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
    report.recovery=recovery;report.pass=true;
    checks.push('old_exact_gate_gets_one_paid_revalidation','new_contract_inflight_mixed_and_wrong_work_refused');
  }else{
  const projected=projectRosterStrategyRepairOutputV1({request,output:reply.output});
  assert.deepEqual(projected.errors,[]);
  const decision=projected.output.decisions[0];
  assert.ok(decision.dataQuestions.some(q=>q.classification==='decided_here'&&!q.evidenceNumbers.length));
  const errors=rosterDecidedHereErrorsV1(decision);
  report.actualGateErrors=errors;
  assert.deepEqual(errors,[],'A public author commitment is not an empirical observation requiring a tool citation');
  checks.push('actual_paid_reply_no_longer_rejected_for_uncited_commitment');

  const memory=new Map();
  const store={load:async()=>structuredClone(state),save:async value=>{state=structuredClone(value);},
    get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
  const delivered=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'offline-c12-paid-revalidation',
    deliberation:{deliberate:async()=>{providerCalls++;throw Error('UNEXPECTED_PROVIDER_CALL');}}});
  const graph=await createRosterDecisionWorkflowV1({store,execute:(assignment,control)=>
    execute({...assignment,inputs:structuredClone(delivered)},control)});
  await graph.dispatch({type:'revalidate_role_reply',workId:work.id,
    reason:'Isolated reproduction: author commitment citation gate repair; all factual/source gates retained.'});
  await graph.dispatch({type:'run_ready',workIds:[work.id],concurrency:1});
  const after=state.work.find(w=>w.id===work.id);
  report.revalidated={status:after.status,failure:after.failure,correction:after.operationState.correction};
  assert.equal(after.status,'evidence_ready',JSON.stringify(report.revalidated));
  assert.equal(providerCalls,0);
  assert.deepEqual(after.operationState.calls,work.operationState.calls);
  assert.equal(state.draftRef,saved.draftRef);
  assert.equal(state.acceptanceGranted,false);
  const result=await store.get(after.resultRef),actual=result.value.decisions[0];
  assert.deepEqual(actual.dataQuestions,decision.dataQuestions);
  assert.deepEqual(actual.nextInvestigation,decision.nextInvestigation);
  assert.ok(actual.requiredData.length>0);
  checks.push('same_executor_saved_reply_revalidated_without_model_or_mutation');
  checks.push('pending_facts_and_exact_inquiry_preserved_not_approved');

  // Explicit negative injection in the in-memory copy only. The same full
  // executor must still reject an answered factual question with no source.
  state=structuredClone(saved);
  const sourceFree=structuredClone(reply);
  sourceFree.output.questionUpdates.push({questionNumber:2,classification:'answered_fact',
    publicReason:'OFFLINE NEGATIVE: unsupported factual assertion',evidenceNumbers:[]});
  memory.set(call.replyRef,sourceFree);
  const negative=await createRosterDecisionWorkflowV1({store,execute:(assignment,control)=>
    execute({...assignment,inputs:structuredClone(delivered)},control)});
  await negative.dispatch({type:'revalidate_role_reply',workId:work.id,reason:'Offline negative injection only'});
  await negative.dispatch({type:'run_ready',workIds:[work.id],concurrency:1});
  const rejected=state.work.find(w=>w.id===work.id);
  assert.ok(rejected.operationState.correction.errors.some(e=>e.code==='answered_fact_requires_question_sources'),
    JSON.stringify(rejected.operationState.correction));
  const originalFact={...decision,dataQuestions:[{question:'Original required fact',classification:'decided_here',publicReason:'Fixture unsupported substitution',evidenceNumbers:[]}]};
  assert.equal(rosterAuthorOriginalQuestionCoverageErrorV1({contract:{kind:'author_original_question_contract',version:2,
    questions:['Original required fact'],questionSource:{fixture:true}},decision:originalFact}).code,'factual_question_replaced_by_choice');
  assert.ok(rosterDecidedHereErrorsV1({...decision,disposition:'record_facts'}).length);
  checks.push('answered_facts_still_require_sources_and_original_facts_cannot_become_choices');
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
  report.sourceWorkflowSha256=createHash('sha256').update(bytes).digest('hex');
  report.pass=true;
  }
}catch(error){report.pass=false;report.error=error.message;process.exitCode=1;}
report.providerCalls=providerCalls;
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
