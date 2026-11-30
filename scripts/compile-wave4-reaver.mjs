import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileWave4StukovUnitsV2} from './compile-wave4-stukov-units-v2.mjs';
import {createOfficialReleaseManifestV2} from '../packages/source-data/official-release-context-v2.mjs';
import {createOfficialArmyBuilderCatalogueV2} from '../packages/source-data/official-army-builder-catalogue-v2.mjs';
import {createOfficialUnitCardSupplyDataBundleV2} from '../packages/source-data/official-unit-card-supply-data-bundle-v1.mjs';
import {createOfficialEngineeringImageGeometryV1,createOfficialReviewedReaverModelGeometryV1,
  createOfficialEngineeringReferenceModelGeometryV1,OFFICIAL_WAVE4_ENGINEERING_BASE_REFERENCE_KEYS}
  from '../packages/source-data/official-model-base-geometry-data-bundle-v1.mjs';
import {createOfficialReaverBaseSourceV1,OFFICIAL_REAVER_RECORD_KEY} from '../packages/source-data/official-reaver-base-source-v1.mjs';
import {createOfficialScarabEngineeringEstimateV1,OFFICIAL_SCARAB_RECORD_KEYS} from '../packages/source-data/official-scarab-engineering-source-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

export const WAVE4_REAVER_DIRECTORY = 'build/wave4-web/reaver/candidate-v1';

export async function compileWave4Reaver(root,{includeScarabGeometry=false,includeTalDarimVariantGeometry=false,baseInputs}={}) {
  const directory = baseInputs?.directory ?? (includeTalDarimVariantGeometry
    ? 'build/wave4-web/tal-darim-variants/'+(includeScarabGeometry?'with-scarabs-v1':'candidate-v1')
    : includeScarabGeometry ? 'build/wave4-web/reaver/scarab-candidate-v1' : WAVE4_REAVER_DIRECTORY);
  const releaseId = 'wave4-u98-c88-r50-reaver'+(includeScarabGeometry?'-scarab':'')
    +(includeTalDarimVariantGeometry?'-tal-darim':'')+'-engineering-v1';
  const inputs = baseInputs ?? await compileWave4StukovUnitsV2(root, {
    releaseId,directory,
  });
  const original = inputs.context.manifest;
  const sourceRevision = await inputs.read(original.source.sourceRevisionRef);
  const source = createOfficialReaverBaseSourceV1(inputs.dataset.recordsByKey[OFFICIAL_REAVER_RECORD_KEY]);
  const artifacts = {...inputs.artifacts};
  const binding = (name, version) => ({
    ref: directory + '/' + name + '.json', version,
    integrity: {field: 'bundleHash', value: artifacts[name].bundleHash},
  });
  const manifestFor = components => createOfficialReleaseManifestV2({
    releaseId: original.releaseId, dataset: inputs.dataset, snapshot: inputs.snapshot, sourceRevision,
    sourceRevisionRef: original.source.sourceRevisionRef, datasetRef: original.source.datasetRef,
    snapshotRef: original.source.snapshotRef, sourcePolicy: original.source.policy,
    referenceSources: original.source.references, components,
  });
  artifacts.geometry = createOfficialReviewedReaverModelGeometryV1({
    context: inputs.context, baseGeometry: inputs.artifacts.geometry, source,
  });
  const scarabGeometryEstimates = includeScarabGeometry
    ? OFFICIAL_SCARAB_RECORD_KEYS.map(key => createOfficialScarabEngineeringEstimateV1(inputs.dataset.recordsByKey[key]))
    : [];
  for (const estimate of scarabGeometryEstimates) {
    artifacts.geometry = createOfficialEngineeringImageGeometryV1({
      context: inputs.context, baseGeometry: artifacts.geometry, estimate,
    });
  }
  const talDarimVariants = includeTalDarimVariantGeometry ? OFFICIAL_WAVE4_ENGINEERING_BASE_REFERENCE_KEYS : [];
  for (const recordKey of talDarimVariants) {
    artifacts.geometry = createOfficialEngineeringReferenceModelGeometryV1({
      context:inputs.context,baseGeometry:artifacts.geometry,recordKey,
    });
  }
  const components = {...original.components, geometry: binding('geometry', artifacts.geometry.version)};
  const context = {...inputs.context, manifest: manifestFor(components), resources: artifacts};
  // The unit characteristics bundle needs the generated units' printed
  // Supply and base facts. Their Other classification excludes purchases.
  const sourceRecordKeys = [...new Set([...artifacts.armyBuilder.catalogueSelection.selectedRecordKeys,
    OFFICIAL_REAVER_RECORD_KEY, ...scarabGeometryEstimates.map(row => row.recordKey), ...talDarimVariants,
    ...(includeTalDarimVariantGeometry?['tactical_cards:tal_darim']:[])])].sort();
  artifacts.armyBuilder = createOfficialArmyBuilderCatalogueV2({
    dataset: inputs.dataset, snapshot: inputs.snapshot, releaseContext: context,
    legacyPolicyBundle: await inputs.read('content/source-releases/wave3-20261112-army-builder-v2.json'),
    sourceRecordKeys,
  });
  artifacts.unitCharacteristics = createOfficialUnitCardSupplyDataBundleV2({
    dataset: inputs.dataset, snapshot: inputs.snapshot, releaseContext: context,
    modelBaseGeometryDataBundle: artifacts.geometry,
    armyBuilderUnitDataBundle: artifacts.armyBuilder.armyResourceBudgetDataBundle.factionArmyEligibilityDataBundle.unitDataBundle,
  });
  context.manifest = manifestFor({
    ...components, armyBuilder: binding('armyBuilder', '2.0.0'),
    unitCharacteristics: binding('unitCharacteristics', '2.0.0'),
  });
  return {...inputs, artifacts, context, directory, reaverBaseSource: source, scarabGeometryEstimates, talDarimVariants,fullMatchAdmission: false};
}

export async function loadWave4ReaverInputs(root, options) {
  const inputs = await compileWave4Reaver(root, options);
  for (const [key, value] of Object.entries({...inputs.artifacts, 'release-manifest': inputs.context.manifest})) {
    await atomicWrite(path.join(root, inputs.directory, key + '.json'), JSON.stringify(value, null, 2) + '\n');
  }
  return inputs;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const inputs = await loadWave4ReaverInputs(root,{includeScarabGeometry:process.argv.includes('--scarab-engineering'),
    includeTalDarimVariantGeometry:process.argv.includes('--tal-darim-variant-engineering')});
  console.log(JSON.stringify({
    status: 'compiled_reaver_candidate', recordCount: inputs.artifacts.armyBuilder.catalogueSelection.selectedRecordKeys.length,
    geometryVersion: inputs.artifacts.geometry.version, engineeringScarabProfiles: inputs.scarabGeometryEstimates.length,
    engineeringTalDarimProfiles:inputs.talDarimVariants.length,
    fullMatchAdmission: false,
  }));
}
