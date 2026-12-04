import {boundDeploymentSurvey, measuredDeploymentDistanceConflict} from './deployment-comparison-v1.mjs';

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
  const opponentKey = survey.authority.seatKey === 'player1' ? 'player2' : 'player1';
  const opponent = state.players?.[opponentKey];
  const units = input.spatialObservation?.units || [];
  const immediateBases = [];
  if (rows.some(row => row.weapons?.exposedStationary?.length || row.weapons?.exposedAfterMoveBand?.length))
    immediateBases.push('current_incoming_weapon_band');
  const claimLock = state.firstPlayerClaimLock;
  const claimBlocked = claimLock?.preventsOtherSideClaim && claimLock.round === state.round
    && claimLock.phase === state.phase && claimLock.sideKey !== survey.authority.seatKey;
  if (state.firstPassSideByPhase && !state.firstPassSideByPhase.movement && !claimBlocked)
    immediateBases.push('current_first_pass_opportunity');
  if (over) immediateBases.push('last_ordinary_window');
  return {
    timingActors:units.filter(u=>['own','opponent'].includes(u.sideRelation)).map(u=>u.unitId),
    opposingEntryPossible:Boolean(opponent && !opponent.passedPhases?.movement && units.some(u=>u.sideRelation==='own')),
    rows, immediateBases, seat: survey.authority.seatKey, round: state.round,
    nextOrdinaryRound: over ? null : state.round + 1,
    targets: [...new Set([...Object.keys(survey.baseline || {}), ...rows.map(row => row.actualEntry),
      ...(input.spatialObservation?.units || []).map(unit => unit.unitId)].filter(Boolean))],
  };
}

function exposedBy(row) {
  return [...(row.weapons?.exposedStationary || []), ...(row.weapons?.exposedAfterMoveBand || [])].map(([unit]) => unit);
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
  const payoff = words('State the incremental board or timing advantage over nowRef, and why it merits giving up that deployment. Name the affected action. A qualifying rule or the absence of immediate VP alone supplies no advantage.');
  const immediateForms = [];
  for (const basis of facts.immediateBases) {
    const fields = {basis:enums([basis]), payoff};
    if (basis === 'current_first_pass_opportunity') {
      const actors = [...facts.timingActors];
      if (facts.opposingEntryPossible) actors.push('conditional_opponent_arrival');
      if (!actors.length || !facts.targets.length) continue;
      immediateForms.push(objectSchema({...fields, timingUse:objectSchema({
        actor:enums(actors), targetId:enums(facts.targets),
        order:enums(['own_side_first','opposing_side_first']),
        nextAssaultAction:words('Which action by the named unit becomes more useful, or can be denied, when you choose this order in the ensuing assault phase?'),
        condition:words('Name the observable prerequisite. For conditional_opponent_arrival, specify the opposing entry or threat at the target and the consequence if it never arrives.')
      })}));
    } else {
      const sources = basis === 'current_incoming_weapon_band'
        ? [...new Set(facts.rows.flatMap(exposedBy))] : facts.targets;
      if (sources.length) immediateForms.push(objectSchema({...fields, sourceId:enums(sources),
        deploymentRisk:words('What specific harm becomes possible if the measured unit is placed now? Bind it to the identified public source and distinguish conditional exposure from a guaranteed hit.')}));
    }
  }
  return {description:'Compare the deploy and defer branches, then choose using actionSelection. If your conclusion favors a measured deployment, select kind=measured and its row ref. If it favors Pass, choose its finite id and leave same-movement follow-ups empty. A laterUse is a conditional plan for the specific unit in currentPlacementRef. Null laterUse on Pass relinquishes all claimed later value and requires an immediatePassBenefit. For an unrelated action use null.',anyOf:[
    objectSchema({nowRef:enums(facts.rows.map(row=>row.evidenceRef)),
      otherPlacements:{type:'array',maxItems:facts.rows.length,items:objectSchema({
        ref:enums(facts.rows.map(row=>row.evidenceRef)), evaluation:words('What does this placement change relative to the focal placement and waiting?')
      }),description:'Use the same comparison for deploy and Pass. nowRef with deployNow already counts. Add other measured rows of your choice to cover the lowest and highest witnessed Supply costs and two actual entries if available. Each ref identifies its unit. No copied candidate IDs are needed.'},
      deployNow:words('Assume the unit in nowRef IS deployed now. Describe its present positional, support, pressure or exposure tradeoff at that endpoint.'),
      waitInstead:words('What waiting changes, including what is lost. Immediate marker control alone does not settle later gains.'),
      choiceReason:words('Why your selected option beats the other. Name what remains uncertain.'),
      immediatePassBenefit:{anyOf:[...immediateForms,{type:'null'}]},
      laterUse:{anyOf:[...later,{type:'null'}]}}),{type:'null'}]};
}

// Only inspect the claimed payoff. A comparison may correctly say that the other branch has no benefit.
function disclaimsPayoff(payoff) {
  const denial = /(?:\b(?:no|zero|without)\s+(?:(?:net|real|concrete|observable|additional|actual|tactical|timing|strategic|incremental|positional|meaningful|immediate|game|or|and)\s+)*(?:benefit|payoff|advantage|value)\b|(?:没有|并无|毫无|无任何|不产生|不能带来)(?:任何|额外|实际|具体|净|可验证|即时|战术|时序|或|和)*(?:收益|优势|好处))/iu;
  return payoff.split(/[.!?;。；！？]/u).some(clause => {
    const hit = denial.exec(clause);
    if (!hit) return false;
    const before = clause.slice(0,hit.index), after = clause.slice(hit.index + hit[0].length);
    // A negative assessment of deploying or a conditional downside is compatible with a useful Pass.
    if (/^\s*(?:from|in|to|for) (?:deploying|deployment|placing)/iu.test(after)
      || /(?:deployment|deploying|部署|上场)[^,，]{0,35}$/iu.test(before) && !/(?:pass|留兵|先过)/iu.test(before)
      || /^\s*(?:if\b|unless\b|如果|若)/iu.test(before) || /^\s*(?:if\b|unless\b)/iu.test(after)) return false;
    return true;
  });
}

export function assessReserveComparison(input, selected, raw, comparisons, reject) {
  const facts = reserveWindowFacts(input);
  const type = selected?.action?.actionType;
  if (!facts || !['deploy','pass'].includes(type)) return null;
  const comparison = raw.reserveComparison;
  const fail = (message, field = 'reserveComparison') => {
    const error = reject('PLANNER_RESERVE_WINDOW_COMPARISON_INVALID', message);
    error.reserveRepairField = field;
    throw error;
  };
  const filled = v => typeof v === 'string' && v.trim().length > 0;
  if (!comparison) fail('Compare deploying now and waiting in reserveComparison. You may choose either.');
  for (const key of ['deployNow','waitInstead','choiceReason']) {
    if (!filled(comparison[key])) fail('Complete '+key+' in the retained comparison.', key);
  }
  const row = facts.rows.find(r=>r.evidenceRef===comparison.nowRef);
  if (!row) fail('nowRef must select a measured current placement.', 'nowRef');
  if (type==='deploy' && row.candidateId !== selected.id && facts.rows.some(r=>r.candidateId===selected.id))
    fail('Compare a measured position for the unit you selected to deploy.', 'nowRef');
  if (type==='deploy' && raw.measuredDeploymentRef && raw.measuredDeploymentRef!==row.evidenceRef)
    fail('Compare the actual selected measured placement in nowRef.', 'nowRef');
  const descriptions = type==='deploy' ? ['deployNow','choiceReason'] : ['deployNow'];
  const distanceIssues = descriptions.map(field=>({field,detail:measuredDeploymentDistanceConflict(input.deploymentComparison,row,comparison[field])})).filter(i=>i.detail);
  if (distanceIssues.length) {
    const error=reject('PLANNER_RESERVE_WINDOW_COMPARISON_INVALID',distanceIssues[0].detail);
    error.reserveRepairFields=distanceIssues.map(i=>i.field);
    error.reserveRepairField=distanceIssues.length>1 ? 'reserveFields' : distanceIssues[0].field;
    throw error;
  }
  const later = comparison.laterUse;
  const retainedPlacement = facts.rows.find(r=>r.evidenceRef===later?.currentPlacementRef);
  if (later != null && (facts.nextOrdinaryRound === null || later.windowRound !== facts.nextOrdinaryRound ||
      !retainedPlacement || !facts.targets.includes(later.targetId) ||
      !['trigger','advantage','fallback'].every(k=>filled(later[k]))))
    fail('Bind laterUse to a reserve unit, visible target and the next own ordinary movement round; give a trigger, incremental benefit and fallback.', 'laterUse');
  if (type==='pass' && (!later || comparison.immediatePassBenefit != null)) {
    const benefit = comparison.immediatePassBenefit;
    const supported = benefit?.basis === 'current_incoming_weapon_band'
      && (row.weapons?.exposedStationary?.length || row.weapons?.exposedAfterMoveBand?.length)
      || benefit?.basis === 'current_first_pass_opportunity' && facts.immediateBases.includes('current_first_pass_opportunity')
      || benefit?.basis === 'last_ordinary_window' && facts.nextOrdinaryRound === null;
    if (!supported || !filled(benefit.payoff))
      fail('Check the cited incoming band, the current first-pass opportunity, or the final window before claiming an immediate payoff. A conditional later use can be compared independently.', 'passJustification');
    if (disclaimsPayoff(benefit.payoff))
      fail('The selected payoff disclaims an advantage. Compare both actions again. A concrete conditional reserve plan can support Pass on its own.', 'passJustification');
    if (benefit.basis === 'current_first_pass_opportunity') {
      const use = benefit.timingUse;
      const actorKnown = facts.timingActors.includes(use?.actor)
        || facts.opposingEntryPossible && use?.actor === 'conditional_opponent_arrival';
      if (!actorKnown || !facts.targets.includes(use?.targetId) || !['own_side_first','opposing_side_first'].includes(use?.order)
        || !filled(use?.nextAssaultAction) || !filled(use?.condition))
        fail('First Pass can secure the choice of order. Identify the affected visible unit (or a conditional enemy arrival), target, ensuing assault action and prerequisite, or use another supported reason.', 'passJustification');
      // Revisiting the next ordinary movement menu is possible in either branch.
      // It cannot witness an order-dependent assault action.
      const revisitDeployment = /^(?:(?:re[- ]?evaluate|reassess|recheck|reconsider|decide)\s+(?:whether|if|when)\b[^.!?]*(?:reserve deployment|future movement|next movement phase)|(?:再|重新)?(?:判断|评估|考虑)(?:是否|何时)[^。！？]*(?:下轮部署|后续移动|预备队部署))/iu;
      if (revisitDeployment.test(use.nextAssaultAction.trim()) || /(?:converted into|used for) (?:the |a )?next (?:legal |ordinary )?deployment\b/iu.test(use.nextAssaultAction))
        fail('Checking a later reserve or movement menu is possible in either branch. Identify the assault action changed by first-pass order. If the advantage is your conditional reserve plan, keep laterUse and set immediatePassBenefit to null.', 'passJustification');
    } else {
      const sources = benefit.basis === 'current_incoming_weapon_band' ? exposedBy(row) : facts.targets;
      if (!sources.includes(benefit.sourceId) || !filled(benefit.deploymentRisk))
        fail('Identify the specific source and risk for the deployment in nowRef. A last window alone gives no benefit.', 'passJustification');
    }
  }
  if (type === 'pass') {
    const preservesClosedWindow = /\b(?:passing|(?:a |this )?pass)\s+(?:preserves?|retains?|keeps?)\s+(?:(?:our|the|this|entire|remaining|all)\s+)*(?:(?:movement[- ]phase|this phase.s|same[- ]phase)\s+(?:action|deployment)|(?:deployment|movement)\s+(?:options?|actions?|window)\s+(?:open|this phase))|(?:选择|本阶段|普通)?(?:Pass|先过|跳过)(?:仍然|可以|后仍能|会)?(?:保留|保住)(?:本阶段|本次移动阶段)(?:剩余|所有|全部)*(?:部署|移动行动)/iu;
    const contradicted = ['choiceReason','waitInstead','passJustification'].find(field=>
      preservesClosedWindow.test(field==='passJustification' ? comparison.immediatePassBenefit?.payoff || '' : comparison[field]));
    if (contradicted)
      fail('Passing ends your remaining movement actions this phase. A later ordinary deployment needs a new round. Recompare the actual two branches, including any concrete benefit of Pass.', contradicted);
    // Inspect the selected justification, not counterfactuals about a rejected alternative.
    const clauses = comparison.choiceReason.split(/[.;!?。；！？]/u);
    for (const clause of clauses) {
      const processAsPayoff = /\bbecause\b[^.;!?]*\b(?:the correction|the validator|the schema) (?:specifically )?(?:requires|asks|demands)\b|(?:因为|理由是)[^。；！？]*(?:纠错|校验器|表单)(?:明确)?要求/iu;
      if (processAsPayoff.test(clause)) fail('A correction supplies no game benefit. Reconsider all legal choices and justify your selection by its observable board or timing consequence.', 'choiceReason');
      const claimsOpen = /\b(?:against|have|has|offers|gives|provides|there is|exploit) (?:a |the |our )?(?:current |available )?first[- ]pass opportunity\b|(?:现在有|仍有|可以利用)(?:本阶段)?(?:先过|首过)机会/iu;
      const claim = claimsOpen.exec(clause);
      if (!claim) continue;
      const before = clause.slice(0,claim.index), after = clause.slice(claim.index+claim[0].length);
      const negated = /\b(?:not|never|no longer|cannot|cannot now|would|could|might|would have)\s*$/iu.test(before)
        || /^\s*(?:is |was )?(?:unavailable|already taken|already used|no longer available)\b/iu.test(after)
        || /^\s*(?:if\b|had we\b|如果|假如)/iu.test(clause);
      if (input.roomProjection.state.firstPassSideByPhase?.movement && !negated)
        fail('The first movement Pass is already recorded for '+input.roomProjection.state.firstPassSideByPhase.movement+'. Compare the actual remaining choices and name a benefit still available.', 'choiceReason');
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

export const RESERVE_FIELD_TOOL = 'correct_reserve_field';

function repairError(message) {
  return Object.assign(new Error(message), {code:'PLANNER_RESERVE_FIELD_REPAIR_INVALID'});
}

// Materialize a field edit against the retained model proposal; the caller runs the full planner again.
export function applyReserveFieldEdit(edit, source) {
  if (!source || !edit || typeof edit!=='object' || edit.reserveEditKey !== source.key || edit.field !== source.field
    || typeof edit.reason !== 'string' || !edit.reason.trim() || edit.reason.length>1200
    || !Object.hasOwn(edit,'value')
    || Object.keys(edit).some(k=>!['reserveEditKey','field','value','reason'].includes(k)))
    throw repairError('Use the offered field on the current proposal, or deliberately reconsider with submit_planning.');
  const raw = structuredClone(source.raw);
  if (source.field === 'actionSelection') {
    if (edit.value?.kind !== 'measured' || edit.value.ref !== source.measuredRef || Object.keys(edit.value).length !== 2)
      throw repairError('A local reference edit must keep the original unit and compared placement.');
    raw.actionSelection = structuredClone(edit.value);
  } else {
    const fields=source.field==='reserveFields' ? source.fields : [source.field];
    const values=source.field==='reserveFields' ? edit.value : {[source.field]:edit.value};
    if (!values || typeof values!=='object' || Array.isArray(values) || Object.keys(values).length!==fields.length || fields.some(k=>!Object.hasOwn(values,k)))
      throw repairError('Only the indicated fields of this proposal may be changed.');
    for (const field of fields) {
      const value=structuredClone(values[field]);
      if (field==='passJustification') {
        if (!value || Object.keys(value).length!==2 || !Object.hasOwn(value,'immediatePassBenefit') || !Object.hasOwn(value,'laterUse'))
          throw repairError('Supply the immediate payoff and/or the conditional next-window use for the retained Pass.');
        Object.assign(raw.reserveComparison,value);
      } else if (field==='reserveComparison') raw.reserveComparison=value;
      else raw.reserveComparison[field]=value;
    }
  }
  return raw;
}

export function reserveFieldTool(source, reserveSchema) {
  if (!source || !reserveSchema) return [];
  const fields=reserveSchema.anyOf[0].properties;
  const fieldSchema = field => field==='actionSelection'
    ? objectSchema({kind:enums(['measured']),ref:enums([source.measuredRef])})
    : field==='passJustification' ? objectSchema({immediatePassBenefit:fields.immediatePassBenefit,laterUse:fields.laterUse})
    : field==='reserveComparison' ? reserveSchema : fields[field];
  const value=source.field==='reserveFields' ? objectSchema(Object.fromEntries(source.fields.map(f=>[f,fieldSchema(f)]))) : fieldSchema(source.field);
  if (!value) return [];
  return [{type:'function',function:{name:RESERVE_FIELD_TOOL,strict:true,
    description:'Keep your selected action and correct only the named field. Everything else is retained and revalidated. To change the strategy, use submit_planning and explain the board tradeoff.',
    parameters:objectSchema({reserveEditKey:enums([source.key]),field:enums([source.field]),value,
      reason:words('Why does the original choice still serve the plan after correcting this field?')})}}];
}
