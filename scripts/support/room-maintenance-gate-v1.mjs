import fs from 'node:fs/promises';
import path from 'node:path';
import {atomicWrite} from '../lib/development-context.mjs';
const SCHEMA='starcraft_tmg_runner_maintenance_request_v1';
const optional=async file=>{try{return JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
// Operational boundary only: called after a complete drive and its persisted
// outcome, before starting another decision. It never changes Native state,
// provider records, counters, memory, dice, or any model-selected action.
export function createRoomMaintenanceGateV1({directory,roomId,onBoundary=()=>{}}){
 if(!directory||!roomId)throw Error('MAINTENANCE_GATE_IDENTITY_REQUIRED');
 const requestFile=path.join(directory,'runner-maintenance.request.public.json');
 const ackFile=path.join(directory,'runner-maintenance.ack.public.json');
 return Object.freeze({async waitBeforeDrive(current){
  let held=null;
  for(;;){
   const request=await optional(requestFile);
   if(request&&(request.schemaVersion!==SCHEMA||request.roomId!==roomId
    ||typeof request.requestId!=='string'||!request.requestId.trim()||request.requestId.length>200
    ||typeof request.hold!=='boolean'))throw Error('MAINTENANCE_GATE_REQUEST_INVALID');
   if(!request?.hold){
    if(held){const ack={...held,status:'released',releasedAt:new Date().toISOString()};await atomicWrite(ackFile,JSON.stringify(ack,null,2)+'\n');onBoundary(ack);}
    return;
   }
   if(held?.requestId!==request.requestId){
    if(!Number.isSafeInteger(current?.stateRevision)||!current?.envelope?.stateHash)throw Error('MAINTENANCE_GATE_AUTHORITY_REQUIRED');
    held={schemaVersion:'starcraft_tmg_runner_maintenance_ack_v1',roomId,requestId:request.requestId,
     status:'held_before_next_drive',runnerPid:process.pid,revision:current.stateRevision,stateHash:current.envelope.stateHash,
     round:current.envelope.state.round,phase:current.envelope.state.phase,
     reason:String(request.reason||''),heldAt:new Date().toISOString(),nativeStateMutation:false,
     providerRequestStartedByGate:false,trainingTruth:false};
    await atomicWrite(ackFile,JSON.stringify(held,null,2)+'\n');onBoundary(held);
   }
   await new Promise(resolve=>setTimeout(resolve,500));
  }
 }});
}
