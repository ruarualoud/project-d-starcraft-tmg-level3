import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { DatabaseSync, backup } from 'node:sqlite';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { openWave3EngineeringStoreV1 } from './support/wave3-room-boundary-fixture-v1.mjs';

// Run against one live collector at a time. Only the unique snapshot is written.
// The SQLite backup API includes committed WAL pages; a file copy of room.sqlite does not.
const [sourceArg, outputArg] = process.argv.slice(2);
assert.ok(sourceArg && outputArg, 'supply the live room directory and a snapshot parent');
const source = path.resolve(sourceArg), room = path.basename(source);
const root = await fs.mkdtemp(path.join(path.resolve(outputArg), 'signed-prefix-'));
const directory = path.join(root, room);
await fs.mkdir(directory, {mode: 0o700});
const filename = 'room.sqlite';
const copy = path.join(directory, filename);
const sourceDb = new DatabaseSync(path.join(source, filename), {readOnly: true});
try {
  await backup(sourceDb, copy, {rate: 128});
} finally { sourceDb.close(); }
const copiedDb = new DatabaseSync(copy, {readOnly: true});
let head;
try {
  assert.equal(copiedDb.prepare('PRAGMA quick_check').get().quick_check, 'ok');
  head = copiedDb.prepare('SELECT state_revision,private_sequence FROM sc_rooms WHERE room_id=?').get(room);
  assert.ok(head && head.state_revision > 0);
} finally { copiedDb.close(); }
for (const name of ['scope.json', 'authority.json', 'runtime.json', 'roster-pair.json', 'behavior-checkpoint.json',
  room + '.seats.private.json']) {
  await fs.copyFile(path.join(source, name), path.join(directory, name), fs.constants.COPYFILE_EXCL);
}
const sampleFile = path.join(directory, 'samples.ndjson');
const recordHash = createHash('sha256');
const samples = await fs.open(sampleFile, 'wx', 0o600);
let count = 0;
try {
  for await (const block of createReadStream(path.join(source, 'samples.ndjson'))) {
    let cursor = 0, end = block.length;
    while (count < head.state_revision) {
      const newline = block.indexOf(10, cursor);
      if (newline < 0) break;
      cursor = newline + 1;
      if (++count === head.state_revision) end = cursor;
    }
    const prefix = block.subarray(0,end);
    await samples.writeFile(prefix);
    recordHash.update(prefix);
    if (count === head.state_revision) break;
  }
  assert.equal(count, head.state_revision, 'missing signed sample');
  await samples.sync();
} finally { await samples.close(); }
const readHash = createHash('sha256');
for await (const chunk of createReadStream(sampleFile)) readHash.update(chunk);
const samplesSha256 = recordHash.digest('hex');
assert.equal(readHash.digest('hex'), samplesSha256);

// Only expose counts and commitments. Seat credentials and policy inputs stay in the snapshot.
const store = openWave3EngineeringStoreV1({directory, filename, readOnly: true});
const stream = createReadStream(sampleFile, {encoding: 'utf8'});
const lines = createInterface({input: stream, crlfDelay: Infinity});
const records = lines[Symbol.asyncIterator]();
let stateHash, journalHash, accepted = 0, exactProposals = 0;
try {
  const opening = await store.loadInitialEnvelope(room);
  stateHash = opening.stateHash;
  journalHash = opening.journalHeadHash;
  for (let sequence = 1; sequence <= head.private_sequence; sequence++) {
    const row = await store.loadPrivateJournalEntryAt(room, sequence);
    assert.equal(row?.sequence, sequence);
    if (row.payload.type !== 'accepted_transition') continue;
    const r = row.payload.payload.receipt;
    const line = await records.next();
    assert.equal(line.done, false);
    const sample = JSON.parse(line.value);
    assert.equal(r.roomId, room);
    assert.equal(r.preStateRevision, accepted);
    assert.equal(r.postStateRevision, accepted + 1);
    assert.equal(sample.stateRevision, accepted);
    assert.equal(sample.toPlay, r.applyingSeatKey);
    assert.equal(sample.legalSpaceHash, r.legalSpaceHash);
    assert.equal(sample.stateHash, stateHash);
    assert.equal(r.preStateHash, stateHash);
    assert.equal(r.previousJournalHash, journalHash);
    assert.equal(hash(sample.observation), sample.observationHash);
    assert.deepEqual(sample.proposal, sample.candidateProposals[sample.actionIndex]);
    if (hash(sample.proposal) === r.proposalHash) exactProposals++;
    stateHash = r.postStateHash;
    journalHash = r.journalHash;
    accepted++;
  }
  assert.equal(accepted, head.state_revision);
  assert.equal((await records.next()).done, true);
  const aggregate = await store.loadOwnedRoom(room);
  assert.equal(aggregate.envelope.stateHash, stateHash);
  assert.equal(aggregate.envelope.journalHeadHash, journalHash);
  assert.equal(aggregate.envelope.stateRevision, accepted);
} finally { lines.close(); stream.destroy(); store.close(); }
const result = {room, job: path.basename(path.dirname(source)), snapshot: directory, revision: accepted,
  privateRowsAuthenticated: head.private_sequence, sampleStateLinks: accepted, exactProposals,
  samplesSha256, stateHash, receiptHash: journalHash, sqliteQuickCheck: true, trainingTruth: false};
await atomicWrite(path.join(root, 'verification.public.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
