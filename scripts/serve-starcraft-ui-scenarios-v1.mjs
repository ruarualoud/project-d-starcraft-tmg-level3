// Isolated UI acceptance: mock the starting situation, never the Rules result.
// No Provider, no writes to source rooms, no promotion into battle/Wiki data.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { createStarcraftTmgPrivatePayloadCodec } from '../packages/room-store/room-store-v1.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createStarcraftTmgLevel3HttpAdapter } from '../packages/http-adapter/handler-v1.mjs';
import { createTicket20HumanAgentDemoFixtureV1 } from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import { createRosterWorkspaceServerV1 } from './serve-ticket-27-slice-271-roster-workspace-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [sourceDirectory,outputDirectory]=process.argv.slice(2).map(x=>path.resolve(x));
if(!sourceDirectory||!outputDirectory||sourceDirectory===outputDirectory)throw new Error('separate source/output required');
await mkdir(outputDirectory,{recursive:true,mode:0o700});
const owner=JSON.parse(await readFile(path.join(sourceDirectory,'room.private.json'),'utf8'));
const config=JSON.parse(await readFile(path.join(root,'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json'),'utf8'));
const db=new DatabaseSync(path.join(sourceDirectory,'room.sqlite'),{readOnly:true});
const cipher=db.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(owner.roomId).aggregate_cipher;
db.close();
const original=createStarcraftTmgPrivatePayloadCodec({key:owner.storeKey,keyId:JSON.parse(cipher).keyId})
  .decode(cipher,`room:${owner.roomId}:aggregate`);
const fixture=await createTicket20HumanAgentDemoFixtureV1({root:config.fixtureRoot,
  roomId:'ui-scenario-factory-'+Date.now(),roomProfile:'standard_2000_live',
  standard2000Recipes:owner.recipes,mapConfiguration:owner.mapConfiguration,
  armySpendPolicy:'rules_legal_unspent_lost',currentProductRuntimeVariant:'singleton_identity_v6',
  attachBot:false,autoDrive:false,issueHumanRecovery:false,
  physicalCustodyBySide:{player1:'digital_only',player2:'digital_only',shared:'digital_only'}});
const state=structuredClone(original.envelope.state);
if(state.round!==1)throw new Error('this acceptance scenario requires an R1 source');
// Explicit mocked preconditions only. Scoring, refresh, initiative and next-round
// supply are subsequently executed by the installed Native runtime through UI.
state.phase='cleanup';state.stage='ui_acceptance_cleanup';
state.activeSideKey=state.firstPlayerSideKey;
delete state.selectedRosterActivationWindow;
for(const piece of state.pieces)if(piece.isOnField)piece.activatedPhases={movement:true,assault:true,combat:true};
const card=state.cardResources.player1[0];
card.resource=0;card.currentResource=0;card.readiness='exhausted';card.face='down';card.usedThisRound=true;
state.uiAcceptance={scenario:'r1_cleanup_to_r2',sourceRoomId:owner.roomId,
  sourceRevision:original.stateRevision,mockedFields:['phase','stage','activeSideKey','activation flags','one exhausted card'],
  actualBattleHistory:false,eligibleForTraining:false};
state.trainingTruth=false;state.eligibleForTraining=false;
const initial={...structuredClone(fixture.initialStateAuthority),state,receiptHash:hash({scenario:state.uiAcceptance,state})};
const roomId='ui-scenario-r1-cleanup-'+Date.now();
const created=await fixture.roomRuntime.createRoom({roomId,title:'隔离网页验收 · 回合末→下一回合（非实战）',
  surfaceMode:'human_vs_human',initialStateAuthority:initial,
  serverSeatPlan:[{label:'human',seatKey:'player1',roleMode:'player',principalType:'human'},
    {label:'other',seatKey:'player2',roleMode:'player',principalType:'human'}]});
if(!created.ok)throw new Error(created.reason);
const adapter=createStarcraftTmgLevel3HttpAdapter({roomRuntime:fixture.roomRuntime,assetRoot:root});
const server=await createRosterWorkspaceServerV1({root,fixtureRoot:config.fixtureRoot,
  dataDirectory:outputDirectory,lazyWorkspace:true,webRoot:path.join(root,'apps/starcraft-tmg-expo/dist-product'),
  port:0,productHandler:request=>request.pathname.startsWith('/starcraft-tmg-level3/api/v1')
    ||request.pathname.startsWith('/starcraft-tmg-level3/assets/v1/character/')?adapter.handle(request):null});
const access={};
for(const [label,credential] of Object.entries(created.credentials)){
  const recovery=await fixture.roomRuntime.issueSeatRecovery({roomId,seatToken:credential.seatToken});
  if(!recovery.ok)throw new Error(recovery.reason);
  access[label]={...credential,url:server.origin+'/room/'+roomId+'#recovery='+encodeURIComponent(recovery.recovery.recoveryToken)};
}
await writeFile(path.join(outputDirectory,'access.private.json'),JSON.stringify({roomId,origin:server.origin,access})+'\n',{mode:0o600});
await writeFile(path.join(outputDirectory,'scenario.json'),JSON.stringify({roomId,origin:server.origin,
  sourceRoomId:owner.roomId,sourceRevision:original.stateRevision,sourceStateHash:original.envelope.stateHash,
  initialStateHash:hash(state),mocked:state.uiAcceptance.mockedFields,round:state.round,phase:state.phase,
  firstPlayerSideKey:state.firstPlayerSideKey,initialScores:state.scores,initialSupply:state.officialRoundSupplyState,
  exhaustedCard:card.id,modelCalls:0,sourceRoomWrites:0,trainingTruth:false,actualBattleHistory:false},null,2));
console.log(JSON.stringify({roomId,origin:server.origin,pid:process.pid,modelCalls:0,sourceRoomWrites:0}));
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>void server.close().then(()=>fixture.botRuntime.close()).finally(()=>process.exit(0)));
