import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgRefereeCrypto,hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createTicket20AgentAgentDemoFixtureV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import {createStarcraftTmgPlayerViewTrajectoryCompilerV1} from '../packages/training-data/player-view-trajectory-v1.mjs';
import {createStarcraftTmgLiveMatchEvolutionExportV1} from '../packages/training-data/live-match-evolution-export-v1.mjs';
import {createStarcraftTmgTrainingExportRuntimeV1} from '../packages/training-data/training-export-v1.mjs';
import {createDiskTrainingStepStore,verifyBoundedTrainingJson} from '../packages/training-data/bounded-training-artifacts-v1.mjs';
const [roomPath,environmentPath,outdir]=process.argv.slice(2),read=p=>fs.readFile(p,'utf8').then(JSON.parse),bytesHash=s=>createHash('sha256').update(s).digest('hex');
const report={status:'running',checks:[],modelCalls:0,originalRoomWrites:0,trainingTruth:false,startedAt:new Date().toISOString()};
const save=()=>fs.writeFile(outdir+'/engineering-result.json',JSON.stringify(report,null,2));
const stage=async name=>{report.stage=name;report.memory=process.memoryUsage();await save();console.log(JSON.stringify({stage:name,heap:report.memory.heapUsed}));};
let original,roomStore;
try{
const priv=await read(roomPath+'/runner-private.json'),env=await read(environmentPath),snap=await read(roomPath+'/decision-pregame-snapshot.json'),runId=path.basename(roomPath),roomId=priv.roomId;
original=new DatabaseSync(roomPath+'/room.sqlite',{readOnly:true});
const source=original.prepare('SELECT * FROM sc_rooms WHERE room_id=?').get(roomId),sourceHash=bytesHash(source.aggregate_cipher);
const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:'ticket23-slice248-room-store-'+runId,trustLevel:'development_persistent'});
const memory=new DatabaseSync(':memory:');roomStore=createSqliteStarcraftTmgRoomStore({database:memory,privatePayloadCodec:codec});
const put=(table,row)=>{const keys=Object.keys(row);memory.prepare('INSERT INTO '+table+' ('+keys.join(',')+') VALUES ('+keys.map(()=>'?').join(',')+')').run(...keys.map(k=>row[k]));};put('sc_rooms',source);
for(const table of ['sc_private_journal','sc_public_journal','sc_seat_recovery','sc_idempotency','sc_checkpoints'])for(const row of original.prepare('SELECT * FROM '+table+' WHERE room_id=?'+(table==='sc_checkpoints'?' ORDER BY state_revision DESC LIMIT 1':'')).iterate(roomId))put(table,row);
await stage('original_loaded_readonly');
const refereeCrypto=createStarcraftTmgRefereeCrypto({privateKey:priv.refereePrivateKeyPem,publicKey:priv.refereePublicKeyPem,hmacSecret:priv.refereeHmacSecret,keyId:'ticket23-slice248-referee-'+runId,trustLevel:'development_persistent'});
const fixture=await createTicket20AgentAgentDemoFixtureV1({root:env.fixtureRoot,roomId,roomProfile:'standard_2000_live',currentProductRuntimeVariant:priv.currentProductRuntimeVariant,mapConfiguration:priv.mapConfiguration,standard2000Recipes:{...priv.referenceArmyRecipes,player1:snap.recipe},roomStore,refereeCrypto,resumeRoom:true,resumeCredentials:priv.resumeCredentials,attachBot:false,autoDrive:false,enableSpatialPreexecution:true});
const bundle=await roomStore.loadReplayBundle(roomId), restored=fixture.authorityEngine.replay({initialEnvelope:bundle.initialEnvelope,checkpoint:bundle.latestCheckpoint,journal:[]});assert(restored.ok);
const suffix={...bundle,initialEnvelope:restored.envelope,privateJournal:bundle.privateJournal.filter(e=>e.payload.type==='accepted_transition'&&e.payload.payload.receipt.preStateRevision>=restored.envelope.stateRevision)};
assert.equal(suffix.privateJournal.length,2);report.scope={initialRevision:restored.envelope.stateRevision,terminalRevision:source.state_revision,actualReceipts:suffix.privateJournal.length};
const ports={authorityEngine:fixture.authorityEngine,roomStore:{loadReplayBundle:async()=>suffix,loadRoom:roomStore.loadRoom}};
let old=await fs.readFile(outdir+'/player-view-trajectory.before.mjs','utf8');old=old.replace(/from\s*(["'])(\.[^"']+)\1/g,(_m,q,spec)=>'from '+q+pathToFileURL(path.resolve(process.cwd(),'packages/training-data',spec)).href+q);
const oldModule=await import('data:text/javascript;base64,'+Buffer.from(old).toString('base64'));const oldCompiler=oldModule.createStarcraftTmgPlayerViewTrajectoryCompilerV1(ports);
const input={roomId,episodeId:roomId+':engineering-terminal-suffix'};
const before=await oldCompiler.compile(input);await stage('old_two_receipts_compiled');
const compiler=createStarcraftTmgPlayerViewTrajectoryCompilerV1(ports),after=await compiler.compile({...input,stepStorage:createDiskTrainingStepStore(outdir+'/suffix-steps')});
assert.equal(after.contentIdentity.hash,before.contentIdentity.hash);for(let i=0;i<2;i++)assert.equal(hash(after.steps[i]),hash(before.steps[i]));assert.deepEqual(after.terminal,before.terminal);
report.checks.push('Real r424→426 old/new observations, actions, rewards, chance, terminal and canonical identity exactly equal.');await stage('real_suffix_exact_parity');
const rt=createStarcraftTmgTrainingExportRuntimeV1({trajectoryVerifier:compiler.verify});await fs.mkdir(outdir+'/formats',{recursive:true});const files=await rt.exportToDirectory(after,outdir+'/formats');
for(const [key,exportMethod,importMethod] of [['ndjson','exportNdjson','importNdjson'],['muzero','exportMuzero','importMuzero'],['rlds','exportRlds','importRlds']]){
const raw=gunzipSync(await fs.readFile(outdir+'/formats/'+files.files[key])).toString('utf8'),actual=key==='ndjson'?raw:JSON.parse(raw),expected=rt[exportMethod](before);
assert.equal(key==='ndjson'?actual.trim():hash(actual),key==='ndjson'?expected.trim():hash(expected));const imported=rt[importMethod](actual);assert.equal(imported.contentIdentity.hash,before.contentIdentity.hash);
}
report.checks.push('Actual gzip files for NDJSON/MuZero/RLDS match original serializers and pass original import validation.');await stage('three_format_product_roundtrips');
const rlds=JSON.parse(gunzipSync(await fs.readFile(outdir+'/formats/'+files.files.rlds)).toString('utf8'));rlds.steps[0].reward+=1;assert.throws(()=>rt.importRlds(rlds),/aliases disagree/);
const damaged=(await fs.readFile(outdir+'/formats/'+files.files.muzero)).subarray(0,-8);await fs.writeFile(outdir+'/truncated.json.gz',damaged);await assert.rejects(()=>verifyBoundedTrainingJson(outdir+'/truncated.json.gz',rt.exportMuzero(before),'records'));
report.checks.push('Changed learner alias and truncated file rejected.');await stage('corruption_rejected');
await fixture.orchestrator.start();const current=await fixture.orchestrator.read();const liveInput={...input,experimentCell:current.experimentCell,reviewContext:{scalePoints:2000,modelSnapshotsBySeat:{player1:'deepseek-flash',player2:'deepseek-flash'},promptPackSnapshotsBySeat:{player1:'selfplay_agent_prompt',player2:'selfplay_agent_prompt'}},artifactDirectory:outdir+'/product',requireTerminal:true};
const runtime=createStarcraftTmgLiveMatchEvolutionExportV1(ports);const final=await runtime.compileToDirectory(liveInput);assert(final.summary.formats.ndjson&&final.summary.formats.muzero&&final.summary.formats.rlds);assert.equal(final.summary.postgameReviewDecisionCount,2);
await stage('actual_product_export_successor');
const cold=createStarcraftTmgLiveMatchEvolutionExportV1({...ports,authorityEngine:{...fixture.authorityEngine,replay:()=>{throw Error('COLD_MUST_NOT_REPEAT_REPLAY');}}});const resumed=await cold.compileToDirectory(liveInput);assert.equal(resumed.summary.trajectoryHash,final.summary.trajectoryHash);
report.checks.push('Public compileToDirectory reaches review/summary, cold restoration reuses trajectory without Native replay.');assert.equal(bytesHash(original.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(roomId).aggregate_cipher),sourceHash);
report.originalAggregateHash=sourceHash;report.status='passed';
}catch(e){report.status='failed';report.error={code:e.code,message:e.message,stack:e.stack};}
finally{original?.close();roomStore?.close?.();report.finishedAt=new Date().toISOString();await save();console.log(JSON.stringify({status:report.status,error:report.error}));process.exit(report.status==='passed'?0:1);}
