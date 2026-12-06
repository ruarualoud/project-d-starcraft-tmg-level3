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
const restart=process.argv.includes('--restart-r0');
const matchRoot=restart?path.join(base,'restarts/r0-official-zone-20261203'):base;
const launch=restart?JSON.parse(await fs.readFile(path.join(matchRoot,'launch.public.json'),'utf8')):null;
const roomId=launch?.roomId||'authored-2e06ce5dea965b596e78ba81c980e78957d044ed';
assert.match(roomId,/^authored-[a-f0-9]{40}$/);
if(restart)assert.equal(launch.sourceRoomId,'authored-2e06ce5dea965b596e78ba81c980e78957d044ed');
const directory=path.join(matchRoot,'rooms',roomId),watch=path.join(matchRoot,'watch');
const preflight=process.argv.includes('--preflight');
assert.ok(process.argv.slice(2).every(a=>['--preflight','--restart-r0'].includes(a)),'COLD_REPLAY_UNKNOWN_ARGUMENT');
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
if(restart)assert.equal(binding.releaseBinding.manifestHash,launch.release.manifestHash);
else assert.equal(binding.bindingHash,'df8033f0b84119d8a51a993731229f2737cbd10468c08ae3b11fd4d93d248a9b');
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
const release=await publishWave4DualAuthoredSimulation({root,directory:restart?path.join(base,'rule-hotfix-candidates/official-zone-v1/release'):path.join(base,'release')});
assert.equal(release.manifest.manifestHash,binding.releaseBinding.manifestHash);
const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
const authority=context.resources.roomFactory.create({roomId,recipes,mapConfiguration:opening.identity.mapConfiguration,
  releaseContext:context,serverSeatPlan:['player1','player2'].map(seatKey=>({seatKey,label:seatKey,roleMode:'player',principalType:'human'}))});
context.resources.roomFactory.verifyAuthority(authority);
assert.equal(authority.receiptHash,secret.authorityHash);

// A private, read-only snapshot port deliberately exposes no owned/cached reader
// and no persisted checkpoint. Each seat gets a new instance and a new engine.
const makeReadonlyStore=()=>({
  async createRoom(){throw Error('COLD_REPLAY_READ_ONLY');},
  async commit(){throw Error('COLD_REPLAY_READ_ONLY');},
  async loadRoom(id){assert.equal(id,roomId);return structuredClone(aggregate);},
  async loadReplayBundle(id){assert.equal(id,roomId);return {initialEnvelope:structuredClone(initial),
    latestCheckpoint:null,privateJournal:structuredClone(privateJournal),currentAggregate:structuredClone(aggregate)};},
  async readJournal(){throw Error('COLD_REPLAY_NO_EXTRA_JOURNAL_READ');},
  async health(){return {healthy:true,readOnly:true};},
});
const result={schemaVersion:'wave4_original_full_r0_cold_replay_v1',roomId,
  revision:aggregate.stateRevision,stateHash:aggregate.envelope.stateHash,
  bindingHash:binding.bindingHash,rulesRuntimeHash:binding.rulesRuntimeBinding.runtimeHash,
  nativeTerminal:Boolean(state.terminal||state.gameOver),fromRevision:0,
  persistedCheckpointsIgnored:checkpointCount,freshEnginePerSeat:true,
  readOnlyDatabase:true,providerCalls:0,roomMutationCalls:0,seats:{},
  complete:false,preflightOnly:preflight,trainingTruth:false};
for(const seat of ['player1','player2']){
  const runtime=context.resources.rulesRuntime.create({state:initial.state});
  const rulesRuntime=bindOfficialReleaseRulesRuntimeV2({context,runtime});
  const engine=createStarcraftTmgAuthoritativeEngine({rulesRuntime,cryptoOptions:{privateKey:secret.privateKey,
    hmacSecret:secret.hmacSecret,keyId:roomId+'-referee',trustLevel:'development_persistent'}});
  const restored=engine.createMatchBinding({roomId,matchId:binding.matchId,gameId:binding.gameId,
    dataVersion:authority.dataVersion,dependencies:authority.dependencies,rulesDisplay:authority.rulesDisplay,rngSchemeId:binding.rngSchemeId});
  assert.equal(restored.bindingHash,binding.bindingHash);
  assert.equal(engine.verifyFrozenDependencies(binding).ok,true);
  const store=makeReadonlyStore();
  assert.equal((await store.loadReplayBundle(roomId)).latestCheckpoint,null);
  await assert.rejects(store.commit(),/COLD_REPLAY_READ_ONLY/);
  await assert.rejects(store.createRoom(),/COLD_REPLAY_READ_ONLY/);
  const room=createStarcraftTmgRoomRuntime({authorityEngine:engine,roomStore:store});
  const view=await room.readRoom({roomId,seatToken:secret.credentials[seat].seatToken});
  assert.ok(view.ok,'COLD_REPLAY_SEAT_AUTH_FAILED');
  assert.equal(view.projection.viewer.seatKey,seat);
  if(preflight){result.seats[seat]={authenticated:true,dependenciesVerified:true,replayExecuted:false};continue;}
  console.log(JSON.stringify({event:'r0_cold_replay_start',seat,revision:aggregate.stateRevision}));
  const replay=await room.replayRoom({roomId,seatToken:secret.credentials[seat].seatToken});
  assert.ok(replay.ok,replay.reason||'COLD_REPLAY_FAILED');
  assert.equal(replay.matchesCurrent,true);
  assert.equal(replay.checkpointUsedForVerification,false);
  assert.equal(replay.replayedTailReceiptCount,aggregate.stateRevision);
  assert.equal(replay.replay.appliedCount,aggregate.stateRevision);
  assert.equal(replay.replay.checkpointStateRevision??0,0);
  assert.equal(replay.replay.envelope.stateHash,aggregate.envelope.stateHash);
  assert.equal(replay.replay.envelope.stateRevision,aggregate.stateRevision);
  assert.equal(replay.replay.silentCompatibilityUsed,false);
  result.seats[seat]={authenticated:true,fromRevision:0,checkpointUsed:false,
    replayedReceiptCount:replay.receiptCount,stateHash:replay.replay.envelope.stateHash,
    revision:replay.replay.envelope.stateRevision,matchesCurrent:true};
  console.log(JSON.stringify({event:'r0_cold_replay_complete',seat,...result.seats[seat]}));
}
result.complete=!preflight;
const filename=path.join(watch,preflight?'r0-cold-replay-preflight.public.json':'r0-cold-replay-terminal.public.json');
await atomicWrite(filename,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({status:preflight?'preflight_passed_not_replayed':'terminal_full_r0_replay_passed',filename,
  roomId,revision:result.revision,stateHash:result.stateHash,complete:result.complete}));
