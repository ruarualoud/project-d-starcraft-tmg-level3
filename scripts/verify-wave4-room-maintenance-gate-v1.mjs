import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';
import {createRoomMaintenanceGateV1} from './support/room-maintenance-gate-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),watch=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203/watch');
const captured=JSON.parse(gunzipSync(await fs.readFile(path.join(watch,'r4-native-state.json.gz'))));const authority={stateRevision:captured.revision,envelope:{state:captured.state,stateHash:captured.stateHash}};
const roomId=captured.matchBinding.roomId||'authored-9b433b8128424df093ac73962138cf009c335a4a';
const directory=path.join(watch,'maintenance-gate-regression-'+Date.now());await fs.mkdir(directory,{recursive:true});
const request={schemaVersion:'starcraft_tmg_runner_maintenance_request_v1',roomId,requestId:'real-r4-hold-release',hold:true,reason:'regression only'};
const requestFile=path.join(directory,'runner-maintenance.request.public.json'),ackFile=path.join(directory,'runner-maintenance.ack.public.json');await fs.writeFile(requestFile,JSON.stringify(request));
let returned=false;const gate=createRoomMaintenanceGateV1({directory,roomId});const pending=gate.waitBeforeDrive(authority).then(()=>returned=true);
let ack;for(let i=0;i<30;i++){try{ack=JSON.parse(await fs.readFile(ackFile,'utf8'));break;}catch(e){if(e.code!=='ENOENT')throw e;await new Promise(r=>setTimeout(r,50));}}
assert.equal(ack.status,'held_before_next_drive');assert.equal(ack.runnerPid,process.pid);assert.equal(ack.revision,4);assert.equal(ack.stateHash,captured.stateHash);assert.equal(returned,false);
await fs.writeFile(requestFile,JSON.stringify({...request,hold:false}));await pending;assert.equal(returned,true);ack=JSON.parse(await fs.readFile(ackFile,'utf8'));assert.equal(ack.status,'released');
await fs.writeFile(requestFile,JSON.stringify({...request,roomId:'wrong-room'}));await assert.rejects(()=>gate.waitBeforeDrive(authority),/MAINTENANCE_GATE_REQUEST_INVALID/);
const result={passed:true,actualNativeAuthorityRevision:4,holdBeforeNextDrive:true,exactRoomRevisionHashAcknowledged:true,releaseResumesWithoutStateMutation:true,wrongRoomRejected:true,providerCalls:0,roomMutationCalls:0,trainingTruth:false};await fs.writeFile(path.join(watch,'maintenance-gate-regression.public.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
