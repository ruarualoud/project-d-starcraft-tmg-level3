import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';
import {publishWave4DualAuthoredSimulation as publish} from './support/wave4-dual-authored-simulation-release.mjs';
import {assertPersistedWave4RoomReleaseV1 as guard} from './support/wave4-frozen-match-release-guard-v1.mjs';
import {candidateRoomRecipe} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored'),watch=path.join(base,'watch'),roomId='authored-2e06ce5dea965b596e78ba81c980e78957d044ed';
const opening=JSON.parse(await fs.readFile(path.join(base,'rooms',roomId,'opening.public.json'),'utf8'));
const snapshots=Object.fromEntries(await Promise.all(['player1','player2'].map(async seat=>{const s=JSON.parse(await fs.readFile(path.join(base,'workspace/decision-product-journeys',opening.identity.seats[seat].workflowId,'acceptance.json.published/snapshot.json'),'utf8'));assert.equal(hash(s.candidateInput),opening.identity.seats[seat].armyHash);assert.equal(s.plan.planHash,opening.identity.seats[seat].planHash);return [seat,s];})));
const release=await publish({root,directory:path.join(base,'rule-hotfix-candidates','official-zone-v1','release')});
try{
 assert.notEqual(release.manifest.manifestHash,opening.identity.release.manifestHash);
 const newRelease={...opening.identity.release,releaseId:release.manifest.releaseId,manifestHash:release.manifest.manifestHash};
 const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
 const identity={...opening.identity,release:newRelease,repairLineage:{originalRoomId:roomId,sourceRevision:4,reason:'official_enemy_zone_complete_base_and_boundary_check'}};
 const candidateRoomId='authored-'+hash(identity).slice(0,40);const recipes=Object.fromEntries(Object.entries(snapshots).map(([seat,s])=>[seat,candidateRoomRecipe(s.candidateInput)]));
 const authority=context.resources.roomFactory.create({roomId:candidateRoomId,recipes,mapConfiguration:opening.identity.mapConfiguration,releaseContext:context,serverSeatPlan:['player1','player2'].map(seatKey=>({seatKey,label:seatKey,roleMode:'player',principalType:'human'}))});context.resources.roomFactory.verifyAuthority(authority);
 await assert.rejects(()=>guard(base,release.manifest.manifestHash),/WAVE4_FROZEN_MATCH_RELEASE_MISMATCH/);
 const output={schemaVersion:'original_roster_hotfix_new_freeze_preflight_v1',passed:true,originalRoomId:roomId,originalManifestHash:opening.identity.release.manifestHash,newManifestHash:release.manifest.manifestHash,newReleaseId:release.manifest.releaseId,candidateRoomId,actualRoomCreated:false,newInitialAuthorityReceiptHash:authority.receiptHash,originalArmyHashes:Object.fromEntries(Object.entries(opening.identity.seats).map(([s,v])=>[s,v.armyHash])),originalPlanHashes:Object.fromEntries(Object.entries(opening.identity.seats).map(([s,v])=>[s,v.planHash])),originalMapConfigurationRetained:true,originalRoomBlockedUnderNewFreeze:true,r4TransferImplemented:false,providerCalls:0,roomMutationCalls:0,trainingTruth:false};await atomicWrite(path.join(watch,'hotfix-new-freeze-preflight.public.json'),JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify(output));
}finally{release.close();}
