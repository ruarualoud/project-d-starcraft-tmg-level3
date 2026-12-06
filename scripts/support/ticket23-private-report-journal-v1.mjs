// Read the existing room's persisted codec identity; never infer it from a
// human/agent report filename. No writes, migrations, or credential export.
import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../../packages/room-store/room-store-v1.mjs';

export async function readTicket23PrivateReportJournalV1(runDirectory, expectedRoomId) {
  const privateState=JSON.parse(await fs.readFile(path.join(runDirectory,'runner-private.json'),'utf8'));
  if(!expectedRoomId || privateState.roomId!==expectedRoomId) throw Error('MATCH_REPORT_ROOM_BINDING_MISMATCH');
  const db=new DatabaseSync(path.join(runDirectory,'room.sqlite'),{readOnly:true});
  try {
    const room=db.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id = ?').get(expectedRoomId);
    if(!room) throw Error('MATCH_REPORT_ROOM_NOT_FOUND');
    const metadata=JSON.parse(room.aggregate_cipher);
    if(metadata.schemaVersion!=='starcraft_tmg_aes_256_gcm_payload_v1'
      || metadata.algorithm!=='aes-256-gcm' || typeof metadata.keyId!=='string' || !metadata.keyId)
      throw Error('MATCH_REPORT_CODEC_METADATA_INVALID');
    const codec=createStarcraftTmgPrivatePayloadCodec({key:privateState.storeEncryptionKeyBase64,
      keyId:metadata.keyId,trustLevel:'development_persistent'});
    return db.prepare('SELECT sequence,payload_cipher FROM sc_private_journal WHERE room_id = ? ORDER BY sequence').all(expectedRoomId)
      .map(row=>({sequence:Number(row.sequence),payload:codec.decode(row.payload_cipher,
        'room:'+expectedRoomId+':private:'+row.sequence)}));
  } finally {db.close();}
}
