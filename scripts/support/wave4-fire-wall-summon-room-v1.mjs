import { compileWave4Firebat } from '../compile-wave4-firebat.mjs';
import { loadWave4ReaverInputs } from '../compile-wave4-reaver.mjs';
import { createWave4TurretRoundScene } from './wave4-turret-round-v1.mjs';
import { bindWave4TokenBoard } from './wave4-token-board-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './wave3-room-boundary-fixture-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../../packages/product-composition/official-release-roster-state-v2.mjs';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../../packages/source-data/official-firebat-source-v1.mjs';
import { OFFICIAL_REAVER_SUMMON_IDS } from '../../packages/source-data/official-reaver-summon-source-v1.mjs';

export async function loadWave4FireWallSummonInputs(root) {
  const baseInputs = await compileWave4Firebat(root, { directory: 'build/wave4-web/firebat/reaver-summon-candidate',
    releaseId: 'wave4-firebat-reaver-summon-engineering-v1' });
  return loadWave4ReaverInputs(root, { baseInputs, includeScarabGeometry: true });
}

export function createWave4FireWallSummonScene(inputs, { specialSetDefinitionId } = {}) {
  const template = createWave4TurretRoundScene(inputs).state;
  const characteristicRuntimeDefinitionIds = specialSetDefinitionId ? [OFFICIAL_INCINERATOR_GAUNTLETS_ID] : [OFFICIAL_INCINERATOR_GAUNTLETS_ID, 'unit:reaver/large-any-phase@1',
    ...['scarab', 'solarite_scarab', 'phasing_scarab'].map(id => 'unit:' + id + '/nimble-any-phase@1')];
  const autoTurret = specialSetDefinitionId?.startsWith('unit:raven/');
  const pylon = specialSetDefinitionId === 'card:khalai/pylon-warp-in-any@1';
  const structureDefinitionIds = autoTurret ? ['unit:auto_turret/structure-any-phase@1']
    : pylon ? ['unit:pylon/structure-any-phase@1'] : [];
  const reactionDefinitionIds = autoTurret ? ['unit:auto_turret/overwatch-assault-phase@1'] : [];
  const unitRoundEndDefinitionIds = autoTurret ? ['unit:auto_turret/timed-life-any-phase@1'] : [];
  const weaponDefinitionIds = autoTurret ? ['unit:auto_turret/gauss-cannon-assault-phase@1'] : [];
  const lifecycleIds = specialSetDefinitionId ? [specialSetDefinitionId] : OFFICIAL_REAVER_SUMMON_IDS;
  const sourceDefinitionIds = [...characteristicRuntimeDefinitionIds, ...structureDefinitionIds, ...reactionDefinitionIds,
    ...unitRoundEndDefinitionIds, ...weaponDefinitionIds,
    ...(specialSetDefinitionId && !autoTurret && !pylon ? ['unit:point_defense_drone/point-defense-laser-any-phase@1'] : []),
    ...(specialSetDefinitionId ? [] : ['unit:reaver/limited-artificial-intelligence-any-phase@1']), ...lifecycleIds];
  const unit = (unitInstanceId, key, upgrades = []) => ({ unitInstanceId, recordKey: 'army_units:' + key,
    compositionKind: 'small', upgrades: upgrades.map(upgradeName => ({ upgradeName })) });
  const built = createOfficialReleaseRosterStateV2({ context: inputs.context, sourceDefinitionIds,
    characteristicDefinitionIds: characteristicRuntimeDefinitionIds, unitLifecycleDefinitionIds: lifecycleIds,
    ...(structureDefinitionIds.length ? { structureDefinitionIds } : {}),
    ...(autoTurret ? { reactionDefinitionIds, unitRoundEndDefinitionIds } : {}),
    includeMelee: true, includeAbilitySourcePhases: true, includeCharacteristicConsumers: true, canonicalResourceTypes: true,
    candidatesBySide: {
      player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
        factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:armory'],
        units: [unit('firebat', 'firebat', ['Incinerator Gauntlets'])] },
      player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
        factionRecordKey: pylon ? 'tactical_cards:khalai' : specialSetDefinitionId ? autoTurret ? 'tactical_cards:terran_armed_forces'
          : 'tactical_cards:raynor_s_raiders' : 'tactical_cards:nerazim',
        tacticalCardRecordKeys: [pylon ? 'tactical_cards:forge' : specialSetDefinitionId ? 'tactical_cards:armory' : 'tactical_cards:gateway'],
        units: specialSetDefinitionId ? [unit('parent', pylon ? 'zealot' : autoTurret ? 'raven' : 'marauder')]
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
    const [x, y] = { firebat: [pylon ? 23.9 : 22, 12], parent: [12, pylon ? 22 : 12], core: [10, 22] }[piece.id];
    Object.assign(piece, { isOnField: true, isInReserves: false, deploymentStatus: 'deployed', leadingModelId: piece.models[0].id });
    for (const [index, model] of piece.models.entries()) {
      const spacing = model.baseWidthInches + 0.05;
      Object.assign(model, { isOnField: true, elevation: 'ground_level',
        xInches: x + index % 2 * spacing, yInches: y + Math.floor(index / 2) * spacing });
    }
  }
  if (autoTurret) state.officialTurretActivationEndOwner = 'overwatch_v1';
  bindWave4TokenBoard(inputs, state);
  declareWave3EngineeringCoherencyV1(state, { planIdPrefix: 'wave4-fire-wall-summon' });
  return { state, sourceDefinitionIds, characteristicRuntimeDefinitionIds,
    roundControl: true, roundDefinitionIds: sourceDefinitionIds,
    runtimeOptions: { includeRanged: true, includeMelee: true, includeReleasePhaseControl: true,
      includeFireWallMovement: true, includeHits: true,
      ...(autoTurret ? { weaponDefinitionIds } : specialSetDefinitionId && !pylon ? { includePointDefenseChoices: true } : {}),
      ...(specialSetDefinitionId ? { includeFireWallSpecialUnitSet: true } : { includeFireWallSummonSet: true }),
      includePrecisionChoices: true, includeArmourChoices: true },
    scenario: { kind: specialSetDefinitionId ? 'wave4_fire_wall_special_set' : 'wave4_fire_wall_summon', fullMatchAdmission: false } };
}
