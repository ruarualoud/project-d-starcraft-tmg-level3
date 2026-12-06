import assert from 'node:assert/strict';
import {rosterComparisonGroundingV1} from '../packages/roster-strategist/roster-comparison-grounding-v1.mjs';
import {rosterComparisonCapabilityCatalogueV1} from '../packages/roster-strategist/roster-comparison-execution-question-v1.mjs';
import {assessRosterComparisonDecisionPreflightV1,rosterComparisonPurposeFromProposalV1,
  rosterComparisonDecisionContractV1,rosterComparisonPreflightContractRepairV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {createRosterComparisonPreflightWorkV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
export async function verifyGrounding({state,work,preflight,readArtifact,report}){
  const purpose=rosterComparisonPurposeFromProposalV1(await readArtifact(work.resultRef));
  const catalogue=rosterComparisonCapabilityCatalogueV1(work);
  const ownerRequest=work.inputs.redesignContract.value.source.request;
  const grounding=rosterComparisonGroundingV1({purpose,designResultRef:work.resultRef,catalogue,ownerRequest});
  assert.equal(grounding.claims.length,purpose.mechanismSteps.length);
  for(const [i,claim]of grounding.claims.entries())assert.equal(claim.quote,purpose.mechanismSteps[i]);
  assert.deepEqual(grounding.ownerRequest,ownerRequest);
  assert.deepEqual(grounding.unitFacts.find(u=>u.unitId==='player2-raptor'),
    catalogue.nativeInterventions.unitFacts.find(u=>u.unitId==='player2-raptor'));
  assert.equal(grounding.unitFacts.find(u=>u.unitId==='player2-raptor').speedProfile.multiModelInches,5);
  assert.ok(grounding.claims.some(c=>c.quote.includes('Speed 9')),'Contradictory original claim must remain visible, not silently fixed');
  report.checks.push('every original mechanism statement, original owner choice and same-source Native profile retained separately');
  const decisionContract=rosterComparisonDecisionContractV1({purpose,designResultRef:work.resultRef,catalogue});
  const fresh=createRosterComparisonPreflightWorkV1({current:state,id:'injected-grounding-review',cycleId:work.strategyComparisonDesignCycleId,
    purposeWorkId:work.id,purposeResultRef:work.resultRef,toolDescriptor:{fixtureOnly:true},decisionContract,grounding});
  assert.deepEqual(fresh.inputs.comparisonGrounding.value,grounding);
  assert.equal(fresh.inputs.review.value.obligations.length,4+grounding.claims.length+1);
  // Synthetic verdicts test routing/coverage only, NEVER the truth of r13.
  const sample=structuredClone((await readArtifact(preflight.resultRef)).value.checks[0]);
  const checks=fresh.inputs.review.value.obligations.map(o=>({...structuredClone(sample),checkId:o.checkId}));
  const finished={...fresh,status:'evidence_ready',resultRef:'injected-review-only'};
  const assess=async(p=finished,rows=checks)=>assessRosterComparisonDecisionPreflightV1({state,work,preflight:p,
    readArtifact:ref=>ref==='injected-review-only'?{value:{checks:rows}}:readArtifact(ref)});
  assert.equal((await assess()).status,'accepted','Complete synthetic coverage only; not semantic proof');
  for(const id of grounding.obligations.map(o=>o.checkId)){
    assert.equal((await assess(finished,checks.filter(c=>c.checkId!==id))).status,'review_required');
    assert.equal((await assess(finished,checks.map(c=>c.checkId===id?{...c,verdict:'contradicted'}:c))).status,'review_required');
  }
  assert.equal((await assess(finished,[...checks,checks.at(-1)])).status,'review_required');
  const stale=structuredClone(finished);stale.inputs.comparisonGrounding.value.claims[0].quote='silently fixed';
  assert.equal((await assess(stale)).status,'grounding_review_required');
  const rebind=structuredClone(finished);rebind.inputs.comparisonGrounding.value.ownerRequest.decisionToEnable='another choice';
  assert.equal((await assess(rebind)).status,'grounding_review_required');
  report.checks.push('shared constructor/admission reject missing, duplicate, contradicted or rebound claim/owner checks; full synthetic coverage accepted only as routing proof');
  const repair=await rosterComparisonPreflightContractRepairV1({work:preflight,readArtifact});
  assert.equal(repair.engineeringChangeId,'comparison-mechanism-grounding-v1');
  const currentRequest=structuredClone(await readArtifact(preflight.operationState.calls.at(-1).requestRef));
  currentRequest.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.comparisonGrounding={source:'literal',value:grounding};
  const repaired={...preflight,comparisonPreflightContractRepairOf:preflight.id,controlledRecovery:repair};
  assert.equal(await rosterComparisonPreflightContractRepairV1({work:repaired,
    readArtifact:ref=>ref===preflight.operationState.calls.at(-1).requestRef?currentRequest:readArtifact(ref)}),null);
  report.checks.push('one old host-contract review repair allowed; corrected-contract failure cannot create another repair');
}
