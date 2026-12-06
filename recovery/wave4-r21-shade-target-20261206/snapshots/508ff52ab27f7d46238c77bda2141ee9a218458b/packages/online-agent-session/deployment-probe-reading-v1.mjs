import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';

export const deploymentEffectOutcomes = [
  'both_reach_layouts_differ', 'both_tested_paths_over_budget',
  'only_A_reaches_target', 'only_B_reaches_target',
];
export const perspectiveEffectOutcomes = ['opponent_can_engage_our_target_only_after_A',
  'opponent_can_engage_our_target_only_after_B','opponent_can_engage_our_target_after_both',
  'opponent_cannot_engage_our_target_after_either'];
export const isDeploymentReachProbe = value => ['deployment_reachability_v1','deployment_reachability_v2'].includes(value?.version);

function layoutFinding(probe, rows) {
  const cases = rows.map(row => probe.testedOutcomes?.filter(test => test.deployedUnit === row.unitId) ?? []);
  if (cases.some(group => !group.length || group.some(test => typeof test.fullChargeAccepted !== 'boolean'))) return null;
  const layouts = cases[0].map(test => test.chargeLayout);
  if (new Set(layouts).size !== layouts.length || cases[1].length !== layouts.length
    || layouts.some(id => cases[1].filter(test => test.chargeLayout === id).length !== 1)) return null;
  if (cases.flat().every(test => !test.fullChargeAccepted && test.rejection === 'SELECTED_SPATIAL_PATH_EXCEEDS_SPEED:charge')) {
    return 'both_tested_paths_over_budget';
  }
  if (cases.every(group => group.some(test => test.fullChargeAccepted))
    && cases[0].some(test => cases[1].find(t => t.chargeLayout === test.chargeLayout).fullChargeAccepted !== test.fullChargeAccepted)) {
    return 'both_reach_layouts_differ';
  }
  return null;
}

// This adapter receives the verified retained prompt in the legacy audit only.
export function readHistoricalLayoutFinding(probe, rows) {
  return rows?.length === 2 && probe?.declaredTarget ? layoutFinding(probe, rows) : null;
}

export function currentDeploymentProbe(probe, rows, authority, observation = null) {
  if (!isDeploymentReachProbe(probe) || !rows || rows.length !== 2) return null;
  const {evidenceRef, ...body} = probe;
  if (hash(body) !== evidenceRef || !['roomId','seatKey','stateHash','stateRevision','matchBindingHash'].every(
    key => authority[key] != null && body.authority?.[key] === authority[key])) return null;
  if (body.kind === 'tested_layouts') {
    if (!rows.every((row,i) => body.placements?.[i]?.actionHash === row.actionHash
      && body.placements[i].unitId === row.unitId) || !body.declaredTarget || !body.attacker) return null;
    const finding = layoutFinding(body, rows);
    return finding ? {evidenceRef, finding, observation:body} : null;
  }
  if (body.kind !== 'target_reachability') return null;
  if (body.outcomes?.length !== 2 || !body.attacker || !body.target || !body.targetModel
    || !Number.isInteger(body.roll) || !Number.isInteger(body.distanceBudgetMilliInches)) return null;
  for (const [i, row] of rows.entries()) {
    const outcome = body.outcomes[i];
    if (!outcome || outcome.actionHash !== row.actionHash || outcome.unitId !== row.unitId || outcome.ref !== row.ref
      || !/^[a-f0-9]{64}$/.test(outcome.certificateHash)) return null;
    if (outcome.status === 'reachable' ? outcome.completeFormationApplied !== true
      : outcome.status !== 'unreachable' || !Number.isInteger(outcome.possibleLeaders) || outcome.possibleLeaders < 1
        || outcome.excludedLeaders !== outcome.possibleLeaders || outcome.completeTargetEndpointCover !== true) return null;
  }
  const reachable = body.outcomes.filter(outcome => outcome.status === 'reachable');
  if (body.version === 'deployment_reachability_v2') {
    const attacker = observation?.units?.find(unit => unit.unitId === body.attacker);
    const target = observation?.units?.find(unit => unit.unitId === body.target);
    if (observation?.stateHash !== authority.stateHash || attacker?.sideRelation !== 'opponent'
      || target?.sideRelation !== 'own' || target.sideKey !== authority.seatKey) return null;
    const roles = {chargeActor:{unitId:attacker.unitId,name:attacker.unitName,side:attacker.sideKey},
      chargeTarget:{unitId:target.unitId,name:target.unitName,side:target.sideKey}};
    const displayRows = body.outcomes.map((outcome,i) => ({ref:outcome.ref, deployedUnit:rows[i].unitName,
      deploymentLegal:true, opponentCanEngageOurTarget:outcome.status === 'reachable'}));
    let finding = 'opponent_cannot_engage_our_target_after_either';
    if (reachable.length === 1) finding = 'opponent_can_engage_our_target_only_after_' + reachable[0].ref;
    if (reachable.length === 2) finding = 'opponent_can_engage_our_target_after_both';
    return {evidenceRef,roles,displayRows,finding,observation:body};
  }
  if (reachable.length !== 1) return null;
  return {evidenceRef, finding:'only_' + reachable[0].ref + '_reaches_target', observation:body};
}

const budgetWords = /(?:over.{0,12}(?:budget|range|reach)|exceed.{0,20}(?:move|speed|budget|reach|distance|range|11)|too far|out of (?:charge|movement) range|too (?:long|short) to (?:reach|charge)|(?:path|charge|route).{0,25}(?:out of range|beyond)|超距|超出.{0,10}(?:距离|范围|预算)|够不到|冲锋距离不足)/iu;
const strongerScreen = /(?:stronger|better|superior|tighter|more effective|improved|greater|enhanced).{0,24}(?:lane (?:lock|control|denial)|screen(?:ing)?|route denial)|(?:封路|拦截|阻挡|封锁).{0,6}(?:更强|更有效|更好)|(?:更强|更有效|更好).{0,6}(?:封路|拦截|封锁)/iu;
const qualified = /\b(?:if|might|could|may|unproven|unverified|no evidence|cannot|not|whether)\b|如果|可能|尚未|未证实|不能|无法|并非/iu;
const formationScope = /(?:this|one|tested|specific|following|follower).{0,22}(?:layout|formation)|(?:队形|阵型)\s*[一二12]|(?:一套|这一|该|特定).{0,6}(?:队形|阵型)/iu;

export function auditLegacyDeploymentReview(review, finding) {
  if (!review || !finding) return [];
  const issues = [];
  const observed = [review.opponentEffect, review.marginalPayoff].filter(Boolean).join(' ');
  if (finding === 'both_tested_paths_over_budget' && !budgetWords.test(observed)) {
    issues.push({code:'TESTED_PATH_OVER_BUDGET_OMITTED', observed:finding, field:'opponentEffect'});
  }
  if (finding === 'both_reach_layouts_differ') {
    for (const field of ['marginalPayoff','opponentEffect']) {
      const claim = String(review[field] || '').split(/[.;；。]|\s+but\s+/iu).find(clause =>
        strongerScreen.test(clause) && !qualified.test(clause) && !formationScope.test(clause));
      if (claim) issues.push({code:'RELATIVE_LANE_DENIAL_UNSUPPORTED', observed:finding, field, claim:claim.trim()});
    }
  }
  return issues;
}

export function verifyDeploymentProbeReading(review, probe, error) {
  if (probe.roles) {
    const exclusivePlacement = /\b(?:only|sole)\s+(?:(?:exact|currently|current|legal|verified|top[- ]entry|valid|reserve|deployment|checked)\s+){0,8}(?:placement|deploy(?:ment)?(?:\s+option)?)\b|唯一.{0,12}(?:合法部署|合法落点)/iu;
    const clauses = [review.opponentEffect,review.marginalPayoff].join('. ').split(/[.;；。]|\s+but\s+/iu);
    const falseClaim = clauses.find(clause => exclusivePlacement.test(clause) && !qualified.test(clause));
    if (falseClaim) throw error('PLANNER_DEPLOYMENT_LEGALITY_CONFLATED_WITH_CHARGE',
      'Both deployments passed the current referee preview. The differing verdict concerns the opponent charging our target.');
    const selected = probe.displayRows.find(row => row.ref === review.selectedRow);
    const exposure = selected ? (selected.opponentCanEngageOurTarget ? 'opponent_can_engage' : 'opponent_cannot_engage') : 'untested';
    if (review.chargeActorId !== probe.roles.chargeActor.unitId || review.chargeTargetId !== probe.roles.chargeTarget.unitId)
      throw error('PLANNER_DEPLOYMENT_CHARGE_ROLES_MISMATCH','Identify the charging unit and its target from the seat-visible probe.');
    if (review.selectedExposure !== exposure) throw error('PLANNER_DEPLOYMENT_SELECTED_EXPOSURE_MISMATCH',
      'Read the opponent charge result after the selected deployment, separately from deployment legality.');
  }
  const issues = auditLegacyDeploymentReview(review, probe.finding);
  const issue = issues.find(item => item.code === 'RELATIVE_LANE_DENIAL_UNSUPPORTED'
    || review.observedEffect !== probe.finding);
  if (issue) throw error('PLANNER_DEPLOYMENT_' + issue.code, issue.claim || issue.observed);
  if (review.evidenceRef !== probe.evidenceRef) throw error('PLANNER_DEPLOYMENT_EVIDENCE_REF_MISMATCH','Use the current placement comparison receipt.');
  if (review.observedEffect !== probe.finding) throw error('PLANNER_DEPLOYMENT_OBSERVED_EFFECT_MISMATCH','Read the conditional result for both placements. Either deployment can still be chosen.');
  if (!['deny_this_contact','allow_this_contact','other_priority','unresolved'].includes(review.choiceBasis))
    throw error('PLANNER_DEPLOYMENT_CHOICE_BASIS_REQUIRED','State how the tested result relates to the selected placement.');
  if (['deny_this_contact','allow_this_contact'].includes(review.choiceBasis)) {
    const selected = probe.observation.outcomes?.find(row => row.ref === review.selectedRow);
    const expected = review.choiceBasis === 'deny_this_contact' ? 'unreachable' : 'reachable';
    if (probe.observation.kind !== 'target_reachability' || selected?.status !== expected)
      throw error('PLANNER_DEPLOYMENT_CHOICE_EFFECT_UNPROVED','The selected row needs a target-level witness for this use of the evidence.');
  }
  return {evidenceRef:review.evidenceRef, observedEffect:review.observedEffect, choiceBasis:review.choiceBasis,
    ...(probe.roles ? {chargeActorId:review.chargeActorId,chargeTargetId:review.chargeTargetId,selectedExposure:review.selectedExposure} : {})};
}
