import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync,backup} from 'node:sqlite';
import {randomBytes} from 'node:crypto';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';

const directory = await fs.mkdtemp(path.resolve('build/ppo-v31/replay-store-prefix-'));
const filename = path.join(directory, 'store.sqlite');
const encryption = {key: randomBytes(32), keyId: 'prefix-test', trustLevel: 'development_fixture'};
const codec = createStarcraftTmgPrivatePayloadCodec(encryption);
const store = createSqliteStarcraftTmgRoomStore({filename, encryption, reuseCommittedRoomRow: true});
const writer = new DatabaseSync(filename);
const roomId = 'prefix-test';
const initialEnvelope = {stateRevision: 0, state: {round: 1}};
let aggregate = {roomId, roomRevision: 0, stateRevision: 0, privateJournalSequence: 1, publicJournalSequence: 0,
  seatRecoveryRevision: 0, envelope: initialEnvelope, data: 'fixture'};
async function append(events, checkpoint) {
  const next = {...aggregate, roomRevision: aggregate.roomRevision + 1, stateRevision: aggregate.stateRevision + 1,
    privateJournalSequence: aggregate.privateJournalSequence + events.length};
  await store.commit(roomId, aggregate, {nextAggregate: next, privateEvents: events, checkpoint});
  aggregate = next;
}
const read = () => store.loadOwnedReplayInputs(roomId);
async function compareCold() {
  const warm = await store.loadOwnedReplayBundle(roomId);
  assert.deepEqual(warm, await store.loadReplayBundle(roomId));
  return warm;
}
try {
  assert.equal(await read(), null);
  await store.createRoom({roomId, aggregate, initialEnvelope, privateEvents: [{type: 'opening'}]});
  const empty = await read();
  assert.equal(empty.latestCheckpoint, null);
  await append(Array.from({length: 270}, (_, i) => ({type: 'event', i})), {stateRevision: 1, checkpointHash: 'checkpoint-1'});
  const first = await compareCold();
  assert.equal(first.privateJournal.length, 271);
  const again = await read();
  assert.equal(again.initialEnvelope, first.initialEnvelope);
  assert.equal(again.latestCheckpoint, first.latestCheckpoint);
  assert.equal(again.privateJournal, first.privateJournal);
  await append([{type: 'later'}]);
  const extended = await compareCold();
  assert.equal(extended.privateJournal[270], first.privateJournal[270]);
  assert.equal(first.privateJournal.length, 271);
  assert.equal(extended.privateJournal.length, 272);
  assert.equal(extended.latestCheckpoint, first.latestCheckpoint);
  assert.throws(() => { extended.privateJournal[271].payload.type = 'changed'; });
  await append([], {stateRevision: 3, checkpointHash: 'checkpoint-3'});
  const newer = await compareCold();
  assert.equal(newer.latestCheckpoint.stateRevision, 3);
  assert.equal(newer.privateJournal, extended.privateJournal);
  const alternate = {...aggregate, roomId: 'second', roomRevision: 0, stateRevision: 0, privateJournalSequence: 0};
  await store.createRoom({roomId: 'second', aggregate: alternate, initialEnvelope: {stateRevision: 0, state: {round: 2}}});
  assert.equal((await store.loadOwnedReplayInputs('second')).initialEnvelope.state.round, 2);
  assert.equal((await read()).initialEnvelope.state.round, 1);
  const update = writer.prepare('UPDATE sc_private_journal SET payload_cipher=? WHERE room_id=? AND sequence=3');
  const id = 'room:' + roomId + ':private:3';
  const replacement = codec.encode({type: 'replacement'}, id);
  writer.exec('BEGIN IMMEDIATE');
  update.run(replacement, roomId);
  assert.equal((await read()).privateJournal[2].payload.type, 'event');
  writer.exec('ROLLBACK');
  assert.equal((await read()).privateJournal[2].payload.type, 'event');
  update.run(replacement, roomId);
  assert.equal((await compareCold()).privateJournal[2].payload.type, 'replacement');
  for (const [table, column, filter] of [
    ['sc_private_journal', 'payload_cipher', ' AND sequence=3'],
    ['sc_rooms', 'initial_envelope_cipher', ''],
    ['sc_checkpoints', 'checkpoint_cipher', ' AND state_revision=3'],
  ]) {
    const condition = ' WHERE room_id=?' + filter;
    const original = writer.prepare('SELECT ' + column + ' AS value FROM ' + table + condition).get(roomId).value;
    const set = writer.prepare('UPDATE ' + table + ' SET ' + column + '=?' + condition);
    set.run('invalid cipher', roomId);
    await assert.rejects(read);
    set.run(original, roomId);
    await compareCold();
  }
  const archiveFile=path.join(directory,'archive.sqlite');
  await backup(writer,archiveFile);
  const staged=new DatabaseSync(archiveFile);
  try {assert.equal(staged.prepare('PRAGMA journal_mode=DELETE').get().journal_mode,'delete');}
  finally {staged.close();}
  const archivedBytes=await fs.readFile(archiveFile);
  const archive=createSqliteStarcraftTmgRoomStore({filename:archiveFile,encryption,readOnly:true});
  try {assert.deepEqual(await archive.loadReplayBundle(roomId),await store.loadReplayBundle(roomId));}
  finally {archive.close();}
  assert.deepEqual(await fs.readFile(archiveFile),archivedBytes);
  assert.deepEqual((await fs.readdir(directory)).filter(name=>name.startsWith('archive.sqlite')),['archive.sqlite']);
  console.log(JSON.stringify({journalRows: 272, foreignRewritesAndRollback: true, damagedValuesRejected: 3, readOnlyArchivePreserved:true,
    oldViewsImmutable: true, checkpointRollover: true, bothRoomsRead: true, completeBundleMatches: true}));
} finally { writer.close(); store.close(); }
