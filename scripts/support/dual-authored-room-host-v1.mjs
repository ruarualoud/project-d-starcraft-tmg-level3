import path from 'node:path';
import http from 'node:http';
import {generateKeyPairSync,randomBytes,randomUUID} from 'node:crypto';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {createStarcraftTmgAuthoritativeEngine,hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/transition-v1.mjs';
import {createStarcraftTmgRoomRuntime} from '../../packages/room-runtime/in-memory-room-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../../packages/room-store/sqlite-room-store-v1.mjs';
import {bindOfficialReleaseRulesRuntimeV2} from '../../packages/source-data/official-release-context-v2.mjs';
import {candidateRoomRecipe} from '../../packages/product-composition/roster-planning-product-module-v1.mjs';
import {attachWave4HostedSeats} from './wave4-hosted-agent-seats-v1.mjs';
import {atomicWrite} from '../lib/development-context.mjs';
import {createDualAuthoredRoomObserverV1} from './dual-authored-room-observer-v1.mjs';
const sides=['player1','player2'];
async function optional(file) {
  try{return JSON.parse(await readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}
}
function openNative({directory,record,rulesRuntime}){
  const engine=createStarcraftTmgAuthoritativeEngine({rulesRuntime,cryptoOptions:{privateKey:record.privateKey,
    hmacSecret:record.hmacSecret,keyId:record.roomId+'-referee',trustLevel:'development_persistent'}});
  const privatePayloadCodec=createStarcraftTmgPrivatePayloadCodec({key:record.storeKey,keyId:record.roomId+'-store',trustLevel:'development_persistent'});
  const store=createSqliteStarcraftTmgRoomStore({filename:path.join(directory,'room.sqlite'),privatePayloadCodec});
  return {engine,store,room:createStarcraftTmgRoomRuntime({authorityEngine:engine,roomStore:store,checkpointInterval:1,replayLastTransition:true}),close:()=>store.close()};
}
function view(head){
  const s=head.envelope.state;
  return {roomId:head.envelope.matchBinding.roomId,release:head.envelope.matchBinding.releaseBinding,
    revision:head.stateRevision,stateHash:head.envelope.stateHash,round:s.round,phase:s.phase,
    scores:s.scores,winner:s.winner,terminal:Boolean(s.terminal||s.gameOver),terminalReason:s.terminalReason,
    geometryBundleHash:s.officialModelBaseGeometryDataBundle.bundleHash,trainingTruth:false};
}
export async function createDualAuthoredRoomHost({directory,release,createDecisionPort,automationConsent}){
  if(automationConsent?.approved!==true||automationConsent.scope!=='current_match_bot_seats'||
    automationConsent.approvedBy!=='human'||typeof createDecisionPort!=='function')throw Error('DUAL_AUTHORED_CONSENT_REQUIRED');
  const rooms=new Map(),pending=new Map();
  const observer=createDualAuthoredRoomObserverV1({root:path.resolve(import.meta.dirname,'../..'),getRuntime:id=>rooms.get(id)?.roomRuntime});
  const server=http.createServer(async(req,res)=>{
    try{if(await observer(req,res))return;}catch{res.writeHead(500,{'content-type':'application/json'});res.end('{"ok":false,"error":"OBSERVER_READ_FAILED"}');return;}
    const roomId=/^\/rooms\/(authored-[a-f0-9]{40})$/.exec(req.url)?.[1];
    const item=roomId&&rooms.get(roomId);
    res.setHeader('content-type','application/json; charset=utf-8');res.setHeader('cache-control','no-store');
    if(req.method!=='GET'||!item){res.statusCode=404;res.end('{}');return;}
    try{res.end(JSON.stringify({...view(await item.host.current()),geometry:item.geometry}));}
    catch{res.statusCode=503;res.end('{}');}
  });
  await new Promise((ok,err)=>{server.once('error',err);server.listen(0,'127.0.0.1',ok);});
  const origin='http://127.0.0.1:'+server.address().port;
  const receipt=(id,key)=>({roomId:id,launchKey:key,joinUrl:origin+'/rooms/'+id});
  async function open({identity,launchKey,recipes,candidateInputs,preparePregameRosterPlans}){
    if(hash(identity)!==launchKey||identity.release.manifestHash!==release.manifest.manifestHash||
      !sides.every(s=>candidateInputs?.[s]?.sideKey===s&&hash(candidateInputs[s])===identity.seats[s].armyHash
        &&hash(candidateRoomRecipe(candidateInputs[s]))===hash(recipes[s])))throw Error('DUAL_AUTHORED_HOST_BINDING_MISMATCH');
    const roomId='authored-'+launchKey.slice(0,40),dest=path.join(directory,roomId);
    if(rooms.has(roomId))return receipt(roomId,launchKey);
    const progress=stage=>console.log(JSON.stringify({event:'dual_authored_room_restore_progress',roomId,stage}));
    progress('resolving_frozen_release');
    const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
    progress('creating_frozen_initial_authority');
    const authority=context.resources.roomFactory.create({roomId,recipes,mapConfiguration:identity.mapConfiguration,
      releaseContext:context,serverSeatPlan:sides.map(seatKey=>({seatKey,label:seatKey,roleMode:'player',principalType:'human'}))});
    progress('verifying_frozen_initial_authority');
    context.resources.roomFactory.verifyAuthority(authority);
    progress('creating_frozen_native_runtime');
    const runtime=context.resources.rulesRuntime.create({state:authority.state});
    const rulesRuntime=bindOfficialReleaseRulesRuntimeV2({context,runtime});
    progress('frozen_native_runtime_ready');
    await mkdir(directory,{recursive:true});
    let record=await optional(path.join(dest,'host.private.json'));
    if(!record){
      const stage=dest+'.preparing-'+randomUUID();await mkdir(stage,{mode:0o700});
      const pair=generateKeyPairSync('ed25519');
      record={roomId,launchKey,recipesHash:hash(recipes),authorityHash:authority.receiptHash,privateKey:pair.privateKey.export({type:'pkcs8',format:'pem'}),
        hmacSecret:randomBytes(32).toString('base64url'),storeKey:randomBytes(32).toString('base64')};
      const native=openNative({directory:stage,record,rulesRuntime});
      try{
        const created=await native.room.createRoom({roomId,matchId:roomId,initialStateAuthority:authority,serverSeatPlan:authority.serverSeatPlan});
        if(!created.ok)throw Error('DUAL_AUTHORED_ROOM_CREATE:'+created.reason);
        record.credentials=created.credentials;
        const seats=Object.fromEntries(sides.map(s=>[s,{seatToken:record.credentials[s].seatToken,
          scope:{gameId:'starcraft-tmg',roomId,seatKey:s,matchBindingHash:created.matchBinding.bindingHash}}]));
        record.plans=await preparePregameRosterPlans({roomRuntime:native.room,roomId,seats});
        if(!sides.every(s=>record.plans[s]?.plan?.planHash===identity.seats[s].planHash))throw Error('DUAL_AUTHORED_INITIAL_PLANS_MISMATCH');
        await writeFile(path.join(stage,'host.private.json'),JSON.stringify(record),{flag:'wx',mode:0o600});
      }finally{native.close();}
      try{await rename(stage,dest);}catch(e){
        if(!['EEXIST','ENOTEMPTY'].includes(e.code))throw e;
        record=await optional(path.join(dest,'host.private.json'));
      }
    }
    if(record?.launchKey!==launchKey||record?.authorityHash!==authority.receiptHash||record.recipesHash!==hash(recipes))
      throw Error('DUAL_AUTHORED_REOPEN_BINDING_MISMATCH');
    const native=openNative({directory:dest,record,rulesRuntime});
    const stacks=[];
    try{
      const {envelope}=await native.store.loadRoom(roomId),b=envelope.matchBinding;
      const restored=native.engine.createMatchBinding({roomId,matchId:b.matchId,gameId:b.gameId,dataVersion:authority.dataVersion,
        dependencies:authority.dependencies,rulesDisplay:authority.rulesDisplay,rngSchemeId:b.rngSchemeId});
      if(b.bindingHash!==restored.bindingHash)throw Error('DUAL_AUTHORED_COLD_BINDING_MISMATCH');
      progress('attaching_existing_hosted_seats');
      const host=await attachWave4HostedSeats({native,bound:{context,runtime},roomId,matchId:b.matchId,directory:dest,
        credentials:record.credentials,pregameRosterPlans:record.plans,automationConsent,
        async createDecisionPort(options){const stack=await createDecisionPort({...options,matchBinding:b,recipes,directory:dest});
          stacks.push(stack);return stack.decisionPort;}});
      progress('existing_hosted_seats_attached');
      const geometry=authority.conditionalEngineeringScenario.geometry;
      const coldReplay=async()=>{
        const reopened=openNative({directory:dest,record,rulesRuntime});
        try {
          const head=await reopened.store.loadRoom(roomId),binding=head.envelope.matchBinding;
          const restored=reopened.engine.createMatchBinding({roomId,matchId:binding.matchId,gameId:binding.gameId,dataVersion:authority.dataVersion,
            dependencies:authority.dependencies,rulesDisplay:authority.rulesDisplay,rngSchemeId:binding.rngSchemeId});
          if(restored.bindingHash!==binding.bindingHash)throw Error('DUAL_AUTHORED_COLD_BINDING_MISMATCH');
          for(const side of sides){
            const replay=await reopened.room.replayRoom({roomId,seatToken:record.credentials[side].seatToken});
            if(!replay.ok||!replay.matchesCurrent)throw Error('DUAL_AUTHORED_COLD_REPLAY_MISMATCH');
          }
          return {revision:head.stateRevision,stateHash:head.envelope.stateHash,bindingHash:binding.bindingHash,bothSeats:true};
        } finally {reopened.close();}
      };
      rooms.set(roomId,{host,stacks,geometry,coldReplay,roomRuntime:native.room});
      await atomicWrite(path.join(dest,'opening.public.json'),JSON.stringify({identity,launchKey,roomId,geometry,release:b.releaseBinding},null,2));
      return receipt(roomId,launchKey);
    }catch(e){for(const stack of stacks)await stack.close();native.close();throw e;}
  }
  return {launchDualAuthored(input){
    if(!pending.has(input.launchKey))pending.set(input.launchKey,open(input).finally(()=>pending.delete(input.launchKey)));
    return pending.get(input.launchKey);
  },getRoom:roomId=>rooms.get(roomId)?.host,coldReplay:roomId=>rooms.get(roomId).coldReplay(),async close(){
    await new Promise(ok=>server.close(ok));await Promise.allSettled(pending.values());
    for(const {host,stacks} of rooms.values()){try{await host.close();}finally{for(const stack of stacks)await stack.close();}}
  }};
}
