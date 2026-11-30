import { isDeepStrictEqual } from 'node:util';

export const WAVE4_PLAYER_RULINGS_RELEASE = 'wave4-u98-c88-r50-pvp-data-engineering-v4';
export const WAVE4_ALARAK_RELEASE = 'wave4-u98-c88-r50-pvp-data-engineering-v5';
export const usesWave4PlayerRulings = releaseId => [WAVE4_PLAYER_RULINGS_RELEASE, WAVE4_ALARAK_RELEASE].includes(releaseId);
export const WAVE4_NATIVE_INFESTED_RECORDS = Object.freeze({
  'army_units:infested_goliath': 'army_units:goliath',
  'army_units:infested_siege_tank': 'army_units:siege_tank',
});
export const WAVE4_ALARAK_BLADES_ID = 'unit:alarak/bane-blades-cobmbat-phase@1';
export function wave4WeaponPhase(record, feature) {
  if (record.recordKey === 'army_units:alarak'
    && record.payloadHash === 'd788c02118f918d300a542132b8f771813bca7425c647e227234f1184da75312'
    && feature.name === 'Bane Blades' && feature.phase === 'Cobmbat Phase') return 'Combat Phase';
  return feature.phase;
}

// Only the native variant's identity, faction and Infested tag differ in the frozen cards.
export function verifyWave4InfestedRulesPair(dataset, key) {
  const variant = dataset.recordsByKey[key], original = dataset.recordsByKey[WAVE4_NATIVE_INFESTED_RECORDS[key]];
  const mechanics = payload => Object.fromEntries(Object.entries(payload).filter(([name]) =>
    !['id', 'name', 'tags', 'faction'].includes(name)));
  const tags = payload => payload.tags.split(',').map(tag => tag.trim().toLowerCase()).sort();
  if (!variant || !original || variant.payload.faction !== 'Zerg' || original.payload.faction !== 'Terran'
    || !isDeepStrictEqual(tags(variant.payload), [...tags(original.payload), 'infested'].sort())
    || !isDeepStrictEqual(mechanics(variant.payload), mechanics(original.payload))) {
    throw Error('WAVE4_INFESTED_MECHANICS_SOURCE_CHANGED:' + key);
  }
  return original.recordKey;
}

export const wave4RulesRecordKey = key => Object.hasOwn(WAVE4_NATIVE_INFESTED_RECORDS, key)
  ? WAVE4_NATIVE_INFESTED_RECORDS[key] : key;

export function wave4PlayerSourceAdmission(inventory) {
  const resolvedDefinitionIds = [], heldDefinitionIds = [];
  for (const row of inventory.definitions.filter(row => row.sourceHolds.length)) {
    const nativeResource = Object.hasOwn(WAVE4_NATIVE_INFESTED_RECORDS, row.recordKey)
      && isDeepStrictEqual(row.sourceHolds, ['NATIVE_ZERG_CP_RESOURCE_POLICY_UNRESOLVED']);
    const phaseErratum = row.definitionId === WAVE4_ALARAK_BLADES_ID
      && row.sourceRef.sourceFeatureHash === 'b4f955725cd8882cecd076aa80c1ea30142534f77e2575c7c5a74f30445b66fb'
      && isDeepStrictEqual(row.sourceHolds, ['EXPLICIT_SOURCE_PHASE_UNSUPPORTED']);
    (nativeResource || phaseErratum ? resolvedDefinitionIds : heldDefinitionIds).push(row.definitionId);
  }
  return { frozenInventoryHash: inventory.inventoryHash, resolvedDefinitionIds, heldDefinitionIds };
}
