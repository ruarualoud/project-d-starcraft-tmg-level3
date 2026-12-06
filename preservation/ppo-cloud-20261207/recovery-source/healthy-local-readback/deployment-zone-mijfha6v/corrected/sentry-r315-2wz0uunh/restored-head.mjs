import {DatabaseSync} from 'node:sqlite';
import {createDecipheriv} from 'node:crypto';
import {unzipSync,inflateRawSync} from 'node:zlib';
import fs from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
export function restoredHead(directory){
  const source=JSON.parse(fs.readFileSync(join(directory,'restored.public.json')));
  const db=new DatabaseSync(join(source.restoredRoom,'room.sqlite'),{readOnly:true});
  let row;
  try{row=db.prepare('select state_revision,aggregate_cipher from sc_rooms where room_id=?').get(source.room);}
  finally{db.close();}
  assert.equal(row.state_revision,source.revision);
  const p=JSON.parse(row.aggregate_cipher);
  assert.match(p.schemaVersion,/^starcraft_tmg_aes_256_gcm_deflate_json/);
  assert.equal(p.algorithm,'aes-256-gcm');assert.equal(p.keyId,'t28-engineering-storage');
  const decipher=createDecipheriv(p.algorithm,Buffer.alloc(32,0x33),Buffer.from(p.iv,'base64url'));
  decipher.setAAD(Buffer.from('room:'+source.room+':aggregate'));
  decipher.setAuthTag(Buffer.from(p.tag,'base64url'));
  const bytes=Buffer.concat([decipher.update(Buffer.from(p.ciphertext,'base64url')),decipher.final()]);
  let clear;
  try{clear=unzipSync(bytes);}catch(err){if(err.code!=='Z_DATA_ERROR')throw err;clear=inflateRawSync(bytes);}
  const {envelope}=JSON.parse(clear);
  assert.equal(envelope.stateRevision,source.revision);assert.equal(envelope.stateHash,source.stateHash);
  assert.equal(envelope.journalHeadHash,source.receiptHash);
  return envelope;
}