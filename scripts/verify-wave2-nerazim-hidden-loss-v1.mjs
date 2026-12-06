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
import { consumeOfficialCharacteristicStatusFirstWeaponEffectsV1, projectOfficialCharacteristicStatusFamilyModifiersV1,
  OFFICIAL_CHARACTERISTIC_CONSUMER_POLICY_V1 }
  from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { createOfficialAbilityEffectIrCatalogueV1 } from '../packages/source-data/official-ability-effect-ir-v1.mjs';
import { createOfficialReactionFamilySourceBundleV2 } from '../packages/product-composition/official-reaction-family-adapter-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1,
  commitWave3RangedBatchV1, completeWave3MeleePoolsV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'nerazim-hidden-loss/';
const directory = path.join(root, output);
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const weaponId = 'unit:nerazim_watchers__adept_/glaive-cannon-assault-phase@1';
const mightId = 'card:nerazim/might-of-the-nerazim-any@1';
const ids = ['move-use', 'move-pass', 'farsight', 'gain-and-loss'];
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice('--repair-ref='.length);
const roomId = id => 'wave2-nerazim-hidden-loss-' + id;
const releaseId = id => 'wave3-nerazim-hidden-loss-' + id + '-v1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const piece = (state, id) => state.pieces.find(row => row.id === id);
const faction = (state, side) => state.cardResources[side].find(row => row.cardKind === 'faction');
const robotics = (state, side) => state.cardResources[side].find(row => row.officialCardRecordKey === 'tactical_cards:robotics_facility');
const hidden = actor => actor.statuses.some(row => (row.statusName || row) === 'hidden');
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: state, definitionIds: [pathId], includeMelee: true,
  includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true, weaponDefinitionIds: [weaponId] });
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'psionic-round-end-reactions'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-psionic-round-end-reactions-use-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
async function makeScene(context, includeCharacteristicConsumers = false) {
  const seed = (await read(parent + 'displacement-queries-multiple/multiple/checkpoint-r0.json')).envelope.state;
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((sideKey, index) => [sideKey, {
    sideKey, scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
    tacticalCardRecordKeys: ['tactical_cards:robotics_facility'], units: [
      { unitInstanceId: 'watchers' + (index + 1), recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
      { unitInstanceId: 'stalker' + (index + 1), recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] },
    ],
  }]));
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [pathId], canonicalResourceTypes: true, includeMelee: true,
    reactionDefinitionIds: [mightId], includeActionPerformedStatusLifecycle: true, includePsionicTransfer: true,
    includeCharacteristicConsumers });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle', 'engagementScale',
    'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger', 'officialModelGapTransitPolicy',
    'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry'];
  let state = { ...Object.fromEntries(fields.map(key => [key, structuredClone(seed[key])])), ...setup.state,
    round: 1, phase: 'movement', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  state.board.tokens = [];
  for (const actor of state.pieces) {
    actor.isOnField = true; actor.isInReserves = false;
    actor.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: actor.id === 'watchers1' ? 21 - index % 2 * 1.675 : actor.id === 'watchers2' ? 29 - index % 2 * 1.675 : actor.id === 'stalker1' ? 45 : 8,
      yInches: actor.id.startsWith('watchers') ? 10 + Math.floor(index / 2) * 1.675 : 26 }));
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, sourceRef: parent + 'displacement-queries-multiple/multiple/checkpoint-r0.json', candidatesBySide,
    audits: setup.state.armyCompositionUpgradeAuditsBySide, declaredInitialPositions: true };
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
    const { state, ...scope } = scene;
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
      scenario: { ...scope, budget: 2000, fullRosterSpend: false, fullMatch: false, fullFrozenBoardPreserved: true, newModelCalls: 0 } }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const authority = await read(output + id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, structuredClone(authority.state));
    assert.deepEqual(runtime.descriptor, await read(output + id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { id, context, authority, runtime, native, folder: path.join(directory, id), close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function invoke(branch, credentials, side, key, select, parameters) {
  const committed = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[side],
    operationKey: key, select, parameters });
  await checkpoint(branch);
  return committed;
}
async function pathOfShadows(branch, credentials) {
  const current = await checkpoint(branch);
  return invoke(branch, credentials, 'player1', 'path', row => row.definitionId === pathId && row.pieceId === 'watchers1', domain => ({
    activeUnitId: domain.sourceDomain.parameterSchema.activeUnitId.const,
    paymentCardInstanceIds: [robotics(current.envelope.state, 'player1').cardInstanceId] }));
}
async function finish(branch, credentials, side, actor) {
  return invoke(branch, credentials, side, 'finish-' + actor, row => row.actionType === 'finish_activation' && row.pieceId === actor, () => ({}));
}
async function transfer(branch, credentials) {
  const state = (await checkpoint(branch)).envelope.state;
  const parameters = { paymentCardInstanceIds: [robotics(state, 'player2').cardInstanceId], coordinate: { xMilliInches: 24000, yMilliInches: 10000 } };
  return invoke(branch, credentials, 'player2', 'shade', row => row.sourceRuntimeKind === 'psionic_transfer' && row.pieceId === 'watchers2', () => parameters);
}
async function move(branch, credentials) {
  const actor = piece(branch.authority.state, 'watchers1');
  const point = model => ({ modelId: model.id, xMilliInches: Math.round((model.xInches + 1) * 1000),
    yMilliInches: Math.round(model.yInches * 1000), elevation: 'ground', supportTerrainIds: [] });
  const { modelId, ...leading } = point(actor.models[0]);
  return invoke(branch, credentials, 'player1', 'move', row => row.actionType === 'move' && row.pieceId === actor.id,
    () => ({ leadingModelId: modelId, path: [leading], placements: actor.models.slice(1).map(point) }));
}
function modifiers(state, attackKind = 'ranged') {
  return projectOfficialCharacteristicStatusFamilyModifiersV1(state.officialCharacteristicStatusFamilySourceBundle, state,
    { pieceId: 'watchers1', context: { attackKind } });
}
async function replay(branch) {
  await branch.native.restoreDependencies(roomId(branch.id), branch.authority);
  const before = await branch.native.store.loadRoom(roomId(branch.id));
  const bundle = await branch.native.store.loadReplayBundle(roomId(branch.id));
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  for (let revision = 0; revision <= before.stateRevision; revision++) {
    const expected = (await read(output + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
    const actual = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
    assert.equal(actual.ok, true, JSON.stringify(actual)); assert.deepEqual(actual.envelope, expected);
  }
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
  return { id: branch.id, receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true };
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'psionic-round-end-reactions/read.json',
  contractVersion: 'T28-W3-07-nerazim-hidden-loss-native-first-weapon-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const catalogue = createOfficialAbilityEffectIrCatalogueV1({ dataset: context.dataset, identityCatalogue: context.resources.abilityIdentities });
    const definition = catalogue.definitions.find(row => row.definitionId === mightId);
    assert.ok(definition);
    const source = createOfficialReactionFamilySourceBundleV2({ catalogue, definitionIds: [mightId] });
    const route = source.routes[0];
    assert.equal(route.speedModifier, 2); assert.equal(route.criticalHit, 2);
    const changed = structuredClone(catalogue);
    changed.definitions.find(row => row.definitionId === mightId).sourceText += ' changed';
    assert.throws(() => createOfficialReactionFamilySourceBundleV2({ catalogue: changed, definitionIds: [mightId] }));
    const ref = await save('read.json', { definition, route, modifiedSourceRejected: true, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    for (const id of ids) {
      try { await fs.access(path.join(directory, id, 'authority.json')); continue; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      const scene = await makeScene(context);
      assert.equal(runtimeFor(context, scene.state).descriptor.runtimeVersion, '3.41.0');
      assert.equal(runtimeFor(context, scene.state).hiddenLossReactions.pending(scene.state), null);
      await registerScene(context, id, scene);
    }
    const ref = await save('compile.json', { ids, sourceBoundActualRoster: true, noUnobservedTrigger: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const cache = id + '/consume.json';
      try { cases.push(await read(output + cache)); continue; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority); await checkpoint(branch);
        if (id === 'gain-and-loss') {
          const model = piece(branch.authority.state, 'stalker1').models[0];
          await invoke(branch, credentials, 'player1', 'stalker-move',
            row => row.actionType === 'move' && row.pieceId === 'stalker1',
            () => ({ leadingModelId: model.id, path: [{ xMilliInches: 44000, yMilliInches: 26000,
              elevation: 'ground', supportTerrainIds: [] }], placements: [] }));
          await finish(branch, credentials, 'player1', 'stalker1');
          await transfer(branch, credentials);
          await finish(branch, credentials, 'player2', 'watchers2');
          await pathOfShadows(branch, credentials);
        } else {
          await pathOfShadows(branch, credentials);
          const afterPath = (await read(output + id + '/checkpoint-r1.json')).envelope.state;
          assert.equal(hidden(piece(afterPath, 'watchers1')), true);
          assert.equal(faction(afterPath, 'player1').readiness, 'ready');
          if (id === 'farsight') {
            await finish(branch, credentials, 'player1', 'watchers1');
            await transfer(branch, credentials);
          } else await move(branch, credentials);
        }
        const current = await checkpoint(branch);
        const state = current.envelope.state;
        assert.equal(hidden(piece(state, 'watchers1')), false);
        assert.equal(state.pendingOfficialHiddenLossReaction.stage, 'reaction');
        assert.equal(state.pendingOfficialHiddenLossReaction.losses.length, 1);
        assert.equal(state.pendingOfficialReactionWindow.triggerKind, 'hidden_lost');
        assert.equal(state.activeSideKey, id === 'farsight' ? 'player2' : 'player1');
        const menu = branch.runtime.enumerate(state);
        assert.ok(menu.parameterDomains.every(row => row.sourceRuntimeKind === 'reaction'));
        assert.throws(() => branch.runtime.lifecycle(state, { eventKind: 'cleanup_and_refresh' }), /HIDDEN_LOSS_REACTION_CONTINUATION_REQUIRED/);
        for (const alter of [value => { delete value.pendingOfficialHiddenLossReaction; },
          value => { value.pendingOfficialHiddenLossReaction.triggerHash = 'wrong'; }]) {
          const corrupt = structuredClone(state); alter(corrupt);
          assert.throws(() => branch.runtime.enumerate(corrupt), /HIDDEN_LOSS_REACTION_PARENT/);
        }
        const row = { id, revision: current.stateRevision, firstPriority: state.activeSideKey,
          netHiddenBeforeAndAfterFalse: id === 'gain-and-loss', actualFarsightEvent: id === 'farsight' || id === 'gain-and-loss' };
        await save(cache, row); cases.push(row);
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases, missingParentAndForgedBindingRejected: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const cache = id + '/successor.json';
      try { cases.push(await read(output + cache)); continue; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        for (let step = 0; step < 4; step++) {
          const current = await checkpoint(branch);
          const state = current.envelope.state;
          if (!state.pendingOfficialHiddenLossReaction) break;
          const use = id !== 'move-pass' && state.activeSideKey === 'player1';
          await invoke(branch, credentials, state.activeSideKey, 'reaction-' + current.stateRevision,
            row => row.actionType === (use ? 'resolve_reaction_family_ability' : 'pass_reaction_family_window'),
            () => use ? { paymentCardInstanceIds: [] } : {});
        }
        let state = (await checkpoint(branch)).envelope.state;
        assert.equal(state.pendingOfficialHiddenLossReaction, undefined);
        assert.equal(state.pendingOfficialReactionWindow, undefined);
        assert.equal(state.officialHiddenLossReactionHistory.length, 1);
        assert.equal(state.activeSideKey, id === 'farsight' ? 'player2' : 'player1');
        assert.equal(modifiers(state).speedModifier, id === 'move-pass' ? 0 : 2);
        assert.equal(modifiers(state).criticalHit, id === 'move-pass' ? 0 : 2);
        assert.equal(modifiers(state, 'close_combat').criticalHit, id === 'move-pass' ? 0 : 2);
        assert.equal(faction(state, 'player1').readiness, id === 'move-pass' ? 'ready' : 'exhausted');
        const prefixRef = await save(id + '/after-reaction.json', { state, actualNativeReactionResult: true });
        if (id !== 'move-pass') {
          for (const attackKind of ['ranged', 'close_combat']) {
            const consumed = structuredClone(state);
            assert.equal(consumeOfficialCharacteristicStatusFirstWeaponEffectsV1(consumed, 'watchers1', attackKind).length, 1);
            assert.equal(modifiers(consumed).criticalHit, 0);
            assert.equal(modifiers(consumed, 'close_combat').criticalHit, 0);
            assert.equal(modifiers(consumed).speedModifier, 2);
          }
        }
        await finish(branch, credentials, id === 'farsight' ? 'player2' : 'player1', id === 'farsight' ? 'watchers2' : 'watchers1');
        const current = await checkpoint(branch);
        state = current.envelope.state;
        const cleaned = branch.runtime.lifecycle(state, { eventKind: 'cleanup_and_refresh' }).state;
        assert.equal(modifiers(cleaned).speedModifier, 0); assert.equal(modifiers(cleaned).criticalHit, 0);
        await save(id + '/cleanup-product-state.json', { state: cleaned, actualProductCallback: true, fullNativeMatchNotTested: true });
        const row = { id, revision: current.stateRevision, nextSide: state.activeSideKey, prefixRef,
          speedModifier: modifiers(state).speedModifier, firstWeaponCriticalHit: modifiers(state).criticalHit,
          bothWeaponKindsShareOneUse: id !== 'move-pass', cleanupProductCallback: true };
        await save(cache, row); cases.push(row);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', { cases, firstWeaponConsumerControl: 'pure_product_from_actual_Native_buff_state' });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try { cases.push(await replay(branch)); } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed),
  failures: result.failures.map(row => ({ step: row.step, message: row.message.slice(0, 1200) })) }));
if (result.status !== 'passed') process.exitCode = 1;

function poolParameters(domain) {
  const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
  return Object.fromEntries(schema.required.map(field => {
    const spec = schema[field];
    return [field, Object.hasOwn(spec, 'const') ? spec.const : spec.items ? spec.items.enum.slice(0, spec.maxItems) : spec.enum[0]];
  }));
}
if (result.status === 'passed' && process.argv.includes('--inspect-run')) {
  const product = await openProduct();
  try {
    const branch = await product.branch('run');
    try {
      const current = await checkpoint(branch);
      const state = current.envelope.state;
      const domain = branch.runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'run' && row.pieceId === 'watchers1');
      const ref = await save('run/source-speed-budget-red.json', { modifiers: modifiers(state), domain,
        revision: current.stateRevision, observedBeforeSpatialCharacteristicSpeedFix: true, modelCalls: 0 });
      console.log(JSON.stringify({ diagnosticRef: ref, domain: domain.sourceDomain.constraints, speedModifier: modifiers(state).speedModifier }));
    } finally { branch.close(); }
  } finally { product.close(); }
}
async function collectPoolCheckpoints(branch) {
  for (const file of (await fs.readdir(branch.folder)).filter(name => /^(shot|fight)-(pool|casualty|steps).*checkpoint\.json$/.test(name))) {
    const saved = await read(output + branch.id + '/' + file);
    await save(branch.id + '/checkpoint-r' + saved.envelope.stateRevision + '.json', saved);
  }
}
if (result.status === 'passed' && process.argv.includes('--consumers')) {
  const consumers = await runProductBoundaryCheck({ directory: path.join(directory, 'consumers-current'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'move-use/checkpoint-r5.json',
    contractVersion: 'T28-W3-07-nerazim-actual-run-ranged-melee-consumers-v2',
  }, steps: [
    { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
      for (const id of ['run-current', 'shoot-current', 'melee-current']) {
        try { await fs.access(path.join(directory, id, 'authority.json')); continue; }
        catch (error) { if (error.code !== 'ENOENT') throw error; }
        const sourceRef = output + 'move-use/checkpoint-r5.json';
        const state = structuredClone((await read(sourceRef)).envelope.state);
        state.officialCharacteristicConsumerPolicy = structuredClone(OFFICIAL_CHARACTERISTIC_CONSUMER_POLICY_V1);
        state.phase = id === 'melee-current' ? 'combat' : 'assault'; state.activeSideKey = 'player1';
        state.phaseFirstActorByRound['1:' + state.phase] = { round: 1, phase: state.phase, chosenFirstActorSideKey: 'player1' };
        delete state.selectedRosterActivationWindow;
        if (id === 'melee-current') piece(state, 'watchers2').models.forEach((model, index) => {
          model.xInches = 24.5 + index % 2 * 1.675;
        });
        await registerScene(context, id, { state: refreshOfficialReleaseRosterDerivedStateV2({ context, state }), sourceRef,
          declaredPhase: state.phase, declaredEnemyCombatPositions: id === 'melee-current', actualNativeMightPreserved: true });
      }
      const ref = await save('consumers-current/compile.json', { actualNativeBuffSource: true,
        declaredPhaseBoundaries: ['assault', 'combat'], meleeEnemyPositionIsDeclared: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'consume', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ['run-current', 'shoot-current', 'melee-current']) {
        const cache = id + '/consumer-result.json';
        try { cases.push(await read(output + cache)); continue; }
        catch (error) { if (error.code !== 'ENOENT') throw error; }
        const branch = await product.branch(id);
        try {
          const credentials = await branch.native.create(roomId(id), branch.authority); await checkpoint(branch);
          const initial = (await read(output + id + '/checkpoint-r0.json')).envelope.state;
          assert.equal(branch.runtime.descriptor.runtimeVersion, '3.42.0');
          assert.equal(modifiers(initial, id === 'melee-current' ? 'close_combat' : 'ranged').criticalHit, 2);
          let attackEvidence = null;
          if (id === 'run-current') {
            const actor = piece(initial, 'watchers1');
            const point = model => ({ modelId: model.id, xMilliInches: Math.round(model.xInches * 1000) - 6000,
              yMilliInches: Math.round(model.yInches * 1000), elevation: 'ground', supportTerrainIds: [] });
            const { modelId, ...leading } = point(actor.models[0]);
            const parameters = { leadingModelId: modelId, path: [leading], placements: actor.models.slice(1).map(point) };
            const domain = branch.runtime.enumerate(initial).parameterDomains.find(row => row.actionType === 'run' && row.pieceId === actor.id);
            assert.ok(domain);
            const query = branch.runtime.instantiate(initial, domain, parameters);
            const passState = structuredClone((await read(output + 'move-pass/checkpoint-r5.json')).envelope.state);
            passState.phase = 'assault'; passState.activeSideKey = 'player1';
            passState.phaseFirstActorByRound['1:assault'] = { round: 1, phase: 'assault', chosenFirstActorSideKey: 'player1' };
            delete passState.selectedRosterActivationWindow;
            const without = runtimeFor(branch.context, passState);
            const plainDomain = without.enumerate(passState).parameterDomains.find(row => row.actionType === 'run' && row.pieceId === actor.id);
            assert.throws(() => without.instantiate(passState, plainDomain, parameters), /RANGE|DISTANCE|BUDGET|SPEED/);
            const committed = await invoke(branch, credentials, 'player1', 'run-six',
              row => row.actionType === 'run' && row.pieceId === actor.id, () => parameters);
            assert.deepEqual(committed.preview.core.action, query.action);
            attackEvidence = { runDistanceInches: 6, actualUnbuffedPassStateRejectsSamePlan: true };
          } else if (id === 'shoot-current') {
            const batch = await commitWave3RangedBatchV1({ directory: branch.folder, native: branch.native, runtime: branch.runtime,
              roomId: roomId(id), credentials, attackerSideKey: 'player1', attackerPieceId: 'watchers1', targetPieceId: 'watchers2',
              weaponName: 'Glaive Cannon', operationKey: 'shot', selectPoolParameters: poolParameters });
            attackEvidence = { event: batch.event, action: batch.query.result.action, queryEqualsNativePreview: true };
          } else {
            const domain = branch.runtime.enumerate(initial).parameterDomains.find(row => row.actionType === 'fight' && row.pieceId === 'watchers1');
            assert.ok(domain);
            const parameters = { closeRanksMode: 'decline',
              allocations: [{ targetUnitId: 'watchers2', dice: domain.sourceDomain.constraints.declineCloseRanksAttackDice }],
              surgeTargetUnitId: null, criticalTargetUnitId: 'watchers2' };
            const query = branch.runtime.instantiate(initial, domain, parameters);
            const committed = await invoke(branch, credentials, 'player1', 'fight',
              row => row.domainId === domain.domainId, () => parameters);
            assert.deepEqual(committed.preview.core.action, query.action);
            await completeWave3MeleePoolsV1({ directory: branch.folder, native: branch.native, runtime: branch.runtime,
              roomId: roomId(id), credentials, operationPrefix: 'fight-steps', selectPoolParameters: poolParameters });
            const state = (await checkpoint(branch)).envelope.state;
            attackEvidence = { action: query.action, events: state.log.flatMap(row => row.events || []), queryEqualsNativePreview: true };
          }
          await checkpoint(branch); await collectPoolCheckpoints(branch);
          const after = (await checkpoint(branch)).envelope.state;
          assert.equal(modifiers(after).criticalHit, id === 'run-current' ? 2 : 0);
          assert.equal(modifiers(after, 'close_combat').criticalHit, id === 'run-current' ? 2 : 0);
          assert.equal(modifiers(after).speedModifier, 2);
          const evidenceRef = await save(id + '/actual-consumption.json', attackEvidence);
          const row = { id, evidenceRef, firstWeaponRetainedAfterMovement: id === 'run-current',
            firstWeaponConsumedAfterAttack: id !== 'run-current', speedRemains: 2 };
          await save(cache, row); cases.push(row);
        } finally { branch.close(); }
      }
      const ref = await save('consumers-current/consume.json', { cases });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'successor', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ['run-current', 'shoot-current', 'melee-current']) {
        const branch = await product.branch(id);
        try {
          const credentials = await branch.native.create(roomId(id), branch.authority);
          await finish(branch, credentials, 'player1', 'watchers1');
          const current = await checkpoint(branch);
          assert.equal(current.envelope.state.activeSideKey, 'player2');
          cases.push({ id, revision: current.stateRevision, nextSide: 'player2' });
        } finally { branch.close(); }
      }
      const ref = await save('consumers-current/successor.json', { cases });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ['run-current', 'shoot-current', 'melee-current']) {
        const branch = await product.branch(id);
        try { cases.push(await replay(branch)); } finally { branch.close(); }
      }
      const ref = await save('consumers-current/cold-recovery.json', { cases, modelCalls: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ consumerStatus: consumers.status, failures: consumers.failures }));
  if (consumers.status !== 'passed') process.exitCode = 1;
}

if (result.status === 'passed' && process.argv.includes('--legacy-control')) {
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'cold-recovery.json',
    contractVersion: 'T28-W3-07-hidden-loss-source-old-close-ranks-and-place-controls-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    const own = await product.branch('gain-and-loss');
    try { cases.push({ ...(await replay(own)), scope: 'affected_pre_action_buff_prefix' }); }
    finally { own.close(); }
    for (const spec of [
      { folder: 'psionic-round-end-reactions', id: 'use', room: 'wave2-psionic-round-end-reactions-use',
        release: 'wave3-psionic-round-end-reactions-use-v1', version: '3.40.0', options: { definitionIds: [pathId], includeMelee: true } },
      { folder: 'close-ranks-displacement', id: '', room: 'wave2-close-ranks-displacement',
        release: 'wave3-close-ranks-displacement-v1', version: '3.38.0', options: { definitionIds: [pathId], includeMelee: true } },
    ]) {
      const cache = 'legacy-control/' + spec.folder + '.json';
      try { cases.push(await read(output + cache)); continue; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      const registryProduct = registry(path.join(root, parent, spec.folder));
      try {
        const prefix = parent + spec.folder + '/' + (spec.id ? spec.id + '/' : '');
        const context = await registryProduct.resolver.resolve({ releaseId: spec.release, purpose: 'area_ability_component' });
        const authority = await read(prefix + 'authority.json');
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: structuredClone(authority.state), ...spec.options });
        assert.deepEqual(runtime.descriptor, await read(prefix + 'runtime.json'));
        assert.equal(runtime.descriptor.runtimeVersion, spec.version);
        const native = openWave3EngineeringRoomV1({ directory: path.join(root, prefix), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const before = await native.store.loadRoom(spec.room);
          await native.restoreDependencies(spec.room, authority);
          const bundle = await native.store.loadReplayBundle(spec.room);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const files = (await fs.readdir(path.join(root, prefix))).filter(name => /^checkpoint-r\d+\.json$/.test(name));
          for (const file of files) {
            const expected = (await read(prefix + file)).envelope;
            const actual = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
            assert.equal(actual.ok, true, JSON.stringify(actual)); assert.deepEqual(actual.envelope, expected);
          }
          assert.deepEqual(await native.store.loadRoom(spec.room), before);
          const row = { room: spec.room, version: spec.version, receipts: receipts.length, checkpoints: files.length,
            descriptorExact: true, allEnvelopesExact: true, originalRoomUnchanged: true };
          await save(cache, row); cases.push(row);
        } finally { native.close(); }
      } finally { registryProduct.close(); }
    }
    const ref = await save('legacy-control.json', { cases, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ legacyStatus: legacy.status, failures: legacy.failures }));
  if (legacy.status !== 'passed') process.exitCode = 1;
}

if (result.status === 'passed' && process.argv.includes('--current-entry')) {
  const currentEntry = await runProductBoundaryCheck({ directory: path.join(directory, 'current-entry'), identity: {
    factoryModule: 'packages/product-composition/official-release-roster-state-v2.mjs',
    factoryExport: 'createOfficialReleaseRosterStateV2', sourceRef: output + 'read.json',
    contractVersion: 'T28-W3-07-nerazim-current-policy-fresh-roster-native-v1',
  }, steps: [
    { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
      const scene = await makeScene(context, true);
      assert.equal(runtimeFor(context, scene.state).descriptor.runtimeVersion, '3.42.0');
      const invalid = structuredClone(scene.state);
      invalid.officialCharacteristicConsumerPolicy.version = 'wrong';
      assert.throws(() => runtimeFor(context, invalid), /CHARACTERISTIC_CONSUMER_POLICY_INVALID/);
      await registerScene(context, 'current-trigger', scene);
      const ref = await save('current-entry/compile.json', { actualRosterOptIn: true, invalidPolicyRejected: true, version: '3.42.0' });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'consume', repairRef, openProduct, check: async product => {
      const branch = await product.branch('current-trigger');
      try {
        const credentials = await branch.native.create(roomId(branch.id), branch.authority); await checkpoint(branch);
        await pathOfShadows(branch, credentials);
        await move(branch, credentials);
        const state = (await checkpoint(branch)).envelope.state;
        assert.equal(state.pendingOfficialHiddenLossReaction.stage, 'reaction');
        assert.equal(state.pendingOfficialReactionWindow.triggerKind, 'hidden_lost');
        const ref = await save('current-entry/consume.json', { revision: 2, actualPathMoveTrigger: true });
        return { evidenceRef: ref, checkpointRef: output + 'current-trigger/checkpoint-r2.json' };
      } finally { branch.close(); }
    } },
    { name: 'successor', repairRef, openProduct, check: async product => {
      const branch = await product.branch('current-trigger');
      try {
        const credentials = await branch.native.create(roomId(branch.id), branch.authority);
        for (let step = 0; step < 4; step++) {
          const current = await checkpoint(branch);
          if (!current.envelope.state.pendingOfficialHiddenLossReaction) break;
          const side = current.envelope.state.activeSideKey;
          await invoke(branch, credentials, side, 'reaction-' + current.stateRevision,
            row => row.actionType === (side === 'player1' ? 'resolve_reaction_family_ability' : 'pass_reaction_family_window'),
            () => side === 'player1' ? { paymentCardInstanceIds: [] } : {});
        }
        await finish(branch, credentials, 'player1', 'watchers1');
        const current = await checkpoint(branch);
        assert.equal(current.envelope.state.pendingOfficialHiddenLossReaction, undefined);
        assert.equal(current.envelope.state.activeSideKey, 'player2');
        assert.equal(modifiers(current.envelope.state).speedModifier, 2);
        assert.equal(modifiers(current.envelope.state).criticalHit, 2);
        const ref = await save('current-entry/successor.json', { revision: current.stateRevision,
          newPolicyFreshTriggerPassed: true, nextSide: 'player2', sourcePaymentAndReactionOnce: true });
        return { evidenceRef: ref, checkpointRef: output + 'current-trigger/checkpoint-r' + current.stateRevision + '.json' };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const branch = await product.branch('current-trigger');
      try {
        const ref = await save('current-entry/cold-recovery.json', await replay(branch));
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { branch.close(); }
    } },
  ] });
  console.log(JSON.stringify({ currentEntryStatus: currentEntry.status, failures: currentEntry.failures }));
  if (currentEntry.status !== 'passed') process.exitCode = 1;
}
