// Reproduce the actual B design's missing result -> strategic-choice contract.
// Only immutable production inputs are read; injected design/reviews stay in memory.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {assessRosterComparisonDesignSubmissionV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
import * as purposeModule from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const out=await fs.mkdtemp(path.join(root,'build/slice272-decision-test-contract-c12-'));
const bytes=await fs.readFile(path.join(base,'workflow.json'),'utf8'),state=JSON.parse(bytes);
const readArtifact=ref=>fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const work=state.work.findLast(w=>w.strategyComparisonDesignCycleId&&w.resultRef);
const original=await readArtifact(work.resultRef),purpose=purposeModule.rosterComparisonPurposeFromProposalV1(original);
const report={status:'running',sourceDesign:work.resultRef,checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const rejected=await assessRosterComparisonDesignSubmissionV1({state,work,purpose,readArtifact});
  assert.equal(rejected.status,'decision_contract_invalid','Actual B design is admitted without an explicit result-to-decision contract');
  assert.ok(rejected.decisionErrors.some(e=>e.code==='comparison_decision_test_required'));
  assert.deepEqual(purposeModule.rosterComparisonPurposeFromProposalV1(original),purpose,'Old evidence stays readable, not silently upgraded');
  report.checks.push('actual B missing decision contract rejected before method execution; original remains readable');
  // This is a schema/control fixture, NOT an approved game strategy or model output.
  const revised=structuredClone(purpose);
  revised.decisionTest={version:1,hypothesis:'The alternative improves the declared single-attack survival endpoint.',
    decisionTarget:'roster',decisionSubject:'marauder-1 upgrade choice',
    scenarioRelevance:'Controlled contract fixture only; strategic relevance still requires independent review.',
    controlledConditions:['Same declared participants and attack inputs'],changedFactor:'One upgrade choice',
    measurements:[{id:'survival',toolOperation:'probability',observable:'expectedCasualties',
      endpoint:'After the declared single attack',criterion:'Compare the saved candidate and reference point estimates; no population claim.'}],
    outcomes:{supports:{finding:'Candidate has lower expected casualties',choiceEffect:'prefer_alternative',consequence:'Use this conditional durability benefit in the upgrade comparison.'},
      refutes:{finding:'Candidate has higher expected casualties',choiceEffect:'prefer_current',consequence:'Reject the alternative on this survival criterion.'},
      no_material_difference:{finding:'The declared estimates are equal',choiceEffect:'discard_rationale',consequence:'Remove survival advantage as a differentiator for this scene.'}},
    claimBoundary:'Only the declared single-attack survival comparison; not range utility or a whole-game winner.'};
  assert.equal((await assessRosterComparisonDesignSubmissionV1({state,work,purpose:revised,readArtifact})).status,'matched');
  const noEffect=structuredClone(revised);noEffect.decisionTest.outcomes.refutes=structuredClone(noEffect.decisionTest.outcomes.supports);
  noEffect.decisionTest.outcomes.no_material_difference=structuredClone(noEffect.decisionTest.outcomes.supports);
  assert.equal((await assessRosterComparisonDesignSubmissionV1({state,work,purpose:noEffect,readArtifact})).status,'decision_contract_invalid');
  const missingBranch=structuredClone(revised);delete missingBranch.decisionTest.outcomes.refutes;
  assert.equal((await assessRosterComparisonDesignSubmissionV1({state,work,purpose:missingBranch,readArtifact})).status,'decision_contract_invalid');
  const unmeasurable=structuredClone(revised);unmeasurable.decisionTest.measurements=[];
  assert.equal((await assessRosterComparisonDesignSubmissionV1({state,work,purpose:unmeasurable,readArtifact})).status,'decision_contract_invalid');
  report.checks.push('valid structured contract reaches real participant check; identical consequences, missing branch and missing measurement rejected');
  const contract=purposeModule.rosterComparisonDecisionContractV1({purpose:revised,designResultRef:work.resultRef});
  assert.equal(contract.strategyImprovementProven,false);assert.equal(contract.designResultRef,work.resultRef);
  const inputs={comparisonPurpose:{status:'read',artifactRef:work.resultRef,value:{value:{proposals:[{comparisonPurpose:revised}]}}},
    comparisonDecisionContract:{source:'literal',value:contract}};
  const projected=purposeModule.rosterComparisonValidityContractV1({role:'roster_workflow_final_review',inputs});
  assert.deepEqual(projected.decisionTest,contract.decisionTest);
  assert.equal(projected.postReviewMayAddSuccessCriteria,false);
  assert.equal(projected.inconclusiveCountsAsComparisonSuccess,false);
  assert.equal(projected.stage,'contract_bound_result_review');
  report.checks.push('post-review consumes exact same decision table; inconclusive is not successful comparison or strategy improvement');
  const {assessRosterComparisonDecisionPreflightV1}=purposeModule;
  const memory=new Map([[work.resultRef,{kind:'proposal',value:{proposals:[{comparisonPurpose:revised}]}}]]);
  const preflight={id:'injected-preflight',status:'evidence_ready',bindings:work.bindings,
    strategyComparisonDesignReviewCycleId:work.strategyComparisonDesignCycleId,comparisonPurposeResultRef:work.resultRef,
    inputs:{comparisonDecisionContract:{source:'literal',value:contract}},resultRef:'injected-review'};
  const checks=purposeModule.ROSTER_COMPARISON_PREFLIGHT_OBLIGATIONS_V1.map(o=>({checkId:o.checkId,verdict:'supported',
    requiredData:[],dataQuestions:[],evidenceRefs:[{id:'actual-purpose',artifactRef:work.resultRef}]}));
  memory.set(preflight.resultRef,{value:{checks}});
  const get=async ref=>memory.has(ref)?memory.get(ref):readArtifact(ref);
  assert.equal((await assessRosterComparisonDecisionPreflightV1({state,work,preflight,readArtifact:get})).status,'accepted');
  checks.find(c=>c.checkId==='decision_value').verdict='requires_revision';
  assert.equal((await assessRosterComparisonDecisionPreflightV1({state,work,preflight,readArtifact:get})).status,'review_required');
  checks.find(c=>c.checkId==='decision_value').verdict='supported';
  preflight.inputs.comparisonDecisionContract.value.decisionTest.hypothesis='Different question';
  assert.equal((await assessRosterComparisonDecisionPreflightV1({state,work,preflight,readArtifact:get})).status,'contract_mismatch');
  report.checks.push('the same entry gate rejects a failed decision-value review and any replaced design table');
  assert.equal(await fs.readFile(path.join(base,'workflow.json'),'utf8'),bytes);
  assert.deepEqual(await readArtifact(work.resultRef),original);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
