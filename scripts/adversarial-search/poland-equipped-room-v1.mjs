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
import {equippedRef} from './poland-release-profile.mjs';
import {seedDeployments,describe} from './poland-long-policy.mjs';
import {select} from './poland-policy.mjs';

const root=new URL('../../',import.meta.url);
const output=new URL('equipped-release/',directory);
const json=path=>JSON.parse(fs.readFileSync(new URL(path,root)));
export const equippedStudyId='poland-r1-equipped-study';
export function isEquippedStudy(id){
  return id==='poland-r1-equipped'||id===equippedStudyId||/^poland-r1-equipped-e(?:0|[1-9]\d{0,3})(?:-[a-f0-9]{12})?$/.test(id);
}
export function savedEquippedReleaseContext(legacy){
  const release=json(equippedRef+'manifest.json');
  return {...legacy,manifest:release,resources:{...legacy.resources,
    battlefieldAssets:json(release.components.battlefieldAssets.ref),abilityIdentities:json(release.components.abilityIdentities.ref)}};
}
export function restoreEquippedPolandRoom({reuse=true}={}){
  const {context:legacy,audit,source}=read('input.json');
  const artifact=name=>JSON.parse(fs.readFileSync(new URL(name+'.json',output)));
  const manifest=artifact('player-manifest'),authority=artifact('player-authority');
  assert.equal(authority.releaseManifestHash,manifest.manifestHash);
  const context=savedEquippedReleaseContext(legacy);
  const originalCore=createOfficialReleaseMatchRuntimeV2({context,state:authority.state,candidateVersion:'2.99.12'});
  const room=polandReferee({originalCore,reuse,context,manifest,state:authority.state,authority,
    roomId:'poland-r1-equipped',audit,source,expectedRuntimeHash:manifest.components.rulesRuntime.integrity.value});
  const proof=artifact('first-deployment.public');
  assert.equal(proof.binding,room.initial.matchBindingHash);
  const first=artifact('first-deployment');
  assert.equal(first.initial.stateHash,room.initial.stateHash);
  const replay=room.engine.replay({initialEnvelope:room.initial,journal:first.prefix});
  assert.ok(replay.ok,replay.error?.message);
  assert.equal(replay.envelope.stateHash,proof.root);
  return {room,authority,root:replay.envelope,branches:first.branches};
}
export async function createEquippedPolandRoom({reuse=true}={}){
  const source=read('input.json');
  const context=await createPolandEquippedRelease(source.context);
  const state=polandRosterOpening(context,source.recipes);
  const prepared=prepareOfficialReleaseMatchRuntimeV2({context,state,candidateVersion:'2.99.12'});
  const coverage=prepared.rosterCoverage;
  assert.equal(coverage.definitions.length,88);
  assert.equal(coverage.pendingDefinitionCount,0);
  const m=context.manifest;
  const human=createOfficialHumanConfirmedRuntimeV2(prepared.runtime).descriptor;
  const manifest=createOfficialReleaseManifestV2({releaseId:m.releaseId,dataset:context.dataset,snapshot:context.snapshot,
    sourceRevision:json(m.source.sourceRevisionRef),sourceRevisionRef:m.source.sourceRevisionRef,datasetRef:m.source.datasetRef,
    snapshotRef:m.source.snapshotRef,sourcePolicy:m.source.policy,referenceSources:m.source.references,components:{...m.components,
      rulesRuntime:{ref:'build/fixed-match-budget/equipped-release/player-runtime.json',version:human.runtimeVersion,
        integrity:{field:'runtimeHash',value:human.runtimeHash}}}});
  const authority=createWave3ComponentEngineeringAuthorityV1({context:{...context,manifest},state:prepared.state,
    scenario:{event:source.source.event,mission:prepared.state.mission.recordKey,rosterRegistry:coverage.rosterRegistryHash,modelCalls:0}});
  const room=polandReferee({originalCore:prepared.runtime,context,manifest,state:prepared.state,authority,roomId:'poland-r1-equipped',
    audit:source.audit,source:source.source,reuse,expectedRuntimeHash:human.runtimeHash});
  return {room,coverage,manifest,authority,human};
}

export async function verifyEquippedOpening(){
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
