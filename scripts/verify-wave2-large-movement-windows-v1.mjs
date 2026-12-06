import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2, refreshOfficialReleaseRosterDerivedStateV2 }
  from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 }
  from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialTerrainPieceV1 } from '../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import { createOfficialBattlefieldTokenV1 } from '../packages/rule-atoms/official-battlefield-token-marker-rules-kernel-v1.mjs';
import { createOfficialRoundSupplyStateV1 } from '../packages/rule-atoms/official-round-supply-state-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'large-movement-windows/';
const directory = path.join(root, output);
const largeId = 'unit:siege_tank/large-any-phase@1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const specs = [
  { id: 'run', actionType: 'run', phase: 'assault' },
  { id: 'disengage', actionType: 'disengage', phase: 'movement' },
  { id: 'deploy', actionType: 'deploy', phase: 'movement' },
];
const roomId = id => 'wave2-large-window-' + id;
const releaseId = id => 'wave3-large-window-' + id + '-v1';
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: state, definitionIds: [largeId] });
const tank = state => state.pieces.find(row => row.id === 'tank-1');
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry();
  const manifest = await read('content/source-releases/wave3-20261116-deep-tunnel-geometry-release-v2.json');
  product.resolver.register(manifest);
  return { ...product, context: await product.resolver.resolve({ releaseId: manifest.releaseId, purpose: 'area_ability_component' }) };
}
function terrain(id, size, x, y, terrainKind = 'impassable') {
  return { ...createOfficialTerrainPieceV1({ id, size, terrainKind, standableHorizontalSurface: false,
    footprint: { shape: 'axis_aligned_rectangle', minXMilliInches: x, maxXMilliInches: x + 400,
      minYMilliInches: y, maxYMilliInches: y + 400 } }),
    elevationSurface: false, isRemoved: false, terrainId: id, accessPoints: [] };
}
async function makeState(context, spec) {
  const seed = (await read(parent + 'corrosive-bile-producer/large/authority.json')).state;
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry'];
  const candidatesBySide = structuredClone((await read(parent + 'tank-spatial/compile.json')).candidatesBySide);
  for (const candidate of Object.values(candidatesBySide)) {
    candidate.scaleId = 'Standard'; candidate.mineralBudget = 2000;
  }
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide, canonicalResourceTypes: true,
    characteristicDefinitionIds: [largeId], legacyDisclosurePolicy:
      (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle });
  const state = { ...Object.fromEntries(fields.map(key => [key, structuredClone(seed[key])])), ...roster.state,
    log: [], round: 2, phase: spec.phase, activeSideKey: 'player1', firstPlayerSideKey: 'player1',
    phaseFirstActorByRound: { ['2:' + spec.phase]: { round: 2, phase: spec.phase, chosenFirstActorSideKey: 'player1' } } };
  state.board.terrain = spec.id === 'deploy' ? [
    terrain('low-path0', 0, 19800, 34800), terrain('low-path1', 1, 19800, 33000), terrain('low-end1', 1, 22700, 29800),
  ] : [terrain('low-path0', 0, 13200, 9800), terrain('low-path1', 1, 14400, 9800), terrain('low-end1', 1, 18700, 9800)];
  state.board.terrain.push(terrain('untouched-low', 1, 31000, 31000), terrain('ordinary-kept', 0, 31000, 29000, 'ordinary'));
  state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({ terrainEntries: state.board.terrain.map(row => ({
    terrainId: row.id, terrainKind: row.terrainKind, adjacentElevationPairs: [], accessPoints: [] })) });
  state.board.accessPoints = [];
  state.board.tokens = [createOfficialBattlefieldTokenV1({ registry: state.officialBattlefieldTokenMarkerRegistry,
    tokenId: 'crossed-token', tokenKind: 'creep_tumor', baseShape: 'round', baseDiameterMm: 28,
    coordinate: spec.id === 'deploy' ? { x: 20, y: 35 } : { x: 13.5, y: 10.5 }, createdRound: 2 })];
  state.board.markers = []; state.board.effectMarkers = [];
  for (const piece of state.pieces) {
    const fielded = piece.id !== 'friendly-marines' && (piece.id !== 'tank-1' || spec.id !== 'deploy');
    piece.isOnField = fielded; piece.isInReserves = !fielded;
    piece.activatedPhases = { movement: piece.id === 'tank-1' && spec.id === 'run', assault: false, combat: false };
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: fielded,
      xInches: piece.id === 'tank-1' ? 10 : spec.id === 'disengage' ? 6 - index % 3 * 1.3 : 40 + index % 3 * 1.3,
      yInches: piece.id === 'tank-1' ? 10 : spec.id === 'disengage' ? 10 + Math.floor(index / 3) * 1.3 : 25 + Math.floor(index / 3) * 1.3,
      elevation: 'ground', supportTerrainIds: [] }));
  }
  return refreshOfficialReleaseRosterDerivedStateV2({ context, state });
}
function parameters(state, spec) {
  const common = { leadingModelId: tank(state).models[0].id, placements: [] };
  if (spec.id !== 'deploy') return { ...common, path: [{ xMilliInches: 17000, yMilliInches: 10000,
    elevation: 'ground', supportTerrainIds: [] }] };
  const segment = state.officialDeploymentGeometryBinding.entryEdgesByPlayer.player1.segments[0];
  assert.equal(segment.side, 'top');
  return { ...common, entrySegmentId: segment.segmentId, entryAlongEdgeMilliInches: 20000,
    path: [{ xMilliInches: 20000, yMilliInches: 32000, elevation: 'ground', supportTerrainIds: [] }] };
}
async function registerScene(context, state, spec) {
  const runtime = runtimeFor(context, state);
  const descriptorRef = await save(spec.id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const m = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(spec.id), dataset: context.dataset,
      snapshot: context.snapshot, sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef,
      snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef,
      referenceSources: m.source.references, sourcePolicy: m.source.policy, components: { ...m.components,
        rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
          integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const current = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'area_ability_component' });
    await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: current, state,
      scenario: { budget: 2000, fullRosterSpend: false, fullMatch: false, phaseDeclared: spec.phase,
        declaredInitialPositionsAndEngagement: true, declaredMovementActivation: spec.id === 'run',
        terrainFactory: 'createOfficialTerrainPieceV1', tokenFactory: 'createOfficialBattlefieldTokenV1',
        tokenGeneratedByAbility: false, priorOldMoveEvidence: parent + 'large-terrain/REPORT.zh-CN.md' } }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec) {
    let authority = await read(output + spec.id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'area_ability_component' });
    const recordFolder = spec.id === 'deploy' ? spec.id + '/entry-speed-corrected' : spec.id;
    if (spec.id === 'deploy') {
      try { authority = await read(output + recordFolder + '/authority.json'); }
      catch (error) {
        if (error.code !== 'ENOENT') throw error;
        const state = structuredClone(authority.state);
        state.board.terrain = state.board.terrain.map(row => row.id === 'low-end1'
          ? terrain('low-end1', 1, 22700, 31800) : row);
        state.board.tokens = [createOfficialBattlefieldTokenV1({ registry: state.officialBattlefieldTokenMarkerRegistry,
          tokenId: 'crossed-token', tokenKind: 'creep_tumor', baseShape: 'round', baseDiameterMm: 28,
          coordinate: { x: 22, y: 35.4 }, createdRound: 2 })];
        const legacy = await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json');
        const gameplay = legacy.state.officialCurrentProductGameplayDataBundle;
        const profile = gameplay.missionScoringProfile;
        const currentMission = context.dataset.recordsByKey[profile.recordKey].payload;
        assert.equal(Number(currentMission.startingSupply), profile.startingSupply);
        assert.equal(currentMission.extraSupply, profile.extraSupplyPerRound + ' per round');
        assert.equal(Number(currentMission.gameLength), profile.gameLengthRounds);
        state.officialRoundSupplyState = createOfficialRoundSupplyStateV1({ state, gameplayDataBundle: gameplay,
          rulesRuntimeHash: runtimeFor(context, state).descriptor.runtimeHash });
        authority = createWave3ComponentEngineeringAuthorityV1({ context, state, scenario: {
          ...authority.conditionalEngineeringScenario, priorInvalidFixtureRetained: output + spec.id + '/authority.json',
          priorSupplyFixtureRetained: output + spec.id + '/supply-corrected/authority.json',
          actualOffBoardLeadingBaseStartRespected: true, declaredEntryEndpoint: [20, 32],
          declaredRoundSupplyFromRealKernel: true, supplySourceRef: 'build/ticket-28-wave3-release-context-20261112-v1/native-authority.json',
          missionSupplyFieldsEqualCurrentRelease: true, currentMissionRecordKey: profile.recordKey,
          missionIntegrationScope: 'declared_unchanged_Hold_Position_supply_only_not_full_Wave3_mission_integration' } });
        await save(recordFolder + '/authority.json', authority);
      }
    }
    const runtime = runtimeFor(context, structuredClone(authority.state));
    assert.deepEqual(runtime.descriptor, await read(output + spec.id + '/runtime.json'));
    const folder = path.join(directory, recordFolder);
    const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { spec, recordFolder, folder, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.spec.id));
  await save(branch.recordFolder + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function replay(branch) {
  const id = roomId(branch.spec.id);
  await branch.native.restoreDependencies(id, branch.authority);
  const before = await branch.native.store.loadRoom(id);
  const bundle = await branch.native.store.loadReplayBundle(id);
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  const files = (await fs.readdir(branch.folder)).filter(name => /^checkpoint-r\d+\.json$/.test(name));
  for (const file of files) {
    const expected = (await read(output + branch.recordFolder + '/' + file)).envelope;
    const result = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
    assert.equal(result.ok, true, JSON.stringify(result)); assert.deepEqual(result.envelope, expected);
  }
  assert.deepEqual(await branch.native.store.loadRoom(id), before);
  return { id: branch.spec.id, receipts: receipts.length, checkpoints: files.length, replayExact: true };
}

await fs.mkdir(directory, { recursive: true });
const boundary = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: 'coordination/wave3/new-definition-inventory.json',
  contractVersion: 'T28-W3-07-large-formal-source-run-disengage-deploy-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async product => {
    const source = product.context.dataset.recordsByKey['army_units:siege_tank'].payload.upgrades.find(row => row.name === 'Large');
    assert(source.description.includes('during any movement action'));
    const evidenceRef = await save('read.json', { source, priorMoveRef: parent + 'large-terrain/verification/boundary.json',
      remainingAfterThisBoundary: ['charge', 'close_ranks', 'logical_group_native', 'full_match_and_MCP_UI'], modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const state = await makeState(product.context, spec);
      const runtime = runtimeFor(product.context, state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.65.0');
      assert(runtime.catalogue.definitions.some(row => row.definitionId === largeId && row.execution.status === 'executable_exact'));
      const facts = runtime.query(state, { queryKind: 'characteristic_status_projection', pieceId: 'tank-1' }).result.largeMovement;
      assert.equal(facts.minimumGapMilliInches, 3000); assert.equal(facts.sourceDefinitionId, largeId);
      assert.equal(facts.canonicalSourceFeatureHash, facts.pieceTraitFeatureHash);
      const bad = structuredClone(state); delete bad.officialLargeTerrainRemovalPolicy;
      assert.throws(() => runtimeFor(product.context, bad), /CHARACTERISTIC_LARGE_MOVEMENT_CONSUMER_REQUIRED/);
      const wrong = structuredClone(state); wrong.pieces.find(row => row.id === 'tank-1').officialLargeMovementTrait.sourceFeatureHash = '0'.repeat(64);
      assert.throws(() => runtimeFor(product.context, wrong), /SELECTED_SPATIAL_LARGE_TERRAIN_SOURCE_MISMATCH/);
      await registerScene(product.context, state, spec);
      cases.push({ id: spec.id, source: facts, actualRosterFactory: true, missingConsumerAndWrongSourceRejected: true });
    }
    const evidenceRef = await save('compile.json', { cases, newSemanticAtoms: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec.id), branch.authority);
        await checkpoint(branch);
        const before = await branch.native.store.loadRoom(roomId(spec.id));
        const initial = await branch.native.store.loadReplayBundle(roomId(spec.id));
        const state = initial.initialEnvelope.state;
        const input = parameters(state, spec);
        const query = branch.runtime.query(state, { queryKind: 'legal_full_path_movement', pieceId: 'tank-1', actionType: spec.actionType, parameters: input });
        assert.deepEqual(await branch.native.store.loadRoom(roomId(spec.id)), before);
        const removed = query.result.action.sourceAction.spatialPlan.largeTerrainRemoval.largeRemovedTerrainIds;
        assert.deepEqual(removed, ['low-end1', 'low-path0', 'low-path1']);
        const applied = await branch.native.commit({ roomId: roomId(spec.id), credential: credentials.player1,
          operationKey: 'large-' + spec.actionType, select: row => row.actionType === spec.actionType && row.pieceId === 'tank-1',
          parameters: () => input });
        assert.deepEqual(applied.preview.core.action, query.result.action);
        const current = await checkpoint(branch);
        assert.deepEqual(current.envelope.state.board.tokens, state.board.tokens);
        assert.deepEqual(current.envelope.state.board.terrain.filter(row => row.isRemoved).map(row => row.id).sort(), removed);
        assert.equal(current.envelope.state.board.terrain.find(row => row.id === 'untouched-low').isRemoved, false);
        assert.equal(current.envelope.state.board.terrain.find(row => row.id === 'ordinary-kept').isRemoved, false);
        cases.push({ id: spec.id, revision: current.stateRevision, removed, tokenPreserved: true, queryEqualsNative: true,
          exactEnd: [tank(current.envelope.state).models[0].xInches, tank(current.envelope.state).models[0].yInches] });
      } finally { branch.close(); }
    }
    const evidenceRef = await save('consume.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec.id), branch.authority);
        await branch.native.commit({ roomId: roomId(spec.id), credential: credentials.player1,
          operationKey: 'finish', select: row => row.actionType === 'finish_activation' && row.pieceId === 'tank-1', parameters: () => ({}) });
        const current = await checkpoint(branch);
        assert.equal(current.envelope.state.activeSideKey, 'player2');
        const menu = branch.runtime.enumerate(current.envelope.state);
        const nextChoices = [...menu.parameterDomains, ...menu.candidates].filter(row => row.sideKey === 'player2' && row.isEnabled !== false);
        if (spec.id === 'run') {
          assert.equal(current.envelope.state.pieces.find(row => row.id === 'opponent-marines').activatedPhases.movement, false);
          assert.equal(nextChoices.length, 0);
        } else assert(nextChoices.length > 0);
        cases.push({ id: spec.id, revision: current.stateRevision, nextActor: 'player2', actualSuccessorMenu: nextChoices.length > 0,
          successorScope: spec.id === 'run' ? 'native_handoff_only_opponent_not_movement_activated_full_Match_pass_pending' : 'native_handoff_and_enabled_next_player_menu' });
      } finally { branch.close(); }
    }
    const evidenceRef = await save('successor.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try { cases.push(await replay(branch)); } finally { branch.close(); }
    }
    const evidenceRef = await save('cold-recovery.json', { cases, modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: boundary.status, passed: Object.keys(boundary.passed), failures: boundary.failures }));

if (boundary.status === 'passed') {
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'large-terrain/authority.json',
    contractVersion: 'T28-W3-07-large-previous-native-move-preserved-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: async () => registry(path.join(root, parent, 'large-terrain')), check: async product => {
    const authority = await read(parent + 'large-terrain/authority.json');
    const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: 'ability_component' });
    const selection = await read(parent + 'tank-spatial/selection.json');
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds: selection.definitionIds, spatialState: authority.state });
    assert.deepEqual(runtime.descriptor, await read(parent + 'large-terrain/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(root, parent, 'large-terrain'), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    try {
      await native.restoreDependencies('wave2-large-terrain', authority);
      const before = await native.store.loadRoom('wave2-large-terrain');
      const bundle = await native.store.loadReplayBundle('wave2-large-terrain');
      const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
      const restored = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
      assert.equal(restored.ok, true, JSON.stringify(restored)); assert.deepEqual(restored.envelope, before.envelope);
      assert.deepEqual(await native.store.loadRoom('wave2-large-terrain'), before);
      const evidenceRef = await save('legacy-control.json', { oldVersion: runtime.descriptor.runtimeVersion,
        receipts: receipts.length, descriptorExact: true, replayExact: true, originalRoomUnchanged: true });
      return { evidenceRef, checkpointRef: evidenceRef };
    } finally { native.close(); }
  } }] });
  console.log(JSON.stringify({ legacy: legacy.status, failures: legacy.failures }));
}
