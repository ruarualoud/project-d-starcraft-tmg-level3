import {comparedPlacementFacts, boundDeploymentSurvey, measuredDeploymentDistanceConflict, measuredDeploymentFactConflict} from './deployment-comparison-v1.mjs';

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
    trigger:words('Name the observable event or deadline at the target that changes what the unit can do. Reaching the next menu or seeing a clearer board by itself gives neither branch a tactical advantage.'),
    alreadyDeployedOutcome:words('At that same window, if this unit had taken currentPlacementRef now and the trigger happened, what could it do or suffer?'),
    advantage:words('Under the same trigger, what extra opportunity or avoided loss does keeping this unit in reserve buy? State explicitly if it buys none.'),
    onTriggerPreference:enums(['held_reserve','already_deployed','equivalent','unknown']),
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
  return {description:'Movement Pass ends this seat’s remaining movement this phase. An ordinary deployment spends its Supply and activation. It does not declare a phase Pass. The next legal menu depends on the successor state. Compare these two branches before choosing actionSelection. If your conclusion favors a measured deployment, select its row ref. If it favors Pass, choose the Pass ref and leave same-movement follow-ups empty. A laterUse is a conditional plan for the specific unit in currentPlacementRef. Null laterUse on Pass relinquishes all claimed later value and requires an immediatePassBenefit. For an unrelated action use null.',anyOf:[
    objectSchema({nowRef:enums(facts.rows.map(row=>row.evidenceRef)),
      otherPlacements:{type:'array',maxItems:facts.rows.length,items:objectSchema({
        ref:enums(facts.rows.map(row=>row.evidenceRef)), evaluation:words('Compare this row with nowRef and waiting. Use each measured Supply cost and actual entry. Name both units if you compare with a third option.')
      }),description:'Use the same comparison for deploy and Pass. nowRef with deployNow already counts. Add other measured rows of your choice to cover the lowest and highest witnessed Supply costs and two actual entries if available. Each ref identifies its unit. No copied candidate IDs are needed.'},
      deployNow:words('Assume the unit in nowRef IS deployed now. Describe its present positional, support, pressure or exposure tradeoff at that endpoint.'),
      waitInstead:words('Assume the seat passes now. Remaining ordinary deployment this round is closed. '+(facts.nextOrdinaryRound===null?'No later ordinary window exists.':'Earliest possible ordinary deployment: round '+facts.nextOrdinaryRound+' own movement.')+' Compare its actual tactical consequences.'),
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

// The compared time is the future window on both branches. No immediate VP is compatible with a later gain.
function deniesWaitingAdvantage(text, comparisonField=false) {
  const clauses = text.split(/[.;!?。；！？]/u);
  return clauses.some(clause => {
    if (comparisonField && !/(?:\b(?:wait(?:ing)?|pass(?:ing)?|deferr(?:al|ing)|holding)\b|留兵|等待|先过|延后部署)/iu.test(clause)) return false;
    const denial = /\b(?:no|zero|without)\s+(?:(?:net|additional|actual|incremental|tactical|positional|real|concrete|extra|meaningful|same[- ]trigger)\s+)*(?:benefit|advantage|gain|value|payoff)\b|(?:没有|并无|毫无|无|不产生)(?:任何|额外|实际|具体|净|战术|增量)*(?:收益|优势|好处)/iu.exec(clause);
    if (denial) {
      const before = clause.slice(0,denial.index), after = clause.slice(denial.index+denial[0].length);
      if (/^\s*(?:now\b|this (?:turn|phase)\b|right now\b|in (?:the|this) current (?:turn|phase)\b)/iu.test(after)
        || /(?:当下|眼下|本阶段|现在)[^，。]{0,8}$/u.test(before)) return false;
      const subjects=before.match(/\b(?:wait(?:ing)?|pass(?:ing)?|holding|deploy(?:ing|ment)?|plac(?:ing|ement))\b|留兵|等待|先过|部署|上场/giu) || [];
      const last=/^\s*(?:(?:proved|established|demonstrated)\s+)?(?:for|from|to)\s+(holding|waiting|passing)\b/iu.exec(after)?.[1] || subjects.at(-1) || '';
      if (comparisonField && !/^(?:wait(?:ing)?|pass(?:ing)?|holding|留兵|等待|先过)$/iu.test(last)) return false;
      // A criticism of the deploy-now alternative (or an unmet condition) is not a denial of the held branch.
      if (!/(?:deploy(?:ing|ment)?|place(?:ment)?|部署|上场)\s*(?:now|immediately|现在|立即)[^,，]*$/iu.test(before)
        && !/^\s*(?:to|from|for) (?:deploying|placing) (?:it |this unit )?now\b/iu.test(after)
        && !/^\s*(?:unless|if)\b/iu.test(after) && !/^\s*(?:if|unless)\b/iu.test(before)
        && !/(?:立即|现在)(?:上场|部署)[^,，]*$/u.test(before)) return true;
    }
    return /\b(?:wait(?:ing)?|holding(?: the reserve)?|deferring|passing) (?:is|would be|remains) (?:strictly |clearly )?(?:worse|inferior|no better than deploying now)\b|(?:等待|留兵|推迟部署)(?:反而|只会|会|明显|严格)*(?:更差|更亏|更劣)/iu.test(clause);
  });
}

// Reject a reversed rule even when the separate forfeiture list is complete.
function claimsDeploymentIsPass(text) {
  const claim=/\b(?:reserve )?deploy(?:ment|ing(?: (?:it|this (?:unit|reserve)|the unit)(?: now)?)?)?\s+(?:(?:would|will|does|automatically|itself)\s+)*(?:forfeit|close|end|consume)s?\s+(?:(?:all|our|its|the|side.s|own|other|remaining|current)\s+)+(?:movement[- ]phase actions|movement actions|movement phase)\b|(?:一次|普通|现在|本次)(?:部署|上场)(?:本身|就|会|将|直接)*(?:结束|关闭|放弃)(?:我方|己方|本方)?(?:本阶段全部移动行动|剩余移动行动|移动阶段)/iu;
  return text.split(/[.!?;。；！？]/u).some(sentence=>claim.test(sentence) && !/^\s*(?:if|unless)\b/iu.test(sentence));
}

function waitsOnlyForClarity(later) {
  // An unchanged lane can still be useful at a real deadline. Require both the
  // unchanged condition and a payoff limited to choosing when more is known.
  const unchanged=/\b(?:same lane pressure|(?:lane|entry|route|deployment) (?:remains?|stays?|is still) (?:open|legal)|lane remains the main scoring fight)\b|(?:路线|入口|部署)(?:仍然|依然|仍|继续)(?:开放|可用|合法)/iu;
  const vagueChoice=/\b(?:clearer|more information|better timing|react to (?:the |our )?opponent.s (?:first )?movement choices)\b|(?:更明朗|更清晰|更多信息|再作决定)/iu;
  const postpones=/^(?:holding (?:it |this unit )?(?:in reserve )?(?:preserves?|keeps?) (?:the |our )?option|(?:it )?avoids? spending the current movement[- ]phase action on a drop|(?:留兵|等待)(?:只|可以|能)?(?:保留选择|等到局势更))/iu;
  const claims=later.advantage.split(/[.;!?。；！？]|\b(?:so that|thereby|which allows|allowing|in order to|and then)\b/iu).map(v=>v.trim()).filter(Boolean);
  return unchanged.test(later.trigger) && vagueChoice.test(later.advantage) && claims.length>0 && claims.every(v=>postpones.test(v));
}

// waitInstead is the ordinary phase-Pass counterfactual even if the selected
// action deploys. A round mentioned as an observation trigger is not an entry.
function waitingWindowConflict(text, facts) {
  const timing=new RegExp('\\b(?:this (?:movement phase|round|phase)|(?:round|r)[ -]?'+facts.round+'(?!\\d))\\b','iu');
  for (const part of text.split(/[;。；！？]|(?<=[.!?])\s+|\b(?:but|whereas)\b/iu)) {
    if (/\b(?:if (?:we |I )?deploy|deploy(?:ing)? now instead|rather than pass|instead of pass|forfeit\w*|give[sn]? up|lose[sd]?|prevents?|cannot|can't|no longer|not (?:able|possible)|special (?:effect|rule)|(?:opponent.s|their|enemy) deployment)\b/iu.test(part)) continue;
    const window=timing.exec(part);
    if (!window) continue;
    const before=part.slice(0,window.index), after=part.slice(window.index+window[0].length);
    const entryBefore=/\b(?:deploy(?:ment|ing)?|enter|entry|bring .{0,25} on)\s+(?:(?:it|again|later|still|back|in|during|within|at|the|same|movement|phase)\s+)*$/iu.test(before);
    const entryAfter=/^\s*(?:(?:or|and)\s+(?:round|r)[ -]?\d+\s*)?(?:(?:ordinary|reserve|movement|deployment)\s+)*(?:entry|deploy(?:ment)?|arrival)\b/iu.test(after);
    if (entryBefore || entryAfter) {
      const next=facts.nextOrdinaryRound===null?'There is no later ordinary window.':'The earliest possible ordinary deployment is round '+facts.nextOrdinaryRound+' own movement.';
      return 'In the waiting branch, Pass closes all remaining ordinary movement for this seat in round '+facts.round+'. '+next+' Compare any later benefit at that legal window.';
    }
  }
  return null;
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
  const survey = input.deploymentComparison;
  const fields = ['deployNow','waitInstead','choiceReason'];
  const issues = [];
  for (const field of fields) {
    const description = comparison[field];
    const describesEndpoint = field==='deployNow' || (type==='deploy' && field==='choiceReason');
    const detail = (field==='waitInstead' && waitingWindowConflict(description,facts))
      || measuredDeploymentFactConflict(input,survey,row,description)
      || (describesEndpoint && measuredDeploymentDistanceConflict(survey,row,description));
    if (detail) issues.push({field,detail});
  }
  for (const other of Array.isArray(comparison.otherPlacements) ? comparison.otherPlacements : []) {
    if (!other) continue;
    const placement = facts.rows.find(r=>r.evidenceRef===other.ref);
    const detail = measuredDeploymentFactConflict(input,survey,placement,other.evaluation,row);
    if (detail) { issues.push({field:'otherPlacements',detail}); break; }
  }
  if (issues.length) {
    const error=reject('PLANNER_RESERVE_WINDOW_COMPARISON_INVALID',issues.map(i=>i.detail).join(' '));
    error.reserveRepairFields=issues.map(i=>i.field);
    error.reserveRepairField=issues.length>1 ? 'reserveFields' : issues[0].field;
    throw error;
  }
  // A comparison may also be copied into the public record as a purported fact.
  // These fields are outside the retained comparison and need a fresh submission.
  for (const text of [raw.plan?.currentGoal,raw.publicPlanSummary?.plan,raw.publicPlanSummary?.purpose,
    raw.publicPlanSummary?.visibleFacts,raw.publicPlanSummary?.calculations,raw.assessment?.evidenceFor,
    raw.assessment?.evidenceAgainst].flat()) {
    const detail = measuredDeploymentFactConflict(input,survey,row,text);
    if (detail) throw reject('PLANNER_DEPLOYMENT_PUBLIC_FACT_CONTRADICTED',detail);
  }
  if (type==='pass') {
    const selectingActor=/\b(?:current (?:legal )?menu (?:only )?(?:exposes|offers|lists) (?:only )?first[- ]actor selection|select(?:ing)? player[12] (?:as (?:the )?first actor|keeps? the current initiative))\b|当前(?:唯一|仅有|只提供)(?:的)?(?:有限动作|行动)?(?:是|为)?选(?:择)?先手/iu;
    const hasActorChoice=input.spatialActionSpace.finiteActions?.some(e=>e.action?.actionType==='choose_first_actor');
    if (!hasActorChoice && selectingActor.test(comparison.choiceReason))
      throw reject('PLANNER_RESERVE_SELECTED_ACTION_MISMATCH','Your selected finite ref is movement Pass. The current menu has no choose_first_actor action. The goal and comparison describe a different decision. Submit a fresh comparison of the actual actions. You may choose Pass with a concrete advantage, a measured placement, or another legal action.');
    const worseThanDeploy=/\b(?:strictly worse|inferior) than (?:taking (?:any|a) (?:legal )?reserve entry|deploying (?:it |the unit )?now)\b|(?:严格劣于|明确不如)(?:本轮|现在)(?:直接)?部署/iu;
    if (deniesWaitingAdvantage(comparison.waitInstead,true) || worseThanDeploy.test(comparison.waitInstead))
      fail('Your waitInstead comparison says waiting is worse or gives no advantage. Reconcile the selected choice against the same deployment, distinguishing an immediate cost from a later conditional gain, or reconsider the selection.', 'waitInstead');
  }
  let later = comparison.laterUse;
  const retainedPlacement = facts.rows.find(r=>r.evidenceRef===later?.currentPlacementRef);
  if (later != null && (facts.nextOrdinaryRound === null || later.windowRound !== facts.nextOrdinaryRound ||
      !retainedPlacement || !facts.targets.includes(later.targetId) ||
      !['trigger','advantage','fallback'].every(k=>filled(later[k]))))
    fail('Bind laterUse to a reserve unit, visible target and the next own ordinary movement round; give a trigger, incremental benefit and fallback.', 'laterUse');
  if (type==='pass' && later) {
    const supported = later.onTriggerPreference==='held_reserve' && filled(later.alreadyDeployedOutcome)
      && later.alreadyDeployedOutcome.trim().toLowerCase()!==later.advantage.trim().toLowerCase()
      && !deniesWaitingAdvantage(later.advantage) && !waitsOnlyForClarity(later);
    if (!supported) {
      if (!comparison.immediatePassBenefit)
        fail('Compare both outcomes at the same later trigger. Name what holding this unit gains over having deployed it at currentPlacementRef. An unchanged open lane, an unknown difference or a stated lack of benefit cannot support waiting by itself. You can keep Pass with a concrete benefit or reconsider the action.', 'passJustification');
      // An independently supported immediate payoff can justify Pass without an unsupported future commitment.
      later=null;
    }
  }
  if (type==='pass') {
    const reversed=['choiceReason','deployNow','waitInstead'].find(field=>claimsDeploymentIsPass(comparison[field]));
    if (reversed) fail('Deploy spends the selected unit and its activation. Pass gives up every remaining ordinary movement action for this seat this phase. Recompare the two legal choices with these effects.',reversed);
  }
  if (type==='pass' && !comparison.immediatePassBenefit && deniesWaitingAdvantage(comparison.choiceReason,true))
    fail('Your selected reason says waiting has no advantage. Recompare the actions and explain the benefit you actually rely on, or choose the alternative.', 'choiceReason');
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
  const placementFacts = [row,...(comparison.otherPlacements || []).map(item=>facts.rows.find(r=>r.evidenceRef===item.ref))]
    .filter(Boolean).map(placement=>comparedPlacementFacts(placement,row));
  return {...comparison, placementFacts, laterUse:later ? {...later,unitId:retainedPlacement.unit} : null,
    seat:facts.seat,sourceRound:facts.round,ordinaryDeploymentWindowIsConditional:true};
}

export function reservePlanItem(comparison, candidateId) {
  const later=comparison?.laterUse;
  if (!later) return null;
  const id='reserve-deploy-'+comparison.seat+'-'+later.unitId;
  return {planItemId:later.onTriggerPreference ? id+'-r'+later.windowRound+'-'+encodeURIComponent(later.targetId) : id,status:'conditional',
    enablingCandidateId:candidateId,intendedUnitId:later.unitId,actionType:'deploy',
    earliestTiming:'Round '+later.windowRound+' own movement, if the match continues and the live legal menu exposes this unit.',
    targetOrRoute:later.targetId,purpose:later.advantage,benefitEvidenceRefs:[later.currentPlacementRef],riskEvidenceRefs:[comparison.nowRef],
    prerequisites:[later.trigger,'Recheck the unit, supply and exact legal placement at this window.'],
    cancelIf:['The observed trigger or legal deployment is absent at the stated window.'],fallback:later.fallback};
}

// A hand-authored plan can describe the same ordinary deployment using the unit's candidate ID
// while the verified reserve plan names the enabling Pass. Merge by unit, movement window and target.
export function uniqueReservePlans(entries) {
  const verified=new Map();
  for (const e of entries) {
    if (e?.actionType!=='deploy' || typeof e.planItemId!=='string' || !e.planItemId.startsWith('reserve-deploy-')) continue;
    const timing=/^Round (\d+) own movement, if the match continues and the live legal menu exposes this unit\.$/u.exec(e.earliestTiming);
    if (timing) verified.set(e,{round:Number(timing[1]),target:e.targetOrRoute});
  }
  if (!verified.size) return entries;
  const preferred=[...verified.keys()].reverse();
  return entries.filter(entry=>{
    if (entry?.actionType!=='deploy' || !['conditional','committed','needs_information'].includes(entry.status)) return true;
    const timing=String(entry.earliestTiming);
    const round=/\bround\s+(\d+)\b|第\s*(\d+)\s*(?:轮|回合)/iu.exec(timing);
    if (!round || !/\bmovement\b|移动/u.test(timing.toLowerCase())) return true;
    const target=String(entry.targetOrRoute).toLowerCase();
    const tokens=target.split(/[^a-z0-9_-]+/u);
    const canonical=preferred.find(e=>{
      const key=verified.get(e);
      return e.intendedUnitId===entry.intendedUnitId && key.round===Number(round[1]||round[2])
        && (target===String(key.target).toLowerCase() || tokens.includes(String(key.target).toLowerCase()));
    });
    return !canonical || entry===canonical;
  });
}

export const RESERVE_FIELD_TOOL = 'correct_reserve_field';

function repairError(message) {
  return Object.assign(new Error(message), {code:'PLANNER_RESERVE_FIELD_REPAIR_INVALID'});
}

// Materialize a field edit against the retained model proposal; the caller runs the full planner again.
export function applyReserveFieldEdit(edit, source) {
  if (!source || source.field==='movementChoice' || !edit || typeof edit!=='object' || edit.reserveEditKey !== source.key || edit.field !== source.field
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
      if (field==='plannedFollowUpActions') {
        if (!raw.lifecycleAssessment || !Array.isArray(value)) throw repairError('Supply the revised follow-ups for this choice.');
        raw.lifecycleAssessment.plannedFollowUpActions=value;
      } else if (field==='forfeitedCurrentActionTypes') {
        if (!raw.lifecycleAssessment || !Array.isArray(value) || !value.length || value.some(v=>typeof v!=='string'))
          throw repairError('Confirm the action types forfeited by the retained Pass.');
        raw.lifecycleAssessment.forfeitedCurrentActionTypes=value;
        raw.lifecycleAssessment.acknowledgesForfeitedCurrentActions=true;
      } else if (field==='passJustification') {
        if (!value || Object.keys(value).length!==2 || !Object.hasOwn(value,'immediatePassBenefit') || !Object.hasOwn(value,'laterUse'))
          throw repairError('Supply the immediate payoff and/or the conditional next-window use for the retained Pass.');
        Object.assign(raw.reserveComparison,value);
      } else if (field==='reserveComparison') raw.reserveComparison=value;
      else raw.reserveComparison[field]=value;
    }
  }
  return raw;
}

export function reserveFieldTool(source, reserveSchema, lifecycleSchema) {
  if (!source || !reserveSchema || source.field==='movementChoice') return [];
  const fields=reserveSchema.anyOf[0].properties;
  const fieldSchema = field => field==='actionSelection'
    ? objectSchema({kind:enums(['measured']),ref:enums([source.measuredRef])})
    : field==='plannedFollowUpActions' ? lifecycleSchema?.properties.plannedFollowUpActions
    : field==='forfeitedCurrentActionTypes' ? lifecycleSchema?.properties.forfeitedCurrentActionTypes
    : field==='passJustification' ? objectSchema({immediatePassBenefit:fields.immediatePassBenefit,laterUse:fields.laterUse})
    : field==='reserveComparison' ? reserveSchema : fields[field];
  const value=source.field==='reserveFields' ? objectSchema(Object.fromEntries(source.fields.map(f=>[f,fieldSchema(f)]))) : fieldSchema(source.field);
  if (!value) return [];
  return [{type:'function',function:{name:RESERVE_FIELD_TOOL,strict:true,
    description:'Keep your selected action and correct only the named field. Everything else is retained and revalidated. To change the strategy, use submit_planning and explain the board tradeoff.',
    parameters:objectSchema({reserveEditKey:enums([source.key]),field:enums([source.field]),value,
      reason:words('Why does the original choice still serve the plan after correcting this field?')})}}];
}
