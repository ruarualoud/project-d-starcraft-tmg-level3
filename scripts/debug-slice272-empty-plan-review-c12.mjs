// Actual B r2 reviewer searched repeatedly for three arrays which are present
// but empty. Their exact values are saved in the Plan index, not member blocks.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterWorkflowReviewContextV1} from '../packages/roster-strategist/roster-workflow-review-context-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f');
const readArtifact=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const work=state.work.find(w=>w.id==='final-review:r2:opponent_and_counters');
const assignment={...work,workId:work.id};
const draft=await readArtifact(state.draftRef),prefix='draft:r2:plan:';
const structure=state.evidence.find(e=>e.id===prefix+'structure');
const out=await fs.mkdtemp(path.join(root,'build/slice272-empty-plan-review-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const result=await projectRosterWorkflowReviewContextV1({assignment,state,readArtifact});
  for(const section of ['opponentHypotheses','counterResponses','invalidationTriggers']){
    assert.deepEqual(draft.plan[section],[]);
    const actual=result['currentPlan_'+section];
    assert.ok(actual,'the actual empty '+section+' is omitted, causing repeated searches for missing Plan bodies');
    assert.deepEqual(actual.value,[]);assert.equal(actual.artifactRef,structure.artifactRef);
    assert.equal(actual.pointer,'/'+section);assert.equal(actual.source,'evidence');
    assert.equal(actual.validity,'current');assert.equal(actual.status,'read');
  }
  assert.equal(result.currentPlan_componentPurposes,undefined,'nonempty members must keep their existing exact-body reads');
  const changed=structuredClone(state);changed.scope.plan='different-plan';
  const stale=await projectRosterWorkflowReviewContextV1({assignment,state:changed,readArtifact});
  assert.equal(stale.currentPlan_opponentHypotheses,undefined);
  const missing=structuredClone(state);missing.evidence=missing.evidence.filter(e=>e.id!==structure.id);
  assert.equal((await projectRosterWorkflowReviewContextV1({assignment,state:missing,readArtifact})).currentPlan_opponentHypotheses,undefined);
  const other=structuredClone(state),otherWork=other.work.find(w=>w.id===work.id);
  otherWork.reviewDomain='map_and_arrival';otherWork.inputs.review.value.domainId='map_and_arrival';
  assert.equal((await projectRosterWorkflowReviewContextV1({assignment:{...otherWork,workId:work.id},state:other,readArtifact})).currentPlan_opponentHypotheses,undefined);
  assert.equal(result.currentPlanEmptySectionBoundary.value.acceptanceGranted,false);
  assert.deepEqual((await readArtifact(state.draftRef)).plan,draft.plan);
  report.checks.push('real B r2 empty sections delivered from immutable index with exact source/pointers',
    'nonempty sections not replaced; missing, stale and unrelated sections never synthesized or exposed',
    'only next reviewer input changes; no source/Plan rewrite, model/Native call or automatic verdict');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
