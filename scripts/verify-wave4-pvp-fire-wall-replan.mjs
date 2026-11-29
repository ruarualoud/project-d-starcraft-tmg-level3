import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../packages/source-data/official-firebat-source-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { openWave3EngineeringStoreV1 } from './support/wave3-room-boundary-fixture-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidenceDir = path.join(root, 'docs/development/wave4/evidence');
const openingEvidence = 'pvp-engineering-web-slayer-elevated-skirmish.public.json';
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const opening = await read(path.join(evidenceDir, openingEvidence));
const [entry] = opening.results;
const directory = path.resolve(root, opening.directoryRef, 'rooms', entry.roomId);
assert.ok(directory.startsWith(path.join(root, 'build/wave4-web') + path.sep));
assert.equal(entry.scale, 'Skirmish');
assert.equal(opening.abilityScope, 'scoped_native_abilities_v23');
const source = await read(path.join(directory, 'lineup-source.json'));
assert.equal(source.abilityScope, opening.abilityScope);
assert.equal(source.sourceHash, opening.sourceHash);
const scope = await read(path.join(directory, 'scope.json'));
const inventory = await read(path.join(root, 'content/source-releases/wave4-20261127/abilities/ability-diff.json'));
const held = inventory.definitions.filter(row => row.sourceHolds.length);
assert.equal(held.length, 39);
const bound = new Set([...scope.sourceDefinitionIds, ...scope.characteristicRuntimeDefinitionIds, ...scope.roundDefinitionIds]);
assert.ok(held.every(row => !bound.has(row.definitionId)));

const store = openWave3EngineeringStoreV1({ directory, filename: 'room.sqlite', readOnly: true });
try {
  const replay = await store.loadReplayBundle(entry.roomId);
  const receipts = replay.privateJournal.filter(row => row.payload.type === 'accepted_transition')
    .map(row => row.payload.payload.receipt);
  assert.equal(receipts[entry.signedActions - 1].postStateHash, entry.stateHash);
  const firstRevision = 43, lastRevision = 49;
  for (const [index, receipt] of receipts.slice(0, lastRevision).entries()) {
    assert.ok(receipt.confirmationProofHash && receipt.refereeSignature);
    assert.equal(receipt.postStateRevision, index + 1);
    assert.equal(receipt.preStateHash, receipts[index - 1]?.postStateHash ?? replay.initialEnvelope.stateHash);
  }
  const segment = receipts.slice(firstRevision - 1, lastRevision);
  assert.deepEqual(segment.map(row => row.action.actionType), [
    'run', 'choose_fire_wall_source', 'prepare_automatic_hits_armour_pool', 'roll_automatic_hits_armour_pool',
    'resolve_automatic_hits_evade_pool', 'choose_automatic_hits_casualties', 'run',
  ]);
  assert.ok(segment.every(row => row.applyingSeatKey === 'player2'));
  const [declared, chosen, prepared, rolled, heldCasualty, applied, replanned] = segment;
  function event(receipt, type) {
    const matches = receipt.events.filter(row => row.type === type);
    assert.equal(matches.length, 1);
    return matches[0];
  }
  function nativeAction(receipt) {
    let action = receipt.action;
    while (action.sourceAction) {
      assert.equal(action.sourceActionHash, hash(action.sourceAction));
      action = action.sourceAction;
    }
    return action;
  }
  const opened = event(declared, 'fire_wall_source_choice_opened');
  const selected = event(chosen, 'fire_wall_source_chosen');
  const triggered = event(chosen, 'fire_wall_triggered_before_movement');
  assert.equal(opened.choiceSideKey, 'player2');
  assert.equal(selected.chosenBySideKey, 'player2');
  assert.equal(selected.choiceParentHash, opened.movementHash);
  assert.equal(triggered.tokenId, selected.chosenTokenId);
  assert.equal(nativeAction(chosen).fireWallTokenId, selected.chosenTokenId);
  assert.deepEqual(opened.tokenIds, [selected.chosenTokenId, ...selected.retainedTokenIds].sort());
  assert.equal(selected.retainedTokenIds.length, 1);
  const original = nativeAction(declared).spatialPlan;
  assert.equal(triggered.spatialPlanHash, original.spatialPlanHash);
  assert.equal(event(prepared, 'automatic_hits_armour_prepared').armourDiceRolled, false);
  const armour = event(rolled, 'automatic_hits_armour_pool_rolled');
  assert.equal(armour.evadeDiceRolled, false);
  assert.equal(event(heldCasualty, 'automatic_hits_saved_pools_resumed').diceReusedWithoutReroll, true);
  const damage = event(applied, 'automatic_hits_damage');
  assert.equal(damage.sourceDefinitionId, OFFICIAL_INCINERATOR_GAUNTLETS_ID);
  assert.equal(damage.sourcePlanHash, triggered.movementHash);
  assert.equal(damage.targetId, opened.pieceId);
  assert.equal(damage.stages.hits, 5);
  assert.deepEqual(rolled.chanceReveal.reveals.map(row => row.outcome), armour.armourFacts.armourRolls);
  assert.deepEqual(damage.stages.armourRolls, armour.armourFacts.armourRolls);
  assert.equal(heldCasualty.chanceReveal ?? null, null);
  assert.equal(applied.chanceReveal ?? null, null);
  assert.equal(damage.stages.totalDamage, 4);
  const loss = event(applied, 'supply_loss_recorded');
  assert.deepEqual([loss.unitId, loss.ownerSideKey, loss.supplyDelta, loss.scoreable], [opened.pieceId, 'player2', 1, false]);
  assert.equal(event(applied, 'automatic_hits_complete').sourcePlanHash, triggered.movementHash);
  assert.equal(event(applied, 'fire_wall_movement_replan_required').pieceId, opened.pieceId);
  const run = event(replanned, 'unit_run_resolved');
  const firstLeader = original.canonicalParameters.leadingModelId;
  assert.ok(damage.casualtyModelIds.includes(firstLeader) && !damage.casualtyModelIds.includes(run.leadingModelId));
  assert.equal(run.pieceId, opened.pieceId);
  assert.equal(nativeAction(replanned).spatialPlan.canonicalParameters.leadingModelId, run.leadingModelId);
  assert.equal(run.modelPositionCount, 2);
  assert.deepEqual(segment.flatMap(row => row.events).filter(row => row.type === 'fire_wall_triggered_before_movement'), [triggered]);

  await atomicWrite(path.join(evidenceDir, 'pvp-engineering-web-slayer-elevated-fire-wall-replan-skirmish.public.json'),
    JSON.stringify({ schema: 'starcraft_tmg_wave4_original_skirmish_fire_wall_replan_v1', status: 'verified_signed_combat_checkpoint',
      openingEvidenceRef: 'docs/development/wave4/evidence/' + openingEvidence, directoryRef: opening.directoryRef,
      roomId: entry.roomId, abilityScope: opening.abilityScope, sourceHash: opening.sourceHash, firstRevision, lastRevision,
      firstPreStateHash: declared.preStateHash, finalStateHash: replanned.postStateHash, actingSeatKey: 'player2',
      chosenTokenId: selected.chosenTokenId, retainedTokenIds: selected.retainedTokenIds, armourRolls: damage.stages.armourRolls,
      totalDamage: damage.stages.totalDamage, casualtyModelIds: damage.casualtyModelIds, supplyLost: loss.supplyDelta,
      supplyScoreable: loss.scoreable, originalLeaderId: firstLeader, replacementLeaderId: run.leadingModelId,
      remainingModelsPlaced: run.modelPositionCount, sourceHeldDefinitions: held.length, fullMatchAdmission: false,
      modelCalls: 0, trainingTruth: false }, null, 2) + '\n');
  console.log(JSON.stringify({ roomId: entry.roomId, firstRevision, lastRevision, damage: damage.stages.totalDamage }));
} finally {
  store.close();
}
