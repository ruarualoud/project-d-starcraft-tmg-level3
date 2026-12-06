import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';

const [modules, fixtureFile, downloaded, expectedFileHash, expectedCheckpointHash] = process.argv.slice(2);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const load = name => import(pathToFileURL(path.resolve(modules, name)));
const fixtureBytes = await readFile(fixtureFile);
assert.equal(sha256(fixtureBytes), '0eb1dfa313fe3085371b15fedc63f8fa169b6cb131423fb179255ba209fd572e');
const {context, scope, authority, sourceRevision, root, receipts} = JSON.parse(gunzipSync(fixtureBytes));
const payload = await readFile(downloaded);
assert.equal(sha256(payload), expectedFileHash);
const checkpoint = JSON.parse(gunzipSync(payload));
assert.equal(root.stateRevision, 30);
assert.equal(checkpoint.checkpointHash, expectedCheckpointHash);

const {bindWave4TurretRoom} = await load('scripts/support/wave4-turret-room-v1.mjs');
const {hashStarcraftTmgContract: hash} = await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const inputs = {context, dataset: context.dataset, snapshot: context.snapshot, read: async ref => {
  assert.equal(ref, context.manifest.source.sourceRevisionRef);
  return sourceRevision;
}};
const bound = await bindWave4TurretRoom({inputs, ...scope, state: authority.state, humanConfirmed: true, persistArtifacts: false, directory: path.dirname(downloaded)});
assert.equal(hash(bound.authority), hash(authority));
const room = bound.open({filename: ':memory:'});
try {
  const {engine} = room;
  const binding = engine.createMatchBinding({roomId: root.roomId, matchId: root.matchBinding.matchId, gameId: root.gameId, dataVersion: authority.dataVersion, dependencies: authority.dependencies, rulesDisplay: authority.rulesDisplay, rngSchemeId: root.matchBinding.rngSchemeId});
  assert.equal(binding.bindingHash, root.matchBindingHash);
  const replay = (ck, journal) => engine.replay({initialEnvelope: root, checkpoint: ck, journal, reuseVerifiedPrefix: false});
  // Both the snapshot and the checkpoint refer to R30. Prove the input checkpoint is checked.
  const invalid = replay({...checkpoint, checkpointHash: '0'.repeat(64)}, []);
  assert.equal(invalid.ok, false);
  const r30 = replay(checkpoint, []);
  assert.equal(r30.ok, true, JSON.stringify(r30.rejection ?? r30.reason));
  assert.equal(r30.envelope.stateRevision, root.stateRevision);
  assert.equal(r30.envelope.stateHash, root.stateHash);
  assert.equal(r30.envelope.journalHeadHash, root.journalHeadHash);
  const successor = receipts[0];
  assert.equal(successor.preStateRevision, root.stateRevision);
  assert.equal(successor.postStateRevision, 31);
  const r31 = engine.replay({initialEnvelope: r30.envelope, journal: [successor], reuseVerifiedPrefix: false});
  assert.equal(r31.ok, true);
  assert.equal(r31.envelope.stateRevision, 31);
  assert.equal(r31.envelope.stateHash, successor.postStateHash);
  assert.equal(r31.envelope.journalHeadHash, successor.journalHash);
  console.log(JSON.stringify({checkpointHash: checkpoint.checkpointHash, blobSha256: sha256(payload), bytes: payload.length, rejectedCorruptCheckpoint: true, stateHash: r30.envelope.stateHash, journalHeadHash: r30.envelope.journalHeadHash, nextStateHash: r31.envelope.stateHash, nextJournalHash: r31.envelope.journalHeadHash}));
} finally {
  room.close();
}
