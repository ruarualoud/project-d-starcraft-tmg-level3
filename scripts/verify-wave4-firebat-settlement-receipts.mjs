import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { atomicWrite } from './lib/development-context.mjs';
import { openWave3EngineeringStoreV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { verifyWave4RangedTemplatePools } from './support/wave4-siege-settlement-witness-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidenceDirectory = path.join(root, 'docs/development/wave4/evidence');
const cases = [
  { ref: 'firebat-flamer-attack' },
  { ref: 'firebat-stimpack-flamer' },
  { ref: 'firebat-flamer-attack-web', web: true },
  { ref: 'firebat-flamer-melee', melee: true },
  { ref: 'firebat-flamer-melee-close-ranks', melee: true },
  { ref: 'firebat-stimpack-flamer-melee', melee: true },
  { ref: 'firebat-flamer-melee-web', melee: true, web: true },
];

function verifyMeleePools(event) {
  const { stages, templateBatch } = event;
  assert.equal(stages.hitRolls.length, templateBatch.affectedModelIds.length);
  assert.deepEqual(stages.surgeRolls, []);
  assert.equal(stages.surgeResult, templateBatch.mainTarget ? templateBatch.affectedModelIds.length : 0);
  assert.equal(stages.armourDice, stages.hits - stages.bypassedArmourDice);
  const damageBeforeEvade = stages.hits - stages.armourSaves;
  assert.equal(stages.evadeDice, stages.evadeEligible ? damageBeforeEvade : 0);
  assert.equal(stages.totalDamage, (damageBeforeEvade - stages.evadeSaves) * stages.damagePerDie);
}

function verifySettlement(receipts, { melee }) {
  const declarationType = melee ? 'firebat_flamer_fight_declared' : 'firebat_flamer_declared';
  const damageType = melee ? 'close_combat_attack' : 'ranged_attack';
  const completionType = melee ? 'firebat_melee_weapon_completed' : 'ranged_weapon_completed';
  const pendingType = melee ? 'melee_attack_roll_resolved_pending_defender_casualty' : 'blast_template_casualties_pending';
  const choiceType = melee ? 'melee_defender_casualty_selection_resolved' : 'blast_template_defender_casualties_chosen';
  const declaration = receipts.flatMap(row => row.events).find(event => event.type === declarationType);
  assert.ok(declaration?.coverageReceiptHash);
  const { pieceId, batchIds, numericModelIds } = declaration;
  const flamerModelIds = melee ? [declaration.templateModelId] : declaration.flamerModelIds;
  assert.ok(numericModelIds.every(id => !flamerModelIds.includes(id)));
  const resolved = [];
  const skipped = [];
  const removed = new Set();
  let pending, completionRevision;

  for (const { action, events, postStateRevision: revision } of receipts) {
    for (const event of events) {
      if (completionRevision) continue;
      if (event.type === pendingType) {
        assert.equal(pending, undefined);
        pending = event;
      }
      if (event.type === 'blast_template_batch_skipped' && !melee) {
        skipped.push(action.sourceAction?.selectedBatchId ?? action.selectedBatchId);
      }
      if (event.type === damageType && event.pieceId === pieceId && event.firebatBatchId) {
        const { firebatBatchId: batchId, targetId, templateBatch, casualtyModelIds, stages } = event;
        const affected = templateBatch?.affectedModelIds ?? [];
        if (templateBatch) {
          assert.equal(templateBatch.unitId, targetId);
          assert.ok(affected.length && affected.every(id => !removed.has(id)), 'removed model returned to a later template batch');
          assert.ok(casualtyModelIds.every(id => affected.includes(id)));
          assert.equal(templateBatch.appliesRateOfAttackModifiers, templateBatch.mainTarget);
          if (melee) verifyMeleePools(event);
          else verifyWave4RangedTemplatePools(event);
        }
        let casualtyOwner;
        if (pending) {
          const choice = events.find(row => row.type === choiceType);
          assert.ok(choice);
          casualtyOwner = melee ? pending.defenderSideKey : pending.ownerSideKey;
          assert.equal(action.sideKey, casualtyOwner);
          if (templateBatch) assert.equal(templateBatch.sideKey, casualtyOwner);
          if (melee) {
            assert.equal(choice.pendingHash, pending.pendingHash);
            assert.equal(choice.targetPieceId, targetId);
            assert.equal(choice.defenderSideKey, casualtyOwner);
            assert.deepEqual(choice.casualtyModelIds, casualtyModelIds);
            assert.deepEqual(stages, pending.stages, 'Flame Strike resumed with different dice or damage');
          } else {
            assert.equal(pending.targetId, targetId);
            assert.equal(pending.resolutionHash, event.attackResolutionHash);
            assert.equal(choice.sideKey, casualtyOwner);
            assert.equal(choice.chanceReusedWithoutReroll, true);
            assert.deepEqual(event.chanceReveals, pending.chanceReveals, 'Fire it Up resumed with different dice');
          }
          pending = undefined;
        }
        const supply = events.filter(row => row.type === 'supply_loss_recorded' && row.unitId === targetId);
        const supplyLost = event.currentSupplyBefore - event.currentSupplyAfter;
        assert.equal(supply.reduce((sum, row) => sum + row.supplyDelta, 0), supplyLost);
        const targetOwner = templateBatch?.sideKey ?? casualtyOwner;
        if (targetOwner) assert.ok(supply.every(row => row.ownerSideKey === targetOwner));
        for (const id of casualtyModelIds) removed.add(id);
        const targetKind = templateBatch ? (templateBatch.mainTarget ? 'primary' : 'spillover') : 'numeric';
        resolved.push({ revision, batchId, targetId, targetKind,
          ...(templateBatch ? { coveredModels: affected.length, targetOwner } : {}),
          attackDice: melee ? stages.hitRolls.length : stages.hit.dice,
          armourDice: melee ? stages.armourDice : stages.armour.dice,
          evadeDice: melee ? stages.evadeDice : stages.evade.dice,
          ...(!templateBatch ? {} : { fixedSurge: melee ? stages.surgeResult : stages.effects.surgeResults[0] ?? 0 }),
          totalDamage: melee ? stages.totalDamage : stages.damage.totalDamage, casualtyModelIds, supplyLost,
          ...(casualtyOwner ? { casualtyOwner, reusedOriginalDice: true } : {}) });
      }
      if (event.type === completionType && event.pieceId === pieceId) {
        assert.equal(events.filter(row => row.type === completionType && row.pieceId === pieceId).length, 1);
        completionRevision = revision;
      }
    }
  }
  assert.ok(completionRevision);
  assert.equal(receipts.flatMap(row => row.events).filter(row => row.type === completionType && row.pieceId === pieceId).length, 1);
  assert.equal(pending, undefined);
  assert.deepEqual([...resolved.map(row => row.batchId), ...skipped].sort(), [...batchIds].sort());
  for (const kind of ['primary', 'spillover', 'numeric']) assert.ok(resolved.some(row => row.targetKind === kind));
  return { completionRevision, resolved, skipped };
}

const results = [];
for (const spec of cases) {
  const evidenceRef = spec.ref + '.public.json';
  const evidence = JSON.parse(await fs.readFile(path.join(evidenceDirectory, evidenceRef), 'utf8'));
  const entry = evidence.results?.[0] ?? evidence;
  const roomId = spec.web ? 'product-wave4-web-' + entry.kind : entry.roomId;
  const directoryRef = spec.web ? path.join(evidence.runRef, 'rooms', entry.kind) : entry.directoryRef;
  const expectedRevision = entry.attack?.signedActions ?? entry.signedActions;
  const expectedHash = spec.web ? entry.trace.at(-1).stateHash
    : entry.attack?.terminalStateHash ?? entry.finalStateHash ?? entry.stateHash;
  const store = openWave3EngineeringStoreV1({ directory: path.join(root, directoryRef), filename: 'room.sqlite', readOnly: true });
  try {
    const head = await store.loadRoom(roomId);
    assert.equal(head.stateRevision, expectedRevision);
    assert.equal(head.envelope.stateHash, expectedHash);
    const bundle = await store.loadReplayBundle(roomId);
    const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    assert.equal(receipts.length, expectedRevision);
    assert.equal(receipts.at(-1).postStateHash, expectedHash);
    for (const [index, receipt] of receipts.entries()) {
      assert.equal(receipt.postStateRevision, index + 1);
      assert.equal(receipt.preStateHash, receipts[index - 1]?.postStateHash ?? bundle.initialEnvelope.stateHash);
      assert.ok(receipt.refereeSignature);
      if (receipt.confirmationPolicy.requiresExplicitHuman) assert.ok(receipt.confirmationProofHash);
    }
    const settlement = verifySettlement(receipts, spec);
    const tampered = structuredClone(receipts);
    const splash = tampered.flatMap(row => row.events).find(event => event.pieceId === 'firebat' && event.templateBatch?.mainTarget === false);
    assert.ok(splash);
    if (spec.melee) splash.stages.surgeResult = 1;
    else splash.stages.effects.surgeResults = [1];
    assert.throws(() => verifySettlement(tampered, spec), { name: 'AssertionError' });
    const casualtyRevision = settlement.resolved.find(row => row.targetKind === 'spillover' && row.casualtyOwner)?.revision
      ?? settlement.resolved.find(row => row.casualtyOwner)?.revision;
    const wrongSeat = structuredClone(receipts);
    const chosen = wrongSeat.find(row => row.postStateRevision === casualtyRevision);
    assert.ok(chosen);
    chosen.action.sideKey = chosen.action.sideKey === 'player1' ? 'player2' : 'player1';
    assert.throws(() => verifySettlement(wrongSeat, spec), { name: 'AssertionError' });
    if (spec.web) assert.ok(entry.twoSeatsVerified && entry.bothSeatsReplayVerified);
    results.push({ evidenceRef, roomId, signedActions: expectedRevision, stateHash: expectedHash,
      melee: Boolean(spec.melee), web: Boolean(spec.web), ...settlement, invalidSpilloverSurgeRejected: true, wrongCasualtySeatRejected: true });
  } finally { store.close(); }
}
const report = { schema: 'starcraft_tmg_wave4_firebat_settlement_receipts_v1', status: 'verified_existing_scope_receipts',
  results, geometryMillimetres: [190, 60], engineeringOnly: true, sourceHeldDefinitions: 39, newGameAtoms: 0,
  fullMatchAdmission: false, modelCalls: 0, trainingTruth: false };
await atomicWrite(path.join(evidenceDirectory, 'firebat-settlement-audit.public.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ verifiedRooms: results.length, resolved: results.reduce((sum, row) => sum + row.resolved.length, 0) }));
