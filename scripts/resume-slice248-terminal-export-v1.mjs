import fs from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createStarcraftTmgPrivatePayloadCodec } from '../packages/room-store/room-store-v1.mjs';
import { createStarcraftTmgLiveMatchEvolutionExportV1 } from '../packages/training-data/live-match-evolution-export-v1.mjs';

// Resume a verified compiled checkpoint only: no browser, Room host, Rules
// replay, Provider, credential ingress, bot mutation or chance generation.
const directory = path.resolve(process.argv[2]);
const read = name => fs.readFile(path.join(directory, name), 'utf8').then(JSON.parse);
const saved = await read('training/trajectory-checkpoint.json');
const secret = await read('runner-private.json');
const history = await read('terminal-decision-history.json');
const failure = await read('failure.json');
const roomId = secret.roomId;
const experimentCell = saved.header.experimentLineage;
if (saved.header.roomId !== roomId || experimentCell.roomId !== roomId
  || history.roomId !== roomId || history.complete !== true
  || failure.lastManifest?.roomId !== roomId) throw Error('TERMINAL_EXPORT_SOURCE_MISMATCH');
const models = failure.lastManifest.selectedModels;
if (!models?.player1 || !models?.player2) throw Error('TERMINAL_EXPORT_MODEL_PROVENANCE_MISSING');
const decisionBindings = [];
for (const seat of ['player1', 'player2']) {
  const db = new DatabaseSync(path.join(directory, 'seats', seat, 'bot-seat.sqlite'), { readOnly: true });
  try {
    const records = db.prepare('select record_json from sc_hosted_bot_seat_records').all()
      .map(r => JSON.parse(r.record_json)).filter(r => r.scope?.roomId === roomId && r.scope?.seatKey === seat);
    if (records.length !== 1) throw Error('TERMINAL_EXPORT_SEAT_AMBIGUOUS');
    decisionBindings.push(...records[0].traces);
  } finally { db.close(); }
}
decisionBindings.sort((a, b) => a.stateRevision - b.stateRevision);
const roomDb = new DatabaseSync(path.join(directory, 'room.sqlite'), { readOnly: true });
const roomStore = { async loadRoom(id) {
  if (id !== roomId) throw Error('TERMINAL_EXPORT_ROOM_MISMATCH');
  const row = roomDb.prepare('select aggregate_cipher from sc_rooms where room_id=?').get(id);
  if (!row) throw Error('TERMINAL_EXPORT_ROOM_NOT_FOUND');
  const codec = createStarcraftTmgPrivatePayloadCodec({ key: secret.storeEncryptionKeyBase64,
    keyId: JSON.parse(row.aggregate_cipher).keyId, cacheAggregatePayloads: false });
  const room = codec.decode(row.aggregate_cipher, `room:${id}:aggregate`);
  if (room.stateRevision !== history.stateRevision || !room.envelope.state.terminal) {
    throw Error('TERMINAL_EXPORT_ROOM_NOT_TERMINAL');
  }
  return room;
} };
const progress = async value => {
  const row = { ...value, at: new Date().toISOString(), recoveryMode: 'compiled_export_only',
    heapUsedBytes: process.memoryUsage().heapUsed, rssBytes: process.memoryUsage().rss };
  const file = path.join(directory, 'terminal-export-progress.json');
  await fs.writeFile(file + '.next', JSON.stringify(row), { mode: 0o600 });
  await fs.rename(file + '.next', file);
  console.log(JSON.stringify(row));
};
try {
  const result = await createStarcraftTmgLiveMatchEvolutionExportV1({ roomStore }).compileToDirectory({
    artifactDirectory: path.join(directory, 'training'), artifactRelativePrefix: 'training',
    resumeCompiledOnly: true, onProgress: progress, roomId, episodeId: saved.header.episodeId,
    decisionBindings, decisionOriginsByRevision: history.decisionOriginsByRevision,
    experimentCell, reviewContext: { evaluationSplit: 'development', scalePoints: 2000,
      modelSnapshotsBySeat: models, promptPackSnapshotsBySeat: failure.lastManifest.promptPackBySeat },
    requireTerminal: true,
  });
  await fs.writeFile(path.join(directory, 'terminal-export-recovery.json'), JSON.stringify({
    ok: true, mode: 'compiled_export_only', roomId, summary: result.summary,
    modelCalls: 0, roomWrites: 0, freshRulesReplays: 0, completedAt: new Date().toISOString(),
  }, null, 2), { mode: 0o600 });
} catch (error) {
  console.error(JSON.stringify({ status: 'failed', code: error.code || error.message }));
  process.exitCode = 1;
} finally { roomDb.close(); }
