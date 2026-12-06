import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { openWave3EngineeringStoreV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const [snapshotFile, originalArg, outputParent] = process.argv.slice(2);
assert.ok(outputParent);
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const proof = await read(snapshotFile), original = path.resolve(originalArg), room = path.basename(original);
assert.equal(room, proof.room);
assert.equal(path.basename(path.dirname(original)), proof.job);
const progress = await read(path.join(original, 'progress.public.json'));
const failure = await read(path.join(original, 'failure.public.json'));
assert.equal(failure.infrastructureFailure, true);
assert.equal(failure.eligibleForTraining, false);
assert.equal(progress.episodeId, room);
const dir = await fs.mkdtemp(path.join(outputParent, 'original-tail-'));
const encrypted = path.join(dir, 'original-rows.private.ndjson');
const headDb = new DatabaseSync(path.join(original, 'room.sqlite'), {readOnly: true});
const store = openWave3EngineeringStoreV1({directory: original, filename: 'room.sqlite', readOnly: true});
const rows = await fs.open(encrypted, 'wx', 0o600);
const digest = createHash('sha256');
let head, last = {revision: proof.revision, stateHash: proof.stateHash, receiptHash: proof.receiptHash};
const accepted = [], checkpoints = [], unreadableTrailingRows = [];
try {
  head = headDb.prepare('SELECT state_revision,private_sequence FROM sc_rooms WHERE room_id=?').get(room);
  assert.equal(head.state_revision, progress.revision);
  const sourceSamples = await fs.readFile(path.join(original, 'samples.ndjson'));
  const baseline = await fs.readFile(path.join(proof.snapshot, 'samples.ndjson'));
  assert.ok(sourceSamples.subarray(0, baseline.length).equals(baseline));
  const tail = sourceSamples.subarray(baseline.length);
  const samplesFile = path.join(dir, 'samples-tail.private.ndjson');
  await fs.writeFile(samplesFile, tail, {flag:'wx',mode:0o600,flush:true});
  assert.deepEqual(await fs.readFile(samplesFile),tail);
  const samples = tail.toString('utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse);
  assert.equal(samples.length, failure.sampledDecisions - proof.revision);
  const rowAt = headDb.prepare('SELECT payload_cipher FROM sc_private_journal WHERE room_id=? AND sequence=?');
  for (let sequence = proof.privateRowsAuthenticated + 1; sequence <= head.private_sequence; sequence++) {
    let raw, actual;
    try {
      raw = rowAt.get(room, sequence);
      assert.ok(raw?.payload_cipher);
      actual = await store.loadPrivateJournalEntryAt(room, sequence);
    } catch (error) {
      // Pending lease/preview rows can follow the complete signed prefix.
      // Never bridge a missing row before any remaining original receipt.
      if (last.revision !== head.state_revision || last.stateHash !== progress.stateHash
        || last.receiptHash !== progress.receiptHash || error.code !== 'ERR_SQLITE_ERROR'
        || ![10,11,26].includes(error.errcode & 255)) throw error;
      unreadableTrailingRows.push({sequence,sqliteErrorCode:error.errcode});
      continue;
    }
    assert.equal(actual.sequence, sequence);
    const line = JSON.stringify({sequence,payload_cipher:raw.payload_cipher,
      ...(actual.payload.type === 'accepted_transition' ? {receipt:actual.payload.payload.receipt} : {})}) + '\n';
    await rows.writeFile(line); digest.update(line);
    if (actual.payload.type !== 'accepted_transition') continue;
    const r = actual.payload.payload.receipt;
    const {journalHash,refereeSignature,audit,...core} = r;
    assert.equal(hash(core),refereeSignature.contentHash);
    assert.equal(hash({receipt:core,refereeSignature}),journalHash);
    assert.equal(r.previousJournalHash,last.receiptHash);
    assert.equal(r.preStateHash,last.stateHash);
    assert.equal(r.preStateRevision,last.revision);
    assert.equal(r.postStateRevision,last.revision + 1);
    const sample = samples[r.preStateRevision - proof.revision];
    assert.equal(sample.stateRevision,r.preStateRevision);
    assert.equal(sample.stateHash,r.preStateHash);
    assert.equal(sample.legalSpaceHash,r.legalSpaceHash);
    assert.equal(sample.toPlay,r.applyingSeatKey);
    assert.equal(hash(sample.observation),sample.observationHash);
    assert.deepEqual(sample.proposal,sample.candidateProposals[sample.actionIndex]);
    last = {revision:r.postStateRevision,stateHash:r.postStateHash,receiptHash:journalHash};
    accepted.push({sequence,...last});
  }
  assert.equal(last.revision,head.state_revision);
  assert.equal(last.stateHash,progress.stateHash);
  assert.equal(last.receiptHash,progress.receiptHash);
  const pending = samples[last.revision - proof.revision];
  if (pending) {assert.equal(pending.stateRevision,last.revision);assert.equal(pending.stateHash,last.stateHash);}
  for (const {state_revision:revision} of headDb.prepare('SELECT state_revision FROM sc_checkpoints WHERE room_id=? AND state_revision>? ORDER BY state_revision').all(room,proof.revision)) {
    const checkpoint = await store.loadCheckpointAtRevision(room,revision);
    const identity = accepted.find(row => row.revision === revision);
    assert.equal(checkpoint.stateHash,identity.stateHash);
    assert.equal(checkpoint.journalHeadHash,identity.receiptHash);
    const raw = headDb.prepare('SELECT * FROM sc_checkpoints WHERE room_id=? AND state_revision=?').get(room,revision);
    const checkpointFile = path.join(dir,'checkpoint-' + revision + '.private.json');
    await atomicWrite(checkpointFile,JSON.stringify(raw) + '\n');
    assert.equal((await read(checkpointFile)).checkpoint_cipher,raw.checkpoint_cipher);
    checkpoints.push(revision);
  }
  await rows.sync();
} finally {await rows.close();store.close();headDb.close();}
assert.equal(createHash('sha256').update(await fs.readFile(encrypted)).digest('hex'),digest.digest('hex'));
const result = {room,job:proof.job,baseRevision:proof.revision,baseSnapshot:proof.snapshot,
  privateRows:head.private_sequence - proof.privateRowsAuthenticated - unreadableTrailingRows.length,
  sourcePrivateHighWater:head.private_sequence,unreadableTrailingRows,accepted,checkpoints,
  pendingSamples:failure.sampledDecisions - last.revision,latest:last,
  originalProgressHash:hash(progress),originalFailureHash:hash(failure),trainingTruth:false};
await atomicWrite(path.join(dir,'verification.public.json'),JSON.stringify(result,null,2) + '\n');
console.log(JSON.stringify({dir,base:proof.revision,through:last.revision,checkpoints,pending:result.pendingSamples}));
