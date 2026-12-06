// Concrete r336 bug: the mandatory charge has no legal route, while the old
// coarse target-disk proof returns unknown. This gate never writes the source.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgRefereeCrypto} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createTicket20AgentAgentDemoFixtureV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import {evaluateOfficialChargeBoundedRegionProofV1 as evaluate} from '../packages/rule-atoms/official-charge-bounded-region-proof-v1.mjs';
import {evaluateOfficialChargeCompositeCrossSectionProofV1 as composite} from '../packages/rule-atoms/official-charge-composite-cross-section-proof-v1.mjs';
import {inspectOfficialSelectedRosterChargePathEvidenceV1} from '../packages/product-composition/official-selected-roster-melee-action-runtime-v1.mjs';
import {createStarcraftTmgPlayerSpatialObservationV1} from '../packages/online-agent-session/player-spatial-observation-v1.mjs';

const [source,configFile,out]=process.argv.slice(2),read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const hash=s=>createHash('sha256').update(s).digest('hex');
const resume=process.argv.includes('--resume');
const report=resume?await read(out+'/result.json'):{status:'running',checks:[],realModelCalls:0,originalRoomWrites:0,newNativeActions:0};
report.status='running';delete report.error;
let original,db,roomStore;
await fs.mkdir(out,{recursive:true,mode:0o700});
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2),{mode:0o600});
const stage=async s=>{report.stage=s;await save();console.log(JSON.stringify({stage:s}));};
try {
  const state=await read(out+'/../state.json');
  if(!resume){
  const previous=(await import(pathToFileURL(out+'/../previous-composite-proof.mjs'))).evaluateOfficialChargeCompositeCrossSectionProofV1;
  assert.equal(previous(state).allLegalChargePathsExcluded,false);
  assert.deepEqual(composite(state),previous(state));
  const began=performance.now(),proof=evaluate(state);report.proof=proof;
  report.proofMs=performance.now()-began;
  assert.equal(proof.allLegalChargePathsExcluded,true);
  assert.equal(proof.targetCertificates.length,12);
  assert(proof.cover.endpointCellBounds.every(c=>c.lowerBoundMilliInches>9002));
  const open=structuredClone(state);open.board.terrain=[];
  for(const p of open.pieces)if(p.id!==open.pendingAction.pieceId&&p.id!==open.pendingAction.chargePlan.targets[0].unitId)p.isOnField=false;
  assert.equal(evaluate(open).allLegalChargePathsExcluded,false);
  const portal=structuredClone(state);portal.board.accessPoints=[{id:'diagnostic-alternate-route'}];
  assert.equal(evaluate(portal).allLegalChargePathsExcluded,false);
  const short=structuredClone(state);short.pendingAction.maxDistanceMilliInches=1000;
  assert.equal(previous(short).allLegalChargePathsExcluded,true);
  assert.deepEqual(composite(short),previous(short));
  report.checks.push('Actual old unknown reproduced; new complete region certificate; open/alternate-route rejection; previous composite positive/unknown outputs unchanged.');
  // Pre-roll asks about the BEST possible roll, not the current five. Do not
  // silently tell Planner that a roll of six also fails.
  report.preDeclaration=inspectOfficialSelectedRosterChargePathEvidenceV1(state,state.pendingAction.chargePlan);
  assert.equal(report.preDeclaration.maximumDistanceMilliInches,10000);
  await stage('proof_and_counterexamples_passed');
  }else assert(report.checks.length>0,'SAVED_PROOF_GATE_REQUIRED');
  const priv=await read(source+'/runner-private.json'),cfg=await read(configFile),snap=await read(source+'/decision-pregame-snapshot.json');
  const runId=source.split('/').at(-1),roomId=priv.roomId;
  original=new DatabaseSync(source+'/room.sqlite',{readOnly:true});
  const row=original.prepare('SELECT * FROM sc_rooms WHERE room_id=?').get(roomId);
  assert.equal(row.state_revision,336);const beforeCipherHash=hash(row.aggregate_cipher);
  const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,
    keyId:'ticket23-slice248-room-store-'+runId,trustLevel:'development_persistent'});
  db=new DatabaseSync(out+'/room.sqlite');roomStore=createSqliteStarcraftTmgRoomStore({database:db,privatePayloadCodec:codec});
  const put=(table,row)=>{const keys=Object.keys(row);db.prepare('INSERT INTO '+table+' ('+keys.join(',')+') VALUES ('+keys.map(()=>'?').join(',')+')').run(...keys.map(k=>row[k]));};
  if(!db.prepare('SELECT room_id FROM sc_rooms WHERE room_id=?').get(roomId)){
  put('sc_rooms',row);
  for(const table of ['sc_private_journal','sc_public_journal','sc_seat_recovery','sc_idempotency','sc_checkpoints'])
    for(const r of original.prepare('SELECT * FROM '+table+' WHERE room_id=?'+(table==='sc_checkpoints'?' ORDER BY state_revision DESC LIMIT 1':'')).iterate(roomId))put(table,r);
  }
  const refereeCrypto=createStarcraftTmgRefereeCrypto({privateKey:priv.refereePrivateKeyPem,publicKey:priv.refereePublicKeyPem,
    hmacSecret:priv.refereeHmacSecret,keyId:'ticket23-slice248-referee-'+runId,trustLevel:'development_persistent'});
  const fixture=await createTicket20AgentAgentDemoFixtureV1({root:cfg.fixtureRoot,roomId,roomProfile:'standard_2000_live',
    currentProductRuntimeVariant:priv.currentProductRuntimeVariant,mapConfiguration:priv.mapConfiguration,
    standard2000Recipes:{...priv.referenceArmyRecipes,player1:snap.recipe},roomStore,refereeCrypto,
    resumeRoom:true,resumeCredentials:priv.resumeCredentials,attachBot:false,autoDrive:false,enableSpatialPreexecution:true});
  const room=fixture.roomRuntime,scope={roomId,seatToken:priv.resumeCredentials.human.seatToken};
  const before=await roomStore.loadRoom(roomId);assert.deepEqual(before.envelope.state,state);
  const observed=await room.readRoom(scope);assert(observed.ok,observed.reason);
  const legal=await room.legalSpace(scope);assert(legal.ok,legal.reason);
  const domain=legal.legalSpace.parameterDomains.find(d=>d.actionType==='resolve_charge');
  assert.deepEqual(domain.parameterSchema.outcome,['failure']);
  const spatialObservation=createStarcraftTmgPlayerSpatialObservationV1({roomProjection:observed.projection,legalSpace:legal.legalSpace});
  const old=await read(out+'/../decision-record.json');
  const args={...old.latestPlacementSearchHandoff.computationalArguments,domainId:domain.domainId};
  const query=await fixture.player1SceneQuery.query({roomProjection:observed.projection,legalSpace:legal.legalSpace,spatialObservation,
    request:{queryKind:'space.solve_formation',arguments:args}});
  await fs.writeFile(out+'/query.json',JSON.stringify(query,null,2),{mode:0o600});
  assert.equal(query.status,'exact',query.reason);
  const choices=query.result.formationOptions;assert(choices?.length>0);
  const choice=choices[0];report.formationOption=choice;
  const parameters=choice.canonicalParameters;
  assert.equal(parameters?.outcome,'failure');
  const preview=await room.previewAction({...scope,proposal:{kind:'parameterized',domainId:domain.domainId,parameters}});
  assert(preview.ok,preview.reason);
  const confirmation=await room.confirmPreview({...scope,previewId:preview.preview.previewId,
    previewToken:preview.preview.previewToken,previewContentHash:preview.preview.previewSeal.contentHash});
  assert(confirmation.ok,confirmation.reason);
  const lease=await room.claimControl({...scope,sessionId:'r336-region-proof-gate'});assert(lease.ok,lease.reason);
  await stage('room_query_preview_confirm_passed');
  const applied=await room.applyAction({...scope,previewId:preview.preview.previewId,confirmationId:confirmation.confirmation.confirmationId,
    leaseId:lease.controlLease.leaseId,leaseFence:lease.controlLease.leaseFence,expectedStateRevision:336,idempotencyKey:'r336-region-proof'});
  assert(applied.ok,applied.reason);report.newNativeActions=1;
  const after=await roomStore.loadRoom(roomId);
  assert.equal(after.stateRevision,337);assert.equal(after.envelope.state.pendingAction,undefined);
  for(const p of state.pieces){const next=after.envelope.state.pieces.find(n=>n.id===p.id);assert.deepEqual(next.models,p.models);}
  const replay=await room.replayRoom(scope);assert(replay.ok,replay.reason);assert(replay.matchesCurrent);
  report.postStateHash=after.envelope.stateHash;report.events=applied.receipt.events;
  report.checks.push('Actual Room LegalSpace → shared formation query → Preview/Confirm/Apply → r337 and Replay; all model positions and original roll preserved.');
  await stage('native_successor_saved');
  roomStore.close();roomStore=null;
  db=new DatabaseSync(out+'/room.sqlite');roomStore=createSqliteStarcraftTmgRoomStore({database:db,privatePayloadCodec:codec});
  const cold=await roomStore.loadRoom(roomId);assert.equal(cold.stateRevision,337);assert.equal(cold.envelope.stateHash,report.postStateHash);
  assert.equal(hash(original.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(roomId).aggregate_cipher),beforeCipherHash);
  report.checks.push('Native SQLite cold recovery retains successor; original r336 aggregate is byte-identical.');
  report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,6)};}
finally{original?.close();roomStore?.close();await save();console.log(JSON.stringify({status:report.status,stage:report.stage,checks:report.checks,error:report.error,proofMs:report.proofMs}));process.exitCode=report.status==='passed'?0:1;}
