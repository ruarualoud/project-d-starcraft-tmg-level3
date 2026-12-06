import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createStarcraftTmgAuthoritativeEngine} from '../packages/authoritative-engine/transition-v1.mjs';
import {createStarcraftTmgRoomRuntime} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {bindOfficialReleaseRulesRuntimeV2} from '../packages/source-data/official-release-context-v2.mjs';
import {candidateRoomRecipe} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {publishWave4DualAuthoredSimulation} from './support/wave4-dual-authored-simulation-release.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(import.meta.dirname,'..');
const base=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored');
const roomId='authored-2e06ce5dea965b596e78ba81c980e78957d044ed';
const directory=path.join(base,'rooms',roomId),watch=path.join(base,'watch');
const preflight=process.argv.includes('--preflight');
assert.ok(process.argv.slice(2).every(a=>a==='--preflight'),'COLD_REPLAY_UNKNOWN_ARGUMENT');
const secret=JSON.parse(await fs.readFile(path.join(directory,'host.private.json'),'utf8'));
assert.equal(secret.roomId,roomId);
const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeKey,keyId:roomId+'-store'});
const database=new DatabaseSync(path.join(directory,'room.sqlite'),{readOnly:true});
let aggregate,initial,privateJournal,checkpointCount;
try {
  database.exec('BEGIN');
  const row=database.prepare('SELECT aggregate_cipher,initial_envelope_cipher FROM sc_rooms WHERE room_id=?').get(roomId);
  assert.ok(row,'COLD_REPLAY_ROOM_MISSING');
  aggregate=codec.decode(row.aggregate_cipher,'room:'+roomId+':aggregate');
  initial=codec.decode(row.initial_envelope_cipher,'room:'+roomId+':initial-envelope');
  checkpointCount=Number(database.prepare('SELECT COUNT(*) AS n FROM sc_checkpoints WHERE room_id=?').get(roomId).n);
  privateJournal=database.prepare('SELECT sequence,payload_cipher FROM sc_private_journal WHERE room_id=? ORDER BY sequence').all(roomId)
    .map(r=>({sequence:Number(r.sequence),payload:codec.decode(r.payload_cipher,'room:'+roomId+':private:'+r.sequence)}));
  database.exec('COMMIT');
} finally {database.close();}
const binding=aggregate.envelope.matchBinding,state=aggregate.envelope.state;
assert.equal(binding.bindingHash,'df8033f0b84119d8a51a993731229f2737cbd10468c08ae3b11fd4d93d248a9b');
assert.equal(initial.stateRevision,0);
assert.equal(initial.matchBinding.bindingHash,binding.bindingHash);
const receipts=privateJournal.filter(r=>r.payload.type==='accepted_transition');
assert.equal(receipts.length,aggregate.stateRevision);
for(let i=0;i<receipts.length;i++){
  const r=receipts[i].payload.payload.receipt;
  assert.equal(r.preStateRevision,i);assert.equal(r.postStateRevision,i+1);
  assert.ok(r.refereeSignature&&r.confirmationProofHash);
}
if(!preflight)assert.ok(state.terminal||state.gameOver,'COLD_REPLAY_REQUIRES_NATIVE_TERMINAL');
const opening=JSON.parse(await fs.readFile(path.join(directory,'opening.public.json'),'utf8'));
const snapshots=await Promise.all(['player1','player2'].map(async seat=>{
  const id=opening.identity.seats[seat].workflowId;
  assert.match(id,/^decision-[a-f0-9-]+$/);
  const snap=JSON.parse(await fs.readFile(path.join(base,'workspace/decision-product-journeys',id,'acceptance.json.published/snapshot.json'),'utf8'));
  assert.equal(snap.plan.planHash,opening.identity.seats[seat].planHash);
  return [seat,candidateRoomRecipe(snap.candidateInput)];
}));
const recipes=Object.fromEntries(snapshots);
const release=await publishWave4DualAuthoredSimulation({root,directory:path.join(base,'release')});
assert.equal(release.manifest.manifestHash,binding.releaseBinding.manifestHash);
const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
const authority=context.resources.roomFactory.create({roomId,recipes,mapConfiguration:opening.identity.mapConfiguration,
  releaseContext:context,serverSeatPlan:['player1','player2'].map(seatKey=>({seatKey,label:seatKey,roleMode:'player',principalType:'human'}))});
context.resources.roomFactory.verifyAuthority(authority);
assert.equal(authority.receiptHash,secret.authorityHash);


const runtime=context.resources.rulesRuntime.create({state:initial.state});
const rulesRuntime=bindOfficialReleaseRulesRuntimeV2({context,runtime});
const engine=createStarcraftTmgAuthoritativeEngine({rulesRuntime,cryptoOptions:{privateKey:secret.privateKey,
 hmacSecret:secret.hmacSecret,keyId:roomId+'-referee',trustLevel:'development_persistent'}});
const restored=engine.createMatchBinding({roomId,matchId:binding.matchId,gameId:binding.gameId,dataVersion:authority.dataVersion,
 dependencies:authority.dependencies,rulesDisplay:authority.rulesDisplay,rngSchemeId:binding.rngSchemeId});
assert.equal(restored.bindingHash,binding.bindingHash);
const signed=privateJournal.filter(r=>r.payload.type==='accepted_transition').map(r=>r.payload.payload.receipt);
console.log(JSON.stringify({event:'original_r4_cold_replay_start',fromRevision:0,receipts:4}));
const replay=engine.replay({initialEnvelope:initial,journal:signed.slice(0,4)});
assert.ok(replay.ok,replay.reason||'ORIGINAL_R4_REPLAY_FAILED');
assert.equal(replay.envelope.stateHash,signed[3].postStateHash);
assert.equal(replay.envelope.stateRevision,4);
const {gzipSync}=await import('node:zlib');
const {createHash}=await import('node:crypto');
const folder=path.join(watch,'official-deployment-audit');await fs.mkdir(folder,{recursive:true});
const snapshot={schemaVersion:'original_exact_pre_r5_native_state_v1',roomId,fromRevision:0,replayedReceipts:4,
 stateRevision:4,stateHash:replay.envelope.stateHash,matchBinding:binding,state:replay.envelope.state,
 sourceReceipt:signed[4],laterLegalDeploymentReceipt:signed[10],trainingTruth:false};
const bytes=gzipSync(Buffer.from(JSON.stringify(snapshot)));
const filename=path.join(folder,'r4-native-state.json.gz');await atomicWrite(filename,bytes);
console.log(JSON.stringify({event:'original_r4_cold_replay_captured',filename,stateHash:snapshot.stateHash,
 bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),providerCalls:0,roomMutationCalls:0}));
release.close();
