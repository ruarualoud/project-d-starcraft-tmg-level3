import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {OFFICIAL_REAVER_RECORD_KEY,createOfficialReaverBaseSourceV1} from './official-reaver-base-source-v1.mjs';

const slots = [
  ['scarab', 'Scarab', 0, 'c137873ccd827a745734816a3095602167308f7de110842899727140be87939f',
    '51f39cb80e0956c777aaa0f27c7d3d106ff58b36c0bf81ef086193298912099d', 'd4eac5810d655e14b0888bf8a034641c7fb5c667af410245022f95e878a337b0'],
  ['solarite_scarab', 'Solarite Scarab', 20, 'ab42ffe53dc2af65cee14c6259f7a5a1078112244154e75b57ff1abde146298d',
    '230868aa38db211f55cfcf3815213278f7ca145d7a782092ddf55a04ccd8aefb', '17598cee431496a9c1f0796901d40603e3026c91828c8bc7f474ed079e1379c8'],
  ['phasing_scarab', 'Phasing Scarab', 20, '209aa4a4b86fcff7be4591df3eb9c84da70e25711f3a51d74484f99f3b411d3a',
    '964f8798ee47b9af591c0913eb751a82352d4d26f358e8c644dc23c2592dff3a', 'f7e917e93d76764f9dc9a3b1bd187c2262d7ae6a7519b626fd5e50ed6e30b799'],
];
const specs = Object.freeze(Object.fromEntries(slots.map(([unit, name, cost, sourceFeatureHash, definitionHash, descriptionHash]) => [
  'unit:reaver/' + unit.replaceAll('_', '-') + '-movement-phase@1',
  Object.freeze({name, cost, sourceFeatureHash, definitionHash, descriptionHash, childRecordKey: 'army_units:' + unit}),
])));
const activation = '<Active>\n(0 Psionic Energy)';
const passiveHash = '1d96a46dd76f0e0c4b57e2b874d764836cdf32c04ec6380a5f42ac5ca2c31055';

export const OFFICIAL_REAVER_SUMMON_IDS = Object.freeze(Object.keys(specs));
export const OFFICIAL_REAVER_SCARAB_DEFINITION_ID = 'unit:reaver/scarab-movement-phase@1';
export const OFFICIAL_REAVER_MICROFACTORY_DEFINITION_ID = 'unit:reaver/microfactory-movement-phase@1';
export const OFFICIAL_REAVER_SUMMON_SCOPE = 'current_release_reaver_summon_subset';
export const OFFICIAL_REAVER_PARENT_CAPACITY_ATOM = 'rule-atom:wave4/parent-scoped-summon-capacity@1';
export const OFFICIAL_REAVER_ROUND_OVERRIDE_ATOM = 'rule-atom:wave4/round-once-game-override@1';

export function isOfficialReaverMicrofactorySourceV1(definition) {
  if (definition?.definitionId !== OFFICIAL_REAVER_MICROFACTORY_DEFINITION_ID) return false;
  if (definition.recordKey !== OFFICIAL_REAVER_RECORD_KEY || definition.sourceKind !== 'unit_feature' ||
    definition.sourceFeatureHash !== 'f450c82cfa6db7958a9cbb2f2ddcde3129adcd2b0613bcbae09fe31ae4afd5ec' ||
    (definition.definitionName ?? definition.abilityName) !== 'Microfactory' ||
    definition.phase !== 'movement' || definition.activationKind !== 'active' ||
    definition.activationText !== '<Active>\n(2 Psionic Energy)' ||
    definition.costByComposition?.small !== 0 || definition.costByComposition?.large !== 0 ||
    definition.sourceText !== "This Unit's Scarab Special Ability can be used this Round even if it was already used.") {
    throw Error('OFFICIAL_REAVER_MICROFACTORY_DEFINITION_DRIFT');
  }
  return true;
}

export function readOfficialReaverSummonSpecV1(definition) {
  if (!Object.hasOwn(specs, definition?.definitionId)) return null;
  const spec = specs[definition.definitionId];
  if (definition.recordKey !== OFFICIAL_REAVER_RECORD_KEY || definition.sourceKind !== 'unit_feature' ||
    definition.sourceFeatureHash !== spec.sourceFeatureHash || (definition.definitionName ?? definition.abilityName) !== spec.name ||
    definition.phase !== 'movement' || definition.activationKind !== 'active' || definition.activationText !== activation ||
    definition.costByComposition?.small !== spec.cost || definition.costByComposition?.large !== spec.cost ||
    hash(definition.sourceText) !== spec.descriptionHash) throw Error('OFFICIAL_REAVER_SUMMON_DEFINITION_DRIFT');
  return spec;
}

export function compileOfficialReaverSummonDeploymentV1(record, definitionId) {
  createOfficialReaverBaseSourceV1(record); // Bind the reviewed Wave4 unit revision.
  const spec = specs[definitionId];
  if (!spec) throw Error('OFFICIAL_REAVER_SUMMON_DEFINITION_REQUIRED');
  const feature = record.payload.upgrades.find(row => row.name === spec.name);
  const capacity = record.payload.upgrades.find(row => row.name === 'Limited Artificial Intelligence');
  if (!feature || hash(feature) !== spec.definitionHash || !capacity || hash(capacity) !== passiveHash) {
    throw Error('OFFICIAL_REAVER_SUMMON_SOURCE_DRIFT');
  }
  return {
    recordKey: record.recordKey, productName: record.payload.name, sourceRecordHash: record.sourceRecordHash,
    payloadHash: record.payloadHash, sourceDefinitionId: definitionId, definitionName: spec.name,
    description: feature.description, definitionHash: spec.definitionHash, deploymentKind: 'summon_keyword_parent_linked',
    summonedUnitRecordKey: spec.childRecordKey, immediateMoveAuthorized: true, parentScopedCapacity: 1,
    capacitySourceFeatureHash: passiveHash,
  };
}

export function verifyOfficialReaverSummonDeploymentV1(row) {
  const spec = specs[row?.sourceDefinitionId];
  if (!spec || row.recordKey !== OFFICIAL_REAVER_RECORD_KEY || row.productName !== 'Reaver' ||
    row.definitionName !== spec.name || row.definitionHash !== spec.definitionHash ||
    hash(row.description) !== spec.descriptionHash || row.summonedUnitRecordKey !== spec.childRecordKey ||
    row.deploymentKind !== 'summon_keyword_parent_linked' || row.immediateMoveAuthorized !== true ||
    row.parentScopedCapacity !== 1 || row.capacitySourceFeatureHash !== passiveHash) {
    throw Error('OFFICIAL_REAVER_SUMMON_DEPLOYMENT_INVALID');
  }
  createOfficialReaverBaseSourceV1(row);
  return true;
}
