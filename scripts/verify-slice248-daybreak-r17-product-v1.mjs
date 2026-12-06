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
 assert.equal(sourceRow.state_revision,17);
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

 const request={scope:record.scope,roomProjection,legalSpace,spatialObservation,spatialActionSpace,planState:{plan:choice.currentPlan},retryApproved:true};
 const finalAttempt=choice.attemptKeys.at(-1);
 const selected=selectStarcraftTmgPlannerLocalReplayAttemptV1(choice,request,{onlyValid:true,eligibleAlreadyRevalidatedAttemptKeys:[finalAttempt]});
 assert(selected,'Original paid Planner choice must be consumed by the current product normalizer');
 const paid=choice.attempts[finalAttempt].safeOutput;
 const canonical='sc-domain-8690c038f03cf9d86f2ac0ca6230a1152ea24e39d2f9a5a35652b5b6a3a59a81';
 const projected=projectStarcraftTmgSubmittedPlanningV1(paid,request);
 assert.equal(projected.recommendedCandidateId,canonical);assert.equal(projected.plannerGoalContract.candidateId,canonical);
 assert.deepEqual(paid,choice.attempts[finalAttempt].safeOutput);
 // Negative cases protect choice ownership: no valid-length substitutions,
 // no unknown IDs, no uncorroborated or ambiguous spelling repairs.
 const checkUnchanged=(raw,space=spatialActionSpace)=>assert.equal(projectStarcraftTmgSubmittedPlanningV1(raw,{...request,spatialActionSpace:space}).recommendedCandidateId,raw.recommendedCandidateId);
 checkUnchanged({...paid,recommendedCandidateId:'sc-domain-'+ 'f'.repeat(64)});
 checkUnchanged({...paid,candidateComparisons:paid.candidateComparisons.filter(x=>x.candidateId!==canonical)});
 const stale={...spatialActionSpace,parameterDomains:spatialActionSpace.parameterDomains.filter(x=>x.domainId!==canonical)};
 checkUnchanged(paid,stale);
 const more=paid.recommendedCandidateId+'a';checkUnchanged({...paid,recommendedCandidateId:more});
 const digits=paid.recommendedCandidateId.slice('sc-domain-'.length),other='sc-domain-'+digits.slice(0,-1);
 checkUnchanged({...paid,candidateComparisons:[...paid.candidateComparisons,{candidateId:other,evaluation:'ambiguous'}]}, {...spatialActionSpace,parameterDomains:[...spatialActionSpace.parameterDomains,{...spatialActionSpace.parameterDomains.find(x=>x.domainId===canonical),domainId:other}]});
 report.checks.push('Paid reply resolves uniquely; same goal binding; valid-length wrong, uncorroborated, stale, two-edit and ambiguous candidates remain unchanged/rejected.');
 await stage('paid_planner_binding_accepted');
 const store=createInMemoryStarcraftTmgLiveDecisionStoreV1();assert((await store.commit(record.scope.scopeKey,null,record)).ok);
 let savedPrompt=null,queryEntry=null;
 const oldAttempts=structuredClone(choice.attempts),oldUsage=structuredClone(record.usage);
 const providerSupervisor={readState:async()=>({ok:true}),sendTurn:async()=>{
  report.injectedProviderCalls=(report.injectedProviderCalls||0)+1;
  const node=savedPrompt.nodes.find(n=>n.nodeId==='agent-stage');report.nextRole=node?.content;
  await fs.writeFile(out.replace('.json','-successor-prompt.json'),JSON.stringify(savedPrompt),{mode:0o600});
  return {ok:false,reason:'ENGINEERING_SUCCESSOR_BOUNDARY',issue:{code:'ENGINEERING_SUCCESSOR_BOUNDARY',severity:'Medium'}};
 }};
 const opts={store,providerInteractionMode:record.providerInteractionMode,profileCandidates:[record.selectedProfile],providerSupervisor,
 promptArtifactStore:{put:({artifact})=>{savedPrompt=artifact;return {ok:true,bytes:Buffer.byteLength(JSON.stringify(artifact)),ref:{id:'engineering-daybreak',hash:artifact.promptArtifactHash}};},release:()=>{}},
 profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},
 spatialQueryPort:{query:async input=>{report.newQueries++;queryEntry=await store.load(record.scope.scopeKey);report.queryKinds??=[];report.queryKinds.push(input.query?.kind||input.kind); const result=await fixture.spatialRuntime.query(input);report.toolResults??=[];report.toolResults.push(result);await save();return result;}}};
 const port=createStarcraftTmgLiveFlashDecisionPortV1(opts);
 const decision=await port.decide(request);report.decision={ok:decision.ok,reason:decision.reason};
 const updated=await store.load(record.scope.scopeKey),next=updated.decisions[key];
 await fs.writeFile(out.replace('.json','-checkpoint.json'),JSON.stringify(updated),{mode:0o600});
 assert(queryEntry,'Product must reach actual formation query without requesting Planner to recopy ID');
 const accepted=queryEntry.decisions[key].plannerResult;assert.equal(accepted.recommendedCandidateId,canonical);assert.equal(accepted.candidateReferenceRepair.canonicalCandidateId,canonical);
 assert.equal(report.injectedProviderCalls,1,'Only successor Provider boundary may be reached');
 assert.equal(updated.usage.estimatedCostCnyMicros,oldUsage.estimatedCostCnyMicros);assert.equal(updated.usage.totalUnits,oldUsage.totalUnits);
 for(const [id,attempt] of Object.entries(oldAttempts)){assert.deepEqual(next.attempts[id].safeOutput,attempt.safeOutput);assert.deepEqual(next.attempts[id].usage,attempt.usage);}
 report.checks.push('Real decide consumed paid Planner reply and reached native formation query/successor request; old replies and fees unchanged.');
 const coldStore=createInMemoryStarcraftTmgLiveDecisionStoreV1();assert((await coldStore.commit(record.scope.scopeKey,null,JSON.parse(JSON.stringify(updated)))).ok);
 const cold=createStarcraftTmgLiveFlashDecisionPortV1({...opts,store:coldStore,providerSupervisor:{...providerSupervisor,sendTurn:async()=>{throw Error('COLD_REPLAY_MUST_NOT_CALL_PROVIDER');}},spatialQueryPort:{query:async()=>{throw Error('COLD_REPLAY_MUST_NOT_REPEAT_QUERY');}}});
 const coldDecision=await cold.decide({...request,retryApproved:false});assert.equal(coldDecision.ok,false);report.coldReason=coldDecision.reason;
 assert.equal(hash(original.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(roomId).aggregate_cipher),sourceHash);assert.equal(hash(liveDb.prepare('SELECT record_json FROM sc_live_decision_records WHERE scope_key=?').get(liveRow.scope_key).record_json),liveHash);
 report.checks.push('Cold recovery waits at successor without repeating paid normalization/query; original room/paid store unchanged.');report.status='passed';
}catch(e){report.status='failed';report.error={code:e.code,message:e.message,stack:e.stack?.split('\n').slice(0,5).join('\n')};}
finally{original?.close();liveDb?.close();roomStore?.close?.();await save();console.log(JSON.stringify(report));process.exit(report.status==='passed'?0:1);}
