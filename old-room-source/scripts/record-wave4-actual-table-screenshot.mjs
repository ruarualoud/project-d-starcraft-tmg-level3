import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {recordActualPhaseScreenshotV1} from './support/actual-phase-screenshot-capture-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203');
assert.equal(process.argv.length,3,'Pass one capture JSON file under current watch.');const watch=await fs.realpath(path.join(base,'watch')),inputFile=await fs.realpath(process.argv[2]);assert.ok(inputFile.startsWith(watch+path.sep));
const request=JSON.parse(await fs.readFile(inputFile,'utf8')),launch=JSON.parse(await fs.readFile(path.join(base,'launch.public.json'),'utf8'));assert.equal(request.roomId,launch.roomId);
const directory=path.join(base,'rooms',launch.roomId),secret=JSON.parse(await fs.readFile(path.join(directory,'host.private.json'),'utf8')),codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeKey,keyId:launch.roomId+'-store'});
const db=new DatabaseSync(path.join(directory,'room.sqlite'),{readOnly:true});try{
 const result=await recordActualPhaseScreenshotV1({...request,directory:watch,readCurrent:async()=>{const row=db.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(launch.roomId);const a=codec.decode(row.aggregate_cipher,'room:'+launch.roomId+':aggregate');return {roomId:launch.roomId,revision:a.stateRevision,stateHash:a.envelope.stateHash};}});
 console.log(JSON.stringify({ok:result.ok,archive:result.archive,reused:result.reused,roomId:request.roomId,revision:request.revision,screenshotSha256:result.receipt.capture.screenshotSha256,providerCalls:0,trainingTruth:false}));
}finally{db.close();}
