import {boundDeploymentSurvey} from './deployment-comparison-v1.mjs';

export function reserveWindowFacts(input) {
  const survey = boundDeploymentSurvey(input);
  const state = input.roomProjection?.state;
  if (!survey || state?.phase !== 'movement' || !Number.isSafeInteger(state.round)) return null;
  const rows = survey.rows.filter(row => row.status === 'exact' && row.evidenceRef);
  if (!rows.length) return null;
  const lastRound = state.officialMissionSupplyProfile?.gameLengthRounds
    ?? state.selectedMission?.profile?.gameLengthRounds
    ?? state.officialRoundPhaseActivationDataBundle?.maximumRounds;
  const supply = state.officialRoundSupplyState;
  const finalSupply = supply?.round === state.round && supply.mode === 'unlimited'
    && supply.schema === 'starcraft_tmg_official_round_supply_state_v1';
  const over = state.terminal || state.gameOver || finalSupply || Number.isSafeInteger(lastRound) && state.round >= lastRound;
  const immediateBases = [];
  if (rows.some(row => row.weapons?.exposedStationary?.length || row.weapons?.exposedAfterMoveBand?.length))
    immediateBases.push('current_incoming_weapon_band');
  if (state.firstPassSideByPhase && !state.firstPassSideByPhase.movement)
    immediateBases.push('current_first_pass_opportunity');
  if (over) immediateBases.push('last_ordinary_window');
  return {
    rows, immediateBases, seat: survey.authority.seatKey, round: state.round,
    nextOrdinaryRound: over ? null : state.round + 1,
    targets: [...new Set([...Object.keys(survey.baseline || {}), ...rows.map(row => row.actualEntry),
      ...(input.spatialObservation?.units || []).map(unit => unit.unitId)].filter(Boolean))],
  };
}

const objectSchema = properties => ({type:'object', properties, required:Object.keys(properties), additionalProperties:false});
const words = description => ({type:'string',minLength:1,maxLength:1200,description});
const enums = values => ({type:'string',enum:values});

export function reserveComparisonSchema(facts) {
  const later = facts.nextOrdinaryRound === null ? [] : [objectSchema({
    currentPlacementRef:{...enums(facts.rows.map(row=>row.evidenceRef)),description:'Select a measured placement for the unit you would retain. This single selection identifies both the unit and its present alternative.'},
    windowRound:{type:'integer',enum:[facts.nextOrdinaryRound]},
    targetId:enums(facts.targets),
    trigger:words('Observable board change at this target which would make later deployment preferable.'),
    advantage:words('What this specific reserve can achieve on that trigger compared with deploying it now.'),
    fallback:words('What to do if the trigger or legal deployment does not materialize.'),
  })];
  return {description:'Compare the deploy and defer branches, then choose using actionSelection. If your conclusion favors a measured deployment, select kind=measured and its row ref. If it favors Pass, choose its finite id and leave same-movement follow-ups empty. A laterUse is a conditional plan for the specific unit in currentPlacementRef. Null laterUse on Pass relinquishes all claimed later value and requires an immediatePassBenefit. For an unrelated action use null.',anyOf:[
    objectSchema({nowRef:enums(facts.rows.map(row=>row.evidenceRef)),deployNow:words('Assume the unit in nowRef IS deployed now. Describe its present positional, support, pressure or exposure tradeoff at that endpoint.'),
      waitInstead:words('What waiting changes, including what is lost. Immediate marker control alone does not settle later gains.'),
      choiceReason:words('Why your selected option beats the other. Name what remains uncertain.'),
      immediatePassBenefit:{anyOf:[...(facts.immediateBases.length ? [objectSchema({
        basis:enums(facts.immediateBases),
        payoff:words('Name the concrete immediate consequence and the best current deployment given up. Current first-pass opportunity is conditional and does not guarantee a later activation.')
      })] : []),{type:'null'}]},
      laterUse:{anyOf:[...later,{type:'null'}]}}),{type:'null'}]};
}

export function assessReserveComparison(input, selected, raw, comparisons, reject) {
  const facts = reserveWindowFacts(input);
  const type = selected?.action?.actionType;
  if (!facts || !['deploy','pass'].includes(type)) return null;
  const comparison = raw.reserveComparison;
  const fail = message => { throw reject('PLANNER_RESERVE_WINDOW_COMPARISON_INVALID',message); };
  const filled = v => typeof v === 'string' && v.trim().length > 0;
  if (!comparison || !['deployNow','waitInstead','choiceReason'].every(k=>filled(comparison[k])))
    fail('Compare deploying now and waiting in reserveComparison. You may choose either.');
  const row = facts.rows.find(r=>r.evidenceRef===comparison.nowRef);
  if (!row) fail('nowRef must select a measured current placement.');
  if (type==='deploy' && row.candidateId !== selected.id && facts.rows.some(r=>r.candidateId===selected.id))
    fail('Compare a measured position for the unit you selected to deploy.');
  if (type==='deploy' && raw.measuredDeploymentRef && raw.measuredDeploymentRef!==row.evidenceRef)
    fail('Compare the actual selected measured placement in nowRef.');
  const later = comparison.laterUse;
  const retainedPlacement = facts.rows.find(r=>r.evidenceRef===later?.currentPlacementRef);
  if (later != null && (facts.nextOrdinaryRound === null || later.windowRound !== facts.nextOrdinaryRound ||
      !retainedPlacement || !facts.targets.includes(later.targetId) ||
      !['trigger','advantage','fallback'].every(k=>filled(later[k]))))
    fail('Bind laterUse to a reserve unit, visible target and the next own ordinary movement round; give a trigger, incremental benefit and fallback.');
  if (type==='pass' && (!later || comparison.immediatePassBenefit != null)) {
    const benefit = comparison.immediatePassBenefit;
    const state = input.roomProjection.state;
    const supported = benefit?.basis === 'current_incoming_weapon_band'
      && (row.weapons?.exposedStationary?.length || row.weapons?.exposedAfterMoveBand?.length)
      || benefit?.basis === 'current_first_pass_opportunity' && state.firstPassSideByPhase
        && !state.firstPassSideByPhase.movement
      || benefit?.basis === 'last_ordinary_window' && facts.nextOrdinaryRound === null;
    if (!supported || !filled(benefit.payoff))
      fail('Check the cited incoming band, the current first-pass opportunity, or the final window before claiming an immediate payoff. A conditional later use can be compared independently.');
  }
  if (type === 'pass') {
    // Inspect the selected justification, not counterfactuals about a rejected alternative.
    const clauses = comparison.choiceReason.split(/[.;!?。；！？]/u);
    for (const clause of clauses) {
      const processAsPayoff = /\bbecause\b[^.;!?]*\b(?:the correction|the validator|the schema) (?:specifically )?(?:requires|asks|demands)\b|(?:因为|理由是)[^。；！？]*(?:纠错|校验器|表单)(?:明确)?要求/iu;
      if (processAsPayoff.test(clause)) fail('A correction supplies no game benefit. Reconsider all legal choices and justify your selection by its observable board or timing consequence.');
      const claimsOpen = /\b(?:against|have|has|offers|gives|provides|there is|exploit) (?:a |the |our )?(?:current |available )?first[- ]pass opportunity\b|(?:现在有|仍有|可以利用)(?:本阶段)?(?:先过|首过)机会/iu;
      const claim = claimsOpen.exec(clause);
      if (!claim) continue;
      const before = clause.slice(0,claim.index), after = clause.slice(claim.index+claim[0].length);
      const negated = /\b(?:not|never|no longer|cannot|cannot now|would|could|might|would have)\s*$/iu.test(before)
        || /^\s*(?:is |was )?(?:unavailable|already taken|already used|no longer available)\b/iu.test(after)
        || /^\s*(?:if\b|had we\b|如果|假如)/iu.test(clause);
      if (input.roomProjection.state.firstPassSideByPhase?.movement && !negated)
        fail('The first movement Pass is already recorded for '+input.roomProjection.state.firstPassSideByPhase.movement+'. Compare the actual remaining choices and name a benefit still available.');
    }
  }
  return {...comparison, laterUse:later ? {...later,unitId:retainedPlacement.unit} : null,
    seat:facts.seat,sourceRound:facts.round,ordinaryDeploymentWindowIsConditional:true};
}

export function reservePlanItem(comparison, candidateId) {
  const later=comparison?.laterUse;
  if (!later) return null;
  return {planItemId:'reserve-deploy-'+comparison.seat+'-'+later.unitId,status:'conditional',
    enablingCandidateId:candidateId,intendedUnitId:later.unitId,actionType:'deploy',
    earliestTiming:'Round '+later.windowRound+' own movement, if the match continues and the live legal menu exposes this unit.',
    targetOrRoute:later.targetId,purpose:later.advantage,benefitEvidenceRefs:[later.currentPlacementRef],riskEvidenceRefs:[comparison.nowRef],
    prerequisites:[later.trigger,'Recheck the unit, supply and exact legal placement at this window.'],
    cancelIf:['The observed trigger or legal deployment is absent at the stated window.'],fallback:later.fallback};
}
