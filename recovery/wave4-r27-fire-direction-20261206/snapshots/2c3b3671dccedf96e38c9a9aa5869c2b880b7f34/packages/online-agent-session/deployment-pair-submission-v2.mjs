import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';

export const deploymentPairVersion = 'deployment_first_plan_comparison_v2';
export const singleDeploymentSelectionVersion = 'deployment_first_plan_selection_v3';

export function deploymentPairOptions(table) {
  const observation = table?.observation;
  if (observation?.kind !== 'target_reachability' || table.placements?.length !== 2 || observation.outcomes?.length !== 2
      || !observation.outcomes.every(outcome => ['reachable','unreachable'].includes(outcome?.status))) return null;
  const placements = new Set(table.placements.map(row => row.actionHash));
  if (placements.size !== 2 || new Set(observation.outcomes.map(outcome => outcome.actionHash)).size !== 2
      || !observation.outcomes.every(outcome => placements.has(outcome.actionHash))) return null;
  return table.placements.map((row, i) => {
    const other = table.placements[1 - i];
    const status = observation.outcomes.find(o => o.actionHash === row.actionHash).status;
    // These are directions of measured differences, never a score for a candidate.
    const benefits = {};
    if (row.modelCount > other.modelCount) benefits.field_more_models = 'models_deployed';
    if (row.remainingSupply > other.remainingSupply) benefits.retain_more_supply = 'remaining_supply';
    if (status === 'unreachable' && observation.outcomes.some(outcome => outcome.status === 'reachable')) benefits.deny_tested_contact = 'opponent_contact';
    benefits.prefer_unit_for_plan = 'checked_placement';
    const binding = hash({placement:row.actionHash, observation:observation.observedFactRef});
    return {candidateId:row.candidateId, unitName:row.unitName, unitId:row.unitId,
      placement:row.unitId + '@' + binding.slice(0,16), status, benefits};
  });
}

const enumField = (values, description) => ({type:'string', enum:values, description});
const simpleObject = properties => ({type:'object', properties, required:Object.keys(properties),
  additionalProperties:false});

// Ordinary choices still own their original plan summaries. Paired deployments
// render the immediate decision reason once from the model's validated choices.
function rationaleSlots(hasReview) {
  return [['assessment','continuitySummary'],['publicPlanSummary','purpose'],
    ...(hasReview ? [['decisionChangeReview','reason']] : [])];
}

export function deploymentPairSubmissionSchema(schema, options, singleSelection) {
  const props = schema.properties;
  const outside = {mode:enumField(['other_candidate'],'Another current candidate, including Pass.')};
  // Move the ordinary evidence fields intact to the outside-pair branch. In the
  // measured branch there is exactly one place to report observations and tradeoffs.
  for (const [parent,names] of [[props.assessment,['evidenceFor','evidenceAgainst']],
    [props.publicPlanSummary,['visibleFacts','calculations']], [schema,['candidateComparisons','informationNeeds']]]) {
    for (const name of names) {
      outside[name] = parent.properties[name];
      delete parent.properties[name];
    }
    parent.required = Object.keys(parent.properties);
  }
  delete props.deploymentChoiceReview;
  const priorities = [...new Set(options.flatMap(row => Object.keys(row.benefits)))];
  const contact = enumField(['reachable','unreachable','not_checked'],
    'Can the named opponent reach the named friendly model under the tested conditions?');
  const readings = {selectedContact:contact, alternativeContact:contact};
  if (singleSelection) {
    const others = props.recommendedCandidateId.enum.filter(id => !options.some(option => option.candidateId === id));
    delete props.recommendedCandidateId;
    delete outside.mode;
    for (const [owner,key] of rationaleSlots(Boolean(props.decisionChangeReview))) {
      outside[key] = props[owner].properties[key];
      delete props[owner].properties[key];
      props[owner].required = Object.keys(props[owner].properties);
    }
    const choices = options.map((row,i) => simpleObject({
      choice:enumField([row.placement],'Select this measured placement.'), ...readings,
      priority:enumField(Object.keys(row.benefits),'Benefit you prioritize for this placement.'),
      counterweight:enumField(Object.keys(options[1-i].benefits),'Competing benefit you weighed for the other placement.'),
    }));
    if (others.length) choices.push(simpleObject({
      choice:enumField(others,'Select a different current candidate.'), ...outside,
    }));
    props.deploymentDecision = {anyOf:choices};
  } else {
    props.deploymentDecision = {anyOf:[simpleObject({
      mode:enumField(['compare_placements'],'Choose one of the two measured placements.'),
      placement:enumField(options.map(row => row.placement),'Use the entry for the selected candidate.'),
      ...readings,
      priority:enumField(priorities,'Benefit you prioritize for the selected placement.'),
      counterweight:enumField(priorities,'Competing benefit of the other placement.'),
    }), simpleObject(outside)]};
  }
  schema.required = Object.keys(props);
  return schema;
}

const commonFields = ['evidenceFor','evidenceAgainst','visibleFacts','calculations','candidateComparisons','informationNeeds'];
const pairedFields = ['placement','selectedContact','alternativeContact','priority','counterweight'];

export function projectDeploymentPairSubmission(raw, input, error) {
  const options = input.deploymentPair;
  let decision = raw.deploymentDecision;
  const table = input.firstDeploymentFacts;
  const fail = (code,message) => { throw error('PLANNER_DEPLOYMENT_' + code, message); };
  if (!decision || typeof decision !== 'object' || Array.isArray(decision))
    fail('PAIR_DECISION_REQUIRED','Use deploymentDecision for this measured pair or another current candidate.');
  if (input.singleDeploymentSelection) {
    if (Object.hasOwn(raw,'recommendedCandidateId') || Object.hasOwn(raw,'actionSelection') ||
        Object.hasOwn(decision,'mode') || Object.hasOwn(decision,'placement'))
      fail('DUPLICATE_SELECTION','Select the candidate once, in deploymentDecision.choice.');
    const {choice,...evidence} = decision;
    if (typeof choice !== 'string' || !choice) fail('SELECTION_REQUIRED','Select a current placement or another legal candidate.');
    const placement = options.find(o => o.placement === choice);
    if (!placement && options.some(o => o.candidateId === choice))
      fail('PAIR_BRANCH_MISMATCH','Use the measured placement entry for this candidate.');
    raw = {...raw,recommendedCandidateId:placement?.candidateId ?? choice};
    decision = placement ? {...evidence,mode:'compare_placements',placement:choice} : {...evidence,mode:'other_candidate'};
  }
  const selected = options.find(option => option.candidateId === raw.recommendedCandidateId);
  const rationale = input.singleDeploymentSelection ? rationaleSlots(input.decisionChangeReview?.mode === 'full') : [];
  const keys = selected ? pairedFields : [...commonFields,...rationale.map(([,key]) => key)];
  if (Object.keys(decision).length !== keys.length + 1 || !keys.every(k => Object.hasOwn(decision,k)) ||
      decision.mode !== (selected ? 'compare_placements' : 'other_candidate'))
    fail('PAIR_BRANCH_MISMATCH','Use the measured pair for either listed candidate. Other candidates use the ordinary evidence fields.');
  if (rationale.some(([owner,key]) => Object.hasOwn(raw,key) || Object.hasOwn(raw[owner] ?? {},key)))
    fail('DUPLICATE_RATIONALE','The immediate deployment rationale is rendered from the selected priority and counterweight.');
  if (!raw.assessment || !raw.publicPlanSummary ||
      ['deploymentChoiceReview',...commonFields].some(k => Object.hasOwn(raw,k)) ||
      ['evidenceFor','evidenceAgainst'].some(k => Object.hasOwn(raw.assessment,k)) ||
      ['visibleFacts','calculations','deploymentTradeoff'].some(k => Object.hasOwn(raw.publicPlanSummary,k)))
    fail('DUPLICATE_EVIDENCE','Supply deployment evidence only through deploymentDecision.');
  const result = structuredClone(raw);
  delete result.deploymentDecision;
  const observed = table.observation.observedFactRef;
  if (!selected) {
    result.deploymentChoiceReview = {placementRef:'outside_pair',observedFactRef:observed,
      priorityFactRef:'outside_pair',alternativeFactRef:'outside_pair'};
    for (const k of ['evidenceFor','evidenceAgainst']) result.assessment[k] = decision[k];
    for (const k of ['visibleFacts','calculations']) result.publicPlanSummary[k] = decision[k];
    for (const k of ['candidateComparisons','informationNeeds']) result[k] = decision[k];
    for (const [owner,key] of rationale) {
      if (!result[owner] || typeof decision[key] !== 'string' || !decision[key].trim())
        fail('OUTSIDE_REASON_REQUIRED','Supply the original planning reason for the other candidate.');
      result[owner][key] = decision[key];
    }
    return result;
  }
  const alternative = options.find(option => option !== selected);
  if (selected.placement !== decision.placement)
    fail('PLACEMENT_MISMATCH','Use the placement bound to this candidate and observation.');
  if (selected.status !== decision.selectedContact || alternative.status !== decision.alternativeContact)
    fail('CONTACT_MISMATCH','Read the scoped contact result separately for the selected and alternative placements.');
  const pair = [selected,alternative].map((option,i) => {
    const row = table.placements.find(r => r.candidateId === option.candidateId);
    const preference = i === 0 ? decision.priority : decision.counterweight;
    if (!Object.hasOwn(option.benefits,preference))
      fail('BENEFIT_NOT_BOUND','Choose a supported benefit of each placement, or state a preference for the unit in your plan.');
    const fact = row.facts.find(f => f.kind === option.benefits[preference]);
    return {row,preference,fact};
  });
  const [chosen,other] = pair;
  const benefitNames = {field_more_models:'fielding more models', retain_more_supply:'retaining more supply',
    deny_tested_contact:'denying this tested contact', prefer_unit_for_plan:'a preference for this unit in the plan'};
  let tradeoff = 'I prioritize ' + benefitNames[chosen.preference] + ' with ' + chosen.row.unitName +
    ' over ' + benefitNames[other.preference] + ' with ' + other.row.unitName + '.';
  if (input.directedContact) {
    const {attacker,target} = input.directedContact;
    tradeoff += ' Tested charge by opposing ' + attacker.name + ' against friendly ' + target.name +
      ' (' + target.modelId + '): ' + selected.unitName + ' placement ' + selected.status +
      ', ' + alternative.unitName + ' placement ' + alternative.status + '. ' + table.observation.scope;
  }
  result.deploymentChoiceReview = {placementRef:chosen.row.actionHash, observedFactRef:observed,
    priorityFactRef:chosen.fact.factRef, alternativeFactRef:other.fact.factRef};
  result.assessment.evidenceFor = [chosen.fact.factRef];
  result.assessment.evidenceAgainst = [other.fact.factRef,observed];
  result.publicPlanSummary.visibleFacts = [observed];
  result.publicPlanSummary.calculations = pair.flatMap(({row}) => row.facts.filter(f =>
    ['models_deployed','deployment_cost','remaining_supply'].includes(f.kind)).map(f => f.factRef));
  result.publicPlanSummary.deploymentTradeoff = tradeoff;
  for (const [owner,key] of rationale) {
    if (!result[owner]) fail('REVIEW_REQUIRED','Supply the required plan assessment and change review.');
    result[owner][key] = tradeoff;
  }
  result.candidateComparisons = pair.map(({row,fact}) => ({candidateId:row.candidateId,evaluation:fact.factRef}));
  result.informationNeeds = [{queryKind:'action_specific_threat',status:'satisfied',
    reason:table.observation.scope + ' Selected placement: ' + selected.status + '. Alternative: ' + alternative.status + '.'}];
  return result;
}
