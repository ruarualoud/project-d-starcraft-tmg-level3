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
const source='build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-daybreak-a1';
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
  const checkpoint=db.prepare('select * from sc_checkpoints where state_revision=368').get();
  let state=originalCodec.decode(checkpoint.checkpoint_cipher,`room:${row.room_id}:checkpoint:368`).state;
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
  fs.writeFileSync(out+'/r371-state.json.gz',z.gzipSync(JSON.stringify(state)));
  stage('native_ranged_menu');
  const originalMapHash=hash(state.board);
  const native=enumerateOfficialSelectedRosterRangedActionsV1(state,{sideKey:'player1',includeDisabled:true});
  report.rangedMenu=native.parameterDomains.map(d=>({pieceId:d.pieceId,weaponName:d.weaponName,targets:d.parameterSchema.targetUnitId.enum}));save();
  const nativeDomain=native.parameterDomains.find(d=>d.pieceId==='marine_3');assert(nativeDomain,'actual r371 Marine 3 shooting domain');
  const targetUnitId=nativeDomain.parameterSchema.targetUnitId.enum[0];
  const nativeQuery=queryOfficialSelectedRosterRangedActionV1({state,request:{queryKind:'line_of_sight_and_attack_pool',sideKey:'player1',domainId:nativeDomain.domainId,parameters:{targetUnitId}}});
  assert.equal(hash(state.board),originalMapHash,'LOS projection cannot rewrite terrain');
  fs.writeFileSync(out+'/native-query.json',JSON.stringify(nativeQuery,null,2));
  report.checks.push('actual_r371_native_menu_query_and_map_unchanged');save();
  stage('create_isolated_product_room');
  const roomId='daybreak-los-product-proof-20261110';
  const serverSeatPlan=['player1','player2'].map(seatKey=>({label:seatKey,seatKey,roleMode:'supervisor',principalType:'human'}));
  const standard=createOfficialStandardRoomInitialStateAuthorityV1({dataset:frozen.dataset,snapshot:frozen.snapshot,roomId,serverSeatPlan,mapConfiguration:priv.mapConfiguration,recipes:{...priv.referenceArmyRecipes,player1:snap.recipe}});
  const {receiptHash:ignored,...body}=standard;body.state=state;
  const authority={...body,receiptHash:hash(body)};
  const codec=createStarcraftTmgPrivatePayloadCodec({cacheAggregatePayloads:false});
  const engine=createStarcraftTmgAuthoritativeEngine({rulesRuntime:runtime});
  function open(){store=createSqliteStarcraftTmgRoomStore({filename:out+'/room.sqlite',privatePayloadCodec:codec});return createStarcraftTmgRoomRuntime({authorityEngine:engine,roomStore:store,checkpointInterval:1});}
  let room=open();const created=await room.createRoom({roomId,gameId:'starcraft-tmg',surfaceMode:'agent_agent_development',initialStateAuthority:authority,serverSeatPlan});assert(created.ok,created.reason);
  const seatToken=created.credentials.player1.seatToken;
  const observed=await room.readRoom({roomId,seatToken});assert(observed.ok,observed.reason);
  const legal=await room.legalSpace({roomId,seatToken});assert(legal.ok,legal.reason);
  const domain=legal.legalSpace.parameterDomains.find(d=>d.actionType==='ranged_attack'&&d.pieceId===nativeDomain.pieceId&&d.sourceDomain?.profileKey===nativeDomain.profileKey);assert(domain);
  stage('product_query');
  const input={roomProjection:observed.projection,legalSpace:legal.legalSpace};
  const service=createStarcraftTmgSceneQueryServiceV1({roomStore:store,rulesRuntime:runtime,seatKey:'player1'});
  const probability=await service.query({...input,spatialObservation:createStarcraftTmgPlayerSpatialObservationV1(input),request:{queryKind:'attack_probability',arguments:{domainId:domain.domainId,parameters:{targetUnitId},sampleBudget:8}}});
  fs.writeFileSync(out+'/product-query.json',JSON.stringify(probability,null,2));
  assert.notEqual(probability.status,'unknown',probability.reason);assert(probability.result);
  report.checks.push('formal_scene_attack_probability');save();
  stage('product_preview_confirm_apply');
  const aggregate=await store.loadRoom(roomId);
  const binding={roomId,seatToken,expectedMatchBindingHash:aggregate.envelope.matchBindingHash,expectedLegalSpaceHash:legal.legalSpace.legalSpaceHash,expectedStateRevision:aggregate.stateRevision,expectedStateHash:aggregate.envelope.stateHash};
  const preview=await room.previewAction({...binding,proposal:{kind:'parameterized',domainId:domain.domainId,parameters:{targetUnitId}}});assert(preview.ok,JSON.stringify(preview));
  const confirmed=await room.confirmPreview({roomId,seatToken,previewId:preview.preview.previewId,previewToken:preview.preview.previewToken,previewContentHash:preview.preview.previewSeal.contentHash});assert(confirmed.ok,confirmed.reason);
  const lease=await room.claimControl({roomId,seatToken,sessionId:'los-proof'});assert(lease.ok,lease.reason);
  const applied=await room.applyAction({...binding,previewId:preview.preview.previewId,confirmationId:confirmed.confirmation.confirmationId,leaseId:lease.controlLease.leaseId,leaseFence:lease.controlLease.leaseFence,idempotencyKey:'los-shot-1'});assert(applied.ok,JSON.stringify(applied));
  report.checks.push('same_room_preview_confirm_native_ranged_apply');save();
  store.close();room=open();
  const after=await store.loadRoom(roomId);assert.equal(after.stateRevision,1);assert.equal(hash(after.envelope.state.board),originalMapHash);
  const replay=await room.replayRoom({roomId,seatToken});assert(replay.ok&&replay.matchesCurrent,JSON.stringify(replay));
  const next=await room.legalSpace({roomId,seatToken:created.credentials[after.envelope.state.activeSideKey].seatToken});assert(next.ok,next.reason);
  report.checks.push('cold_recovery_successor_and_signed_replay');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{store?.close();save();console.log(JSON.stringify(report));}
