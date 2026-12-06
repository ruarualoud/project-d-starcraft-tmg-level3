// Concrete128: acknowledged scene mismatch was accepted as conditional, and
// one generic Plan paragraph missed the referenced Creep response entirely.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {assessRosterComparisonDecisionPreflightV1,rosterComparisonPurposeFromProposalV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {rosterComparisonGroundingV1} from '../packages/roster-strategist/roster-comparison-grounding-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ',dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const saved=JSON.parse(await fs.readFile(base+'/result-128.json','utf8'));
const work=state.work.find(w=>w.resultRef===saved.designResultRef),review=state.work.find(w=>w.resultRef===saved.reviewResultRef);
const out=await fs.mkdtemp(root+'/build/slice272-preflight-authority-c12-');
const report={providerCalls:0,nativeActions:0,originalWrites:0,sourceReview:review.resultRef,checks:[]};
try{
  const outcome=await assessRosterComparisonDecisionPreflightV1({state,work,preflight:review,readArtifact});
  report.oldApproval=outcome.status;
  assert.notEqual(outcome.status,'accepted','actual128 may not amend author conditions by conditional approval');
  const purpose=rosterComparisonPurposeFromProposalV1(await readArtifact(work.resultRef)),draft=await readArtifact(state.draftRef);
  const grounding=rosterComparisonGroundingV1({purpose,designResultRef:work.resultRef,catalogue:work.inputs.comparisonCapabilities.value,
    ownerRequest:work.inputs.redesignContract.value.source.request,draft});
  const targets=grounding.obligations.filter(o=>o.checkId.startsWith('plan_target_'));
  assert.equal(targets.length,purpose.decisionTest.decisionUse.planPaths.length);
  assert(targets.some(o=>o.question.includes('/counterResponses/2')&&o.question.includes(draft.plan.counterResponses[2].triggerText)));
  // Inject a reviewer that has seen the current inputs: only alignment is
  // conditional; the special gate must still refuse, not just stale-context.
  const newReview=structuredClone(review);newReview.inputs.comparisonGrounding.value=grounding;
  const injected={value:{checks:newReview.inputs.review.value.obligations.map(o=>({checkId:o.checkId,
    verdict:o.checkId==='scene_conditions_alignment'?'conditional':'supported',evidenceRefs:[{id:'test-only',artifactRef:work.resultRef}]}))}};
  for(const target of targets)injected.value.checks.push({checkId:target.checkId,verdict:'supported',evidenceRefs:[{id:'test-only',artifactRef:work.resultRef}]});
  assert.equal((await assessRosterComparisonDecisionPreflightV1({state,work,preflight:newReview,
    readArtifact:ref=>ref===newReview.resultRef?injected:readArtifact(ref)})).status,'review_required');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('actual128_cannot_authorize;each_real_Plan_target_reviewed;current_context_conditional_alignment_still_rejected;no_strategy_selected_by_Host');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
