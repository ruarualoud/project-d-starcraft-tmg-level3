import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {candidateEvidenceFacts, candidateFactCitationIssue} from '../packages/online-agent-session/candidate-evidence-facts-v1.mjs';
import {firstActorOptionEvidence,firstActorOptionEvidenceIssue} from '../packages/online-agent-session/changed-ranged-pair-query-v1.mjs';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {buildStarcraftTmgLivePromptArtifactV1 as buildPrompt, buildStarcraftTmgSemanticCorrectionFeedbackV1 as feedbackFor, firstActorPhaseRepairSource,inspectStarcraftTmgSelectedActionIdentityClaimsV1 as inspect,
  projectStarcraftTmgSubmittedPlanningV1 as project,selectStarcraftTmgPlannerLocalReplayAttemptV1 as replay} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';

assert.ok(process.argv[2], 'Supply the parent directory of the H and I paired experiments.');
for (const board of ['H','I']) {
  const dir=path.resolve(process.argv[2],'conditional-first-actor-'+board.toLowerCase()+'-v2');
  const input=JSON.parse(gunzipSync(await fs.readFile(path.join(dir,board+'.input.private.gz'))));
  const db=new DatabaseSync(path.join(dir,board+'-bounded','live-decisions.sqlite'),{readOnly:true});
  let choice;
  try {
    const record=decode(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);
    choice=Object.values(record.decisions).find(c=>c.authority.stateHash===input.spatialObservation.stateHash);
  } finally {db.close();}
  assert.equal(firstActorOptionEvidence(input,choice),null);
  const enabled={...choice,bindFirstActorEvidence:true};
  const rows=firstActorOptionEvidence(input,enabled);
  assert.equal(rows.length,2);
  const ours=rows.find(r=>r.opensFor==='self'),theirs=rows.find(r=>r.opensFor==='opponent');
  assert.equal(ours.currentShot.relation,board==='H'?'cannot_target':'geometry_allows');
  assert.equal(theirs.responseAfterRun.status,board==='H'?'conditional':'unknown');
  assert.equal(ours.responseAfterRun,undefined);
  const scopedInput={...input,firstActorOptionRows:rows};
  const facts=candidateEvidenceFacts(scopedInput,enabled);
  assert.deepEqual(facts.map(f=>f.scope).sort(),['current_ordinary_shot','current_ordinary_shot','one_response_after_run']);
  const responseFact=facts.find(f=>f.scope==='one_response_after_run');
  assert.equal(responseFact.status,board==='H'?'conditional':'unknown');
  const crossCandidate=[{candidateId:ours.candidateId,citedFactIds:[responseFact.factId]}];
  assert.equal(candidateFactCitationIssue(facts,crossCandidate),null);
  assert.ok(candidateFactCitationIssue(facts,crossCandidate,'candidate'));
  assert.ok(candidateFactCitationIssue(facts,[{candidateId:ours.candidateId,citedFactIds:['unseen-fact']}]));
  assert.equal(candidateFactCitationIssue(facts,[{candidateId:ours.candidateId,citedFactIds:[]}]),null);
  assert.equal(candidateFactCitationIssue(facts,[{candidateId:theirs.candidateId,citedFactIds:[responseFact.factId]}]),null);
  assert.deepEqual(candidateEvidenceFacts(scopedInput,{...enabled,authority:{...enabled.authority,seatKey:'stale'}}),[]);
  if (board==='H') assert.equal(theirs.responseAfterRun.weapon,'Energy Blast');
  const good=rows.map(r=>({candidateId:r.candidateId,evidenceRef:r.evidenceRef,weight:'limited_weight'}));
  assert.equal(firstActorOptionEvidenceIssue(rows,good),null);
  assert.ok(firstActorOptionEvidenceIssue(rows,good.map((c,i)=>({...c,evidenceRef:good[1-i].evidenceRef}))));
  assert.ok(firstActorOptionEvidenceIssue(rows,good.map(c=>({...c,weight:'must_pick'}))));
  assert.equal(firstActorOptionEvidence(input,{...enabled,changedRangedPrefetch:{receiptHash:'stale'}}),null);
  // Check the two real candidate-mode replies through the normal planner revalidator.
  const candidateDb = new DatabaseSync(path.join(dir,board+'-candidate','live-decisions.sqlite'),{readOnly:true});
  let retained;
  try {
    const record=decode(candidateDb.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);
    retained=Object.values(record.decisions).find(c=>c.authority.stateHash===input.spatialObservation.stateHash);
  } finally {candidateDb.close();}
  const historyInput={...input,firstActorPerspectives:retained.firstActorPerspectives,decisionChangeReview:retained.decisionChangeReviewContext};
  const paidPlan=Object.values(retained.attempts).find(a=>a.stage==='planning');
  const paidAction=Object.values(retained.attempts).find(a=>a.stage==='action');
  const key=paidPlan.attemptKey;
  const checkPlan=c=>replay(c,historyInput,{eligibleAlreadyRevalidatedAttemptKeys:[key],onlyValid:true});
  assert.equal(checkPlan(retained),key);
  const guarded={...retained,firstActorFollowUpScope:'remaining_round'};
  assert.equal(checkPlan(guarded),null);
  const sourceLifecycle=paidAction.safeOutput.providerTurn.toolCalls[0].arguments.lifecycleAssessment;
  const withFollowUps=followUps=>{
    const copy=structuredClone(guarded);
    copy.attempts[key].safeOutput.providerTurn.toolCalls[0].arguments.lifecycleAssessment={
      ...sourceLifecycle,plannedFollowUpActions:followUps,
    };
    return copy;
  };
  assert.equal(checkPlan(withFollowUps(sourceLifecycle.plannedFollowUpActions)),null);
  assert.equal(checkPlan(withFollowUps([])),key);
  if(board==='I') assert.equal(checkPlan(withFollowUps([{phase:'assault',actionType:'ranged_attack',
    evidence:'The retained exact query permits Kerrigan to use Energy Blast against Alarak on this board.'}])),key);
  if (board==='H') {
    const experiment=new DatabaseSync(path.join(dir,'H-scoped-v4','live-decisions.sqlite'),{readOnly:true});
    let actual, capturedMatch;
    try {
      const record=decode(experiment.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);
      capturedMatch=record;
      actual=Object.values(record.decisions).find(c=>c.authority.stateHash===input.spatialObservation.stateHash);
    } finally {experiment.close();}
    const attempts=Object.values(actual.attempts).filter(a=>a.stage==='planning');
    const context={...input,decisionChangeReview:actual.decisionChangeReviewContext,firstActorPerspectives:actual.firstActorPerspectives};
    const local=(c,a)=>replay(c,context,{eligibleAlreadyRevalidatedAttemptKeys:[a.attemptKey],onlyValid:true});
    const menuScoped={...actual,candidateFactCitationScope:'menu'};
    assert.equal(local(actual,attempts[0]),null);
    assert.equal(local(menuScoped,attempts[0]),attempts[0].attemptKey);
    assert.equal(local(menuScoped,attempts[1]),null);
    const original=attempts[1].safeOutput.providerTurn.toolCalls[0].arguments;
    const rawHash=hash(original);
    const source={attemptKey:attempts[1].attemptKey,candidateId:original.recommendedCandidateId,
      rawHash,receiptsHash:hash(actual.queryReceipts.map(r=>r.queryReceiptHash))};
    const patch={followUpSourceAttemptKey:source.attemptKey,recommendedCandidateId:source.candidateId,plannedFollowUpActions:[]};
    const fixed=project(patch,{...context,followUpRepair:{...source,raw:original}},{terminal:true});
    assert.deepEqual(fixed.candidateComparisons,original.candidateComparisons);
    assert.deepEqual(fixed.decisionChangeReview,original.decisionChangeReview);
    assert.deepEqual(fixed.assessment.evidenceFor,original.assessment.evidenceFor);
    assert.equal(hash(original),rawHash);
    assert.throws(()=>project({...patch,plan:{}},{...context,followUpRepair:{...source,raw:original}},{terminal:true}));
    const fake=structuredClone(attempts[1]);fake.attemptKey='fixture-patch-follow-up';
    fake.safeOutput.providerTurn.toolCalls=[{name:'correct_planning_follow_ups',arguments:patch}];
    const retained={...menuScoped,comparisonPolicy:'consequences',followUpRepair:source,attempts:{...actual.attempts,[fake.attemptKey]:fake},attemptKeys:[...actual.attemptKeys,fake.attemptKey]};
    assert.equal(local(retained,fake),fake.attemptKey);
    const feedback = feedbackFor({stage:'planning', correction:'DECISION_FIRST_ACTOR_ALREADY_CHOSEN_FOR_PHASE',
      resolvePlanningToolFromMenu:true});
    assert.equal(feedback.submissionProtocol.toolSource,'current_native_tool_menu');
    const storedMessage = {role:'user',content:JSON.stringify(feedback)};
    const repairChoice = {...retained,planningRepairProtocolVersion:2,providerContinuationMessages:[storedMessage]};
    const repairedInput = {...context,followUpRepair:{...source,raw:original}};
    const artifact = buildPrompt(capturedMatch,repairedInput,repairChoice,3,actual.queryReceipts,'planning').artifact;
    const expectedProtocol = {mode:'native_tools',preferredTools:['correct_planning_follow_ups'],fullReplanTool:'submit_planning'};
    assert.deepEqual(artifact.responseContract.planningRepairSubmission,expectedProtocol);
    const output = artifact.nodes.find(n=>n.nodeId==='live-decision-policy').content.output;
    assert.deepEqual(output.planningRepairSubmission,expectedProtocol);
    const lastMessage = artifact.agentLoop.continuationMessages.at(-1);
    assert.deepEqual(JSON.parse(lastMessage.content).submissionProtocol,expectedProtocol);
    for (const tool of [...expectedProtocol.preferredTools,expectedProtocol.fullReplanTool]) {
      assert.ok(artifact.agentLoop.tools.some(t=>t.function.name===tool));
      assert.ok(artifact.nodes.find(n=>n.nodeId==='user-message').content.text.includes(tool));
      assert.ok(output.protocol.includes(tool));
    }
    assert.equal(storedMessage.content,JSON.stringify(feedback));
    for (const key of ['roomId','matchBindingHash','stateRevision','stateHash','seatKey','legalSpaceHash','spatialActionSpaceHash']) {
      assert.equal(local({...retained,authority:{...retained.authority,[key]:'stale'}},fake),null);
    }
    assert.equal(local({...retained,queryReceipts:[]},fake),null);
    const optionalChoice={...menuScoped,comparisonPolicy:'consequences',changedRangedPrefetch:null};
    const optRows=firstActorOptionEvidence(input,optionalChoice);
    assert.equal(optRows.length,2);assert.ok(candidateEvidenceFacts({...input,firstActorOptionRows:optRows},optionalChoice).length>=3);
    assert.equal(firstActorOptionEvidence(input,{...optionalChoice,queryReceipts:[]}),null);
  }
  if(board!=='I') continue;

  // The earlier I reply predates evidenceRef. Replay its original comparison contract to
  // test the goal-only edit on actual paid language, without manufacturing reference fields.
  const ctx={...input,firstActorPerspectives:choice.firstActorPerspectives,decisionChangeReview:choice.decisionChangeReviewContext};
  const plans=Object.values(choice.attempts).filter(a=>a.safeOutput?.providerTurn?.toolCalls?.[0]?.name==='submit_planning');
  const [first,second]=plans;
  const raw=first.safeOutput.providerTurn.toolCalls[0].arguments;
  const before=structuredClone(raw);
  const checked=inspect({spatialActionSpace:input.spatialActionSpace,candidateId:raw.recommendedCandidateId,stage:'planning',value:project(raw,ctx)});
  const source=firstActorPhaseRepairSource(enabled,first,checked.correctionIssues);
  assert.equal(source.attemptKey,first.attemptKey);
  assert.equal(firstActorPhaseRepairSource(enabled,first,[...checked.correctionIssues,{code:'other'}]),null);
  const goal=second.safeOutput.providerTurn.toolCalls[0].arguments.plan.currentGoal;
  const patch={phaseGoalSourceAttemptKey:first.attemptKey,recommendedCandidateId:source.candidateId,correctedCurrentGoal:goal};
  const patchInput={...ctx,firstActorPhaseRepair:{...source,raw}};
  const merged=project(patch,patchInput,{terminal:true});
  assert.equal(merged.assessment.currentGoal,goal);
  assert.deepEqual(merged.candidateComparisons,raw.candidateComparisons);
  assert.deepEqual(merged.assessment.evidenceFor,raw.assessment.evidenceFor);
  assert.deepEqual(merged.decisionChangeReview,raw.decisionChangeReview);
  assert.deepEqual(raw,before);
  assert.throws(()=>project({...patch,phaseGoalSourceAttemptKey:'stale'},patchInput));
  assert.throws(()=>project({...patch,recommendedCandidateId:'other'},patchInput));
  assert.throws(()=>project(patch,ctx));
  const patchKey='isolated-phase-patch';
  const patchAttempt=structuredClone(second);
  patchAttempt.attemptKey=patchKey;
  patchAttempt.safeOutput.providerTurn.toolCalls[0]={...patchAttempt.safeOutput.providerTurn.toolCalls[0],name:'correct_first_actor_goal',arguments:patch};
  const withPatch={...enabled,changedRangedPair:null,firstActorPhaseRepair:source,
    attempts:{...choice.attempts,[patchKey]:patchAttempt},attemptKeys:[...choice.attemptKeys,patchKey]};
  const select=(key,c)=>replay(c,ctx,{eligibleAlreadyRevalidatedAttemptKeys:[key],onlyValid:true});
  assert.equal(select(first.attemptKey,choice),null);
  assert.equal(select(patchKey,withPatch),patchKey);
  for (const key of ['roomId','seatKey','matchBindingHash','stateRevision','stateHash','legalSpaceHash']) {
    assert.equal(select(patchKey,{...withPatch,authority:{...choice.authority,[key]:'stale'}}),null,key);
  }
}
const deployment=JSON.parse(gunzipSync(await fs.readFile(path.resolve(process.argv[2],'../../completed-r23-source.private.json.gz'))));
const original=deployment.record.decisions[deployment.choiceKey];
const deploymentFacts=candidateEvidenceFacts(deployment.input,original);
assert.equal(deploymentFacts.filter(f=>f.scope==='supply_pool').length,7);
assert.equal(deploymentFacts.filter(f=>f.scope==='one_parameter_set').length,1);
const supplyRows=candidateEvidenceFacts(deployment.input,{...original,comparisonPolicy:'consequences'}).filter(f=>f.scope==='supply_pool');
assert.equal(supplyRows.find(f=>f.value.pieceId==='sentry').value.remainingIfDeployed,1);
assert.equal(supplyRows.find(f=>f.value.pieceId==='player2-exact-repair-1').value.remainingIfDeployed,0);
const cheaper=deploymentFacts.find(f=>f.value.required===1);
const placement=deploymentFacts.find(f=>f.scope==='one_parameter_set');
assert.equal(placement.value.pieceId,'player2-exact-repair-1');
assert.equal(candidateFactCitationIssue(deploymentFacts,[{candidateId:cheaper.candidateId,citedFactIds:[placement.factId]}]),null);
assert.equal(placement.candidateId,original.actionIndex.find(a=>a.action.pieceId===placement.value.pieceId).id);
const staleReceipts=original.queryReceipts.map(r=>({...r,authority:{...r.authority,stateRevision:-1}}));
assert.equal(candidateEvidenceFacts(deployment.input,{...original,queryReceipts:staleReceipts}).some(f=>f.scope==='one_parameter_set'),false);
console.log('Passed H/I evidence binding and retained I phase-only correction, including full planner revalidation and detection of a repeated phase opener in both live trials.');
