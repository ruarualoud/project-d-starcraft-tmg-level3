import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {gunzipSync} from 'node:zlib';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgAuthoritativeEngine,hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/transition-v1.mjs';
import {createStarcraftTmgRoomRuntime} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1,loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const out=process.argv[2],report={status:'running',checks:[],realModelCalls:0,originalWrites:0,nativeApplied:0};let store;
try{
 const initial=JSON.parse(gunzipSync(await fs.readFile(out+'/initial.json.gz')));
 const bytes=await fs.readFile('build/ticket-23-slice-249-three-goals-20261111/known-r208.json.gz'),state=JSON.parse(gunzipSync(bytes)).state;
 const {dataset}=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()})});
 const runtime=createOfficialCurrentProductMatchRuntimeV1({state:initial.state,dataset}),engine=createStarcraftTmgAuthoritativeEngine({rulesRuntime:runtime}),codec=createStarcraftTmgPrivatePayloadCodec(),roomId='s249-historical-ranged-room-boundary';
 const open=()=>{store=createSqliteStarcraftTmgRoomStore({filename:out+'/room-boundary-v2.sqlite',privatePayloadCodec:codec});return createStarcraftTmgRoomRuntime({authorityEngine:engine,roomStore:store,checkpointInterval:1});};
 let room=open();const created=await room.createRoom({roomId,gameId:'starcraft-tmg',surfaceMode:'agent_agent_development',initialStateAuthority:{...initial.matchBinding,source:'server_factory',state,receiptHash:hash({scope:'isolated-ranged-engineering',state})},serverSeatPlan:['player1','player2'].map(seatKey=>({seatKey,label:seatKey,roleMode:'supervisor',principalType:'human'}))});assert(created.ok);
 const seatToken=created.credentials[state.activeSideKey].seatToken;
 const current=await store.loadRoom(roomId),legal=await room.legalSpace({roomId,seatToken});assert(legal.ok);
 const action=legal.legalSpace.finiteActions.find(c=>c.action.actionType==='pass');assert(action,'expired ranged sequence must not hide phase pass');
 const binding={roomId,seatToken,expectedMatchBindingHash:current.envelope.matchBindingHash,expectedLegalSpaceHash:legal.legalSpace.legalSpaceHash,expectedStateRevision:current.stateRevision,expectedStateHash:current.envelope.stateHash};
 const preview=await room.previewAction({...binding,proposal:{kind:'finite',actionKey:action.actionKey}});assert(preview.ok,JSON.stringify(preview));
 const confirmed=await room.confirmPreview({roomId,seatToken,previewId:preview.preview.previewId,previewToken:preview.preview.previewToken,previewContentHash:preview.preview.previewSeal.contentHash});assert(confirmed.ok,confirmed.reason);
 const lease=await room.claimControl({roomId,seatToken,sessionId:'isolated-engineering'});assert(lease.ok);
 const applied=await room.applyAction({...binding,previewId:preview.preview.previewId,confirmationId:confirmed.confirmation.confirmationId,leaseId:lease.controlLease.leaseId,leaseFence:lease.controlLease.leaseFence,idempotencyKey:'one-engineering-pass'});assert(applied.ok,JSON.stringify(applied));report.nativeApplied=1;
 const after=await store.loadRoom(roomId);assert(after.envelope.state.players[state.activeSideKey].passedPhases.assault);
 report.checks.push('Outer Room LegalSpace -> finite Preview -> Confirm -> Apply accepts non-ranged successor from authentic old r208 state');
 store.close();room=open();assert.equal((await store.loadRoom(roomId)).envelope.stateHash,after.envelope.stateHash);
 // This fixture tests the affected dispatch/persistence boundary, not the
 // historical dependency registry. That separate replay check previously
 // lacked the original factory's frozen artifacts; do not claim it passed.
 report.historicalDependencyReplay='not covered by this isolated fixture';
 assert.deepEqual(await fs.readFile('build/ticket-23-slice-249-three-goals-20261111/known-r208.json.gz'),bytes);
 report.checks.push('SQLite cold state agrees; original source unchanged');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{store?.close();await fs.writeFile(out+'/room-boundary-result-v2.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
