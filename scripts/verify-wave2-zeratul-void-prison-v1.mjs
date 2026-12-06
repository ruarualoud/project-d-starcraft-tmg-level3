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
import { resolveOfficialMovementSpeedV1 }
  from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { createOfficialModelBaseFootprintV1, evaluateOfficialBaseMeasurementV1 }
  from '../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'zeratul-void-prison/';
const directory = path.join(root, output);
const voidId = 'unit:zeratul/void-prison-movement-phase@1';
const sourceRef = parent + 'zeratul-after-action-hidden/farsight-use/authority.json';
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const ids = ['source', 'move', 'charge'];
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-zeratul-void-prison-' + id;
const releaseId = id => 'wave3-zeratul-void-prison-' + id + '-v1';
const project = (runtime, state, pieceId) => runtime.query(state, { queryKind: 'characteristic_status_projection', pieceId }).result;
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n'); return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'zeratul-reaction-owners'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-zeratul-reaction-owners-farsight-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
    definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeMelee: true });
}
async function makeSource(context) {
  const prior = await read(sourceRef);
  const candidatesBySide = prior.conditionalEngineeringScenario.candidatesBySide;
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [voidId], canonicalResourceTypes: true,
    includeCharacteristicConsumers: true, includeMelee: true });
  const frameFields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry',
    'officialStatusStayInPlayDataBundle'];
  let state = { ...Object.fromEntries(frameFields.filter(key => prior.state[key] !== undefined)
    .map(key => [key, structuredClone(prior.state[key])])), ...setup.state, phase: 'movement', round: 1,
    activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  state.board.tokens = []; state.board.markers = []; state.board.effectMarkers = [];
  const positions = { zeratul1: [[39, 16]], stalker1: [[40, 12]], stalker2: [[45.5, 12]],
    watchers2: [[30, 12], [31.675, 12], [30, 13.675], [28.325, 12]] };
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: positions[piece.id][index][0], yInches: positions[piece.id][index][1] }));
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, sourceRef, phaseAndPositionsDeclared: true,
    budget: 2000, fullRosterSpend: false, fullMatch: false, modelCalls: 0 };
}
async function registerScene(context, id, scene) {
  const runtime = runtimeFor(context, scene.state);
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
    const { state, ...scenario } = scene;
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state, scenario }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const authority = await read(output + id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, authority.state);
    assert.deepEqual(runtime.descriptor, await read(output + id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { id, context, authority, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope }); return current;
}
async function invoke(branch, credentials, key, select, parameters, sideKey) {
  await checkpoint(branch);
  const result = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[sideKey],
    operationKey: key, select, parameters });
  await checkpoint(branch); return result;
}
function domainFor(runtime, state, pieceId, actionType) {
  const domain = runtime.enumerate(state).parameterDomains.find(row => row.pieceId === pieceId && row.actionType === actionType);
  assert.ok(domain, 'required actual domain ' + pieceId + '/' + actionType); return domain;
}

const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef,
  contractVersion: 'T28-W3-07-Void-Prison-marker-movement-charge-v1',
}, steps: [
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const scene = await makeSource(context); const runtime = runtimeFor(context, scene.state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.51.0');
    assert.throws(() => createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      spatialState: { ...scene.state, officialCharacteristicConsumerPolicy: undefined },
      definitionIds: scene.state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeMelee: true }), /AREA_MOVEMENT_CONSUMER_REQUIRED/);
    const domain = domainFor(runtime, scene.state, 'zeratul1', 'resolve_characteristic_status_ability');
    const parameters = { activeUnitId: 'zeratul1', paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.enum[0],
      coordinate: { xMilliInches: 43000, yMilliInches: 12000 } };
    const preview = runtime.query(scene.state, { queryKind: 'instantiate_parameterized_action',
      domainId: domain.sourceDomain.domainId, parameters });
    assert.deepEqual(preview.result.action, runtime.instantiate(scene.state, domain, parameters).action.sourceAction);
    const piece = scene.state.pieces.find(row => row.id === 'zeratul1');
    const base = createOfficialModelBaseFootprintV1({ piece, model: piece.models[0], dataBundle: scene.state.officialModelBaseGeometryDataBundle });
    const boundary = { xMilliInches: base.center.xMilliInches + base.radiusMilliInches + 8000, yMilliInches: base.center.yMilliInches };
    runtime.instantiate(scene.state, domain, { ...parameters, coordinate: boundary });
    assert.throws(() => runtime.instantiate(scene.state, domain, { ...parameters,
      coordinate: { ...boundary, xMilliInches: boundary.xMilliInches + 3 } }), /AREA_PLACEMENT_OUT_OF_RANGE/);
    assert.throws(() => runtime.instantiate(scene.state, domain, { ...parameters,
      coordinate: { xMilliInches: 55000, yMilliInches: 12000 } }), /BATTLEFIELD_MARKER_COORDINATE_INVALID/);
    assert.throws(() => runtime.instantiate(scene.state, domain, { ...parameters, speedPenalty: 1 }), /SEMANTIC_PARAMETERS_REQUIRED/);
    await registerScene(context, 'source', scene);
    const ref = await save('compile.json', { parameters, preview, boundary, source: scene.state.officialCharacteristicStatusFamilySourceBundle,
      markersHavePhysicalPresence: false, modelCalls: 0 }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const branch = await product.branch('source');
    try {
      const credentials = await branch.native.create(roomId('source'), branch.authority);
      const parameters = (await read(output + 'compile.json')).parameters;
      await invoke(branch, credentials, 'void', row => row.pieceId === 'zeratul1' && row.abilityName === 'Void Prison', () => parameters, 'player1');
      await invoke(branch, credentials, 'finish', row => row.pieceId === 'zeratul1' && row.actionType === 'finish_activation', () => ({}), 'player1');
      const current = await checkpoint(branch); const state = current.envelope.state;
      assert.equal(state.characteristicAreaEffects.length, 1); assert.equal(state.board.markers.length, 1);
      assert.equal(project(branch.runtime, state, 'stalker2').speedPenalty, 2);
      assert.equal(project(branch.runtime, state, 'stalker1').speedPenalty, 0);
      assert.equal(state.activeSideKey, 'player2');
      for (const id of ['move', 'charge']) {
        const fork = structuredClone(state); fork.log = []; delete fork.gameClock;
        if (id === 'charge') {
          fork.phase = 'assault'; fork.firstPlayerSideKey = 'player2';
          fork.phaseFirstActorByRound['1:assault'] = { round: 1, phase: 'assault', chosenFirstActorSideKey: 'player2' };
        }
        await registerScene(branch.context, id, { state: fork, sourceRef: output + 'source/checkpoint-r' + current.stateRevision + '.json',
          importedNativeAreaSource: true, phaseDeclared: id === 'charge', modelCalls: 0, fullMatch: false, fullRosterSpend: false });
      }
      const ref = await save('consume.json', { revision: current.stateRevision, area: state.characteristicAreaEffects,
        sourceMarker: state.board.markers, sourcePrefixReused: true, modelCalls: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['move', 'charge']) {
      const prior = await read(output + id + '/result.json').catch(error => { if (error.code === 'ENOENT') return null; throw error; });
      if (prior) { cases.push(prior); continue; }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        const state = (await checkpoint(branch)).envelope.state;
        const actionType = id === 'move' ? 'move' : 'charge';
        const domain = domainFor(branch.runtime, state, 'stalker2', actionType);
        const movementProfile = state.officialActionRouteCatalogue.units.find(row => row.pieceId === 'stalker2').movementProfile;
        const expectedSpeed = movementProfile.singleModelSpeedInches - 2;
        assert.equal(id === 'move' ? domain.sourceDomain.constraints.speedAllowanceInches : domain.sourceDomain.constraints.speedInches, expectedSpeed);
        if (id === 'move') {
          assert.throws(() => branch.runtime.instantiate(state, domain, { leadingModelId: 'stalker2-model-1',
            path: [{ xMilliInches: 52000, yMilliInches: 12000 }], placements: [] }), /PATH_EXCEEDS_SPEED/);
          await invoke(branch, credentials, 'move', row => row.domainId === domain.domainId,
            () => ({ leadingModelId: 'stalker2-model-1', path: [{ xMilliInches: 49500, yMilliInches: 12000 }], placements: [] }), 'player2');
          assert.equal(project(branch.runtime, (await checkpoint(branch)).envelope.state, 'stalker2').speedPenalty, 0);
        } else {
          await invoke(branch, credentials, 'charge', row => row.domainId === domain.domainId,
            () => ({ leadingModelId: 'stalker2-model-1', targets: [{ unitId: 'stalker1', modelId: 'stalker1-model-1' }] }), 'player2');
          const rolled = (await checkpoint(branch)).envelope.state;
          const resolution = domainFor(branch.runtime, rolled, 'stalker2', 'resolve_charge');
          assert.equal(resolution.sourceDomain.constraints.speedInches, expectedSpeed);
          await invoke(branch, credentials, 'resolve', row => row.domainId === resolution.domainId,
            () => ({ outcome: 'success', path: [{ xMilliInches: 43150, yMilliInches: 12000 }], placements: [] }), 'player2');
        }
        await invoke(branch, credentials, 'finish', row => row.pieceId === 'stalker2' && row.actionType === 'finish_activation', () => ({}), 'player2');
        const final = await checkpoint(branch);
        const saved = { id, revision: final.stateRevision, events: final.envelope.state.log.flatMap(row => row.events || []),
          projectionAfter: project(branch.runtime, final.envelope.state, 'stalker2'), modelCalls: 0, fullMatch: false };
        await save(id + '/result.json', saved); cases.push(saved);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        await branch.native.restoreDependencies(roomId(id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(id));
        const bundle = await branch.native.store.loadReplayBundle(roomId(id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (let revision = 0; revision <= before.stateRevision; revision++) {
          const expected = (await read(output + id + '/checkpoint-r' + revision + '.json')).envelope;
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
        cases.push({ id, receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ gate: 'Void-Prison', status: result.status, failures: result.failures.length }));

if (process.argv.includes('--controls')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'controls'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'consume.json',
    contractVersion: 'T28-W3-07-Void-Prison-current-range-and-cleanup-v1',
  }, steps: [{ name: 'consume', repairRef, openProduct, check: async product => {
    const branch = await product.branch('source');
    try {
      const before = await branch.native.store.loadRoom(roomId('source')); const state = before.envelope.state;
      const marker = state.board.markers[0]; const enemy = state.pieces.find(row => row.id === 'stalker2');
      const footprint = createOfficialModelBaseFootprintV1({ piece: enemy, model: enemy.models[0], dataBundle: state.officialModelBaseGeometryDataBundle });
      const boundary = structuredClone(state);
      const model = boundary.pieces.find(row => row.id === 'stalker2').models[0];
      model.xInches = marker.coordinate.x + 2 + footprint.radiusMilliInches / 1000;
      const edge = project(branch.runtime, boundary, 'stalker2'); assert.equal(edge.speedPenalty, 2);
      model.xInches += 0.003; assert.equal(project(branch.runtime, boundary, 'stalker2').speedPenalty, 0);
      const measurement = evaluateOfficialBaseMeasurementV1({ state, dataBundle: state.officialModelBaseGeometryDataBundle,
        source: { kind: 'marker', id: marker.markerId }, target: { kind: 'model', unitId: enemy.id, modelId: enemy.models[0].id } });
      assert.equal(measurement.distanceMilliInches, 925); assert.equal(measurement.source.footprint, null);
      const removedSource = structuredClone(state); removedSource.pieces.find(row => row.id === 'zeratul1').isDestroyed = true;
      assert.equal(project(branch.runtime, removedSource, 'stalker2').speedPenalty, 2);
      const missingMarker = structuredClone(state); missingMarker.board.markers = [];
      assert.throws(() => project(branch.runtime, missingMarker, 'stalker2'), /AREA_SOURCE_OR_MARKER_INVALID/);
      const lifecycle = [];
      for (const eventKind of ['activation_end', 'round_end', 'cleanup_and_refresh']) {
        const next = branch.runtime.lifecycle(state, { eventKind, pieceId: 'zeratul1' }).state;
        const expected = eventKind === 'cleanup_and_refresh' ? 0 : 2;
        assert.equal(project(branch.runtime, next, 'stalker2').speedPenalty, expected);
        assert.deepEqual(project(runtimeFor(branch.context, next), next, 'stalker2'), project(branch.runtime, next, 'stalker2'));
        lifecycle.push({ eventKind, expectedSpeedPenalty: expected, markers: next.board.markers.length });
      }
      assert.equal(resolveOfficialMovementSpeedV1(1, [{ speedPenalty: 2 }]), 0);
      assert.equal(resolveOfficialMovementSpeedV1(7, [{ speedModifier: 2 }, { speedPenalty: 2 }]), 7);
      assert.equal(resolveOfficialMovementSpeedV1(7, [{ speedPenalty: 2 }, { speedPenalty: 2 }]), 5);
      assert.deepEqual(await branch.native.store.loadRoom(roomId('source')), before);
      const ref = await save('controls.json', { edge, measurement, sourceRemoval: 'declared_counterfactual',
        lifecycle, nativeTransitionsAdded: 0, noRoomMutation: true, modelCalls: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } }, { name: 'successor', repairRef, openProduct, check: async product => {
    const branch = await product.branch('source');
    try {
      const before = await branch.native.store.loadRoom(roomId('source'));
      const initial = (await read(output + 'source/checkpoint-r0.json')).envelope.state;
      const noPayment = structuredClone(initial);
      noPayment.cardResources.player1.forEach(card => { card.readiness = 'exhausted'; });
      assert.equal(branch.runtime.enumerate(noPayment).parameterDomains.some(row => row.abilityName === 'Void Prison'), false);
      const wrongPhase = structuredClone(initial); wrongPhase.phase = 'assault';
      wrongPhase.phaseFirstActorByRound['1:assault'] = { round: 1, phase: 'assault', chosenFirstActorSideKey: 'player1' };
      assert.equal(branch.runtime.enumerate(wrongPhase).parameterDomains.some(row => row.abilityName === 'Void Prison'), false);
      const forged = structuredClone(before.envelope.state); forged.characteristicAreaEffects[0].speedPenalty = 9;
      assert.throws(() => project(branch.runtime, forged, 'stalker2'), /AREA_SOURCE_OR_MARKER_INVALID/);
      const setup = createOfficialReleaseRosterStateV2({ context: branch.context,
        candidatesBySide: branch.authority.conditionalEngineeringScenario.candidatesBySide,
        legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
        characteristicDefinitionIds: ['unit:zeratul/one-with-the-shadows-any-phase@1'],
        canonicalResourceTypes: true, includeCharacteristicConsumers: true, includeMelee: true });
      assert.throws(() => runtimeFor(branch.context, { ...before.envelope.state, ...setup.state,
        pieces: before.envelope.state.pieces }), /AREA_SOURCE_BUNDLE_REQUIRED/);
      const credentials = await branch.native.create(roomId('source'), branch.authority);
      const savedParameters = (await read(output + 'compile.json')).parameters;
      const retry = await branch.native.commit({ roomId: roomId('source'), credential: credentials.player1,
        operationKey: 'void', select: row => row.abilityName === 'Void Prison', parameters: () => savedParameters });
      assert.equal(retry.resumedSavedCommit, true);
      assert.deepEqual(await branch.native.store.loadRoom(roomId('source')), before);
      const ref = await save('rejections.json', { noPayment: true, wrongPhase: true, forgedFacts: true,
        missingSource: true, originalOperationIdempotent: true, roomUnchanged: true, newNativeTransitions: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } }, { name: 'coldRecovery', repairRef, openProduct: sourceProduct, check: async () => {
    const cases = [];
    const specs = [
      { folder: 'zeratul-reaction-owners', id: 'farsight', room: 'wave2-zeratul-reaction-owners-farsight',
        release: 'wave3-zeratul-reaction-owners-farsight-v1', options: { includeRanged: true, includeMelee: true, includeHits: true,
          includeTargetReactions: true, includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true } },
      { folder: 'zeratul-prophetic-vision', id: 'melee-use-hidden-consumers', room: 'wave2-zeratul-vision-melee-use-hidden-consumers',
        release: 'wave3-zeratul-vision-melee-use-hidden-consumers-v1', options: { includeRanged: true, includeMelee: true,
          includeTargetReactions: true, includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true } },
      { folder: 'displacement-special-movement', id: 'charge', room: 'wave2-displacement-special-charge',
        release: 'wave3-displacement-special-charge-v1', options: { includeMelee: true } },
    ];
    for (const spec of specs) {
      const prefix = parent + spec.folder + '/' + spec.id + '/'; const authority = await read(prefix + 'authority.json');
      const product = registry(path.join(root, parent, spec.folder)); let native;
      try {
        const context = await product.resolver.resolve({ releaseId: spec.release, purpose: 'area_ability_component' });
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state,
          definitionIds: authority.state.officialCharacteristicStatusFamilySourceBundle.definitionIds, ...spec.options });
        assert.deepEqual(runtime.descriptor, await read(prefix + 'runtime.json'));
        native = openWave3EngineeringRoomV1({ directory: path.join(root, prefix), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        const before = await native.store.loadRoom(spec.room); await native.restoreDependencies(spec.room, authority);
        const bundle = await native.store.loadReplayBundle(spec.room);
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (let revision = 0; revision <= before.stateRevision; revision++) {
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, (await read(prefix + 'checkpoint-r' + revision + '.json')).envelope);
        }
        assert.deepEqual(await native.store.loadRoom(spec.room), before);
        cases.push({ room: spec.room, version: runtime.descriptor.runtimeVersion, receipts: receipts.length,
          checkpoints: before.stateRevision + 1, allEnvelopesExact: true });
      } finally { native?.close(); product.close(); }
    }
    const ref = await save('legacy-control.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ gate: 'controls', status: control.status, failures: control.failures.length }));
}
