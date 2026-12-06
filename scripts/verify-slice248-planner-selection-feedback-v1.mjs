import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgRefereeCrypto} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createTicket20AgentAgentDemoFixtureV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import * as live from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgPlayerSpatialObservationV1} from '../packages/online-agent-session/player-spatial-observation-v1.mjs';
const [roomPath,configFile,out]=process.argv.slice(2);
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=s=>createHash('sha256').update(s).digest('hex');
const decode=async f=>JSON.parse(gunzipSync(await fs.readFile(f)));
const before=await decode(out+'/original-record.json.gz'),key=Object.keys(before.decisions)[0],old=before.decisions[key];
const fixtureRoot=(await read(configFile)).fixtureRoot;
const report={status:'running',realModelCalls:0,originalRoomWrites:0,checks:[]};let request,store;
try{
 if(!await fs.access(out+'/product-input.json.gz').then(()=>true,()=>false)){
  const priv=await read(roomPath+'/runner-private.json'),snap=await read(roomPath+'/decision-pregame-snapshot.json');
  const id=roomPath.split('/').at(-1),source=new DatabaseSync(roomPath+'/room.sqlite',{readOnly:true});
  const row=source.prepare('SELECT * FROM sc_rooms WHERE room_id=?').get(priv.roomId);
  assert.equal(row.state_revision,328);
  report.originalRoomHash=hash(row.aggregate_cipher);
  const db=new DatabaseSync(':memory:');
  const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:'ticket23-slice248-room-store-'+id,trustLevel:'development_persistent'});
  const roomStore=createSqliteStarcraftTmgRoomStore({database:db,privatePayloadCodec:codec});
  const put=(table,row)=>{const cols=Object.keys(row);db.prepare('INSERT INTO '+table+' ('+cols.join(',')+') VALUES ('+cols.map(()=>'?').join(',')+')').run(...cols.map(k=>row[k]));};
  put('sc_rooms',row);
  for(const table of ['sc_private_journal','sc_public_journal','sc_seat_recovery','sc_idempotency','sc_checkpoints'])for(const r of source.prepare('SELECT * FROM '+table+' WHERE room_id=?'+(table==='sc_checkpoints'?' ORDER BY state_revision DESC LIMIT 1':'')).iterate(priv.roomId))put(table,r);
  const refereeCrypto=createStarcraftTmgRefereeCrypto({privateKey:priv.refereePrivateKeyPem,publicKey:priv.refereePublicKeyPem,hmacSecret:priv.refereeHmacSecret,keyId:'ticket23-slice248-referee-'+id,trustLevel:'development_persistent'});
  const fixture=await createTicket20AgentAgentDemoFixtureV1({root:fixtureRoot,roomId:priv.roomId,roomProfile:'standard_2000_live',currentProductRuntimeVariant:priv.currentProductRuntimeVariant,mapConfiguration:priv.mapConfiguration,standard2000Recipes:{...priv.referenceArmyRecipes,player1:snap.recipe},roomStore,refereeCrypto,resumeRoom:true,resumeCredentials:priv.resumeCredentials,attachBot:false,autoDrive:false,enableSpatialPreexecution:true});
  const auth={roomId:priv.roomId,seatToken:priv.resumeCredentials.bot.seatToken};
  const observed=await fixture.roomRuntime.readRoom(auth),legal=await fixture.roomRuntime.legalSpace(auth);
  assert(observed.ok);assert(legal.ok);
  const roomProjection=observed.projection,legalSpace=legal.legalSpace;
  const spatialObservation=createStarcraftTmgPlayerSpatialObservationV1({roomProjection,legalSpace});
  const spatialActionSpace=fixture.spatialRuntime.actionSpace({roomProjection,legalSpace,spatialObservation});
  assert.equal(spatialActionSpace.actionSpaceHash,before.decisions[key].authority.spatialActionSpaceHash);
  assert.equal(legalSpace.legalSpaceHash,before.decisions[key].authority.legalSpaceHash);
  request={scope:before.scope,roomProjection,legalSpace,spatialObservation,spatialActionSpace,planState:{plan:before.decisions[key].currentPlan},retryApproved:true};
  await fs.writeFile(out+'/product-input.json.gz',gzipSync(JSON.stringify(request)),{mode:0o600});
  assert.equal(hash(source.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(priv.roomId).aggregate_cipher),report.originalRoomHash);
  source.close();roomStore.close();
 }else request=await decode(out+'/product-input.json.gz');
 const filename=out+'/product.sqlite';store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});
 const db=new DatabaseSync(filename);db.prepare('INSERT INTO sc_live_decision_records(scope_key,revision,record_json,updated_at) VALUES(?,?,?,?)').run(before.scope.scopeKey,before.revision,JSON.stringify(before),before.updatedAt);db.close();
 let sends=0,queries=0,prompt;
 const port=live.createStarcraftTmgLiveFlashDecisionPortV1({store,providerInteractionMode:before.providerInteractionMode,profileCandidates:[before.selectedProfile],
 providerSupervisor:{readState:async()=>({ok:true}),sendTurn:async()=>{sends++;return {ok:false,reason:'ENGINEERING_STOP_BEFORE_EGRESS',issue:{code:'ENGINEERING_STOP_BEFORE_EGRESS',severity:'Medium'}};}},
 promptArtifactStore:{put:({artifact})=>{prompt=artifact;return {ok:true,bytes:Buffer.byteLength(JSON.stringify(artifact)),ref:{id:'missing-selection-proof',hash:artifact.promptArtifactHash}};},release:()=>{}},
 profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},spatialQueryPort:{query:async()=>{queries++;throw Error('UNEXPECTED_REQUERY')}}});
 const result=await port.decide(request),saved=await store.load(before.scope.scopeKey),choice=saved.decisions[key];
 await fs.writeFile(out+'/boundary.json',JSON.stringify({reason:result.reason,sends,queries,stage:choice.stage,status:choice.status,repair:choice.promptRepairHistory,feedback:choice.semanticCorrectionFeedbackHistory.at(-1)},null,2));
 assert.equal(sends,1);assert.equal(queries,0);assert.equal(result.reason,'ENGINEERING_STOP_BEFORE_EGRESS');assert.equal(choice.plannerResult,null);
 assert.equal(choice.semanticCorrectionRounds,old.semanticCorrectionRounds);assert.equal(choice.queryRounds,old.queryRounds);assert.deepEqual(choice.queryReceipts,old.queryReceipts);
 for(const [id,a]of Object.entries(old.attempts)){assert.deepEqual(choice.attempts[id].safeOutput,a.safeOutput);assert.deepEqual(choice.attempts[id].usage,a.usage);}
 assert.equal(saved.usage.estimatedCostCnyMicros,before.usage.estimatedCostCnyMicros);assert.equal(saved.usage.totalUnits,before.usage.totalUnits);
 const repair=choice.promptRepairHistory.at(-1);assert.equal(repair.maximumNewSemanticCorrections,1);assert.equal(repair.semanticCorrectionBaseline,3);
 assert.equal(choice.semanticCorrectionFeedbackHistory.at(-1).correction.split(':')[0],'PLANNER_CANDIDATE_SELECTION_REQUIRED');
 assert(JSON.stringify(prompt).includes('planning.recommendedCandidateId'));assert(JSON.stringify(prompt).includes('candidateComparisons lists alternatives'));
 await fs.writeFile(out+'/next-prompt.json',JSON.stringify(prompt),{mode:0o600});
 store.close();store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});assert.deepEqual(await store.load(before.scope.scopeKey),saved);
 report.status='passed';report.checks.push('Real paid partial Planner -> explicit missing recommendedCandidateId feedback -> one product Provider boundary; no guessed action or repeated query.','Original paid outputs, query receipts, correction counters and costs unchanged; one new correction limit; SQLite cold state identical.');
}catch(e){report.status='failed';report.error=e.stack;}
finally{store?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
