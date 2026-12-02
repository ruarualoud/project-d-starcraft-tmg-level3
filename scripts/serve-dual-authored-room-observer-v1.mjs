import path from 'node:path';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {parseArgs} from 'node:util';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createStarcraftTmgRoomRuntime} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {createDualAuthoredRoomObserverV1} from './support/dual-authored-room-observer-v1.mjs';
import {loadWave4V31FrozenReleaseV1} from './support/wave4-v31-frozen-release-v1.mjs';
import {createWave4ReleaseUnitMediaV1} from './support/wave4-release-unit-media-v1.mjs';
import {createBattlefieldSoundtrackHttpV1} from './support/battlefield-soundtrack-http-v1.mjs';

const root=path.resolve(import.meta.dirname,'..');
const {positionals,values}=parseArgs({allowPositionals:true,options:{
  'artifact-root':{type:'string'},help:{type:'boolean',short:'h'},
}});
if(values.help){
  console.log('Usage: node scripts/serve-dual-authored-room-observer-v1.mjs <room-directory> <web-root> [port] [--artifact-root <dir>]');
  process.exit(0);
}
const [roomDirectory,webDirectory,port='0']=positionals;
if(!roomDirectory || positionals.length>3)throw Error('OBSERVER_ROOM_DIRECTORY_REQUIRED');
const directory=path.resolve(roomDirectory);
const webRoot=webDirectory?path.resolve(webDirectory):null;
const requestedPort=Number(port);
if(!/^\d+$/u.test(port)||!Number.isSafeInteger(requestedPort)||requestedPort>65535)throw Error('OBSERVER_PORT_INVALID');
const record=JSON.parse(await readFile(path.join(directory,'host.private.json'),'utf8'));
if(!/^authored-[a-f0-9]{40}$/u.test(record.roomId))throw Error('OBSERVER_ROOM_ID_INVALID');
const database=new DatabaseSync(path.join(directory,'room.sqlite'),{readOnly:true});
const codec=createStarcraftTmgPrivatePayloadCodec({key:record.storeKey,keyId:record.roomId+'-store'});
const refused=()=>{throw Error('OBSERVER_READ_ONLY');};
let cachedRevision=null,cachedAggregate=null;
const freeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const child of Object.values(value))freeze(child);Object.freeze(value);}return value;};
const roomStore={
  async loadRoom(id){
    if(id!==record.roomId)return null;
    const revision=database.prepare('SELECT room_revision FROM sc_rooms WHERE room_id=?').get(id)?.room_revision;
    if(revision==null)return null;
    if(revision!==cachedRevision){
      const row=database.prepare('SELECT room_revision,aggregate_cipher FROM sc_rooms WHERE room_id=?').get(id);
      cachedAggregate=freeze(codec.decode(row.aggregate_cipher,`room:${id}:aggregate`));cachedRevision=row.room_revision;
    }
    return cachedAggregate;
  },
  async loadOwnedRoom(id){return this.loadRoom(id);},
  createRoom:refused,commit:refused,readJournal:refused,loadReplayBundle:refused,
  health:()=>({ok:true,readOnly:true}),
};
// Use the real RoomRuntime viewer/privacy projector, without constructing a
// second authority engine. SQLite itself enforces the observer's read-only mode.
const runtime=createStarcraftTmgRoomRuntime({roomStore,authorityEngine:Object.freeze({verifyFrozenDependencies:()=>({ok:false})})});
const artifactRoot=values['artifact-root'] || process.env.STARCRAFT_TMG_TEST_ARTIFACT_ROOT;
const serveSoundtrack=artifactRoot?createBattlefieldSoundtrackHttpV1(artifactRoot):null;
let handleUnitMedia=null;
if (artifactRoot) {
  const {projection}=await runtime.readRoom({roomId:record.roomId});
  if (!projection?.matchBinding?.releaseBinding) throw Error('OBSERVER_ROOM_BINDING_UNAVAILABLE');
  const inputs=await loadWave4V31FrozenReleaseV1(root);
  handleUnitMedia=await createWave4ReleaseUnitMediaV1({root,inputs,
    gameMediaDirectory:path.join(artifactRoot,'unit-media'),roomReleaseBinding:projection.matchBinding.releaseBinding});
}
const observe=createDualAuthoredRoomObserverV1({root,webRoot,getRuntime:id=>id===record.roomId?runtime:null,
  async serveMedia(request,response) {
    const media = handleUnitMedia?.(request);
    if (!media) return serveSoundtrack ? serveSoundtrack(request,response) : false;
    if (media.rawBody) {
      response.writeHead(media.status,media.headers);
      response.end(media.rawBody);
    } else {
      response.writeHead(media.status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
      response.end(JSON.stringify(media.response));
    }
    return true;
  },
  async getPresentation(id){
    const aggregate=await roomStore.loadOwnedRoom(id);if(!aggregate)return null;
    const state=aggregate.envelope.state,binding=state.officialDeploymentGeometryBinding;
    // Only public, frozen table geometry; no seat data, plans, cards or credentials.
    return {ok:true,schema:'starcraft_tmg_observer_presentation_v1',roomId:id,
      stateRevision:aggregate.stateRevision,stateHash:aggregate.envelope.stateHash,
      matchBindingHash:aggregate.envelope.matchBinding.bindingHash,
      deploymentName:state.board?.deploymentName,deploymentRecordKey:state.board?.deploymentId,
      geometryBindingHash:binding?.bindingHash,coordinateSystem:binding?.coordinateSystem,
      entryEdgesByPlayer:binding?.entryEdgesByPlayer||{},mapSeedId:state.board?.battlefieldMapManifest?.mapSeedId,
      mapManifestHash:state.board?.battlefieldMapManifest?.manifestHash,
      mutationAuthority:false,trainingTruth:false};
  }});
const server=http.createServer(async(req,res)=>{
  if(webRoot&&req.method==='GET'&&new URL(req.url||'/', 'http://127.0.0.1').pathname==='/match'){
    res.writeHead(302,{location:'/room/'+encodeURIComponent(record.roomId),'cache-control':'no-store'});res.end();return;
  }
  try{if(await observe(req,res))return;res.writeHead(404);res.end();}
  catch{
    if(res.headersSent){res.destroy();return;}
    res.writeHead(500,{'content-type':'application/json'});res.end('{"ok":false,"error":"OBSERVER_READ_FAILED"}');
  }
});
await new Promise(ok=>server.listen(requestedPort,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const output={roomId:record.roomId,joinUrl:origin+(webRoot?'/room/':'/rooms/')+record.roomId,
  observerUrl:origin+(webRoot?'/room/'+record.roomId:'/apps/starcraft-tmg-battle-lab/index.html?observer=1'),
  humanTableExport:webRoot,
  originalDatabase:path.join(directory,'room.sqlite'),readOnly:true,authorityEngineCreated:false,providerCalls:0};
console.log(JSON.stringify({...output,artifactRoot:artifactRoot?path.resolve(artifactRoot):null}));
const close=()=>server.close(()=>{database.close();process.exit(0);});
process.once('SIGTERM',close);process.once('SIGINT',close);
