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
const sources = ['pvp-siege-template-printed-native', 'firebat-siege-template-coexistence', 'detonation-declaration'];
const results = [];
for (const source of sources) {
  const evidenceRef = source + '.public.json';
  const evidence = JSON.parse(await fs.readFile(path.join(evidenceDirectory, evidenceRef), 'utf8'));
  const cases = (evidence.results ?? [evidence]).filter(row => row.declarationAbility !== 'Head Shot');
  for (const entry of cases) {
    const { directoryRef, roomId, stateHash, signedActions } = entry;
    const store = openWave3EngineeringStoreV1({ directory: path.join(root, directoryRef), filename: 'room.sqlite', readOnly: true });
    try {
      const head = await store.loadRoom(roomId);
      assert.equal(head.envelope.stateHash, stateHash);
      assert.equal(head.stateRevision, signedActions);
      const bundle = await store.loadReplayBundle(roomId);
      const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
      assert.equal(receipts.length, signedActions);
      assert.equal(receipts.at(-1).postStateHash, stateHash);
      const options = { adaptiveBatchOrder: allowsOfficialTemplateAdaptiveBatchOrderV13(head.envelope.state) };
      const { completed, pending } = verifyWave4SiegeSettlements(receipts, options);
      assert.equal(completed.length, 1);
      assert.equal(pending, undefined);
      const settlement = completed[0];
      assert.ok(settlement.batches.some(batch => batch.mainTarget));
      const changed = structuredClone(receipts);
      const spillover = changed.flatMap(receipt => receipt.events).find(event =>
        event.type === 'ranged_attack' && event.weaponName === 'Shock Cannon' && !event.templateBatch.mainTarget);
      assert.ok(spillover);
      spillover.stages.effects.surgeResults = [1];
      assert.throws(() => verifyWave4SiegeSettlements(changed, options), { name: 'AssertionError' });
      const changedDamage = structuredClone(receipts);
      const attack = changedDamage.flatMap(receipt => receipt.events).find(event =>
        event.type === 'ranged_attack' && event.weaponName === 'Shock Cannon');
      attack.stages.damage.totalDamage += 1;
      assert.throws(() => verifyWave4SiegeSettlements(changedDamage, options), { name: 'AssertionError' });
      results.push({ evidenceRef, roomId, signedActions, stateHash,
        ...(entry.declarationAbility ? { declarationAbility: entry.declarationAbility } : {}),
        attackerDestroyed: head.envelope.state.pieces.find(piece => piece.id === settlement.pieceId).isDestroyed === true,
        settlement, unauthorizedSpilloverSurgeRejected: true, tamperedDamageRejected: true });
    } finally {
      store.close();
    }
  }
}
assert.equal(results.length, 4);
const report = { schema: 'starcraft_tmg_wave4_siege_settlement_receipts_v1', status: 'verified_existing_scope_receipts',
  results, sourceHeldDefinitions: 39, fullMatchAdmission: false, newGameAtoms: 0 };
const output = path.join(evidenceDirectory, 'pvp-siege-template-settlement-audit.public.json');
await atomicWrite(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ evidenceRef: path.relative(root, output), verifiedShots: results.length }));
