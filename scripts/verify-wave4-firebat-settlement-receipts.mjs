import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { atomicWrite } from './lib/development-context.mjs';
import { openWave3EngineeringStoreV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { verifyWave4FirebatSettlements } from './support/wave4-firebat-settlement-witness-v1.mjs';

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
  { ref: 'pvp-engineering-web-siege-detonation-match-skirmish', fullMatch: true },
  { ref: 'pvp-engineering-web-tal-darim-reserve-aura-match-skirmish', fullMatch: true },
  { ref: 'pvp-engineering-web-tactics-match-skirmish', fullMatch: true,
    coldReplayRef: 'pvp-engineering-web-tactics-terminal-replay-skirmish.public.json' },
  { ref: 'pvp-engineering-web-roachling-match-skirmish', fullMatch: true,
    coldReplayRef: 'pvp-engineering-web-roachling-terminal-replay-skirmish.public.json', noRemainingCoverage: true },
  { ref: 'pvp-engineering-web-slayer-elevated-match-skirmish', fullMatch: true,
    coldReplayRef: 'pvp-engineering-web-slayer-elevated-terminal-replay-skirmish.public.json' },
];

const results = [];
for (const spec of cases) {
  const evidenceRef = spec.ref + '.public.json';
  const evidence = JSON.parse(await fs.readFile(path.join(evidenceDirectory, evidenceRef), 'utf8'));
  const entry = evidence.results?.[0] ?? evidence;
  const roomId = spec.web ? 'product-wave4-web-' + entry.kind : entry.roomId;
  const directoryRef = spec.fullMatch ? path.join(evidence.directoryRef, 'rooms', roomId)
    : spec.web ? path.join(evidence.runRef, 'rooms', entry.kind) : entry.directoryRef;
  const expectedRevision = spec.fullMatch ? entry.revision : entry.attack?.signedActions ?? entry.signedActions;
  const expectedHash = spec.web ? entry.trace.at(-1).stateHash
    : entry.attack?.terminalStateHash ?? entry.finalStateHash ?? entry.stateHash;
  const store = openWave3EngineeringStoreV1({ directory: path.join(root, directoryRef), filename: 'room.sqlite', readOnly: true });
  try {
    const head = await store.loadRoom(roomId);
    assert.equal(head.stateRevision, expectedRevision);
    assert.equal(head.envelope.stateHash, expectedHash);
    const bundle = await store.loadReplayBundle(roomId);
    const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition')
      .map(row => row.payload.payload.receipt);
    assert.equal(receipts.length, expectedRevision);
    assert.equal(receipts.at(-1).postStateHash, expectedHash);
    for (const [index, receipt] of receipts.entries()) {
      assert.equal(receipt.postStateRevision, index + 1);
      assert.equal(receipt.preStateHash, receipts[index - 1]?.postStateHash ?? bundle.initialEnvelope.stateHash);
      assert.ok(receipt.refereeSignature);
      if (receipt.confirmationPolicy.requiresExplicitHuman) assert.ok(receipt.confirmationProofHash);
    }
    const { completed } = verifyWave4FirebatSettlements(receipts);
    assert.equal(completed.length, 1);
    const { pieceId, resolved, skipped, declarationRevision, completionRevision, coverageReceiptHash } = completed[0];
    assert.equal(completed[0].melee, Boolean(spec.melee));
    if (!spec.fullMatch) {
      for (const kind of ['primary', 'spillover', 'numeric']) assert.ok(resolved.some(row => row.targetKind === kind));
    }
    const tampered = structuredClone(receipts);
    const splash = tampered.flatMap(row => row.events).find(event => event.pieceId === pieceId && event.templateBatch?.mainTarget === false);
    if (!spec.fullMatch) assert.ok(splash);
    if (splash) {
      if (spec.melee) splash.stages.surgeResult = 1;
      else splash.stages.effects.surgeResults = [1];
      assert.throws(() => verifyWave4FirebatSettlements(tampered), { name: 'AssertionError' });
    }
    if (splash && !spec.melee) {
      splash.stages.effects.surgeResults = [];
      splash.stages.effects.lockedInApplied = true;
      assert.throws(() => verifyWave4FirebatSettlements(tampered), { name: 'AssertionError' });
    }
    const changedDice = structuredClone(receipts);
    const rangedTemplate = changedDice.flatMap(row => row.events)
      .find(event => event.type === 'ranged_attack' && event.pieceId === pieceId && event.firebatBatchId && event.templateBatch);
    if (!spec.melee && !spec.noRemainingCoverage) assert.ok(rangedTemplate);
    if (rangedTemplate) {
      const rolls = rangedTemplate.stages.hit.rolls;
      rolls[0] = rolls[0] % 6 + 1;
      assert.throws(() => verifyWave4FirebatSettlements(changedDice), /stage dice must match the signed chance reveals/);
    }
    const casualtyRevision = resolved.find(row => row.targetKind === 'spillover' && row.casualtyOwner)?.revision
      ?? resolved.find(row => row.casualtyOwner)?.revision;
    if (!spec.fullMatch) assert.ok(casualtyRevision);
    if (casualtyRevision) {
      const wrongSigner = structuredClone(receipts);
      const chosen = wrongSigner.find(row => row.postStateRevision === casualtyRevision);
      chosen.applyingSeatKey = chosen.applyingSeatKey === 'player1' ? 'player2' : 'player1';
      assert.throws(() => verifyWave4FirebatSettlements(wrongSigner), /signed by the affected unit owner/);
    }
    if (spec.fullMatch) {
      assert.equal(entry.terminal, true);
      assert.equal(entry.recoveredBothSeats, true);
      const declaration = entry.firebatActions.find(event => event.type === 'firebat_flamer_declared');
      assert.equal(declaration?.revision, declarationRevision);
      assert.equal(declaration?.coverageReceiptHash, coverageReceiptHash);
    }
    if (spec.noRemainingCoverage) {
      const [batch] = resolved;
      assert.equal(resolved.length, 1);
      assert.equal(skipped.length, 1);
      assert.equal(batch.targetKind, 'numeric');
      assert.equal(batch.casualtyModelIds.length, 1);
      assert.equal(batch.supplyLost, 0);
      assert.ok(!rangedTemplate && skipped[0].endsWith('::' + batch.targetId));
      assert.ok(declarationRevision < batch.revision && batch.revision < completionRevision);
      const wrongSkippedTarget = structuredClone(receipts);
      const skip = wrongSkippedTarget[completionRevision - 1].events.find(event => event.type === 'blast_template_batch_skipped');
      skip.targetId += ':unsigned-substitute';
      assert.throws(() => verifyWave4FirebatSettlements(wrongSkippedTarget), /skipped batch must match/);
    }
    if (spec.coldReplayRef) {
      const cold = JSON.parse(await fs.readFile(path.join(evidenceDirectory, spec.coldReplayRef), 'utf8')).results[0];
      const { newSignedActions, ...replayed } = cold;
      assert.equal(newSignedActions, 0);
      assert.deepEqual(replayed, entry);
      assert.deepEqual(verifyWave4FirebatSettlements(receipts, { rangedOnly: true }), entry.firebatSettlements);
    }
    if (spec.web) assert.ok(entry.twoSeatsVerified && entry.bothSeatsReplayVerified);
    results.push({ evidenceRef, roomId, signedActions: expectedRevision, stateHash: expectedHash,
      melee: Boolean(spec.melee), web: Boolean(spec.web || spec.fullMatch), completionRevision, resolved, skipped,
      ...(spec.fullMatch ? { webTerminal: true, declarationRevision, coverageReceiptHash } : {}),
      ...(spec.coldReplayRef ? { coldReplayRef: spec.coldReplayRef } : {}),
      ...(spec.noRemainingCoverage ? { signedSkipVerified: true, tamperedSkippedTargetRejected: true } : {}),
      ...(splash ? { invalidSpilloverSurgeRejected: true } : {}),
      ...(splash && !spec.melee ? { invalidSpilloverLockedInRejected: true } : {}),
      ...(rangedTemplate ? { tamperedStageDieRejected: true } : {}),
      ...(casualtyRevision ? { wrongCasualtySeatRejected: true } : {}) });
  } finally { store.close(); }
}
const report = { schema: 'starcraft_tmg_wave4_firebat_settlement_receipts_v1', status: 'verified_existing_scope_receipts',
  results, geometryMillimetres: [190, 60], engineeringOnly: true, sourceHeldDefinitions: 39, newGameAtoms: 0,
  fullMatchAdmission: false, modelCalls: 0, trainingTruth: false };
await atomicWrite(path.join(evidenceDirectory, 'firebat-settlement-audit.public.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ verifiedRooms: results.length, resolved: results.reduce((sum, row) => sum + row.resolved.length, 0) }));
