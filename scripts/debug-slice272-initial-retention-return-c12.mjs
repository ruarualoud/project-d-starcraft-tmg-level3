// Real A r5 completed retain was stranded: prompt permits it, scheduler did not.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12');
const readArtifact=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes),draft=await readArtifact(state.draftRef);
const out=await fs.mkdtemp(path.join(root,'build/slice272-initial-retention-return-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[],injectedReviewsAreNotProductionEvidence:true};
try{
  const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact});
  const scheduled=[];
  const run={readArtifact,requestInitialRetentionReview:async args=>{scheduled.push(args);return {scheduled:['retention-review']};}};
  assert.deepEqual((await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true})).scheduled,['retention-review'],
    'completed initial retain must reach independent review, not NO_READY_WORK');
  assert.equal(cycle.comparisonResolved,false);assert.equal(cycle.strategyImprovementProven,false);
  const mod=await import('../packages/roster-strategist/roster-initial-retention-v1.mjs');
  const current=await mod.assessRosterInitialRetentionV1({state,cycleId:cycle.id,readArtifact});
  const review=await mod.createRosterInitialRetentionReviewV1({state,draft,cycleId:cycle.id,authorWorkId:scheduled[0].authorWorkId,readArtifact});
  assert.equal(review.initialRetentionOf,current.authorWorkId);assert.equal(review.role,'roster_workflow_final_review');
  assert.deepEqual(review.inputs.wholeDraft.value.plan,draft.plan);
  const injected=structuredClone(state),checks=mod.ROSTER_INITIAL_RETENTION_CHECKS_V1.map(o=>({checkId:o.checkId,verdict:'supported',publicReason:'TEST ONLY',requiredData:[],requiredDecisions:[],evidenceRefs:[{id:'fixture',artifactRef:'fixture'}]}));
  injected.work.push({...review,status:'evidence_ready',resultRef:'injected-review'});
  const injectedRead=ref=>ref==='injected-review'?Promise.resolve({kind:'proposal',value:{checks}}):readArtifact(ref);
  const accepted=await assessRosterProductHypothesisCycleV1({state:injected,draft,readArtifact:injectedRead});
  assert.equal(accepted.ownerReturned,true);assert.equal(accepted.comparisonResolved,true);
  assert.equal(accepted.comparisonEvidenceStatus,'not_proven');assert.equal(accepted.strategyImprovementProven,false);
  assert.equal(accepted.comparisonExperimentAccepted,false);assert.equal(accepted.comparisonPurposeReady,false);
  assert.equal(accepted.comparisonResolutionKind,'reviewed_optional_retention');
  assert.ok(accepted.initialRetentionReturn.unresolvedHypotheses.length>0,'unmeasured hypotheses remain saved and explicitly unresolved');
  checks[0].verdict='requires_revision';
  const rejected=await assessRosterProductHypothesisCycleV1({state:injected,draft,readArtifact:injectedRead});
  assert.equal(rejected.comparisonResolved,false);
  const returns=[];
  await progressRosterProductComparisonV1({run:{readArtifact:injectedRead,requestDecision:async x=>returns.push(x)},state:injected,draft,cycle:rejected,allowDecision:true});
  assert.equal(returns.length,1);assert.equal(returns[0].inputs.initialRetentionReview.id,'role:'+review.id);
  injected.work.push({id:returns[0].id,role:'roster_workflow_strategy_decision',bindings:injected.scope,draftRevision:draft.revision,inputs:returns[0].inputs,status:'ready'});
  assert.equal(await mod.assessRosterInitialRetentionV1({state:injected,cycleId:cycle.id,readArtifact:injectedRead}),null,'pending successor must not reuse the rejected parent');
  const stale=structuredClone(state);stale.work.find(w=>w.id===current.authorWorkId).bindings.plan='other-plan';
  assert.equal(await mod.assessRosterInitialRetentionV1({state:stale,cycleId:cycle.id,readArtifact}),null);
  const pending=structuredClone(state);pending.work.find(w=>w.id===current.authorWorkId).operationState.pending={requestRef:'not-finished'};
  assert.equal(await mod.assessRosterInitialRetentionV1({state:pending,cycleId:cycle.id,readArtifact}),null);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('actual A r5 goes to independent scoped retention review without another author rewrite/experiment',
    'only exact current completed owner+outcome may enter; pending/stale rejected',
    'injected passing review closes scheduling only, not measurements, superiority or final Plan acceptance',
    'injected failed review returns exact findings once to author; pending successor prevents old-parent reuse');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
