import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgAuthoritativeEngine,hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/transition-v1.mjs';
import {createStarcraftTmgRoomRuntime} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {createOfficialStandardRoomInitialStateAuthorityV1} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1,loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {createStarcraftTmgSceneQueryServiceV1} from '../packages/online-agent-session/scene-query-service-v1.mjs';
import {createStarcraftTmgPlayerSpatialObservationV1} from '../packages/online-agent-session/player-spatial-observation-v1.mjs';
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
const source='build/ticket-23-slice-248-standard-2000-aa-live-v1/restart-20261110-daelaam-r1-v4';
const captured=JSON.parse(zlib.gunzipSync(fs.readFileSync('build/systematic-repair-20261110/shade-source-and-leader/r149-source.json.gz')));
const report={checks:[],modelCalls:0,originalWrites:0,status:'running'};const save=()=>fs.writeFileSync(out+'/result.json',JSON.stringify(report,null,2));
let store;
try{
  const frozen=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()})});
  const priv=JSON.parse(fs.readFileSync(source+'/runner-private.json'));
  const snap=JSON.parse(fs.readFileSync(source+'/decision-pregame-snapshot.json'));
  const roomId='shade-source-leader-product-20261110';
  const serverSeatPlan=['player1','player2'].map(seatKey=>({label:seatKey,seatKey,roleMode:'supervisor',principalType:'human'}));
  const standard=createOfficialStandardRoomInitialStateAuthorityV1({dataset:frozen.dataset,snapshot:frozen.snapshot,roomId,serverSeatPlan,mapConfiguration:priv.mapConfiguration,recipes:{...priv.referenceArmyRecipes,player1:snap.recipe}});
  const db=new DatabaseSync(source+'/room.sqlite',{readOnly:true});const row=db.prepare('select room_id,initial_envelope_cipher from sc_rooms').get();db.close();
  const sourceCodec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:JSON.parse(row.initial_envelope_cipher).keyId,cacheAggregatePayloads:false});
  const seed=sourceCodec.decode(row.initial_envelope_cipher,`room:${row.room_id}:initial-envelope`).state;
  const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({state:seed,dataset:frozen.dataset})});
  const state=captured.state;
  const {receiptHash:old,...body}=standard;body.state=state;
  const authority={...body,receiptHash:hash(body)};
  const codec=createStarcraftTmgPrivatePayloadCodec({cacheAggregatePayloads:false});
  const engine=createStarcraftTmgAuthoritativeEngine({rulesRuntime:runtime});
  function open(){store=createSqliteStarcraftTmgRoomStore({filename:out+'/room.sqlite',privatePayloadCodec:codec});return createStarcraftTmgRoomRuntime({authorityEngine:engine,roomStore:store,checkpointInterval:1});}
  let room=open();const created=await room.createRoom({roomId,gameId:'starcraft-tmg',surfaceMode:'agent_agent_development',initialStateAuthority:authority,serverSeatPlan});assert(created.ok,JSON.stringify(created));
  let serial=0;
  async function read(side){const seatToken=created.credentials[side].seatToken;const observed=await room.readRoom({roomId,seatToken});assert(observed.ok,observed.reason);const legal=await room.legalSpace({roomId,seatToken});assert(legal.ok,legal.reason);return {seatToken,roomProjection:observed.projection,legalSpace:legal.legalSpace};}
  async function apply(side,proposal){const {seatToken,legalSpace}=await read(side);const a=await store.loadRoom(roomId);const binding={roomId,seatToken,expectedMatchBindingHash:a.envelope.matchBindingHash,expectedLegalSpaceHash:legalSpace.legalSpaceHash,expectedStateRevision:a.stateRevision,expectedStateHash:a.envelope.stateHash};const preview=await room.previewAction({...binding,proposal});assert(preview.ok,JSON.stringify(preview));const confirmed=await room.confirmPreview({roomId,seatToken,previewId:preview.preview.previewId,previewToken:preview.preview.previewToken,previewContentHash:preview.preview.previewSeal.contentHash});assert(confirmed.ok,confirmed.reason);const lease=await room.claimControl({roomId,seatToken,sessionId:'round-end-product-proof-'+side});assert(lease.ok,lease.reason);const applied=await room.applyAction({...binding,previewId:preview.preview.previewId,confirmationId:confirmed.confirmation.confirmationId,leaseId:lease.controlLease.leaseId,leaseFence:lease.controlLease.leaseFence,idempotencyKey:'proof-'+(++serial)});assert(applied.ok,JSON.stringify(applied));return applied;}
  const player=await read('player2');
  const all=player.legalSpace.parameterDomains.filter(d=>d.sourceDomain?.effectKind==='shade_round_end_place');
  assert.equal(all.length,3);
  for(const d of all){const b=state.officialBattlefieldAssetBindings.find(b=>b.assetId===d.sourceDomain.sourceInstanceId);assert.equal(d.sourceDomain.pieceId,b.sourcePieceId);assert.equal(d.sourceDomain.constraints.sourceUnitId,b.sourcePieceId);}
  report.checks.push('three_native_sources_produce_only_their_three_unit_choices');save();
  const domain=all.find(d=>d.sourceDomain.pieceId==='player2-adept-6');
  const other=all.find(d=>d.sourceDomain.pieceId==='player2-adept-7');
  const bad={...captured.actions[0].action.sourceAction.unitLifecyclePlan.canonicalParameters,activeUnitId:'player2-adept-6'};
  const rejected=await room.previewAction({roomId,seatToken:player.seatToken,expectedMatchBindingHash:(await store.loadRoom(roomId)).envelope.matchBindingHash,expectedLegalSpaceHash:player.legalSpace.legalSpaceHash,expectedStateRevision:0,expectedStateHash:(await store.loadRoom(roomId)).envelope.stateHash,proposal:{kind:'parameterized',domainId:other.domainId,parameters:bad}});
  assert.equal(rejected.ok,false);report.wrongOwnerReason=rejected.reason;
  report.checks.push('other_unit_cannot_use_source_token_through_room_preview');save();
  const spatialObservation=createStarcraftTmgPlayerSpatialObservationV1(player);
  const service=createStarcraftTmgSceneQueryServiceV1({roomStore:store,rulesRuntime:runtime,seatKey:'player2'});
  const query=await service.query({...player,spatialObservation,request:{queryKind:'space.solve_formation',arguments:{domainId:domain.domainId,maximumOptions:1,formationObjectives:[],tacticalPurpose:'Verify native Shade placement at the saved round-end window'}}});
  assert.equal(query.status,'exact',query.reason);const option=query.result.formationOptions[0];assert(option);
  await apply('player2',{kind:'parameterized',domainId:domain.domainId,parameters:option.canonicalParameters});
  assert((await store.loadRoom(roomId)).envelope.state.log.some(l=>l.events?.some(e=>e.type==='shade_round_end_place_resolved')));
  store.close();room=open();const after=await store.loadRoom(roomId);assert.equal(after.envelope.state.pendingBattlefieldAssetOpportunities.length,2);
  const afterDomains=(await read('player2')).legalSpace.parameterDomains.filter(d=>d.sourceDomain?.effectKind==='shade_round_end_place');assert.deepEqual(afterDomains.map(d=>d.sourceDomain.pieceId).sort(),['player2-adept-7','player2-adept-8']);
  report.checks.push('scene_query_preview_confirm_native_apply_and_cold_single_consumption');save();
  while((await store.loadRoom(roomId)).envelope.state.pendingBattlefieldAssetOpportunities.length){const s=(await store.loadRoom(roomId)).envelope.state.activeSideKey;const l=await read(s);const decline=l.legalSpace.finiteActions.find(c=>c.action.actionType==='decline_current_product_round_end_opportunity');assert(decline);await apply(s,{kind:'finite',actionKey:decline.actionKey});}
  const l=await read(state.firstPlayerSideKey);const cleanup=l.legalSpace.finiteActions.find(c=>c.action.actionType==='resolve_current_product_cleanup_refresh');assert(cleanup);await apply(state.firstPlayerSideKey,{kind:'finite',actionKey:cleanup.actionKey});
  store.close();room=open();const final=await store.loadRoom(roomId);assert.equal(final.envelope.state.currentProductMatchLifecycle.step,'determine_initiative');
  const replay=await room.replayRoom({roomId,seatToken:created.credentials.player1.seatToken});assert(replay.ok&&replay.matchesCurrent,JSON.stringify(replay));
  report.checks.push('explicit_decline_cleanup_cold_successor_and_signed_replay');report.finalRevision=final.stateRevision;report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}finally{store?.close();save();console.log(JSON.stringify(report));}
