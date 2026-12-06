// Actual126 approved the 0..8 typed scene as an 8-inch scene, and treated an
// authored CP preference as its strategic justification. Do not alter it.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {assessRosterComparisonDecisionPreflightV1,rosterComparisonPurposeFromProposalV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {rosterComparisonGroundingV1} from '../packages/roster-strategist/roster-comparison-grounding-v1.mjs';
import {createRosterComparisonPreflightWorkV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ',dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const result=JSON.parse(await fs.readFile(base+'/result-126.json','utf8'));
const work=state.work.find(w=>w.resultRef===result.designResultRef),review=state.work.find(w=>w.resultRef===result.reviewResultRef);
const out=await fs.mkdtemp(root+'/build/slice272-preflight-decision-evidence-c12-');
const report={sourceDesign:work.resultRef,sourceReview:review.resultRef,providerCalls:0,nativeActions:0,originalWrites:0,checks:[]};
try{
  const old=await assessRosterComparisonDecisionPreflightV1({state,work,preflight:review,readArtifact});
  report.oldApprovalUnderCurrentContract=old.status;
  assert.notEqual(old.status,'accepted','actual126 cannot authorize execution without exact scene and Plan consequence review');
  const purpose=rosterComparisonPurposeFromProposalV1(await readArtifact(work.resultRef)),draft=await readArtifact(state.draftRef);
  const g=rosterComparisonGroundingV1({purpose,designResultRef:work.resultRef,catalogue:work.inputs.comparisonCapabilities.value,
    ownerRequest:work.inputs.redesignContract.value.source.request,draft});
  assert.equal(g.sceneConditionsByArm.current.relationshipConstraints.baseEdgeDistances[0].minimumMilliInches,0);
  assert.equal(g.sceneConditionsByArm.current.relationshipConstraints.baseEdgeDistances[0].maximumMilliInches,8000);
  assert.deepEqual(g.planDecisionContext.scoreRoute,draft.plan.scoreRoute);
  assert.deepEqual(g.planDecisionContext.lossResourceBudget,draft.plan.lossResourceBudget);
  assert.deepEqual(g.planDecisionContext.targets.find(t=>t.pointer==='/componentPurposes/2').value,draft.plan.componentPurposes[2]);
  assert.equal(g.planDecisionContext.targets.some(t=>t.status==='missing'),false);
  const missing=structuredClone(purpose);missing.decisionTest.decisionUse.planPaths=['/componentPurposes/999'];
  const mg=rosterComparisonGroundingV1({purpose:missing,designResultRef:work.resultRef,draft});
  assert.equal(mg.planDecisionContext.targets[0].status,'missing');
  const fresh=createRosterComparisonPreflightWorkV1({current:state,id:review.id+':test-only',cycleId:review.strategyComparisonDesignReviewCycleId,
    purposeWorkId:work.id,purposeResultRef:work.resultRef,toolDescriptor:review.inputs.tools.value,
    decisionContract:old.contract,grounding:g});
  assert.deepEqual(fresh.inputs.comparisonGrounding.value,g);
  for(const id of ['scene_conditions_alignment','decision_consequence_grounding'])
    assert(fresh.inputs.review.value.obligations.some(o=>o.checkId===id));
  assert.equal(g.mechanicalTruthProven,false);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  assert.deepEqual((await readArtifact(review.resultRef)).value.checks,(await readArtifact(result.reviewResultRef)).value.checks);
  report.checks.push('old_false_green_not_reused;actual_typed_bounds_and_target_Plan_transported_to_public_review;missing_Plan_target_not_invented;semantic_decision_still_model_owned');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
