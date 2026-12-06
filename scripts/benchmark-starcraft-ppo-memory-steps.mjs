import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {resolveStarcraftTmgEffectiveActingSideV1} from '../packages/online-agent-session/effective-acting-side-v1.mjs';
import {replaySampledDecision, seatSamplingStreams, verifyPolicy} from '../packages/ppo/actor-critic-v1.mjs';
import {createPpoDecisionPort} from '../packages/ppo/decision-port-v1.mjs';
import {projectStarcraftTmgStateForViewerV3} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {applyPpoNativeBranch} from './support/starcraft-ppo-recovery-branch.mjs';
import {enumeratePpoCandidates, knowledgeAtEnvelope, loadPpoV31Inputs, openPpoV31Room,
  verifyPpoRecordedMenu} from './support/starcraft-ppo-v31-host-v1.mjs';

// Read an authenticated frozen-game snapshot. Play a shadow prefix with the
// real decision port, native rules and chance, then audit the signed journal.
const [snapshotFile, scheduleFile, startText, countText, output] = process.argv.slice(2);
const start = Number(startText), count = Number(countText);
assert.ok(output && Number.isSafeInteger(start) && start >= 0 && Number.isSafeInteger(count) && count > 0);
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const proof = await read(snapshotFile), roomId = proof.room;
assert.ok(proof.sqliteQuickCheck && start + count <= proof.revision);
const job = (await read(scheduleFile)).find(entry => entry.id === proof.job);
const policy = await read(path.join(proof.snapshot, 'behavior-checkpoint.json'));
assert.equal(job.pairHash, policy.freeze.rosterPairHash);
const sampleFile = await fs.readFile(path.join(proof.snapshot, 'samples.ndjson'), 'utf8');
const samples = sampleFile.trimEnd().split('\n').map(JSON.parse);
assert.equal(samples.length, proof.sampleStateLinks);
const loaded = await loadPpoV31Inputs(fileURLToPath(new URL('../', import.meta.url)));
const host = await openPpoV31Room({loaded, roomId, directory: proof.snapshot, readOnly: true,
  matchId: roomId + '-chance', sceneKind: policy.freeze.scenario, candidateVersion: policy.freeze.candidateVersion});
try {
  const {engine, store} = host.native;
  verifyPolicy(policy, host.freeze);
  const {grants} = await store.loadOwnedRoom(roomId);
  const checkpoint = start ? await store.loadCheckpointAtRevision(roomId, start) : null;
  if (start) assert.equal(checkpoint?.stateRevision, start, 'start must be a saved checkpoint revision');
  const restored = engine.replay({initialEnvelope: host.initial, checkpoint, journal: [], reuseVerifiedPrefix: false});
  assert.ok(restored.ok, restored.reason);
  const first = restored.envelope;
  assert.equal(first.stateHash, samples[start].stateHash);
  const originals = [];
  for (let sequence = 1; sequence <= proof.privateRowsAuthenticated && originals.length < count; sequence++) {
    const row = await store.loadPrivateJournalEntryAt(roomId, sequence);
    if (row.payload.type !== 'accepted_transition') continue;
    const receipt = row.payload.payload.receipt;
    if (receipt.preStateRevision >= start) originals.push(receipt);
  }
  assert.equal(originals.length, count);
  const streams = seatSamplingStreams(job.seed);
  for (const prior of samples.slice(0, start)) {
    assert.equal(prior.policyId, policy.policyId);
    replaySampledDecision(policy, prior.observation, streams[prior.toPlay], prior);
  }
  let envelope = first, generated;
  const seats = ['player1', 'player2'];
  for (const seat of seats) {
    const budget = host.initial.state.armyCompositionUpgradeAuditsBySide[seat].armyResourceBudgetResult;
    assert.equal(budget.mineralBudget, 2000);
    assert.equal(budget.mineralSpent, 2000);
  }
  const ports = Object.fromEntries(seats.map(seat => [seat, createPpoDecisionPort({
    policy, freeze: host.freeze, random: streams[seat],
    readKnowledge: projection => knowledgeAtEnvelope(envelope, projection, loaded.inputs.dataset, host.freeze.candidateVersion),
    onSample: record => { generated = record; },
  })]));
  const timings = [], journal = [];
  for (let i = 0; i < count; i++) {
    const begin = performance.now(), cpuStart = process.cpuUsage();
    const seat = resolveStarcraftTmgEffectiveActingSideV1(envelope.state).sideKey;
    const scope = {roomId, seatKey: seat, matchBindingHash: envelope.matchBindingHash};
    const legal = engine.legalSpace(envelope, {internalServerAuthority: true, sideKey: seat});
    const roomProjection = {viewer: {seatKey: seat}, room: {roomId, stateRevision: envelope.stateRevision,
      stateHash: envelope.stateHash}, matchBinding: {bindingHash: envelope.matchBindingHash},
      state: projectStarcraftTmgStateForViewerV3(envelope.state, seat)};
    const menuStart = performance.now();
    const menu = enumeratePpoCandidates(host.rulePort, envelope, legal, host.freeze.candidateVersion);
    assert.ok(menu.coverage.every(row => row.accepted > 0 && !row.unsampledChoices?.length));
    const decisionStart = performance.now();
    generated = null;
    const decision = await ports[seat].decide({scope, roomProjection, legalSpace: legal, spatialActionSpace: {ppo: menu}});
    const applyStart = performance.now();
    const applied = applyPpoNativeBranch({engine, aggregate: {grants}, start: envelope, actor: seat,
      legal, proposal: decision.proposal, purpose: 'shadow-memory-benchmark'});
    const end = performance.now(), cpu = process.cpuUsage(cpuStart);
    // Original actions, targets and future states enter only the comparison.
    const saved = samples[start + i], original = originals[i];
    assert.equal(saved.toPlay, seat);
    assert.equal(saved.stateRevision, envelope.stateRevision);
    assert.equal(original.preStateRevision, envelope.stateRevision);
    assert.equal(original.preStateHash, envelope.stateHash);
    assert.equal(original.previousJournalHash, i ? originals[i - 1].journalHash : first.journalHeadHash);
    verifyPpoRecordedMenu(menu.candidates, saved);
    assert.deepEqual(generated, saved);
    assert.deepEqual(applied.receipt.proposal, original.proposal);
    assert.deepEqual(applied.receipt.action, original.action);
    assert.equal(applied.receipt.eventsHash, original.eventsHash);
    assert.equal(applied.envelope.stateHash, original.postStateHash);
    journal.push(applied.receipt);
    envelope = applied.envelope;
    timings.push({revision: envelope.stateRevision, seat, action: original.action.actionType, candidates: menu.candidates.length,
      stateHash: envelope.stateHash, observationHash: generated.observationHash, originalReceiptHash: original.journalHash,
      projectionAndLegalMs: menuStart - begin, menuMs: decisionStart - menuStart, decisionMs: applyStart - decisionStart,
      nativeTransitionMs: end - applyStart, stepMs: end - begin, cpuMs: (cpu.user + cpu.system) / 1000});
    console.log(JSON.stringify({revision: envelope.stateRevision, stepMs: Math.round(end - begin)}));
  }
  const replayStart = performance.now(), replayCpu = process.cpuUsage();
  const replay = engine.replay({initialEnvelope: first, journal, reuseVerifiedPrefix: false});
  assert.ok(replay.ok, replay.reason);
  assert.equal(replay.envelope.stateHash, envelope.stateHash);
  assert.equal(replay.envelope.journalHeadHash, envelope.journalHeadHash);
  const cpuDelta = process.cpuUsage(replayCpu);
  const report = {room: roomId, job: job.id, mode: job.mode, seed: job.seed, policyId: policy.policyId,
    start, count, timings, prefixReplayMs: performance.now() - replayStart, prefixReplayCpuMs: (cpuDelta.user + cpuDelta.system) / 1000,
    originalSamplesSha256: proof.samplesSha256, finalStateHash: envelope.stateHash, shadowReceiptChainHash: hash(journal.map(r => r.journalHash)),
    sameProcessPrefixReplay: true, perStepRoomDatabaseWrites: 0, sourceRoomReadOnly: true, trainingTruth: false};
  await atomicWrite(output, JSON.stringify(report, null, 2) + '\n');
} finally { host.native.close(); }
