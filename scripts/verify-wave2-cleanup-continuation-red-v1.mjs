import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { atomicWrite } from './lib/development-context.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const base='build/ticket-28-wave2-capabilities-20261113-v1/';
const read=async ref=>JSON.parse(await fs.readFile(path.join(root,ref),'utf8'));
const store=createSqliteOfficialReleaseStoreV1({filename:path.join(root,base,'nerazim-darkness-cleanup/releases.sqlite')});
try {
 const resolver=createOfficialReleaseResolverV2({store,loadArtifact:read});
 const context=await resolver.resolve({releaseId:'wave3-nerazim-darkness-cleanup-darkness-clear-v1',purpose:'area_ability_component'});
 const original=(await read(base+'nerazim-darkness-cleanup/darkness-clear/cleanup-input.json')).state;
 const ready=structuredClone(original);
 ready.cardResources.player1.find(row=>row.officialCardRecordKey==='tactical_cards:nerazim').readiness='ready';
 const prior=structuredClone(ready);
 const runtime=createOfficialCharacteristicStatusComponentRuntimeV2({context,spatialState:ready,definitionIds:ready.officialCharacteristicStatusFamilySourceBundle.definitionIds,includeMelee:true});
 assert.throws(()=>runtime.lifecycle(ready,{eventKind:'cleanup_and_refresh'}),/CHARACTERISTIC_CLEANUP_HIDDEN_REACTION_CONTINUATION_UNSUPPORTED/);
 assert.deepEqual(ready,prior);
 await atomicWrite(path.join(root,base,'nerazim-cleanup-continuation/red.json'),JSON.stringify({expectedGapReproduced:true,error:'CHARACTERISTIC_CLEANUP_HIDDEN_REACTION_CONTINUATION_UNSUPPORTED',version:runtime.descriptor.runtimeVersion,originalSourceRef:base+'nerazim-darkness-cleanup/darkness-clear/cleanup-input.json',readyConditionDeclared:true,inputUnchanged:true,nativeTransitions:0,modelCalls:0},null,2)+'\n');
 console.log('Observed existing ready-source cleanup rejection, input unchanged');
} finally {store.close();}
