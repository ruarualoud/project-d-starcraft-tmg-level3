// Read-only, player1-scoped source capture. This does not request inference.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {projectCompanionRoomContextV1,projectCompanionRequestedContextV1,selectCompanionRoomContextSectionsV1} from '../packages/product-composition/companion-room-context-v1.mjs';
const roomId='product-21050d64-11bf-4211-8e08-635e35504035';
const output=path.resolve('build/playtest-web/character-knowledge/game-roleplay-evaluation');
const directory=path.resolve('build/playtest-web/host/rooms',roomId);
const seat=JSON.parse(await readFile(path.join(directory,'room.private.json'),'utf8')).credentials.human.seatToken;
async function get(route){
  const url=new URL(route,'http://127.0.0.1:5483');
  if(url.origin!=='http://127.0.0.1:5483')throw Error('LOOPBACK_ONLY');
  const response=await fetch(url,{headers:{authorization:'Bearer '+seat},redirect:'error',signal:AbortSignal.timeout(120000)});
  const payload=await response.json(),value=payload.result||payload;
  if(!response.ok||value.ok===false)throw Error('PLAYER1_READ_FAILED_'+response.status+'_'+String(value.reason||''));
  return value;
}
const planName=process.argv.find(value=>value.startsWith('--plan='))?.slice(7)||'plan-revision-15.frozen.json';
if(!/^plan-revision-\d+\.frozen\.json$/.test(planName))throw Error('LOCAL_FROZEN_PLAN_REQUIRED');
const prefix=planName==='plan-revision-15.frozen.json'?'':planName.replace('.frozen.json','')+'-';
const plan=JSON.parse(await readFile(path.join(output,planName),'utf8'));
const [room,workbench,provider,active]=await Promise.all([
  get('/starcraft-tmg-level3/api/v1/rooms/'+roomId),
  get('/starcraft-tmg-level3/api/v1/rooms/'+roomId+'/workbench'),
  get('/starcraft-tmg-level3/product/v1/rooms/'+roomId+'/provider-key'),
  get('/starcraft-tmg-level3/companion/api/v1/conversations/active?roomId='+roomId),
]);
const source=projectCompanionRoomContextV1(room.projection,workbench.snapshot);
const fixtureProjection=structuredClone(room.projection);
fixtureProjection.state=Object.fromEntries(Object.entries(fixtureProjection.state).filter(([key])=>key in source.state||key==='officialGameplayDataBundle'));
const gameplay=room.projection.state.officialGameplayDataBundle;
fixtureProjection.state.officialGameplayDataBundle={sourceSnapshotHash:gameplay.sourceSnapshotHash,normalizedDatasetHash:gameplay.normalizedDatasetHash,missionScoringProfile:gameplay.missionScoringProfile};
await writeFile(path.join(output,'projection-fixture.public.json'),JSON.stringify({proofSource:'authenticated_current_player1_HTTP_static_catalogue_trimmed',projection:fixtureProjection,workbench:workbench.snapshot,realProviderCalls:0,trainingTruth:false})+'\n');
if(source.viewer.seatKey!=='player1')throw Error('WRONG_PLAYER_SCOPE');
await mkdir(output,{recursive:true});
await writeFile(path.join(output,prefix+'current-source.public.json'),JSON.stringify({proofSource:'authenticated_player1_room_and_workbench_HTTP',capturedAt:new Date().toISOString(),source,realProviderCalls:0,trainingTruth:false},null,2));
const projections=[];
for(const test of plan.cases){
  const sections=selectCompanionRoomContextSectionsV1(test.question);
  if(JSON.stringify(sections)!==JSON.stringify(test.expectedSections))throw Error('PLAN_ROUTE_MISMATCH_'+test.id);
  const packet=projectCompanionRequestedContextV1(room.projection,workbench.snapshot,{sections,question:test.question});
  projections.push({caseId:test.id,requestedSections:sections,bytes:Buffer.byteLength(JSON.stringify(packet)),packet});
}
await writeFile(path.join(output,prefix+'question-contexts.public.json'),JSON.stringify({proofSource:'pure_projection_of_authenticated_current_source',projections,realProviderCalls:0,trainingTruth:false},null,2));
const readiness={provider:{configured:provider.provider.configured,persisted:provider.provider.persisted,
  usedDispatches:provider.provider.usedDispatches,maxDispatches:provider.provider.maxDispatches,remainingDispatches:provider.provider.remainingDispatches,model:provider.provider.model},
  originalActive:active.ok?{conversationId:active.conversationId,turnCounter:active.turnCounter,
    cards:active.standardCards.map(card=>({name:card.name,eraId:card.eraId,version:card.version,cardHash:card.cardHash}))}:null,
  beforeRoom:{stateRevision:source.room.stateRevision,stateHash:source.room.stateHash},realProviderCalls:0};
await writeFile(path.join(output,prefix+'preflight.public.json'),JSON.stringify(readiness,null,2));
const ownUnits=source.workbench.units.filter(unit=>unit.sideKey==='player1');
const tanks=ownUnits.filter(unit=>unit.unitId==='siege_tank');
console.log(JSON.stringify({readiness,board:{round:source.state.round,phase:source.state.phase,stage:source.state.stage,
  width:source.state.board.widthInches,height:source.state.board.heightInches,scenario:source.workbench.scenario,deployment:source.workbench.deployment},
  ownPublicCards:source.state.publicRosterDisclosureBySide.player1,armyBudget:source.state.armyResourceBudgetsBySide.player1,
  ownUnitGroups:ownUnits.length,tanks,projectedBytes:projections.map(row=>({caseId:row.caseId,sections:row.requestedSections,bytes:row.bytes}))}));
