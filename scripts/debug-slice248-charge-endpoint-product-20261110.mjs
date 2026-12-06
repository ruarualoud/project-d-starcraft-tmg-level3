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
import {resolveStarcraftTmgDeterministicSingletonActionV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
const source='build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-daybreak-a1';
const report={checks:[],modelCalls:0,originalWrites:0,status:'running'};const save=()=>fs.writeFileSync(out+'/result.json',JSON.stringify(report,null,2));
let store;
try{
  const frozen=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()})});
  const priv=JSON.parse(fs.readFileSync(source+'/runner-private.json'));
  const snap=JSON.parse(fs.readFileSync(source+'/decision-pregame-snapshot.json'));
  const roomId='charge-endpoint-product-debug-20261110';
  const serverSeatPlan=['player1','player2'].map(seatKey=>({label:seatKey,seatKey,roleMode:'supervisor',principalType:'human'}));
  const standard=createOfficialStandardRoomInitialStateAuthorityV1({dataset:frozen.dataset,snapshot:frozen.snapshot,roomId,serverSeatPlan,mapConfiguration:priv.mapConfiguration,recipes:{...priv.referenceArmyRecipes,player1:snap.recipe}});
  const db=new DatabaseSync(source+'/room.sqlite',{readOnly:true});const row=db.prepare('select room_id,initial_envelope_cipher from sc_rooms').get();db.close();
  const sourceCodec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:JSON.parse(row.initial_envelope_cipher).keyId,cacheAggregatePayloads:false});
  const seed=sourceCodec.decode(row.initial_envelope_cipher,`room:${row.room_id}:initial-envelope`).state;
  const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({state:seed,dataset:frozen.dataset})});
  const state=JSON.parse(zlib.gunzipSync(fs.readFileSync('build/systematic-repair-20261110/terminal-engineering/daybreak-385.json.gz'))).state;
  const {receiptHash:old,...body}=standard;body.state=state;
  const authority={...body,receiptHash:hash(body)};
  const codec=createStarcraftTmgPrivatePayloadCodec({cacheAggregatePayloads:false});
  const engine=createStarcraftTmgAuthoritativeEngine({rulesRuntime:runtime});
  function open(){store=createSqliteStarcraftTmgRoomStore({filename:out+'/room.sqlite',privatePayloadCodec:codec});return createStarcraftTmgRoomRuntime({authorityEngine:engine,roomStore:store,checkpointInterval:1});}
  let room=open();const created=await room.createRoom({roomId,gameId:'starcraft-tmg',surfaceMode:'agent_agent_development',initialStateAuthority:authority,serverSeatPlan});assert(created.ok,JSON.stringify(created));
  let serial=0;
  async function read(side){const seatToken=created.credentials[side].seatToken;const observed=await room.readRoom({roomId,seatToken});assert(observed.ok,observed.reason);const legal=await room.legalSpace({roomId,seatToken});assert(legal.ok,legal.reason);return {seatToken,roomProjection:observed.projection,legalSpace:legal.legalSpace};}
  async function apply(side,proposal){const {seatToken,legalSpace}=await read(side);const a=await store.loadRoom(roomId);const binding={roomId,seatToken,expectedMatchBindingHash:a.envelope.matchBindingHash,expectedLegalSpaceHash:legalSpace.legalSpaceHash,expectedStateRevision:a.stateRevision,expectedStateHash:a.envelope.stateHash};const preview=await room.previewAction({...binding,proposal});assert(preview.ok,JSON.stringify(preview));const confirmed=await room.confirmPreview({roomId,seatToken,previewId:preview.preview.previewId,previewToken:preview.preview.previewToken,previewContentHash:preview.preview.previewSeal.contentHash});assert(confirmed.ok,confirmed.reason);const lease=await room.claimControl({roomId,seatToken,sessionId:'round-end-product-proof-'+side});assert(lease.ok,lease.reason);const applied=await room.applyAction({...binding,previewId:preview.preview.previewId,confirmationId:confirmed.confirmation.confirmationId,leaseId:lease.controlLease.leaseId,leaseFence:lease.controlLease.leaseFence,idempotencyKey:'proof-'+(++serial)});assert(applied.ok,JSON.stringify(applied));return applied;}
  const current=await read('player2');
  const domains=current.legalSpace.parameterDomains;
  report.menu={finite:current.legalSpace.finiteActions.length,domains:domains.map(d=>({id:d.domainId,type:d.actionType,schema:d.parameterSchema}))};save();
  assert.equal(current.legalSpace.finiteActions.length,0);assert.equal(domains.length,1);
  const domain=domains[0];
  const resolved=resolveStarcraftTmgDeterministicSingletonActionV1([{kind:'parameterized',id:domain.domainId,action:domain}]);
  assert(resolved,'Host must bind the sole Native failure choice without a model');
  assert.equal(resolved.proposal.parameters.outcome,'failure');
  report.checks.push('Product LegalSpace exposes only Native proved failure; shared Host parameter binder chooses it without search/model.');save();
  const before=(await store.loadRoom(roomId)).envelope.state;
  await apply('player2',resolved.proposal);
  const after=(await store.loadRoom(roomId)).envelope.state;
  assert.notDeepEqual(after.pendingAction,before.pendingAction);
  assert.deepEqual(after.pieces.find(p=>p.id===before.pendingAction.pieceId).models,
    before.pieces.find(p=>p.id===before.pendingAction.pieceId).models);
  report.checks.push('Actual Room Preview/Confirm/Apply consumes original rolled charge, no model movement or reroll.');save();
  store.close();room=open();const final=await store.loadRoom(roomId);
  const successor=await room.legalSpace({roomId,seatToken:created.credentials.player2.seatToken});assert(successor.ok,successor.reason);
  const replay=await room.replayRoom({roomId,seatToken:created.credentials.player1.seatToken});assert(replay.ok&&replay.matchesCurrent,JSON.stringify(replay));
  report.checks.push('Persisted successor loads cold; signed replay matches. Original source remains read-only.');
  report.successor={pending:final.envelope.state.pendingAction,finite:successor.legalSpace.finiteActions.length,domains:successor.legalSpace.parameterDomains.length};
  report.finalRevision=final.stateRevision;report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}finally{store?.close();save();console.log(JSON.stringify(report));}
