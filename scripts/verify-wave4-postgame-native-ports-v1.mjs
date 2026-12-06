import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';import {DatabaseSync} from 'node:sqlite';import {generateKeyPairSync,randomBytes} from 'node:crypto';
import {createStarcraftTmgPrivatePayloadCodec,createInMemoryStarcraftTmgRoomStore} from '../packages/room-store/room-store-v1.mjs';
import {createStarcraftTmgAuthoritativeEngine} from '../packages/authoritative-engine/transition-v1.mjs';
import {createStarcraftTmgRoomRuntime} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {bindOfficialReleaseRulesRuntimeV2} from '../packages/source-data/official-release-context-v2.mjs';
import {candidateRoomRecipe} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {publishWave4DualAuthoredSimulation} from './support/wave4-dual-authored-simulation-release.mjs';
import {createWave4NativeRoomPreludePortV1} from './support/wave4-native-room-prelude-v1.mjs';
import {normalizeWave4OfflineNativeRandomnessV1,declareWave4OfflineInitialAuthorityV1,createWave4OfflineNativeRefereeCryptoV1} from './support/wave4-offline-native-randomness-v1.mjs';
import {POSTGAME_PAIRED_RNG_V1} from '../packages/strategy-skills/postgame-paired-randomness-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored'),restart=path.join(base,'restarts/r0-official-zone-20261203'),watch=path.join(restart,'watch');
assert.equal(process.argv.length,2,'F7_PORT_REGRESSION_NO_PROVIDER_ARGUMENTS');
const json=async file=>JSON.parse(await fs.readFile(file,'utf8')),launch=await json(path.join(restart,'launch.public.json')),secret=await json(path.join(launch.roomDirectory,'host.private.json')),opening=await json(path.join(launch.roomDirectory,'opening.public.json'));
const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeKey,keyId:launch.roomId+'-store'}),db=new DatabaseSync(path.join(launch.roomDirectory,'room.sqlite'),{readOnly:true});let initial,receipt;
try{initial=codec.decode(db.prepare('SELECT initial_envelope_cipher FROM sc_rooms WHERE room_id=?').get(launch.roomId).initial_envelope_cipher,'room:'+launch.roomId+':initial-envelope');
 receipt=db.prepare('SELECT sequence,payload_cipher FROM sc_private_journal WHERE room_id=? ORDER BY sequence').all(launch.roomId).map(row=>codec.decode(row.payload_cipher,'room:'+launch.roomId+':private:'+row.sequence)).find(row=>row.type==='accepted_transition').payload.receipt;
}finally{db.close();}
assert.equal(initial.stateRevision,0);assert.equal(receipt.preStateRevision,0);assert.equal(receipt.postStateRevision,1);assert.equal(receipt.chanceReveal,null);
const recipes={};for(const seat of ['player1','player2']){const snap=await json(path.join(base,'workspace/decision-product-journeys',opening.identity.seats[seat].workflowId,'acceptance.json.published/snapshot.json'));recipes[seat]=candidateRoomRecipe(snap.candidateInput);}
const release=await publishWave4DualAuthoredSimulation({root,directory:path.join(base,'rule-hotfix-candidates/official-zone-v1/release')});
try{
 assert.equal(release.manifest.manifestHash,initial.matchBinding.releaseBinding.manifestHash);const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
 const targetId='authored-'+hash({scope:'offline_native_port_regression',source:launch.roomId}).slice(0,40);
 const authority=context.resources.roomFactory.create({roomId:targetId,recipes,mapConfiguration:opening.identity.mapConfiguration,releaseContext:context,serverSeatPlan:['player1','player2'].map(seatKey=>({seatKey,label:seatKey,roleMode:'player',principalType:'human'}))});context.resources.roomFactory.verifyAuthority(authority);
 assert.equal(hash(authority.state),initial.stateHash);assert.strictEqual(declareWave4OfflineInitialAuthorityV1(authority,null),authority);assert.equal(createWave4OfflineNativeRefereeCryptoV1({}),null);
 const makeRuntime=()=>bindOfficialReleaseRulesRuntimeV2({context,runtime:context.resources.rulesRuntime.create({state:initial.state})});
 const sourceEngine=createStarcraftTmgAuthoritativeEngine({rulesRuntime:makeRuntime(),cryptoOptions:{privateKey:secret.privateKey,hmacSecret:secret.hmacSecret,keyId:launch.roomId+'-referee',trustLevel:'development_persistent'}});
 const b=initial.matchBinding;assert.equal(sourceEngine.createMatchBinding({roomId:launch.roomId,matchId:b.matchId,gameId:b.gameId,dataVersion:authority.dataVersion,dependencies:authority.dependencies,rulesDisplay:authority.rulesDisplay,rngSchemeId:b.rngSchemeId}).bindingHash,b.bindingHash);
 // This fresh engine has never seen a checkpoint or a verified prefix.
 const verified=sourceEngine.replay({initialEnvelope:initial,journal:[receipt]});assert.equal(verified.ok,true,verified.reason);assert.equal(verified.appliedCount,1);assert.equal(verified.checkpointStateRevision,0);assert.equal(verified.envelope.stateHash,receipt.postStateHash);
 const tampered=structuredClone(receipt);tampered.eventsHash='0'.repeat(64);assert.equal(sourceEngine.replay({initialEnvelope:initial,journal:[tampered]}).ok,false);
 const source={schemaVersion:'wave4_native_nonchance_prelude_v1',initialStateHash:initial.stateHash,sourceStateHash:receipt.postStateHash,runtimeHash:b.rulesRuntimeBinding.runtimeHash,steps:[{receipt,proposal:receipt.proposal}]};
 const identity={preludeHash:hash(source),sourceStateHash:source.sourceStateHash},randomness={scope:'postgame_paired_branches',scheme:POSTGAME_PAIRED_RNG_V1,seed:'native-port-regression-20261203'};
 assert.throws(()=>normalizeWave4OfflineNativeRandomnessV1({...randomness,scope:'current_match_bot_seats'}),/DECLARATION_INVALID/);
 const makeSecret=()=>{const pair=generateKeyPairSync('ed25519');return{roomId:targetId,privateKey:pair.privateKey.export({type:'pkcs8',format:'pem'}),hmacSecret:randomBytes(32).toString('base64url'),postgameRandomness:randomness};};
 const keyA=makeSecret(),keyB={...makeSecret(),roomId:'authored-'+hash('independent-native-test-room-b').slice(0,40)},a=createWave4OfflineNativeRefereeCryptoV1(keyA),other=createWave4OfflineNativeRefereeCryptoV1(keyB),basis={rngSchemeId:POSTGAME_PAIRED_RNG_V1,stateRevision:9,counter:2,faces:6,roomId:'independent-a'};
 const sealA=a.seal(basis,'chance_outcome'),basisB={...basis,roomId:'independent-b'},sealB=other.seal(basisB,'chance_outcome');assert.equal(sealA.mac,sealB.mac);assert.equal(a.verifySeal(basis,sealA,'chance_outcome'),true);assert.equal(other.verifySeal(basisB,sealB,'chance_outcome'),true);assert.equal(other.verifySeal(basisB,sealA,'chance_outcome'),false);
 const signature=a.sign({probe:'native_signature'},'probe');assert.equal(a.verify({probe:'native_signature'},signature,'probe'),true);assert.equal(other.verify({probe:'native_signature'},signature,'probe'),false);
 const declared=declareWave4OfflineInitialAuthorityV1(authority,randomness);assert.equal(declared.rngSchemeId,POSTGAME_PAIRED_RNG_V1);assert.deepEqual(declared.state,authority.state);
 const targetEngine=createStarcraftTmgAuthoritativeEngine({rulesRuntime:makeRuntime(),refereeCrypto:a}),store=createInMemoryStarcraftTmgRoomStore(),room=createStarcraftTmgRoomRuntime({authorityEngine:targetEngine,roomStore:store});
 const created=await room.createRoom({roomId:targetId,matchId:targetId,initialStateAuthority:declared,serverSeatPlan:declared.serverSeatPlan});assert.equal(created.ok,true,created.reason);
 assert.notEqual(created.matchBinding.bindingHash,b.bindingHash);assert.equal(created.matchBinding.rulesRuntimeBinding.runtimeHash,b.rulesRuntimeBinding.runtimeHash);
 const args={native:{engine:targetEngine,store,room},roomId:targetId,credentials:created.credentials,identity};const verifySource=async()=>({ok:true,fromRevisionZero:true,stateHash:verified.envelope.stateHash,runtimeHash:b.rulesRuntimeBinding.runtimeHash});
 const run=createWave4NativeRoomPreludePortV1({source,verifySource,sourceUnchanged:async()=>true});
 await assert.rejects(run({...args,identity:{...identity,preludeHash:'0'.repeat(64)}}),/IDENTITY_MISMATCH/);
 await assert.rejects(createWave4NativeRoomPreludePortV1({source,verifySource:async()=>({ok:false}),sourceUnchanged:async()=>true})(args),/SOURCE_NATIVE_REPLAY_REQUIRED/);
 await assert.rejects(createWave4NativeRoomPreludePortV1({source,verifySource,sourceUnchanged:async()=>false})(args),/SOURCE_CHANGED/);assert.equal((await store.loadRoom(targetId)).stateRevision,0);
 const result=await run(args);assert.equal(result.nativeOnly,true);assert.equal(result.bothSeatsReplayed,true);assert.equal(result.stateRevision,1);assert.equal(result.stateHash,receipt.postStateHash);
 const journal=(await store.readJournal(targetId,'public',0)).filter(row=>row.payload.type==='accepted_transition');assert.equal(journal.length,1);const accepted=journal[0].payload.payload;assert.notEqual(accepted.journalHash,receipt.journalHash);assert.notEqual(accepted.roomId,receipt.roomId);assert.equal(accepted.postStateHash,receipt.postStateHash);assert.deepEqual(accepted.action,receipt.action);
 await assert.rejects(run(args),/INITIAL_NATIVE_CONTEXT_CHANGED/);
 const report={schemaVersion:'wave4_postgame_native_port_regression_v1',passed:true,sourceRoomId:launch.roomId,targetRoomId:targetId,sourcePrefixOnly:{fromRevision:0,toRevision:1,freshEngine:true,noCheckpoint:true,stateHash:receipt.postStateHash,signedReceiptTamperRejected:true},newRoom:{differentBinding:true,differentSigningKey:true,ownNativeSignedReceipt:true,exactActionAndPostState:true,bothSeatsReplay:true},pairedRandomness:{sameChanceMacDifferentRoomIdentity:true,signaturesRemainIndependent:true,invalidScopeRejected:true,legacyNoOptInUnchanged:true,chanceTransitionExecuted:false},rejectedBeforeApply:['wrong_identity','unverified_source','changed_source'],repeatedPrefixRejected:true,modelCalls:0,providerCalls:0,sourceRoomWrites:0,formalF7Executed:false,trainingTruth:false};
 await atomicWrite(path.join(watch,'f7-native-port-regression.public.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{release.close();}
