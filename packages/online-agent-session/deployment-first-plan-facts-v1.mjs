import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {currentDeploymentProbe, verifyDeploymentProbeReading} from './deployment-probe-reading-v1.mjs';

export const firstDeploymentFactsVersion = 'deployment_first_plan_facts_v1';

// Validate the original evidence in its issued order. Presentation order is
// independent. A matching name, row letter or anchor alone proves nothing.
export function firstDeploymentFacts(rows, supplied, authority, observation) {
  const ordered = [...rows].sort((a,b) => a.actionHash.localeCompare(b.actionHash));
  const binding = {authority, placements:ordered.map(({unitId, actionHash, receiptRef}) =>
    ({unitId, actionHash, receiptRef}))};
  let probe = null;
  let contact = {kind:'not_checked'};
  if (supplied) {
    const witnesses = supplied.kind === 'tested_layouts' ? supplied.placements : supplied.outcomes;
    if (!Array.isArray(witnesses) || witnesses.length !== 2) return null;
    const issuedRows = witnesses.map((w,i) => {
      const matched = rows.find(r => r.unitId === w.unitId && r.actionHash === w.actionHash);
      return matched && {...matched,ref:i === 0 ? 'A' : 'B'};
    });
    if (issuedRows.some(r => !r) || issuedRows[0].unitId === issuedRows[1].unitId) return null;
    probe = currentDeploymentProbe(supplied, issuedRows, authority, observation);
    if (!probe) return null;
    const actor = observation?.units?.find(u => u.unitId === supplied.attacker);
    const target = observation?.units?.find(u => u.unitId === (supplied.target ?? supplied.declaredTarget));
    if (observation?.stateHash !== authority.stateHash || actor?.sideRelation !== 'opponent'
        || target?.sideRelation !== 'own' || target.sideKey !== authority.seatKey) return null;
    contact = {kind:supplied.kind, evidenceRef:probe.evidenceRef, scope:supplied.scope,
      actor:actor.unitId, target:target.unitId, targetModel:supplied.targetModel,
      distanceBudgetMilliInches:supplied.distanceBudgetMilliInches};
    if (supplied.kind === 'tested_layouts') {
      contact.finding = probe.finding;
      contact.testedOutcomes = supplied.testedOutcomes;
    } else {
      contact.roll = supplied.roll;
      contact.outcomes = ordered.map(row => {
        const proof = supplied.outcomes.find(w => w.actionHash === row.actionHash);
        return {unitId:row.unitId, actionHash:row.actionHash, status:proof.status};
      });
    }
  }
  const ref = body => hash({binding,body});
  const observedFactRef = ref(contact);
  const placements = rows.map(row => {
    const facts = [];
    function add(kind,value) {
      const fact = {unitId:row.unitId,actionHash:row.actionHash,kind,value};
      facts.push({...fact,factRef:ref(fact)});
    }
    add('models_deployed',row.modelCount);
    add('remaining_supply',row.remainingSupply);
    add('deployment_cost',row.supplyCost);
    add('checked_placement',{entry:row.entry,anchor:row.anchor,receiptRef:row.receiptRef});
    if (contact.kind === 'tested_layouts') add('tested_charge_layouts',{observedFactRef,
      tests:contact.testedOutcomes.filter(t => t.deployedUnit === row.unitId)});
    if (contact.kind === 'target_reachability') add('opponent_contact',
      {observedFactRef,status:contact.outcomes.find(v => v.actionHash === row.actionHash).status});
    return {...row,facts};
  });
  return {version:firstDeploymentFactsVersion,placements,observation:{...contact,observedFactRef},
    legacyProbe:probe};
}

export function deploymentFactReviewSchema(table, strictObject, strictString) {
  const refs = table.placements.flatMap(row => row.facts.map(f => f.factRef));
  const reference = (values,description) => strictString(1,64,{enum:values,description});
  return strictObject({
    placementRef:reference([...table.placements.map(r => r.actionHash),'outside_pair'],'Placement belonging to the selected candidate.'),
    observedFactRef:reference([table.observation.observedFactRef],'Acknowledge the referee observation at its stated scope.'),
    priorityFactRef:reference([...refs,'outside_pair'],'Choose the verified fact about your placement that you prioritize.'),
    alternativeFactRef:reference([...refs,'outside_pair'],'Choose the competing fact about the other placement that you weighed.'),
  });
}

export function readFirstDeploymentFacts(raw, table, candidateId, error) {
  const review = raw?.deploymentChoiceReview;
  // Classify archived submissions before checking the new format. Reordering a
  // display must not hide the actual substantive error behind a row mismatch.
  if (review && !Object.hasOwn(review,'placementRef') && table.legacyProbe)
    verifyDeploymentProbeReading(review,table.legacyProbe,error);
  const required = ['placementRef','observedFactRef','priorityFactRef','alternativeFactRef'];
  if (!review || required.length !== Object.keys(review).length || !required.every(k => typeof review[k] === 'string'))
    throw error('PLANNER_DEPLOYMENT_FACT_REFS_REQUIRED','Select the placement, scoped observation and two competing fact references.');
  if (review.observedFactRef !== table.observation.observedFactRef)
    throw error('PLANNER_DEPLOYMENT_OBSERVATION_NOT_CURRENT','Use the scoped observation for this board and these placements.');
  const row = table.placements.find(r => r.candidateId === candidateId);
  if (review.placementRef !== (row?.actionHash ?? 'outside_pair'))
    throw error('PLANNER_DEPLOYMENT_PLACEMENT_MISMATCH','Use the exact placement for the selected candidate.');
  const anchor = raw.formationSearchRequest?.preferredAnchor;
  if (row && ((raw.measuredDeploymentRef && raw.measuredDeploymentRef !== row.receiptRef)
      || (anchor && (anchor.xMilliInches !== row.anchor.xMilliInches || anchor.yMilliInches !== row.anchor.yMilliInches))))
    throw error('PLANNER_DEPLOYMENT_PLACEMENT_MISMATCH','The selected placement and the requested planning parameters must describe the same landing point.');
  const alternative = table.placements.find(r => r !== row);
  const priority = row?.facts.find(f => f.factRef === review.priorityFactRef);
  const competing = alternative?.facts.find(f => f.factRef === review.alternativeFactRef);
  if (row ? !priority || !competing : [review.priorityFactRef,review.alternativeFactRef].some(v => v !== 'outside_pair'))
    throw error('PLANNER_DEPLOYMENT_BASIS_NOT_BOUND','Each fact must belong to its own placement in the current comparison.');
  return {version:table.version,selectedCandidateId:candidateId,selectedPlacement:row?.actionHash ?? null,
    comparedPlacements:table.placements.map(({facts,...placement}) => placement),
    observation:table.observation,priority:priority ?? null,alternative:row ? competing : null};
}

// Other planner sections can declare intentions and uncertainties. The slots
// published as observed facts share the same authority as the signed review.
export function renderDeploymentEvidence(raw, input, review, error) {
  if (!review.selectedPlacement) return raw;
  const table = input.firstDeploymentFacts;
  const texts = new Map();
  const owners = new Map();
  const scope = table.observation;
  let reading = 'Contact was not checked for these placements.';
  if (scope.kind !== 'not_checked') {
    const outcomes = scope.kind === 'target_reachability'
      ? scope.outcomes.map(o => o.unitId+' deployment: '+o.status).join(', ')
      : scope.testedOutcomes.map(o => o.deployedUnit+' layout '+o.chargeLayout+': '
        +(o.fullChargeAccepted ? 'accepted' : o.rejection)).join(', ');
    reading = scope.actor+' charging '+scope.target+' ('+scope.targetModel+'). '+scope.scope+' '+outcomes;
  }
  texts.set(scope.observedFactRef,reading);
  for (const row of table.placements) {
    for (const f of row.facts) {
      owners.set(f.factRef,row.candidateId);
      texts.set(f.factRef,['opponent_contact','tested_charge_layouts'].includes(f.kind)
        ? row.unitName+' deployment. '+reading
        : row.unitName+' ('+row.unitId+'), '+f.kind+' = '+JSON.stringify(f.value)+'.');
    }
  }
  for (const f of input.candidateEvidenceFacts ?? []) {
    texts.set(f.factId,f.scope+' ('+f.status+'): '+JSON.stringify(f.value));
    owners.set(f.factId,f.candidateId);
  }
  function render(id,owner) {
    if (!texts.has(id) || (owner && owners.has(id) && owners.get(id) !== owner))
      throw error('PLANNER_DEPLOYMENT_UNVERIFIED_FACT_TEXT','Use current fact references in evidence lists and the two placement evaluations.');
    return texts.get(id);
  }
  const result = structuredClone(raw);
  for (const [obj,keys] of [[result.assessment,['evidenceFor','evidenceAgainst']],
    [result.publicPlanSummary,['visibleFacts','calculations']]]) {
    if (!obj || typeof obj !== 'object') throw error('PLANNER_DEPLOYMENT_UNVERIFIED_FACT_TEXT','Expected structured evidence fields.');
    for (const key of keys) {
      if (!Array.isArray(obj[key])) throw error('PLANNER_DEPLOYMENT_UNVERIFIED_FACT_TEXT','Expected a list of current fact references.');
      obj[key] = obj[key].map(id => render(id));
    }
  }
  for (const comparison of result.candidateComparisons ?? []) {
    if (table.placements.some(row => row.candidateId === comparison.candidateId)) {
      if (Object.hasOwn(comparison,'reason')) throw error('PLANNER_DEPLOYMENT_UNVERIFIED_FACT_TEXT','Use the placement evaluation fact reference.');
      comparison.evaluation = render(comparison.evaluation,comparison.candidateId);
    }
  }
  return result;
}
