import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgRefereeCrypto} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createTicket20AgentAgentDemoFixtureV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import {decodeStarcraftTmgLiveDecisionRecordV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createInMemoryStarcraftTmgLiveDecisionStoreV1,createStarcraftTmgLiveFlashDecisionPortV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createStarcraftTmgPlayerSpatialObservationV1} from '../packages/online-agent-session/player-spatial-observation-v1.mjs';
const [roomPath,environmentPath,out]=process.argv.slice(2),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=s=>createHash('sha256').update(s).digest('hex');
const report={status:'running',checks:[],modelCalls:0,newQueries:0,originalRoomWrites:0,trainingTruth:false};
const save=()=>fs.writeFile(out,JSON.stringify(report,null,2));
const stage=async name=>{report.stage=name;await save();console.log(JSON.stringify({stage:name}));};
let original,liveDb,memoryDb,roomStore;
try{
 const priv=await read(roomPath+'/runner-private.json'),env=await read(environmentPath),snap=await read(roomPath+'/decision-pregame-snapshot.json');
 const runId=roomPath.split('/').at(-1),roomId=priv.roomId;
 original=new DatabaseSync(roomPath+'/room.sqlite',{readOnly:true});
 const sourceRow=original.prepare('SELECT * FROM sc_rooms WHERE room_id=?').get(roomId),sourceHash=hash(sourceRow.aggregate_cipher);
 assert.equal(sourceRow.state_revision,387);
 liveDb=new DatabaseSync(roomPath+'/seats/player2/provider/live-decisions.sqlite',{readOnly:true});
 const liveRow=liveDb.prepare('SELECT * FROM sc_live_decision_records').get(),liveHash=hash(liveRow.record_json),record=decodeStarcraftTmgLiveDecisionRecordV1(liveRow.record_json);
 const key='choice-b8ef1960dee7a98c875a644d6a8dea3ee4ab8e001684e4f8f6a3fcbde71e69d4',choice=record.decisions[key];assert(choice);
 const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:'ticket23-slice248-room-store-'+runId,trustLevel:'development_persistent'});
 memoryDb=new DatabaseSync(':memory:');roomStore=createSqliteStarcraftTmgRoomStore({database:memoryDb,privatePayloadCodec:codec});
 const cols=Object.keys(sourceRow);memoryDb.prepare('INSERT INTO sc_rooms ('+cols.join(',')+') VALUES ('+cols.map(()=>'?').join(',')+')').run(...cols.map(k=>sourceRow[k]));
 await stage('original_current_snapshot_loaded_in_memory');
 const refereeCrypto=createStarcraftTmgRefereeCrypto({privateKey:priv.refereePrivateKeyPem,publicKey:priv.refereePublicKeyPem,hmacSecret:priv.refereeHmacSecret,keyId:'ticket23-slice248-referee-'+runId,trustLevel:'development_persistent'});
 const fixture=await createTicket20AgentAgentDemoFixtureV1({root:env.fixtureRoot,roomId,roomProfile:'standard_2000_live',currentProductRuntimeVariant:priv.currentProductRuntimeVariant,
 mapConfiguration:priv.mapConfiguration,standard2000Recipes:{...priv.referenceArmyRecipes,player1:snap.recipe},
 roomStore,refereeCrypto,resumeRoom:true,resumeCredentials:priv.resumeCredentials,attachBot:false,autoDrive:false,enableSpatialPreexecution:true});
 const room=fixture.roomRuntime,seatToken=priv.resumeCredentials.bot.seatToken;
 const observed=await room.readRoom({roomId,seatToken});assert(observed.ok,observed.reason);
 const roomProjection=observed.projection,legal=await room.legalSpace({roomId,seatToken});assert(legal.ok,legal.reason);
 const legalSpace=legal.legalSpace,spatialObservation=createStarcraftTmgPlayerSpatialObservationV1({roomProjection,legalSpace});
 const spatialActionSpace=fixture.spatialRuntime.actionSpace({roomProjection,legalSpace,spatialObservation});
 assert.equal(legalSpace.legalSpaceHash,choice.authority.legalSpaceHash);assert.equal(spatialActionSpace.actionSpaceHash,choice.authority.spatialActionSpaceHash);
 report.checks.push('Actual Room player projection, Native LegalSpace and spatial action hash match the original paid choice.');await stage('original_authority_matched');
 const store=createInMemoryStarcraftTmgLiveDecisionStoreV1();assert((await store.commit(record.scope.scopeKey,null,record)).ok);
 const forbidden=async()=>{report.modelCalls++;throw Error('NEW_PROVIDER_CALL_FORBIDDEN');};
 const port=createStarcraftTmgLiveFlashDecisionPortV1({store,providerInteractionMode:record.providerInteractionMode,
 profileCandidates:[record.selectedProfile],providerSupervisor:{sendTurn:forbidden,readState:forbidden},promptArtifactStore:{put:forbidden,release:async()=>{}},
 profileAvailabilityPort:{check:forbidden},strategySkillPort:{resolve:forbidden},spatialQueryPort:{query:async input=>{report.newQueries++;report.rulesQueries??=[];report.rulesQueries.push({queryKind:input.request?.queryKind??input.queryKind});return fixture.spatialRuntime.query(input);}}});
 const decision=await port.decide({scope:record.scope,roomProjection,legalSpace,spatialObservation,spatialActionSpace,planState:{plan:choice.currentPlan},retryApproved:false});
 await fs.writeFile(out.replace('.json','-decision.json'),JSON.stringify(decision,null,2));const checkpointRecord=await store.load(record.scope.scopeKey);await fs.writeFile(out.replace('.json','-checkpoint.json'),JSON.stringify({scope:checkpointRecord.scope,revision:checkpointRecord.revision,usage:checkpointRecord.usage,choiceKey:key,choiceStatus:checkpointRecord.decisions[key].status,decisionFile:out.replace('.json','-decision.json')},null,2),{mode:0o600});assert(decision.ok,decision.reason);assert.equal(decision.choiceKey,key);assert.equal(report.modelCalls,0);
 const updated=await store.load(record.scope.scopeKey);assert.deepEqual(updated.usage,record.usage);assert.equal(updated.decisions[key].status,'completed');
 report.checks.push('Real decide() consumed a previously paid completed Action with zero new calls, no changed usage and the same choice identity.');await stage('paid_action_consumed');
 const binding={roomId,seatToken,expectedMatchBindingHash:choice.authority.matchBindingHash,expectedLegalSpaceHash:legalSpace.legalSpaceHash,expectedStateRevision:387,expectedStateHash:choice.authority.stateHash};
 const preview=await room.previewAction({...binding,proposal:decision.proposal,candidateId:decision.candidateId});assert(preview.ok,preview.reason);
 const confirmed=await room.confirmPreview({roomId,seatToken,previewId:preview.preview.previewId,previewToken:preview.preview.previewToken,previewContentHash:preview.preview.previewSeal.contentHash});assert(confirmed.ok,confirmed.reason);
 const control=await room.claimControl({roomId,seatToken,sessionId:'r387-paid-action-isolated-proof'});assert(control.ok,control.reason);
 const applied=await room.applyAction({...binding,previewId:preview.preview.previewId,confirmationId:confirmed.confirmation.confirmationId,leaseId:control.controlLease.leaseId,leaseFence:control.controlLease.leaseFence,idempotencyKey:'r387-isolated-paid-action'});assert(applied.ok,applied.reason);
 const after=await roomStore.loadRoom(roomId);assert.equal(after.stateRevision,388);report.after={stateRevision:after.stateRevision,stateHash:after.envelope.stateHash,phase:after.envelope.state.phase};
 report.checks.push('Same Room preview → confirm → apply reaches r388 in memory; original room is not advanced.');
 assert.equal(hash(original.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(roomId).aggregate_cipher),sourceHash);assert.equal(hash(liveDb.prepare('SELECT record_json FROM sc_live_decision_records WHERE scope_key=?').get(liveRow.scope_key).record_json),liveHash);
 report.checks.push('Original authority and paid decision rows remain byte-identical.');report.status='passed';
}catch(e){report.status='failed';report.error={code:e.code,message:e.message,stack:e.stack?.split('\n').slice(0,5).join('\n')};}
finally{original?.close();liveDb?.close();roomStore?.close?.();await save();console.log(JSON.stringify(report));process.exit(report.status==='passed'?0:1);}
