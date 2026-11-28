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

export function createWave4FireWallSummonScene(inputs) {
  const template = createWave4TurretRoundScene(inputs).state;
  const characteristicRuntimeDefinitionIds = [OFFICIAL_INCINERATOR_GAUNTLETS_ID, 'unit:reaver/large-any-phase@1',
    ...['scarab', 'solarite_scarab', 'phasing_scarab'].map(id => 'unit:' + id + '/nimble-any-phase@1')];
  const sourceDefinitionIds = [...characteristicRuntimeDefinitionIds,
    'unit:reaver/limited-artificial-intelligence-any-phase@1', ...OFFICIAL_REAVER_SUMMON_IDS];
  const unit = (unitInstanceId, key, upgrades = []) => ({ unitInstanceId, recordKey: 'army_units:' + key,
    compositionKind: 'small', upgrades: upgrades.map(upgradeName => ({ upgradeName })) });
  const built = createOfficialReleaseRosterStateV2({ context: inputs.context, sourceDefinitionIds,
    characteristicDefinitionIds: characteristicRuntimeDefinitionIds, unitLifecycleDefinitionIds: OFFICIAL_REAVER_SUMMON_IDS,
    includeMelee: true, includeAbilitySourcePhases: true, includeCharacteristicConsumers: true, canonicalResourceTypes: true,
    candidatesBySide: {
      player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
        factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:armory'],
        units: [unit('firebat', 'firebat', ['Incinerator Gauntlets'])] },
      player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
        factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: ['tactical_cards:gateway'],
        units: [unit('parent', 'reaver', ['Solarite Scarab', 'Phasing Scarab']), unit('core', 'zealot')] },
    } });
  const keys = ['round', 'firstPassSideByPhase', 'scores', 'gameOver', 'terminal', 'engagementScale',
    'armyBuildingEngagementScale', 'board', 'officialModelGapTransitPolicy', 'officialMissionRuntimeDescriptor',
    'officialMissionSupplyProfile', 'supplyLossLedger', 'officialMissionRuntimeState',
    'officialMissionDeploymentDraftDataBundle', 'officialMissionEffectCatalogue'];
  const state = { ...Object.fromEntries(keys.map(key => [key, structuredClone(template[key])])), ...built.state,
    phase: 'start_of_round', stage: 'mission_start_of_round', activeSideKey: 'player1',
    firstPlayerSideKey: 'player1', phaseFirstActorByRound: {}, log: [] };
  for (const piece of state.pieces) {
    const [x, y] = { firebat: [22, 12], parent: [12, 12], core: [10, 22] }[piece.id];
    Object.assign(piece, { isOnField: true, isInReserves: false, deploymentStatus: 'deployed', leadingModelId: piece.models[0].id });
    for (const [index, model] of piece.models.entries()) {
      const spacing = model.baseWidthInches + 0.05;
      Object.assign(model, { isOnField: true, elevation: 'ground_level',
        xInches: x + index % 2 * spacing, yInches: y + Math.floor(index / 2) * spacing });
    }
  }
  bindWave4TokenBoard(inputs, state);
  declareWave3EngineeringCoherencyV1(state, { planIdPrefix: 'wave4-fire-wall-summon' });
  return { state, sourceDefinitionIds, characteristicRuntimeDefinitionIds,
    roundControl: true, roundDefinitionIds: sourceDefinitionIds,
    runtimeOptions: { includeRanged: true, includeMelee: true, includeReleasePhaseControl: true,
      includeFireWallMovement: true, includeFireWallSummonSet: true, includeHits: true,
      includePrecisionChoices: true, includeArmourChoices: true },
    scenario: { kind: 'wave4_fire_wall_summon', fullMatchAdmission: false } };
}
