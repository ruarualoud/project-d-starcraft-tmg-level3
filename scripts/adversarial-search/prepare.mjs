import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {compileWave4PvpDataCandidate} from '../compile-wave4-pvp-data-candidate.mjs';
import {prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY}
  from '../../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createWave4PvpScopedTableV1, WAVE4_ALARAK_SCOPE} from '../support/wave4-pvp-scoped-table-v1.mjs';
import {createOfficialCharacteristicStatusComponentRuntimeV2} from '../../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import {createOfficialEngineeringScopedRoundRuntimeV1} from '../../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialHumanConfirmedRuntimeV2} from '../../packages/product-composition/official-human-confirmed-runtime-v1.mjs';
import {createOfficialReleaseManifestV2} from '../../packages/source-data/official-release-context-v2.mjs';
import {createOfficialReleaseRosterStateV2} from '../../packages/product-composition/official-release-roster-state-v2.mjs';
import {prepareOfficialCurrentProductFirstRoundV1} from '../../packages/product-composition/official-first-round-setup-v1.mjs';
import {OFFICIAL_FIREBAT_STIMPACK_ID} from '../../packages/source-data/official-firebat-source-v1.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const out=new URL('../../build/adversarial-search-v4/',import.meta.url);
await fs.mkdir(out,{recursive:true});
const inputs=await compileWave4PvpDataCandidate(root,{includeBattlefieldAssets:true,includeReviewedBurrow:true,includePlayerRulings:true,includeAlarak:true});
const recipes=Object.fromEntries(['player1','player2'].map((side,i)=>[side,{
  factionRecordKey:i?'tactical_cards:khalai':'tactical_cards:raynor_s_raiders',tacticalCardRecordKeys:[],
  units:[{unitInstanceId:i?'defender':'attacker',recordKey:i?'army_units:immortal':'army_units:jim_raynor',compositionKind:'small',upgradeNames:i?['Shield Overcharge']:[]}],
}]));
const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:inputs.context,dataset:inputs.dataset,snapshot:inputs.snapshot,
  roomId:'starcraft-search-immortal-v1',recipes,armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
const candidates=Object.entries(recipes).map(([sideKey,r])=>({...r,sideKey,scaleId:'Standard',mineralBudget:2000,
  units:r.units.map(({upgradeNames,...u})=>({...u,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))}));
const scene=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_ALARAK_SCOPE});
// The generic Wave4 table's list contains new Wave4 definitions. Select the unchanged
// Immortal sources too; use the release's existing roster/family constructors, never custom effects.
const immortal=inputs.context.resources.abilityIdentities.definitions.filter(row=>row.recordKey==='army_units:immortal');
const reactionIds=immortal.filter(row=>/shield-overcharge|improved-barrier/.test(row.definitionId)).map(row=>row.definitionId);
const characteristicIds=immortal.filter(row=>/\/indomitable-/.test(row.definitionId)).map(row=>row.definitionId);
if(reactionIds.length!==2)throw Error('FROZEN_IMMORTAL_REACTION_DEFINITIONS_REQUIRED');
if(characteristicIds.length!==1)throw Error('FROZEN_IMMORTAL_CHARACTERISTIC_DEFINITION_REQUIRED');
// Same lifecycle provider used by the generic v31 engineering composition. There is no Firebat in either roster.
characteristicIds.push(OFFICIAL_FIREBAT_STIMPACK_ID);
scene.sourceDefinitionIds=[...reactionIds,...characteristicIds];
scene.roundDefinitionIds=scene.sourceDefinitionIds;
const roster=createOfficialReleaseRosterStateV2({context:inputs.context,sourceDefinitionIds:scene.sourceDefinitionIds,
  candidatesBySide:Object.fromEntries(candidates.map(row=>[row.sideKey,row])),
  reactionDefinitionIds:reactionIds,characteristicDefinitionIds:characteristicIds,
  includeMelee:true,includeAbilitySourcePhases:true,includeCharacteristicConsumers:true,canonicalResourceTypes:true});
scene.state=prepareOfficialCurrentProductFirstRoundV1({...opening,...roster.state,
  officialPhasePassHandoff:scene.state.officialPhasePassHandoff,officialFaqReactionPolicy:scene.state.officialFaqReactionPolicy,
  officialModelGapTransitPolicy:scene.state.officialModelGapTransitPolicy});
scene.characteristicRuntimeDefinitionIds=characteristicIds;
scene.runtimeOptions={includeRanged:true,includeMelee:true,includeArmourChoices:true,includePrecisionChoices:true,
  includeReleasePhaseControl:true,includeArmourReactions:true,includeTargetReactions:true};
const native=createOfficialCharacteristicStatusComponentRuntimeV2({context:inputs.context,spatialState:scene.state,
  definitionIds:scene.characteristicRuntimeDefinitionIds,sourceDefinitionIds:scene.sourceDefinitionIds,...scene.runtimeOptions});
console.log('Native construction facts',JSON.stringify({engineering:inputs.context.allowEngineeringEstimatedGeometry,
  lifecycle:typeof native.lifecycle,spatial:!!native.spatial,ranged:!!native.ranged,melee:!!native.melee,
  selected:scene.roundDefinitionIds,count:native.catalogue?.definitionSelection,definitions:native.catalogue?.definitions.map(d=>d.definitionId)}));
const runtime=createOfficialHumanConfirmedRuntimeV2(createOfficialEngineeringScopedRoundRuntimeV1({context:inputs.context,
  state:scene.state,nativeActions:native,definitionIds:scene.roundDefinitionIds}));
const m=inputs.context.manifest;
const manifest=createOfficialReleaseManifestV2({releaseId:m.releaseId,dataset:inputs.dataset,snapshot:inputs.snapshot,
  sourceRevision:await inputs.read(m.source.sourceRevisionRef),datasetRef:m.source.datasetRef,snapshotRef:m.source.snapshotRef,
  sourceRevisionRef:m.source.sourceRevisionRef,sourcePolicy:m.source.policy,referenceSources:m.source.references,
  components:{...m.components,rulesRuntime:{ref:'component-runtime/'+runtime.descriptor.runtimeHash,
    version:runtime.descriptor.runtimeVersion,integrity:{field:'runtimeHash',value:runtime.descriptor.runtimeHash}}}});
const bundle={schema:'starcraft-adversarial-search-input/v1',baseline:'ea0e75fe872e8b5a7613dc2b0a6e74ee1ebc6fd2',
  abilityScope:WAVE4_ALARAK_SCOPE,recipes,scene,context:inputs.context,manifest,runtimeDescriptor:runtime.descriptor,
  candidateManifestHash:m.manifestHash,modelCalls:0,trainingTruth:false};
await fs.writeFile(new URL('engine-input.json',out),JSON.stringify(bundle)+'\n');
console.log(JSON.stringify({releaseId:m.releaseId,candidateManifestHash:m.manifestHash,manifestHash:manifest.manifestHash,
  runtimeHash:runtime.descriptor.runtimeHash,phase:scene.state.phase,pieces:scene.state.pieces.map(p=>({id:p.id,models:p.models.length})),bytes:JSON.stringify(bundle).length},null,2));
