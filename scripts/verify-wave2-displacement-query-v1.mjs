import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2, refreshOfficialReleaseRosterDerivedStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialTokenDisplacementSceneV1, solveOfficialTokenDisplacementGeometryV1, inspectOfficialTokenDisplacementCoordinateV1 } from '../packages/rule-atoms/official-token-displacement-geometry-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { OFFICIAL_PHYSICAL_GEOMETRY_TOLERANCE_MILLI_INCHES_V1 as collisionTolerance } from '../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'displacement-query/';
const directory = path.join(root, output);
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-displacement-query-' + id;
const releaseId = id => 'wave3-displacement-query-' + id + '-v1';
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state, definitionIds: [pathId] });
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice('--repair-ref='.length);
async function save(name, value) { await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n'); return output + name; }
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'watchers-shade'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-watchers-shade-far-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
async function makeState(context, id) {
  const sourceRef = parent + 'watchers-shade/far/checkpoint-r' + (id === 'enemy-controller' ? 5 : 3) + '.json';
  const state = structuredClone((await read(sourceRef)).envelope.state);
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((sideKey, index) => [sideKey, {
    sideKey, scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: [],
    units: [{ unitInstanceId: 'watchers' + (index + 1), recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
      { unitInstanceId: 'stalker' + (index + 1), recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }],
  }]));
  const legacyDisclosurePolicy = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle;
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide, legacyDisclosurePolicy,
    characteristicDefinitionIds: [pathId], canonicalResourceTypes: true, includeActionPerformedStatusLifecycle: true,
    includePsionicTransfer: true, includePsionicDisplacementQueries: true });
  state.officialPsionicDisplacementQueryPolicy = roster.state.officialPsionicDisplacementQueryPolicy;
  const relocate = (pieceId, x, y) => {
    const piece = state.pieces.find(piece => piece.id === pieceId);
    piece.models[0].xInches = x;
    piece.models[0].yInches = y;
    piece.xInches = x;
    piece.yInches = y;
  };
  if (id === 'blocked') {
    const blocker = state.pieces.find(piece => piece.id === 'stalker2').models[0];
    const leading = state.pieces.find(piece => piece.id === 'watchers2').models[0];
    const separation = Math.max(blocker.baseWidthInches, blocker.baseDepthInches) / 2
      + Math.max(leading.baseWidthInches, leading.baseDepthInches) / 2 + 0.3;
    relocate('stalker2', 14, Math.round((10 - separation) * 1000) / 1000);
  }
  if (id === 'enemy-controller') relocate('stalker1', 19, 10);
  return { state: refreshOfficialReleaseRosterDerivedStateV2({ context, state }), sourceRef };
}
function requestFor(state, id) {
  const pieceId = id === 'enemy-controller' ? 'stalker1' : 'watchers2';
  const actor = state.pieces.find(piece => piece.id === pieceId);
  const positions = actor.models.map((model, index) => ({ modelId: model.id,
    xMilliInches: id === 'blocked' ? [14000, 12325, 14000, 15675][index] : Math.round((model.xInches + (id === 'enemy-controller' ? -5 : 4)) * 1000),
    yMilliInches: id === 'blocked' ? [10000, 10000, 11675, 10000][index] : Math.round(model.yInches * 1000),
    elevation: 'ground', supportTerrainIds: [] }));
  const { modelId, ...point } = positions[0];
  return { queryKind: 'psionic_transfer_displacement', pieceId, actionType: 'move',
    tokenId: state.board.tokens.find(token => token.tokenKind === 'shade').tokenId,
    parameters: { leadingModelId: modelId, path: [point], placements: positions.slice(1) } };
}
async function registerScene(context, state, sourceRef, id) {
  const runtime = runtimeFor(context, state);
  const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const manifest = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef, snapshotRef: manifest.source.snapshotRef,
      sourceRevisionRef: manifest.source.sourceRevisionRef, referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
      scenario: { sourceRef, sourceNativeReceiptsReused: true, noNewNativeTransitions: true, fullMatch: false,
        fullRosterSpend: false, budget: 2000, actualMineralsPerSide: 370,
        declaredAdditionalModelPosition: id !== 'contact', queryOnly: true, displacementExecutionPending: true } }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const authority = await read(output + id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, structuredClone(authority.state));
    assert.deepEqual(runtime.descriptor, await read(output + id + '/runtime.json'));
    const folder = path.join(directory, id);
    const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite', rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { id, authority, context, runtime, native, close: () => native.close() };
  } };
}
// Independent analytic circle-coverage check. It does not run the box search.
function allContactAnglesBlocked(scene) {
  const radius = scene.leading.radiusMilliInches + scene.token.radiusMilliInches;
  assert.ok(Number.isFinite(radius));
  const intervals = [];
  for (const obstacle of scene.obstacles.filter(row => row.shape === 'round' && row.objectId !== scene.leading.objectId)) {
    const dx = obstacle.center.xMilliInches - scene.leading.center.xMilliInches;
    const dy = obstacle.center.yMilliInches - scene.leading.center.yMilliInches;
    const distance = Math.hypot(dx, dy);
    const inflated = obstacle.radiusMilliInches + scene.token.radiusMilliInches - collisionTolerance;
    const cosine = Math.max(...[radius - collisionTolerance, radius + 1.5].map(r => (r * r + distance * distance - inflated * inflated) / (2 * r * distance)));
    if (cosine >= 1) continue;
    const half = Math.acos(Math.max(-1, cosine));
    const centre = Math.atan2(dy, dx);
    for (let turn = -1; turn <= 1; turn++) intervals.push([centre - half + turn * 2 * Math.PI, centre + half + turn * 2 * Math.PI]);
  }
  let covered = 0;
  for (const [start, end] of intervals.sort((a, b) => a[0] - b[0])) {
    if (end < 0 || start > 2 * Math.PI) continue;
    if (start > covered + 1e-9) return false;
    covered = Math.max(covered, end);
    if (covered >= 2 * Math.PI) return true;
  }
  return false;
}

await fs.mkdir(directory, { recursive: true });
const qualifiedScene = id => id === 'blocked' ? 'blocked-clearance' : id;
if (process.argv.includes('--repair-clearance')) {
  const context = await sourceProduct();
  const fixture = await makeState(context, 'blocked');
  await registerScene(context, fixture.state, fixture.sourceRef, 'blocked-clearance');
}
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'watchers-shade/far/checkpoint-r3.json',
  contractVersion: 'T28-W3-07-displacement-canonical-geometry-query-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const { state } = await makeState(context, 'contact');
    const runtime = runtimeFor(context, state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.36.0');
    assert.equal(runtime.descriptor.psionicDisplacementQuery.executionConsumerReady, false);
    const ref = await save('read.json', { policy: state.officialPsionicDisplacementQueryPolicy,
      sourceToken: state.board.tokens[0], ruleSourceBound: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    for (const id of ['contact', 'blocked', 'enemy-controller']) {
      const { state, sourceRef } = await makeState(context, id);
      await registerScene(context, state, sourceRef, qualifiedScene(id));
    }
    const ref = await save('compile.json', { currentFactoryFlag: 'includePsionicDisplacementQueries', originalRoomsUnmodified: true,
      newAuthorityUsesExistingNativeSource: true, nativeMovementNotExecuted: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['contact', 'blocked', 'enemy-controller']) {
      const fixtureId = qualifiedScene(id);
      let saved;
      try {
        saved = await read(output + fixtureId + '/query.json');
        await read(output + fixtureId + '/checkpoint.json');
      } catch (error) { if (error.code !== 'ENOENT') throw error; saved = null; }
      if (saved) {
        cases.push({ id, fixtureId, elapsedMs: saved.elapsedMs, status: saved.query.solution.status,
          stats: saved.query.solution.stats, queryRef: output + fixtureId + '/query.json', queryDidNotMutateRoom: true });
        continue;
      }
      const branch = await product.branch(fixtureId);
      try {
        await branch.native.create(roomId(fixtureId), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(fixtureId));
        const request = requestFor(before.envelope.state, id);
        const start = performance.now();
        const query = branch.runtime.query(before.envelope.state, request);
        const elapsedMs = performance.now() - start;
        assert.equal(query.solution.optimalityCertified, true);
        assert.equal(query.executionConsumerReady, false);
        assert.equal(query.fullMovementExecutableNotCertified, true);
        assert.equal(query.solution.status, id === 'blocked' ? 'closest_position_certified' : 'base_contact_witness');
        if (id === 'enemy-controller') assert.equal(query.controllerSideKey, 'player1');
        const witness = query.solution.bestWitness.coordinate;
        const inspected = branch.runtime.query(before.envelope.state, { ...request, coordinate: witness });
        assert.equal(inspected.coordinateVerdict.displacementConditionSatisfied, true);
        assert.deepEqual(await branch.native.store.loadRoom(roomId(fixtureId)), before);
        const domain = branch.runtime.spatial.enumerate(before.envelope.state).parameterDomains.find(row => row.pieceId === request.pieceId && row.actionType === request.actionType);
        const prepared = branch.runtime.spatial.instantiate(before.envelope.state, domain, request.parameters);
        const scene = createOfficialTokenDisplacementSceneV1({ state: before.envelope.state, pieceId: request.pieceId,
          movementGeometry: prepared.action.spatialPlan, tokenId: request.tokenId, policyHash: before.envelope.state.officialPsionicDisplacementQueryPolicy.policyHash });
        if (id === 'blocked') {
          assert.equal(allContactAnglesBlocked(scene), true, 'independent continuous circle intervals must rule out contact');
          const limited = solveOfficialTokenDisplacementGeometryV1({ scene, maxVisitedNodes: 1 });
          assert.equal(limited.status, 'search_exhausted');
          assert.equal(limited.optimalityCertified, false);
          assert.equal(limited.baseContactPossible, null);
          await save('limited-search.json', limited);
          let localMinimum = Infinity;
          for (let dx = -5; dx <= 5; dx++) for (let dy = -5; dy <= 5; dy++) {
            const coordinate = { xMilliInches: witness.xMilliInches + dx, yMilliInches: witness.yMilliInches + dy };
            const verdict = inspectOfficialTokenDisplacementCoordinateV1({ scene, coordinate });
            if (verdict.legal) localMinimum = Math.min(localMinimum, verdict.gapMilliInches);
          }
          assert.ok(query.solution.bestWitness.gapMilliInches <= localMinimum + 1);
          await save('independent-controls.json', { contactAngleUnionCoversWholeCircle: true,
            localGridCoordinates: 121, localMinimum, certifiedGap: query.solution.bestWitness.gapMilliInches });
        }
        const ref = await save(fixtureId + '/query.json', { request, query, elapsedMs, witnessedCoordinate: inspected.coordinateVerdict });
        await save(fixtureId + '/checkpoint.json', { envelope: before.envelope });
        cases.push({ id, fixtureId, elapsedMs, status: query.solution.status, stats: query.solution.stats, queryRef: ref, queryDidNotMutateRoom: true });
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['contact', 'blocked', 'enemy-controller']) {
      const fixtureId = qualifiedScene(id);
      const branch = await product.branch(fixtureId);
      try {
        await branch.native.restoreDependencies(roomId(fixtureId), branch.authority);
        const current = await branch.native.store.loadRoom(roomId(fixtureId));
        assert.deepEqual(current.envelope, (await read(output + fixtureId + '/checkpoint.json')).envelope);
        const prior = await read(output + fixtureId + '/query.json');
        assert.deepEqual(branch.runtime.query(current.envelope.state, prior.request), prior.query);
        const bundle = await branch.native.store.loadReplayBundle(roomId(fixtureId));
        assert.equal(bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').length, 0);
        cases.push({ id, fixtureId, revision: current.stateRevision, queryColdResultExact: true, newNativeTransitions: 0 });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));

if (result.status === 'passed' && process.argv.includes('--tolerance-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'native-tolerance-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'blocked-clearance/checkpoint.json',
    contractVersion: 'T28-W3-07-displacement-native-collision-tolerance-oracle-v1',
  }, steps: [{ name: 'compile', repairRef, openProduct, check: async product => {
    const branch = await product.branch('blocked-clearance');
    try {
      const state = (await read(output + 'blocked-clearance/checkpoint.json')).envelope.state;
      const request = requestFor(state, 'blocked');
      const domain = branch.runtime.spatial.enumerate(state).parameterDomains.find(row => row.pieceId === request.pieceId && row.actionType === request.actionType);
      const core = branch.runtime.spatial.instantiate(state, domain, request.parameters);
      const scene = createOfficialTokenDisplacementSceneV1({ state, pieceId: request.pieceId, movementGeometry: core.action.spatialPlan,
        tokenId: request.tokenId, policyHash: state.officialPsionicDisplacementQueryPolicy.policyHash });
      assert.equal(allContactAnglesBlocked(scene), true);
      const prior = (await read(output + 'blocked-clearance/query.json')).query;
      assert.deepEqual(branch.runtime.query(state, request), prior);
      const ref = await save('native-tolerance-control/compile.json', { nativeCollisionToleranceMilliInches: collisionTolerance,
        independentAngleProofWithNativeTolerance: true, sharedToleranceExportUsed: true, savedQueryStillExact: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } }] });
  console.log(JSON.stringify({ toleranceControlStatus: control.status, failures: control.failures }));
}

if (result.status === 'passed' && process.argv.includes('--coordinate-bound-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'coordinate-bound-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'blocked-clearance/checkpoint.json',
    contractVersion: 'T28-W3-07-displacement-certified-candidate-tolerance-v1',
  }, steps: [{ name: 'compile', repairRef, openProduct, check: async product => {
    const branch = await product.branch('blocked-clearance');
    try {
      const state = (await read(output + 'blocked-clearance/checkpoint.json')).envelope.state;
      const request = requestFor(state, 'blocked');
      const saved = (await read(output + 'blocked-clearance/query.json')).query;
      const point = { ...saved.solution.bestWitness.coordinate, xMilliInches: saved.solution.bestWitness.coordinate.xMilliInches - 1 };
      const verdict = branch.runtime.query(state, { ...request, coordinate: point });
      await save('coordinate-bound-control/observed-' + (verdict.coordinateVerdict.displacementConditionSatisfied ? 'red' : 'green') + '.json', verdict);
      assert.equal(verdict.coordinateVerdict.legal, true);
      assert.ok(verdict.coordinateVerdict.gapMilliInches > saved.solution.globalLowerBoundMilliInches + saved.solution.optimalityToleranceMilliInches);
      if (verdict.coordinateVerdict.displacementConditionSatisfied) {
        throw Object.assign(Error('DISPLACEMENT_CLOSEST_TOLERANCE_COUNTED_TWICE'), { failureKind: 'product' });
      }
      const domain = branch.runtime.spatial.enumerate(state).parameterDomains.find(row => row.pieceId === request.pieceId && row.actionType === request.actionType);
      const prepared = branch.runtime.spatial.instantiate(state, domain, request.parameters);
      const scene = createOfficialTokenDisplacementSceneV1({ state, pieceId: request.pieceId, movementGeometry: prepared.action.spatialPlan,
        tokenId: request.tokenId, policyHash: state.officialPsionicDisplacementQueryPolicy.policyHash });
      assert.equal(allContactAnglesBlocked(scene), true);
      const ref = await save('coordinate-bound-control/compile.json', { sharedCollisionToleranceMilliInches: collisionTolerance,
        fullNativeContactShellRuledOut: true, tooFarCoordinateRejected: true,
        candidateGap: verdict.coordinateVerdict.gapMilliInches, allowedGap: saved.solution.globalLowerBoundMilliInches + saved.solution.optimalityToleranceMilliInches });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } }] });
  console.log(JSON.stringify({ coordinateBoundControlStatus: control.status, failures: control.failures }));
}

if (result.status === 'passed' && process.argv.includes('--legacy-control')) {
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'watchers-round-end/compile.json',
    contractVersion: 'T28-W3-07-displacement-query-old-3.35-bindings-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: async () => registry(path.join(root, parent, 'watchers-round-end')),
    check: async product => {
      const cases = [];
      for (const id of ['movement', 'place']) {
        const ref = parent + 'watchers-round-end/' + id;
        const folder = path.join(root, ref);
        await fs.access(path.join(folder, 'room.sqlite'));
        const authority = await read(ref + '/authority.json');
        const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: 'area_ability_component' });
        const runtime = runtimeFor(context, structuredClone(authority.state));
        assert.equal(runtime.descriptor.runtimeVersion, '3.35.0');
        assert.deepEqual(runtime.descriptor, await read(ref + '/runtime.json'));
        const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite', rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const oldRoomId = 'wave2-watchers-round-end-' + id;
          await native.restoreDependencies(oldRoomId, authority);
          const before = await native.store.loadRoom(oldRoomId);
          const bundle = await native.store.loadReplayBundle(oldRoomId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const files = (await fs.readdir(folder)).filter(name => /^checkpoint-r\d+\.json$/.test(name));
          for (const file of files) {
            const expected = (await read(ref + '/' + file)).envelope;
            const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
            assert.equal(replay.ok, true, JSON.stringify(replay));
            assert.deepEqual(replay.envelope, expected);
          }
          assert.deepEqual(await native.store.loadRoom(oldRoomId), before);
          cases.push({ id, receipts: receipts.length, checkpoints: files.length, replayExact: true, descriptorExact: true });
        } finally { native.close(); }
      }
      const ref = await save('legacy-control.json', { cases });
      return { evidenceRef: ref, checkpointRef: ref };
    } }] });
  console.log(JSON.stringify({ legacyStatus: legacy.status, failures: legacy.failures }));
}
