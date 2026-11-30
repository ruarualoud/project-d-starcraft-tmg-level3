import assert from "node:assert/strict";
import test from "node:test";
import { canAssignCloseCombatDiceV1 } from "../product-composition/official-selected-roster-attack-allocation-contract-v1.mjs";
import { combatTimelineContextV1, projectCombatTimelineV1 } from "./combat-timeline-v1.mjs";
import { projectStarcraftTmgStateForViewerV3 } from "./in-memory-room-v1.mjs";

const receipt = (sequence, action, ...events) => ({
  sequence,
  payload: { type: "accepted_transition", payload: { postStateRevision: sequence, action, events } },
});

function project(journal) {
  return projectCombatTimelineV1(journal,
    { roomId: "test", stateRevision: journal.length, publicJournalSequence: journal.length }, null).entries;
}

test("successive ranged weapons keep distinct targets, dice, damage and removals", () => {
  const attacker = { actionType: "ranged_attack", pieceId: "goliath" };
  const rows = project([
    receipt(1, attacker, { type: "ranged_attack", weaponName: "Autocannon", targetId: "hydra", sequenceContinues: true,
      stages: { hit: { rolls: [4, 5] }, damage: { totalDamage: 2 } }, casualtyModelIds: ["hydra-3"] }),
    receipt(2, { ...attacker, weaponName: "Underbelly Machine Gun", targetId: "kerrigan" },
      { type: "ranged_precision_hit_pool_rolled", hitRolls: [6] }),
    receipt(3, attacker, { type: "ranged_attack", weaponName: "Underbelly Machine Gun", targetId: "kerrigan",
      stages: { hit: { rolls: [6] }, damage: { totalDamage: 1 } }, casualtyModelIds: ["kerrigan-1"] }),
  ]);
  assert.deepEqual(rows.map(row => [row.batchIndex, row.targetId, row.dice[0].faces, row.damage, row.removedModelIds]), [
    [0, "hydra", [4, 5], 2, ["hydra-3"]],
    [1, "kerrigan", [6], null, []],
    [1, "kerrigan", [6], 1, ["kerrigan-1"]],
  ]);
});

test("melee preserves both target outcomes in one batch and advances to its sidearm", () => {
  const claws = { actionType: "fight", pieceId: "defiler", weaponName: "Claws" };
  const bite = { ...claws, weaponName: "Cancerous Bite" };
  const clawStages = { hitRolls: [5, 6], armourRolls: [2, 2], totalDamage: 4 };
  const rows = project([
    receipt(1, { actionType: "declare_melee_attack_before_target_reaction", pieceId: "defiler", targetId: "first",
      sourceAction: claws }, { type: "reaction_window_opened" }),
    receipt(2, { actionType: "resolve_melee_attack_evade_pool", pieceId: "defiler" },
      { type: "melee_attack_roll_resolved_pending_defender_casualty", attackerPieceId: "defiler",
        targetPieceId: "first", defenderSideKey: "player2", stages: clawStages, casualtyCount: 1 }),
    receipt(3, { pieceId: "defiler" },
      { type: "close_combat_attack", targetId: "first", weaponName: "Claws",
        stages: clawStages, casualtyModelIds: ["first-2"] },
      { type: "close_combat_attack", targetId: "second", weaponName: "Claws",
        stages: { hitRolls: [1], totalDamage: 0 }, casualtyModelIds: [] },
      { type: "melee_sidearm_batch_completed", remainingProfileKeys: ["bite"] }),
    receipt(4, { actionType: "roll_melee_attack_hit_pool", attackAction: bite },
      { type: "melee_hit_pool_rolled", targetId: "second", hitRolls: [5] }),
    receipt(5, bite, { type: "close_combat_attack", targetId: "second", weaponName: "Cancerous Bite",
      stages: { hitRolls: [5], armourRolls: [2], totalDamage: 1 }, casualtyModelIds: ["second-1"] }),
  ]);
  const attacks = rows.filter(row => !row.explanation);
  assert.equal(rows.find(row => row.explanation?.event === "reaction_window_opened").batchIndex, 0);
  assert.deepEqual(attacks.map(row => [row.kind, row.batchIndex, row.weapon, row.targetId]), [
    ["declared", 0, "Claws", "first"],
    ["allocation", 0, "Claws", "first"],
    ["settled", 0, "Claws", "first"],
    ["settled", 0, "Claws", "second"],
    ["hit", 1, "Cancerous Bite", "second"],
    ["settled", 1, "Cancerous Bite", "second"],
  ]);
  assert.deepEqual(attacks[1].dice, attacks[2].dice);
  assert.deepEqual(attacks[2].removedModelIds, ["first-2"]);
  assert.deepEqual(attacks[5].removedModelIds, ["second-1"]);
  assert.equal(attacks[1].defenderSideKey, "player2");
});

test("melee dice respect shared and exclusive rank capacity across targets", () => {
  const options = [
    { targetUnitIds: ["hydra", "kerrigan"] },
    { targetUnitIds: ["hydra"] },
    { targetUnitIds: ["third"] },
  ];
  assert.equal(canAssignCloseCombatDiceV1(options, 2, [
    { targetUnitId: "hydra", dice: 2 }, { targetUnitId: "kerrigan", dice: 2 },
  ]), true);
  assert.equal(canAssignCloseCombatDiceV1(options, 2, [
    { targetUnitId: "hydra", dice: 3 }, { targetUnitId: "kerrigan", dice: 2 },
  ]), false);
});

test("Tough and its cost are public only after a receipt, with original and converted dice explained", () => {
  const context = combatTimelineContextV1({ cardResources: { player2: [{ cardInstanceId: "tech", cardName: "War Council" }] },
    officialReactionResolutionHistory: [{effects: [{ effectHash: "shield", tough: 2, effectDuration: "this_roll" }]}] });
  const actor = { actionType: "ranged_attack", pieceId: "marine", targetId: "immortal", weaponName: "Rifle", sideKey: "player1" };
  const journal = [
    receipt(1, actor, { type: "ranged_precision_hit_pool_rolled", hitRolls: [3, 6], failedHitDieIndices: [0] }),
    receipt(2, { actionType: "resolve_reaction_family_ability", sideKey: "player2" },
      { type: "reaction_resource_paid", resourceType: "PE", resourceCost: 1, exhaustedCardInstanceIds: ["tech"] },
      { type: "reaction_ability_resolved", abilityName: "Shield Overcharge", effectHash: "shield", rollEffect: { tough: 2 } }),
    receipt(3, actor, { type: "ranged_armour_pool_rolled_pending_tough",
      armourFacts: { armourRolls: [1, 3, 5], armourThreshold: 4, originalSaves: 1, failedDieIndices: [0, 1], maximumConvertedDice: 2 } }),
    receipt(4, { actionType: "choose_ranged_tough_armour", sideKey: "player2", pieceId: "immortal" },
      { type: "ranged_tough_choice_committed", targetId: "immortal", convertedFailedArmourDieIndices: [0] }),
    receipt(5, actor, { type: "ranged_attack", stages: { armour: { rolls: [1, 3, 5], threshold: 4, saves: 2,
      failedDieIndices: [0, 1], convertedFailedDieIndices: [0] }, damage: { damagePoolDice: 1, damagePerDie: 3, totalDamage: 3 } } }),
  ];
  const room = { roomId: "tough", stateRevision: journal.length, publicJournalSequence: journal.length };
  const rows = projectCombatTimelineV1(journal, room, null, context).entries;
  assert(!projectCombatTimelineV1(journal, { ...room, stateRevision: 1 }, null, context).entries.some(row => row.explanation));
  assert.deepEqual(rows[1].explanation.cards, ["War Council"]);
  assert.deepEqual(rows[2].explanation.modifiers, { tough: 2 });
  assert.deepEqual(projectCombatTimelineV1(journal, room, null).entries[2].explanation.modifiers, { tough: 2 });
  assert.deepEqual(rows[3].dice[0].evidence.remainingArmourFailures, { min: 0, max: 2 });
  assert.deepEqual(rows[4].explanation.converted, [0]);
  assert.deepEqual(rows[5].dice[0].evidence.verdicts, ["converted", "failed", "success"]);
  assert.equal(rows[5].resolution.damageDice, 1);
  assert.equal(rows[5].damage, 3);
  assert(rows.every(row => row.batchIndex === 0));
});

test("ready and exhausted card fields plus spent actions only reach the owning seat", () => {
  const route = { sourceKind: "card_feature", recordKey: "card:known", definitionId: "known",
    abilityName: "Ground Armor", sourceText: "ordinary reaction" };
  const unitReaction = { definitionId: "shield", abilityName: "Shield Overcharge", sourceText: "Tough (2)" };
  const state = {
    players: {player1: {}, player2: {}}, round: 2,
    log: [{ events: [
      { type: "reaction_resource_paid", exhaustedCardInstanceIds: ["own", "enemy-secret"] },
      { type: "reaction_ability_resolved", sideKey: "player1", effectHash: "paid-shield" },
    ] }],
    officialReactionHistory: [{ sideKey: "player1", round: 2, definitionId: "shield",
      sourceInstanceId: "immortal", abilityName: unitReaction.abilityName, effectHash: "paid-shield" }],
    cardResources: { player1: [{ cardInstanceId: "own", cardName: "Own", officialCardRecordKey: route.recordKey,
      resource: 2, resourceType: "CP", readiness: "exhausted" }],
      player2: [{ cardInstanceId: "enemy-secret", cardName: "Enemy secret", resource: 3, readiness: "ready" }] },
    officialReactionFamilySourceBundle: {routes: [route, unitReaction]},
  };
  const own = projectStarcraftTmgStateForViewerV3(state, "player1");
  assert.deepEqual(Object.keys(own.cardResources), ["player1"]);
  assert.equal(own.cardResources.player1[0].readiness, "exhausted");
  assert.equal(own.cardResources.player1[0].resource, 2);
  assert.deepEqual(own.battleAbilityBlocks, [
    { sourceId: "immortal", abilityName: "Shield Overcharge", reason: "used_this_round", paidCardInstanceIds: ["own"] },
    { sourceId: "own", abilityName: "Ground Armor", reason: "card_exhausted" },
  ]);
  assert.equal(projectStarcraftTmgStateForViewerV3(state, "player2").battleAbilityBlocks, undefined);
  assert(!JSON.stringify(own).includes("enemy-secret"));
  assert.deepEqual(projectStarcraftTmgStateForViewerV3(state).cardResources, {});
});
