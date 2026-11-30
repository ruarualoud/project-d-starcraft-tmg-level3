import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { atomicWrite } from './lib/development-context.mjs';
import { openWave3EngineeringStoreV1 } from './support/wave3-room-boundary-fixture-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidenceDir = path.join(root, 'docs/development/wave4/evidence');
const opening = JSON.parse(await fs.readFile(
  path.join(evidenceDir, 'pvp-engineering-web-roachling-full-budget-standard.public.json'), 'utf8'));
const { roomId } = opening.results[0];
const directory = path.join(root, opening.directoryRef, 'rooms', roomId);
const store = openWave3EngineeringStoreV1({ directory, filename: 'room.sqlite', readOnly: true });

try {
  const bundle = await store.loadReplayBundle(roomId);
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition')
    .map(row => row.payload.payload.receipt);
  const signatureChain = receipts.slice(84, 89);
  assert.equal(signatureChain.length, 5);
  for (const [index, receipt] of signatureChain.entries()) {
    assert.equal(receipt.postStateRevision, 85 + index);
    assert.ok(receipt.refereeSignature && receipt.confirmationProofHash);
    assert.equal(receipt.preStateHash, receipts[83 + index].postStateHash);
  }
  const [trigger, hit, armour, pending, settled] = signatureChain;
  const findEvent = (receipt, type) => {
    const events = receipt.events.filter(event => event.type === type);
    assert.equal(events.length, 1, type);
    return events[0];
  };
  const { opportunities: [opportunity] } = findEvent(trigger, 'scarab_detonation_attack_required');
  const saved = findEvent(pending, 'melee_attack_roll_resolved_pending_defender_casualty');
  const choice = findEvent(settled, 'melee_defender_casualty_selection_resolved');
  const attack = findEvent(settled, 'close_combat_attack');
  const removal = findEvent(settled, 'scarab_detonation_source_removed');
  assert.equal(opportunity.definitionId, 'unit:solarite_scarab/proximity-detonation-assault-phase@1');
  assert.equal(opportunity.sideKey, 'player1');
  assert.equal(hit.applyingSeatKey, opportunity.sideKey);
  assert.equal(armour.applyingSeatKey, opportunity.sideKey);
  assert.equal(pending.applyingSeatKey, opportunity.sideKey);
  assert.equal(saved.targetPieceId, 'summoned:1:roachling');
  assert.deepEqual(opportunity.targetUnitIds, [saved.targetPieceId]);
  assert.equal(saved.defenderSideKey, 'player2');
  assert.equal(settled.applyingSeatKey, saved.defenderSideKey);
  assert.equal(settled.chanceReveal, null);
  assert.equal(choice.defenderOwnedSelection, true);
  assert.equal(choice.pendingHash, saved.pendingHash);
  assert.equal(choice.casualtyDomainHash, saved.casualtyDomainHash);
  assert.equal(saved.casualtyCount, 3);
  assert.deepEqual(attack.casualtyModelIds, choice.casualtyModelIds);
  assert.equal(attack.casualtyModelIds.length, saved.casualtyCount);
  assert.equal(attack.weaponName, 'Solarite Blast');
  assert.equal(attack.targetId, saved.targetPieceId);
  assert.equal(attack.pieceId, opportunity.sourcePieceId);
  assert.deepEqual(attack.stages, saved.stages);
  assert.equal(attack.targetDestroyed, true);
  assert.equal(attack.currentSupplyBefore, 0);
  assert.equal(attack.currentSupplyAfter, 0);
  assert.equal(removal.pieceId, attack.pieceId);
  assert.equal(removal.triggerHash, opportunity.triggerHash);
  assert.deepEqual(removal.attackResolutionHashes, [attack.resolutionHash]);
  assert.ok(settled.events.indexOf(attack) < settled.events.indexOf(removal));
  const evidence = {
    schema: 'starcraft_tmg_wave4_scarab_summoned_defender_v1',
    roomId, directoryRef: opening.directoryRef, sourceAbility: opportunity.definitionId,
    triggerRevision: trigger.postStateRevision, settlementRevision: settled.postStateRevision,
    signatureChain: signatureChain.map(row => ({ revision: row.postStateRevision, seat: row.applyingSeatKey,
      preStateHash: row.preStateHash, postStateHash: row.postStateHash })),
    attackingPieceId: attack.pieceId, defendingPieceId: attack.targetId,
    weapon: attack.weaponName, casualtyModelIds: attack.casualtyModelIds,
    supplyLost: attack.currentSupplyBefore - attack.currentSupplyAfter,
    savedAttackStagesReused: true, newlyRolledDice: 0,
    sourceRemovedAfterAttack: true, resumedSide: removal.resumeSideKey, newGameAtoms: 0,
  };
  const output = path.join(evidenceDir, 'scarab-summoned-defender-standard.public.json');
  await atomicWrite(output, JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify({ evidenceRef: path.relative(root, output), revision: evidence.settlementRevision }));
} finally {
  store.close();
}
