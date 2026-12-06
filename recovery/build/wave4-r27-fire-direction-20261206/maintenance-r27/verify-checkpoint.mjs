
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {createStarcraftTmgPrivatePayloadCodec as codec} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/room-store/room-store-v1.mjs';
const json=f=>JSON.parse(read(f));
const root=process.argv[2]||"/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r14-live-volume-20261205/cost-reviewed-stage1-20261204-01";
const room=root+'/rooms/authored-6566d3efeddae8554fd77568557bb0e7b629223c', stage=root+'/luna-stage1/r21-shade-target';
const h=json(room+'/host.private.json'), dec=codec({key:h.storeKey,keyId:h.roomId+'-store'});
const latest=json(root+'/latest.public.json');
const db=new DatabaseSync(room+'/room.sqlite',{readOnly:true});
try {
 const row=db.prepare('select state_revision,aggregate_cipher from sc_rooms where room_id=?').get(h.roomId);
 assert.equal(row.state_revision,27);
 const cipher=read(stage+'/checkpoints/r27.cipher','utf8');
 assert.equal(row.aggregate_cipher,cipher);
 assert.equal(dec.decode(cipher,'room:'+h.roomId+':aggregate').envelope.stateHash,latest.stateHash);
 const events=db.prepare("select payload_json from sc_public_journal where room_id=? and json_extract(payload_json,'$.type')='accepted_transition' order by sequence").all(h.roomId).map(r=>JSON.parse(r.payload_json).payload);
 assert.deepEqual(events.map(e=>e.postStateRevision),Array.from({length:27},(_,i)=>i+1));
 assert.equal(events.at(-1).action.actionType,'pass');
 assert.equal(events.at(-1).postStateHash,latest.stateHash);
 assert.equal(latest.stateHash,'62bfa8dfbda64439a6c2c7c0066a12e56d656d9aabfabe84d0e83c284dab9f2b');
 assert(latest.bothSeatsReplayed);
 const proof=json(stage+'/verified-stop.public.json');
 assert.equal(proof.stateHash,latest.stateHash);
 assert.equal(createHash('sha256').update(read('/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r21-shade-target-20261206/deployment-r27.png')).digest('hex'),proof.imageHash);
 const fixes=json(root+'/luna-stage1/r27-fire-direction/verification.public.json');
 assert.equal(fixes.stateHash,events[25].postStateHash);
 assert.equal(fixes.cases[0].accepted,true);assert.equal(fixes.cases[1].accepted,false);
 const receipts=read(root+'/luna-stage1/receipts.jsonl','utf8').trim().split('\n').length;assert.equal(receipts,86);
 console.log(JSON.stringify({roomId:h.roomId,revision:latest.revision,stateHash:latest.stateHash,bothSeatsReplayed:true,round:latest.round,phase:latest.phase,score:latest.scores,supply:latest.supply,signedTransitions:events.length,action:events.at(-1).action.actionType,modelReceipts:receipts,imageHash:proof.imageHash,fixChecks:fixes.cases.length+fixes.reciprocalProfileChecks}));
} finally {db.close();}
