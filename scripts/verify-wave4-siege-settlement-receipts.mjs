import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { allowsOfficialTemplateAdaptiveBatchOrderV13 } from '../packages/rule-atoms/official-template-batch-order-policy-v13.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { openWave3EngineeringStoreV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { verifyWave4SiegeSettlements } from './support/wave4-siege-settlement-witness-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidenceDirectory = path.join(root, 'docs/development/wave4/evidence');
const sources = [
  { name: 'pvp-siege-template-printed-native', verifyUnmodifiedPool: true },
  { name: 'firebat-siege-template-coexistence' },
  { name: 'detonation-declaration' },
  { name: 'pvp-siege-template-aftershock-sizes-native', verifyTargetSize: true, verifyUnmodifiedPool: true },
  { name: 'pvp-siege-template-friendly-splash-native', verifyUnmodifiedPool: true },
  { name: 'pvp-engineering-web-siege-detonation-match-standard', web: true, requiresManualCasualties: true },
  { name: 'pvp-engineering-web-infested-turret-match-standard', web: true, requiresManualCasualties: true },
  { name: 'pvp-engineering-web-tal-darim-full-budget-match-standard', web: true,
    coldReplayRef: 'pvp-engineering-web-tal-darim-full-budget-terminal-replay-standard.public.json' },
  { name: 'pvp-engineering-web-tactics-full-budget-combat-standard', web: true, checkpoint: true },
  { name: 'pvp-engineering-web-tactics-full-budget-siege-spillover-standard', web: true, checkpoint: true, attackRevision: 76 },
];
const results = [];
for (const { name, web, verifyTargetSize, verifyUnmodifiedPool, requiresManualCasualties, coldReplayRef, checkpoint, attackRevision } of sources) {
  const evidenceRef = name + '.public.json';
  const evidence = JSON.parse(await fs.readFile(path.join(evidenceDirectory, evidenceRef), 'utf8'));
  const cases = (evidence.results ?? [evidence]).filter(row => row.declarationAbility !== 'Head Shot');
  for (const entry of cases) {
    const { roomId, stateHash } = entry;
    const revision = web ? entry.revision : entry.signedActions;
    const evidenceRoom = path.join(root, entry.directoryRef ?? evidence.directoryRef);
    const directory = web ? path.join(evidenceRoom, 'rooms', roomId) : evidenceRoom;
    const store = openWave3EngineeringStoreV1({ directory, filename: 'room.sqlite', readOnly: true });
    try {
      const head = await store.loadRoom(roomId);
      if (checkpoint) assert.ok(head.stateRevision >= revision);
      else {
        assert.equal(head.envelope.stateHash, stateHash);
        assert.equal(head.stateRevision, revision);
      }
      const bundle = await store.loadReplayBundle(roomId);
      const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition')
        .map(row => row.payload.payload.receipt).slice(0, revision);
      assert.equal(receipts.length, revision);
      assert.equal(receipts.at(-1).postStateHash, stateHash);
      assert.ok(receipts.every(receipt => receipt.refereeSignature));
      if (web) assert.ok(receipts.every(receipt => receipt.confirmationProofHash));
      const options = { adaptiveBatchOrder: allowsOfficialTemplateAdaptiveBatchOrderV13(head.envelope.state) };
      const { completed, pending } = verifyWave4SiegeSettlements(receipts, options);
      if (attackRevision === undefined) assert.equal(completed.length, 1);
      assert.equal(pending, undefined);
      const settlement = attackRevision === undefined ? completed[0] : completed.find(shot => shot.attackRevision === attackRevision);
      assert.ok(settlement?.batches.some(batch => batch.mainTarget));
      const findShockCannon = (entries, where = () => true) => entries
        .filter(receipt => receipt.postStateRevision >= settlement.attackRevision && receipt.postStateRevision <= settlement.completedRevision)
        .flatMap(receipt => receipt.events)
        .find(event => event.type === 'ranged_attack' && event.weaponName === 'Shock Cannon' && where(event));
      const tamperedSpillover = structuredClone(receipts);
      const spillover = findShockCannon(tamperedSpillover, event => !event.templateBatch.mainTarget);
      assert.ok(web && attackRevision === undefined || spillover);
      if (spillover) {
        spillover.stages.effects.surgeResults = [1];
        assert.throws(() => verifyWave4SiegeSettlements(tamperedSpillover, options), { name: 'AssertionError' });
        spillover.stages.effects.surgeResults = [];
        spillover.stages.effects.lockedInApplied = true;
        assert.throws(() => verifyWave4SiegeSettlements(tamperedSpillover, options), { name: 'AssertionError' });
      }
      const changedDamage = structuredClone(receipts);
      const attack = findShockCannon(changedDamage);
      attack.stages.damage.totalDamage += 1;
      assert.throws(() => verifyWave4SiegeSettlements(changedDamage, options), { name: 'AssertionError' });
      const changedStageDie = structuredClone(receipts);
      const changedDice = findShockCannon(changedStageDie).stages.hit.rolls;
      changedDice[0] = changedDice[0] % 6 + 1;
      assert.throws(() => verifyWave4SiegeSettlements(changedStageDie, options), /stage dice must match the signed chance reveals/);
      const changedHitIndex = structuredClone(receipts);
      findShockCannon(changedHitIndex).stages.hit.successfulHitDieIndices.push(-1);
      assert.throws(() => verifyWave4SiegeSettlements(changedHitIndex, options), { name: 'AssertionError' });
      if (verifyUnmodifiedPool) for (const batch of settlement.batches.filter(batch => !batch.skipped)) {
        assert.equal(batch.attackDice, batch.coveredModels + (batch.mainTarget ? 4 : 0));
      }
      const selectedBatches = settlement.batches.filter(batch => batch.defenderChoice);
      if (selectedBatches.length) {
        const changedRoll = structuredClone(receipts);
        const resumed = findShockCannon(changedRoll, event =>
          event.attackResolutionHash === selectedBatches[0].attackResolutionHash);
        resumed.chanceReveals[0] = resumed.chanceReveals[0] % 6 + 1;
        assert.throws(() => verifyWave4SiegeSettlements(changedRoll, options), /different chance reveals/);
        const changedSigner = structuredClone(receipts);
        const casualty = changedSigner.find(receipt => receipt.postStateRevision > settlement.attackRevision
          && receipt.postStateRevision <= selectedBatches[0].revision
          && receipt.action.actionType === 'choose_blast_template_casualties');
        assert.ok(casualty);
        casualty.applyingSeatKey = casualty.applyingSeatKey === 'player1' ? 'player2' : 'player1';
        assert.throws(() => verifyWave4SiegeSettlements(changedSigner, options), /signed by the affected unit owner/);
      }
      const aftershockTargets = verifyTargetSize ? settlement.batches.map(batch => {
        const target = head.envelope.state.pieces.find(piece => piece.id === batch.targetId);
        const resolved = findShockCannon(receipts, event => event.attackResolutionHash === batch.attackResolutionHash);
        const { damagePerDie, totalDamage } = resolved.stages.damage;
        assert.equal(damagePerDie, Math.max(1, target.sizeCharacteristic));
        return { targetId: target.id, mainTarget: batch.mainTarget, size: target.sizeCharacteristic, damagePerDie, totalDamage };
      }) : [];
      if (verifyTargetSize) assert.equal(new Set(aftershockTargets.map(target => target.size)).size, 2);
      if (web) {
        if (checkpoint) assert.equal(evidence.status, 'verified_signed_combat_checkpoint');
        else assert.ok(entry.terminal && entry.recoveredBothSeats);
        assert.deepEqual(completed, entry.siegeSettlements.completed);
      }
      if (requiresManualCasualties) assert.ok(selectedBatches.length > 0);
      if (coldReplayRef) {
        const cold = JSON.parse(await fs.readFile(path.join(evidenceDirectory, coldReplayRef), 'utf8')).results[0];
        assert.equal(cold.newSignedActions, 0);
        assert.ok(cold.recoveredBothSeats);
        for (const key of ['roomId', 'revision', 'stateHash', 'round', 'scores', 'winnerSideKey', 'terminal', 'siegeSettlements']) {
          assert.deepEqual(cold[key], entry[key], key);
        }
      }
      results.push({ evidenceRef, roomId, signedActions: revision, stateHash,
        ...(entry.declarationAbility ? { declarationAbility: entry.declarationAbility } : {}),
        ...(web ? (checkpoint ? { webCheckpoint: true } : { webTerminal: true }) : {}),
        ...(coldReplayRef ? { coldReplayRef } : {}),
        ...(verifyTargetSize ? { aftershockTargets } : {}),
        attackerDestroyed: head.envelope.state.pieces.find(piece => piece.id === settlement.pieceId).isDestroyed === true,
        settlement, ...(verifyUnmodifiedPool ? { unmodifiedMainAndSplashPoolsVerified: true } : {}),
        ...(spillover ? { unauthorizedSpilloverSurgeRejected: true, unauthorizedSpilloverLockedInRejected: true } : {}),
        ...(selectedBatches.length ? { signedCasualtyBatches: selectedBatches.length, tamperedResumeRollRejected: true,
          wrongDefenderSignerRejected: true } : {}),
        tamperedDamageRejected: true, tamperedStageDieRejected: true, tamperedHitIndexRejected: true });
    } finally {
      store.close();
    }
  }
}
assert.equal(results.length, 11);
const report = { schema: 'starcraft_tmg_wave4_siege_settlement_receipts_v1', status: 'verified_existing_scope_receipts',
  results, sourceHeldDefinitions: 39, fullMatchAdmission: false, newGameAtoms: 0 };
const output = path.join(evidenceDirectory, 'pvp-siege-template-settlement-audit.public.json');
await atomicWrite(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ evidenceRef: path.relative(root, output), verifiedShots: results.length }));
