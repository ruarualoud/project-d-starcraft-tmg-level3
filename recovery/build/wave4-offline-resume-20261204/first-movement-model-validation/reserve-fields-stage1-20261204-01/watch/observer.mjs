import path from 'node:path';
import http from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {projectCombatTimelineV1,COMBAT_TIMELINE_JOURNAL_WINDOW} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/room-runtime/combat-timeline-v1.mjs';
import {auditOrdinaryDeploymentEnemyZonesV1} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/scripts/support/battle-report-integrity-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/room-store/room-store-v1.mjs';
import {createStarcraftTmgRoomRuntime} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/room-runtime/in-memory-room-v1.mjs';
import {createDualAuthoredRoomObserverV1} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/scripts/support/dual-authored-room-observer-v1.mjs';

const root="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/planner-checkpoint";
const directory=path.resolve(process.argv[2]||'');
if(path.dirname(directory)!==path.resolve(import.meta.dirname,'../rooms') || !/^authored-[0-9a-f]{40}$/.test(path.basename(directory)))throw Error('OBSERVER_ROOM_DIRECTORY_REQUIRED');
const webRoot=process.argv[3]?path.resolve(process.argv[3]):null;
const record=JSON.parse(await readFile(path.join(directory,'host.private.json'),'utf8'));
const database=new DatabaseSync(path.join(directory,'room.sqlite'),{readOnly:true});
const codec=createStarcraftTmgPrivatePayloadCodec({key:record.storeKey,keyId:record.roomId+'-store'});
const refused=()=>{throw Error('OBSERVER_READ_ONLY');};
let cachedRevision=null,cachedAggregate=null,cachedPresentation=null;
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
const observe=createDualAuthoredRoomObserverV1({root,webRoot,getRuntime:id=>id===record.roomId?runtime:null,
  async getPresentation(id){
    const aggregate=await roomStore.loadOwnedRoom(id);if(!aggregate)return null;
    if(cachedPresentation?.stateRevision===aggregate.stateRevision && cachedPresentation.stateHash===aggregate.envelope.stateHash)return cachedPresentation;
    const state=aggregate.envelope.state,binding=state.officialDeploymentGeometryBinding;
    const rows=database.prepare("SELECT sequence,payload_json FROM sc_public_journal ORDER BY sequence").all();
    const journal=rows.map(row=>({sequence:row.sequence,payload:JSON.parse(row.payload_json)}));
    const initialRow=database.prepare("SELECT initial_envelope_cipher FROM sc_rooms WHERE room_id=?").get(id);
    const initial=codec.decode(initialRow.initial_envelope_cipher,`room:${id}:initial-envelope`);
    const receipts=journal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload);
    const audit=auditOrdinaryDeploymentEnemyZonesV1(initial.state,receipts);
    const publicRoom={roomId:id,stateRevision:aggregate.stateRevision,stateHash:aggregate.envelope.stateHash,publicJournalSequence:aggregate.publicJournalSequence};
    // Project only public events; omit private sequence/card/context data.
    const combatTimeline=projectCombatTimelineV1(journal.slice(-COMBAT_TIMELINE_JOURNAL_WINDOW),publicRoom,null,{});
    // Only public, frozen table geometry and public journal projections.
    cachedPresentation=freeze({ok:true,schema:'starcraft_tmg_observer_presentation_v1',roomId:id,
      stateRevision:aggregate.stateRevision,stateHash:aggregate.envelope.stateHash,
      matchBindingHash:aggregate.envelope.matchBinding.bindingHash,
      combatTimeline, officialRulesAudit:{check:'ordinary_reserve_enemy_zone',passed:audit.passed,earliestInvalidRevision:audit.earliestInvalidRevision,violationCount:audit.violations?.length ?? 0,trainingTruth:false},
      deploymentName:state.board?.deploymentName,deploymentRecordKey:state.board?.deploymentId,
      geometryBindingHash:binding?.bindingHash,coordinateSystem:binding?.coordinateSystem,
      entryEdgesByPlayer:binding?.entryEdgesByPlayer||{},mapSeedId:state.board?.battlefieldMapManifest?.mapSeedId,
      mapManifestHash:state.board?.battlefieldMapManifest?.manifestHash,
      mutationAuthority:false,trainingTruth:false});return cachedPresentation;
  }});
const server=http.createServer(async(req,res)=>{
  if(webRoot&&req.method==='GET'&&new URL(req.url||'/', 'http://127.0.0.1').pathname==='/match'){
    res.writeHead(302,{location:'/room/'+encodeURIComponent(record.roomId),'cache-control':'no-store'});res.end();return;
  }
  try{if(await observe(req,res))return;res.writeHead(404);res.end();}
  catch{res.writeHead(500,{'content-type':'application/json'});res.end('{"ok":false,"error":"OBSERVER_READ_FAILED"}');}
});
const requestedPort=Number(process.argv[4]||0);
if(!Number.isSafeInteger(requestedPort)||requestedPort<0||requestedPort>65535)throw Error('OBSERVER_PORT_INVALID');
await new Promise(ok=>server.listen(requestedPort,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const output={roomId:record.roomId,joinUrl:origin+(webRoot?'/room/':'/rooms/')+record.roomId,
  observerUrl:origin+(webRoot?'/room/'+record.roomId:'/apps/starcraft-tmg-battle-lab/index.html?observer=1'),
  humanTableExport:webRoot,
  originalDatabase:path.join(directory,'room.sqlite'),readOnly:true,authorityEngineCreated:false,providerCalls:0};
await writeFile(path.join(directory,'observer.public.json'),JSON.stringify(output,null,2));
console.log(JSON.stringify(output));
const close=()=>server.close(()=>{database.close();process.exit(0);});
process.once('SIGTERM',close);process.once('SIGINT',close);
