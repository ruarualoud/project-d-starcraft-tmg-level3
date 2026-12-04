import assert from 'node:assert/strict';
import {deploymentPairOptions, projectDeploymentPairSubmission} from
  '../packages/online-agent-session/deployment-pair-submission-v2.mjs';

const table = {
  observation:{kind:'target_reachability', observedFactRef:'scoped-roll',
    scope:'Same target, all other models stationary, fixed roll.',
    outcomes:[{actionHash:'layout-a',status:'reachable'},{actionHash:'layout-b',status:'unreachable'}]},
  placements:[['a',3,0],['b',2,1]].map(([id,modelCount,remainingSupply]) => ({
    unitId:id, unitName:id, candidateId:'candidate-'+id, actionHash:'layout-'+id, modelCount,remainingSupply,
    facts:['models_deployed','remaining_supply','deployment_cost','opponent_contact','checked_placement']
      .map(kind => ({kind,factRef:id+'-'+kind})),
  })),
};
const error = (code,detail) => Object.assign(Error(detail),{code});
for (const placements of [table.placements,[...table.placements].reverse()]) {
  const facts = {...table,placements};
  const options = deploymentPairOptions(facts);
  const input = {firstDeploymentFacts:facts,deploymentPair:options,singleDeploymentSelection:true};
  const submit = raw => projectDeploymentPairSubmission(raw,input,error);
  for (const option of options) {
    const other = options.find(entry => entry !== option);
    const benefits = row => row.status === 'reachable' ? 'field_more_models' : 'deny_tested_contact';
    const decision = {choice:option.placement,selectedContact:option.status,alternativeContact:other.status,
      priority:benefits(option),counterweight:benefits(other)};
    const raw = {assessment:{},publicPlanSummary:{},deploymentDecision:decision};
    const projected = submit(raw);
    assert.equal(projected.recommendedCandidateId,option.candidateId);
    assert.deepEqual(projected.candidateComparisons.map(c => c.candidateId),[option.candidateId,other.candidateId]);
    assert.equal(projected.assessment.continuitySummary,projected.publicPlanSummary.deploymentTradeoff);
    assert.throws(() => submit({...raw,assessment:{continuitySummary:'Only this unit has a verified placement.'}}),
      {code:'PLANNER_DEPLOYMENT_DUPLICATE_RATIONALE'});
    assert.throws(() => submit({...raw,deploymentDecision:{...decision,choice:option.candidateId}}),
      {code:'PLANNER_DEPLOYMENT_PAIR_BRANCH_MISMATCH'});
    assert.throws(() => submit({...raw,deploymentDecision:{...decision,selectedContact:'not_checked'}}),
      {code:'PLANNER_DEPLOYMENT_CONTACT_MISMATCH'});
    assert.throws(() => submit({...raw,deploymentDecision:{...decision,priority:benefits(other)}}),
      {code:'PLANNER_DEPLOYMENT_BENEFIT_NOT_BOUND'});
  }
}
assert.equal(deploymentPairOptions({...table,observation:{kind:'not_checked'}}),null);
console.log('measured deployment choices, scoped contact, rationale and order verified');

const {expandRefereeDeployment} = await import('../packages/online-agent-session/referee-deployment-facts-v4.mjs');
const deploymentPair = deploymentPairOptions(table);
const refereeInput = {deploymentPair,firstDeploymentFacts:table,roomProjection:{state:{phase:'movement'}}};
for (const option of deploymentPair) {
  const competing = deploymentPair.find(r => r !== option);
  const preference = row => row.status === 'reachable' ? 'field_more_models' : 'deny_tested_contact';
  const submission = {plan:{currentGoal:'Deploy this unit.'},assessment:{verdict:'continue',health:'sound'},
    deploymentDecision:{choice:option.placement,priority:preference(option),counterweight:preference(competing)}};
  const expanded = expandRefereeDeployment(submission,refereeInput,error);
  assert.equal(expanded.deploymentDecision.selectedContact,option.status);
  assert.equal(expanded.deploymentDecision.alternativeContact,competing.status);
  assert.deepEqual(expanded.assessment.changedAssumptions,[]);
  assert.equal(expanded.lifecycleAssessment.successorEvidenceRef,null);
  for (const field of ['changedAssumptions','unresolvedRisks']) {
    assert.throws(()=>expandRefereeDeployment({...submission,assessment:{...submission.assessment,[field]:['No alternative current legal action exists.']}},refereeInput,error),
      {code:'PLANNER_DEPLOYMENT_REFEREE_FIELDS'});
  }
  assert.throws(()=>expandRefereeDeployment({...submission,plan:{currentGoal:'No alternative current legal action exists.'}},refereeInput,error),
    {code:'PLANNER_DEPLOYMENT_MENU_CONTRADICTION'});
}
console.log('referee-owned contact, assumptions and successor verified');
