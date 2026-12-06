// Real saved v6 design + explicitly synthetic observations. Engineering only:
// these numbers are NOT gameplay measurements and never enter original runs.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {compareRosterMeasuredObservationsV1,projectRosterMeasuredDecisionEvaluationV2} from '../packages/roster-strategist/roster-measured-comparison-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
export async function decisionVersionFixture(){
 const request=JSON.parse(await fs.readFile(root+'/build/slice272-provider-convergence-e158-zB9Dje/kimi/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/6b05e6508ccdbe2e9740902dbf466905cf4e67c8233a9084ee4c397245cbb7cd.json','utf8'));
 const test=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.comparisonPurpose.value.decisionTest;
 assert.equal(test.version,6);
 const binding={schema:'roster_comparison_observation_binding_v1',purposeSource:{artifactRef:'OFFLINE_E171_SYNTHETIC_DESIGN'},decisionTest:structuredClone(test),
  sceneRequirementsContractVersion:1,sceneRequirementsByArm:{current:{relationshipConstraints:null},alternative:{relationshipConstraints:null}}};
 const source=(arm,value)=>({source:'literal',resultRef:'OFFLINE_E171_'+arm,value:{operation:'spatial',status:'completed',
  experimentOrigin:{comparisonBinding:{...structuredClone(binding),arm,role:'observation_candidate'}},
  receipt:{resultStatus:'ok',queryKind:'ranged_activation_probability',queryReceipt:{queryKind:'ranged_activation_probability',status:'advisory_estimate',
   result:{schema:'starcraft_tmg_ranged_activation_probability_v1',status:'complete',pieceId:test.comparisonRule.subjectsByArm[arm].attackerUnitId,
    policy:{steps:[{profileKey:'OFFLINE_SYNTHETIC_NOT_GAME_PROFILE',parameters:{targetUnitId:test.comparisonRule.subjectsByArm[arm].targetUnitId}}]},
    estimates:{supplyLost:{mean:value,standardError:0}},distribution:{requestedSamples:1,completedSamples:1},samples:[{status:'complete'}],failures:[],scope:{engineeringInjection:true}}}}}});
 const sources={left:source('current',1),right:source('alternative',2)};
 const spec={metric:'expectedActivationSupplyLoss',operator:'greater_than',minimumDifference:0.5,
  left:{fromEvidenceNumber:1,...test.comparisonRule.subjectsByArm.current},right:{fromEvidenceNumber:2,...test.comparisonRule.subjectsByArm.alternative}};
 return {binding,sources,spec};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const out=await fs.mkdtemp(root+'/build/slice272-decision-version-e171-'),report={out,checks:[],realProviderCalls:0,nativeQueries:0,syntheticArithmeticOnly:true};
 try{
  const fixture=await decisionVersionFixture(),receipt=compareRosterMeasuredObservationsV1(fixture);
  const result=projectRosterMeasuredDecisionEvaluationV2({...fixture,receipt});report.reproduction=result;
  assert.equal(result.status,'classified','Valid current v6 contract must not be dropped as no_executable_decision_test');
  assert.equal(result.branch,'supports');assert.equal(result.directionalDifference,1);assert.equal(result.strategyApproved,false);
  assert.deepEqual(result.declaredConsequence,fixture.binding.decisionTest.decisionPolicy.outcomes.supports);
  report.checks.push('v6-uses-compiled-direction-and-author-policy');
  for(const [current,alternative,branch]of [[2,1,'refutes'],[1,1.5,'no_material_difference']]){
   const values=structuredClone(fixture);values.sources.left.value.receipt.queryReceipt.result.estimates.supplyLost.mean=current;values.sources.right.value.receipt.queryReceipt.result.estimates.supplyLost.mean=alternative;
   const evaluated=projectRosterMeasuredDecisionEvaluationV2({...values,receipt:compareRosterMeasuredObservationsV1(values)});assert.equal(evaluated.branch,branch);
  }
  const bad=structuredClone(fixture);bad.sources.right.value.experimentOrigin.comparisonBinding.purposeSource.artifactRef='OTHER_DESIGN';
  assert.equal(projectRosterMeasuredDecisionEvaluationV2({...bad,receipt}).reason,'observation_arm_or_design_not_bound');
  const unmeasured=structuredClone(fixture);unmeasured.sources.right.value.receipt.resultStatus='unknown';
  assert.equal(projectRosterMeasuredDecisionEvaluationV2({...unmeasured,receipt:compareRosterMeasuredObservationsV1(unmeasured)}).status,'not_evaluated');
  const future=structuredClone(fixture);future.binding.decisionTest.version=99;assert.equal(projectRosterMeasuredDecisionEvaluationV2({...future,receipt}).status,'not_evaluated');
  report.checks.push('reverse-tie-unknown-wrong-source-and-unknown-version');report.status='passed';
 }catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;}
 await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}
