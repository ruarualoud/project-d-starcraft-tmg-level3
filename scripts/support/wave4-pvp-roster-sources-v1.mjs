import {createOfficialAbilityEffectIrCatalogueV1, createOfficialAbilitySourcePhasePolicyV1} from '../../packages/source-data/official-ability-effect-ir-v1.mjs';
import {usesWave4PlayerRulings} from '../../packages/source-data/wave4-player-source-rulings-v1.mjs';
import {officialReleaseCharacteristicEffectKindV1} from '../../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import {isOfficialReviewedRelocationDefinitionV2} from '../../packages/product-composition/official-relocation-family-adapter-v1.mjs';
import {OFFICIAL_ROSTER_LIFECYCLE_PRODUCERS_V2} from '../../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';
import {OFFICIAL_ROACHLING_BURROW_RESTRICTION_DEFINITION_ID} from '../../packages/rule-atoms/official-unit-restrictions-v1.mjs';

// These effects have native consumers in the numeric, movement, lifecycle or
// ability components of the v31 player room. Classification verifies printed text.
const playerCharacteristics = new Set([
  'passive_weapon_keyword', 'weapon_characteristic_buff', 'passive_weapon_surge', 'slugthrower',
  'target_lock', 'first_game_weapon_pierce', 'titan_killers', 'we_stand_as_one', 'automatic_hits_engaged',
  'targeted_melee_critical', 'damage_inflicted_weapon_hit_debuff', 'impact_hit_modifier', 'charge_roll_advantage',
  'burrow_toggle', 'cannot_gain_burrowed', 'regeneration', 'unit_restrictions', 'raptor_terrain_permission',
  'coherency_projection', 'detection_aura', 'indomitable', 'first_armour_tough', 'hit_points_modifier',
  'hidden_until_action', 'hidden_after_action', 'guardian_shield', 'evade_eligibility', 'stimpack',
  'optical_flare', 'medpack', 'farsight_evade_eligibility', 'feedback', 'executors_will', 'khalas_gift',
  'infested_drop_entry_edge', 'broodmother_army_buff', 'marker_speed_debuff',
  'raven_anti_armour_missile', 'raven_corvid_reactor', 'raven_neutral_reserve_entry', 'raven_seeker_missile',
]);

// These reviewed unit reactions have native trigger and continuation owners in the player room.
const playerReactions = new Set([
  'unit:artanis/hierarch-s-stand-assault-phase@1',
  'unit:hydralisk/lunge-assault-phase@1',
  'unit:immortal/improved-barrier-any-phase@1',
  'unit:immortal/shield-overcharge-any-phase@1',
  'unit:marauder/concussive-shells-assault-phase@1',
  'unit:medic/life-support-any-phase@1',
  'unit:nova_stealth_mode/head-shot-assault-phase@1',
  'unit:queen/restoration-any-phase@1',
  'unit:queen/transfusion-any-phase@1',
  'unit:sentry/hallucination-assault-phase@1',
  'unit:sentry/restoration-any-phase@1',
  'unit:spec_ops_marauder__marauder_/suppression-shells-assault-phase@1',
  'unit:twilight_templar__high_templar_/bound-by-the-khala-any-phase@1',
  'unit:vile__roach_/debilitating-saliva-any-phase@1',
  'unit:zagara/transfusion-any-phase@1',
  'unit:zealot/zealous-round-assault-phase@1',
  'unit:zeratul/prophetic-vision-any-phase@1',
]);

const rangedModifiers = new Set([
  'unit:marine/grenades-frag-assault-phase@1', 'unit:raynor_s_raider__marine_/grenades-frag-assault-phase@1',
  'unit:medic/a-13-flash-grenade-launcher-any-phase@1', 'unit:medic/stabilizer-medpacks-any-phase@1',
]);

export function selectWave4PvpRosterSourcesV1({inputs, opening, summonRoachling, factionCards = []}) {
  const {context, dataset} = inputs;
  const {armyBuilder, abilityIdentities} = context.resources;
  const admitted = new Set(armyBuilder.catalogueSelection.selectedRecordKeys);
  const held = new Set(inputs.sourceAdmission.heldDefinitionIds);
  const optional = new Set(armyBuilder.purchasableUpgradeProfiles.map(p => p.recordKey + ':' + p.upgradeIndex));
  const equipmentByUnit = new Map();
  for (const piece of opening.pieces) {
    const record = piece.officialUnitRecordKey;
    if (!admitted.has(record)) continue;
    const equipped = equipmentByUnit.get(record) ?? new Set();
    for (const name of piece.selectedUpgradeNames) equipped.add(name);
    for (const row of piece.equipment) equipped.add(row.equipmentName);
    equipmentByUnit.set(record, equipped);
  }

  const unitLifecycleDefinitionIds = [];
  const selectedIds = [];
  for (const {definitionId, recordKey, sourceIndex} of abilityIdentities.definitions) {
    if (held.has(definitionId)) continue;
    if (summonRoachling && definitionId === OFFICIAL_ROACHLING_BURROW_RESTRICTION_DEFINITION_ID) {
      selectedIds.push(definitionId);
      continue;
    }
    if (factionCards.includes(recordKey) && admitted.has(recordKey) && OFFICIAL_ROSTER_LIFECYCLE_PRODUCERS_V2.includes(definitionId)) {
      unitLifecycleDefinitionIds.push(definitionId);
    }
    const equipment = equipmentByUnit.get(recordKey);
    if (!equipment) continue;
    const feature = dataset.recordsByKey[recordKey].payload.upgrades[sourceIndex];
    if (!optional.has(recordKey + ':' + sourceIndex) || equipment.has(feature.name)) selectedIds.push(definitionId);
  }

  const characteristicDefinitionIds = [], relocationDefinitionIds = [], rangedModifierDefinitionIds = [];
  const effects = new Set();
  if (selectedIds.length) {
    const sourcePhasePolicy = createOfficialAbilitySourcePhasePolicyV1({dataset, includeInlineCardPhases:true,
      wave4PlayerRulings:usesWave4PlayerRulings(context.manifest.releaseId)});
    const catalogue = createOfficialAbilityEffectIrCatalogueV1({dataset, identityCatalogue:abilityIdentities,
      sourceDefinitionIds:selectedIds, sourcePhasePolicy});
    for (const def of catalogue.definitions) {
      if (isOfficialReviewedRelocationDefinitionV2(def.definitionId)) relocationDefinitionIds.push(def.definitionId);
      if (rangedModifiers.has(def.definitionId)) rangedModifierDefinitionIds.push(def.definitionId);
      if (def.activationKind === 'weapon' || def.activationKind === 'reaction') continue;
      const kind = officialReleaseCharacteristicEffectKindV1(def);
      if (playerCharacteristics.has(kind)) {
        characteristicDefinitionIds.push(def.definitionId);
        effects.add(kind);
      }
    }
  }
  unitLifecycleDefinitionIds.push(...selectedIds.filter(id => OFFICIAL_ROSTER_LIFECYCLE_PRODUCERS_V2.includes(id)));
  const quadK12 = 'unit:spec_ops_marauder__marauder_/quad-k12-assault-phase@1';
  const rangedWeaponDefinitionIds = effects.has('first_game_weapon_pierce') && selectedIds.includes(quadK12) ? [quadK12] : [];
  const reactionDefinitionIds = selectedIds.filter(id => playerReactions.has(id));
  return {reactionDefinitionIds, unitLifecycleDefinitionIds, selectedIds, characteristicDefinitionIds, relocationDefinitionIds, rangedModifierDefinitionIds, rangedWeaponDefinitionIds, effects};
}
