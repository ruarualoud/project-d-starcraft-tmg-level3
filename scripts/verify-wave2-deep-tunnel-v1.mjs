import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { extendOfficialBattlefieldAssetComponentProfileWithBurrowV2, getOfficialBattlefieldAssetComponentFootprintV1 }
  from '../packages/source-data/official-battlefield-asset-component-profile-v1.mjs';
import { createOfficialReleaseRosterStateV2, refreshOfficialReleaseRosterDerivedStateV2 }
  from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 }
  from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialPsionicTransferRuntimeV1 } from '../packages/product-composition/official-psionic-transfer-runtime-v1.mjs';
import { prepareOfficialTokenLeadingOriginPlacementV1 } from '../packages/product-composition/official-battlefield-asset-family-adapter-v1.mjs';
import { createOfficialTerrainPieceV1 } from '../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'deep-tunnel/';
const directory = path.join(root, output);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const profileRef = 'content/source-releases/wave3-20261116-battlefield-components-v3.json';
const manifestRef = 'content/source-releases/wave3-20261116-deep-tunnel-geometry-release-v2.json';
const dimensionRef = 'content/source-releases/wave3-20261116-deep-tunnel-dimension-v1.json';
const baseManifestRef = 'content/source-releases/wave3-20261112-battlefield-components-release-v2.json';
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const squadronId = 'unit:ravager/squadron-any-phase@1';
const roomId = id => 'wave2-deep-tunnel-' + id;
const releaseId = id => 'wave3-deep-tunnel-' + id + '-v1';
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const schema = domain => domain.sourceDomain?.parameterSchema || domain.parameterSchema;
const actor = (state, id) => state.pieces.find(row => row.id === id);
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context,
  spatialState: state, definitionIds: [squadronId] });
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
  const source = registry(path.join(root, parent, 'corrosive-bile-producer'));
  try {
    const context = await source.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-corrosive-bile-producer-large-v1',
      purpose: 'area_ability_component' });
    return { ...product, context };
  } catch (error) { product.close(); throw error; }
  finally { source.close(); }
}
async function makeState(context, includePsionicTransfer = true) {
  const seed = (await read(parent + 'corrosive-bile-producer/large/authority.json')).state;
  const environment = Object.fromEntries(['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry']
    .map(key => [key, structuredClone(seed[key])]));
  const unit = (unitInstanceId, recordKey, compositionKind) => ({ unitInstanceId, recordKey, compositionKind, upgrades: [] });
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:zerg_swarm', tacticalCardRecordKeys: ['tactical_cards:accelerating_creep'],
      units: [unit('ravager', 'army_units:ravager', 'large')] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: [],
      units: [unit('watchers', 'army_units:nerazim_watchers__adept_', 'small')] },
  };
  const options = { context, candidatesBySide, canonicalResourceTypes: true,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [squadronId], includePsionicTransfer, includeDeepTunnel: true,
    includePsionicTransferRoundEnd: true, includePsionicDisplacement: true,
    includePsionicDisplacementMovementQueries: true, includePsionicSourceDestructionCleanup: true };
  const roster = createOfficialReleaseRosterStateV2(options);
  assert.throws(() => createOfficialReleaseRosterStateV2({ ...options, includePsionicDisplacement: false }),
    /RELEASE_ROSTER_DEEP_TUNNEL_CONSUMERS_REQUIRED/);
  const state = { ...environment, ...roster.state, log: [], round: 1, phase: 'movement',
    activeSideKey: 'player1', firstPlayerSideKey: 'player1', phaseFirstActorByRound: {
      '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  state.board.tokens = []; state.board.effectMarkers = []; state.board.markers = [];
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: piece.id === 'ravager' ? 10 : 40 + index % 2 * 1.7,
      yInches: piece.id === 'ravager' ? 10 + index * 3.5 : 26 + Math.floor(index / 2) * 1.7 }));
  }
  return refreshOfficialReleaseRosterDerivedStateV2({ context, state });
}
async function registerScene(context, state, id, scenario = {}) {
  const runtime = runtimeFor(context, state);
  const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const m = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset,
      snapshot: context.snapshot, sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef,
      snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef,
      referenceSources: m.source.references, sourcePolicy: m.source.policy, components: { ...m.components,
        rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
          integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state, scenario: {
      budget: 2000, fullRosterSpend: false, fullMatch: false, declaredInitialPositions: true,
      terrainCount: state.board.terrain.length, round: 1, phase: state.phase,
      shapeInterpretation: 'user32mm_as_round_base_diameter', ...scenario } }));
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
    const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { id, folder, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current.envelope;
}
async function invoke(branch, credentials, key, actionType, pieceId, choose, queryKind) {
  let before;
  try { before = (await read(output + branch.id + '/' + key + '-before.json')).envelope; }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    before = (await branch.native.store.loadRoom(roomId(branch.id))).envelope;
    await save(branch.id + '/' + key + '-before.json', { envelope: before });
  }
  const prior = await branch.native.store.loadRoom(roomId(branch.id));
  const domain = choose && branch.runtime.enumerate(before.state).parameterDomains.find(row => row.actionType === actionType && row.pieceId === pieceId);
  const parameters = choose?.(domain, before.state);
  const query = queryKind && branch.runtime.query(before.state, { queryKind, pieceId, parameters,
    ...(queryKind === 'psionic_displacement_preview' ? { actionType } : {}) });
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), prior);
  const applied = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[before.state.activeSideKey],
    operationKey: key, kind: choose ? 'parameterized' : 'finite',
    select: row => { const a = choose ? row : row.action; return a.actionType === actionType && (!pieceId || a.pieceId === pieceId); },
    parameters: () => parameters });
  if (query) assert.deepEqual(query.result.action, applied.preview.core.action);
  const latest = await checkpoint(branch);
  const revision = applied.preview.core.expectedStateRevision + 1;
  return latest.stateRevision === revision ? latest
    : (await read(output + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
}
function placement(state, id) {
  const token = state.board.tokens.find(row => row.createdByPieceId === id);
  const models = actor(state, id).models.filter(row => row.isOnField !== false && !row.isDestroyed);
  const offset = id === 'ravager' ? 2.3 : 1.2;
  return { leadingModelId: models[0].id, placements: models.map((model, index) => ({ modelId: model.id,
    xMilliInches: Math.round((token.coordinate.x + (index % 2 ? offset : -offset)) * 1000),
    yMilliInches: Math.round((token.coordinate.y + (index < 2 ? 0 : 2.4)) * 1000) })) };
}
async function replay(branch) {
  await branch.native.restoreDependencies(roomId(branch.id), branch.authority);
  const original = await branch.native.store.loadRoom(roomId(branch.id));
  const bundle = await branch.native.store.loadReplayBundle(roomId(branch.id));
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  const files = (await fs.readdir(branch.folder)).filter(name => /^checkpoint-r\d+\.json$/.test(name));
  for (const file of files) {
    const expected = (await read(output + branch.id + '/' + file)).envelope;
    const result = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
    assert.equal(result.ok, true, JSON.stringify(result));
    assert.deepEqual(result.envelope, expected);
  }
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), original);
  return { id: branch.id, receipts: receipts.length, checkpoints: files.length, replayExact: true };
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: dimensionRef,
  contractVersion: 'T28-W3-07-deep-tunnel-shared-token-leading-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async product => {
    const confirmation = await read(dimensionRef);
    assert.equal(confirmation.dimensionMm, 32);
    const old = product.context.resources.battlefieldAssets;
    assert.throws(() => getOfficialBattlefieldAssetComponentFootprintV1(old, 'ravager_burrow'),
      /BATTLEFIELD_ASSET_COMPONENT_FOOTPRINT_SOURCE_MISSING/);
    const evidenceRef = await save('read.json', { confirmation, previousProfileHash: old.profileHash,
      source: product.context.dataset.recordsByKey['army_units:ravager'].payload.upgrades.find(row => row.name === 'Deep Tunnel'),
      geometryInterpretation: 'round_base_diameter', modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async product => {
    const context = product.context;
    const profile = extendOfficialBattlefieldAssetComponentProfileWithBurrowV2({ context,
      profile: context.resources.battlefieldAssets, confirmation: await read(dimensionRef) });
    await atomicWrite(path.join(root, profileRef), JSON.stringify(profile, null, 2) + '\n');
    const m = context.manifest;
    const manifest = createOfficialReleaseManifestV2({ releaseId: 'wave3-deep-tunnel-geometry-v1', dataset: context.dataset,
      snapshot: context.snapshot, sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef,
      snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef,
      referenceSources: m.source.references, sourcePolicy: m.source.policy, components: { ...m.components,
        battlefieldAssets: { ref: profileRef, version: profile.semanticVersion,
          integrity: { field: 'profileHash', value: profile.profileHash } } } });
    await atomicWrite(path.join(root, manifestRef), JSON.stringify(manifest, null, 2) + '\n');
    product.resolver.register(manifest);
    const current = await product.resolver.resolve({ releaseId: manifest.releaseId, purpose: 'area_ability_component' });
    const state = await makeState(current);
    const runtime = runtimeFor(current, state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.64.0');
    assert.equal(runtime.descriptor.currentProductAbilityExactCount, 4);
    assert.equal(state.officialPsionicTransferSourceBundle.routes.length, 2);
    const invalid = structuredClone(state);
    invalid.officialPsionicTransferSourceBundle.routes.find(row => row.tokenKind === 'ravager_burrow').resourceCost = 0;
    assert.throws(() => runtimeFor(current, invalid), /CHARACTERISTIC_PSIONIC_TRANSFER_SOURCE_MISMATCH/);
    const domain = runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'set_deep_tunnel_burrow');
    const parameters = { coordinate: { xMilliInches: 15000, yMilliInches: 10000 },
      paymentCardInstanceIds: schema(domain).paymentCardInstanceIds.choices[0] };
    assert.throws(() => runtime.instantiate(state, domain, { ...parameters,
      coordinate: { xMilliInches: 100, yMilliInches: 10000 } }), /BATTLEFIELD_ASSET_FULL_BASE_OUTSIDE_BATTLEFIELD/);
    assert.throws(() => runtime.instantiate(state, domain, { ...parameters,
      coordinate: { xMilliInches: 23000, yMilliInches: 10000 } }), /BATTLEFIELD_ASSET_SHADE_WHOLE_BASE_RANGE_REQUIRED/);
    await registerScene(current, state, 'movement');
    const evidenceRef = await save('compile.json', { profileHash: profile.profileHash, known: profile.knownOfficialFootprintCount,
      oldProfileUnchanged: hash(context.resources.battlefieldAssets) === hash(await read('content/source-releases/wave3-20261112-battlefield-components-v2.json')),
      sharedProducerSource: state.officialPsionicTransferSourceBundle, actualRosterFactory: true, missingConsumersRejected: true,
      sourceTamperRejected: true, entireBaseBoundsAndRangeRejected: true });
    return { evidenceRef, checkpointRef: output + 'movement/authority.json' };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const branch = await product.branch('movement');
    try {
      const credentials = await branch.native.create(roomId(branch.id), branch.authority);
      await checkpoint(branch);
      let current = await invoke(branch, credentials, 'burrow', 'set_deep_tunnel_burrow', 'ravager', domain => ({
        coordinate: { xMilliInches: 15000, yMilliInches: 10000 },
        paymentCardInstanceIds: schema(domain).paymentCardInstanceIds.choices[0] }), 'psionic_transfer_placement_preview');
      assert.equal(current.state.board.tokens[0].baseDiameterMm, 32);
      assert.equal(current.state.log.at(-1).events[0].resourceType, 'BM');
      assert(!branch.runtime.enumerate(current.state).parameterDomains.some(row => row.actionType === 'set_deep_tunnel_burrow'));
      const beforeMove = current.state;
      const models = actor(beforeMove, 'ravager').models;
      const core = { leadingModelId: models[0].id,
        path: [{ xMilliInches: 14000, yMilliInches: 10000, elevation: 'ground', supportTerrainIds: [] }],
        placements: [{ modelId: models[1].id, xMilliInches: 14000, yMilliInches: 13500, elevation: 'ground', supportTerrainIds: [] }] };
      const request = { queryKind: 'psionic_transfer_displacement', pieceId: 'ravager', actionType: 'move',
        tokenId: beforeMove.board.tokens[0].tokenId, parameters: core };
      const movementDomain = branch.runtime.enumerate(beforeMove).parameterDomains.find(row => row.actionType === 'move' && row.pieceId === 'ravager');
      assert.throws(() => branch.runtime.instantiate(beforeMove, movementDomain, core), /PSIONIC_DISPLACEMENT_PLACEMENTS_REQUIRED/);
      const solution = branch.runtime.query(beforeMove, request);
      const parameters = { ...core, tokenDisplacements: [{ tokenId: request.tokenId, coordinate: solution.solution.bestWitness.coordinate }] };
      current = await invoke(branch, credentials, 'move-displace', 'move', 'ravager', () => parameters, 'psionic_displacement_preview');
      assert.equal(current.state.psionicShadeDisplacementHistory.length, 1);
      assert.equal(current.state.board.tokens[0].tokenId, request.tokenId);
      current = await invoke(branch, credentials, 'finish-ravager', 'finish_activation', 'ravager', () => ({}));
      current = await invoke(branch, credentials, 'shade', 'set_psionic_transfer_shade', 'watchers', domain => ({
        coordinate: { xMilliInches: 34000, yMilliInches: 26000 },
        paymentCardInstanceIds: schema(domain).paymentCardInstanceIds.choices[0] }), 'psionic_transfer_placement_preview');
      current = await invoke(branch, credentials, 'finish-watchers', 'finish_activation', 'watchers', () => ({}));
      assert.deepEqual(current.state.board.tokens.map(row => row.tokenKind).sort(), ['ravager_burrow', 'shade']);
      assert.throws(() => branch.runtime.lifecycle(current.state, { eventKind: 'cleanup_and_refresh' }), /PSIONIC_TRANSFER_ROUND_END_CHOICES_REQUIRED/);
      const producer = createOfficialPsionicTransferRuntimeV1({ context: branch.context,
        source: beforeMove.officialPsionicTransferSourceBundle, state: beforeMove,
        roundEndConsumerReady: true, displacementConsumerReady: true });
      const destroyed = structuredClone(current.state);
      const unit = actor(destroyed, 'ravager');
      unit.currentModels = 0; unit.currentSupply = 0; unit.isDestroyed = true; unit.isOnField = false;
      unit.models.forEach(model => { model.isDestroyed = true; model.isOnField = false; });
      const cleaned = producer.afterTransition({ ok: true, state: destroyed, events: [] }).state;
      assert.deepEqual(cleaned.board.tokens.map(row => row.tokenKind), ['shade']);
      assert.deepEqual(cleaned.pendingPsionicTransferEffects.map(row => row.sourcePieceId), ['watchers']);
      const evidenceRef = await save('consume.json', { revision: current.stateRevision,
        burrow: current.state.board.tokens.find(row => row.tokenKind === 'ravager_burrow'),
        realNativeBiomassPayment: true, sameQueryAndNativePreview: true, atomicDisplacement: true,
        displacementSolution: solution.solution, declaredDestructionSourceIsolation: true,
        destructionProbeNativeReceipt: false, actualNativeFullDestructionPending: true });
      return { evidenceRef, checkpointRef: output + 'movement/checkpoint-r' + current.stateRevision + '.json' };
    } finally { branch.close(); }
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const movement = await product.branch('movement');
    try {
      const sourceState = (await movement.native.store.loadRoom(roomId('movement'))).envelope.state;
      for (const id of ['place', 'skip']) {
        const state = structuredClone(sourceState);
        state.phase = 'combat'; state.activeSideKey = 'player1'; state.firstPlayerSideKey = 'player2';
        state.phaseFirstActorByRound['1:combat'] = { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player2' };
        delete state.selectedRosterActivationWindow;
        for (const side of ['player1', 'player2']) state.players[side].passedPhases.combat = true;
        await registerScene(movement.context, state, id, { sourceRef: output + 'movement/checkpoint-r5.json',
          independentDeclaredCombatEnd: true });
      }
    } finally { movement.close(); }
    const cases = [];
    for (const id of ['place', 'skip']) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        await checkpoint(branch);
        let current = await invoke(branch, credentials, 'begin', 'begin_psionic_transfer_round_end');
        assert.equal(current.state.activeSideKey, 'player2');
        current = await invoke(branch, credentials, 'shade-choice', 'choose_psionic_transfer_round_end', 'watchers',
          () => ({ choice: 'skip' }), 'psionic_transfer_round_end_preview');
        assert.equal(current.state.activeSideKey, 'player1');
        const domain = branch.runtime.enumerate(current.state).parameterDomains[0];
        const plan = placement(current.state, 'ravager');
        const missing = structuredClone(plan); missing.placements.pop();
        assert.throws(() => branch.runtime.instantiate(current.state, domain, { choice: 'place', placementPlan: missing }),
          /MODEL_BASE_GEOMETRY_PLACEMENT_DENOMINATOR_INVALID/);
        const far = structuredClone(plan); far.placements[0].xMilliInches += 10000;
        assert.throws(() => branch.runtime.instantiate(current.state, domain, { choice: 'place', placementPlan: far }),
          /MODEL_BASE_GEOMETRY_WHOLLY_WITHIN_REQUIRED/);
        const before = actor(current.state, 'ravager').models;
        current = await invoke(branch, credentials, 'burrow-choice', 'choose_psionic_transfer_round_end', 'ravager',
          () => id === 'place' ? { choice: 'place', placementPlan: plan } : { choice: 'skip' }, 'psionic_transfer_round_end_preview');
        if (id === 'skip') assert.deepEqual(actor(current.state, 'ravager').models, before);
        else assert.deepEqual(actor(current.state, 'ravager').models.map(row => [row.xInches, row.yInches]),
          plan.placements.map(row => [row.xMilliInches / 1000, row.yMilliInches / 1000]));
        current = await invoke(branch, credentials, 'complete', 'complete_psionic_transfer_round_end');
        assert.equal(current.state.pendingPsionicTransferRoundEnd, undefined);
        assert.deepEqual(current.state.resolvedPsionicTransferRoundEnd.map(row => row.sourcePieceId), ['watchers', 'ravager']);
        const cleaned = branch.runtime.lifecycle(current.state, { eventKind: 'cleanup_and_refresh' }).state;
        assert.equal(cleaned.board.tokens.length, 0);
        assert.equal(cleaned.pendingPsionicTransferEffects.length, 0);
        assert.deepEqual(branch.runtime.lifecycle(cleaned, { eventKind: 'cleanup_and_refresh' }).state.psionicTransferCleanupHistory,
          cleaned.psionicTransferCleanupHistory);
        await save(id + '/cleanup-state.json', { state: cleaned, nativeReceipt: false, actualProductCallback: true });
        cases.push({ id, revision: current.stateRevision, priority: ['watchers', 'ravager'], choice: id,
          remainingModels: actor(current.state, 'ravager').currentModels, placement: id === 'place' ? plan : null,
          cleanupProductCallback: true });
      } finally { branch.close(); }
    }
    const evidenceRef = await save('successor.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['movement', 'place', 'skip']) {
      const branch = await product.branch(id);
      try {
        cases.push(await replay(branch));
        if (id !== 'movement') {
          const current = (await branch.native.store.loadRoom(roomId(id))).envelope.state;
          assert.deepEqual(branch.runtime.lifecycle(current, { eventKind: 'cleanup_and_refresh' }).state,
            (await read(output + id + '/cleanup-state.json')).state);
        }
      } finally { branch.close(); }
    }
    const evidenceRef = await save('cold-recovery.json', { cases, modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));

if (result.status === 'passed') {
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: baseManifestRef,
    contractVersion: 'T28-W3-07-token-leading-old-source-compatibility-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: async () => ({ close() {} }), check: async () => {
    const cases = [];
    for (const [scope, id] of [['watchers-shade', 'near'], ['watchers-round-end', 'place']]) {
      const folder = path.join(root, parent, scope, id);
      const authority = await read(parent + scope + '/' + id + '/authority.json');
      const product = registry(path.join(root, parent, scope));
      try {
        const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: 'area_ability_component' });
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: structuredClone(authority.state), definitionIds: [pathId] });
        assert.deepEqual(runtime.descriptor, await read(parent + scope + '/' + id + '/runtime.json'));
        const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const priorRoomId = 'wave2-' + scope + '-' + id;
          await native.restoreDependencies(priorRoomId, authority);
          const before = await native.store.loadRoom(priorRoomId);
          const bundle = await native.store.loadReplayBundle(priorRoomId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const restored = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
          assert.equal(restored.ok, true, JSON.stringify(restored));
          assert.deepEqual(restored.envelope, before.envelope);
          assert.deepEqual(await native.store.loadRoom(priorRoomId), before);
          cases.push({ scope, id, receipts: receipts.length, descriptorExact: true, replayExact: true, roomUnchanged: true });
        } finally { native.close(); }
      } finally { product.close(); }
    }
    const evidenceRef = await save('legacy-control.json', { cases, modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } }] });
  console.log(JSON.stringify({ legacy: legacy.status, failures: legacy.failures }));
}

if (result.status === 'passed' && process.argv.includes('--source-controls')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'source-controls'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: manifestRef,
    contractVersion: 'T28-W3-07-deep-only-source-and-current-terrain-v1',
  }, steps: [{ name: 'consume', repairRef, openProduct, check: async product => {
    product.resolver.register(await read(manifestRef));
    const context = await product.resolver.resolve({ releaseId: 'wave3-deep-tunnel-geometry-v1', purpose: 'area_ability_component' });
    const state = await makeState(context, false);
    const runtime = runtimeFor(context, state);
    assert.equal(runtime.descriptor.currentProductAbilityExactCount, 2);
    assert.equal(state.officialPsionicTransferSourceBundle.routes.length, 1);
    const domain = runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'set_deep_tunnel_burrow');
    const payments = schema(domain).paymentCardInstanceIds.choices[0];
    const blocked = structuredClone(state);
    blocked.board.terrain.push(createOfficialTerrainPieceV1({ id: 'engineering-token-blocker', terrainKind: 'impassable', size: 2,
      footprint: { minXMilliInches: 14000, maxXMilliInches: 16000, minYMilliInches: 16000, maxYMilliInches: 18000 } }));
    const blockedRuntime = runtimeFor(context, blocked);
    const blockedDomain = blockedRuntime.enumerate(blocked).parameterDomains.find(row => row.actionType === 'set_deep_tunnel_burrow');
    const blockedPoint = { xMilliInches: 15000, yMilliInches: 17000 };
    const legacyPlacement = prepareOfficialTokenLeadingOriginPlacementV1(blocked, 'ravager', blockedPoint, 'ravager_burrow');
    assert.equal(legacyPlacement.coordinate.x, 15);
    assert.throws(() => blockedRuntime.instantiate(blocked, blockedDomain, {
      coordinate: blockedPoint, paymentCardInstanceIds: payments }),
      /BATTLEFIELD_ASSET_TOKEN_OVERLAPS_TERRAIN/);
    const allowed = runtime.instantiate(state, domain, {
      coordinate: { xMilliInches: 15000, yMilliInches: 15000 }, paymentCardInstanceIds: payments });
    assert.equal(allowed.action.sourceAction.token.baseDiameterMm, 32);
    await registerScene(context, state, 'solo', { onlyDeepTunnelSource: true });
    const branch = await product.branch('solo');
    try {
      const credentials = await branch.native.create(roomId('solo'), branch.authority);
      await checkpoint(branch);
      let current = await invoke(branch, credentials, 'solo-burrow', 'set_deep_tunnel_burrow', 'ravager',
        () => ({ coordinate: { xMilliInches: 15000, yMilliInches: 15000 }, paymentCardInstanceIds: payments }),
        'psionic_transfer_placement_preview');
      assert.deepEqual(branch.runtime.query(current.state, { queryKind: 'psionic_transfer_projection' }).result[0].targets, []);
      current = await invoke(branch, credentials, 'solo-finish', 'finish_activation', 'ravager', () => ({}));
      const restored = await replay(branch);
      const evidenceRef = await save('source-controls.json', { ...restored, deepTunnelIndependentFromShade: true,
        noFarsightGranted: true, declaredImpassableTerrain: true, blockerFactory: 'createOfficialTerrainPieceV1',
        legacyUnitMismatchReproduced: true, actualCurrentTerrainRejectsOverlap: true, validOutsideTerrainAccepted: true, modelCalls: 0 });
      return { evidenceRef, checkpointRef: evidenceRef };
    } finally { branch.close(); }
  } }, { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['movement', 'place', 'skip']) {
      const branch = await product.branch(id);
      try { cases.push(await replay(branch)); }
      finally { branch.close(); }
    }
    const evidenceRef = await save('current-terrain-cold-recovery.json', { cases,
      reason: 'Current routed token placement now checks canonical milli-inch terrain; replay the affected saved transfers after that change.',
      modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } }] });
  console.log(JSON.stringify({ sourceControls: control.status, failures: control.failures }));
}
