import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { createWave4PvpScopedTableV1, WAVE4_COMBINED_ABILITY_SCOPE } from './support/wave4-pvp-scoped-table-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration } from '../packages/product-composition/wave3-human-match-v1.mjs';
import { prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY } from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import { refreshOfficialReleaseRosterDerivedStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import { createOfficialTerrainElevationAgreementV1 } from '../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await compileWave4PvpDataCandidate(root, { includeBattlefieldAssets: true, includeReviewedBurrow: true });
const unit = (id, upgradeNames = []) => ({ unitInstanceId: id, recordKey: 'army_units:' + id, compositionKind: 'small', upgradeNames });
const recipes = { player1: { factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:armory'],
  units: [unit('firebat', ['Need A Light?']), unit('raven')] },
  player2: { factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: ['tactical_cards:gateway'], units: [unit('adept')] } };
const candidates = Object.entries(recipes).map(([sideKey, recipe]) => ({ ...recipe, sideKey, scaleId: 'Standard', mineralBudget: 2000,
  units: recipe.units.map(({ upgradeNames, ...unit }) => ({ ...unit, upgrades: upgradeNames.map(upgradeName => ({ upgradeName })) })) }));
const setup = (await loadWave3HumanMatchSetupsV1(root)).find(row => row.scale === 'Standard');
const roomId = 'wave4-hidden-loss-flamer';
const opening = prepareOfficialStandardEngineeringOpeningV1({ releaseContext: inputs.context, dataset: inputs.dataset, snapshot: inputs.snapshot,
  roomId, recipes, mapConfiguration: wave3HumanMapConfiguration(setup), deploymentRecordKey: setup.deploymentRecordKey,
  missionRecordKey: 'faction_cards:mission_hold_position', armySpendPolicy: OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY });
const scene = createWave4PvpScopedTableV1({ inputs, opening, candidates, abilityScope: WAVE4_COMBINED_ABILITY_SCOPE });
const state = structuredClone(scene.state);
Object.assign(state, { phase: 'combat', stage: 'activation_phases', activeSideKey: 'player1', firstPlayerSideKey: 'player1',
  phaseFirstActorByRound: { '1:combat': { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player1' } } });
// Isolate the timing boundary with a declared HIDDEN defender inside a live Raven's detection area.
delete state.officialCompetitiveMapRoomFreeze;
state.board.terrain = state.board.terrain.filter(row => row.footprint?.minXMilliInches > 30000);
state.board.accessPoints = [];
state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({ terrainEntries:
  state.board.specialTerrainAgreement.terrainEntries.filter(row => state.board.terrain.some(terrain => terrain.id === row.terrainId)) });
state.board.terrainElevationAgreement = createOfficialTerrainElevationAgreementV1({ supportRelations: [] });
const firebat = state.pieces.find(row => row.id === 'firebat'), adept = state.pieces.find(row => row.id === 'adept');
for (const piece of state.pieces) {
  Object.assign(piece, { isOnField: true, isInReserves: false, deploymentStatus: 'deployed', leadingModelId: piece.models[0].id });
  piece.models.forEach((model, i) => Object.assign(model, { isOnField: true, elevation: 'ground_level',
    xInches: (piece === firebat ? 10 : piece === adept ? 13.95 : 15) + i % 2 * (model.baseWidthInches + 0.05),
    yInches: (piece.id === 'raven' ? 26 : 19) + Math.floor(i / 2) * (model.baseDepthInches + 0.05) }));
}
adept.statuses.push('HIDDEN');
declareWave3EngineeringCoherencyV1(state, { planIdPrefix: roomId });
const directory = await fs.mkdtemp(path.join(root, 'build/wave4-web/flamer-hidden-loss-'));
const bound = await bindWave4TurretRoom({ inputs, ...scene, state: refreshOfficialReleaseRosterDerivedStateV2({ context: inputs.context, state }),
  directory, roundControl: false });
const native = bound.open();
try {
  const seats = await native.create(roomId, bound.authority);
  const load = () => native.store.loadRoom(roomId);
  const menu = head => bound.runtime.enumerate(head.envelope.state, { matchBinding: head.envelope.matchBinding });
  const commit = (row, parameters, operationKey) => native.commit({ roomId, credential: seats[row.sideKey], operationKey,
    select: domain => domain.domainId === row.domainId, parameters: () => parameters });
  const flamer = head => menu(head).parameterDomains.find(row => row.actionType === 'firebat_flamer_fight');
  const head = await load(), first = flamer(head);
  assert.ok(first);
  const attackerModelId = first.constraints.declineCloseRanksFightingModelIds[0];
  const point = model => ({ xMilliInches: Math.round(model.xInches * 1000) + 200, yMilliInches: Math.round(model.yInches * 1000),
    elevation: 'ground', supportTerrainIds: [] });
  const parameters = { primaryTargetUnitId: adept.id, targetModelId: adept.models[0].id, attackerModelId,
    allocations: [{ targetUnitId: adept.id, dice: (first.constraints.declineCloseRanksContributingModelIds.length - 1)
      * first.constraints.declineCloseRanksEffectiveRateOfAttack }] };
  await commit(first, { ...parameters, closeRanksMode: 'move', leadingModelId: attackerModelId, path: [point(firebat.models.find(row => row.id === attackerModelId))],
    placements: firebat.models.filter(row => row.id !== attackerModelId).map(model => ({ ...point(model), modelId: model.id, rotationDegrees: 0 })) }, 'close-ranks');
  const moved = await load(), parent = moved.envelope.state.pendingOfficialDisplacedCloseRanksFight;
  assert.ok(parent && moved.envelope.state.pendingOfficialHiddenLossReaction?.closeRanksParentHash === parent.parentHash);
  for (let step = 0; step < 2; step++) {
    const next = await load();
    if (!next.envelope.state.pendingOfficialHiddenLossReaction) break;
    assert.equal(flamer(next), undefined);
    const choices = menu(next).parameterDomains;
    const row = choices.find(row => row.effectKind === 'hidden_loss_might') || choices.find(row => row.actionType === 'pass_reaction_family_window');
    await commit(row, timingParameters(row), 'reaction-' + step);
  }
  const ready = await load(), resumed = flamer(ready);
  assert.equal(resumed.displacedFightParentHash, parent.parentHash);
  assert.deepEqual(resumed.parameterSchema.properties.closeRanksMode.enum, ['decline']);
  await commit(resumed, { ...parameters, closeRanksMode: 'decline' }, 'flamer');
  const end = await load(), final = end.envelope.state;
  assert.ok(!final.pendingOfficialDisplacedCloseRanksFight && final.pendingOfficialFirebatMeleeAttack);
  assert.ok(final.officialReactionHistory.some(row => row.definitionId === 'card:nerazim/might-of-the-nerazim-any@1'));
  assert.equal(final.displacedCloseRanksFightHistory.filter(row => row.parentHash === parent.parentHash).length, 1);
  const result = { roomId, directoryRef: path.relative(root, directory), abilityScope: scene.scenario.abilityScope,
    initialCondition: 'declared HIDDEN defender within native Raven detection at the Close Ranks boundary',
    reactionDefinitionId: 'card:nerazim/might-of-the-nerazim-any@1', signedActions: end.stateRevision, stateHash: end.envelope.stateHash,
    movementConsumedOnce: true, pendingBatchIds: final.pendingOfficialFirebatMeleeAttack.pendingBatches.map(row => row.id) };
  await atomicWrite(path.join(root, 'docs/development/wave4/evidence/firebat-hidden-loss-continuation.public.json'), JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result));
} finally { native.close(); }
