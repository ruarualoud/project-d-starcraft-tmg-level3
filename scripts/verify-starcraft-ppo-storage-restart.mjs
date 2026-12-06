import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPolicy, verifyPolicy} from '../packages/ppo/actor-critic-v1.mjs';
import {verifyRosterPair} from '../packages/roster-strategist/roster-family-search-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {currentRosterJobRoom, storageRestartMarker, withRosterCollectorLease} from './support/starcraft-roster-campaign-scheduler.mjs';

const [roomArg, probeArg, mode] = process.argv.slice(2);
assert.ok(roomArg && (probeArg === 'public-tail' || /^[1-9][0-9]*$/.test(probeArg)));
assert.ok(!mode || mode === '--queue-retry');
const room = path.resolve(roomArg), roomId = path.basename(room), directory = path.dirname(room);
const jobId = path.basename(directory), campaign = path.dirname(path.dirname(directory));
assert.equal(path.basename(path.dirname(directory)), 'games');
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));

async function verify() {
  const failure = await read(path.join(room, 'failure.public.json'));
  assert.ok(failure.infrastructureFailure && failure.eligibleForTraining === false);
  const marker = storageRestartMarker(failure.message);
  assert.ok(marker, 'expected a logged SQLite failure');
  const progress = await read(path.join(room, 'progress.public.json'));
  assert.equal(progress.episodeId, roomId);
  assert.equal(progress.replayMatches, true);
  const frozen = await read(path.join(campaign, 'campaign.json'));
  const entry = (await read(path.join(campaign, 'explore.json'))).find(j => j.id === jobId);
  const {id, ...job} = entry;
  assert.equal(hash(job), id);
  const pair = await read(path.join(room, 'roster-pair.json'));
  assert.deepEqual(pair, await read(path.join(campaign, 'pairs', job.pairHash + '.json')));
  const policy = await read(path.join(room, 'behavior-checkpoint.json'));
  verifyPolicy(policy);
  verifyRosterPair(pair, frozen.release, policy.freeze.scenario);
  assert.equal(policy.freeze.rosterPairHash, job.pairHash);
  assert.equal(pair.pairHash, job.pairHash);
  assert.equal(policy.freeze.candidateManifestHash, frozen.release.manifestHash);
  assert.equal(policy.freeze.datasetHash, frozen.release.datasetHash);
  assert.equal(policy.freeze.candidateVersion, frozen.actor.candidateVersion);
  assert.equal(policy.encoderVersion, frozen.actor.encoderVersion);
  const reference = createPolicy({globalSize: policy.critic.input, candidateSize: policy.actor.input - policy.critic.input,
    freeze: policy.freeze, encoderVersion: policy.encoderVersion, seed: frozen.actor.initializationSeed});
  assert.equal(reference.policyId, policy.policyId);
  const samples = createReadStream(path.join(room, 'samples.ndjson'), {encoding: 'utf8'});
  const lines = createInterface({input: samples, crlfDelay: Infinity});
  let firstSample;
  try { for await (const line of lines) { firstSample = JSON.parse(line); break; } }
  finally { lines.close(); samples.destroy(); }
  assert.equal(firstSample.stateRevision, 0);
  assert.equal(firstSample.policyId, policy.policyId);
  assert.equal(hash(firstSample.observation), firstSample.observationHash);
  const db = new DatabaseSync(path.join(room, 'room.sqlite'), {readOnly: true});
  let stateRevision, storageCode;
  const sequence = probeArg === 'public-tail' ? null : Number(probeArg);
  try {
    stateRevision = db.prepare('SELECT state_revision FROM sc_rooms WHERE room_id=?').get(roomId).state_revision;
    assert.ok(stateRevision >= progress.revision);
    try {
      if (sequence === null) {
        const row = db.prepare('SELECT payload_json FROM sc_public_journal WHERE room_id=? ORDER BY sequence DESC LIMIT 1').get(roomId);
        assert.ok(row?.payload_json);
      } else {
        assert.ok(Number.isSafeInteger(sequence));
        const row = db.prepare('SELECT payload_cipher FROM sc_private_journal WHERE room_id=? AND sequence=?').get(roomId, sequence);
        assert.ok(row?.payload_cipher);
      }
    } catch (error) {
      if (error.code !== 'ERR_SQLITE_ERROR' || ![10, 11, 26].includes(error.errcode & 255)) throw error;
      storageCode = error.errcode;
    }
  } finally { db.close(); }
  assert.ok(storageCode, 'the named storage fault must reproduce against the original room');
  const proof = {kind: 'verified_original_room_storage_error_v1', roomId, jobId, job, policyId: policy.policyId,
    previousFailureHash: hash(failure), previousProgressHash: hash(progress), loggedFailureDecisions: failure.sampledDecisions,
    progressRevision: progress.revision, sqliteHeadRevision: stateRevision, firstSampleHash: hash(firstSample),
    storageProbe: {journal: sequence === null ? 'public_tail' : 'private_sequence', sequence, sqliteErrorCode: storageCode},
    restartFromRevision: 0, inheritedSamples: 0, trainingTruth: false};
  const evidenceFile = 'storage-restart-' + roomId + '.public.json';
  async function publish(file, content) {
    const old = await read(file).catch(e => { if (e.code !== 'ENOENT') throw e; return null; });
    if (old !== null) assert.deepEqual(old, content);
    else await atomicWrite(file, JSON.stringify(content, null, 2) + '\n');
  }
  await publish(path.join(campaign, evidenceFile), proof);
  if (mode) {
    const collection = await fs.stat(path.join(directory, 'collection.public.json')).catch(e => { if (e.code !== 'ENOENT') throw e; return null; });
    assert.ok(!collection, 'job already has a collection');
    await publish(path.join(directory, marker.prefix + roomId + '.public.json'), {schema: marker.schema,
      roomId, jobId, evidenceFile, evidenceHash: hash(proof)});
    assert.notEqual(await currentRosterJobRoom(directory), room);
  }
  console.log(JSON.stringify({roomId, evidenceFile, stateRevision, progressRevision: progress.revision, storageCode, queued: Boolean(mode)}));
}
if (mode) await withRosterCollectorLease(directory, verify);
else await verify();
