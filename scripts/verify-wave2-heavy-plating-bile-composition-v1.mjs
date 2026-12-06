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
import { resolveOfficialEffectiveCombatProfileV1 }
  from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'heavy-plating-bile-composition/';
const directory = path.join(root, output);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const heavyId = 'unit:siege_tank/heavy-plating-any-phase@1';
const modeId = 'unit:siege_tank/mode-transformation-movement-phase@1';
const potentId = 'unit:ravager/potent-bile-assault-phase@1';
const platingId = 'card:armory/vehicle-plating-any@1';
const ids = ['normal', 'siege'];
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const roomId = id => 'wave2-heavy-plating-bile-' + id;
const releaseId = id => 'wave3-heavy-plating-bile-' + id + '-v1';
const piece = (state, id) => state.pieces.find(row => row.id === id);
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'corrosive-bile-producer'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-corrosive-bile-producer-large-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
    definitionIds: [heavyId, modeId], includeHits: true, includeArmourReactions: true });
}
async function makeScene(context) {
  const seed = (await read(parent + 'corrosive-bile-producer/large/authority.json')).state;
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:zerg_swarm', tacticalCardRecordKeys: ['tactical_cards:accelerating_creep'],
      units: [{ unitInstanceId: 'ravager', recordKey: 'army_units:ravager', compositionKind: 'small', upgrades: [{ upgradeName: 'Potent Bile' }] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:armory'],
      units: [{ unitInstanceId: 'tank', recordKey: 'army_units:siege_tank', compositionKind: 'small', upgrades: [{ upgradeName: 'Mode Transformation' }] }] },
  };
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [heavyId, modeId], canonicalResourceTypes: true,
    reactionDefinitionIds: [platingId], includeCorrosiveBile: true, includeCorrosiveBileDamage: true,
    includeCorrosiveBileOutsideActivationReactions: true, corrosiveBileUpgradeDefinitionIds: [potentId] });
  const environment = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry'];
  let state = { ...Object.fromEntries(environment.map(key => [key, structuredClone(seed[key])])), ...setup.state,
    round: 1, phase: 'movement', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  state.board.tokens = []; state.board.effectMarkers = []; state.board.markers = [];
  for (const actor of state.pieces) {
    actor.isOnField = true; actor.isInReserves = false;
    actor.models.forEach(model => Object.assign(model, { isOnField: true, xInches: actor.id === 'ravager' ? 10 : 20, yInches: 10 }));
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, budget: 2000, fullRosterSpend: false, fullMatch: false, phaseAndPositionsDeclared: true, modelCalls: 0 };
}
async function registerScene(context, id, scene) {
  const runtime = runtimeFor(context, scene.state);
  const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const m = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
      sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
      components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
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
    return { id, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function invoke(branch, credentials, key, select, parameters, kind = 'parameterized') {
  const current = await checkpoint(branch);
  const result = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[current.envelope.state.activeSideKey],
    operationKey: key, select, parameters, kind });
  await checkpoint(branch); return result;
}
function choice(runtime, state, usePlating) {
  const menu = runtime.enumerate(state);
  if (state.pendingOfficialReactionWindow) {
    const use = usePlating && state.activeSideKey === 'player2';
    const domain = menu.parameterDomains.find(row => use ? row.definitionId === platingId : row.actionType === 'pass_reaction_family_window');
    assert.ok(domain, 'expected reaction opportunity missing');
    return { domain, parameters: use ? { paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.const } : {} };
  }
  if (menu.parameterDomains.length) {
    const domain = menu.parameterDomains[0]; const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
    const field = schema.required[0]; const spec = schema[field] || schema.properties?.[field];
    return { domain, parameters: { [field]: spec.items ? spec.items.enum.slice(0, spec.maxItems ?? spec.minItems ?? 0) : spec.enum[0] } };
  }
  assert.equal(menu.candidates.length, 1);
  return { candidate: menu.candidates[0] };
}
function fixedEnd(runtime, initial, usePlating) {
  let state = structuredClone(initial); const trace = [];
  for (let index = 0; index < 24; index++) {
    if (state.corrosiveBilePhaseEndCompletedRound === 1) return { state, trace };
    const selected = choice(runtime, state, usePlating);
    const action = selected.domain ? runtime.instantiate(state, selected.domain, selected.parameters).action
      : Object.fromEntries(Object.entries(selected.candidate).filter(([key]) => !['isEnabled', 'disabledReason', 'score', 'details'].includes(key)));
    const result = runtime.apply(state, action, { chanceReveals: Array(action.chance?.count || 0).fill(1) });
    state = result.state;
    trace.push({ actionType: action.actionType, events: result.events });
  }
  assert.fail('bounded fixed Bile sequence did not complete');
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: parent + 'corrosive-bile-upgrades/REPORT.zh-CN.md', contractVersion: 'T28-W3-07-plating-potent-bile-reaction-composition-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const source = context.dataset.recordsByKey['army_units:siege_tank'].payload.upgrades.find(row => row.name === 'Heavy Plating');
    assert.match(source.description, /TOUGH \(1\)/); assert.match(source.description, /does not currently have the SIEGE MODE/);
    const ref = await save('read.json', { heavyPlating: source,
      potentBile: context.dataset.recordsByKey['army_units:ravager'].payload.upgrades.find(row => row.name === 'Potent Bile'),
      vehiclePlating: context.dataset.recordsByKey['tactical_cards:armory'].payload.boosts.find(row => row.name === 'Vehicle Plating'), modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const scene = await makeScene(context); const runtime = runtimeFor(context, scene.state);
    assert.equal(runtime.query(scene.state, { queryKind: 'characteristic_status_projection', pieceId: 'tank' }).result.tough, 1);
    await registerScene(context, 'producer', scene);
    const ref = await save('compile.json', { audits: scene.state.armyCompositionUpgradeAuditsBySide,
      componentVersion: runtime.descriptor.runtimeVersion, keywordCombination: 'maximum_value', baseArmour: 5 });
    return { evidenceRef: ref, checkpointRef: output + 'producer/authority.json' };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const branch = await product.branch('producer');
    try {
      const credentials = await branch.native.create(roomId(branch.id), branch.authority);
      let current = await checkpoint(branch);
      if (!current.envelope.state.pendingCorrosiveBileEffects?.length) {
        const domain = branch.runtime.enumerate(current.envelope.state).parameterDomains.find(row => row.actionType === 'set_corrosive_bile');
        assert.ok(domain);
        const parameters = { paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.choices[0],
          placements: [{ modelId: piece(current.envelope.state, 'ravager').models[0].id, xMilliInches: 16000, yMilliInches: 10000 }] };
        const query = branch.runtime.query(current.envelope.state, { queryKind: 'corrosive_bile_placement_preview', pieceId: 'ravager', parameters });
        assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), current);
        const committed = await invoke(branch, credentials, 'bile', row => row.domainId === domain.domainId, () => parameters);
        assert.deepEqual(committed.preview.core.action, query.result.action);
      }
      current = await checkpoint(branch);
      if (current.envelope.state.selectedRosterActivationWindow?.pieceId === 'ravager') {
        await invoke(branch, credentials, 'finish-ravager', row => row.actionType === 'finish_activation', () => ({}));
      }
      current = await checkpoint(branch);
      const normalRef = output + 'producer/normal-source.json';
      try { await read(normalRef); }
      catch (error) {
        if (error.code !== 'ENOENT') throw error;
        await save('producer/normal-source.json', { envelope: current.envelope });
      }
      if (branch.runtime.query(current.envelope.state, { queryKind: 'characteristic_status_projection', pieceId: 'tank' }).result.tough !== 0) {
        await invoke(branch, credentials, 'siege-mode', row => row.abilityName === 'Mode Transformation', domain => ({
          activeUnitId: 'tank', paymentCardInstanceIds: domain.parameterSchema.paymentCardInstanceIds.enum.find(ids =>
            ids.length && ids.every(id => current.envelope.state.cardResources.player2.find(card => card.cardInstanceId === id)?.officialCardRecordKey !== 'tactical_cards:armory')) }));
      }
      current = await checkpoint(branch);
      if (current.envelope.state.selectedRosterActivationWindow) await invoke(branch, credentials, 'finish-tank', row => row.actionType === 'finish_activation', () => ({}));
      current = await checkpoint(branch);
      const siegeRef = await save('producer/siege-source.json', { envelope: current.envelope });
      for (const [id, sourceRef] of [['normal', normalRef], ['siege', siegeRef]]) {
        const state = structuredClone((await read(sourceRef)).envelope.state);
        state.phase = 'assault';
        for (const side of ['player1', 'player2']) state.players[side].passedPhases.assault = true;
        assert.equal(state.selectedRosterActivationWindow, undefined);
        assert.equal(branch.runtime.query(state, { queryKind: 'characteristic_status_projection', pieceId: 'tank' }).result.tough, id === 'normal' ? 1 : 0);
        await registerScene(branch.context, id, { state, sourceRef, declaredAssaultEnded: true, nativePhaseTransitionExecuted: false, fullMatch: false });
      }
      const ref = await save('consume.json', { normalRef, siegeRef, queryEqualsNativePreview: true, nativeModeExecuted: true });
      return { evidenceRef: ref, checkpointRef: siegeRef };
    } finally { branch.close(); }
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const results = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        const fixed = [];
        for (const use of [false, true]) {
          const walked = fixedEnd(branch.runtime, branch.authority.state, use);
          const event = walked.trace.flatMap(row => row.events).find(row => row.type === 'automatic_hits_damage' && row.targetId === 'tank');
          assert.ok(event); assert.equal(event.stages.armourThreshold, 6);
          assert.equal(event.stages.toughValue, id === 'normal' || use ? 1 : 0);
          assert.equal(event.stages.convertedFailedArmourDieIndices.length, id === 'normal' || use ? 1 : 0);
          fixed.push({ use, event });
        }
        await save(id + '/fixed-comparison.json', { counterfactualOnly: true, nativeReceiptsCreated: false, cases: fixed });
        const credentials = await branch.native.create(roomId(id), branch.authority);
        let current = await checkpoint(branch);
        for (let index = 0; index < 24 && current.envelope.state.corrosiveBilePhaseEndCompletedRound !== 1; index++) {
          const selected = choice(branch.runtime, current.envelope.state, true);
          await invoke(branch, credentials, 'continue-r' + current.stateRevision,
            selected.domain ? row => row.domainId === selected.domain.domainId : row => row.action.actionType === selected.candidate.actionType,
            selected.domain ? () => selected.parameters : null, selected.domain ? 'parameterized' : 'finite');
          current = await checkpoint(branch);
        }
        const state = current.envelope.state;
        assert.equal(state.corrosiveBilePhaseEndCompletedRound, 1);
        assert.equal(state.pendingCorrosiveBileResolution, undefined); assert.equal(state.pendingOfficialHitsPoolChoice, undefined);
        assert.equal(state.pendingOfficialAutomaticHits, undefined); assert.equal(state.pendingOfficialReactionWindow, undefined);
        const event = state.log.flatMap(row => row.events).find(row => row.type === 'automatic_hits_damage' && row.targetId === 'tank');
        assert.equal(event.stages.armourThreshold, 6); assert.equal(event.stages.toughValue, 1);
        assert.deepEqual(state.officialReactionHistory.map(row => row.abilityName), ['Vehicle Plating']);
        assert.equal(state.cardResources.player2.find(row => row.officialCardRecordKey === 'tactical_cards:armory').readiness, 'exhausted');
        assert.equal(resolveOfficialEffectiveCombatProfileV1(state, piece(state, 'tank')).armourThreshold, 6);
        const cleaned = branch.runtime.lifecycle(state, { eventKind: 'cleanup_and_refresh' }).state;
        assert.equal(resolveOfficialEffectiveCombatProfileV1(cleaned, piece(cleaned, 'tank')).armourThreshold, 5);
        await save(id + '/cleanup-product-state.json', { state: cleaned, nativeReceipt: false, realLifecycleCallback: true });
        const value = { id, revision: current.stateRevision, event, reaction: 'Vehicle Plating', parentQueuesClosed: true, cleanupArmour: 5 };
        await save(id + '/successor.json', value); results.push(value);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', { cases: results }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const results = [];
    for (const id of ['producer', ...ids]) {
      const branch = await product.branch(id);
      try {
        await branch.native.restoreDependencies(roomId(id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(id));
        const bundle = await branch.native.store.loadReplayBundle(roomId(id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const files = (await fs.readdir(path.join(directory, id))).filter(name => /^checkpoint-r\d+\.json$/.test(name));
        for (const file of files) {
          const expected = (await read(output + id + '/' + file)).envelope;
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
        }
        if (id !== 'producer') assert.deepEqual(branch.runtime.lifecycle(before.envelope.state, { eventKind: 'cleanup_and_refresh' }).state,
          (await read(output + id + '/cleanup-product-state.json')).state);
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
        results.push({ id, receipts: receipts.length, checkpoints: files.length, replayExact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases: results }); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;

if (result.status === 'passed' && process.argv.includes('--post-controls')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'post-controls'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'cold-recovery.json',
    contractVersion: 'T28-W3-07-plating-source-facts-and-legacy-v1',
  }, steps: [
    { name: 'consume', repairRef, openProduct, check: async product => {
      const results = [];
      for (const id of ids) {
        const branch = await product.branch(id);
        try {
          await branch.native.restoreDependencies(roomId(id), branch.authority);
          const before = await branch.native.store.loadRoom(roomId(id));
          const projected = branch.runtime.query(before.envelope.state, { queryKind: 'characteristic_status_projection', pieceId: 'tank' });
          assert.equal(projected.result.armourPenalty, 1);
          assert.equal(projected.result.tough, id === 'normal' ? 1 : 0);
          assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
          assert.throws(() => createOfficialCharacteristicStatusComponentRuntimeV2({ context: branch.context,
            spatialState: branch.authority.state, definitionIds: [heavyId, modeId], includeHits: true }),
          /VEHICLE_PLATING_ARMOUR_CONSUMER_REQUIRED/);
          const forged = structuredClone(branch.authority.state);
          const source = forged.officialReactionFamilySourceBundle;
          source.routes[0].tough = 2;
          source.routes[0].routeHash = hash(Object.fromEntries(Object.entries(source.routes[0]).filter(([key]) => key !== 'routeHash')));
          source.bundleHash = hash(Object.fromEntries(Object.entries(source).filter(([key]) => key !== 'bundleHash')));
          assert.throws(() => runtimeFor(branch.context, forged), /CHARACTERISTIC_REACTION_SOURCE_MISMATCH/);
          results.push({ id, queryReadonly: true, armourPenalty: projected.result.armourPenalty,
            passiveTough: projected.result.tough, missingConsumerRejected: true, rehashedInventedToughRejected: true });
        } finally { branch.close(); }
      }
      const ref = await save('facts-control.json', { cases: results, modelCalls: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'coldRecovery', repairRef, openProduct: sourceProduct, check: async () => {
      const specs = [
        { folder: 'corrosive-bile-upgrades', id: 'end', releaseId: 'wave3-bile-upgrades-end-v1', roomId: 'wave2-bile-upgrades-end',
          options: { definitionIds: ['unit:ravager/squadron-any-phase@1'], includeHits: true } },
        { folder: 'robotics-plasma-shields', id: 'numeric-use', releaseId: 'wave3-robotics-plasma-numeric-use-v1', roomId: 'wave2-robotics-plasma-numeric-use',
          options: { definitionIds: [], includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true } },
      ];
      const results = [];
      for (const spec of specs) {
        const prefix = parent + spec.folder + '/' + spec.id + '/';
        const product = registry(path.join(root, parent, spec.folder));
        try {
          const context = await product.resolver.resolve({ releaseId: spec.releaseId, purpose: 'area_ability_component' });
          const authority = await read(prefix + 'authority.json');
          const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state, ...spec.options });
          assert.deepEqual(runtime.descriptor, await read(prefix + 'runtime.json'));
          const native = openWave3EngineeringRoomV1({ directory: path.join(root, prefix), filename: 'room.sqlite',
            rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
          try {
            await native.restoreDependencies(spec.roomId, authority);
            const before = await native.store.loadRoom(spec.roomId);
            const bundle = await native.store.loadReplayBundle(spec.roomId);
            const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
            const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
            assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, before.envelope);
            assert.deepEqual(await native.store.loadRoom(spec.roomId), before);
            results.push({ roomId: spec.roomId, receipts: receipts.length, fullReplayExact: true, descriptorExact: true, originalRoomUnchanged: true });
          } finally { native.close(); }
        } finally { product.close(); }
      }
      const ref = await save('legacy-control.json', { cases: results, modelCalls: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ postControls: control.status, failures: control.failures }));
  if (control.status !== 'passed') process.exitCode = 1;
}
