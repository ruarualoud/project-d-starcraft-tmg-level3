import * as legacy from './poland-equipped-room-v1.mjs';
import {equippedRef,releaseVersion,photonSourceVersion,photonSourceRoomId} from './poland-release-profile.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createOfficialReleaseManifestV2} from '../../packages/source-data/official-release-context-v2.mjs';
import {createOfficialReleaseMatchRuntimeV2,prepareOfficialReleaseMatchRuntimeV2} from '../../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialHumanConfirmedRuntimeV2} from '../../packages/product-composition/official-human-confirmed-runtime-v1.mjs';
import {createWave3ComponentEngineeringAuthorityV1} from '../support/wave3-room-boundary-fixture-v1.mjs';
import {read,polandReferee} from './poland-runtime.mjs';
import {createPolandEquippedRelease,polandRosterOpening} from './poland-equipped-release.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {seedDeployments,describe} from './poland-long-policy.mjs';
import {select} from './poland-policy.mjs';

const root=new URL('../../',import.meta.url);
const output=new URL('equipped-release/',directory);
const json=path=>JSON.parse(fs.readFileSync(new URL(path,root)));
export {equippedStudyId,isEquippedStudy,restoreEquippedPolandRoom} from './poland-equipped-room-v1.mjs';
export async function createEquippedPolandRoom({reuse=true}={}){
  if(releaseVersion==='v1')return legacy.createEquippedPolandRoom({reuse});
  const source=read('input.json');
  const context=await createPolandEquippedRelease(source.context);
  return buildEquippedRoom(source,context,{reuse,candidateVersion:'2.99.12',runtimeRef:equippedRef+'player-runtime.json',roomId:'poland-r1-equipped'});
}

export function buildEquippedRoom(source,context,{reuse,candidateVersion,runtimeRef,roomId}){
  const state=polandRosterOpening(context,source.recipes);
  const prepared=prepareOfficialReleaseMatchRuntimeV2({context,state,candidateVersion});
  const coverage=prepared.rosterCoverage;
  assert.equal(coverage.definitions.length,88);
  assert.equal(coverage.pendingDefinitionCount,0);
  const m=context.manifest;
  const human=createOfficialHumanConfirmedRuntimeV2(prepared.runtime).descriptor;
  const manifest=createOfficialReleaseManifestV2({releaseId:m.releaseId,dataset:context.dataset,snapshot:context.snapshot,
    sourceRevision:json(m.source.sourceRevisionRef),sourceRevisionRef:m.source.sourceRevisionRef,datasetRef:m.source.datasetRef,
    snapshotRef:m.source.snapshotRef,sourcePolicy:m.source.policy,referenceSources:m.source.references,components:{...m.components,
      rulesRuntime:{ref:runtimeRef,version:human.runtimeVersion,
        integrity:{field:'runtimeHash',value:human.runtimeHash}}}});
  const authority=createWave3ComponentEngineeringAuthorityV1({context:{...context,manifest},state:prepared.state,
    scenario:{event:source.source.event,mission:prepared.state.mission.recordKey,rosterRegistry:coverage.rosterRegistryHash,modelCalls:0}});
  const room=polandReferee({originalCore:prepared.runtime,context,manifest,state:prepared.state,authority,roomId,
    audit:source.audit,source:source.source,reuse,expectedRuntimeHash:human.runtimeHash});
  return {room,coverage,manifest,authority,human};
}

export function restorePhotonRevisionRoom(reuse=true){
  assert.equal(releaseVersion,'v2');
  const base='build/fixed-match-budget-v2/equipped-revisions/'+photonSourceVersion+'/';
  const manifest=json(base+'manifest.json'),authority=json(base+'authority.json'),verified=json(base+'verified.public.json');
  assert.equal(authority.releaseManifestHash,manifest.manifestHash);assert.equal(verified.candidateVersion,photonSourceVersion);
  const {context:legacyContext,audit,source}=read('input.json');
  const context=legacy.savedEquippedReleaseContext(legacyContext);
  const originalCore=createOfficialReleaseMatchRuntimeV2({context,state:authority.state,candidateVersion:photonSourceVersion});
  const room=polandReferee({originalCore,reuse,context,manifest,state:authority.state,authority,roomId:photonSourceRoomId,
    audit,source,expectedRuntimeHash:manifest.components.rulesRuntime.integrity.value});
  assert.equal(room.initial.matchBindingHash,verified.binding);
  const first=json(base+'steps/1.json');assert.equal(first.preStateHash,room.initial.stateHash);
  assert.equal(first.previousJournalHash,room.initial.journalHeadHash);
  return room;
}

export function photonRevisionRoom(reuse=true){
  assert.equal(releaseVersion,'v2');
  const source=read('input.json'),context=legacy.savedEquippedReleaseContext(source.context);
  return buildEquippedRoom(source,context,{reuse,candidateVersion:photonSourceVersion,roomId:photonSourceRoomId,
    runtimeRef:'build/fixed-match-budget-v2/equipped-revisions/'+photonSourceVersion+'/runtime.json'});
}

export async function verifyEquippedOpening(){
  if(releaseVersion==='v1')return legacy.verifyEquippedOpening();
  const {room,coverage,human,manifest,authority}=await createEquippedPolandRoom();
  let env=room.initial;
  const prefix=[];
  for(const kind of ['resolve_mission_start_of_round','choose_first_actor']){
    const d=room.menu(env),p=select(room,env,d,prefix);
    assert.equal(describe(d,p).kind,kind);
    const a=room.commit(env,d,p,'opening-'+prefix.length);
    prefix.push(a.receipt);env=a.envelope;
  }
  const d=room.menu(env);
  const branches=[];
  for(const proposal of seedDeployments(room,env,d)){
    const row=describe(d,proposal);
    const applied=room.commit(env,d,proposal,'first-deployment-'+row.hash);
    assert.equal(applied.receipt.preStateHash,env.stateHash);
    assert.notEqual(applied.envelope.stateHash,env.stateHash);
    assert.ok(applied.envelope.state.pieces.find(p=>p.id===row.unit)?.isOnField);
    const replay=room.engine.replay({initialEnvelope:room.initial,journal:[...prefix,applied.receipt]});
    assert.ok(replay.ok,replay.error?.message);
    assert.equal(replay.envelope.stateHash,applied.envelope.stateHash);
    branches.push({proposal,row,receipt:applied.receipt});
  }
  assert.ok(new Set(branches.map(r=>r.receipt.postStateHash)).size>1);
  writeJson(new URL('player-runtime.json',output),human);
  writeJson(new URL('player-manifest.json',output),manifest);
  writeJson(new URL('player-authority.json',output),authority);
  writeJson(new URL('first-deployment.json',output),{initial:room.initial,prefix,root:env,branches});
  const report={manifest:manifest.manifestHash,runtime:human.runtimeHash,binding:env.matchBindingHash,registry:coverage.rosterRegistryHash,
    definitions:coverage.definitions.length,pending:coverage.pendingDefinitionCount,revision:env.stateRevision,root:env.stateHash,round:env.state.round,
    branches:branches.map(({row,receipt})=>({...row,post:receipt.postStateHash,journal:receipt.journalHash})),
    terminalValue:['0/1','1/1'],fullMatchProved:false};
  writeJson(new URL('first-deployment.public.json',output),report);
  return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{const report=await verifyEquippedOpening();console.log(JSON.stringify({definitions:report.definitions,branches:report.branches.length,root:report.root}));}
  catch(e){console.error(e.message,e.detail??'',e.stack?.split('\n').slice(1,6).join('\n'));process.exitCode=1;}
}
