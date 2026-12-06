import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [work,dir,proofFile]=process.argv.slice(2);
const load=rel=>import(pathToFileURL(path.join(work,rel)));
const {openWave3EngineeringStoreV1:open}=await load('scripts/support/wave3-room-boundary-fixture-v1.mjs');
const {projectStarcraftTmgStateForViewerV3:project}=await load('packages/room-runtime/in-memory-room-v1.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const p=JSON.parse(await fs.readFile(proofFile,'utf8'));assert.equal(p.revision,p.sampleReceiptLinks);assert.equal(p.sqliteIntegrity,'ok');
const db=open({directory:p.restoredRoom,filename:'room.sqlite',readOnly:true});
const sql=new DatabaseSync(path.join(p.restoredRoom,'room.sqlite'),{readOnly:true});
const file=await fs.open(path.join(dir,'inventory.json'),'wx');
const count={seatViews:0,serializedPrefixBytes:0},digest=createHash('sha256'),samples=[];
try{
 const revisions=await db.listCheckpointRevisions(p.room,p.revision);
 if(!revisions.includes(p.revision))revisions.push(p.revision);
 const receipt=sql.prepare('select payload_json from sc_public_journal where room_id=? and sequence=?');
 await file.writeFile('{"purpose":"storage measurement on original checkpoint views","trainingTruth":false,"steps":[');
 for(const n of revisions){
  const e=n===p.revision?(await db.loadOwnedRoom(p.room)).envelope:await db.loadCheckpointAtRevision(p.room,n);
  const signed=JSON.parse(receipt.get(p.room,n+1).payload_json).payload;
  assert.equal(signed.postStateRevision,n);assert.equal(e.stateHash,signed.postStateHash);assert.equal(hash(e.state),signed.postStateHash);
  for(const seat of ['player1','player2']){
   const log=project(e.state,seat).log;
   assert.ok(Array.isArray(log));
   const row={toPlay:seat,stateRevision:n,actorInput:{viewerState:{log},publicHistoryPrefix:log}};
   if(count.seatViews)await file.writeFile(',\n');
   const bytes=JSON.stringify(row);await file.writeFile(bytes);digest.update(bytes);
   const length=Buffer.byteLength(JSON.stringify(log));count.seatViews++;count.serializedPrefixBytes+=length;samples.push({n,seat,entries:log.length,bytes:length,receipt:signed.journalHash});
  }
 }
 await file.writeFile(']}\n');await file.sync();
 await fs.writeFile(path.join(dir,'inventory.public.json'),JSON.stringify({room:p.room,finalStateHash:p.stateHash,archiveSha256:p.archiveSha256,...count,digest:digest.digest('hex'),samples,trainingTruth:false},null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify(count));
}finally{await file.close();sql.close();db.close();}
