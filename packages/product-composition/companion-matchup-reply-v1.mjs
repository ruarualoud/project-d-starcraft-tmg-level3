const VOICES = {
  sarah_kerrigan: {
    pressure: ['让他先暴露弱点', 'Make him show you the weakness first'],
    measured: ['先把主动权攥在手里', 'Keep the initiative in your hands'],
  },
  jim_raynor: {
    fireline: ['别白送他一个好靶子', 'Don’t hand him a clean shot'],
    practical: ['听我的，先稳住阵脚', 'Take it from me: get your footing first'],
  },
  zagara: {
    pressure: ['先把主动权抓回来', 'Take the initiative back'],
    conserve: ['盘点手里的虫群', 'Count the forces we can spare'],
  },
  nova_terra: {
    verify: ['先确认能看到什么', 'Confirm what we can see'],
    window: ['窗口确认再动', 'Move when the window is verified'],
  },
  artanis: {
    coordinate: ['让各部彼此照应', 'Keep each contingent in support'],
    objective: ['稳住我们要达成的目标', 'Keep our objective in reach'],
  },
  zeratul: {
    verify: ['先找能证实的破绽', 'First find a weakness we can confirm'],
    patience: ['为下一步留条路', 'Leave a path for what comes next'],
  },
  default: {
    direct: ['先看清局面', 'Read the table first'],
    patient: ['留一步变招的余地', 'Leave yourself room to change course'],
  },
};

const APPROACHES = {
  force_position: ['分开施压，逼对手先亮出部署意图', 'Spread the pressure and make the opponent reveal their deployment'],
  cut_support: ['牵制主目标，支援露出来时优先拆支援', 'Keep the main target occupied and pick off support if it exposes itself'],
  protect_supply: ['保存补给，等对手露出可打的目标再交换', 'Preserve supply and trade only when the opponent exposes a target'],
};
const EXPECTED_FIELDS = ['approach', 'unitIds', 'markerId', 'voice'];
const OPTION_FIELDS = ['approach', 'unitIds', 'markerId'];
const CHOICE_FIELDS = ['optionId', 'reason', 'voice'];
const REASONS = {
  force_position: {
    reveal_deployment: ['先看坦克落哪边，再决定把主力压到哪边', 'see where the tank commits before committing the main force'],
    keep_options_open: ['保留两路选择，避免全军被同一炮位牵制', 'keep two options open so one firing position cannot pin the whole force'],
  },
  cut_support: {
    punish_exposed_support: ['支援一旦露头，就有机会先削弱坦克周围的保护', 'exposed support is a chance to weaken the tank’s protection first'],
    take_supply_without_tank: ['尽量从暴露的支援拿补给分，不和坦克比谁先吃亏', 'take supply points from exposed support instead of forcing a trade with the tank'],
  },
  protect_supply: {
    deny_supply: ['先保住自己的补给，别在得分机会不明时送给对手', 'keep your supply intact until there is a worthwhile trade'],
    wait_for_a_trade: ['等有经预览确认的机会，再拿有把握的交换', 'wait for a Preview-confirmed opportunity before trading'],
  },
};
const ON_TABLE_PRESSURE = ['分开施压，给坦克另一侧留出牵制选择', 'Spread the pressure and keep a second angle available against the deployed tank'];
const ON_TABLE_PRESSURE_REASONS = {
  keep_options_open: REASONS.force_position.keep_options_open,
  pressure_deployed_position: ['坦克位置已经知道，先给对手多一个需要防的方向，再用预览确认哪边可走', 'the tank’s position is known, so make the opponent consider another direction and confirm the route in Rules Preview'],
};
const isRecord = value => value && typeof value === 'object' && !Array.isArray(value);

function tacticFor(approach, onTable, language) {
  return (onTable && approach === 'force_position' ? ON_TABLE_PRESSURE : APPROACHES[approach])[language];
}

function reasonsFor(approach, onTable) {
  return onTable && approach === 'force_position' ? ON_TABLE_PRESSURE_REASONS : REASONS[approach];
}

function proposalOf(text) {
  if (typeof text !== 'string' || text.length > 4096) return null;
  try {
    const value = JSON.parse(text);
    return isRecord(value) ? value : null;
  } catch {
    return null;
  }
}

function scoringOf(mission, zh) {
  const rules = mission?.coverage === 'current_bound_mission_card' ? mission.profile?.scoringRules : null;
  const supply = rules?.commonRules?.find(rule => rule.kind === 'destroyed_enemy_supply_vp'
    && rule.startsRound === 1 && rule.timing === 'end_of_round_scoring'
    && Number.isSafeInteger(rule.vpPerDestroyedEnemySupply) && rule.vpPerDestroyedEnemySupply > 0);
  if (!supply) return { text: zh ? '首轮计分需要核对当前任务卡' : 'Check the current mission card for round-one scoring', source: null };
  const vp = supply.vpPerDestroyedEnemySupply;
  let text = zh ? '第 1 轮结束时每摧毁 1 点敌方补给得 ' + vp + ' VP'
    : 'At the end of round 1, score ' + vp + ' VP per enemy supply destroyed';
  const objective = rules.objectiveRules?.find(rule => rule.kind === 'sabotage_level_marker_control_vp'
    && rule.markerController === 'scoring_side' && Number.isSafeInteger(rule.startsRound)
    && rule.startsRound > 1 && Number.isSafeInteger(rule.vpPerSabotageLevel) && rule.vpPerSabotageLevel > 0
    && rule.permittedAffinities?.length === 2 && rule.permittedAffinities.includes('neutral') && rule.permittedAffinities.includes('opponent'));
  if (objective) text += zh
    ? '，从第 ' + objective.startsRound + ' 轮起，控制中立或对方颜色的标记另按破坏等级每级得 ' + objective.vpPerSabotageLevel + ' VP'
    : '; from round ' + objective.startsRound + ', each controlled neutral or enemy-color marker also scores '
      + objective.vpPerSabotageLevel + ' VP per sabotage level';
  return { text, source: { recordKey: mission.profile.recordKey, profileHash: mission.provenance?.missionScoringProfileHash,
    roundOneVpPerEnemySupply: vp, ...(objective ? { objectiveStartsRound: objective.startsRound } : {}) } };
}

function matchupSituation(state, targets, onTable, zh) {
  const phase = state.phase === 'start_of_round' ? (zh ? '开始阶段' : ' opening')
    : state.phase ? ' ' + state.phase : '';
  const mission = state.mission?.name || (zh ? '本局任务' : 'current mission');
  const round = Number.isSafeInteger(state.round) ? (zh ? '第 ' + state.round + ' 轮' : ' round ' + state.round) + phase : '';
  const location = {
    reserve: zh ? '仍在预备区' : 'still in reserve',
    destroyed: zh ? '已摧毁' : 'destroyed',
  };
  const targetText = targets.map(unit => unit.name
    + (Number.isSafeInteger(unit.currentModels) ? (zh ? '（' + unit.currentModels + ' 个模型）' : ' (' + unit.currentModels + ' models) ') : ' ')
    + (onTable.has(unit.id) ? (zh ? '已上桌' : 'on the table')
      : location[unit.location] || (zh ? '落位尚未确认' : 'placement unconfirmed')));
  return zh ? '现在是《' + mission + '》' + round + '，'
    + (targetText.length ? '对方的 ' + targetText.join('、') : '尚未核实点名的敌方目标')
    : mission + round + ': ' + (targetText.length ? 'enemy ' + targetText.join(', ') : 'the named enemy target is unconfirmed');
}

// The model selects references and phrasing. Only these server-owned fields
// can introduce a unit, marker, rule, or geometry claim into the conversation.
function boardSources(roomContext) {
  const { workbench, state } = roomContext;
  const { matchup } = workbench;
  const seat = roomContext.viewer.seatKey;
  const friendlyIds = new Set(matchup.ownUsableUnitIds);
  const hostileIds = new Set(matchup.opponentTargetUnitIds);
  const friendly = new Map(workbench.units.filter(unit => friendlyIds.has(unit.id) && unit.sideKey === seat
    && unit.location !== 'destroyed' && unit.currentModels > 0).map(unit => [unit.id, unit]));
  const targets = workbench.units.filter(unit => hostileIds.has(unit.id) && unit.sideKey !== seat);
  const markers = new Map((state.missionMarkers || []).filter(marker => marker.isActivated && !marker.isRemoved
    && Number.isSafeInteger(marker.number)).map(marker => [marker.id, marker]));
  return { friendly, targets, markers };
}

function checkOption(proposal, friendly, markers) {
  const issues = [];
  if (typeof proposal.approach !== 'string' || !Object.hasOwn(APPROACHES, proposal.approach)) issues.push('APPROACH_NOT_ALLOWED');
  if (!Array.isArray(proposal.unitIds) || proposal.unitIds.length > 2
    || proposal.unitIds.length === 0 && friendly.size > 0 || new Set(proposal.unitIds).size !== proposal.unitIds.length) {
    issues.push('UNIT_SELECTION_INVALID');
  } else if (proposal.unitIds.some(id => typeof id !== 'string' || !friendly.has(id))) issues.push('UNIT_NOT_ON_FRIENDLY_ROSTER');
  if (proposal.markerId !== null && !markers.has(proposal.markerId)) issues.push('MARKER_NOT_VISIBLE');
  return issues;
}

export function createSharedCompanionStrategyV1(roomContext, question, plan, judgingFocuses = []) {
  const { friendly, targets, markers } = boardSources(roomContext);
  const { state, workbench } = roomContext;
  const zh = /\p{Script=Han}/u.test(question);
  const targetOnTable = workbench.matchup.opponentTargetOnField === true;
  const openingCapacity = state.round === 1 && state.phase === 'start_of_round'
    && !(workbench.deployment?.battlefield || []).length ? workbench.matchup.startingSupply : null;
  const tactic = key => tacticFor(key, targetOnTable, zh ? 0 : 1);
  // The planner sees a single selectable key, even for repeated unit types.
  // Exact instance IDs and unique names/types can be normalized to that same
  // owned instance; ambiguous names and every opposing reference stay invalid.
  const ownProfiles = [...friendly.values()].map((unit, index) => ({ ...unit, selectionKey: 'u' + (index + 1) }));
  const bySelectionKey = new Map(ownProfiles.map(unit => [unit.selectionKey, unit.id]));
  const aliases = new Map();
  for (const unit of ownProfiles) for (const alias of new Set([unit.unitId, unit.name].filter(Boolean).map(key => key.toLowerCase()))) {
    aliases.set(alias, aliases.has(alias) ? null : unit.id);
  }
  function canonicalReference(ref) {
    if (typeof ref !== 'string') return ref;
    return bySelectionKey.get(ref) ?? (friendly.has(ref) ? ref : aliases.get(ref.trim().toLowerCase()) ?? ref);
  }
  function fitsOpening(ids) {
    const costs = ids.map(id => friendly.get(id)).filter(unit => unit.location === 'reserve').map(unit => unit.currentSupply);
    return !Number.isFinite(openingCapacity) || costs.every(Number.isFinite)
      && costs.reduce((sum, cost) => sum + cost, 0) <= openingCapacity;
  }
  function boardFallback(approach) {
    const ranged = unit => unit.weapons.some(weapon => weapon.phase === 'assault' && Number.isFinite(weapon.range));
    const cost = unit => Number.isFinite(unit.currentSupply) ? unit.currentSupply : Infinity;
    const ranking = approach === 'protect_supply' ? (a, b) => cost(a) - cost(b)
      : (a, b) => Number(ranged(b)) - Number(ranged(a)) || cost(a) - cost(b);
    const preferred = [...ownProfiles].sort(ranking);
    const chosen = [];
    for (const unit of preferred) {
      if (chosen.length === (approach === 'protect_supply' ? 1 : 2)) break;
      if (approach === 'force_position' && chosen.length === 1 && ranged(unit) === ranged(friendly.get(chosen[0]))) continue;
      if (fitsOpening([...chosen, unit.id])) chosen.push(unit.id);
    }
    const marker = [...markers.values()].find(row => row.affinityColour === 'neutral');
    return { approach, unitIds: chosen, markerId: marker?.id ?? null };
  }
  const facts = { round: state.round, phase: state.phase, mission: state.mission, missionRules: state.missionRules?.profile,
    map: workbench.scenario?.map, deployment: workbench.deployment, openingCapacity,
    opposingRoster: (workbench.roster || []).filter(unit => unit.sideKey !== roomContext.viewer.seatKey),
    ownProfiles, opposingTargets: targets, opposingTargetPositions: workbench.matchup.opponentTargetPositions,
    activeMarkers: [...markers.values()],
    scoring: state.scores, lineOfSight: 'unverified', ownPublishedPlan: plan,
    ...(judgingFocuses.length ? {companionEvaluationFocuses: judgingFocuses} : {}) };
  const messages = [
    { role: 'system', content: 'You are the shared read-only tabletop strategy adviser. Offer up to six materially different conditional options to the authenticated player, aiming for four to six when facts support meaningful differences and covering different approaches. Options in the same approach must differ in real unit commitments or marker; changing order does not count. Use the companions’ evaluation focuses to include meaningful tradeoffs in tempo, support, and commitments. Every companion sees the same menu; do not prescribe which one they choose or manufacture weak alternatives to fill the count. Use the current board and any attached same-seat published Plan as advisory intent; the board and rule facts override it. An unavailable Plan is no baseline. Select ONLY the selectionKey values (such as u1) from ownProfiles, never names, cards or enemy IDs. Consider printed weapons, mission, available groups and deployment capacity. Do not infer placement, paths, line of sight or action legality. Pure strategy; no character dialogue. Return a serialized JSON object inside channels.companion_reply.text with exactly {"options":[{"approach":"<key>","unitIds":["<own selectionKey>"],"markerId":null}]}. Select one or two distinct groups per option, and a visible active marker ID or null. Available approaches: '
      + JSON.stringify(Object.fromEntries(Object.keys(APPROACHES).map(key => [key, tactic(key)]))) },
    { role: 'system', content: JSON.stringify({ battlefieldAndPlan: facts }) },
    { role: 'user', content: question },
  ];
  function resolve(text) {
    const body = proposalOf(text);
    const accepted = [];
    const rejected = [];
    const seen = new Set();
    const seenOptions = new Set();
    const optionSignature = row => JSON.stringify([row.approach,[...row.unitIds].sort(),row.markerId]);
    const validEnvelope = body && Object.keys(body).length === 1 && Array.isArray(body.options) && body.options.length <= 6;
    if (!validEnvelope) rejected.push(['MALFORMED_STRATEGY_OUTPUT']);
    const append = (row, source) => {
      seen.add(row.approach);
      seenOptions.add(optionSignature(row));
      accepted.push({ id: 'option-' + (accepted.length + 1), approach: row.approach, unitIds: row.unitIds,
        markerId: row.markerId, source });
    };
    for (const raw of validEnvelope ? body.options : []) {
      const row = isRecord(raw) && Array.isArray(raw.unitIds)
        ? { ...raw, unitIds: raw.unitIds.map(canonicalReference) } : raw;
      const errors = isRecord(row) ? checkOption(row, friendly, markers) : ['MALFORMED_OPTION'];
      if (isRecord(row) && Object.keys(row).some(key => !OPTION_FIELDS.includes(key))) errors.push('UNSUPPORTED_FIELD');
      if (!errors.length) {
        if (!row.unitIds.length) errors.push('NO_FRIENDLY_GROUPS');
        else if (seenOptions.has(optionSignature(row))) errors.push('DUPLICATE_OPTION');
        if (!fitsOpening(row.unitIds)) errors.push('EXCEEDS_PRINTED_OPENING_SUPPLY');
      }
      if (errors.length) { rejected.push(errors); continue; }
      append(row, 'planner');
    }
    if (accepted.length < 2) for (const approach of Object.keys(APPROACHES)) {
      if (seen.has(approach)) continue;
      const row = boardFallback(approach);
      if (row.unitIds.length && !checkOption(row, friendly, markers).length && fitsOpening(row.unitIds)) append(row, 'board_fallback');
    }
    return { options: accepted, rejected, planStatus: plan.status, planHash: plan.planHash || null };
  }
  return { messages, resolve };
}

export function createCompanionMatchupReplyV1(roomContext, packageId, question, shared = null, tacticalPreference = '') {
  const { workbench, state } = roomContext;
  const { friendly, targets, markers } = boardSources(roomContext);
  const slug = packageId.split('.').at(-1);
  const voices = Object.hasOwn(VOICES, slug) ? VOICES[slug] : VOICES.default;
  const zh = /\p{Script=Han}/u.test(question);
  const language = zh ? 0 : 1;
  const targetOnTable = workbench.matchup.opponentTargetOnField === true;
  const finish = zh ? '。' : '.';
  const scoring = scoringOf(state.missionRules, zh);
  const situation = matchupSituation(state, targets, new Set(workbench.deployment?.battlefield || []), zh);
  const precision = targets.length > 0 && targets.every(unit => unit.location === 'reserve')
    ? (zh ? '等双方落位后用规则预览核对射线' : 'Check line of sight with Rules Preview after placement')
    : (zh ? '射线尚未核实，出手前用规则预览确认' : 'Line of sight is unverified; use Rules Preview before attacking');

  const optionMenu = shared?.options?.length ? shared.options : null;
  const voiceMenu = JSON.stringify(Object.fromEntries(Object.entries(voices).map(([key, value]) => [key, value[language]])));
  const outputGuidance = optionMenu ? [
    'Select independently from the same server-validated, conditional strategy options. Use your character’s judgment. Agree with another character if you independently favor the same option. Never invent another option or repeat someone else’s reply.',
    ...(tacticalPreference ? ['Tactical judgment preference (advisory; never a board fact, a rule, or a required choice): ' + tacticalPreference] : []),
    'Return exactly {"optionId":"<id>","reason":"<one reason key offered by that option>","voice":"<key>"} as JSON serialized inside channels.companion_reply.text. Choose the reason you actually value. The server renders the reason, verified facts and wording.',
    'Evaluate the options using the current target position and the same-seat Plan’s priorities if present. A Plan is advisory; precise movement and shooting still require Rules Preview.',
    JSON.stringify({ options: optionMenu.map(row => ({ ...row, tactic: tacticFor(row.approach, targetOnTable, language),
      reasons: Object.fromEntries(Object.entries(reasonsFor(row.approach, targetOnTable)).map(([key, value]) => [key, value[language]])) })),
      ownPublishedPlan: shared.advisoryPlan || {status:shared.planStatus, planHash:shared.planHash} }),
    'In-character opener choices: ' + voiceMenu,
  ].join('\n') : [
    'For this tabletop turn, return a compact JSON object serialized inside channels.companion_reply.text. The server renders the reply after checking it.',
    'Return exactly: {"approach":"<key>","unitIds":["<friendly instance id>"],"markerId":"<active marker id or JSON null>","voice":"<key>"}.',
    'Select one or two distinct friendly instance IDs from matchup.ownUsableUnitIds, or [] if no friendly groups are available. Never select a tactical card or opposing model.',
    'Select an active mission marker from state.missionMarkers if relevant; otherwise use null. The server supplies mission, phase, model names, scoring and line-of-sight language. Do not add any free text, scores or geometry fields.',
    'Approach choices: ' + JSON.stringify(Object.fromEntries(Object.entries(APPROACHES).map(([key, value]) => [key, value[language]]))),
    'In-character opener choices: ' + voiceMenu,
  ].join('\n');

  function resolve(text) {
    const raw = proposalOf(text);
    let proposal = raw;
    let reasonText = '';
    const issues = [];
    if (!raw) issues.push('MALFORMED_PROPOSAL');
    else {
      if (Object.keys(raw).some(key => !(optionMenu ? CHOICE_FIELDS : EXPECTED_FIELDS).includes(key))) issues.push('UNSUPPORTED_FIELD');
      if (typeof raw.voice !== 'string' || !Object.hasOwn(voices, raw.voice)) issues.push('VOICE_NOT_ALLOWED');
      if (optionMenu) {
        const chosen = optionMenu.find(row => row.id === raw.optionId);
        if (!chosen) issues.push('SHARED_OPTION_NOT_ALLOWED');
        else {
          proposal = { ...chosen, voice: raw.voice };
          const reasons = reasonsFor(chosen.approach, targetOnTable);
          if (typeof raw.reason !== 'string' || !Object.hasOwn(reasons, raw.reason)) issues.push('OPTION_REASON_NOT_ALLOWED');
          else reasonText = reasons[raw.reason][language];
        }
      }
      issues.push(...checkOption(proposal, friendly, markers));
    }
    const voiceFallback = issues.length === 1 && issues[0] === 'VOICE_NOT_ALLOWED';
    if (voiceFallback) issues.pop();
    const valid = issues.length === 0;
    const unitIds = valid ? proposal.unitIds : [];
    const usedVoice = valid && !voiceFallback ? proposal.voice : Object.keys(voices)[0];
    const marker = valid ? markers.get(proposal.markerId) : null;
    const unitNames = unitIds.map(id => friendly.get(id).name).join(zh ? '、' : ' and ');
    let plan = zh ? '先确认哪些编组能合法部署，再定第一步' : 'Confirm which groups can deploy before choosing the first move';
    if (valid && unitIds.length) {
      const approach = tacticFor(proposal.approach, targetOnTable, language);
      plan = zh ? '我会在部署许可后用 ' + unitNames + ' ' + approach
        : 'If deployment permits, I’d use ' + unitNames + '. ' + approach;
      if (reasonText) plan += (zh ? '，我看重的是' : '; my reason is to ') + reasonText;
      // Names and range come from the chosen profile, not the model's prose.
      const ranged = unitIds.map(id => friendly.get(id)).flatMap(unit => unit.weapons
        .filter(weapon => weapon.phase === 'assault' && Number.isFinite(weapon.range))
        .map(weapon => ({ unit, weapon })))[0];
      if (ranged) plan += zh
        ? '，' + ranged.unit.name + ' 的 ' + ranged.weapon.name + ' 面板射程是 ' + ranged.weapon.range + ' 英寸'
        : '; ' + ranged.unit.name + ' has a printed ' + ranged.weapon.range + '-inch range on ' + ranged.weapon.name;
    }
    const markerText = marker
      ? (zh ? '我会留意 ' + marker.number + ' 号' + (marker.affinityColour === 'neutral' ? '中立' : '') + '标记，'
        : 'Watch marker ' + marker.number + (marker.affinityColour === 'neutral' ? ' (neutral)' : '') + '; ') : '';
    const content = [
      voices[usedVoice][language] + (zh ? '，' : '. ') + situation, plan, markerText + precision, scoring.text,
    ].join(finish + (zh ? '' : ' ')) + finish;
    return { content, validation: {
      schemaVersion: 'companion_matchup_validation_v1', status: valid ? 'accepted' : 'withheld',
      issues, unitIds, markerId: marker?.id ?? null, approach: valid ? proposal.approach : null, voice: usedVoice,
      ...(voiceFallback ? {voiceFallback:true} : {}),
      ...(optionMenu ? { optionId: valid ? raw.optionId : null, reason: valid ? raw.reason : null } : {}),
      scoring: scoring.source, sightline: 'requires_rules_preview',
    } };
  }
  return { outputGuidance, resolve };
}
