import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialBattlefieldTokenMarkerRulesDataBundleV1 } from '../packages/source-data/official-battlefield-token-marker-rules-data-bundle-v1.mjs';
import { createOfficialBattlefieldTokenMarkerRegistryV1 } from '../packages/rule-atoms/official-battlefield-token-marker-rules-kernel-v1.mjs';
import { createOfficialAbilityEffectIrCatalogueV1 } from '../packages/source-data/official-ability-effect-ir-v1.mjs';
import { createOfficialReleaseRosterStateV2, refreshOfficialReleaseRosterDerivedStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { OFFICIAL_PHYSICAL_GAP_TRANSIT_POLICY_V13 } from '../packages/rule-atoms/official-model-gap-transit-policy-v13.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'corrosive-bile-producer/';
const directory = path.join(root, output);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const ids = ['small', 'large'];
const definitionIds = ['unit:ravager/squadron-any-phase@1'];
const actor = state => state.pieces.find(piece => piece.id === 'ravagers');
const roomId = id => 'wave2-corrosive-bile-producer-' + id;
const releaseId = id => 'wave3-u83-c84-r50-corrosive-bile-producer-' + id + '-v1';
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
async function saved(name) {
  try { return await read(output + name); } catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const authority = await read(parent + 'ravager-burrow-ambush/small/repaired-r2/authority.json');
  const prior = authority.dependencies.dataSnapshot.content.releaseManifest;
  const assets = await read('content/source-releases/wave3-20261112-battlefield-components-release-v2.json');
  const product = registry();
  try {
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: 'wave3-corrosive-bile-source-v1',
      dataset: await read(prior.source.datasetRef), snapshot: await read(prior.source.snapshotRef),
      sourceRevision: await read(prior.source.sourceRevisionRef), datasetRef: prior.source.datasetRef,
      snapshotRef: prior.source.snapshotRef, sourceRevisionRef: prior.source.sourceRevisionRef,
      referenceSources: prior.source.references, sourcePolicy: prior.source.policy,
      components: { ...prior.components, battlefieldAssets: assets.components.battlefieldAssets } }));
    return await product.resolver.resolve({ releaseId: 'wave3-corrosive-bile-source-v1', purpose: 'area_ability_component' });
  } finally { product.close(); }
}
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state, definitionIds });
async function sceneFor(context, id) {
  const base = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state;
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:zerg_swarm', tacticalCardRecordKeys: ['tactical_cards:accelerating_creep'],
      units: [{ unitInstanceId: 'ravagers', recordKey: 'army_units:ravager', compositionKind: id, upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: [],
      units: [{ unitInstanceId: 'stalkers', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] },
  };
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: base.officialRosterDisclosureDataBundle, characteristicDefinitionIds: definitionIds, includeCorrosiveBile: true });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle', 'engagementScale',
    'armyBuildingEngagementScale', 'officialStatusStayInPlayDataBundle', 'officialMissionRuntimeDescriptor', 'supplyLossLedger'];
  let state = { ...Object.fromEntries(fields.map(key => [key, structuredClone(base[key])])), ...setup.state,
    round: 1, phase: 'movement', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    officialModelGapTransitPolicy: structuredClone(OFFICIAL_PHYSICAL_GAP_TRANSIT_POLICY_V13),
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  const legacy = await read('build/ticket-28-wave3-release-context-20261112-v1/legacy-dataset.json');
  state.officialBattlefieldTokenMarkerRulesDataBundle = createOfficialBattlefieldTokenMarkerRulesDataBundleV1({
    dataset: legacy, deploymentGeometryDataBundle: state.officialDeploymentGeometryDataBundle });
  state.officialBattlefieldTokenMarkerRegistry = createOfficialBattlefieldTokenMarkerRegistryV1({
    battlefieldTokenMarkerRulesDataBundle: state.officialBattlefieldTokenMarkerRulesDataBundle,
    deploymentGeometryBinding: state.officialDeploymentGeometryBinding });
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: piece.id === 'ravagers' ? 10 : 15.3, yInches: 10 + index * 3.75 }));
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide };
}
function parameters(state) {
  const domain = state.cardResources.player1.find(card => card.cardKind === 'faction');
  return { paymentCardInstanceIds: [domain.cardInstanceId], placements: actor(state).models.map((model, index) => ({
    modelId: model.id, xMilliInches: 12800, yMilliInches: 10000 + index * 3750 })) };
}
const query = (runtime, state, input = parameters(state)) => runtime.query(state, {
  queryKind: 'corrosive_bile_placement_preview', pieceId: 'ravagers', parameters: input });
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    const authority = await read(output + id + '/authority.json');
    const runtime = runtimeFor(context, structuredClone(authority.state));
    assert.deepEqual(runtime.descriptor, await read(output + id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch, id) {
  const current = await branch.native.store.loadRoom(roomId(id));
  await save(id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: 'content/source-releases/wave3-20261112-battlefield-components-v2.json',
  contractVersion: 'T28-W3-07-corrosive-bile-native-producer-partial-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const catalogue = createOfficialAbilityEffectIrCatalogueV1({ dataset: context.dataset, identityCatalogue: context.resources.abilityIdentities });
    const definition = catalogue.definitions.find(row => row.definitionId === 'unit:ravager/corrosive-bile-movement-phase@1');
    assert.equal(definition.execution.status, 'pending_family_adapter');
    assert.equal(context.resources.battlefieldAssets.componentEvidence.corrosive_bile.baseDiameterMm, 32);
    const ref = await save('read.json', { definition, tokenEvidence: context.resources.battlefieldAssets.componentEvidence.corrosive_bile,
      deepTunnelMissing: context.resources.battlefieldAssets.unresolvedComponentEvidence.find(row => row.componentKind === 'ravager_burrow'),
      scope: 'producer_and_deferred_geometry_only_damage_consumer_pending' });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef: output + 'fixture-base-spacing-repair.json', openProduct: sourceProduct, check: async context => {
    const cases = [];
    for (const id of ids) {
      const cached = await saved(id + '/compiled.json'); if (cached) { cases.push(cached); continue; }
      const scene = await sceneFor(context, id);
      const runtime = runtimeFor(context, scene.state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.27.0');
      assert.equal(runtime.descriptor.corrosiveBileDamageConsumerPending, true);
      assert.ok(query(runtime, scene.state));
      const missing = parameters(scene.state); missing.placements.pop();
      assert.throws(() => query(runtime, scene.state, missing), /CORROSIVE_BILE_MODEL_DENOMINATOR_INVALID/);
      const extra = parameters(scene.state); extra.stateHash = 'host-only';
      assert.throws(() => query(runtime, scene.state, extra), /CORROSIVE_BILE_PARAMETERS_INVALID/);
      const edge = parameters(scene.state); edge.placements[0].xMilliInches = 0;
      assert.throws(() => query(runtime, scene.state, edge), /BATTLEFIELD_TOKEN_COORDINATE_INVALID/);
      const overlap = parameters(scene.state); overlap.placements[0].xMilliInches = 10000;
      assert.throws(() => query(runtime, scene.state, overlap), /CORROSIVE_BILE_MODEL_OVERLAP/);
      if (id === 'large') {
        const wrongOrigin = parameters(scene.state); wrongOrigin.placements[1] = { ...wrongOrigin.placements[1], xMilliInches: 26100, yMilliInches: 10000 };
        assert.throws(() => query(runtime, scene.state, wrongOrigin), /CORROSIVE_BILE_MODEL_RANGE_EXCEEDED/);
      }
      const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
      const product = registry();
      try {
        const m = context.manifest;
        product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset, snapshot: context.snapshot,
          sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
          sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
          components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: '3.27.0',
            integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
        const resolved = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
        await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state: scene.state,
          scenario: { budget: 2000, fullRosterSpend: false, round: 1, phase: 'movement', fullMatch: false,
            declaredInitialPlacements: true, frozenCompleteBoardRetained: true,
            actualBuilderAudits: scene.audits, candidatesBySide: scene.candidatesBySide,
            coreTokenPrimitives: 'unchanged_core_and_Gauntlet_binding_legacy_registry_factory', damageConsumerReady: false } }));
      } finally { product.close(); }
      const value = { id, source: scene.state.officialCorrosiveBileSourceBundle, sourceIRRegistered: true };
      await save(id + '/compiled.json', value); cases.push(value);
    }
    const ref = await save('compile.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const cached = await saved(id + '/consume.json'); if (cached) { cases.push(cached); continue; }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        const before = await checkpoint(branch, id);
        const preview = query(branch.runtime, before.envelope.state);
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
        const committed = await branch.native.commit({ roomId: roomId(id), credential: credentials.player1,
          operationKey: 'bile', select: row => row.actionType === 'set_corrosive_bile', parameters: () => parameters(before.envelope.state) });
        assert.deepEqual(preview.result.action, committed.preview.core.action);
        const after = await checkpoint(branch, id);
        const state = after.envelope.state;
        assert.equal(state.board.tokens.length, id === 'large' ? 2 : 1);
        assert.equal(state.pendingCorrosiveBileEffects.length, 1);
        assert.equal(state.corrosiveBileUseHistory.length, 1);
        assert.equal(state.cardResources.player1.find(card => card.cardKind === 'faction').readiness, 'exhausted');
        assert.equal(state.activeSideKey, 'player1');
        assert.equal(branch.runtime.enumerate(state).parameterDomains.some(row => row.actionType === 'set_corrosive_bile'), false);
        const projection = branch.runtime.query(state, { queryKind: 'corrosive_bile_projection' });
        const first = projection.effects[0].tokens[0];
        assert.equal(first.targets.some(row => row.pieceId === 'ravagers'), true);
        assert.equal(first.targets.some(row => row.pieceId === 'stalkers'), true);
        assert.equal(projection.damageResolved, false);
        const destroyed = structuredClone(state);
        Object.assign(actor(destroyed), { isOnField: false, isDestroyed: true, currentModels: 0 });
        for (const model of actor(destroyed).models) Object.assign(model, { isOnField: false, isDestroyed: true });
        assert.equal(branch.runtime.query(destroyed, { queryKind: 'corrosive_bile_projection' }).effects[0].tokens.length, state.board.tokens.length);
        const forged = structuredClone(state); forged.pendingCorrosiveBileEffects[0].hits = 99;
        assert.throws(() => branch.runtime.query(forged, { queryKind: 'corrosive_bile_projection' }), /CORROSIVE_BILE_EFFECT_BINDING_INVALID/);
        const value = { id, revision: after.stateRevision, queryEqualsNative: true,
          tokenCount: state.board.tokens.length, payment: 'BM1_once', sourceDestructionRetainsEffect: true,
          sourceDestructionProbe: 'declared_readonly_injection', projection, damageResolved: false };
        await save(id + '/consume.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const cached = await saved(id + '/successor.json'); if (cached) { cases.push(cached); continue; }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        const current = await branch.native.store.loadRoom(roomId(id));
        const models = actor(current.envelope.state).models;
        await branch.native.commit({ roomId: roomId(id), credential: credentials.player1, operationKey: 'ordinary-move',
          select: row => row.actionType === 'move' && row.pieceId === 'ravagers', parameters: () => ({ leadingModelId: models[0].id,
            path: [{ xMilliInches: 10000, yMilliInches: 9000, elevation: 'ground', supportTerrainIds: [] }],
            placements: models.slice(1).map(model => ({ modelId: model.id, xMilliInches: 10000, yMilliInches: 12750,
              elevation: 'ground', supportTerrainIds: [], rotationDegrees: 0 })) }) });
        await checkpoint(branch, id);
        await branch.native.commit({ roomId: roomId(id), credential: credentials.player1, operationKey: 'finish',
          select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
        const after = await checkpoint(branch, id);
        assert.equal(after.envelope.state.activeSideKey, 'player2');
        assert.equal(after.envelope.state.pendingCorrosiveBileEffects.length, 1);
        assert.equal(after.envelope.state.corrosiveBileUseHistory.length, 1);
        assert.ok(branch.runtime.enumerate(after.envelope.state).parameterDomains.some(row => row.pieceId === 'stalkers'));
        const value = { id, revision: after.stateRevision, ordinaryMoveAndFinishPassed: true, pendingEffectPreserved: true };
        await save(id + '/successor.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        await branch.native.restoreDependencies(roomId(id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(id));
        const bundle = await branch.native.store.loadReplayBundle(roomId(id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const files = (await fs.readdir(path.join(directory,id))).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
        for (const file of files) {
          const expected = (await read(output + id + '/' + file)).envelope;
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
        cases.push({ id, receipts: receipts.length, checkpoints: files.length, replayExact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;

if (result.status === 'passed' && process.argv.includes('--source-integrity')) {
  const integrity = await runProductBoundaryCheck({ directory: path.join(directory, 'source-integrity'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'read.json',
    contractVersion: 'T28-W3-07-corrosive-bile-physical-source-integrity-v1',
  }, steps: [{ name: 'coldRecovery', openProduct, check: async product => {
    const branch = await product.branch('large');
    try {
      await branch.native.restoreDependencies(roomId('large'), branch.authority);
      const before = await branch.native.store.loadRoom(roomId('large'));
      const fresh = runtimeFor(branch.context, structuredClone(before.envelope.state));
      const badProfile = structuredClone(before.envelope.state);
      badProfile.officialBattlefieldAssetComponentProfile.componentEvidence.corrosive_bile.baseDiameterMm = 40;
      assert.throws(() => runtimeFor(branch.context, badProfile), /CORROSIVE_BILE_COMPONENT_RELEASE_MISMATCH/);
      const badSource = structuredClone(before.envelope.state); badSource.officialCorrosiveBileSourceBundle.hits = 99;
      assert.throws(() => runtimeFor(branch.context, badSource), /CHARACTERISTIC_CORROSIVE_BILE_SOURCE_MISMATCH/);
      const badToken = structuredClone(before.envelope.state); badToken.board.tokens[0].baseDiameterMm = 40;
      assert.throws(() => fresh.query(badToken, { queryKind: 'corrosive_bile_projection' }), /CORROSIVE_BILE_TOKEN_SOURCE_INVALID/);
      const bundle = await branch.native.store.loadReplayBundle(roomId('large'));
      const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
      const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
      assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, before.envelope);
      assert.deepEqual(await branch.native.store.loadRoom(roomId('large')), before);
      const ref = await save('source-integrity.json', { componentProfileMismatchRejected: true, sourceMismatchRejected: true,
        tokenMismatchRejected: true, coldFactoryAndReplayExact: true, currentUnchanged: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } }] });
  console.log(JSON.stringify({ sourceIntegrityStatus: integrity.status }));
  if (integrity.status !== 'passed') process.exitCode = 1;
}

if (result.status === 'passed' && process.argv.includes('--legacy-control')) {
  const specs = [
    { source: 'ravager-burrow-ambush/small/repaired-r2', registry: 'ravager-burrow-ambush',
      roomId: 'wave2-ravager-burrow-ambush-small', options: { definitionIds } },
    { source: 'rapid-ingress-producer/before', registry: 'rapid-ingress-producer',
      roomId: 'wave3-rapid-ingress-producer-before',
      options: { definitionIds: ['unit:immortal/for-the-ancients-assault-phase@1'],
        weaponDefinitionIds: ['unit:immortal/left-photon-disruptor-assault-phase@1', 'unit:immortal/right-photon-disruptor-assault-phase@1'],
        includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true, includePointDefenseChoices: true } },
  ];
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'read.json',
    contractVersion: 'T28-W3-07-corrosive-bile-producer-legacy-v1',
  }, steps: [{ name: 'coldRecovery', openProduct: async () => ({}), check: async () => {
    const cases = [];
    for (const spec of specs) {
      const folder = path.join(root, parent, spec.source);
      await fs.access(path.join(folder, 'room.sqlite'));
      const product = registry(path.join(root, parent, spec.registry));
      let native;
      try {
        const authority = await read(parent + spec.source + '/authority.json');
        const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: 'ability_component' });
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
          spatialState: structuredClone(authority.state), ...spec.options });
        assert.deepEqual(runtime.descriptor, await read(parent + spec.source + '/runtime.json'));
        native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        await native.restoreDependencies(spec.roomId, authority);
        const before = await native.store.loadRoom(spec.roomId);
        const bundle = await native.store.loadReplayBundle(spec.roomId);
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const files = (await fs.readdir(folder)).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
        assert.ok(files.length > 0);
        for (const file of files) {
          const expected = (await read(parent + spec.source + '/' + file)).envelope;
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(await native.store.loadRoom(spec.roomId), before);
        cases.push({ source: spec.source, receipts: receipts.length, checkpoints: files.length,
          descriptorExact: true, replayExact: true, currentUnchanged: true });
      } finally { native?.close(); product.close(); }
    }
    const ref = await save('legacy-control.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ legacyStatus: legacy.status }));
  if (legacy.status !== 'passed') process.exitCode = 1;
}
