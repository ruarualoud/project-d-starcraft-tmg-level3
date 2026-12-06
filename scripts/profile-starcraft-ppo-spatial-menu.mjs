import assert from 'node:assert/strict';
import { Session } from 'node:inspector/promises';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { projectStarcraftTmgStateForViewerV3 } from '../packages/room-runtime/in-memory-room-v1.mjs';
import { encodeVisibleDecision } from '../packages/ppo/decision-port-v1.mjs';
import { evaluate } from '../packages/ppo/actor-critic-v1.mjs';
import { enumeratePpoCandidates, knowledgeAtEnvelope, loadPpoV31Inputs, openPpoV31Room, verifyPpoRecordedMenu } from './support/starcraft-ppo-v31-host-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { createNativeParameterQuerySnapshot } from '../packages/product-composition/native-parameter-query-snapshot.mjs';
import { enumerateOfficialSelectedRosterRangedActionsV1 as rangedMenu,
  instantiateOfficialSelectedRosterRangedActionV1 as instantiateRanged } from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';

function verifyRangedQueryIsolation(state, seat) {
  const mutable = structuredClone(state);
  const owned = createNativeParameterQuerySnapshot(mutable);
  const checks = [];
  for (const sideKey of ['player1','player2']) {
    for (const includeDisabled of [false,true]) {
      const options = {sideKey, includeDisabled};
      const scalar = rangedMenu(mutable, options);
      assert.deepEqual(rangedMenu(owned, options), scalar);
      checks.push({sideKey, includeDisabled, menuHash: hash(scalar)});
    }
  }
  const options = {sideKey:seat, includeDisabled:true};
  const original = rangedMenu(owned, options);
  assert.ok(original.parameterDomains.length, 'control needs an actionable ranged domain');
  let sideReads = 0;
  const variableOptions = {includeDisabled:true, get sideKey() {
    return ++sideReads === 1 ? seat : seat === 'player1' ? 'player2' : 'player1';
  }};
  assert.deepEqual(rangedMenu(owned, variableOptions), original);
  assert.equal(sideReads, 1);
  mutable.phase = 'movement';
  const changed = createNativeParameterQuerySnapshot(mutable);
  assert.deepEqual(rangedMenu(changed, options), rangedMenu(mutable, options));
  assert.notDeepEqual(rangedMenu(changed, options), original);
  assert.throws(() => instantiateRanged(changed, original.parameterDomains[0], {}), /SELECTED_RANGED_PARAMETER_DOMAIN_STALE/);
  assert.deepEqual(rangedMenu(owned, options), original);
  return {checks, optionGetterReads:sideReads, staleDomainRejected:true, originalSnapshotPreserved:true};
}

const [snapshotFile, revisionText, output, extra] = process.argv.slice(2);
const revision = Number(revisionText);
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
assert.ok(output && Number.isSafeInteger(revision) && revision >= 0);
const proof = await read(snapshotFile);
assert.ok(proof.sqliteQuickCheck && revision < proof.revision);
const directory = proof.snapshot, roomId = proof.room;
const samples = (await fs.readFile(path.join(directory, 'samples.ndjson'), 'utf8')).trimEnd().split('\n');
const sample = JSON.parse(samples[revision]);
assert.equal(sample.stateRevision, revision);
const policy = await read(path.join(directory, 'behavior-checkpoint.json'));
assert.equal(sample.policyId, policy.policyId);
const loaded = await loadPpoV31Inputs(fileURLToPath(new URL('../', import.meta.url)));
const host = await openPpoV31Room({loaded, directory, roomId, readOnly: true, matchId: roomId + '-chance',
  sceneKind: policy.freeze.scenario, candidateVersion: policy.freeze.candidateVersion});
try {
  const {engine, store} = host.native;
  const cpRevision = revision - revision % 16;
  const cp = cpRevision ? await store.loadCheckpointAtRevision(roomId, cpRevision) : undefined;
  if (cpRevision) assert.equal(cp.stateRevision, cpRevision);
  const journal = [];
  for (let i = 1; i <= proof.privateRowsAuthenticated && journal.length < revision - cpRevision; i++) {
    const row = await store.loadPrivateJournalEntryAt(roomId, i);
    if (row.payload.type !== 'accepted_transition') continue;
    const receipt = row.payload.payload.receipt;
    if (receipt.preStateRevision >= cpRevision) journal.push(receipt);
  }
  assert.equal(journal.length, revision - cpRevision);
  const replay = engine.replay({initialEnvelope: host.initial, checkpoint: cp, journal, reuseVerifiedPrefix: false});
  assert.ok(replay.ok, replay.reason);
  const e = replay.envelope, seat = sample.toPlay;
  assert.equal(e.stateHash, sample.stateHash);
  assert.equal(e.stateRevision, revision);
  const space = engine.legalSpace(e, {internalServerAuthority: true, sideKey: seat});
  assert.equal(space.legalSpaceHash, sample.legalSpaceHash);

  const byDomain = new Map();
  let setupMs;
  const port = {...host.rulePort, bindParameterQuery(state, sideKey) {
    const start = performance.now();
    const query = host.rulePort.bindParameterQuery(state, sideKey);
    setupMs = performance.now() - start;
    return (d, parameters) => {
      if (!byDomain.has(d.domainId)) byDomain.set(d.domainId, {actionType: d.actionType, calls: 0, rejected: 0, ms: 0});
      const stats = byDomain.get(d.domainId), start = performance.now();
      stats.calls++;
      try { return query(d, parameters); }
      catch (err) { stats.rejected++; throw err; }
      finally { stats.ms += performance.now() - start; }
    };
  }};
  const session = new Session();
  session.connect();
  let menu, profile, elapsedMs, cpuMs;
  try {
    await session.post('Profiler.enable');
    await session.post('Profiler.setSamplingInterval', {interval: 5000});
    await session.post('Profiler.start');
    const start = performance.now(), cpu = process.cpuUsage();
    menu = enumeratePpoCandidates(port, e, space, policy.freeze.candidateVersion);
    elapsedMs = performance.now() - start;
    const delta = process.cpuUsage(cpu);
    cpuMs = (delta.user + delta.system) / 1000;
    ({profile} = await session.post('Profiler.stop'));
  } finally { session.disconnect(); }
  assert.equal(hash(e.state), e.stateHash, 'candidate generation mutated the source position');
  verifyPpoRecordedMenu(menu.candidates, sample);
  assert.deepEqual(menu.coverage, sample.candidateCoverage);
  const projection = {viewer: {seatKey: seat}, room: {stateRevision: revision, stateHash: e.stateHash},
    state: projectStarcraftTmgStateForViewerV3(e.state, seat)};
  const observation = encodeVisibleDecision({roomProjection: projection, legalSpace: space, candidates: menu.candidates,
    freeze: policy.freeze, knowledge: knowledgeAtEnvelope(e, projection, loaded.inputs.dataset, policy.freeze.candidateVersion)});
  assert.deepEqual(observation, sample.observation);
  const out = evaluate(policy, observation);
  assert.ok(Math.abs(out.value - sample.oldValue) < 1e-10);
  assert.ok(Math.abs(out.logProbabilities[sample.actionIndex] - sample.oldLogProb) < 1e-10);
  const nodes = new Map(profile.nodes.map(node => [node.id, node]));
  const parents = new Map(profile.nodes.flatMap(node => (node.children ?? []).map(id => [id, node.id])));
  const helperNames = new Set(['hashStarcraftTmgContract', 'structuredClone', 'canonicalPath']);
  const callerCounts = new Map();
  for (const node of profile.nodes) {
    if (!node.hitCount) continue;
    const chain = [];
    for (let current = node; current; current = nodes.get(parents.get(current.id))) {
      const frame = current.callFrame;
      if (!chain.length && !helperNames.has(frame.functionName)) continue;
      chain.push([frame.functionName, frame.url.split('/').slice(-2).join('/'), frame.lineNumber + 1]);
      if (chain.length === 6) break;
    }
    if (chain.length) {
      const key = JSON.stringify(chain);
      callerCounts.set(key, (callerCounts.get(key) ?? 0) + node.hitCount);
    }
  }
  const topHelperCallers = [...callerCounts].sort((a, b) => b[1] - a[1]).slice(0, 24)
    .map(([key, samples]) => ({framesFromNearestHelper: JSON.parse(key), samples}));
  const frames = profile.nodes.filter(n => n.hitCount > 0).map(n => ({name: n.callFrame.functionName,
    file: n.callFrame.url.split('/').slice(-2).join('/'), line: n.callFrame.lineNumber + 1, samples: n.hitCount}));
  const byFamily = {};
  for (const row of byDomain.values()) {
    const x = byFamily[row.actionType] ??= {domains: 0,calls: 0,rejected: 0,ms: 0};
    x.domains++; x.calls += row.calls; x.rejected += row.rejected; x.ms += row.ms;
  }
  const result = {room: roomId, revision, stateHash: e.stateHash, originalReceiptHash: e.journalHeadHash,
    policyId: policy.policyId, candidateCount: menu.candidates.length, menuAndObservationMatch: true,
    observationHash: hash(observation), elapsedMs, cpuMs, setupMs, byFamily,
    profileSamples: profile.samples.length, topLeafFrames: frames.sort((a,b) => b.samples - a.samples).slice(0,18),
    topHelperCallers,
    trainingTruth: false};
  if (extra === '--check-ranged-query') result.rangedQueryIsolation = verifyRangedQueryIsolation(e.state, seat);
  await atomicWrite(output, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({output, elapsedMs, cpuMs, stateHash: e.stateHash}));
} finally {host.native.close();}
