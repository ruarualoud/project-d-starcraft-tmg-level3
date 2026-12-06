import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {createHash} from 'node:crypto';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';import {createStarcraftTmgRefereeCrypto} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createTicket20AgentAgentDemoFixtureV1,createTicket20DeterministicSkillGuidedDecisionPortV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';import {projectCompletedAgentDriveResultV1 as project,advanceCompletedDriveProgressV1 as advance} from '../packages/online-agent-session/completed-drive-progress-v1.mjs';
const [roomPath,envPath,out]=process.argv.slice(2),read=p=>fs.readFile(p,'utf8').then(JSON.parse),sha=x=>createHash('sha256').update(x).digest('hex');
const report={status:'running',modelCalls:0,originalRoomWrites:0,fixtureAgent:'existing deterministic product agent; engineering only, no strategy evidence',checks:[]};const save=()=>fs.writeFile(out,JSON.stringify(report,null,2));let source,mem,store,fixture;
try{const priv=await read(roomPath+'/runner-private.json'),env=await read(envPath),snap=await read(roomPath+'/decision-pregame-snapshot.json');const runId=roomPath.split('/').at(-1),roomId=priv.roomId;
 source=new DatabaseSync(roomPath+'/room.sqlite',{readOnly:true});const row=source.prepare('SELECT * FROM sc_rooms WHERE room_id=?').get(roomId),beforeHash=sha(row.aggregate_cipher);assert.equal(row.state_revision,388);
 mem=new DatabaseSync(':memory:');const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:'ticket23-slice248-room-store-'+runId,trustLevel:'development_persistent'});store=createSqliteStarcraftTmgRoomStore({database:mem,privatePayloadCodec:codec});
 const put=(table,r)=>{const cols=Object.keys(r);mem.prepare('INSERT INTO '+table+' ('+cols.join(',')+') VALUES ('+cols.map(()=>'?').join(',')+')').run(...cols.map(k=>r[k]));};put('sc_rooms',row);
 report.copiedRows={};for(const table of ['sc_private_journal','sc_public_journal','sc_seat_recovery','sc_idempotency','sc_checkpoints']){let count=0;const sql='SELECT * FROM '+table+' WHERE room_id=?'+(table==='sc_checkpoints'?' ORDER BY state_revision DESC LIMIT 1':'');for(const r of source.prepare(sql).iterate(roomId)){put(table,r);count++;}report.copiedRows[table]=count;}
 report.stage='native_room_and_replay_dependencies_loaded_in_memory';await save();
 const refereeCrypto=createStarcraftTmgRefereeCrypto({privateKey:priv.refereePrivateKeyPem,publicKey:priv.refereePublicKeyPem,hmacSecret:priv.refereeHmacSecret,keyId:'ticket23-slice248-referee-'+runId,trustLevel:'development_persistent'});
 const injectedPort={async decide(request){
  const base=createTicket20DeterministicSkillGuidedDecisionPortV1(fixture.routedSkillRefsBySeat[request.scope.seatKey]);
  const domain=request.spatialActionSpace.parameterDomains.find(d=>d.parameterSchema?.casualtySelectionHash?.enum?.length);
  if(!domain)return base.decide(request);
  const selection=domain.parameterSchema.casualtySelectionHash.enum[0];
  report.injectedLegalCasualtyChoice={domainId:domain.domainId,selection,source:'actual Native parameterSchema enum; explicit engineering choice only'};
  return base.decide({...request,spatialActionSpace:{...request.spatialActionSpace,finiteActions:[{candidateId:domain.domainId,action:{actionType:domain.actionType,sideKey:domain.sideKey,pieceId:domain.pieceId},proposal:{kind:'parameterized',domainId:domain.domainId,parameters:{casualtySelectionHash:selection}}}]}});
 }};
 fixture=await createTicket20AgentAgentDemoFixtureV1({root:env.fixtureRoot,roomId,roomProfile:'standard_2000_live',currentProductRuntimeVariant:priv.currentProductRuntimeVariant,mapConfiguration:priv.mapConfiguration,standard2000Recipes:{...priv.referenceArmyRecipes,player1:snap.recipe},roomStore:store,refereeCrypto,resumeRoom:true,resumeCredentials:priv.resumeCredentials,attachBot:false,autoDrive:false,player1DecisionPort:injectedPort,botDecisionPort:injectedPort});
 const started=await fixture.orchestrator.start();let prior={stateRevision:388,actionCount:started.appliedActionCount,noProgressCompletions:0};
 report.steps=[];
 for(let turn=0;turn<2;turn++){
  const requestedAt=new Date().toISOString();const result=await fixture.orchestrator[turn===0?'run':'resume']({maxAdditionalActions:1,pauseAfterAppliedActions:1});const completedAt=new Date().toISOString();const aggregate=await store.loadRoom(roomId);
  const current={stateRevision:aggregate.stateRevision,actionCount:result.appliedActionCount,driveJob:{jobId:'engineering-'+turn,status:'completed',requestedAt,completedAt,result:project(result),failure:null}};
  report.steps.push({revision:aggregate.stateRevision,status:result.status,appliedActionCount:result.appliedActionCount,pauseReceipt:current.driveJob.result.pauseReceipt,failureAccounting:result.failureAccounting});report.stage='product_action_'+(turn+1);await save();
  assert.equal(result.status,'paused');assert.equal(aggregate.stateRevision,prior.stateRevision+1);assert.equal(result.appliedActionCount,prior.actionCount+1);
  const next=advance(prior,current);assert.equal(next.halt,undefined);prior=next;
 }
 report.checks.push('Actual product Orchestrator + Hosted bot + Native Room apply two successive actions across typed checkpoint; outer continuation classifier permits the successor');
 assert.equal(sha(source.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(roomId).aggregate_cipher),beforeHash);report.checks.push('Original r388 and its complete source journal unchanged; no Provider or disk Room copy');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,5).join('\n')};}
finally{source?.close();store?.close?.();await save();console.log(JSON.stringify(report));process.exit(report.status==='passed'?0:1);}
