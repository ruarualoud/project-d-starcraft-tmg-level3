import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgRefereeCrypto} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createTicket20AgentAgentDemoFixtureV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import {gunzipSync} from 'node:zlib';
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
 assert.equal(sourceRow.state_revision,419);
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
 const key='choice-b4e2464f957ddc24684159095ae0dbe5a1f6d614904fde416e366954da2aed2e',choice=record.decisions[key];assert(choice);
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
 const store=createInMemoryStarcraftTmgLiveDecisionStoreV1();assert((await store.commit(record.scope.scopeKey,null,record)).ok);
 let savedPrompt=null;
 const oldAttempts=structuredClone(choice.attempts),oldUsage=structuredClone(record.usage);
 const originalOutput=Object.values(choice.attempts).findLast(a=>a.stage==='action').safeOutput;
 const corrected=structuredClone(originalOutput);
 corrected.selection.parametersJson=JSON.stringify({casualtyModelIds:[4,6,8].map(i=>'player2-swarmling-model-'+i)});
 corrected.selection.publicReason='Engineering injection: select three permitted non-engaged models and preserve all contact models.';
 corrected.selectedReason=corrected.selection.publicReason;
 const providerSupervisor={readState:async()=>({ok:true}),sendTurn:async()=>{
   report.injectedProviderCalls=(report.injectedProviderCalls||0)+1;
   assert.equal(report.injectedProviderCalls,1,'Only the original Action correction may be requested');
   const text=JSON.stringify(savedPrompt);
   assert(text.includes('casualty_removal_order_invalid'),'Correction must state the actual order violation');
   assert(text.includes('parameters.casualtyModelIds[0]'),'Correction must identify the bad prefix');
   const stageNode=savedPrompt.nodes.find(n=>n.nodeId==='agent-stage');
   assert.equal(stageNode.content.stage,'action');
   await fs.writeFile(out.replace('.json','-correction-prompt.json'),JSON.stringify(savedPrompt),{mode:0o600});
   return {ok:true,output:corrected,usageReceipt:{inputUnits:0,outputUnits:0,totalUnits:0},providerEvidence:{reportedModel:record.selectedProfile.model}};
 }};
 const opts={store,providerInteractionMode:record.providerInteractionMode,profileCandidates:[record.selectedProfile],providerSupervisor,
 promptArtifactStore:{put:({artifact})=>{savedPrompt=artifact;return {ok:true,bytes:Buffer.byteLength(JSON.stringify(artifact)),ref:{id:'engineering-casualty',hash:artifact.promptArtifactHash}};},release:()=>{}},
 profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},
 spatialQueryPort:{query:async input=>{report.newQueries++;const result=await fixture.spatialRuntime.query(input);report.toolResults??=[];report.toolResults.push(result);return result;}}};
 const port=createStarcraftTmgLiveFlashDecisionPortV1(opts);
 const request={scope:record.scope,roomProjection,legalSpace,spatialObservation,spatialActionSpace,planState:{plan:choice.currentPlan},retryApproved:true};
 const decision=await port.decide(request);
 await fs.writeFile(out.replace('.json','-decision.json'),JSON.stringify(decision,null,2));
 const updated=await store.load(record.scope.scopeKey);
 await fs.writeFile(out.replace('.json','-checkpoint.json'),JSON.stringify(updated),{mode:0o600});
 assert(decision.ok,decision.reason);assert.equal(decision.choiceKey,key);assert.equal(report.injectedProviderCalls,1);
 assert.equal(updated.decisions[key].status,'completed');assert.deepEqual(updated.decisions[key].plannerResult,choice.plannerResult);
 assert.equal(updated.usage.estimatedCostCnyMicros,oldUsage.estimatedCostCnyMicros);assert.equal(updated.usage.totalUnits,oldUsage.totalUnits);
 for(const [id,attempt] of Object.entries(oldAttempts)) {
   assert.deepEqual(updated.decisions[key].attempts[id].safeOutput,attempt.safeOutput);
   assert.deepEqual(updated.decisions[key].attempts[id].usage,attempt.usage);
 }
 const recoveries=updated.decisions[key].parameterRecoveryHistory;
 assert.deepEqual(recoveries[0],choice.parameterRecoveryHistory[0]);
 assert.equal(recoveries.at(-1).action,'repair_same_choice');
 report.checks.push('Original paid reply locally revalidated; native order feedback causes exactly one same-choice Action correction, unchanged Planner/paid outputs/fees, then a complete decision.');
 await stage('original_failure_corrected_by_product');
 const cold=createStarcraftTmgLiveFlashDecisionPortV1({...opts,providerSupervisor:{readState:providerSupervisor.readState,sendTurn:async()=>{throw Error('COLD_REPLAY_MUST_NOT_CALL_PROVIDER');}}});
 const coldDecision=await cold.decide({...request,retryApproved:false});assert(coldDecision.ok,coldDecision.reason);assert.equal(coldDecision.idempotentReplay,true);
 report.checks.push('Cold LiveDecision replays the completed choice without a second Provider call.');
 const binding={roomId,seatToken,expectedMatchBindingHash:choice.authority.matchBindingHash,expectedLegalSpaceHash:legalSpace.legalSpaceHash,expectedStateRevision:419,expectedStateHash:choice.authority.stateHash};
 const preview=await room.previewAction({...binding,proposal:decision.proposal,candidateId:decision.candidateId});assert(preview.ok,preview.reason);
 const confirmed=await room.confirmPreview({roomId,seatToken,previewId:preview.preview.previewId,previewToken:preview.preview.previewToken,previewContentHash:preview.preview.previewSeal.contentHash});assert(confirmed.ok,confirmed.reason);
 const control=await room.claimControl({roomId,seatToken,sessionId:'r419-paid-action-isolated-proof'});assert(control.ok,control.reason);
 const applied=await room.applyAction({...binding,previewId:preview.preview.previewId,confirmationId:confirmed.confirmation.confirmationId,leaseId:control.controlLease.leaseId,leaseFence:control.controlLease.leaseFence,idempotencyKey:'r419-isolated-paid-action'});assert(applied.ok,applied.reason);
 const after=await roomStore.loadRoom(roomId);assert.equal(after.stateRevision,420);report.after={stateRevision:after.stateRevision,stateHash:after.envelope.stateHash,phase:after.envelope.state.phase};
 report.checks.push('Same Room preview → confirm → apply reaches r420 in memory; original room is not advanced.');
 const replay=await room.replayRoom({roomId,seatToken});assert(replay.ok,replay.reason);assert.equal(replay.matchesCurrent,true);
 report.replay={matchesCurrent:replay.matchesCurrent,tail:replay.replayedTailReceiptCount};
 const coldStore=createSqliteStarcraftTmgRoomStore({database:memoryDb,privatePayloadCodec:codec});
 const coldAggregate=await coldStore.loadRoom(roomId);assert.equal(coldAggregate.stateRevision,420);assert.equal(coldAggregate.envelope.stateHash,after.envelope.stateHash);
 report.checks.push('Actual signed Room replay and fresh store read both match the applied r420.');
 assert.equal(hash(original.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(roomId).aggregate_cipher),sourceHash);assert.equal(hash(liveDb.prepare('SELECT record_json FROM sc_live_decision_records WHERE scope_key=?').get(liveRow.scope_key).record_json),liveHash);
 report.checks.push('Original authority and paid decision rows remain byte-identical.');report.status='passed';
}catch(e){report.status='failed';report.error={code:e.code,message:e.message,stack:e.stack?.split('\n').slice(0,5).join('\n')};}
finally{original?.close();liveDb?.close();roomStore?.close?.();await save();console.log(JSON.stringify(report));process.exit(report.status==='passed'?0:1);}
