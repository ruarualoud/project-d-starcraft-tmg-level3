import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { constants as bufferLimits } from 'node:buffer';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createViewerStateInterner, hashPlayerViewTrajectory } from '../packages/training-data/player-view-trajectory-storage-v1.mjs';
import { createStarcraftTmgPlayerViewTrajectoryCompilerV1 } from '../packages/training-data/player-view-trajectory-v1.mjs';
import { createPpoTrainingDataAdapter } from '../packages/ppo/training-data-v1.mjs';
import { ppoSourceTrajectoryPath, readPpoSourceTrajectory, readPpoTrajectory, readVerifiedPpoSourceTrajectory, writePpoTrajectory } from './lib/ppo-trajectory-file.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const [mode, work, source] = process.argv.slice(2);
const dir = await fs.mkdtemp(path.join(work, 'trajectory-' + mode + '-'));
const outputName = { 'gzip-record': 'trajectory.json.gz', 'gzip-long': 'trajectory.json.gz', 'brotli-record': 'trajectory.json.br' }[mode] ?? 'trajectory.json';
const file = path.join(dir, outputName);
const result = { mode, trainingTruth: false };
function fileVerifier() {
  const unused = () => { throw Error('unexpected verification dependency'); };
  return createStarcraftTmgPlayerViewTrajectoryCompilerV1({
    authorityEngine: { legalSpace: unused, replay: unused }, roomStore: { loadReplayBundle: unused },
  }).verify;
}
if (mode === 'framing') {
  const value = { 7: 'header', nested: { steps: [], text: '踩点 \\" {} [ ],\n' },
    steps: [{ toPlay: 'player1', actorInput: { viewerState: { board: { map: ['地形'], tokens: [] } } } },
      { nested: ['\\', '"]}', '🙂'], toPlay: 'player2' }], tail: ['a'] };
  await writePpoTrajectory(file, value);
  assert.deepEqual(JSON.parse(await fs.readFile(file, 'utf8')), value);
  const compressed = ppoSourceTrajectoryPath({directory: dir, sourceTrajectoryFile: 'trajectory.json.gz'});
  assert.equal(ppoSourceTrajectoryPath({directory: dir}), file);
  assert.throws(() => ppoSourceTrajectoryPath({directory: dir, sourceTrajectoryFile: '../another-room.json'}));
  await writePpoTrajectory(compressed, value);
  const intact = await fs.readFile(compressed);
  assert.deepEqual(gunzipSync(intact), await fs.readFile(file));
  assert.deepEqual(await readPpoTrajectory(compressed, {highWaterMark: 1}), value);
  await assert.rejects(writePpoTrajectory(compressed, {steps: [{}, BigInt(1)]}));
  assert.deepEqual(await fs.readFile(compressed), intact);
  assert.ok(!(await fs.readdir(dir)).some(name => name.includes('.pending-')));
  await fs.writeFile(compressed, intact.subarray(0, -4));
  await assert.rejects(readPpoTrajectory(compressed));
  const damaged = Buffer.from(intact);
  damaged[damaged.length - 8] ^= 1;
  await fs.writeFile(compressed, damaged);
  await assert.rejects(readPpoTrajectory(compressed));
  result.gzipIntegrityAndAtomicWrite = true;
  const item = { directory: dir, sourceTrajectoryFile: 'trajectory.json.br' };
  const brotli = ppoSourceTrajectoryPath(item);
  assert.throws(() => readPpoSourceTrajectory(item), /missing source trajectory file SHA-256/);
  item.sourceTrajectoryFileSha256 = await writePpoTrajectory(brotli, value);
  const encoded = await fs.readFile(brotli);
  assert.equal(item.sourceTrajectoryFileSha256, createHash('sha256').update(encoded).digest('hex'));
  assert.deepEqual(brotliDecompressSync(encoded), await fs.readFile(file));
  assert.deepEqual(await readPpoSourceTrajectory(item), value);
  assert.deepEqual(await readPpoTrajectory(brotli, { highWaterMark: 1, expectedFileSha256: item.sourceTrajectoryFileSha256 }), value);
  await assert.rejects(readPpoSourceTrajectory({ ...item, sourceTrajectoryFileSha256: '0'.repeat(64) }), /SHA-256 mismatch/);
  await assert.rejects(writePpoTrajectory(brotli, { steps: [BigInt(1)] }));
  assert.deepEqual(await fs.readFile(brotli), encoded);
  assert.ok(!(await fs.readdir(dir)).some(name => name.includes('.pending-')));
  await fs.appendFile(brotli, Buffer.from([0]));
  await assert.rejects(readPpoSourceTrajectory(item));
  await fs.writeFile(brotli, encoded.subarray(0, -3));
  await assert.rejects(readPpoSourceTrajectory(item));
  result.brotliIntegrityAndAtomicWrite = true;
  for (const size of [1, 2, 3, 7, 256]) {
    assert.deepEqual(await readPpoTrajectory(file, { highWaterMark: size }), value);
  }
  assert.equal(hashPlayerViewTrajectory(value), hash(value));
  const intern = createViewerStateInterner();
  const view = { board: { map: ['a'], tokens: [1] }, hand: ['A'] };
  const first = intern(view, 'player1');
  view.board.tokens.push(2);
  const moved = intern(view, 'player1');
  const opponent = intern({ board: view.board, hand: ['B'] }, 'player2');
  assert.equal(first.board.map, moved.board.map);
  assert.deepEqual(first.board.tokens, [1]);
  assert.deepEqual(moved.board.tokens, [1, 2]);
  assert.deepEqual(first.hand, ['A']);
  assert.deepEqual(opponent.hand, ['B']);
  assert.throws(() => moved.board.map.push('unexpected mutation'));
  const event = { id: 1, events: [{ action: '移动, [1]' }] };
  const start = intern({ log: [event] }, 'player1').log;
  const extended = intern({ log: [event, { id: 2 }] }, 'player1').log;
  assert.equal(extended[0], start[0]);
  assert.throws(() => extended[0].events.push({ action: 'changed' }));
  const otherSeat = intern({ log: [event, { id: 2 }] }, 'player2').log;
  assert.deepEqual(otherSeat, extended);
  assert.notEqual(otherSeat[0], extended[0]);
  event.events[0].action = 'replacement';
  const changed = intern({ log: [event, { id: 2 }, { id: 3 }] }, 'player1').log;
  assert.equal(changed[0].events[0].action, 'replacement');
  assert.equal(start[0].events[0].action, '移动, [1]');
  assert.deepEqual(intern({ log: [event] }, 'player1').log, [event]);
  const numeric = intern({ log: [1] }, 'player1').log;
  assert.deepEqual(intern({ log: [10, 2] }, 'player1').log, [10, 2]);
  assert.deepEqual(numeric, [1]);
  const histories = [{ a: 1, b: 2 }, { b: 2, a: 1 }, { a: 99, b: 2 }];
  const records = histories.map(entry => ({
    toPlay: 'player1', actorInput: { viewerState: { log: [histories[0]] }, publicHistoryPrefix: [entry] },
  }));
  records.push({ ...records[0], toPlay: 'player2' });
  await writePpoTrajectory(file, { steps: records });
  const historyItem = { directory: dir };
  const mutable = (await readPpoSourceTrajectory(historyItem)).steps[0].actorInput;
  mutable.publicHistoryPrefix[0].a = 7;
  assert.equal(mutable.viewerState.log[0].a, 1);
  const { trajectory: frozen } = await readVerifiedPpoSourceTrajectory(historyItem, candidate => {
    assert.equal(JSON.stringify(candidate.steps), JSON.stringify(records));
  });
  const views = frozen.steps.map(row => row.actorInput);
  assert.equal(views[0].publicHistoryPrefix, views[0].viewerState.log);
  assert.notEqual(views[1].publicHistoryPrefix, views[1].viewerState.log);
  assert.notEqual(views[2].publicHistoryPrefix, views[2].viewerState.log);
  assert.notEqual(views[3].publicHistoryPrefix, views[0].publicHistoryPrefix);
  await fs.writeFile(file, JSON.stringify(value).replace('"steps":[{', '"st\\u0065ps":[{'));
  assert.deepEqual(await readPpoTrajectory(file, { highWaterMark: 3 }), value);
  const old = await fs.readFile(file);
  await assert.rejects(writePpoTrajectory(file, {steps:[{}, BigInt(1)]}));
  assert.deepEqual(await fs.readFile(file), old);
  let rejected = 0;
  for (const bad of ['{"steps":[],"steps":[]}', '{"steps":[{},]}', '{"steps":[{}', '{"steps":[[}]}',
    '{"steps":[]x}', '{"steps":[]}\u00a0', '{"steps":{}}', '{"steps":[],"x":1,}', '{"steps":[,]}']) {
    await fs.writeFile(file, bad);
    await assert.rejects(readPpoTrajectory(file, { highWaterMark: 3 }));
    rejected++;
  }
  result.rejectedInvalidFiles = rejected;
  result.priorFileSurvivedFailedWrite = true;
} else if (mode === 'learner-record') {
  const directory = path.dirname(source);
  const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
  const collection = await read(path.join(directory, '../collection.public.json'));
  const item = collection.results.find(row => row.episodeId === path.basename(directory));
  assert.ok(item, 'source room must belong to the collection');
  assert.equal(ppoSourceTrajectoryPath({ ...item, directory }), source);
  const sourceTrajectory = await readPpoSourceTrajectory({ ...item, directory });
  const rollout = await read(path.join(directory, 'rollout.json'));
  const policy = await read(path.join(directory, '../behavior-checkpoint.json'));
  const stored = await read(path.join(directory, 'learner-trajectory.json'));
  const learner = createPpoTrainingDataAdapter({ sourceTrajectory, rollout, policy, sourceVerifier: fileVerifier() });
  assert.equal(stored.contentIdentity.hash, item.trajectoryHash);
  assert.ok(learner.verify(stored));
  // A caller can annotate its own view. The stored, unmodified record must still verify.
  learner.trajectory.contentIdentity.kind = 'annotated local copy';
  assert.ok(learner.verify(stored));
  assert.throws(() => learner.verify(learner.trajectory));
  Object.assign(result, { source, steps: stored.steps.length, learnerHash: item.trajectoryHash,
    sourceHash: sourceTrajectory.contentIdentity.hash, rolloutHash: rollout.rolloutHash,
    archivedRecordVerifiedAfterLocalChange: true, changedLocalIdentityRejected: true });
} else if (['record', 'gzip-record', 'brotli-record'].includes(mode)) {
  // Only verify() is used here. Recompilation uses the native engine separately.
  const verify = fileVerifier();
  let old = await readPpoTrajectory(source);
  const rollout = JSON.parse(await fs.readFile(path.join(path.dirname(source), 'rollout.json'), 'utf8'));
  verify(old);
  assert.equal(old.contentIdentity.hash, rollout.trajectoryHash);
  const ordered = old.steps.map(step => [step.toPlay, step.contentIdentity.hash, hash(step.targets)]);
  const fileSha256 = await writePpoTrajectory(file, old);
  old = null;
  const item = {directory: dir, sourceTrajectoryFile: outputName, sourceTrajectoryFileSha256: fileSha256};
  const reread = await readPpoSourceTrajectory(item);
  verify(reread);
  assert.equal(reread.contentIdentity.hash, rollout.trajectoryHash);
  assert.deepEqual(reread.steps.map(step => [step.toPlay, step.contentIdentity.hash, hash(step.targets)]), ordered);
  let sourceChecks = 0;
  const checked = await readVerifiedPpoSourceTrajectory(item, value => { sourceChecks++; return verify(value); });
  assert.equal(checked.verify(checked.trajectory).trajectoryHash, rollout.trajectoryHash);
  assert.equal(sourceChecks, 1);
  assert.throws(() => { checked.trajectory.steps.at(-1).targets.valueTarget = 'late mutation'; });
  Object.freeze(reread);
  assert.equal(checked.verify(reread).trajectoryHash, rollout.trajectoryHash);
  reread.steps.at(-1).targets.valueTarget = 'late mutation';
  assert.throws(() => checked.verify(reread));
  assert.equal(sourceChecks, 3);
  Object.assign(result, { source, steps: ordered.length, originalHash: rollout.trajectoryHash, fileSha256, bytes: (await fs.stat(file)).size,
    seats: [...new Set(ordered.map(([seat]) => seat))], lateMutationRejected: true });
} else if (mode === 'recompile') {
  const { loadPpoV31Inputs, openPpoV31Room } = await import('./support/starcraft-ppo-v31-host-v1.mjs');
  const { fileURLToPath } = await import('node:url');
  const directory = path.dirname(source);
  const original = await readPpoTrajectory(source);
  const rollout = JSON.parse(await fs.readFile(path.join(directory, 'rollout.json'), 'utf8'));
  assert.equal(original.contentIdentity.hash, rollout.trajectoryHash);
  const loaded = await loadPpoV31Inputs(fileURLToPath(new URL('../', import.meta.url)));
  const host = await openPpoV31Room({ loaded, readOnly: true, sceneKind: rollout.freeze.scenario,
    candidateVersion: rollout.freeze.candidateVersion, directory, roomId: original.roomId,
    matchId: original.episodeId + '-chance' });
  try {
    const compiler = createStarcraftTmgPlayerViewTrajectoryCompilerV1({ authorityEngine: host.native.engine,
      roomStore: host.native.store });
    const next = await compiler.compile({ roomId: original.roomId, episodeId: original.episodeId,
      splitIdentity: original.splitIdentity, experimentCell: original.experimentLineage });
    assert.equal(next.contentIdentity.hash, original.contentIdentity.hash);
    assert.deepEqual(next.steps.map(s => s.contentIdentity.hash), original.steps.map(s => s.contentIdentity.hash));
    for (let i = 0; i < next.steps.length; i++) {
      assert.equal(JSON.stringify(next.steps[i]), JSON.stringify(original.steps[i]));
      const input = next.steps[i].actorInput;
      assert.equal(input.publicHistoryPrefix, input.viewerState.log);
    }
    if (source.endsWith('.br')) {
      const encoded = await writePpoTrajectory(path.join(dir, 'recompiled.json.br'), next);
      assert.equal(encoded, createHash('sha256').update(await fs.readFile(source)).digest('hex'));
      result.recompiledFileSha256 = encoded;
    }
    const proof = compiler.verify(next);
    assert.equal(compiler.verify(next), proof);
    assert.throws(() => { next.steps.at(-1).targets.valueTarget = 'late mutation'; });
    assert.deepEqual(compiler.verify(Object.freeze(original)), proof);
    original.steps.at(-1).targets.valueTarget = 'late mutation';
    assert.throws(() => compiler.verify(original));
    Object.assign(result, { source, steps: next.steps.length, originalHash: next.contentIdentity.hash,
      compiledFromNativeRoom: true });
  } finally { host.native.close(); }
} else if (mode === 'long' || mode === 'gzip-long') {
  // Repeat one real Standard step solely to exercise storage beyond V8's string limit.
  const real = await readPpoTrajectory(source);
  const sample = real.steps[0];
  const count = Math.ceil(bufferLimits.MAX_STRING_LENGTH / JSON.stringify(sample).length) + 1;
  const stress = { purpose: 'storage_regression_only', steps: Array(count).fill(sample) };
  const expected = hashPlayerViewTrajectory(stress);
  await writePpoTrajectory(file, stress);
  const bytes = (await fs.stat(file)).size;
  const logicalStepChars = count * JSON.stringify(sample).length;
  assert.ok(logicalStepChars > bufferLimits.MAX_STRING_LENGTH);
  if (mode === 'long') assert.ok(bytes > bufferLimits.MAX_STRING_LENGTH);
  const reread = await readPpoTrajectory(file);
  assert.equal(reread.steps.length, count);
  assert.equal(hashPlayerViewTrajectory(reread), expected);
  assert.deepEqual(reread.steps.at(-1), sample);
  const view = step => step.actorInput.viewerState.officialRosterDisclosureDataBundle;
  assert.equal(view(reread.steps[0]), view(reread.steps.at(-1)));
  Object.assign(result, { source, repeatedRecords: count, bytes, logicalStepChars, maxStringLength: bufferLimits.MAX_STRING_LENGTH,
    hash: expected, peakRssKiB: process.resourceUsage().maxRSS });
} else throw Error('expected framing, record, gzip-record, brotli-record, recompile, long or gzip-long');
await atomicWrite(path.join(dir, 'verification.public.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ dir, ...result }));
