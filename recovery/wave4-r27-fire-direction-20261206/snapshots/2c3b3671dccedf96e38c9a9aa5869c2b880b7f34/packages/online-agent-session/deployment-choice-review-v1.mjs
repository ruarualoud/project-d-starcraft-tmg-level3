export const DEPLOYMENT_CHOICE_REVIEW_V1 = 'deployment_choice_review_v1';

export const deploymentChoiceQuestions = Object.freeze({
  goalAndTiming: 'What board result are you seeking, for whom or where, and by when?',
  opponentChange: 'Which observed opponent change affects the choice between the deployments, and how? If it leaves their ordering unchanged, explain why. If none is known, say so.',
  measuredDifference: 'Compare two available reserve units at witnessed placements when available. Give a distinguishing observation for each, or state what is unmeasured.',
  tradeoff: 'Compare what the preferred deployment gains and gives up against the other deployment. Identify its relevant additional cost, if any. State whether the payoff is established, conditional or unresolved. If you select Pass, also explain that choice.',
  switchCondition: 'Which observable change would favor the other option, and why? Acknowledge an unresolved tie when the evidence does not distinguish them.',
});

export function isReserveUnitChoice(input) {
  if (input.roomProjection?.state?.phase !== 'movement') return false;
  const space = input.spatialActionSpace;
  const domains = space?.parameterDomains || [];
  return domains.every(d => d.actionType === 'deploy')
    && (space?.finiteActions || []).every(f => f.action?.actionType === 'pass')
    && new Set(domains.map(d => d.pieceId).filter(Boolean)).size >= 2;
}

export function readDeploymentChoiceReview(raw, error) {
  const review = raw?.deploymentChoiceReview;
  if (!review || !Object.keys(deploymentChoiceQuestions).every(key =>
    typeof review[key] === 'string' && review[key].trim() && review[key].length <= 1400)) {
    throw error('PLANNER_DEPLOYMENT_CHOICE_REVIEW_INCOMPLETE',
      'Answer each deploymentChoiceReview field. Unknown effects may be recorded explicitly.');
  }
  return Object.fromEntries(Object.keys(deploymentChoiceQuestions).map(key => [key, review[key]]));
}
