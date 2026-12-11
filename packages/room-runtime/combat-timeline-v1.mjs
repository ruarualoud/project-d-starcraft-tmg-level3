export const COMBAT_TIMELINE_JOURNAL_WINDOW = 48;

const text = (...values) => values.find(value => typeof value === "string" && value.length) ?? null;
const number = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
const rolls = values => Array.isArray(values)
  ? values.map(value => typeof value === "number" ? value : value?.outcome)
    .filter(value => Number.isSafeInteger(value) && value >= 1 && value <= 6)
  : [];

function nativeAttack(action) {
  // Public transitions wrap native actions as they pass through the product and
  // the rules components. The hit-pool action also wraps its declared attack.
  let cursor = action;
  const result = {};
  for (let depth = 0; cursor && depth < 8; depth++) {
    if (cursor.actionType === "declare_melee_attack_before_target_reaction") result.meleeDeclaration = true;
    for (const key of ["pieceId", "targetId", "weaponName", "batchIndex", "actionType", "sideKey", "abilityName"]) {
      if (cursor[key] != null) result[key] = cursor[key];
    }
    cursor = cursor.attackAction ?? cursor.sourceAction;
  }
  return result;
}

const reactionEvents = new Set([
  "reaction_window_opened", "reaction_priority_advanced", "reaction_priority_passed",
  "reaction_ability_resolved", "reaction_resource_paid", "reaction_source_card_exhausted", "reaction_window_closed",
]);
const automaticEvents = new Set(["fire_wall_triggered_before_movement", "automatic_hits_armour_prepared",
  "automatic_hits_armour_pool_rolled", "automatic_hits_saved_pools_resumed", "automatic_hits_damage",
  "automatic_hits_complete", "fire_wall_movement_resumed"]);
const activeEffectEvents = new Set([
  "active_ability_effect_applied", "characteristic_status_effect_applied",
  "range_debuff_applied", "coordinated_strike_applied", "marked_target_first_weapon_applied",
  "targeted_melee_critical_applied", "broodmother_effect_applied", "farsight_applied",
  "feedback_applied", "raven_anti_armour_debuff_applied", "ranged_reaction_hit_debuff_applied",
]);
const correctionEvents = new Set(["battle_correction_proposed", "battle_correction_applied", "battle_correction_declined"]);
const conversionEvents = new Set([
  "ranged_tough_choice_committed", "melee_tough_choice_committed",
  "ranged_precision_choice_committed", "melee_precision_choice_committed",
]);
const indices = values => Array.isArray(values) ? values.filter(value => number(value) !== null) : null;

export function combatTimelineContextV1(state) {
  const window = state.pendingOfficialReactionWindow;
  const effects = [
    ...(state.officialReactionResolutionHistory ?? []).flatMap(row => row.effects ?? []),
    ...(state.pieces ?? []).flatMap(piece => piece.officialAbilityEffects ?? []),
  ];
  const cards = Object.values(state.cardResources ?? {}).flat();
  return {
    effects: new Map([...effects, ...(window?.effects ?? [])].map(effect => [effect.effectHash, effect])),
    reactionNames: new Map((state.officialReactionFamilySourceBundle?.routes ?? []).map(row => [row.definitionId, row.abilityName])),
    cardNames: new Map(cards.map(card => [card.cardInstanceId, card.cardName])),
    openReaction: window ? { trigger: window.triggerKind, sideKey: window.prioritySideKeys?.[window.priorityIndex] } : null,
  };
}

function annotationFor(event, attack, batch, context, revision) {
  const reaction = reactionEvents.has(event.type);
  const payment = ["ability_resource_paid", "relocation_resource_paid"].includes(event.type);
  const automatic = automaticEvents.has(event.type);
  const activeEffect = automatic || activeEffectEvents.has(event.type);
  const correction = correctionEvents.has(event.type);
  const conversion = conversionEvents.has(event.type);
  if (!reaction && !payment && !correction && !conversion && !activeEffect) return null;
  const effect = context.effects?.get(event.effectHash);
  const modifiers = { ...effect, ...event.rollEffect };
  const cardIds = event.exhaustedCardInstanceIds ?? (event.cardInstanceId ? [event.cardInstanceId] : []);
  const bindBatch = (reaction || conversion || event.type === "ranged_reaction_hit_debuff_applied") && batch;
  return {
    kind: correction ? "correction" : conversion ? "conversion" : payment ? "payment" : activeEffect ? "effect" : "reaction",
    attackKind: bindBatch ? batch.attackKind : null,
    attackerId: bindBatch ? batch.attackerId : null,
    targetId: bindBatch ? text(event.targetId, effect?.targetPieceId, batch.targetId)
      : activeEffect ? text(event.targetId, event.targetPieceId, effect?.targetPieceId, event.pieceId) : null,
    weapon: bindBatch ? batch.weapon : null, batchIndex: bindBatch ? batch.batchIndex : null,
    dice: automatic && rolls(event.armourRolls ?? event.armourFacts?.armourRolls).length
      ? [{pool:"armour",faces:rolls(event.armourRolls ?? event.armourFacts?.armourRolls)}] : [],
    damage: automatic ? number(event.stages?.totalDamage ?? event.stages?.damage?.totalDamage) : null,
    remainingDamage: automatic ? number(event.postDamageMarker) : null,
    casualtyCount: automatic && Array.isArray(event.casualtyModelIds) ? event.casualtyModelIds.length : null,
    removedModelIds: automatic ? (event.casualtyModelIds ?? []).filter(id => typeof id === "string") : [],
    completedBatchCount: null, defenderSideKey: null, continues: false,
    explanation: { event: event.type, trigger: text(event.triggerKind),
      sideKey: text(event.sideKey, event.prioritySideKey, attack.sideKey),
      ability: text(event.abilityName, effect?.abilityName, context.reactionNames?.get(event.definitionId), attack.abilityName, event.effectKind),
      source: text(effect?.sourceInstanceId, event.sourceInstanceId),
      duration: text(event.effectDuration, effect?.effectDuration),
      resource: text(event.resourceType), cost: number(event.resourceCost),
      cards: Array.isArray(cardIds) ? cardIds.map(id => context.cardNames?.get(id) ?? id) : [],
      modifiers: Object.fromEntries(["tough", "dodge", "damageReduction", "chargeDistanceModifier",
        "maximumWeaponDamage", "evadeThreshold", "damagePerHit", "automaticHits", "weaponDamage",
        "evadeModifier", "hitModifier", "speedModifier", "speedBuff", "precision", "evadeEligible", "pinpoint", "lockedIn"]
        .filter(key => ["number", "boolean"].includes(typeof modifiers[key])).map(key => [key, modifiers[key]])),
      converted: indices(event.convertedFailedArmourDieIndices ?? event.convertedFailedHitDieIndices),
      ...(correction ? { correction: event.correction ?? null } : {}),
    },
    ...(bindBatch && revision < batch.revision ? { batchIndex: null } : {}),
  };
}

function dieEvidence(event, stages, pool, faces) {
  const node = stages?.[pool];
  const facts = pool === "armour" ? event.armourFacts : null;
  const threshold = number(node?.threshold ?? node?.effectiveThreshold ?? facts?.armourThreshold
    ?? stages?.[pool === "hit" ? "hitThreshold" : pool === "armour" ? "armourThreshold" : "evadeThreshold"]);
  const byDie = Array.isArray(node?.thresholdByDieIndex) ? node.thresholdByDieIndex : null;
  const failed = indices(node?.failedDieIndices ?? node?.failedHitDieIndices ?? facts?.failedDieIndices
    ?? (pool === "hit" ? stages?.failedHitDieIndices ?? event.failedHitDieIndices
      : pool === "armour" ? stages?.failedArmourDieIndices ?? node?.failedArmourDieIndices : null));
  const converted = indices(node?.convertedFailedHitDieIndices ?? node?.convertedFailedArmourDieIndices ?? node?.convertedFailedDieIndices
    ?? (pool === "hit" ? stages?.convertedFailedHitDieIndices : pool === "armour" ? stages?.convertedFailedArmourDieIndices : null)) ?? [];
  const successes = number(pool === "hit" ? node?.hits ?? stages?.hits
    : pool === "armour" ? node?.saves ?? stages?.armourSaves ?? facts?.originalSaves
      : pool === "evade" ? node?.saves ?? stages?.evadeSaves : null);
  const verdicts = faces.map((face, index) => {
    if (converted.includes(index)) return "converted";
    if (failed) return failed.includes(index) ? "failed" : "success";
    const gate = number(byDie?.[index]) ?? threshold;
    if (gate === null || !["hit", "armour", "evade"].includes(pool)) return null;
    return face === 6 || face !== 1 && face >= gate ? "success" : "failed";
  });
  const shownSuccesses = verdicts.filter(value => value === "success" || value === "converted").length;
  const reconciled = successes === null || shownSuccesses === successes;
  return { threshold, thresholds: byDie, successes, verdicts: reconciled ? verdicts : [], converted,
    ...(facts && number(facts.maximumConvertedDice) > 0 && failed ? {
      remainingArmourFailures: { min: Math.max(0, failed.length - facts.maximumConvertedDice), max: failed.length },
    } : {}),
  };
}

function projectedEvent(event, attack, previous) {
  const kind = {
    ranged_attack_declared: "declared",
    melee_attack_declared: "declared",
    ranged_attack_redirected: "declared",
    ranged_precision_hit_pool_rolled: "hit",
    melee_hit_pool_rolled: "hit",
    melee_armour_pool_rolled: "armour",
    ranged_armour_pool_rolled_pending_tough: "armour",
    ranged_attack_roll_resolved_pending_defender_casualty: "allocation",
    blast_template_casualties_pending: "allocation",
    melee_attack_roll_resolved_pending_defender_casualty: "allocation",
    close_combat_attack: "settled",
    impact_damage: "settled",
    melee_sidearm_sequence_finished: "finished",
    ranged_attack: "settled",
    ranged_attack_sequence_finished: "finished",
    ranged_batch_skipped: "skipped",
    blast_template_batch_skipped: "skipped",
  }[event.type];
  if (!kind) return null;
  const ongoing = previous && ["declared", "hit", "armour", "allocation"].includes(previous.kind) ? previous : null;
  const attackerId = text(event.attackerPieceId, event.pieceId, attack.pieceId, ongoing?.attackerId);
  const sameBatch = ongoing?.attackerId === attackerId ? ongoing : null;
  const targetId = kind === "finished" ? null
    : text(event.targetPieceId, event.targetId, attack.targetId, sameBatch?.targetId);
  const weapon = kind === "finished" ? null : text(event.weaponName, attack.weaponName, sameBatch?.weapon);
  const attackKind = event.type === "impact_damage" || attack.actionType === "resolve_impact" ? "impact"
    : event.type === "close_combat_attack" || event.type.startsWith("melee_") || attack.actionType === "fight"
      ? "melee" : "ranged";
  const batchIndex = number(event.batchIndex ?? attack.batchIndex ?? sameBatch?.batchIndex);
  const stages = event.stages;
  const flatDamageDice = Number(stages?.bypassedArmourDice) + Number(stages?.armourDice)
    - Number(stages?.armourSaves) - Number(stages?.evadeSaves);
  const dice = [
    ["hit", event.hitRolls ?? stages?.hit?.rolls ?? stages?.hitRolls],
    ["surge", event.surgeRolls ?? stages?.effects?.surgeRolls ?? stages?.surgeRolls],
    ["armour", event.armourFacts?.armour?.rolls ?? event.armourFacts?.armourRolls ?? event.armourRolls ?? stages?.armour?.rolls ?? stages?.armourRolls],
    ["evade", event.evadeRolls ?? stages?.evade?.rolls ?? stages?.evadeRolls],
  ].flatMap(([pool, values]) => {
    const faces = rolls(values);
    return faces.length ? [{ pool, faces, ...(pool !== "surge" ? { evidence: dieEvidence(event, stages, pool, faces) } : {}) }] : [];
  });
  if (!dice.length && kind === "allocation") {
    const faces = rolls(event.chanceReveals);
    if (faces.length) dice.push({ pool: "revealed", faces });
  }
  return {
    kind, attackKind, attackerId, targetId, weapon, batchIndex, dice,
    damage: number(event.totalDamage ?? stages?.damage?.totalDamage ?? stages?.totalDamage),
    remainingDamage: number(event.postDamageMarker),
    casualtyCount: number(event.casualtyCount),
    defenderSideKey: text(event.defenderSideKey, event.ownerSideKey),
    removedModelIds: kind === "settled" && Array.isArray(event.casualtyModelIds)
      ? event.casualtyModelIds.filter(id => typeof id === "string") : [],
    completedBatchCount: number(event.completedBatchCount),
    continues: event.sequenceContinues === true,
    resolution: stages ? {
      damageDice: number(stages.damage?.damagePoolDice ?? stages.evade?.confirmedDamageDice ?? flatDamageDice),
      damagePerDie: number(stages.damage?.damagePerDie ?? stages.damagePerDie),
      bypassedArmour: number(stages.effects?.bypassedArmourHits ?? stages.bypassedArmourDice),
      attackDiceBefore: number(stages.effects?.attackPoolRemoval?.attackPoolDiceBeforeRemoval),
      attackDiceAfter: number(stages.hit?.dice ?? stages.hit?.rolls?.length),
      dodge: number(stages.effects?.dodge ?? stages.dodge),
      surgeMatched: stages.effects?.surgeMatched === true,
      surgeCapacity: number(stages.effects?.surgeCapacity ?? stages.surgeResult),
      pierceMatched: stages.effects?.pierceMatched === true,
      pierceDamage: number(stages.effects?.pierceDamage),
      burstFire: stages.effects?.burstFireApplied === true,
      lockedIn: stages.effects?.lockedInApplied === true,
      antiEvade: number(stages.effects?.antiEvadeApplied ? stages.effects.antiEvadeModifier : null),
    } : null,
  };
}

export function projectCombatTimelineV1(journal, room, sequence, context = {}) {
  const entries = [];
  let activeBatch = null;
  let priorBatch = null;
  for (const { sequence: ordinal, payload } of journal) {
    if (ordinal > room.publicJournalSequence || payload?.type !== "accepted_transition") continue;
    const receipt = payload.payload;
    if (!receipt || receipt.postStateRevision > room.stateRevision || !Array.isArray(receipt.events)) continue;
    const attack = nativeAttack(receipt.action);
    const meleeContinues = receipt.events.some(event => event?.type === "melee_sidearm_batch_completed"
      && event.remainingProfileKeys?.length > 0);
    const events = attack.meleeDeclaration
      ? [{ type: "melee_attack_declared" }, ...receipt.events] : receipt.events;
    for (const [index, event] of events.entries()) {
      if (!event) continue;
      const revision = receipt.postStateRevision;
      const annotation = annotationFor(event, attack, activeBatch ?? (priorBatch?.continues ? priorBatch : null), context, revision);
      if (annotation) {
        entries.push({ id: `${ordinal}:${index}`, revision, ...annotation });
        continue;
      }
      const row = projectedEvent(event, attack, activeBatch ?? entries.at(-1));
      if (!row) continue;
      const sameActor = batch => batch?.attackerId && batch.attackerId === row.attackerId && batch.attackKind === row.attackKind;
      if (row.kind === "finished") {
        activeBatch = null;
        priorBatch = null;
      } else {
        const previous = sameActor(activeBatch) ? activeBatch : null;
        const continued = sameActor(priorBatch) ? priorBatch : null;
        const sameWeapon = previous && (!row.weapon || !previous.weapon || previous.weapon === row.weapon);
        const sameReceipt = continued?.revision === revision;
        row.batchIndex ??= sameWeapon ? previous.batchIndex
          : sameReceipt ? continued.batchIndex : continued?.continues ? continued.batchIndex + 1 : 0;
        if (row.kind === "settled" || row.kind === "skipped") {
          priorBatch = { ...row, revision, continues: row.continues || (row.attackKind === "melee" && meleeContinues) };
          activeBatch = null;
        } else {
          activeBatch = row;
        }
      }
      entries.push({ id: `${ordinal}:${index}`, revision, ...row });
    }
  }
  const lastAttack = entries.findLast(entry => !entry.explanation);
  const sequenceOpen = sequence?.pieceId && sequence.pieceId === lastAttack?.attackerId;
  return {
    roomId: room.roomId, stateRevision: room.stateRevision, stateHash: room.stateHash,
    entries: entries.slice(-18),
    sequenceOpen: Boolean(sequenceOpen),
    openReaction: context.openReaction ?? null,
  };
}
