// Actual B event4344: the author returned a complete redesign, but the product
// stopped NO_READY_WORK. Only read the original checkpoint and immutable refs.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {resolveRosterComparisonDesignRequestV1,projectRosterComparisonDesignHandoffV1,rosterComparisonAuthorReviewStatusV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {assessRosterComparisonValueReviewV1,createRosterComparisonValueReviewWorkV1,rosterComparisonValueReviewWindowV1} from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f');
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const draft=await readArtifact(state.draftRef);
const author=state.work.find(w=>w.id==='product:strategy-hypothesis:v1:0b18afbeb1afdbfcc493:purpose:v1:preflight:v1:strategic-scope:decision');
const out=await fs.mkdtemp(path.join(root,'build/slice272-redesign-successor-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact});
  const result=await readArtifact(author.resultRef),handoff=result.value.comparisonDesignHandoff;
  const call=author.operationState.calls.find(c=>c.replyRef===result.value.originalReplyRef);
  const request=await readArtifact(call.requestRef),contract=request.promptNodes.find(n=>n.kind==='comparison_redesign_contract');
  const expected=projectRosterComparisonDesignHandoffV1({contract,decision:result.value.decisions[0],replyRef:call.replyRef});
  const purpose=state.work.find(w=>w.id===cycle.comparisonPurposeWorkId);
  report.diagnostic={handoffEqual:isDeepStrictEqual(expected,handoff),review:await rosterComparisonAuthorReviewStatusV1({state,purpose,request,readArtifact})};
  const source=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact});
  assert.ok(source,'completed current redesign was discarded by the product resolver');
  assert.equal(source.authorWorkId,author.id);assert.equal(source.designRevision,2);
  const originalWindow=rosterComparisonValueReviewWindowV1({state,source});
  assert.equal(originalWindow.lifetimeRound,4);assert.equal(originalWindow.nextAttempt,1);
  assert.equal(originalWindow.admittedReviewId,purpose.inputs.decisionValueApproval.value.reviewId);
  const admission=await assessRosterComparisonValueReviewV1({state,draft,source,readArtifact});
  assert.equal(admission.status,'required');assert.equal(admission.mayDesign,false);
  const originalState=structuredClone(state);
  const queued=[];
  const run={readArtifact,requestComparisonDecisionValueReview:async args=>{
    assert.equal(args.authorWorkId,author.id);
    const work=createRosterComparisonValueReviewWorkV1({state,draft,source,catalogue:purpose.inputs.comparisonCapabilities.value});
    assert.equal(work.reviewRound,4);assert.equal(work.reviewAttempt,1);
    queued.push(work);state.work.push({...work,status:'queued'});return {scheduled:[work.id]};
  },requestStrategicComparisonDesign:async()=>assert.fail('a new proposal still needs value review')};
  const next=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});
  assert.ok(next.scheduled.length,'resolved redesign has no product successor');
  assert.equal(queued.length,1);report.scheduled=next.scheduled;
  const again=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});
  assert.deepEqual(again.scheduled,[]);assert.equal(queued.length,1);
  report.checks.push('actual redesign queues one required value review; repeat progression is idempotent; no automatic method/Plan approval');
  for(const mutation of ['missing_admission','wrong_result','wrong_cycle','changed_proposal']){
    const invalid=structuredClone(originalState),p=invalid.work.find(w=>w.id===purpose.id);
    if(mutation==='missing_admission')delete p.inputs.decisionValueApproval;
    if(mutation==='wrong_result')p.inputs.decisionValueApproval.value.reviewResultRef='not-the-accepted-result';
    if(mutation==='wrong_cycle')p.strategyComparisonDesignCycleId='other-cycle';
    if(mutation==='changed_proposal')p.inputs.decisionValueApproval.value.proposal.decisionPolicy.objective='unreviewed';
    assert.equal((await assessRosterComparisonValueReviewV1({state:invalid,draft,source,readArtifact})).status,'stopped',mutation);
  }
  const exhausted=structuredClone(originalState);
  for(let i=0;i<3;i++)exhausted.work.push({id:'later-unaccepted-review-'+i,comparisonValueReviewCycleId:cycle.id,status:'evidence_ready'});
  assert.equal((await assessRosterComparisonValueReviewV1({state:exhausted,draft,source,readArtifact})).status,'stopped');
  assert.throws(()=>createRosterComparisonValueReviewWorkV1({state:exhausted,draft,source,catalogue:purpose.inputs.comparisonCapabilities.value}),/STOPPED_AFTER_THREE/);
  report.checks.push('missing/mismatched admission cannot reopen; three subsequent unsuccessful attempts still stop; all lifetime history preserved');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
