// Reproduce the saved product control boundary in one Node realm. No Provider,
// Native, source mutation or successful-prefix replay. Explicit offline input.
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1,loadRosterProductHypothesisChallengeV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {resolveRosterComparisonDesignRequestV1,rosterComparisonAuthorReviewStatusV1,projectRosterComparisonAuthorReviewInputV1,rosterComparisonReviewDeliveryRepairV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-comparison-product-step-c12-TuWd9D');
const original=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const out=await fs.mkdtemp(path.join(root,'build/slice272-comparison-redesign-delivery-c12-'));
const load=async name=>JSON.parse(gunzipSync(await fs.readFile(path.join(source,name+'.json.gz'))));
const state=await load('isolated-checkpoint'),memory=new Map(await load('new-artifacts'));
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(path.join(original,'artifacts',ref+'.json'),'utf8'));
const report={source,event:state.events.at(-1).sequence,providerCalls:0,nativeCalls:0,productionWrites:0,trainingTruth:false};
try{
  const draft=await get(state.draftRef),cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:get});
  const author=state.work.findLast(w=>w.role==='roster_workflow_strategy_decision'&&w.status==='evidence_ready'&&w.draftOutcomeRef);
  const result=await get(author.resultRef),call=author.operationState.calls.find(c=>c.replyRef===result.value.originalReplyRef);
  const purpose=state.work.find(w=>w.id===cycle.comparisonPurposeWorkId);
  report.authorWorkId=author.id;report.purposeReady=cycle.comparisonPurposeReady;
  report.review=await rosterComparisonAuthorReviewStatusV1({state,purpose,request:await get(call.requestRef),readArtifact:get});
  report.resolved=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:get});
  const scheduled=[];
  const run={readArtifact:get,requestDecision:async x=>{scheduled.push({kind:'decision',input:x});},
    requestComparisonDecisionValueReview:async x=>{scheduled.push({kind:'value_review',input:x});return {scheduled:['value_review']};},
    requestStrategicComparisonDesign:async x=>{scheduled.push({kind:'design',input:x});}};
  report.progress=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});
  report.scheduled=scheduled;
  assert.ok(scheduled.length,'A saved accepted redesign must schedule review or an explicit source-delivery continuation, not leave no ready work');
  assert.equal(scheduled.length,1);assert.equal(scheduled[0].kind,'decision');
  assert.equal(report.resolved,null,'Missing review does not become silent approval');
  const challenge=await loadRosterProductHypothesisChallengeV1({state,draft,readArtifact:get,role:author.role});
  const delivered=await projectRosterComparisonAuthorReviewInputV1({state,challenge,readArtifact:get});
  assert.equal(delivered.currentComparisonPreflight.evidenceId,'role:'+report.review.reviewId);
  const request=await get(call.requestRef),unchanged=JSON.stringify(request);
  const prospective=structuredClone(request);
  Object.assign(prospective.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs,delivered);
  assert.equal((await rosterComparisonAuthorReviewStatusV1({state,purpose,request:prospective,readArtifact:get})).status,'current');
  prospective.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.currentComparisonPreflight.value={invented:true};
  assert.equal((await rosterComparisonAuthorReviewStatusV1({state,purpose,request:prospective,readArtifact:get})).status,'stale_review');
  const repeated=structuredClone(state);repeated.work.push({...structuredClone(author),id:scheduled[0].input.id,status:'ready'});
  assert.equal(await rosterComparisonReviewDeliveryRepairV1({state:repeated,cycle,readArtifact:get}),null);
  const wrong=structuredClone(state);wrong.work.find(w=>w.id===author.id).bindings.army='wrong';
  assert.equal(await rosterComparisonReviewDeliveryRepairV1({state:wrong,cycle,readArtifact:get}),null);
  const changed=structuredClone(challenge);changed.comparisonMemory.design.resultRef='wrong';
  assert.deepEqual(await projectRosterComparisonAuthorReviewInputV1({state,challenge:changed,readArtifact:get}),{});
  assert.equal(JSON.stringify(request),unchanged,'Never edit a previously sent request');
  report.gates=['one_explicit_delivery_task','no_silent_redesign_approval','actual_current_review_body_delivered',
    'forged_body_rejected','duplicate_task_not_created','wrong_army_rejected','wrong_design_rejected','old_request_unchanged'];
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,4)};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
