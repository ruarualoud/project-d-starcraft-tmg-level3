// Fresh B1120 rephrased the reason but repeated the exact B1042 query.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {projectRosterInvestigationContinuationV1,rosterDecisionInvestigationErrorV1} from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
import * as inquiry from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes);
const load=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const historyOnly=process.argv.includes('--history-only');
const event=state.events.find(e=>e.sequence===(historyOnly?1204:1120)),decision=(await load(event.resultRef)).value.decisions[0];
const requestArg=process.argv.indexOf('--request');
const checks=[];try{
  if(requestArg>=0){
    const request=await load(process.argv[requestArg+1]);
    const delivered=request.promptNodes.find(n=>n.kind==='investigation_continuation_contract');
    assert.equal(delivered.version,2);assert.ok(delivered.previousCandidateAudit);
    assert.equal(typeof inquiry.rosterInvestigationContinuationFromRequestV1,'function');
    assert.deepEqual(inquiry.rosterInvestigationContinuationFromRequestV1(request),delivered);
    assert.equal(inquiry.rosterInvestigationContinuationFromRequestV1({promptNodes:[{...delivered,version:99}]}),null);
    assert.deepEqual(inquiry.rosterInvestigationContinuationFromRequestV1({promptNodes:[{...delivered,version:1}]}),{...delivered,version:1});
  }else if(historyOnly){
    const continuation=await projectRosterInvestigationContinuationV1({state,workId:event.workId,readArtifact:load});
    const problem=rosterDecisionInvestigationErrorV1(decision,{continuation});
    assert.equal(problem?.code,'repeated_answered_candidate_query');
    assert.equal(problem.previousCandidateAudit.rulesErrorCode,'ARMY_VESPENE_BUDGET_EXCEEDED');
    const changed=structuredClone(decision);changed.nextInvestigation.candidateQuery.unitsToUpsert.pop();
    assert.equal(rosterDecisionInvestigationErrorV1(changed,{continuation}),null);
  }else{
  const continuation=await projectRosterInvestigationContinuationV1({state,workId:event.workId,readArtifact:load});
  assert.equal(continuation.previousCandidateAudit?.status,'illegal');
  assert.equal(continuation.previousCandidateAudit?.rulesErrorCode,'ARMY_SLOT_CAPACITY_EXCEEDED');
  const problem=rosterDecisionInvestigationErrorV1(decision,{continuation});
  assert.equal(problem?.code,'repeated_answered_candidate_query');
  assert.equal(problem.previousCandidateAudit.rulesErrorDetail,'Core');
  const changed=structuredClone(decision);changed.nextInvestigation.candidateQuery.unitsToUpsert.pop();
  assert.equal(rosterDecisionInvestigationErrorV1(changed,{continuation}),null);
  assert.equal(rosterDecisionInvestigationErrorV1(decision,{continuation:{...continuation,previousCandidateAudit:null,answeredCandidateQueries:[]}}),null);
  const stale=structuredClone(state);
  for(const w of stale.work)if(w.inputs?.request?.value?.builderCandidateAuthority?.sourceDecision?.workId===continuation.previousWorkId)
    w.bindings.source='stale-source';
  const staleContinuation=await projectRosterInvestigationContinuationV1({state:stale,workId:event.workId,readArtifact:load});
  assert.equal(staleContinuation.previousCandidateAudit,null);
  }
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
  checks.push({name:requestArg>=0?'actual_v2_request_is_consumed_by_reply_validation':historyOnly?'nonconsecutive_answered_query_is_not_a_new_experiment':'same_answered_candidate_cannot_be_reauthorized_by_rewording',pass:true});
}catch(e){checks.push({name:requestArg>=0?'actual_v2_request_is_consumed_by_reply_validation':historyOnly?'nonconsecutive_answered_query_is_not_a_new_experiment':'same_answered_candidate_cannot_be_reauthorized_by_rewording',pass:false,message:e.message,code:e.code});}
const report={status:checks.every(c=>c.pass)?'passed':'failed',sourceEvents:historyOnly?[870,957,1204]:[1042,1057,1120,1137],checks,providerCalls:0,nativeCalls:0,productionWrites:0};
const out=await fs.mkdtemp(path.resolve('build/slice272-repeated-candidate-c12-'));
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
process.exitCode=report.status==='passed'?0:1;
