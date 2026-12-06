import fs from 'node:fs';
import path from 'node:path';
import z from 'node:zlib';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgAuthoritativeEngine,hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/transition-v1.mjs';
import {createStarcraftTmgRoomRuntime} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {createOfficialStandardRoomInitialStateAuthorityV1} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {enumerateOfficialSelectedRosterRangedActionsV1,queryOfficialSelectedRosterRangedActionV1} from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1,loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {createStarcraftTmgSceneQueryServiceV1} from '../packages/online-agent-session/scene-query-service-v1.mjs';
import {createStarcraftTmgPlayerSpatialObservationV1} from '../packages/online-agent-session/player-spatial-observation-v1.mjs';
import {normalizeStarcraftTmgState} from '../../scripts/starcraft-tmg-rules-v0.mjs';

const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
const source='build/ticket-23-slice-248-standard-2000-aa-live-v1/retry-20261110-daelaam-rounds-v2';
const report={status:'running',checks:[],stages:[],modelCalls:0,originalRoomWrites:0};
const save=()=>fs.writeFileSync(out+'/result.json',JSON.stringify(report,null,2));
const stage=name=>{report.stages.push({name,at:new Date().toISOString()});save();console.log(name);};
let store;
try {
  stage('load_original_checkpoint');
  const priv=JSON.parse(fs.readFileSync(source+'/runner-private.json'));
  const snap=JSON.parse(fs.readFileSync(source+'/decision-pregame-snapshot.json'));
  const db=new DatabaseSync(source+'/room.sqlite',{readOnly:true});
  const row=db.prepare('select room_id,initial_envelope_cipher from sc_rooms').get();
  const originalCodec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:JSON.parse(row.initial_envelope_cipher).keyId,cacheAggregatePayloads:false});
  const initial=originalCodec.decode(row.initial_envelope_cipher,`room:${row.room_id}:initial-envelope`);
  const checkpoint=db.prepare('select * from sc_checkpoints where state_revision=96').get();
  let state=originalCodec.decode(checkpoint.checkpoint_cipher,`room:${row.room_id}:checkpoint:96`).state;
  const receipts=db.prepare('select sequence,payload_cipher from sc_private_journal where sequence>? order by sequence limit 16').all(checkpoint.private_sequence)
    .map(r=>originalCodec.decode(r.payload_cipher,`room:${row.room_id}:private:${r.sequence}`).payload?.receipt).filter(Boolean).slice(0,3);
  db.close();
  stage('load_frozen_dataset');
  const frozen=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()})});
  stage('compose_product_runtime');
  const legacy=createOfficialCurrentProductMatchRuntimeV1({state:initial.state,dataset:frozen.dataset});
  const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:legacy});
  for(const receipt of receipts){
    stage('reconstruct_original_'+receipt.postStateRevision);
    // Only rebind the outer executor version in this read-only reconstruction.
    // Native action, original dice, original receipts and original DB stay intact.
    const action={...receipt.action,executorVersion:legacy.descriptor.runtimeVersion};
    state=runtime.apply(state,action,{postRevision:receipt.postStateRevision,matchBinding:initial.matchBinding,chanceReveals:receipt.chanceReveal?.reveals||[]}).state;
    // Native returns game semantics; the real Authority seam also normalizes
    // its clock and log identity (transition-v1 deterministicTransition).
    state=normalizeStarcraftTmgState(state);
    state.log=state.log.map((entry,index)=>{
      const {createdAt,occurredAt,wallClock,...deterministic}=entry;
      return {...deterministic,logicalSequence:index+1};
    });
    state.gameClock={schemaVersion:'starcraft_tmg_game_clock_v1',round:Number(state.round),phase:state.phase,transition:receipt.postStateRevision};
    assert.equal(hash(state),receipt.postStateHash,'full historical state at '+receipt.postStateRevision);
    report.checks.push('original_state_hash_'+receipt.postStateRevision);save();
  }
  fs.writeFileSync(out+'/r99-state.json.gz',z.gzipSync(JSON.stringify(state)));
  report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{save();console.log(JSON.stringify(report));}
