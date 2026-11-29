import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {loadWave4ReaverInputs} from './compile-wave4-reaver.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {wave4PvpPylonEntryWitness,WAVE4_PVP_PYLON_DEFINITIONS} from './support/wave4-pvp-scoped-table-v1.mjs';
import {instantiateOfficialSelectedRosterSpatialActionV1}
  from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=async file=>JSON.parse(await fs.readFile(path.join(root,file),'utf8'));
const sourceRef='docs/development/wave4/evidence/tal-darim-warp-conduit.public.json';
const {directoryRef,roomId,stateHash:finalStateHash}=await read(sourceRef);
const [authority,scope,inputs]=await Promise.all([
  read(directoryRef+'/authority.json'),read(directoryRef+'/scope.json'),
  loadWave4ReaverInputs(root,{includeScarabGeometry:true,includeTalDarimVariantGeometry:true}),
]);
const directory=await fs.mkdtemp(path.join(root,'build/wave4-web/tal-darim-variants/pvp-entry-witness-'));
const source=await bindWave4TurretRoom({inputs,state:authority.state,...scope,directory});
const native=source.open({readOnly:true,directory:path.join(root,directoryRef)});
const {conduit}=WAVE4_PVP_PYLON_DEFINITIONS;
try{
  await native.restoreDependencies(roomId,authority);
  const bundle=await native.store.loadReplayBundle(roomId);
  const journal=bundle.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
  const index=journal.findIndex(row=>row.events.some(event=>event.entrySource?.definitionId===conduit));
  assert.ok(index>0);
  const prefix=native.engine.replay({initialEnvelope:bundle.initialEnvelope,journal:journal.slice(0,index)});
  assert.equal(prefix.ok,true);
  assert.equal(prefix.envelope.stateHash,journal[index].preStateHash);
  const {state,matchBinding}=prefix.envelope;
  const previous=journal[index].events.find(event=>event.entrySource?.definitionId===conduit);
  const menu=source.runtime.enumerate(state,{matchBinding});
  const domain=menu.parameterDomains.find(row=>row.pieceId===previous.pieceId&&row.actionType==='deploy');
  assert.ok(domain);
  const {edge,parameters}=wave4PvpPylonEntryWitness(domain,(raw,attempt)=>
    instantiateOfficialSelectedRosterSpatialActionV1(state,raw,attempt));
  const {action}=source.runtime.instantiate(state,domain,parameters,{matchBinding});
  let nativeAction=action;
  while(nativeAction.sourceAction)nativeAction=nativeAction.sourceAction;
  assert.deepEqual(nativeAction.spatialPlan.entrySource,previous.entrySource);
  assert.match(nativeAction.spatialPlan.spatialPlanHash,/^[a-f0-9]{64}$/u);
  assert.equal(edge.sourcePieceId,previous.entrySource.sourcePieceId);
  assert.equal(parameters.placements.length,2);
  assert.throws(()=>source.runtime.instantiate(state,domain,
    {...parameters,entryAlongEdgeMilliInches:edge.maximumAlongEdgeMilliInches+1},{matchBinding}),
  /SELECTED_SPATIAL_ENTRY_POINT_INVALID/u);
  const head=await native.store.loadRoom(roomId);
  assert.equal(head.envelope.stateHash,finalStateHash);
  assert.equal(head.stateRevision,journal.length);
  const proof={schema:'starcraft_tmg_wave4_pvp_pylon_entry_native_witness_v1',status:'verified_on_signed_prefix',
    sourceRef,roomId,sourceRevision:journal[index].preStateRevision,sourceStateHash:prefix.envelope.stateHash,
    entrySource:previous.entrySource,parameters,proposalHash:hash(parameters),spatialPlanHash:nativeAction.spatialPlan.spatialPlanHash,
    refusedOutOfBoundsPerimeter:true,sourceRoomUnchanged:true,sourceHeldDefinitions:39,fullMatchAdmission:false,modelCalls:0};
  await atomicWrite(path.join(root,'docs/development/wave4/evidence/pvp-pylon-entry-native-witness.public.json'),
    JSON.stringify(proof,null,2)+'\n');
  console.log(JSON.stringify({revision:proof.sourceRevision,entrySource:previous.entrySource.sourcePieceId,
    placementCount:parameters.placements.length+1,spatialPlanHash:proof.spatialPlanHash}));
}finally{native.close();}
