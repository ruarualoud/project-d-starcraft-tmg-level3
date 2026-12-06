import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createOfficialReleaseManifestV2} from '../../packages/source-data/official-release-context-v2.mjs';
import {extendOfficialBattlefieldAssetComponentProfileWithForceWallV2} from '../../packages/source-data/official-battlefield-asset-component-profile-v1.mjs';
import {equippedRef,releaseId} from './poland-release-profile.mjs';
import {WAVE4_ALARAK_RELEASE} from '../../packages/source-data/wave4-player-source-rulings-v1.mjs';
import {atomicWrite} from '../lib/development-context.mjs';
import {fileURLToPath} from 'node:url';
import {createOfficialStandard2000BalancedTerrainPlanV1,prepareOfficialStandardEngineeringOpeningV1} from '../../packages/product-composition/official-standard-room-factory-v1.mjs';
import {deploymentKey,scenario} from './poland-scenario.mjs';

const root=new URL('../../',import.meta.url);
const read=ref=>JSON.parse(fs.readFileSync(new URL(ref,root)));
function inheritedIdentities(context){
  const current=context.resources.abilityIdentities;
  assert.equal(context.manifest.components.abilityIdentities.integrity.value,current.identityCatalogueHash);
  const {identityCatalogueHash,...body}=current;
  assert.equal(hash(body),identityCatalogueHash);
  const ref=read('content/source-releases/wave3-20261112-catalogue-release-v2.json').components.abilityIdentities;
  const folder='content/release-inputs/wave3-human-v1/';
  const entry=read(folder+'index.json')[ref.ref];
  const bytes=gunzipSync(fs.readFileSync(new URL(folder+entry.file,root)));
  assert.equal(bytes.length,entry.length);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
  const {identityCatalogueHash:priorHash,...prior}=JSON.parse(bytes);
  assert.equal(hash(prior),priorHash);
  assert.equal(priorHash,ref.integrity.value);
  const definitions=new Map(current.definitions.map(d=>[d.definitionId,d]));
  const bridges=new Map(current.aliases.filter(a=>a.sourceSnapshotHash===prior.sourceSnapshotHash).map(a=>[a.definitionId,a.sourceFeatureHash]));
  const unchanged=new Set(prior.definitions.filter(d=>bridges.get(d.definitionId)===d.sourceFeatureHash
    && definitions.get(d.definitionId)?.behaviorHash===d.behaviorHash).map(d=>d.definitionId));
  const snapshots=new Set(current.aliases.map(a=>a.sourceSnapshotHash));
  const inherited=prior.aliases.filter(a=>!snapshots.has(a.sourceSnapshotHash)&&unchanged.has(a.definitionId));
  const result={...body,aliases:[...body.aliases,...inherited]};
  return {...result,identityCatalogueHash:hash(result)};
}
export function polandTerrainPlan(){
  const plan=createOfficialStandard2000BalancedTerrainPlanV1();
  if(scenario==='acropolis'){
    plan.planId='poland-acropolis-balanced-v1';
    plan.fireLanes=plan.fireLanes.map((lane,i)=>({...lane,start:{x:i?44:10,y:0},end:{x:i?44:10,y:36}}));
  }
  return plan;
}
export function polandRosterOpening(context,recipes){
  return prepareOfficialStandardEngineeringOpeningV1({releaseContext:context,dataset:context.dataset,snapshot:context.snapshot,
    recipes,terrainPlan:polandTerrainPlan(),deploymentRecordKey:deploymentKey,missionRecordKey:'faction_cards:mission_hold_position',roomId:'poland-r1-search'});
}
export async function createPolandEquippedRelease(context){
  const previous=context.manifest;
  assert.equal(previous.releaseId,WAVE4_ALARAK_RELEASE);
  const refs='content/source-releases/';
  const history=refs+'wave4-20261127/compatibility/wave3-';
  const battlefieldAssets=extendOfficialBattlefieldAssetComponentProfileWithForceWallV2({
    context,profile:context.resources.battlefieldAssets,
    reference:read(refs+'wave3-20261121-force-wall-assembly-reference-v1.json'),
    historicalSource:{dataset:read(history+'dataset.json'),snapshot:read(history+'snapshot.json')},
  });
  const directory=equippedRef;
  const ref=directory+'battlefieldAssets.json';
  const abilityIdentities=inheritedIdentities(context);
  const resources={...context.resources,battlefieldAssets,abilityIdentities};
  const identityRef=directory+'abilityIdentities.json';
  const manifest=createOfficialReleaseManifestV2({releaseId,
    dataset:context.dataset,snapshot:context.snapshot,sourceRevision:read(previous.source.sourceRevisionRef),
    sourceRevisionRef:previous.source.sourceRevisionRef,datasetRef:previous.source.datasetRef,snapshotRef:previous.source.snapshotRef,
    referenceSources:previous.source.references,sourcePolicy:previous.source.policy,components:{...previous.components,
      abilityIdentities:{ref:identityRef,version:'2',integrity:{field:'identityCatalogueHash',value:abilityIdentities.identityCatalogueHash}},
      battlefieldAssets:{ref,version:battlefieldAssets.semanticVersion,integrity:{field:'profileHash',value:battlefieldAssets.profileHash}}}});
  fs.mkdirSync(new URL(directory,root),{recursive:true});
  await atomicWrite(fileURLToPath(new URL(ref,root)),JSON.stringify(battlefieldAssets));
  await atomicWrite(fileURLToPath(new URL(identityRef,root)),JSON.stringify(abilityIdentities));
  await atomicWrite(fileURLToPath(new URL(directory+'manifest.json',root)),JSON.stringify(manifest));
  return {...context,resources,manifest};
}
