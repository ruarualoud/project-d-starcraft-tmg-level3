import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadWave4ReaverInputs} from './compile-wave4-reaver.mjs';
import {createWave4TurretRoundScene} from './support/wave4-turret-round-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {createOfficialReleaseRosterStateV2} from '../packages/product-composition/official-release-roster-state-v2.mjs';
import {createOfficialTerrainPieceV1} from '../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs';
import {verifyOfficialReaverBaseSourceV1} from '../packages/source-data/official-reaver-base-source-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4ReaverInputs(root);
const held = inputs.inventory.definitions.filter(row => row.sourceHolds.length);
assert.equal(held.length, 39);
const selected = inputs.artifacts.armyBuilder.catalogueSelection.selectedRecordKeys;
assert.ok(held.every(row => !selected.includes(row.recordKey)));
const scarabs = ['scarab', 'solarite_scarab', 'phasing_scarab'].map(name => 'army_units:' + name);
assert.ok(scarabs.every(key => !selected.includes(key) &&
  inputs.artifacts.geometry.missingProfiles.some(row => row.recordKey === key)));
const {sourceHash, ...sourceBody} = inputs.reaverBaseSource;
assert.equal(sourceHash, hash(sourceBody));
const changed = {...sourceBody, widthMillimetres: 149};
assert.throws(() => verifyOfficialReaverBaseSourceV1({...changed, sourceHash: hash(changed)}),
  /OFFICIAL_REAVER_BASE_SOURCE_INVALID/);

const largeId = 'unit:reaver/large-any-phase@1';
const unit = (id, key) => ({
  unitInstanceId: id, recordKey: 'army_units:' + key, compositionKind: 'small', upgrades: [],
});
const built = createOfficialReleaseRosterStateV2({
  context: inputs.context, sourceDefinitionIds: [largeId], characteristicDefinitionIds: [largeId],
  includeAbilitySourcePhases: true, includeCharacteristicConsumers: true, includeMelee: true,
  candidatesBySide: {
    player1: {sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: ['tactical_cards:gateway'],
      units: [unit('reaver', 'reaver'), unit('core', 'zealot')]},
    player2: {sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:armory'],
      units: [unit('enemy', 'marine')]},
  },
});
const {state: template} = createWave4TurretRoundScene(inputs);
const keys = [
  'round', 'firstPassSideByPhase', 'scores', 'gameOver', 'terminal', 'engagementScale',
  'armyBuildingEngagementScale', 'board', 'officialModelGapTransitPolicy', 'officialMissionRuntimeDescriptor',
  'officialMissionSupplyProfile', 'supplyLossLedger', 'officialMissionRuntimeState',
  'officialMissionDeploymentDraftDataBundle', 'officialMissionEffectCatalogue',
];
const state = {
  ...Object.fromEntries(keys.map(key => [key, structuredClone(template[key])])), ...built.state,
  phase: 'start_of_round', stage: 'mission_start_of_round', activeSideKey: 'player1',
  firstPlayerSideKey: 'player1', phaseFirstActorByRound: {}, log: [],
};
for (const piece of state.pieces) {
  const [x, y] = {reaver: [8, 10], core: [9, 22], enemy: [28, 12]}[piece.id];
  Object.assign(piece, {
    isOnField: true, isInReserves: false, deploymentStatus: 'deployed', leadingModelId: piece.models[0].id,
  });
  piece.models.forEach((model, index) => {
    const spacing = model.baseWidthInches + 0.05;
    const slot = piece.models.length === 6 ? [1, 0, 2, 3, 4, 5][index] : index;
    const triangular = piece.models.length === 3;
    const dx = triangular && index === 2 ? spacing / 2 : slot % 3 * spacing;
    const dy = triangular && index === 2 ? spacing * Math.sqrt(3) / 2 : Math.floor(slot / 3) * spacing;
    Object.assign(model, {isOnField: true, elevation: 'ground_level', xInches: x + dx, yInches: y + dy});
  });
}
const obstruction = createOfficialTerrainPieceV1({
  id: 'reaver-size-one-obstruction', terrainKind: 'impassable', size: 1,
  footprint: {shape: 'axis_aligned_rectangle', minXMilliInches: 11750, maxXMilliInches: 12250,
    minYMilliInches: 9750, maxYMilliInches: 10250},
});
state.board.terrain.push({...obstruction, elevationSurface: false});
declareWave3EngineeringCoherencyV1(state, {planIdPrefix: 'wave4-reaver-foundation'});
const actor = world => world.pieces.find(piece => piece.id === 'reaver');
assert.equal(actor(state).models.length, 1);
assert.equal(actor(state).models[0].baseWidthInches, 5.906);
assert.equal(actor(state).models[0].baseDepthInches, 5.906);
const directory = await fs.mkdtemp(path.join(root, 'build/wave4-web/reaver/foundation-'));
const roomId = 'wave4-reaver-foundation';
const bound = await bindWave4TurretRoom({
  inputs, state, directory, sourceDefinitionIds: [largeId], characteristicRuntimeDefinitionIds: [largeId],
  roundDefinitionIds: [largeId], roundControl: true,
  runtimeOptions: {includeMelee: true, includeRanged: true, includeReleasePhaseControl: true},
  scenario: {kind: 'wave4_reaver_geometry_and_movement', declaredEngineeringPositions: true, fullMatchAdmission: false},
});
const move = x => ({
  leadingModelId: actor(state).models[0].id,
  path: [{xMilliInches: x, yMilliInches: 10000, elevation: 'ground', supportTerrainIds: []}],
  placements: [],
});
let native = bound.open();
let finalHead;
let largeMoveCompleted = false;
const trace = [];
console.log(JSON.stringify({directoryRef: path.relative(root, directory)}));
try {
  const seats = await native.create(roomId, bound.authority);
  for (let step = 0; step < 40; step++) {
    const head = await native.store.loadRoom(roomId);
    const world = head.envelope.state;
    if (world.round === 2 && world.phase === 'movement') break;
    const menu = bound.runtime.enumerate(world, {matchBinding: head.envelope.matchBinding});
    const movement = !largeMoveCompleted && world.phase === 'movement'
      && menu.parameterDomains.find(row => row.actionType === 'move' && row.pieceId === 'reaver');
    const finish = menu.parameterDomains.find(row => row.actionType === 'finish_activation');
    const domain = movement || finish;
    if (movement) {
      assert.throws(() => bound.runtime.instantiate(world, movement, move(2500)),
        /SELECTED_SPATIAL_FULL_BASE_OUTSIDE_BATTLEFIELD/);
      assert.notEqual(world.board.terrain.find(row => row.id === obstruction.id).isRemoved, true);
    }
    const finite = !domain && (menu.candidates.find(row => row.actionType === 'choose_first_actor'
      && row.sourceAction.chosenFirstActorSideKey === 'player1')
      || menu.candidates.find(row => row.actionType === 'pass') || menu.candidates[0]);
    const action = domain || finite;
    assert.ok(action, 'WAVE4_REAVER_ROUND_SUCCESSOR_REQUIRED');
    const result = await native.commit({
      roomId, credential: seats[action.sideKey || world.activeSideKey],
      operationKey: 'step-' + head.stateRevision,
      ...(domain ? {
        select: row => row.domainId === domain.domainId,
        parameters: () => movement ? move(14000) : timingParameters(domain),
      } : {
        kind: 'finite',
        select: row => row.action.actionType === finite.actionType &&
          (finite.actionType !== 'choose_first_actor' || row.action.sourceAction.chosenFirstActorSideKey === 'player1'),
      }),
    });
    assert.equal(result.idempotentReplayVerified, true);
    trace.push({revision: head.stateRevision + 1, phase: world.phase, actionType: action.actionType});
    if (movement) {
      const after = (await native.store.loadRoom(roomId)).envelope.state;
      assert.equal(actor(after).models[0].xInches, 14);
      const removed = after.board.terrain.find(row => row.id === obstruction.id);
      assert.equal(removed.isRemoved, true);
      assert.equal(removed.removedBy.actorUnitId, 'reaver');
      assert.equal(removed.removedBy.sourceFeatureHash, actor(after).officialLargeMovementTrait.sourceFeatureHash);
      largeMoveCompleted = true;
    }
  }
  finalHead = await native.store.loadRoom(roomId);
  const world = finalHead.envelope.state;
  assert.equal(world.round, 2);
  assert.equal(world.phase, 'movement');
  assert.equal(world.officialMissionRuntimeState.scoringHistory.length, 1);
  assert.ok(largeMoveCompleted);
} finally {
  native.close();
}
native = bound.open({readOnly: true});
try {
  await native.restoreDependencies(roomId, bound.authority);
  const bundle = await native.store.loadReplayBundle(roomId);
  const journal = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition')
    .map(row => row.payload.payload.receipt);
  const replay = native.engine.replay({initialEnvelope: bundle.initialEnvelope, journal});
  assert.equal(replay.ok, true);
  assert.deepEqual(replay.envelope, finalHead.envelope);
  assert.equal(journal.length, finalHead.stateRevision);
} finally {
  native.close();
}
const evidence = {
  schema: 'starcraft_tmg_wave4_reaver_foundation_v1', status: 'passed_scoped',
  definitionIds: [largeId], baseSource: inputs.reaverBaseSource, roomId,
  directoryRef: path.relative(root, directory), signedActions: finalHead.stateRevision,
  stateHash: finalHead.envelope.stateHash, trace, fullNativeRound: true, coldReplay: true,
  idempotencyVerified: true, actualFootprintRejectsOffBoard: true,
  actualLargeTerrainRemovalVerified: true, newCompleteAtoms: 0, implementedCumulativeAtoms: 7,
  privateReaverCandidateRecordCount: selected.length, mainBuilderRecordCount: 102,
  missingGeneratedGeometryRecordKeys: scarabs, sourceHeldDefinitions: held.length,
  fullMatchAdmission: false, modelCalls: 0, trainingTruth: false,
};
await atomicWrite(path.join(root, 'docs/development/wave4/evidence/reaver-foundation.public.json'),
  JSON.stringify(evidence, null, 2) + '\n');
console.log(JSON.stringify({status: evidence.status, signedActions: evidence.signedActions}));
