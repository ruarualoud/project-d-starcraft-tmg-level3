import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {replaySampledDecision, seatSamplingStreams, verifyPolicy} from '../packages/ppo/actor-critic-v1.mjs';
import {createWave3EngineeringStorageCodecV1, openWave3EngineeringStoreV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {loadPpoV31Inputs, openPpoV31Room, verifyPpoSignedProposal} from './support/starcraft-ppo-v31-host-v1.mjs';

// Operate on a stopped room's copied database with an empty WAL. Keep the damaged copy for comparison.
const [source, campaign, sequenceText, output] = process.argv.slice(2);
const sequence = Number(sequenceText);
assert.ok(source && campaign && output && Number.isSafeInteger(sequence) && sequence > 3);
const room = path.basename(source), jobId = path.basename(path.dirname(source));
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const jobs = await read(path.join(campaign, 'explore.json'));
const job = jobs.find(row => row.id === jobId);
assert.ok(job);
const {id, ...jobBody} = job;
assert.equal(hash(jobBody), id);
const pair = await read(path.join(source, 'roster-pair.json'));
assert.equal(pair.pairHash, job.pairHash);
assert.deepEqual(pair, await read(path.join(campaign, 'pairs', job.pairHash + '.json')));
const policy = await read(path.join(source, 'behavior-checkpoint.json'));
verifyPolicy(policy);
assert.equal(policy.freeze.rosterPairHash, pair.pairHash);
const wal = await fs.stat(path.join(source,'room.sqlite-wal')).catch(e => {if (e.code !== 'ENOENT') throw e; return null;});
assert.equal(wal?.size ?? 0, 0);
const root = await fs.mkdtemp(path.join(output, 'recovered-transition-'));
const directory = path.join(root, room);
await fs.mkdir(directory, {mode:0o700});
for (const file of ['scope.json', 'authority.json', 'runtime.json', 'behavior-checkpoint.json', 'roster-pair.json',
  room + '.seats.private.json', 'samples.ndjson']) {
  await fs.copyFile(path.join(source,file), path.join(directory,file), fs.constants.COPYFILE_EXCL);
}
const progress = await read(path.join(source,'progress.public.json'));
const filename = 'room.sqlite';
const inputs = openWave3EngineeringStoreV1({directory:source,filename,readOnly:true});
const aggregate = await inputs.loadOwnedRoom(room);
const originalHead = aggregate.envelope;
const cached = Object.entries(aggregate.idempotency);
const codec = createWave3EngineeringStorageCodecV1();
const original = new DatabaseSync(path.join(source,filename), {readOnly:true});
openWave3EngineeringStoreV1({directory,filename}).close();
const rebuilt = new DatabaseSync(path.join(directory,filename));
const tables = ['sc_rooms','sc_public_journal','sc_checkpoints','sc_idempotency','sc_seat_recovery','sc_private_journal'];
const counts = {};
let recoveredRevision, recoveredReceiptHash;
try {
  const sourceTables = original.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
  assert.deepEqual(sourceTables.map(t=>t.name).sort(), [...tables].sort());
  assert.deepEqual(original.prepare('SELECT room_id FROM sc_rooms').all().map(x=>x.room_id), [room]);
  rebuilt.exec('PRAGMA foreign_keys=ON');
  rebuilt.exec('BEGIN IMMEDIATE');
  for (const table of tables) {
    const columns = rebuilt.prepare('PRAGMA table_info('+table+')').all();
    assert.deepEqual(original.prepare('PRAGMA table_info('+table+')').all(), columns);
    const names = columns.map(c=>c.name);
    const put = rebuilt.prepare('INSERT INTO '+table+' VALUES ('+names.map(()=>'?').join(',')+')');
    if (table !== 'sc_private_journal') {
      for (const row of original.prepare('SELECT * FROM '+table).iterate()) put.run(...names.map(k=>row[k]));
    } else {
      const one = original.prepare('SELECT payload_cipher FROM sc_private_journal WHERE room_id=? AND sequence=?');
      assert.throws(()=>one.get(room,sequence), e=>e.code==='ERR_SQLITE_ERROR' && (e.errcode & 255)===11);
      const sealed = (await inputs.loadPrivateJournalEntryAt(room,sequence-3)).payload;
      const confirmed = (await inputs.loadPrivateJournalEntryAt(room,sequence-2)).payload;
      const lease = (await inputs.loadPrivateJournalEntryAt(room,sequence-1)).payload;
      assert.equal(sealed.type, 'preview_sealed');
      assert.equal(confirmed.type, 'preview_confirmed');
      assert.equal(lease.type, 'control_lease_claimed');
      const {previewId, actorGrantId} = sealed.payload;
      assert.equal(confirmed.payload.previewId, previewId);
      const applied = aggregate.previews[previewId];
      assert.equal(applied.status,'applied');
      assert.equal(applied.actorGrantId,actorGrantId);
      const matches = cached.filter(([,entry])=>entry.result.receipt.journalHash===applied.receiptHash);
      assert.equal(matches.length,1);
      const [key,entry] = matches[0];
      const echo = original.prepare('SELECT result_cipher FROM sc_idempotency WHERE room_id=? AND key_hash=?').get(room,key);
      assert.deepEqual(codec.decode(echo.result_cipher,'room:'+room+':idempotency:'+key),entry);
      const receipt = entry.result.receipt;
      recoveredRevision = receipt.postStateRevision;
      recoveredReceiptHash = receipt.journalHash;
      assert.equal(receipt.roomId, room);
      assert.equal(receipt.applyingGrantId, actorGrantId);
      assert.equal(receipt.previewContentHash,sealed.payload.previewContentHash);
      assert.equal(receipt.controlLeaseId,lease.payload.leaseId);
      assert.equal(receipt.leaseFence,lease.payload.leaseFence);
      const publicReceipts = original.prepare('SELECT payload_json FROM sc_public_journal WHERE room_id=?').all(room)
        .map(row=>JSON.parse(row.payload_json)).filter(row=>row.type==='accepted_transition' && row.payload.postStateRevision===recoveredRevision);
      assert.equal(publicReceipts.length,1);
      for (const k of ['roomId','matchBindingHash','preStateHash','postStateHash','action','eventsHash','events','journalHash','refereeSignature']) {
        assert.deepEqual(publicReceipts[0].payload[k],receipt[k]);
      }
      const event = {schemaVersion:'starcraft_tmg_room_journal_event_v1', type:'accepted_transition', visibility:'referee',
        payload:{receipt,actorGrantId,previewId}, trainingTruth:false};
      for (let n=1;n<=aggregate.privateJournalSequence;n++) {
        const cipher = n===sequence ? codec.encode(event,'room:'+room+':private:'+n) : one.get(room,n).payload_cipher;
        put.run(room,n,cipher);
      }
    }
    counts[table] = rebuilt.prepare('SELECT count(*) AS n FROM '+table).get().n;
    assert.equal(counts[table],original.prepare('SELECT count(*) AS n FROM '+table).get().n);
  }
  rebuilt.exec('COMMIT');
  assert.deepEqual(rebuilt.prepare('PRAGMA integrity_check').all().map(r=>r.integrity_check), ['ok']);
  assert.equal(rebuilt.prepare('PRAGMA foreign_key_check').all().length,0);
} finally {rebuilt.close();original.close();inputs.close();}

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const loaded = await loadPpoV31Inputs(app);
const host = await openPpoV31Room({loaded,directory,roomId:room,matchId:room+'-chance',readOnly:true,
  sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try {
  assert.deepEqual(host.freeze,policy.freeze);
  const bundle = await host.native.store.loadReplayBundle(room);
  assert.deepEqual(bundle.currentAggregate.envelope,originalHead);
  const receipts = bundle.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
  const rows = (await fs.readFile(path.join(directory,'samples.ndjson'),'utf8')).trimEnd().split('\n').map(JSON.parse);
  assert.equal(rows.length,originalHead.stateRevision);
  assert.equal(receipts.length,rows.length);
  const streams = seatSamplingStreams(job.seed);
  let envelope = bundle.initialEnvelope;
  for (const [i,step] of rows.entries()) {
    const receipt = receipts[i];
    assert.equal(receipt.preStateHash, envelope.stateHash);
    assert.equal(receipt.previousJournalHash,envelope.journalHeadHash);
    assert.equal(step.stateRevision,i);
    assert.equal(step.stateHash,envelope.stateHash);
    assert.equal(step.legalSpaceHash,receipt.legalSpaceHash);
    assert.equal(step.toPlay,receipt.applyingSeatKey);
    assert.equal(step.policyId,policy.policyId);
    assert.equal(hash(step.observation),step.observationHash);
    verifyPpoSignedProposal(host,envelope,step,receipt);
    assert.deepEqual(replaySampledDecision(policy,step.observation,streams[step.toPlay],step).probabilities,step.probabilities);
    const replay = host.native.engine.replay({initialEnvelope:envelope,journal:[receipt],reuseVerifiedPrefix:false});
    assert.equal(replay.ok,true, 'native replay failed at revision '+(i+1));
    envelope = replay.envelope;
    assert.equal(envelope.stateHash,receipt.postStateHash);
    assert.equal(envelope.journalHeadHash,receipt.journalHash);
    if (envelope.stateRevision===progress.revision) {
      assert.equal(envelope.stateHash,progress.stateHash);
      assert.equal(envelope.journalHeadHash,progress.receiptHash);
    }
  }
  assert.equal(envelope.stateRevision,originalHead.stateRevision);
  assert.equal(envelope.stateHash,originalHead.stateHash);
  assert.equal(envelope.journalHeadHash,originalHead.journalHeadHash);
  const proof = {room,jobId,previousProgress:progress.revision,revision:envelope.stateRevision,repairedPrivateSequence:sequence,
    recoveredRevision,recoveredReceiptHash,counts,originalSignaturePreserved:true,databaseIntegrity:'ok',foreignKeyViolations:0,
    originalSamplesAndSeededDraws:rows.length,independentNativeReplay:receipts.length,originalHeadStateHash:envelope.stateHash,
    originalHeadReceiptHash:envelope.journalHeadHash,recoveredRoom:directory,trainingTruth:false};
  await fs.writeFile(path.join(root,'verification.public.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(proof));
} finally {host.native.close();}

