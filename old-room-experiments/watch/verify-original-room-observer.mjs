import assert from 'node:assert/strict';
import {createDualAuthoredRoomObserverV1} from '/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/support/dual-authored-room-observer-v1.mjs';
const handler=createDualAuthoredRoomObserverV1({root:"/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3",getRuntime:()=>null});
for(const [method,url,expected] of [['POST','/starcraft-tmg-level3/api/v1/rooms',403],['POST','/starcraft-tmg-level3/api/v1/rooms/authored-2e06ce5dea965b596e78ba81c980e78957d044ed/apply',403],['POST','/starcraft-tmg-level3/api/v1/rooms/authored-2e06ce5dea965b596e78ba81c980e78957d044ed/confirm',403],['GET','/apps/starcraft-tmg-battle-lab/index.html',200]]){
let status;const res={writeHead:s=>{status=s;},end:()=>{}};assert.equal(await handler({method,url},res),true);assert.equal(status,expected);}
console.log('original-room observer: existing battle page served; create/confirm/apply refused');
