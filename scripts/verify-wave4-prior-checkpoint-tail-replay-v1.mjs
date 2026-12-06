import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgAuthoritativeEngine} from '../packages/authoritative-engine/transition-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgRoomRuntime} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {publishWave4DualAuthoredSimulation} from './support/wave4-dual-authored-simulation-release.mjs';
import {candidateRoomRecipe} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {bindOfficialReleaseRulesRuntimeV2} from '../packages/source-data/official-release-context-v2.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203');
const watch=path.join(base,'watch'),f=JSON.parse(gunzipSync(await fs.readFile(path.join(watch,'r9-checkpoint-replay-fixture.json.gz'))));
const a=f.aggregate,roomId=a.roomId,secret=JSON.parse(await fs.readFile(path.join(base,'rooms',roomId,'host.private.json'),'utf8'));
const binding=a.envelope.matchBinding,opening=JSON.parse(await fs.readFile(path.join(base,'rooms',roomId,'opening.public.json'),'utf8'));
const originalBase=path.resolve(base,'../..');const recipes={};for(const seat of ['player1','player2']){const id=opening.identity.seats[seat].workflowId;const snap=JSON.parse(await fs.readFile(path.join(originalBase,'workspace/decision-product-journeys',id,'acceptance.json.published/snapshot.json'),'utf8'));recipes[seat]=candidateRoomRecipe(snap.candidateInput);}
const release=await publishWave4DualAuthoredSimulation({root,directory:path.join(originalBase,'rule-hotfix-candidates/official-zone-v1/release')});assert.equal(release.manifest.manifestHash,binding.releaseBinding.manifestHash);
const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
const authority=context.resources.roomFactory.create({roomId,recipes,mapConfiguration:opening.identity.mapConfiguration,releaseContext:context,serverSeatPlan:['player1','player2'].map(seatKey=>({seatKey,label:seatKey,roleMode:'player',principalType:'human'}))});context.resources.roomFactory.verifyAuthority(authority);assert.equal(authority.receiptHash,secret.authorityHash);
const runtime=bindOfficialReleaseRulesRuntimeV2({context,runtime:context.resources.rulesRuntime.create({state:f.initialEnvelope.state})});
const engine=createStarcraftTmgAuthoritativeEngine({rulesRuntime:runtime,cryptoOptions:{privateKey:secret.privateKey,hmacSecret:secret.hmacSecret,keyId:roomId+'-referee',trustLevel:'development_persistent'}});
assert.equal(engine.createMatchBinding({roomId,matchId:binding.matchId,gameId:binding.gameId,dataVersion:authority.dataVersion,dependencies:authority.dependencies,rulesDisplay:authority.rulesDisplay,rngSchemeId:binding.rngSchemeId}).bindingHash,binding.bindingHash);
const cp8=engine.createCheckpoint(f.previousAggregate.envelope),cp9=engine.createCheckpoint(a.envelope);
assert.ok(cp8.ok,JSON.stringify(cp8));assert.ok(cp9.ok,JSON.stringify(cp9));assert.ok(engine.verifyCheckpoint(cp8.checkpoint,a.envelope.matchBinding).ok);
const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeKey,keyId:roomId+'-store'}),db=new DatabaseSync(':memory:');
const store=createSqliteStarcraftTmgRoomStore({database:db,filename:':memory:',privatePayloadCodec:codec});
db.prepare('INSERT INTO sc_rooms VALUES (?,?,?,?,?,?,?,?,?,?)').run(roomId,a.roomRevision,a.stateRevision,a.privateJournalSequence,a.publicJournalSequence,a.seatRecoveryRevision,codec.encode(a,'room:'+roomId+':aggregate'),codec.encode(f.initialEnvelope,'room:'+roomId+':initial-envelope'),a.createdAtAudit,a.updatedAtAudit);
for(const e of f.privateJournal)db.prepare('INSERT INTO sc_private_journal VALUES(?,?,?)').run(roomId,e.sequence,codec.encode(e.payload,'room:'+roomId+':private:'+e.sequence));
for(const cp of [cp8.checkpoint,cp9.checkpoint])db.prepare('INSERT INTO sc_checkpoints VALUES(?,?,?,?,?)').run(roomId,cp.stateRevision,cp.privateJournalSequence,codec.encode(cp,'room:'+roomId+':checkpoint:'+cp.stateRevision),cp.checkpointHash);
let selected=[];for(const method of ['loadReplayBundle','loadOwnedReplayBundle'])for(const bound of [undefined,8,-1,8]){
 const b=await store[method](roomId,bound===undefined?{}:{maximumCheckpointStateRevision:bound});selected.push({method,bound:bound??'latest',revision:b.latestCheckpoint?.stateRevision??null});
 assert.equal(b.latestCheckpoint?.stateRevision??null,bound===-1?null:bound===undefined?9:8,'CHECKPOINT_REVISION_BOUND_NOT_HONOURED');
}
const report={schemaVersion:'wave4_prior_checkpoint_tail_replay_v1',roomId,revision:9,stateHash:a.envelope.stateHash,selected,seats:{},providerCalls:0,sourceRoomWrites:0,trainingTruth:false};
for(const seat of ['player1','player2']){
 const room=createStarcraftTmgRoomRuntime({authorityEngine:engine,roomStore:store,replayLastTransition:true,checkpointInterval:1});
 const start=performance.now();const r=await room.replayRoom({roomId,seatToken:secret.credentials[seat].seatToken});
 assert.ok(r.ok,JSON.stringify(r));assert.ok(r.matchesCurrent);assert.equal(r.replay.checkpointStateRevision,8);assert.equal(r.replayedTailReceiptCount,1);assert.equal(r.replay.appliedCount,1);assert.equal(r.replay.envelope.stateHash,a.envelope.stateHash);assert.equal(r.replay.silentCompatibilityUsed,false);
 report.seats[seat]={checkpointRevision:8,replayedTail:1,stateHash:r.replay.envelope.stateHash,durationMs:Math.round(performance.now()-start)};
}
// Exercise atomic pre/post checkpoint persistence against real Native r8/r9 values.
const casDb=new DatabaseSync(':memory:'),casStore=createSqliteStarcraftTmgRoomStore({database:casDb,filename:':memory:',privatePayloadCodec:codec});
const pre=f.previousAggregate;
casDb.prepare('INSERT INTO sc_rooms VALUES (?,?,?,?,?,?,?,?,?,?)').run(roomId,pre.roomRevision,8,pre.privateJournalSequence,pre.publicJournalSequence,pre.seatRecoveryRevision,codec.encode(pre,'room:'+roomId+':aggregate'),codec.encode(f.initialEnvelope,'room:'+roomId+':initial-envelope'),pre.createdAtAudit,pre.updatedAtAudit);
const next={...a,roomRevision:pre.roomRevision+1,privateJournalSequence:pre.privateJournalSequence+1,publicJournalSequence:pre.publicJournalSequence+1,seatRecoveryRevision:pre.seatRecoveryRevision};
const accepted=f.privateJournal.find(e=>e.payload.type==='accepted_transition'&&e.payload.payload.receipt.postStateRevision===9).payload;
const casBundle={nextAggregate:next,privateEvents:[accepted],publicEvents:[{type:'accepted_transition',payload:accepted.payload.receipt}],recoveryUpdates:[],checkpoint:cp9.checkpoint,priorCheckpoint:cp8.checkpoint};
await assert.rejects(casStore.commit(roomId,{roomRevision:pre.roomRevision,stateRevision:8},{...casBundle,priorCheckpoint:{...cp8.checkpoint,stateHash:'0'.repeat(64)}}),/prior checkpoint does not match/);
assert.equal((await casStore.loadRoom(roomId)).stateRevision,8);assert.equal(casDb.prepare('SELECT COUNT(*) AS n FROM sc_checkpoints').get().n,0,'CAS_ROLLBACK_MUST_INCLUDE_CHECKPOINTS_AND_JOURNALS');
await casStore.commit(roomId,{roomRevision:pre.roomRevision,stateRevision:8},casBundle);
assert.deepEqual(casDb.prepare('SELECT state_revision FROM sc_checkpoints ORDER BY state_revision').all().map(r=>r.state_revision),[8,9]);
assert.equal((await casStore.loadOwnedReplayBundle(roomId,{maximumCheckpointStateRevision:8})).latestCheckpoint.checkpointHash,cp8.checkpoint.checkpointHash);
report.atomicPriorAndPostCheckpointsPersisted=true;report.badPriorCheckpointRolledBack=true;casStore.close();
// A current-state checkpoint cannot hide corruption of the last signed action.
const last=f.privateJournal.find(e=>e.payload.type==='accepted_transition'&&e.payload.payload.receipt.postStateRevision===9);const bad=structuredClone(last.payload);bad.payload.receipt.postStateHash='0'.repeat(64);
db.prepare('UPDATE sc_private_journal SET payload_cipher=? WHERE room_id=? AND sequence=?').run(codec.encode(bad,'room:'+roomId+':private:'+last.sequence),roomId,last.sequence);
const denied=await createStarcraftTmgRoomRuntime({authorityEngine:engine,roomStore:store,replayLastTransition:true}).replayRoom({roomId,seatToken:secret.credentials.player1.seatToken});assert.equal(denied.ok,false,'LATEST_CHECKPOINT_MASKED_TAMPERED_LAST_RECEIPT');report.corruptedLastReceiptRejected=true;
await fs.writeFile(path.join(watch,'prior-checkpoint-tail-replay-regression.public.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));store.close();
