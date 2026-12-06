import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {projectRosterExperimentControlReturnsV1,createRosterExperimentOwnerContinuationV1} from '../packages/roster-strategist/roster-workflow-experiment-owner-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const C=root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const D=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'build/slice272-parent-routing-c31-');
const read=(d,r)=>fs.readFile(d+'/artifacts/'+r+'.json','utf8').then(JSON.parse);
const originals=await Promise.all([C,D].map(d=>fs.readFile(d+'/workflow.json','utf8')));
const report={checks:[],failures:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const state=JSON.parse(originals[0]),draft=await read(C,state.draftRef);
  const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:r=>read(C,r)});
  assert.equal(cycle.initialRetentionReturn.status,'required');
  const scheduled=[];
  const run={readArtifact:r=>read(C,r),requestInitialRetentionReview:async input=>{scheduled.push(input);return {scheduled:[cycle.initialRetentionReturn.reviewId]};}};
  await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});
  assert.equal(scheduled.length,1,'current reviewed-source retention must not be shadowed by its older comparison-design proposal');
  assert.equal(scheduled[0].authorWorkId,cycle.initialRetentionReturn.authorWorkId);
  report.checks.push('Actual C current retention schedules exact author review rather than stale value-review window');
}catch(e){report.failures.push({scope:'C',message:e.message,stack:e.stack});}
try{
  const state=JSON.parse(originals[1]),draft=await read(D,state.draftRef);
  const summary=state.work.find(w=>w.resultRef==='5b277271567e7ae58d61769465e1e025f26a08ddb223cf82671804604d2bc84d');
  const controls=await projectRosterExperimentControlReturnsV1({state,summaryIds:[summary.id],readArtifact:r=>read(D,r)});
  assert.equal(controls.returnReason,'author_candidate_requires_revision','typed source return must survive fact-summary fan-in');
  assert.equal(controls.authorCandidateRequests.length,1);
  const owner=state.work.find(w=>w.id===summary.experimentOwnerId);
  const continuation=createRosterExperimentOwnerContinuationV1({state,owner,result:await read(D,owner.resultRef),summaryIds:[summary.id],draft,requirements:{},returnReason:controls.returnReason});
  assert.equal(continuation.role,'roster_workflow_strategy_decision');
  const input=summary.inputs.branchReturn,e=state.evidence.find(e=>e.id===input.id),reportBody=await read(D,e.artifactRef);
  const corrupted=await projectRosterExperimentControlReturnsV1({state,summaryIds:[summary.id],readArtifact:async r=>r===e.artifactRef?{...reportBody,originalModelResultRef:'wrong'}:read(D,r)});
  assert.equal(corrupted.authorCandidateRequests.length,0,'unbound original must not grant owner routing');
  report.checks.push('Actual D exact original compiler return survives summary; parent selects author, mismatched report rejected');
}catch(e){report.failures.push({scope:'D',message:e.message,stack:e.stack});}
for(const [i,d] of [C,D].entries())assert.equal(await fs.readFile(d+'/workflow.json','utf8'),originals[i]);
report.status=report.failures.length?'failed':'passed';if(report.failures.length)process.exitCode=1;
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
