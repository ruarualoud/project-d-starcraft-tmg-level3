// Actual accepted B: full minerals hid 50 unspent vespene from Teach/review.
// This exercises fresh review construction only; never reopens accepted B.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {assessRosterWorkflowReadinessV1,createRosterWorkflowReviewAssignmentsV1,
  rosterWorkflowPlanAuthoringContractV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f';
const out=await fs.mkdtemp(root+'build/slice272-resource-allocation-c20-');
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,acceptedRunReopened:false};
try{
  const bytes=await fs.readFile(dir+'/workflow.json','utf8');
  const original=JSON.parse(bytes),read=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
  const draft=await read(original.draftRef),verdict=await read(draft.builderVerdictRef);
  // Fresh review boundary for the exact saved draft. Keep original artifacts
  // immutable; do not pretend an old reviewer received the new obligation.
  const state={...original,work:[]};
  const readiness=assessRosterWorkflowReadinessV1({draft,verdict,state});
  assert.equal(readiness.mechanicalReady,true);
  const allocation=readiness.mechanicalFacts.resourceAllocation;
  assert.ok(allocation,'actual B has no source-owned vespene remainder in the common Teach/author/review readiness');
  assert.equal(allocation.vespene.spent,150);
  assert.deepEqual(allocation.vespene.limit,{numerator:2000,denominator:10});
  assert.deepEqual(allocation.vespene.unspent,{numerator:500,denominator:10});
  assert.equal(allocation.vespene.unspentDisposition,'lost');
  assert.equal(allocation.vespene.exhaustionRequired,false);
  assert.equal(allocation.minerals.spent,2000);
  assert.equal(allocation.minerals.unspent,0);
  assert.equal(allocation.requiresOpportunityExplanation,true);
  const assignments=createRosterWorkflowReviewAssignmentsV1({state,readiness});
  const component=assignments.find(w=>w.reviewDomain==='component_choices');
  const check=component.inputs.review.value.obligations.find(o=>o.checkId==='resource_allocation');
  assert.ok(check,'a full-minerals list must not skip the independent gas allocation question');
  assert.deepEqual(component.inputs.mechanics.value.resourceAllocation,allocation);
  assert.ok(check.claimPaths.includes('/publicSummaryText'));
  const contract=rosterWorkflowPlanAuthoringContractV1({role:'roster_workflow_strategy_decision',
    inputs:{wholeDraft:{value:{mode:'editable',rosterEditAuthority:'agent_may_reselect_after_evidence'}},requirements:{value:readiness}}});
  assert.ok(contract.actions.some(a=>a.ownerAction==='explain_resource_allocation'));
  report.checks.push('same source facts reach Teach requirements, author responsibility and component review; minerals and gas kept distinct');
  const fixedDraft={...draft,mode:'fixed'};
  const fixed=assessRosterWorkflowReadinessV1({draft:fixedDraft,verdict,state});
  assert.equal(fixed.mechanicalFacts.resourceAllocation.rosterEditsAllowed,false);
  const mismatch=assessRosterWorkflowReadinessV1({draft,verdict:{...verdict,candidateHash:'not-this-candidate'},state});
  assert.equal(mismatch.mechanicalFacts.resourceAllocation,null);
  assert.ok(!readiness.mechanicalBlockers.some(b=>/vespene|resource_allocation/.test(b.code)));
  assert.equal(readiness.acceptanceGranted,false);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('no forced gas exhaustion, host-selected card, stale budget, fixed-army edit or accepted-state mutation');
  report.status='passed';report.facts=allocation;report.obligation=check;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
