// The invited user's actual P2 view. Read-only; never requests a model.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {projectCompanionRoomContextV1,projectCompanionRequestedContextV1} from '../packages/product-composition/companion-room-context-v1.mjs';
const roomId='product-21050d64-11bf-4211-8e08-635e35504035';
const output=path.resolve('build/playtest-web/companion-player-isolation');
const record=JSON.parse(await readFile(path.resolve('build/playtest-web/host/rooms',roomId,'room.private.json'),'utf8'));
const seat=record.credentials.guest;
if(seat.seatKey!=='player2')throw Error('INVITED_USER_SEAT_CHANGED');
async function get(suffix){
  const response=await fetch('http://127.0.0.1:5483/starcraft-tmg-level3/api/v1/rooms/'+roomId+suffix,
    {headers:{authorization:'Bearer '+seat.seatToken},redirect:'error',signal:AbortSignal.timeout(600000)});
  const value=(await response.json()).result;
  if(!response.ok||!value?.ok)throw Error('USER_SEAT_READ_FAILED');return value;
}
const [room,workbench]=await Promise.all([get(''),get('/workbench')]);
const source=projectCompanionRoomContextV1(room.projection,workbench.snapshot);
if(source.viewer.seatKey!=='player2')throw Error('WRONG_USER_SCOPE');
const projection=structuredClone(room.projection);
projection.state=Object.fromEntries(Object.entries(projection.state).filter(([key])=>key in source.state||key==='officialGameplayDataBundle'));
const gameplay=room.projection.state.officialGameplayDataBundle;
projection.state.officialGameplayDataBundle={sourceSnapshotHash:gameplay.sourceSnapshotHash,normalizedDatasetHash:gameplay.normalizedDatasetHash,missionScoringProfile:gameplay.missionScoringProfile};
await mkdir(output,{recursive:true});
await writeFile(path.join(output,'player2-projection-fixture.public.json'),JSON.stringify({proofSource:'authenticated_invited_player2_current_room_and_workbench',projection,workbench:workbench.snapshot,realProviderCalls:0,trainingTruth:false})+'\n');
const mine=projectCompanionRequestedContextV1(projection,workbench.snapshot,{sections:['units'],question:'我的坦克能打多远？'});
console.log(JSON.stringify({seat:source.viewer.seatKey,army:source.state.players.player2,roomStateHash:source.room.stateHash,
  ownUnits:source.workbench.units.filter(u=>u.sideKey==='player2').map(u=>({name:u.name,models:u.currentModels})),
  currentMyTankProjection:mine.workbench.units.map(u=>({name:u.name,sideKey:u.sideKey})),realProviderCalls:0}));
