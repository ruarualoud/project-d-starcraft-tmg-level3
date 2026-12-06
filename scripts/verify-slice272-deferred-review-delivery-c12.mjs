// Actual A map reviewer reopened a reviewed deferral because only continuity
// and component reviewers received the closure. Verify shared role delivery.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {projectRosterWorkflowReviewContextV1} from '../packages/roster-strategist/roster-workflow-review-context-v1.mjs';
const root=new URL('../',import.meta.url).pathname,dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,delivered:[]};
try{
  const map=state.work.find(w=>w.id==='final-review:r3:map_and_arrival');
  const candidates=[map,...state.work.filter(w=>w!==map&&(w.id.startsWith('final-review:r3:')||w.id.startsWith('review-resolution:r3:')))];
  for(const work of candidates){
    const inputs=await projectRosterWorkflowReviewContextV1({assignment:{workId:work.id,inputs:work.inputs},state,readArtifact});
    const closure=inputs.reviewedComparisonClosures?.value;
    assert(closure?.entries?.length,'Actual role did not receive reviewed deferral: '+work.id);
    assert(closure.entries.some(e=>e.comparisonResolutionKind==='reviewed_deferred_hypothesis'&&e.knowledgeStatus==='unresolved'));
    assert(closure.entries.every(e=>e.planApproved===false&&e.nativeQueryAutomaticallyResolved===false));
    assert(inputs.comparisonClosureAuthor0&&inputs.comparisonClosureReview0,'Missing original author/review sources');
    report.delivered.push(work.id);
  }
  report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-deferred-review-delivery-c12-');await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
