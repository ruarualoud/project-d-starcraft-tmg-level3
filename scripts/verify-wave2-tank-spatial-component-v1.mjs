import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2,
  bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialTerrainLosDataBundleV1 } from '../packages/source-data/official-terrain-los-data-bundle-v1.mjs';
import { createOfficialSiegeModeDataBundleV2 } from '../packages/source-data/official-status-stay-in-play-data-bundle-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { deriveOfficialRoundModelGapMouthsV1 } from '../packages/rule-atoms/official-gap-place-geometry-kernel-v1.mjs';
import { getOfficialGroundSizeClearanceDiameterV13, OFFICIAL_PHYSICAL_GAP_TRANSIT_POLICY_V13 }
  from '../packages/rule-atoms/official-movement-clearance-contract-v13.mjs';
import { assertOfficialSiegeModeActionAllowedV1, isOfficialSiegeModeWeaponEligibleV1 }
  from '../packages/rule-atoms/official-status-stay-in-play-rules-kernel-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const directory = path.join(root, 'build/ticket-28-wave2-capabilities-20261113-v1/tank-spatial');
const previous = 'build/ticket-28-wave2-capabilities-20261113-v1/tank-mode/';
const releaseId = 'wave3-u83-c84-r50-tank-spatial-component-v1';
const geometryRepair = process.argv.includes('--complete-geometry');
const authorityName = geometryRepair ? 'authority-complete-geometry.json' : 'authority.json';
const roomId = 'wave2-tank-spatial' + (geometryRepair ? '-complete-geometry' : '');
const movementRoomId = roomId + '-declared-next-window';
const read = async ref => JSON.parse(await fs.readFile(path.resolve(root, ref), 'utf8'));
const ref = name => path.relative(root, path.join(directory, name));
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return ref(name);
}
function openRegistry() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
  return { store, resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function openPrevious() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.resolve(root, previous, 'releases.sqlite') });
  try {
    return await createOfficialReleaseResolverV2({ store, loadArtifact: read }).resolve({
      releaseId: 'wave3-u83-c84-r50-tank-mode-component-v1-heal-v2', purpose: 'ability_component' });
  } finally { store.close(); }
}
function tank(state) { return state.pieces.find(piece => piece.id === 'tank-1'); }
function movementDomain(runtime, state) {
  return runtime.enumerate(state, { sideKey: 'player1' }).parameterDomains
    .find(row => row.actionType === 'move' && row.pieceId === 'tank-1');
}
function movementParameters(state) {
  return { leadingModelId: tank(state).models[0].id,
    path: [{ xMilliInches: 10000, yMilliInches: 10000 },
      { xMilliInches: 17000, yMilliInches: 10000 }], placements: [] };
}
function setGap(state, width) {
  const models = state.pieces.find(piece => piece.id === 'friendly-marines').models;
  const offset = (width + models[0].baseWidthInches * 1000) / 2000;
  const positions = [[13.5, 10 - offset], [13.5, 10 + offset],
    [16.8, 6.4], [20, 8], [20, 12], [16.8, 13.6]];
  for (const [index, model] of models.entries()) {
    [model.xInches, model.yInches] = positions[index];
  }
}
function scene(sourceState, oldAuthority) {
  const state = structuredClone(sourceState);
  state.round = 2;
  state.phase = 'movement';
  state.engagementScale = 'Skirmish';
  state.armyBuildingEngagementScale = 'Skirmish';
  state.activeSideKey = 'player1';
  state.log = [];
  const agreement = structuredClone(oldAuthority.state.board.specialTerrainAgreement);
  delete agreement.agreementHash;
  agreement.terrainEntries = [];
  state.board = { widthInches: 36, heightInches: 36, tokens: [], effectMarkers: [], terrain: [],
    specialTerrainAgreement: { ...agreement, agreementHash: hash(agreement) }, accessPoints: [],
    engagementGeometry: structuredClone(oldAuthority.state.board.engagementGeometry) };
  state.phaseFirstActorByRound = { '2:movement': { round: 2, phase: 'movement', chosenFirstActorSideKey: 'player1' } };
  state.officialModelGapTransitPolicy = structuredClone(OFFICIAL_PHYSICAL_GAP_TRANSIT_POLICY_V13);
  for (const piece of state.pieces) {
    piece.isOnField = true;
    piece.isInReserves = false;
    for (const [index, model] of piece.models.entries()) {
      model.isOnField = true;
      model.xInches = piece.id === 'tank-1' ? 10 : 28 + index % 3 * 1.4;
      model.yInches = piece.id === 'tank-1' ? 10 : 25 + Math.floor(index / 3) * 1.4;
    }
  }
  setGap(state, 3050);
  return state;
}
function payment(domain, state) {
  const cardId = state.cardResources.player1.find(card => card.cardKind === 'faction').cardInstanceId;
  return { activeUnitId: 'tank-1', paymentCardInstanceIds:
    domain.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1 && ids[0] === cardId) };
}
async function openProduct() {
  const registry = openRegistry();
  try {
    const context = await registry.resolver.resolve({ releaseId, purpose: 'ability_component' });
    const selection = await read(ref('selection.json'));
    const authority = await read(ref(authorityName));
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: selection.definitionIds, spatialState: authority.state });
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory, filename: geometryRepair ? 'complete-geometry-room.sqlite' : 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { ...registry, context, authority, runtime, native,
      close: () => { native.close(); registry.close(); } };
  } catch (error) { registry.close(); throw error; }
}

await fs.mkdir(directory, { recursive: true });
if (geometryRepair) {
  const original = await read(ref('authority.json'));
  const old = await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json');
  const state = structuredClone(original.state);
  state.board.engagementGeometry = structuredClone(old.state.board.engagementGeometry);
  state.board.accessPoints = [];
  const { receiptHash, ...body } = original;
  const repaired = { ...body, state };
  await save(authorityName, { ...repaired, receiptHash: hash(repaired) });
  await save('geometry-fixture-repair.json', { cause: 'conditional board omitted actual factory engagementGeometry and empty accessPoints',
    originalAuthorityRetained: true, originalRoomRetained: true, sourceRef: 'build/ticket-28-wave3-release-context-20261112-v1/native-authority.json',
    pieceAndCardStateUnchanged: hash(state.pieces) === hash(original.state.pieces) && hash(state.cardResources) === hash(original.state.cardResources) });
}
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'),
  identity: { factoryModule: 'packages/product-composition/official-release-roster-state-v2.mjs',
    factoryExport: 'createOfficialReleaseRosterStateV2',
    sourceRef: previous + 'heal-runtime.json', contractVersion: 'T28-W3-07-tank-spatial-native-v1' }, steps: [
    { name: 'read', openProduct: openPrevious, check: async context => {
      const selection = await read(previous + 'heal-selection.json');
      const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds: selection.definitionIds });
      assert.deepEqual(runtime.descriptor, await read(previous + 'heal-runtime.json'));
      const old = await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json');
      const terrain = createOfficialTerrainLosDataBundleV1({ dataset:
        await read('build/ticket-28-wave3-release-context-20261112-v1/legacy-dataset.json') });
      assert.deepEqual(terrain, old.state.officialTerrainLosDataBundle);
      const evidenceRef = await save('read.json', { previousComponentDescriptorUnchanged: true,
        previousRuntimeHash: runtime.descriptor.runtimeHash, oldTerrainBundleUnchanged: true,
        oldTerrainHash: terrain.bundleHash });
      return { evidenceRef, checkpointRef: evidenceRef };
    } },
    { name: 'compile', openProduct: openPrevious, check: async context => {
      const selection = await read(previous + 'heal-selection.json');
      const old = await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json');
      const candidate = sideKey => ({ sideKey, scaleId: 'Skirmish', mineralBudget: 500,
        factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: [], units: [] });
      const candidatesBySide = { player1: candidate('player1'), player2: candidate('player2') };
      candidatesBySide.player1.tacticalCardRecordKeys = ['tactical_cards:factory__tech_lab_'];
      candidatesBySide.player1.units = [
        { unitInstanceId: 'tank-1', recordKey: 'army_units:siege_tank', compositionKind: 'small',
          upgrades: [{ upgradeName: 'Mode Transformation' }] },
        { unitInstanceId: 'friendly-marines', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] }];
      candidatesBySide.player2.units = [{ unitInstanceId: 'opponent-marines', recordKey: 'army_units:marine',
        compositionKind: 'small', upgrades: [] }];
      const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
        legacyDisclosurePolicy: old.state.officialRosterDisclosureDataBundle });
      const state = scene(setup.state, old);
      state.officialStatusStayInPlayDataBundle = createOfficialSiegeModeDataBundleV2({ context });
      const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
        definitionIds: selection.definitionIds, spatialState: state });
      state.officialCharacteristicStatusFamilySourceBundle = runtime.bundle;
      assert.equal(tank(state).sizeCharacteristic, 2);
      assert.equal(getOfficialGroundSizeClearanceDiameterV13(tank(state)), 3000);
      assert.equal(tank(state).models[0].baseWidthInches, 5.906);
      const tampered = structuredClone(tank(state));
      tampered.officialLargeMovementTrait.payloadHash = '0'.repeat(64);
      assert.throws(() => getOfficialGroundSizeClearanceDiameterV13(tampered), /LARGE_SOURCE_MISMATCH/);
      const boundaryModelIds = state.pieces.find(piece => piece.id === 'friendly-marines').models.slice(0, 2).map(model => model.id);
      const mouths = deriveOfficialRoundModelGapMouthsV1({ state, actor: tank(state),
        path: movementParameters(state).path, boundaryModelIds });
      assert.equal(mouths.length, 1);
      assert.equal(mouths[0].requiredWidthMilliInches, 3000);
      const narrow = structuredClone(state);
      setGap(narrow, 2950);
      assert.equal(deriveOfficialRoundModelGapMouthsV1({ state: narrow, actor: tank(narrow),
        path: movementParameters(narrow).path, boundaryModelIds }).length, 0);
      await save('runtime.json', runtime.descriptor);
      await save('selection.json', selection);
      const manifest = context.manifest;
      const nextManifest = createOfficialReleaseManifestV2({ releaseId, snapshot: context.snapshot,
        dataset: context.dataset, sourceRevision: await read(manifest.source.sourceRevisionRef),
        snapshotRef: manifest.source.snapshotRef, datasetRef: manifest.source.datasetRef,
        sourceRevisionRef: manifest.source.sourceRevisionRef, referenceSources: manifest.source.references,
        sourcePolicy: manifest.source.policy, components: { ...manifest.components,
          rulesRuntime: { ref: ref('runtime.json'), version: runtime.descriptor.runtimeVersion,
            integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
      const registry = openRegistry();
      try {
        registry.resolver.register(nextManifest);
        const nextContext = await registry.resolver.resolve({ releaseId, purpose: 'ability_component' });
        await save('authority.json', createWave3ComponentEngineeringAuthorityV1({ context: nextContext, state,
          scenario: { battlefieldPlacementAndRoundAreDeclared: true, deploymentActionsExecuted: false,
            completeMatch: false, physicalGapMilliInches: 3050 } }));
      } finally { registry.close(); }
      const evidenceRef = await save('compile.json', { rosterConstructionHash: setup.rosterConstructionHash,
        candidatesBySide, tank: tank(state), gapCertificate: mouths[0],
        narrowGapCertificateRejected: true, terrainProfiles: state.officialTerrainLosDataBundle.profiles.length,
        largeTerrainDestructionCovered: false, fullMatchCoverage: false });
      return { evidenceRef, checkpointRef: ref('authority.json') };
    } },
    { name: 'consume', repairRef: geometryRepair ? 'T28-W3-07-fixture-retain-native-board-geometry' : undefined, openProduct, check: async ({ native, authority, runtime }) => {
      const credentials = await native.create(roomId, authority);
      const before = await native.store.loadRoom(roomId);
      const domain = movementDomain(runtime, before.envelope.state);
      assert.ok(domain);
      assert.equal(domain.constraints.groundMovementClearance.diameterMilliInches, 3000);
      const result = await native.commit({ roomId, credential: credentials.player1, operationKey: 'gain-mode',
        select: row => row.abilityName === 'Mode Transformation', parameters: row => payment(row, before.envelope.state) });
      const after = await native.store.loadRoom(roomId);
      assert.equal(tank(after.envelope.state).sizeCharacteristic, 3);
      assert.equal(movementDomain(runtime, after.envelope.state), undefined);
      assert.throws(() => runtime.instantiate(after.envelope.state, domain, movementParameters(before.envelope.state)), /DOMAIN_STALE/);
      for (const action of ['move', 'run', 'charge', 'disengage', 'close_ranks']) {
        assert.throws(() => assertOfficialSiegeModeActionAllowedV1(after.envelope.state, tank(after.envelope.state), action),
          /SIEGE_MODE_FORBIDS_ACTION/);
      }
      const weaponEligibility = Object.fromEntries(['Twin Cannon', 'Shock Cannon', 'Rolling Over'].map(name =>
        [name, isOfficialSiegeModeWeaponEligibleV1(after.envelope.state, tank(after.envelope.state), name)]));
      assert.deepEqual(weaponEligibility, { 'Twin Cannon': false, 'Shock Cannon': true, 'Rolling Over': false });
      await save('mode-checkpoint.json', { envelope: after.envelope, sourceRoomId: roomId });
      const evidenceRef = await save('consume.json', { revision: after.stateRevision,
        movementRemovedFromNativeMenu: true, staleMoveRejected: true, weaponEligibility,
        appliedModeAction: result.preview.core.action, idempotentReplayVerified: true,
        actualRangedAndReserveReturnActionsCovered: false });
      return { evidenceRef, checkpointRef: ref('mode-checkpoint.json') };
    } },
    { name: 'successor', repairRef: 'T28-W3-07-fixture-expect-native-model-clearance-rejection', openProduct, check: async ({ native, runtime, context }) => {
      const prefix = await read(ref('mode-checkpoint.json'));
      const next = structuredClone(prefix.envelope.state);
      next.round = 3;
      next.phaseFirstActorByRound['3:movement'] = { round: 3, phase: 'movement', chosenFirstActorSideKey: 'player1' };
      delete next.selectedRosterActivationWindow;
      for (const card of next.cardResources.player1) card.readiness = 'ready';
      const authority = createWave3ComponentEngineeringAuthorityV1({ context, state: next,
        scenario: { declaredNextMovementWindowFromNativeRevision: prefix.envelope.stateRevision,
          sourceRoomId: roomId, completeRoundExecuted: false, completeMatch: false } });
      await save('next-window-authority.json', authority);
      const credentials = await native.create(movementRoomId, authority);
      await native.commit({ roomId: movementRoomId, credential: credentials.player1, operationKey: 'lose-mode',
        select: row => row.abilityName === 'Mode Transformation', parameters: row => payment(row, next) });
      const beforeMove = await native.store.loadRoom(movementRoomId);
      const state = beforeMove.envelope.state;
      assert.equal(tank(state).sizeCharacteristic, 2);
      const domain = movementDomain(runtime, state);
      assert.ok(domain);
      const parameters = movementParameters(state);
      const beforeHash = hash(state);
      const query = runtime.spatial.query({ state, request: { queryKind: 'legal_full_path_movement',
        domainId: domain.sourceDomain.domainId, parameters } });
      assert.equal(hash(state), beforeHash);
      const narrow = structuredClone(state);
      setGap(narrow, 2950);
      const narrowDomain = movementDomain(runtime, narrow);
      assert.throws(() => runtime.instantiate(narrow, narrowDomain, movementParameters(narrow)),
        /SELECTED_SPATIAL_PATH_MODEL_CLEARANCE_INSUFFICIENT/);
      const moved = await native.commit({ roomId: movementRoomId, credential: credentials.player1,
        operationKey: 'move-through-large-gap', select: row => row.domainId === domain.domainId, parameters: () => parameters });
      assert.deepEqual(query.result.action, moved.preview.core.action.sourceAction);
      const afterMove = await native.store.loadRoom(movementRoomId);
      assert.equal(tank(afterMove.envelope.state).models[0].xInches, 17);
      assert.equal(afterMove.envelope.state.selectedRosterActivationWindow.stage, 'after_action');
      await native.commit({ roomId: movementRoomId, credential: credentials.player1, operationKey: 'finish-tank',
        select: row => row.actionType === 'finish_activation' && row.pieceId === 'tank-1', parameters: () => ({}) });
      const after = await native.store.loadRoom(movementRoomId);
      assert.equal(after.envelope.state.activeSideKey, 'player2');
      assert.ok(runtime.enumerate(after.envelope.state, { sideKey: 'player2' }).parameterDomains.some(row => row.actionType === 'move'));
      await save('movement-checkpoint.json', { envelope: after.envelope, sourceRoomId: movementRoomId });
      const evidenceRef = await save('successor.json', { revision: after.stateRevision, position: tank(after.envelope.state).models[0],
        queryAction: query.result.action, appliedAction: moved.preview.core.action.sourceAction,
        actualBaseEndpointChecked: true, narrowGapRejected: true,
        nextActor: after.envelope.state.activeSideKey, nextActorMoveMenuPresent: true,
        completeRoundExecuted: false, idempotentReplayVerified: true });
      return { evidenceRef, checkpointRef: ref('movement-checkpoint.json') };
    } },
    { name: 'coldRecovery', openProduct, check: async ({ native, runtime }) => {
      const authority = await read(ref('next-window-authority.json'));
      const credentials = await native.create(movementRoomId, authority);
      const current = await native.store.loadRoom(movementRoomId);
      const saved = await read(ref('movement-checkpoint.json'));
      assert.deepEqual(current.envelope, saved.envelope);
      assert.equal(current.stateRevision, 3);
      assert.equal(tank(current.envelope.state).sizeCharacteristic, 2);
      assert.equal(tank(current.envelope.state).activatedPhases.movement, true);
      assert.equal(tank(current.envelope.state).officialLargeMovementTrait.minimumGapMilliInches, 3000);
      const legal = await native.room.legalSpace({ roomId: movementRoomId, seatToken: credentials.player2.seatToken });
      assert.equal(legal.ok, true, JSON.stringify(legal));
      assert.ok(legal.legalSpace.parameterDomains.some(row => row.actionType === 'move' && row.sideKey === 'player2'));
      assert.equal(runtime.descriptor.runtimeVersion, '2.1.0');
      const evidenceRef = await save('cold-recovery.json', { revision: current.stateRevision,
        stateHash: current.envelope.stateHash, bindingHash: current.envelope.matchBindingHash,
        restoredExactly: true, nextNativeLegalSpaceValid: true, runtimeHash: runtime.descriptor.runtimeHash });
      return { evidenceRef, checkpointRef: ref('movement-checkpoint.json') };
    } },
  ] });
console.log(JSON.stringify({ status: result.status, steps: Object.keys(result.passed), failures: result.failures }));
