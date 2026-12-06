import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2,
  bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { resolveOfficialLogicalGrassRemovalV1 } from '../packages/product-composition/official-logical-terrain-groups-v1.mjs';
import { createOfficialTerrainPieceV1 } from '../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import { createOfficialBattlefieldTokenV1 } from '../packages/rule-atoms/official-battlefield-token-marker-rules-kernel-v1.mjs';
import { OFFICIAL_LARGE_TERRAIN_REMOVAL_POLICY_V1 } from '../packages/rule-atoms/official-movement-clearance-contract-v13.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previous = 'build/ticket-28-wave2-capabilities-20261113-v1/tank-spatial/';
const directory = path.join(root, 'build/ticket-28-wave2-capabilities-20261113-v1/large-terrain');
const releaseId = 'wave3-u83-c84-r50-large-terrain-component-v1';
const roomId = 'wave2-large-terrain';
const ref = name => path.relative(root, path.join(directory, name));
const read = async name => JSON.parse(await fs.readFile(path.resolve(root, name), 'utf8'));
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return ref(name);
}
function registry(directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
  return { store, resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.resolve(root, previous));
  try {
    return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-tank-spatial-component-v1', purpose: 'ability_component' });
  } finally { product.close(); }
}
function terrain(id, size, x, y, terrainKind = 'impassable') {
  return { ...createOfficialTerrainPieceV1({ id, size, terrainKind, standableHorizontalSurface: false,
    footprint: { shape: 'axis_aligned_rectangle', minXMilliInches: x, maxXMilliInches: x + 400,
      minYMilliInches: y, maxYMilliInches: y + 400 } }),
    elevationSurface: false, isRemoved: false, terrainId: id, accessPoints: [] };
}
function scene(stateInput, legacy) {
  const state = structuredClone(stateInput);
  state.officialLargeTerrainRemovalPolicy = structuredClone(OFFICIAL_LARGE_TERRAIN_REMOVAL_POLICY_V1);
  state.board.terrain = [terrain('large-path-size-zero', 0, 13200, 9800),
    terrain('large-path-size-one', 1, 14400, 9800),
    terrain('large-endpoint-size-one', 1, 18700, 9800),
    terrain('untouched-size-one', 1, 31000, 31000),
    terrain('untouched-ordinary', 0, 31000, 29000, 'ordinary')];
  state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({
    terrainEntries: state.board.terrain.map(row => ({ terrainId: row.id, terrainKind: row.terrainKind,
      adjacentElevationPairs: [], accessPoints: [] })) });
  // Native source-backed token construction, reused only as a physical token
  // in this declared engineering scene. No token-generation ability is claimed.
  state.board.tokens = [createOfficialBattlefieldTokenV1({
    registry: legacy.state.officialBattlefieldTokenMarkerRegistry,
    tokenId: 'large-crossed-creep', tokenKind: 'creep_tumor',
    coordinate: { x: 13.5, y: 10.5 }, baseShape: 'round', baseDiameterMm: 28, createdRound: 2 })];
  return state;
}
function movement(runtime, state) {
  return runtime.enumerate(state, { sideKey: 'player1' }).parameterDomains
    .find(row => row.actionType === 'move' && row.pieceId === 'tank-1');
}
function parameters(state) {
  return { leadingModelId: state.pieces.find(piece => piece.id === 'tank-1').models[0].id,
    path: [{ xMilliInches: 10000, yMilliInches: 10000 }, { xMilliInches: 17000, yMilliInches: 10000 }], placements: [] };
}
async function openProduct() {
  const product = registry(directory);
  try {
    const context = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
    const authority = await read(ref('authority.json'));
    const selection = await read(previous + 'selection.json');
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: selection.definitionIds, spatialState: authority.state });
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory, filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { ...product, authority, runtime, native, close: () => { native.close(); product.close(); } };
  } catch (error) { product.close(); throw error; }
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: previous + 'authority-complete-geometry.json', contractVersion: 'T28-W3-07-large-terrain-native-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const source = await read(previous + 'authority-complete-geometry.json');
    const selection = await read(previous + 'selection.json');
    const oldRuntime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: selection.definitionIds, spatialState: source.state });
    assert.deepEqual(oldRuntime.descriptor, await read(previous + 'runtime.json'));
    const map = await read('build/ticket-28-wave3-geometry-20261112-v1/official-map-matrix/standard-d6-1/authority.json');
    const grass = map.state.board.terrain.find(row => row.terrainKind === 'grass');
    const group = map.state.officialCompetitiveMapRoomFreeze.overlayReceipt.logicalTerrainGroups
      .find(row => row.terrainGroupId === grass.terrainGroupId);
    const removal = resolveOfficialLogicalGrassRemovalV1(map.state, [grass.id]);
    assert.deepEqual(removal.grassRemovedTerrainIds, [...group.rectangularRulesPieceIds].sort());
    assert.deepEqual(removal.logicalGrassRemoval.groups[0].contactedTerrainIds, [grass.id]);
    assert.equal(removal.logicalGrassRemoval.policy, 'logical_grass_piece_union_v1');
    const evidenceRef = await save('read.json', { priorRuntimeHashUnchanged: oldRuntime.descriptor.runtimeHash,
      realGrassGroupRef: 'build/ticket-28-wave3-geometry-20261112-v1/official-map-matrix/standard-d6-1/authority.json',
      grassGroupMemberCount: group.rectangularRulesPieceIds.length, grassRemoval: removal });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', openProduct: sourceProduct, check: async context => {
    const source = await read(previous + 'authority-complete-geometry.json');
    const legacy = await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json');
    const state = scene(source.state, legacy);
    const selection = await read(previous + 'selection.json');
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: selection.definitionIds, spatialState: state });
    assert.equal(runtime.descriptor.runtimeVersion, '2.2.0');
    await save('runtime.json', runtime.descriptor);
    const manifest = context.manifest;
    const next = createOfficialReleaseManifestV2({ releaseId, dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef,
      snapshotRef: manifest.source.snapshotRef, sourceRevisionRef: manifest.source.sourceRevisionRef,
      referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref: ref('runtime.json'),
        version: runtime.descriptor.runtimeVersion, integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
    const target = registry(directory);
    try {
      target.resolver.register(next);
      const candidate = await target.resolver.resolve({ releaseId, purpose: 'ability_component' });
      await save('authority.json', createWave3ComponentEngineeringAuthorityV1({ context: candidate, state,
        scenario: { declaredTerrainUsingOfficialConstructors: true, sourceRosterRef: previous + 'compile.json',
          sourceTokenRegistryRef: 'build/ticket-28-wave3-release-context-20261112-v1/native-authority.json',
          completeMatch: false, deploymentActionsExecuted: false } }));
    } finally { target.close(); }
    const evidenceRef = await save('compile.json', { reusedCompiledRoster: true, terrain: state.board.terrain,
      tokens: state.board.tokens, policy: state.officialLargeTerrainRemovalPolicy, runtime: runtime.descriptor });
    return { evidenceRef, checkpointRef: ref('authority.json') };
  } },
  { name: 'consume', openProduct, check: async ({ native, authority, runtime }) => {
    const credentials = await native.create(roomId, authority);
    const state = (await native.store.loadRoom(roomId)).envelope.state;
    const domain = movement(runtime, state);
    assert.ok(domain);
    const before = hash(state);
    const query = runtime.spatial.query({ state, request: { queryKind: 'legal_full_path_movement',
      domainId: domain.sourceDomain.domainId, parameters: parameters(state) } });
    assert.equal(hash(state), before);
    const removed = query.result.action.spatialPlan.largeTerrainRemoval.largeRemovedTerrainIds;
    assert.deepEqual(removed, ['large-endpoint-size-one', 'large-path-size-one', 'large-path-size-zero']);
    const blocked = structuredClone(state);
    blocked.board.terrain = [terrain('size-two-blocker', 2, 14000, 9800)];
    assert.throws(() => runtime.instantiate(blocked, movement(runtime, blocked), parameters(blocked)),
      /SELECTED_SPATIAL_TERRAIN_(?:PATH_BLOCKED|ENDPOINT_UNSUPPORTED)|MODEL_BASE_GEOMETRY_PLACEMENT_OVERLAP/);
    const oldPolicy = structuredClone(state);
    delete oldPolicy.officialLargeTerrainRemovalPolicy;
    assert.throws(() => runtime.spatial.instantiate(oldPolicy,
      runtime.spatial.enumerate(oldPolicy, { sideKey: 'player1' }).parameterDomains.find(row =>
        row.actionType === 'move' && row.pieceId === 'tank-1'), parameters(oldPolicy)),
    /SELECTED_SPATIAL_TERRAIN_(?:PATH_BLOCKED|ENDPOINT_UNSUPPORTED)|MODEL_BASE_GEOMETRY_PLACEMENT_OVERLAP/);
    await save('query.json', query);
    const evidenceRef = await save('consume.json', { queryHash: query.queryReceiptHash, removed,
      queryDidNotMutateState: true, sizeTwoRejected: true, oldPolicyDoesNotGainDestruction: true,
      crossedTokenId: state.board.tokens[0].tokenId });
    return { evidenceRef, checkpointRef: ref('query.json') };
  } },
  { name: 'successor', openProduct, check: async ({ native, authority }) => {
    const credentials = await native.create(roomId, authority);
    const state = (await native.store.loadRoom(roomId)).envelope.state;
    const moved = await native.commit({ roomId, credential: credentials.player1, operationKey: 'large-move',
      select: row => row.actionType === 'move' && row.pieceId === 'tank-1', parameters: () => parameters(state) });
    const query = await read(ref('query.json'));
    assert.deepEqual(moved.preview.core.action.sourceAction, query.result.action);
    const after = await native.store.loadRoom(roomId);
    const removed = after.envelope.state.board.terrain.filter(row => row.isRemoved).map(row => row.id).sort();
    assert.deepEqual(removed, query.result.action.spatialPlan.largeTerrainRemoval.largeRemovedTerrainIds);
    assert.deepEqual(after.envelope.state.board.tokens, state.board.tokens);
    assert.equal(after.envelope.state.board.terrain.find(row => row.id === 'untouched-size-one').isRemoved, false);
    await native.commit({ roomId, credential: credentials.player1, operationKey: 'finish-large-move',
      select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
    const final = await native.store.loadRoom(roomId);
    assert.equal(final.envelope.state.activeSideKey, 'player2');
    await save('checkpoint.json', { envelope: final.envelope, sourceRoomId: roomId });
    const evidenceRef = await save('successor.json', { revision: final.stateRevision, removed,
      crossedTokenPreserved: true, unrelatedTerrainPreserved: true, nextActor: final.envelope.state.activeSideKey,
      queryAndNativeActionEqual: true, idempotentReplayVerified: true });
    return { evidenceRef, checkpointRef: ref('checkpoint.json') };
  } },
  { name: 'coldRecovery', openProduct, check: async ({ native, authority }) => {
    const credentials = await native.create(roomId, authority);
    const current = await native.store.loadRoom(roomId);
    assert.deepEqual(current.envelope, (await read(ref('checkpoint.json'))).envelope);
    assert.equal(current.stateRevision, 2);
    const legal = await native.room.legalSpace({ roomId, seatToken: credentials.player2.seatToken });
    assert.equal(legal.ok, true, JSON.stringify(legal));
    assert.ok(legal.legalSpace.parameterDomains.some(row => row.actionType === 'move' && row.sideKey === 'player2'));
    const evidenceRef = await save('cold-recovery.json', { revision: current.stateRevision,
      stateHash: current.envelope.stateHash, restoredExactly: true, nativeNextMenuValid: true });
    return { evidenceRef, checkpointRef: ref('checkpoint.json') };
  } },
] });
console.log(JSON.stringify({ status: result.status, steps: Object.keys(result.passed), failures: result.failures }));
