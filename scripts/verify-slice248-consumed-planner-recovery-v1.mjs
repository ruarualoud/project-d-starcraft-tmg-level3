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

const [mode,roomPath,fixtureRoot,out]=process.argv.slice(2);
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const hash=s=>createHash('sha256').update(s).digest('hex');
const decode=async file=>JSON.parse(gunzipSync(await fs.readFile(file)).toString());
const before=await decode(out+'/before-transport-record.json.gz');
const after=await decode(out+'/after-host-replay-record.json.gz');
const key=Object.keys(before.decisions)[0];
const remaining=process.argv.includes('--remaining');
const report=remaining?await read(out+'/green-result.json'):{mode,status:'running',checks:[],externalModelCalls:0,newNativeActions:0};
report.status='running';delete report.error;
const save=()=>fs.writeFile(out+'/'+mode+'-result.json',JSON.stringify(report,null,2));
let request,store;
try {
 if(mode==='red' && !await fs.access(out+'/product-input.json.gz').then(()=>true,()=>false)) {
  const priv=await read(roomPath+'/runner-private.json'),snap=await read(roomPath+'/decision-pregame-snapshot.json');
  const id=roomPath.split('/').at(-1),source=new DatabaseSync(roomPath+'/room.sqlite',{readOnly:true});
  const row=source.prepare('SELECT * FROM sc_rooms WHERE room_id=?').get(priv.roomId);
  assert.equal(row.state_revision,24);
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

 async function run(label,record) {
  const filename=out+'/'+mode+'-'+label+'.sqlite';
  store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});
  // Import the saved revision into the isolated DB, then let the product own
  // all subsequent CAS commits. A new-record commit correctly requires r0.
  const seed=new DatabaseSync(filename);
  seed.prepare('INSERT INTO sc_live_decision_records (scope_key,revision,record_json,updated_at) VALUES (?,?,?,?)').run(record.scope.scopeKey,record.revision,JSON.stringify(record),record.updatedAt);
  seed.close();
  let sends=0,queries=0,prompt;
  const options={store,providerInteractionMode:record.providerInteractionMode,profileCandidates:[record.selectedProfile],providerSupervisor:{readState:async()=>({ok:true}),sendTurn:async()=>{sends++;return {ok:false,reason:'ENGINEERING_NEXT_PLANNER_BOUNDARY',issue:{code:'ENGINEERING_NEXT_PLANNER_BOUNDARY',severity:'Medium'}};}},promptArtifactStore:{put:({artifact})=>{prompt=artifact;return {ok:true,bytes:Buffer.byteLength(JSON.stringify(artifact)),ref:{id:'engineering-r24',hash:artifact.promptArtifactHash}}},release:()=>{}},profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},spatialQueryPort:{query:async()=>{queries++;throw Error('CONSUMED_QUERY_MUST_NOT_RUN_AGAIN')}}};
  const port=live.createStarcraftTmgLiveFlashDecisionPortV1(options);
  const result=await port.decide(request);
  const updated=await store.load(record.scope.scopeKey),next=updated.decisions[key];
  report[label]={reason:result.reason,sends,queries,status:next.status,attempts:next.attemptKeys.length,semanticCorrectionRounds:next.semanticCorrectionRounds};
  if(mode==='red'){
   assert.equal(sends,0);assert.equal(queries,0);
   assert.equal(next.status,'provider_output_invalid');
   assert.equal(next.semanticCorrectionRounds,3);
   assert(next.warnings.some(x=>x.startsWith('LOCAL_PLANNER_OUTPUT_REVALIDATION:')));
   report.checks.push('Reproduced: three already-consumed Planner replies are replayed and counted as repeated searches; no new Provider call.');
  }else{
   assert.equal(sends,1);assert.equal(queries,0);
   assert.equal(result.reason,'ENGINEERING_NEXT_PLANNER_BOUNDARY');
   for(const h of record.decisions[key].queryReceipts.map(x=>x.queryReceiptHash))assert(next.queryReceipts.some(x=>x.queryReceiptHash===h));
   for(const [id,a]of Object.entries(record.decisions[key].attempts)){assert.deepEqual(next.attempts[id].safeOutput,a.safeOutput);assert.deepEqual(next.attempts[id].usage,a.usage);}
   assert.equal(updated.usage.estimatedCostCnyMicros,record.usage.estimatedCostCnyMicros);
   assert.equal(updated.usage.totalUnits,record.usage.totalUnits);
   const body=JSON.stringify(prompt);
   for(const f of record.decisions[key].placementSearchFailures)assert(body.includes(f.candidateId));
   assert(body.includes('RULES_QUERY_NO_LEGAL_FORMATION_OPTION'));
   await fs.writeFile(out+'/'+label+'-next-prompt.json',JSON.stringify(prompt),{mode:0o600});
   if(label==='host-stop'){assert.equal(next.consumedPlannerReplayRecoveries.length,1);assert.equal(next.consumedPlannerReplayRecoveries[0].priorSemanticCorrectionRounds,3);assert.equal(next.semanticCorrectionRounds,3,'Historical total remains intact');}
   report.checks.push(label+': exact product decide reaches next Planner with original three failures; no repeated Native query, previous paid replies and fees unchanged.');
   store.close();store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});
   const loaded=await store.load(record.scope.scopeKey);assert.deepEqual(loaded,updated);
   // The injected supervisor refused before egress: retry_ready deliberately
   // permits another call. Cold persistence does not mean it needs consent.
   report[label].coldState=loaded.decisions[key].status;
   report.checks.push(label+': SQLite close/reopen preserves the exact successor, query receipts, accounting and recovery ledger.');
  }
  store.close();store=null;
 }
 if(!remaining) await run('transport',before);
 else {
  assert(report.checks.some(x=>x.startsWith('transport: exact product decide')));
  report.checks.push('transport: previous exact SQLite reopen equality passed before an incorrect fixture assertion about retry_ready; no successful prefix rerun.');
 }
 if(mode==='green'){
  await run('host-stop',after);
  const choice=after.decisions[key];
  assert.equal(live.selectStarcraftTmgPlannerLocalReplayAttemptV1(choice,request),null);
  const original=before.decisions[key],lastCompleted=original.attemptKeys.at(-2);
  assert.equal(live.selectStarcraftTmgPlannerLocalReplayAttemptV1(original,request,{eligibleAlreadyRevalidatedAttemptKeys:[lastCompleted],onlyValid:true}),lastCompleted,'Explicit solver-version recovery still admits its named paid intention');
  const modelRepeat=structuredClone(choice),last=modelRepeat.attemptKeys.at(-1);modelRepeat.attempts[last].status='completed';
  assert.equal(live.planStarcraftTmgConsumedPlannerReplayRecoveryV1(modelRepeat,{retryApproved:true}),null,'A new model reply is not a Host replay exemption');
  assert.equal(live.planStarcraftTmgConsumedPlannerReplayRecoveryV1(choice,{retryApproved:false}),null);
  const mixed=structuredClone(choice);mixed.semanticCorrectionFeedbackHistory.push({stage:'planning',correction:'REAL_FACT_ERROR'});
  assert.equal(live.planStarcraftTmgConsumedPlannerReplayRecoveryV1(mixed,{retryApproved:true}),null,'Other errors are not waived');
  report.checks.push('Explicit version-scoped paid replay retained; real new model repeats, mixed failures, and unapproved recovery remain excluded.');
 }
 report.status=mode==='red'?'reproduced':'passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,5).join('\n')};}
finally{store?.close();await save();console.log(JSON.stringify(report));}
process.exit(report.status==='failed'?1:0);
