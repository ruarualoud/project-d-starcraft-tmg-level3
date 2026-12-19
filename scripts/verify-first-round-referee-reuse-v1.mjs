import { projectOfficialTerrainForSightV1 as sight } from '../packages/rule-atoms/official-terrain-sight-projection-v1.mjs';
import { hashRulesStateV1 } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import assert from 'node:assert/strict';
import {createStarcraftTmgAuthoritativeEngine as createEngine, hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/transition-v1.mjs';
import * as parts from '../packages/authoritative-engine/rules-state-parts-v1.mjs';
import { DatabaseSync } from 'node:sqlite';
import { createStarcraftTmgPrivatePayloadCodec } from '../packages/room-store/room-store-v1.mjs';
import { createSqliteStarcraftTmgRoomStore } from '../packages/room-store/sqlite-room-store-v1.mjs';

const deep = value => {
  if (!value || typeof value !== 'object') return value;
  Object.values(value).forEach(deep);
  return Object.freeze(value);
};
const state=deep({officialCompetitiveMapRoomFreeze:{id:'中文', layers:[{2:1,10:2, shade:'🌃'}]},
  board:{terrain:[]}, pieces:[{damage:0}],scores:{player1:0},log:[]});
const expected=hash(state);
parts.indexFrozenStateV1(state);
const draft=parts.copyRulesStateV1(state);
assert.equal(hash(draft),expected);
assert.equal(hashRulesStateV1(draft),expected);
assert.equal(hashRulesStateV1(draft),expected);
for (const changes of [{z:undefined,2:99,10:'x'}, {board:{a:['👍',null,true],b:-0}}, {log:[{text:'\\\n'}]}]) {
  const mixed={...draft,...changes};
  assert.equal(hashRulesStateV1(mixed),hash(structuredClone(mixed)));
}
assert.equal(draft.officialCompetitiveMapRoomFreeze,state.officialCompetitiveMapRoomFreeze);
draft.pieces[0].damage++;
assert.equal(state.pieces[0].damage,0);
assert.notEqual(hash(draft),expected);
assert.equal(hash(draft),hash(structuredClone(draft)));

const engine=createEngine();
const env=engine.createEnvelope({roomId:'verify-cache',state:{board:{terrain:[]},pieces:[],phase:'movement'}});
const checkpoint=engine.createCheckpoint(env).checkpoint;
assert.ok(engine.verifyCheckpoint(checkpoint,env.matchBinding).ok);
const fork=structuredClone(checkpoint);
Object.freeze(fork);
assert.ok(engine.verifyCheckpoint(fork,env.matchBinding).ok);
fork.state.round=17;
assert.equal(engine.verifyCheckpoint(fork,env.matchBinding).ok,false);
assert.ok(engine.verifyCheckpoint(checkpoint,env.matchBinding).ok);
assert.equal(engine.replay({initialEnvelope:{...env,state:fork.state},journal:[]}).ok,false);
assert.equal(engine.replay({initialEnvelope:env,journal:[]}).ok,true);
console.log('Mutable state, canonical identity, checkpoint and replay isolation verified.');
const database=new DatabaseSync(':memory:');
const codec=createStarcraftTmgPrivatePayloadCodec();
const store=createSqliteStarcraftTmgRoomStore({database,privatePayloadCodec:codec});
const roomId='verify-cache';
const counters={roomId, roomRevision:0,stateRevision:0,privateJournalSequence:0,publicJournalSequence:0,seatRecoveryRevision:0};
await store.createRoom({aggregate:{...counters,envelope:env},initialEnvelope:env});
const first=await store.loadOwnedRoom(roomId);
const next={...first,grants:{a:{read:true}},roomRevision:1};
await store.commitOwned(roomId,first,{nextAggregate:next});
next.grants.a.read=false;
const saved=await store.loadOwnedRoom(roomId);
assert.ok(saved.grants.a.read);
assert.equal(saved.envelope,first.envelope);
const mutable=await store.loadRoom(roomId);
assert.deepEqual(mutable,saved);
mutable.grants.a.read=false;
assert.ok((await store.loadOwnedRoom(roomId)).grants.a.read);
await assert.rejects(store.commitOwned(roomId,first,{nextAggregate:next}),{code:'REVISION_CONFLICT'});
const rewrite=database.prepare('UPDATE sc_rooms SET aggregate_cipher=? WHERE room_id=?');
rewrite.run(codec.encode(mutable,'room:'+roomId+':aggregate'),roomId);
assert.equal((await store.loadOwnedRoom(roomId)).grants.a.read,false);
rewrite.run('bad-cipher',roomId);
await assert.rejects(store.loadOwnedRoom(roomId));
store.close();
console.log('SQLite persisted ciphertext, isolated grants and stale revision checks passed.');

// Removing a terrain piece must end reuse. Public callers keep mutable copies.
const tiles=deep({board:{terrain:[{id:'ramp',terrainKind:'ramp',size:2,footprintCells:[{x:5}]}]}});
parts.indexFrozenStateV1(tiles);
const compound={...tiles,officialReleaseRangedSightProjection:'signed_compound_ramp_v1'};
const projected = sight(compound,'unknown',true);
assert.equal(projected,sight(compound,'unknown',true));
assert.equal(projected.terrain[0].rangedSightProjection,'signed_compound_ramp_v1');
assert.throws(()=>{projected.terrain[0].size=6},TypeError);
const independent=sight(compound,'unknown');
independent.terrain[0].size=7;
assert.equal(projected.terrain[0].size,2);
assert.notEqual(sight(tiles,'unknown',true),projected);
const changed=parts.copyRulesStateV1(compound);
parts.prepareTerrainWriteV1(changed,['ramp']);
changed.board.terrain[0].isRemoved=true;
assert.equal(sight(changed,'unknown',true).terrain[0].isRemoved,true);
assert.equal(projected.terrain[0].isRemoved,undefined);
console.log('Terrain projection policy, movement and public copy isolation verified.');

import { projectStarcraftTmgStateForViewerV3 as project } from "../packages/room-runtime/in-memory-room-v1.mjs";
const scoped = deep({
  ...state, players: { player1: {}, player2: {} },
  pendingAction: {schema: "starcraft_tmg_official_roster_disclosure_rules_pending_v1",
    choices: [{id:"option", result:"not-public"}]},
  cardResources: {player1: [{id:"only-first"}], player2: [{id:"only-second"}]},
  log: [{ action: { actionType: "use_card_resource", sideKey: "player1" }, events: [] }],
});
for (const seat of [null, "player1", "player2"]) {
  const visible = project(scoped, seat);
  assert.deepEqual(visible, project(structuredClone(scoped), seat));
  assert.notEqual(visible.board.terrain, scoped.board.terrain);
  assert.ok(!JSON.stringify(visible).includes("not-public"));
  assert.ok(!JSON.stringify(visible).includes(seat === "player2" ? "only-first" : "only-second"));
  visible.board.terrain.push({id: "private-draft"});
  assert.equal(scoped.board.terrain.length, 0);
}
console.log("Scoped projections agree for frozen and mutable inputs.");
