import { compileWave4Firebat } from '../compile-wave4-firebat.mjs';
import { loadWave4ReaverInputs } from '../compile-wave4-reaver.mjs';
import { createWave4TurretRoundScene } from './wave4-turret-round-v1.mjs';
import { bindWave4TokenBoard } from './wave4-token-board-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './wave3-room-boundary-fixture-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../../packages/product-composition/official-release-roster-state-v2.mjs';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../../packages/source-data/official-firebat-source-v1.mjs';
import { OFFICIAL_REAVER_SUMMON_IDS } from '../../packages/source-data/official-reaver-summon-source-v1.mjs';

import { OFFICIAL_GRIFFIN_SUPPORT_DEFINITION_ID, OFFICIAL_PYLON_WARP_IN_DEFINITION_ID,
  OFFICIAL_RAPID_INGRESS_DEFINITION_ID, OFFICIAL_RAVEN_DEPLOY_AUTO_TURRET_DEFINITION_ID }
  from '../../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';
import { OFFICIAL_HOSTILE_INCUBATION_DEFINITION_ID, OFFICIAL_PROXY_PYLON_DEFINITION_ID }
  from '../../packages/rule-atoms/official-spawn-round-ability-lock-v1.mjs';
import { OFFICIAL_TAL_DARIM_PYLON_WEAPON_ID, OFFICIAL_TAL_DARIM_PYLON_OVERWATCH_ID }
  from '../../packages/rule-atoms/official-overwatch-attack-policy-v1.mjs';
import { OFFICIAL_FAQ_REACTION_POLICY_V13 } from '../../packages/rule-atoms/official-faq-reaction-policy-v13.mjs';
import { OFFICIAL_SABOTAGE_DRONE_PHASE_END_DEFINITION_ID }
  from '../../packages/product-composition/official-sabotage-drone-phase-end-v1.mjs';

export const wave4FireWallHoloModes = ['assault', 'stealth'];
const holoSummonId = mode => 'unit:nova_' + mode + '_mode/holo-decoy-movement-phase@1';
const directSetHosts = {
  [OFFICIAL_RAVEN_DEPLOY_AUTO_TURRET_DEFINITION_ID]: {
    faction: 'terran_armed_forces', card: 'armory', caster: 'raven', structure: 'auto_turret',
    watch: 'unit:auto_turret/overwatch-assault-phase@1', weapon: 'unit:auto_turret/gauss-cannon-assault-phase@1',
    roundEnd: 'unit:auto_turret/timed-life-any-phase@1',
  },
  [OFFICIAL_RAPID_INGRESS_DEFINITION_ID]: {
    faction: 'raynor_s_raiders', card: 'armory', caster: 'marauder', pointDefence: true,
  },
  [OFFICIAL_PYLON_WARP_IN_DEFINITION_ID]: {
    faction: 'khalai', card: 'forge', caster: 'zealot', structure: 'pylon', distant: true,
  },
  [OFFICIAL_PROXY_PYLON_DEFINITION_ID]: {
    faction: 'tal_darim', card: 'forge', caster: 'zealot', structure: 'tal_darim_pylon', distant: true,
    watch: OFFICIAL_TAL_DARIM_PYLON_OVERWATCH_ID, weapon: OFFICIAL_TAL_DARIM_PYLON_WEAPON_ID,
  },
  [OFFICIAL_HOSTILE_INCUBATION_DEFINITION_ID]: {
    faction: 'stukov_s_forces', card: 'healing_pathogen', caster: 'infested_marine', structure: 'infested_missile_turret',
    distant: true, watch: 'unit:infested_missile_turret/ocular-overwatch-assault-phase@1',
    weapon: 'unit:infested_missile_turret/firefly-missiles-assault-phase@1',
    characteristic: 'unit:infested_missile_turret/detection-any-phase@1',
    battlefieldModifier: 'unit:infested_missile_turret/source-of-creep-any-phase@1',
  },
  [OFFICIAL_GRIFFIN_SUPPORT_DEFINITION_ID]: {
    faction: 'nova_covert_ops', caster: 'nova_assault_mode', structure: 'sabotage_drone',
    characteristic: OFFICIAL_SABOTAGE_DRONE_PHASE_END_DEFINITION_ID,
  },
};

export async function loadWave4FireWallSummonInputs(root, { spawnVariants = false } = {}) {
  const baseInputs = await compileWave4Firebat(root, { directory: spawnVariants
    ? 'build/wave4-web/firebat/spawn-variants-candidate' : 'build/wave4-web/firebat/reaver-summon-candidate',
    releaseId: spawnVariants ? 'wave4-firebat-spawn-variants-engineering-v1' : 'wave4-firebat-reaver-summon-engineering-v1' });
  return loadWave4ReaverInputs(root, { baseInputs, includeScarabGeometry: true, includeTalDarimVariantGeometry: spawnVariants });
}

export function createWave4FireWallSummonScene(inputs, { specialSetDefinitionId, holoMode } = {}) {
  const template = createWave4TurretRoundScene(inputs).state;
  const host = specialSetDefinitionId && directSetHosts[specialSetDefinitionId];
  if (specialSetDefinitionId && !host) throw Error('WAVE4_FIRE_WALL_TEST_SET_HOST_UNKNOWN');
  if (holoMode && (host || !wave4FireWallHoloModes.includes(holoMode))) throw Error('WAVE4_FIRE_WALL_TEST_HOLO_MODE_INVALID');
  const characteristicRuntimeDefinitionIds = [OFFICIAL_INCINERATOR_GAUNTLETS_ID,
    ...(host?.characteristic ? [host.characteristic] : []),
    ...(host || holoMode ? [] : ['unit:reaver/large-any-phase@1',
      ...['scarab', 'solarite_scarab', 'phasing_scarab'].map(id => 'unit:' + id + '/nimble-any-phase@1')])];
  const structureDefinitionIds = host?.structure ? ['unit:' + host.structure + '/structure-any-phase@1'] : [];
  const reactionDefinitionIds = host?.watch ? [host.watch] : [];
  const unitRoundEndDefinitionIds = holoMode
    ? ['unit:holo_decoy/timed-life-any-phase@1', 'unit:holo_decoy/surprise-any-phase@1']
    : host?.roundEnd ? [host.roundEnd] : [];
  const weaponDefinitionIds = host?.weapon ? [host.weapon] : [];
  const lifecycleIds = holoMode ? [holoSummonId(holoMode)] : host ? [specialSetDefinitionId] : OFFICIAL_REAVER_SUMMON_IDS;
  const sourceDefinitionIds = [...characteristicRuntimeDefinitionIds, ...structureDefinitionIds, ...reactionDefinitionIds,
    ...unitRoundEndDefinitionIds, ...weaponDefinitionIds,
    ...(host?.battlefieldModifier ? [host.battlefieldModifier] : []),
    ...(host?.pointDefence ? ['unit:point_defense_drone/point-defense-laser-any-phase@1'] : []),
    ...(holoMode ? ['unit:holo_decoy/decoy-any-phase@1'] : host ? [] : ['unit:reaver/limited-artificial-intelligence-any-phase@1']),
    ...lifecycleIds];
  const unit = (unitInstanceId, key, upgrades = []) => ({ unitInstanceId, recordKey: 'army_units:' + key,
    compositionKind: 'small', upgrades: upgrades.map(upgradeName => ({ upgradeName })) });
  const built = createOfficialReleaseRosterStateV2({ context: inputs.context, sourceDefinitionIds,
    characteristicDefinitionIds: characteristicRuntimeDefinitionIds, unitLifecycleDefinitionIds: lifecycleIds,
    ...(holoMode ? { includeHoloDecoyRules: true } : {}),
    ...(structureDefinitionIds.length ? { structureDefinitionIds } : {}),
    ...(reactionDefinitionIds.length ? { reactionDefinitionIds } : {}),
    ...(unitRoundEndDefinitionIds.length ? { unitRoundEndDefinitionIds } : {}),
    ...(host?.battlefieldModifier ? { battlefieldModifierDefinitionIds: [host.battlefieldModifier] } : {}),
    includeMelee: true, includeAbilitySourcePhases: true, includeCharacteristicConsumers: true, canonicalResourceTypes: true,
    candidatesBySide: {
      player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
        factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:armory'],
        units: [unit('firebat', 'firebat', ['Incinerator Gauntlets'])] },
      player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
        factionRecordKey: 'tactical_cards:' + (holoMode ? 'nova_covert_ops' : host?.faction ?? 'nerazim'), tacticalCardRecordKeys:
          holoMode ? [] : host ? (host.card ? ['tactical_cards:' + host.card] : []) : ['tactical_cards:gateway'],
        units: holoMode ? [unit('parent', 'nova_' + holoMode + '_mode')] : host ? [unit('parent', host.caster)]
          : [unit('parent', 'reaver', ['Solarite Scarab', 'Phasing Scarab']), unit('core', 'zealot')] },
    } });
  const keys = ['round', 'firstPassSideByPhase', 'scores', 'gameOver', 'terminal', 'engagementScale',
    'armyBuildingEngagementScale', 'board', 'officialModelGapTransitPolicy', 'officialMissionRuntimeDescriptor',
    'officialMissionSupplyProfile', 'supplyLossLedger', 'officialMissionRuntimeState',
    'officialMissionDeploymentDraftDataBundle', 'officialMissionEffectCatalogue'];
  const state = { ...Object.fromEntries(keys.map(key => [key, structuredClone(template[key])])), ...built.state,
    phase: 'start_of_round', stage: 'mission_start_of_round', activeSideKey: 'player1',
    firstPlayerSideKey: 'player1', phaseFirstActorByRound: {}, log: [] };
  for (const piece of state.pieces) {
    const [x, y] = { firebat: [host?.distant ? 23.9 : 22, 12], parent: [holoMode ? 12.8 : 12, host?.distant ? 22 : 12],
      core: [10, 22] }[piece.id];
    Object.assign(piece, { isOnField: true, isInReserves: false, deploymentStatus: 'deployed', leadingModelId: piece.models[0].id });
    for (const [index, model] of piece.models.entries()) {
      const spacing = model.baseWidthInches + 0.05;
      Object.assign(model, { isOnField: true, elevation: 'ground_level',
        xInches: x + index % 2 * spacing, yInches: y + Math.floor(index / 2) * spacing });
    }
  }
  if (host?.watch) state.officialTurretActivationEndOwner = 'overwatch_v1';
  if (host?.watch === OFFICIAL_TAL_DARIM_PYLON_OVERWATCH_ID || host?.battlefieldModifier) {
    state.officialFaqReactionPolicy = structuredClone(OFFICIAL_FAQ_REACTION_POLICY_V13);
  }
  bindWave4TokenBoard(inputs, state);
  declareWave3EngineeringCoherencyV1(state, { planIdPrefix: 'wave4-fire-wall-summon' });
  return { state, sourceDefinitionIds, characteristicRuntimeDefinitionIds,
    roundControl: true, roundDefinitionIds: sourceDefinitionIds,
    runtimeOptions: { includeRanged: true, includeMelee: true, includeReleasePhaseControl: true,
      includeFireWallMovement: true, includeHits: true,
      ...(weaponDefinitionIds.length ? { weaponDefinitionIds } : {}),
      ...(host?.pointDefence ? { includePointDefenseChoices: true } : {}),
      ...(specialSetDefinitionId ? { includeFireWallSpecialUnitSet: true } : { includeFireWallSummonSet: true }),
      includePrecisionChoices: true, includeArmourChoices: true },
    scenario: { kind: specialSetDefinitionId ? 'wave4_fire_wall_special_set' : 'wave4_fire_wall_summon', fullMatchAdmission: false } };
}
