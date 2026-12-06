// Offline verification of a recovered room. No room host or decision worker is started.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
const work=path.resolve(import.meta.dirname,'..'), project=path.resolve(work,'../..');
const previous=path.join(project,'build/wave4-offline-resume-20261204');
const inputs=path.join(previous,'first-movement-model-validation');
const code=path.join(previous,'code');
const roomId='authored-6566d3efeddae8554fd77568557bb0e7b629223c';
const expected='62bfa8dfbda64439a6c2c7c0066a12e56d656d9aabfabe84d0e83c284dab9f2b';
const baseline=process.argv[3]==='--baseline';
const root=path.join(work,baseline?'operations/local-baseline':'restored/cost-reviewed-stage1-20261204-01'), room=path.join(root,'rooms',roomId);
const sides=['player1','player2'];
const seat=process.argv[2];assert(sides.includes(seat));
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const mod=p=>import(pathToFileURL(path.join(code,p)).href);
const pin=json(path.join(root,'openai-build.public.json'));
const live='508ff52ab27f7d46238c77bda2141ee9a218458b';
assert.equal(pin.snapshot??pin.commit,live);
await import(pathToFileURL(path.join(project,'build/wave4-r21-shade-target-20261206/snapshots',live,'battle-loader.mjs')).href);
const {publishWave4DualAuthoredSimulation:publish}=await mod('scripts/support/wave4-dual-authored-simulation-release.mjs');
const {createStarcraftTmgAuthoritativeEngine:engineFor,hashStarcraftTmgContract:hash}=await mod('packages/authoritative-engine/transition-v1.mjs');
const {bindOfficialReleaseRulesRuntimeV2:bind}=await mod('packages/source-data/official-release-context-v2.mjs');
const {candidateRoomRecipe:recipe}=await mod('packages/product-composition/roster-planning-product-module-v1.mjs');
const {createSqliteStarcraftTmgRoomStore:openStore}=await mod('packages/room-store/sqlite-room-store-v1.mjs');
const {createStarcraftTmgPrivatePayloadCodec:codec}=await mod('packages/room-store/room-store-v1.mjs');
const {createStarcraftTmgRoomRuntime:runtimeFor}=await mod('packages/room-runtime/in-memory-room-v1.mjs');
const opening=json(path.join(room,'opening.public.json')),record=json(path.join(room,'host.private.json'));
assert.equal(opening.roomId,roomId);assert.equal(record.roomId,roomId);assert.equal(pin.roomId,roomId);
const {identity}=opening;
const recipes=Object.fromEntries(sides.map(side=>{
  const candidate=json(path.join(inputs,side+'-roster.json'));
  assert.equal(hash(candidate),identity.seats[side].armyHash);
  return [side,recipe(candidate)];
}));
assert.equal(hash(recipes),record.recipesHash);
const scratch=fs.mkdtempSync(path.join(baseline?path.join(work,'operations'):work,'replay-'+seat+'-'));
const dbPath=path.join(scratch,'room.sqlite');
for(const suffix of ['', '-shm','-wal']){
  const source=path.join(room,'room.sqlite'+suffix);
  if(fs.existsSync(source))execFileSync('/bin/cp',['-c',source,dbPath+suffix]);
}
const release=await publish({root:path.join(inputs,'frozen'),directory:path.join(scratch,'release')});
let store;
try{
  assert.equal(release.manifest.manifestHash,identity.release.manifestHash);
  const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
  const authority=context.resources.roomFactory.create({roomId,recipes,mapConfiguration:identity.mapConfiguration,releaseContext:context,
    serverSeatPlan:sides.map(seatKey=>({seatKey,label:seatKey,roleMode:'player',principalType:'human'}))});
  context.resources.roomFactory.verifyAuthority(authority);
  assert.equal(authority.receiptHash,record.authorityHash);
  const rulesRuntime=bind({context,runtime:context.resources.rulesRuntime.create({state:authority.state})});
  const engine=engineFor({rulesRuntime,cryptoOptions:{privateKey:record.privateKey,hmacSecret:record.hmacSecret,keyId:roomId+'-referee',trustLevel:'development_persistent'}});
  const db=new DatabaseSync(dbPath,{readOnly:true});
  try{assert.deepEqual(db.prepare('PRAGMA integrity_check').all().map(r=>r.integrity_check),['ok']);}finally{db.close();}
  store=openStore({filename:dbPath,privatePayloadCodec:codec({key:record.storeKey,keyId:roomId+'-store',trustLevel:'development_persistent'})});
  const head=await store.loadOwnedRoom(roomId), b=head.envelope.matchBinding;
  assert.equal(head.stateRevision,27);assert.equal(head.envelope.stateHash,expected);
  const registered=engine.createMatchBinding({roomId,matchId:b.matchId,gameId:b.gameId,dataVersion:authority.dataVersion,
    dependencies:authority.dependencies,rulesDisplay:authority.rulesDisplay,rngSchemeId:b.rngSchemeId});
  assert.equal(registered.bindingHash,b.bindingHash);
  const publicLog=(await store.readJournal(roomId,'public',0)).filter(x=>x.payload.type==='accepted_transition').map(x=>x.payload.payload);
  assert.equal(publicLog.length,27);
  let fromZero=false;
  const coldStore={...store,loadOwnedRoom:store.loadOwnedRoom,async loadOwnedReplayBundle(id){
    const bundle=await store.loadOwnedReplayBundle(id,{maximumCheckpointStateRevision:-1});
    assert.equal(bundle.latestCheckpoint,null);assert.equal(bundle.initialEnvelope.stateRevision,0);
    const receipts=bundle.privateJournal.filter(x=>x.payload.type==='accepted_transition').map(x=>x.payload.payload.receipt);
    assert.equal(receipts.length,27);
    let prior=bundle.initialEnvelope.stateHash;
    for(const [i,r] of receipts.entries()){
      const published=publicLog[i];assert.equal(r.roomId,id);assert.equal(r.postStateRevision,i+1);
      assert.equal(r.preStateRevision,i);assert.equal(r.preStateHash,prior);prior=r.postStateHash;
      for(const field of ['preStateHash','postStateHash','journalHash','refereeSignature','action']){
        assert.deepEqual(published[field],r[field]);
      }
    }
    assert.equal(prior,expected);fromZero=true;
    return bundle;
  }};
  const runtime=runtimeFor({authorityEngine:engine,roomStore:coldStore,checkpointInterval:1,replayLastTransition:true});
  console.log(seat,'replaying signed r0-r27');
  const result=await runtime.replayRoom({roomId,seatToken:record.credentials[seat].seatToken});
  if(!result.ok)throw Error('COLD_REPLAY_REJECTED '+JSON.stringify({reason:result.reason,code:result.code,message:result.message}));
  assert(fromZero && result.matchesCurrent && !result.checkpointUsedForVerification);
  assert.equal(result.replay.appliedCount,27);assert.equal(result.replayedTailReceiptCount,27);assert.equal(result.receiptCount,27);
  const envelope=result.replay.envelope;assert.equal(envelope.roomId,roomId);assert.equal(envelope.stateRevision,27);
  assert.equal(envelope.stateHash,expected);assert.equal(envelope.journalHeadHash,head.envelope.journalHeadHash);
  const receipt={roomId,seat,from:0,to:27,verifiedSignatures:27,publicPrivateTransitionsMatched:27,checkpointUsed:false,sqliteIntegrity:'ok',snapshot:live,release:release.manifest.manifestHash,bindingHash:b.bindingHash,stateHash:envelope.stateHash,journalHeadHash:envelope.journalHeadHash,lastAction:publicLog.at(-1).action.actionType,round:head.envelope.state.round,phase:head.envelope.state.phase,scores:head.envelope.state.scores};
  const proofDir=baseline?path.join(work,'operations/local-baseline'):work;
  const transitions=publicLog.map(({postStateRevision,action,preStateHash,postStateHash,journalHash})=>({revision:postStateRevision,side:action.sideKey,action:action.actionType,preStateHash,postStateHash,journalHash}));
  fs.writeFileSync(path.join(proofDir,seat+'-signed-chain.public.json'),JSON.stringify(transitions,null,2)+'\n');
  fs.writeFileSync(path.join(proofDir,seat+'-replay.public.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log(JSON.stringify(receipt));
}finally{store?.close();release.close();}
