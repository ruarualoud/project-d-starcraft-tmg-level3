import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgRefereeCrypto} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createTicket20AgentAgentDemoFixtureV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import {gunzipSync} from 'node:zlib';
import {createInMemoryStarcraftTmgLiveDecisionStoreV1,createStarcraftTmgLiveFlashDecisionPortV1,selectStarcraftTmgPlannerLocalReplayAttemptV1,projectStarcraftTmgSubmittedPlanningV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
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
 assert.equal(sourceRow.state_revision,429);
 liveDb=new DatabaseSync(roomPath+'/seats/player2/provider/live-decisions.sqlite',{readOnly:true});
 const liveRow=liveDb.prepare('SELECT * FROM sc_live_decision_records').get(),liveHash=hash(liveRow.record_json),record=(()=>{
  const wrap=JSON.parse(liveRow.record_json), bytes=Buffer.from(wrap.payload,'base64'), header=bytes.subarray(0,10), positions=[];
  for(let i=0;(i=bytes.indexOf(header,i))!==-1;i+=10)positions.push(i);
  // Store writes each choice as one independent gzip member; keep only the
  // current original choice plus original session/usage. Do not inflate history.
  const prefix=gunzipSync(bytes.subarray(0,positions[1])).toString('utf8');
  const tail=gunzipSync(bytes.subarray(positions.at(-1))).toString('utf8');
  const last=gunzipSync(bytes.subarray(positions.at(-2),positions.at(-1))).toString('utf8');
  return JSON.parse(prefix+last+tail);
 })();
 const key=Object.keys(record.decisions).at(-1),choice=record.decisions[key];assert(choice);
 const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:'ticket23-slice248-room-store-'+runId,trustLevel:'development_persistent'});
 memoryDb=new DatabaseSync(':memory:');roomStore=createSqliteStarcraftTmgRoomStore({database:memoryDb,privatePayloadCodec:codec});
 const cols=Object.keys(sourceRow);memoryDb.prepare('INSERT INTO sc_rooms ('+cols.join(',')+') VALUES ('+cols.map(()=>'?').join(',')+')').run(...cols.map(k=>sourceRow[k]));
 const put=(table,row)=>{const keys=Object.keys(row);memoryDb.prepare('INSERT INTO '+table+' ('+keys.join(',')+') VALUES ('+keys.map(()=>'?').join(',')+')').run(...keys.map(k=>row[k]));};
 for(const table of ['sc_private_journal','sc_public_journal','sc_seat_recovery','sc_idempotency','sc_checkpoints']) {
   const sql='SELECT * FROM '+table+' WHERE room_id=?'+(table==='sc_checkpoints'?' ORDER BY state_revision DESC LIMIT 1':'');
   for(const row of original.prepare(sql).iterate(roomId))put(table,row);
 }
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

 const request=choice.placementSearchFailures[0];
 const query=process.argv.includes('--remaining')
   ? await read(out.replace('.json','-query.json'))
   : await fixture.spatialRuntime.query({roomProjection,legalSpace,spatialObservation,request:{queryKind:request.queryKind,arguments:request.arguments}});
 report.newQueries=process.argv.includes('--remaining')?0:1;await fs.writeFile(out.replace('.json','-query.json'),JSON.stringify(query));
 assert.equal(query.status,'exact',query.reason);
 const option=query.result.formationOptions[0];assert(option.completeFormationPlacementChecked);
 const binding={roomId,seatToken,expectedMatchBindingHash:choice.authority.matchBindingHash,expectedLegalSpaceHash:legalSpace.legalSpaceHash,expectedStateRevision:429,expectedStateHash:choice.authority.stateHash};
 const preview=await room.previewAction({...binding,proposal:{kind:'parameterized',domainId:request.arguments.domainId,parameters:option.canonicalParameters}});assert(preview.ok,preview.reason);
 const confirmed=await room.confirmPreview({roomId,seatToken,previewId:preview.preview.previewId,previewToken:preview.preview.previewToken,previewContentHash:preview.preview.previewSeal.contentHash});assert(confirmed.ok,confirmed.reason);
 const control=await room.claimControl({roomId,seatToken,sessionId:'r429-contour-proof'});assert(control.ok,control.reason);
 const beforePending=(await roomStore.loadRoom(roomId)).envelope.state.pendingAction;
 const applied=await room.applyAction({...binding,previewId:preview.preview.previewId,confirmationId:confirmed.confirmation.confirmationId,leaseId:control.controlLease.leaseId,leaseFence:control.controlLease.leaseFence,idempotencyKey:'r429-contour-proof'});assert(applied.ok,applied.reason);
 const after=await roomStore.loadRoom(roomId);report.after={revision:after.stateRevision,stateHash:after.envelope.stateHash,parameters:option.canonicalParameters,pendingAction:after.envelope.state.pendingAction};await save();
 assert.equal(after.stateRevision,430);assert.notDeepEqual(after.envelope.state.pendingAction,beforePending);
 report.checks.push('Original paid tactical intent → actual spatial query → Native instantiated option → Room preview/confirm/apply → r430; charge resolution advances to the Native successor.');
 const replay=await room.replayRoom({roomId,seatToken});assert(replay.ok&&replay.matchesCurrent);
 report.checks.push('Isolated successor replay equals actual Native state; original room and paid store remain unchanged.');
 assert.equal(hash(original.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(roomId).aggregate_cipher),sourceHash);assert.equal(hash(liveDb.prepare('SELECT record_json FROM sc_live_decision_records WHERE scope_key=?').get(liveRow.scope_key).record_json),liveHash);
 report.status='passed';

}catch(e){report.status='failed';report.error={code:e.code,message:e.message,stack:e.stack?.split('\n').slice(0,5).join('\n')};}
finally{original?.close();liveDb?.close();roomStore?.close?.();await save();console.log(JSON.stringify({status:report.status,stage:report.stage,checks:report.checks,error:report.error,newQueries:report.newQueries,nextRole:report.nextRole}));process.exit(report.status==='passed'?0:1);}
