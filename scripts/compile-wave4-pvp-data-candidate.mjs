import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileWave4Firebat} from './compile-wave4-firebat.mjs';
import {compileWave4Reaver} from './compile-wave4-reaver.mjs';
import {WAVE4_ADDED_CARD_RECORD_KEYS} from './compile-wave4-added-cards.mjs';
import {createOfficialReleaseManifestV2,createOfficialReleaseResolverV2} from '../packages/source-data/official-release-context-v2.mjs';
import {createSqliteOfficialReleaseStoreV1} from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import {createOfficialArmyBuilderCatalogueV2} from '../packages/source-data/official-army-builder-catalogue-v2.mjs';
import {createOfficialUnitCardSupplyDataBundleV2} from '../packages/source-data/official-unit-card-supply-data-bundle-v1.mjs';
import {compileOfficialAbilityIdentityCatalogueV2} from '../packages/source-data/official-ability-identity-v2.mjs';
import {reviewOfficialTalDarimThresholdIdentityV1} from '../packages/source-data/official-tal-darim-threshold-source-v1.mjs';
import { WAVE4_NATIVE_INFESTED_RECORDS, verifyWave4InfestedRulesPair, wave4PlayerSourceAdmission } from '../packages/source-data/wave4-player-source-rulings-v1.mjs';
import {createOfficialEngineeringImageGeometryV1,createOfficialEngineeringReferenceModelGeometryV1,getOfficialReleaseModelBaseGeometryBundleV2} from '../packages/source-data/official-model-base-geometry-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {verifyOfficialBlastTemplateGeometryAssetV1} from '../packages/product-composition/official-blast-template-coverage-runtime-v1.mjs';
import {createOfficialBattlefieldAssetComponentProfileV1,createOfficialBattlefieldAssetComponentProfileV2,
  extendOfficialBattlefieldAssetComponentProfileWithBurrowV2,getOfficialReleaseBattlefieldAssetComponentProfileV2}
  from '../packages/source-data/official-battlefield-asset-component-profile-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

export const WAVE4_PVP_DATA_CANDIDATE_DIRECTORY='build/wave4-web/pvp-data-candidate-v1';

export async function compileWave4PvpDataCandidate(root,{includeBattlefieldAssets=false,includeReviewedBurrow=false,includePlayerRulings=false,includeAlarak=false}={}){
  assert.ok(!includeReviewedBurrow||includeBattlefieldAssets);
  assert.ok(!includePlayerRulings || includeReviewedBurrow);
  assert.ok(!includeAlarak || includePlayerRulings);
  const version=includeAlarak?'v5':includePlayerRulings?'v4':includeReviewedBurrow?'v3':includeBattlefieldAssets?'v2':'v1';
  const directory=`build/wave4-web/pvp-data-candidate-${version}`;
  const releaseId='wave4-u98-c88-r50-pvp-data-engineering-'+version;
  const baseInputs=await compileWave4Firebat(root,{releaseId,directory});
  const inputs=await compileWave4Reaver(root,{baseInputs,includeScarabGeometry:true,includeTalDarimVariantGeometry:true});
  const {dataset,snapshot,read}=inputs;
  const registry=reviewOfficialTalDarimThresholdIdentityV1(inputs);
  const historical=await read('content/source-releases/wave4-20261127/compatibility/wave3-dataset.json');
  const blastTemplate=await read('content/source-releases/wave3-20261113-blast-template-v1.json');
  verifyOfficialBlastTemplateGeometryAssetV1(blastTemplate,{
    sourceSnapshotHash:historical.sourceSnapshotHash,normalizedDatasetHash:historical.datasetHash,
  });
  for(const key of [blastTemplate.scope.recordKey,'rules_sections:iuUyObNTQ2M8xK4IUqzC']){
    const previousRecord=historical.recordsByKey[key],currentRecord=dataset.recordsByKey[key];
    assert.ok(previousRecord&&currentRecord,'WAVE4_BLAST_TEMPLATE_RECORD_MISSING:'+key);
    assert.equal(currentRecord.sourceRecordHash,previousRecord.sourceRecordHash,'WAVE4_BLAST_TEMPLATE_SOURCE_CHANGED:'+key);
    assert.equal(currentRecord.payloadHash,previousRecord.payloadHash,'WAVE4_BLAST_TEMPLATE_RULE_CHANGED:'+key);
  }
  const {assetHash,...historicalTemplateBody}=blastTemplate;
  const blastTemplateBody={...historicalTemplateBody,
    sourceSnapshotHash:dataset.sourceSnapshotHash,normalizedDatasetHash:dataset.datasetHash};
  const pvpBlastTemplateGeometryAsset={...blastTemplateBody,assetHash:hash(blastTemplateBody)};
  const identities=compileOfficialAbilityIdentityCatalogueV2({dataset,registry,historicalDatasets:[historical]});
  const previous=inputs.context.manifest;
  const revision=await read(previous.source.sourceRevisionRef);
  const manifestFor=components=>createOfficialReleaseManifestV2({
    releaseId,dataset,snapshot,sourceRevision:revision,sourceRevisionRef:previous.source.sourceRevisionRef,
    datasetRef:previous.source.datasetRef,snapshotRef:previous.source.snapshotRef,
    sourcePolicy:previous.source.policy,referenceSources:previous.source.references,components,
  });
  const artifacts={...inputs.artifacts,abilityIdentities:identities};
  let components={...previous.components,abilityIdentities:{
    ref:directory+'/abilityIdentities.json',version:'2',
    integrity:{field:'identityCatalogueHash',value:identities.identityCatalogueHash},
  }};
  const context={...inputs.context,manifest:manifestFor(components),resources:artifacts};
  const nativeUnits = includePlayerRulings ? Object.keys(WAVE4_NATIVE_INFESTED_RECORDS) : [];
  for (const recordKey of nativeUnits) {
    verifyWave4InfestedRulesPair(dataset, recordKey);
    artifacts.geometry = createOfficialEngineeringReferenceModelGeometryV1({ context, baseGeometry: artifacts.geometry, recordKey });
  }
  if (includeAlarak) {
    const estimate = await read('content/source-releases/wave4-20261127/geometry-engineering/alarak-base-estimate.json');
    artifacts.geometry = createOfficialEngineeringImageGeometryV1({ context, baseGeometry:artifacts.geometry, estimate });
    nativeUnits.push(estimate.recordKey);
  }
  if (nativeUnits.length) {
    components = { ...components, geometry: { ...components.geometry, ref: directory+'/geometry.json',
      integrity: { field: 'bundleHash', value: artifacts.geometry.bundleHash } } };
    context.manifest = manifestFor(components);
  }
  const sourceRecordKeys=[...new Set([...artifacts.armyBuilder.catalogueSelection.selectedRecordKeys,...WAVE4_ADDED_CARD_RECORD_KEYS,...nativeUnits])].sort();
  artifacts.armyBuilder=createOfficialArmyBuilderCatalogueV2({
    dataset,snapshot,releaseContext:context,
    legacyPolicyBundle:await read('content/source-releases/wave3-20261112-army-builder-v2.json'),sourceRecordKeys,
  });
  artifacts.unitCharacteristics=createOfficialUnitCardSupplyDataBundleV2({
    dataset,snapshot,releaseContext:context,modelBaseGeometryDataBundle:artifacts.geometry,
    armyBuilderUnitDataBundle:artifacts.armyBuilder.armyResourceBudgetDataBundle.factionArmyEligibilityDataBundle.unitDataBundle,
  });
  const rebuiltComponents=Object.fromEntries(['armyBuilder','unitCharacteristics'].map(name=>[name,{
    ref:directory+'/'+name+'.json',version:'2.0.0',integrity:{field:'bundleHash',value:artifacts[name].bundleHash},
  }]));
  if(includeBattlefieldAssets){
    artifacts.battlefieldAssets=createOfficialBattlefieldAssetComponentProfileV2({context,
      legacyProfile:createOfficialBattlefieldAssetComponentProfileV1(),references:inputs.componentReferences});
    if(includeReviewedBurrow){
      const [confirmation,historicalSnapshot]=await Promise.all([
        read('content/source-releases/wave3-20261116-deep-tunnel-dimension-v1.json'),
        read('content/source-releases/wave4-20261127/compatibility/wave3-snapshot.json'),
      ]);
      artifacts.battlefieldAssets=extendOfficialBattlefieldAssetComponentProfileWithBurrowV2({context,
        profile:artifacts.battlefieldAssets,confirmation,historicalSource:{dataset:historical,snapshot:historicalSnapshot}});
    }
    rebuiltComponents.battlefieldAssets={ref:directory+'/battlefieldAssets.json',
      version:artifacts.battlefieldAssets.semanticVersion,
      integrity:{field:'profileHash',value:artifacts.battlefieldAssets.profileHash}};
  }
  context.manifest=manifestFor({...components,...rebuiltComponents});
  return {...inputs,...(includePlayerRulings ? {sourceAdmission:wave4PlayerSourceAdmission(inputs.inventory)} : {}),historicalDataset:historical,registry,identities,artifacts,context,pvpBlastTemplateGeometryAsset,fullMatchAdmission:false};
}

const unit=(unitInstanceId,key,compositionKind='small',upgradeNames=[])=>({
  unitInstanceId,recordKey:'army_units:'+key,compositionKind,upgrades:upgradeNames.map(upgradeName=>({upgradeName})),
});
function roster(sideKey,scaleId,mineralBudget,faction,cards,units){
  return {sideKey,scaleId,mineralBudget,factionRecordKey:'tactical_cards:'+faction,
    tacticalCardRecordKeys:cards.map(card=>'tactical_cards:'+card),units};
}

export function createWave4PvpRosterCandidates({firebatFlamerUpgrade=false,siegeTemplateDemo=false,stukovCombatDemo=false,
  fireWallDemo=false,reaverDemo=false,talDarimStandard=false}={}){
  return [
    roster('player1','Skirmish',500,'tal_darim',['forge'],[unit('slayer','slayer__stalker_','large'),
      unit('zealot','zealot','small',['My Life for Aiur','Leg Enhancements','We Stand as One'])]),
    roster('player2','Skirmish',500,'terran_armed_forces',['barracks__reactor_'],[
      ...(fireWallDemo?[unit('firebat','firebat','small',['Need A Light?','Incinerator Gauntlets']),
        unit('marauder','marauder'),unit('medic','medic','small',['Stabilizer Medpacks'])]
        :firebatFlamerUpgrade
        ?[unit('firebat','firebat','small',['Need A Light?']),unit('firebat-support','firebat')]
        :[unit('firebat','firebat'),unit('marine','marine','small',['Grenades - Frag'])]),
      ...(!fireWallDemo?[unit('marauder','marauder')]:[])]),
    talDarimStandard?roster('player1','Standard',2000,'tal_darim',['forge','templar_archives','warp_prism'],[
      unit('slayer','slayer__stalker_','large'),unit('zealot','zealot','small',['My Life for Aiur','Leg Enhancements','We Stand as One']),
    ]):reaverDemo?roster('player1','Standard',2000,'nerazim',['gateway','robotics_support_bay','nexus'],[
      unit('reaver','reaver','small',['Solarite Scarab','Phasing Scarab','Shuttle']),unit('zealot','zealot'),
    ]):siegeTemplateDemo?roster('player1','Standard',2000,'terran_armed_forces',['armory'],[
      unit('siege','siege_tank','small',['Mode Transformation','Shaped Blast','Smart Shells']),
      unit('firebat','firebat','small',fireWallDemo?['Need A Light?','Incinerator Gauntlets']:['Need A Light?']),
      ...(stukovCombatDemo?[unit('raven','raven')]:[]),
    ]):roster('player1','Standard',2000,'nerazim',['gateway','robotics_support_bay'],
      [unit('reaver','reaver','small',['Solarite Scarab','Phasing Scarab']),unit('zealot','zealot')]),
    roster('player2','Standard',2000,'stukov_s_forces',['infested_barracks','infested_command_center','healing_pathogen'],
      [unit('infested_marine','infested_marine','small',stukovCombatDemo?['Wild Mutation','Plagued Munitions','Burrow Ambush']:[]),
        unit('goliath','goliath'),
        ...(stukovCombatDemo?[unit('stukov','stukov')]:[]),
        ...(siegeTemplateDemo?[unit('infested_trooper','infested_trooper')]:[])]),
  ];
}

export function createWave4PvpFullBudgetStandardRosters(){
  const fullZealotUpgrades=['My Life for Aiur','Leg Enhancements','We Stand as One'];
  const marineUpgrades=['Burrow Ambush','Plagued Munitions'];
  return [
    roster('player1','Standard',2000,'tal_darim',['forge','templar_archives','warp_prism','nexus','warp_gate'],[
      unit('slayer','slayer__stalker_','large'),
      ...[1,2,3].map(i=>unit('zealot-'+i,'zealot','small',fullZealotUpgrades)),
      unit('zealot-4','zealot','small',fullZealotUpgrades.slice(1)),
      unit('adept-1','adept'),unit('adept-2','adept'),unit('sentry-1','sentry'),unit('sentry-2','sentry'),unit('artanis','artanis'),
    ]),
    roster('player2','Standard',2000,'stukov_s_forces',['infested_barracks','infested_command_center','healing_pathogen','hive','lair','overlord','spawning_pool__six_pool_'],[
      unit('infested-marine-1','infested_marine','small',[...marineUpgrades,'Infested Missile Launcher - Acid Blast']),
      unit('infested-marine-2','infested_marine','small',marineUpgrades),
      ...[3,4,5].map(i=>unit('infested-marine-'+i,'infested_marine')),
      unit('goliath','goliath','small',['Ares-Class Targeting System']),
      unit('infested-trooper-1','infested_trooper'),unit('infested-trooper-2','infested_trooper'),
      unit('siege-tank','siege_tank','small',['Mode Transformation','Shaped Blast','Smart Shells']),
      unit('stukov','stukov'),
    ]),
  ];
}

export function createWave4PvpCocoonSkirmishRosters(){
  const firebat=createWave4PvpRosterCandidates({fireWallDemo:true})
    .find(row=>row.sideKey==='player2'&&row.scaleId==='Skirmish');
  return [
    {...firebat,sideKey:'player1'},
    roster('player2','Skirmish',500,'zerg_swarm',['accelerating_creep','cocoon'],[
      unit('roach','roach'),unit('hydralisk','hydralisk','small',['Ancillary Carapace']),
      unit('zergling','zergling','small',['Adrenal Glands']),
    ]),
  ];
}

export function createWave4PvpRoachlingSkirmishRosters(){
  const [firebat]=createWave4PvpCocoonSkirmishRosters();
  return [firebat,roster('player2','Skirmish',500,'zerg_swarm',
    ['accelerating_creep','hatchery'],[
      unit('corpser','corpser__roach_'),unit('zergling','zergling'),unit('defiler','defiler'),
    ])];
}

export function createWave4PvpFireWallTokenSkirmishRosters({watchers=false}={}){
  const [firebat]=createWave4PvpCocoonSkirmishRosters();
  return [firebat,roster('player2','Skirmish',500,'nerazim',watchers?['gateway','observer']:['gateway'],[
    ...(watchers?[unit('watchers','nerazim_watchers__adept_'),unit('sentry','sentry')]
      :[unit('adept','adept','small',['Guidance']),unit('zealot','zealot')]),
    unit('stalker','stalker'),
  ])];
}

export function createWave4PvpFireWallTokenStandardRosters(){
  const terran=createWave4PvpRosterCandidates({siegeTemplateDemo:true,fireWallDemo:true})
    .find(row=>row.sideKey==='player1'&&row.scaleId==='Standard');
  const [,zerg]=createWave4PvpCocoonStandardRosters();
  return [{...terran,
    tacticalCardRecordKeys:['armory','barracks__reactor_','factory','academy','supply_depot'].map(key=>'tactical_cards:'+key),
    units:[...terran.units,unit('raynor','jim_raynor'),unit('goliath','goliath'),unit('raven','raven'),
      unit('medic-1','medic'),unit('marauder','marauder','large'),unit('marine','marine','large'),
      unit('firebat-reserve','firebat'),unit('medic-2','medic')],
  },zerg];
}

export function createWave4PvpCocoonStandardRosters(){
  return [
    roster('player1','Standard',2000,'nerazim',['gateway','robotics_support_bay','nexus','warp_gate','templar_archives'],[
      unit('reaver','reaver','small',['Solarite Scarab','Phasing Scarab','Shuttle']),
      unit('immortal','immortal'),unit('stalker','stalker','small',['Path of Shadows']),
      ...[1,2,3,4,5].map(i=>unit('adept-'+i,'adept')),
      unit('zealot','zealot','small',['My Life for Aiur','Leg Enhancements','We Stand as One']),
      unit('sentry-1','sentry'),unit('sentry-2','sentry'),
    ]),
    roster('player2','Standard',2000,'zerg_swarm',['cocoon','accelerating_creep','lair','hive','overlord','hatchery','spawning_pool'],[
      ...[1,2,3].map(i=>unit('roach-'+i,'roach','small',['Tunneling Claws'])),
      unit('corpser','corpser__roach_','small',['Burrow Ambush','Glial Reconstitution']),
      ...[1,2].map(i=>unit('zergling-'+i,'zergling','small',['Adrenal Glands'])),
      unit('ravager','ravager','small',['Bloated Bile Ducts']),
      unit('hydralisk-large','hydralisk','large'),unit('hydralisk-small','hydralisk'),
      unit('queen-1','queen','small',['Creep Speed']),unit('queen-2','queen'),
    ]),
  ];
}

async function verifyCandidate(root,inputs,{includeBattlefieldAssets=false,includeReviewedBurrow=false,includePlayerRulings=false,includeAlarak=false}={}){
  const {context,artifacts,inventory,directory,read}=inputs;
  const builder=artifacts.armyBuilder;
  const recordSelection=builder.catalogueSelection;
  const held=inventory.definitions.filter(row=>includePlayerRulings ? inputs.sourceAdmission.heldDefinitionIds.includes(row.definitionId) : row.sourceHolds.length);
  const heldRecords=[...new Set(held.map(row=>row.recordKey))].sort();
  assert.equal(held.length,includePlayerRulings ? 15 : 39);
  assert.equal(recordSelection.sourceRecordCount,119);
  assert.equal(recordSelection.selectedRecordKeys.length,includeAlarak ? 118 : includePlayerRulings ? 117 : 115);
  assert.deepEqual(recordSelection.excludedRecordKeys,includePlayerRulings && !includeAlarak ? ['army_units:alarak',...heldRecords] : heldRecords);
  assert.equal(recordSelection.fullReleaseAdmission,false);
  assert.equal(context.manifest.status,'candidate');
  assert.throws(()=>getOfficialReleaseModelBaseGeometryBundleV2({...context,allowEngineeringEstimatedGeometry:false}),
    /ENGINEERING_IMAGE_GEOMETRY_NOT_ADMITTED/);
  const geometry=getOfficialReleaseModelBaseGeometryBundleV2(context);
  let battlefieldAssetGeometry;
  if(includeBattlefieldAssets){
    const profile=getOfficialReleaseBattlefieldAssetComponentProfileV2(context);
    assert.equal(profile.componentEvidence.creep_tumor.baseDiameterMm,28);
    battlefieldAssetGeometry={profileHash:profile.profileHash,modelBaseGeometryBundleHash:geometry.bundleHash,
      creepTumorDiameterMillimetres:profile.componentEvidence.creep_tumor.baseDiameterMm};
    if(includeReviewedBurrow){
      const burrow=profile.componentEvidence.ravager_burrow;
      assert.equal(burrow.baseDiameterMm,32);
      assert.equal(burrow.authority,'user_confirmed_component_dimension');
      assert.equal(burrow.confirmationSourceDatasetHash,inputs.historicalDataset.datasetHash);
      assert.equal(burrow.userExplicitlyConfirmedShape,false);
      battlefieldAssetGeometry.ravagerBurrow=burrow;
    }
  }
  const dimensions=Object.fromEntries(['firebat','reaver','scarab','solarite_scarab','phasing_scarab','slayer__stalker_','tal_darim_pylon']
    .map(key=>[key,geometry.profiles.find(profile=>profile.recordKey==='army_units:'+key).baseWidthMillimetres]));
  assert.deepEqual(dimensions,{firebat:40,reaver:150,scarab:50,solarite_scarab:50,phasing_scarab:50,slayer__stalker_:80,tal_darim_pylon:80});
  const eligibility=builder.armyResourceBudgetDataBundle.factionArmyEligibilityDataBundle;
  const generated=['scarab','solarite_scarab','phasing_scarab','tal_darim_pylon'].map(key=>'army_units:'+key);
  assert.ok(generated.every(key=>eligibility.nonArmyBuildingUnitProfiles.some(profile=>profile.recordKey===key)
    &&!eligibility.armyCandidateProfiles.some(profile=>profile.recordKey===key)));
  for(const [key,value] of Object.entries({...artifacts,'feature-registry':inputs.registry})){
    await atomicWrite(path.join(root,directory,key+'.json'),JSON.stringify(value,null,2)+'\n');
  }
  const store=createSqliteOfficialReleaseStoreV1({filename:':memory:'});
  let resolved;
  try {
    const resolver=createOfficialReleaseResolverV2({store,loadArtifact:read});
    resolver.register(context.manifest);
    const releaseId=context.manifest.releaseId;
    resolved=await resolver.resolve({releaseId,purpose:'army_building'});
    assert.equal(resolved.manifest.manifestHash,context.manifest.manifestHash);
    assert.equal(resolved.resources.armyBuilder.bundleHash,builder.bundleHash);
    await assert.rejects(resolver.resolve({releaseId,purpose:'unit_characteristics'}),/ENGINEERING_IMAGE_GEOMETRY_NOT_ADMITTED/);
    await assert.rejects(resolver.resolve({releaseId,purpose:'battle'}),/OFFICIAL_RELEASE_COMPONENTS_MISSING/);
  } finally {store.close();}
  const builderPort=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:resolved.resources.armyBuilder,
    releaseContext:resolved});
  const candidates=createWave4PvpRosterCandidates();
  const rosterChecks=candidates.map(candidate=>{
    const result=builderPort.evaluateRosterCandidate(candidate);
    assert.equal(result.status,'legal',JSON.stringify({candidate,error:result.rulesErrorCode,detail:result.rulesErrorDetail}));
    return {sideKey:candidate.sideKey,scaleId:candidate.scaleId,mineralBudget:candidate.mineralBudget,
      factionRecordKey:candidate.factionRecordKey,tacticalCardRecordKeys:candidate.tacticalCardRecordKeys,
      unitRecordKeys:candidate.units.map(row=>row.recordKey),candidateHash:result.candidateHash,legal:true};
  });
  await atomicWrite(path.join(root,directory,'release-manifest.json'),JSON.stringify(context.manifest,null,2)+'\n');
  const proof={
    schema:'starcraft_tmg_wave4_pvp_data_candidate_v1',status:'passed_scoped_data',releaseId:context.manifest.releaseId,
    manifestHash:context.manifest.manifestHash,sourceRecordCount:119,selectedRecords:recordSelection.selectedRecordKeys.length,sourceHeldDefinitions:held.length,
    ...(includePlayerRulings ? { runtimePendingRecords:includeAlarak?[]:['army_units:alarak'],sourceAdmission:inputs.sourceAdmission } : {}),
    excludedHeldRecords:heldRecords,geometryDimensionsMillimetres:dimensions,generatedOnlyRecordKeys:generated,rosterChecks,
    ...(battlefieldAssetGeometry?{battlefieldAssetGeometry}:{}),
    artifactResolverVerified:true,formalGeometryRequiresDirectAuthority:true,fullMatchAdmission:false,
    webRoomFactoryVerified:false,modelCalls:0,trainingTruth:false,
  };
  const evidenceFile=includeAlarak?'pvp-data-candidate-alarak.public.json':includePlayerRulings?'pvp-data-candidate-player-rulings.public.json':includeReviewedBurrow?'pvp-data-candidate-token-round-end.public.json'
    :includeBattlefieldAssets?'pvp-data-candidate-creep.public.json':'pvp-data-candidate.public.json';
  await atomicWrite(path.join(root,'docs/development/wave4/evidence',evidenceFile),JSON.stringify(proof,null,2)+'\n');
  console.log(JSON.stringify({status:proof.status,releaseId:proof.releaseId,selectedRecords:proof.selectedRecords,verifiedRosters:rosterChecks.length}));
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
  const includeAlarak=process.argv.includes('--alarak');
  const includePlayerRulings=includeAlarak||process.argv.includes('--player-rulings');
  const includeReviewedBurrow=includePlayerRulings||process.argv.includes('--token-round-end');
  const options={includeBattlefieldAssets:includeReviewedBurrow||process.argv.includes('--creep-displacement'),includeReviewedBurrow,includePlayerRulings,includeAlarak};
  await verifyCandidate(root,await compileWave4PvpDataCandidate(root,options),options);
}
