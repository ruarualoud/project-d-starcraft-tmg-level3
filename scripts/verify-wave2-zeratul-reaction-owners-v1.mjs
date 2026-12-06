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
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'zeratul-reaction-owners/';
const directory = path.join(root, output);
const ids = ['melee', 'hits', 'farsight'];
const visionId = 'unit:zeratul/prophetic-vision-any-phase@1';
const mightId = 'card:nerazim/might-of-the-nerazim-any@1';
const strikeId = 'unit:zeratul/shadow-strike-combat-phase@1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const roomId = id => 'wave2-zeratul-reaction-owners-' + id;
const releaseId = id => 'wave3-zeratul-reaction-owners-' + id + '-v1';
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'zeratul-prophetic-vision'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-zeratul-vision-source-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
    definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds,
    includeRanged: true, includeMelee: true, includeHits: true, includeTargetReactions: true,
    includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true });
}
async function sceneFor(context, id) {
  const sourceRef = parent + (id === 'farsight' ? 'zeratul-after-action-hidden/farsight-use/authority.json'
    : 'zeratul-prophetic-vision/' + (id === 'hits' ? 'melee-instant' : 'melee-use') + '-hidden-consumers/authority.json');
  const prior = await read(sourceRef);
  const candidatesBySide = prior.conditionalEngineeringScenario.candidatesBySide;
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [...new Set([...prior.state.officialCharacteristicStatusFamilySourceBundle.definitionIds, strikeId])],
    meleeWeaponDefinitionIds: ['unit:zeratul/master-warp-blade-combat-phase@1',
      'unit:nerazim_watchers__adept_/strike-combat-phase@1'], reactionDefinitionIds: [visionId, mightId],
    canonicalResourceTypes: true, includeMelee: true, includeCharacteristicConsumers: true,
    includeHiddenRangedAndEvade: true, ...(id === 'farsight' ? {
      includeActionPerformedStatusLifecycle: true, includePsionicTransfer: true } : {}) });
  const state = refreshOfficialReleaseRosterDerivedStateV2({ context, state: {
    ...structuredClone(prior.state), ...setup.state, pieces: structuredClone(prior.state.pieces),
    cardResources: structuredClone(prior.state.cardResources), log: [] } });
  return { state, sourceRef, candidatesBySide, phaseAndPositionsDeclared: true,
    budget: 2000, fullMatch: false, fullRosterSpend: false, modelCalls: 0 };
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
    return { id, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function invoke(branch, credentials, key, select, parameters, kind = 'parameterized', actingSideKey = null) {
  const current = await checkpoint(branch);
  await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[actingSideKey || current.envelope.state.activeSideKey],
    operationKey: key, select, parameters, kind });
  return checkpoint(branch);
}
async function settle(branch, credentials) {
  for (let index = 0; index < 40; index++) {
    const current = await checkpoint(branch); const state = current.envelope.state;
    if (!Object.keys(state).some(key => key.startsWith('pending') && key !== 'pendingPsionicTransferEffects' && state[key])) return current;
    const menu = branch.runtime.enumerate(state);
    if (state.pendingOfficialReactionWindow) {
      const window = state.pendingOfficialReactionWindow;
      const use = window.triggerKind === 'attack_target_selected' && state.activeSideKey === 'player2' && branch.id === 'melee'
        || window.triggerKind === 'hidden_lost' && state.activeSideKey === 'player1';
      const name = window.triggerKind === 'hidden_lost' ? 'Might Of The Nerazim' : 'Prophetic Vision';
      const domain = menu.parameterDomains.find(row => use
        ? row.actionType === 'resolve_reaction_family_ability' && row.sourceDomain.abilityName.toLowerCase() === name.toLowerCase()
        : row.actionType === 'pass_reaction_family_window');
      assert.ok(domain);
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, row => row.domainId === domain.domainId,
        () => use ? { paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.const } : {});
    } else if (menu.parameterDomains.length) {
      const domain = menu.parameterDomains[0]; const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
      const field = schema.required[0]; const spec = schema[field] || schema.properties?.[field];
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, row => row.domainId === domain.domainId,
        () => ({ [field]: spec.items ? [] : spec.enum[0] }));
    } else {
      assert.equal(menu.candidates.length, 1);
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, () => true, null, 'finite');
    }
  }
  assert.fail('bounded owned reaction continuation did not settle');
}

if (process.argv.includes('--capture-red')) {
  const context = await sourceProduct();
  const scene = await sceneFor(context, 'melee');
  assert.throws(() => runtimeFor(context, scene.state), /CHARACTERISTIC_TARGET_REACTION_NUMERIC_CONSUMER_REQUIRED/);
  const ref = await save('ownership-red.json', { failureKind: 'product',
    reason: 'Root target-reaction guard rejects independently owned hidden_lost and HITS consumers',
    actualReactionSource: scene.state.officialReactionFamilySourceBundle, sourceRef: scene.sourceRef,
    sourceUnchanged: true, modelCalls: 0, nativeTransitions: 0 });
  console.log(JSON.stringify({ redCaptured: ref }));
} else {
  const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'zeratul-prophetic-vision/successor.json',
    contractVersion: 'T28-W3-07-Vision-Might-HITS-independent-owners-v1',
  }, steps: [
    { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
      for (const id of ids) {
        const scene = await sceneFor(context, id); const runtime = runtimeFor(context, scene.state);
        assert.equal(runtime.descriptor.runtimeVersion, '3.50.0');
        assert.throws(() => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: scene.state,
          definitionIds: scene.state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeMelee: true, includeHits: true }),
        /FIXED_EVADE_TARGET_REACTION_CONSUMER_REQUIRED/);
        await registerScene(context, id, scene);
      }
      const ref = await save('compile.json', { ids, ownershipByActualConsumer: true, modelCalls: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'consume', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ids) {
        const branch = await product.branch(id);
        try {
          const credentials = await branch.native.create(roomId(id), branch.authority);
          await checkpoint(branch);
          if (id === 'farsight') {
            await invoke(branch, credentials, 'shade', row => row.pieceId === 'watchers2' && row.sourceRuntimeKind === 'psionic_transfer',
              () => ({ coordinate: { xMilliInches: 35000, yMilliInches: 12000 }, paymentCardInstanceIds: ['player2-tactical-1'] }), 'parameterized', 'player2');
            await invoke(branch, credentials, 'support-finish', row => row.pieceId === 'watchers2' && row.actionType === 'finish_activation',
              () => ({}), 'parameterized', 'player2');
            await invoke(branch, credentials, 'move', row => row.pieceId === 'zeratul1' && row.actionType === 'move',
              () => ({ leadingModelId: 'zeratul1-model-1', path: [{ xMilliInches: 41000, yMilliInches: 12000 }], placements: [] }),
              'parameterized', 'player1');
          } else if (id === 'hits') {
            await invoke(branch, credentials, 'shadow-strike', row => row.pieceId === 'zeratul1' && row.abilityName === 'Shadow Strike',
              domain => ({ activeUnitId: 'zeratul1', paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.enum[0] }), 'parameterized', 'player1');
          } else {
            await invoke(branch, credentials, 'fight', row => row.pieceId === 'watchers1' && row.actionType === 'fight',
              () => ({ closeRanksMode: 'decline', allocations: [{ targetUnitId: 'zeratul2', dice: 4 }] }), 'parameterized', 'player1');
          }
          cases.push({ id, revision: (await checkpoint(branch)).stateRevision });
        } finally { branch.close(); }
      }
      const ref = await save('consume.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'successor', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ids) {
        const prior = await read(output + id + '/result.json').catch(error => { if (error.code === 'ENOENT') return null; throw error; });
        if (prior) { cases.push(prior); continue; }
        const branch = await product.branch(id);
        try {
          const credentials = await branch.native.create(roomId(id), branch.authority);
          await settle(branch, credentials);
          if (id === 'hits') {
            const afterHits = await checkpoint(branch);
            assert.equal(afterHits.envelope.state.pendingOfficialAttackTargetReaction, undefined);
            await save('hits/after-hits.json', { revision: afterHits.stateRevision, state: afterHits.envelope.state });
          }
          const pieceId = id === 'melee' ? 'watchers1' : 'zeratul1';
          await invoke(branch, credentials, 'finish', row => row.pieceId === pieceId && row.actionType === 'finish_activation',
            () => ({}), 'parameterized', 'player1');
          const current = await checkpoint(branch); const state = current.envelope.state;
          const events = state.log.flatMap(row => row.events || []);
          const visions = (state.officialReactionResolutionHistory || []).flatMap(row => row.effects).filter(row => row.definitionId === visionId);
          const mights = (state.officialReactionResolutionHistory || []).flatMap(row => row.effects).filter(row => row.definitionId === mightId);
          assert.equal(visions.length, id === 'melee' ? 1 : 0);
          assert.equal(mights.length, id === 'farsight' ? 1 : 0);
          if (id === 'melee') assert.equal(events.find(row => row.type === 'close_combat_attack').stages.evadeThreshold, 4);
          assert.equal(state.pendingOfficialReactionWindow, undefined);
          const saved = { id, revision: current.stateRevision, visions, mights, events, modelCalls: 0,
            fullMatch: false, fullRosterSpend: false, sourceRef: branch.authority.conditionalEngineeringScenario.sourceRef };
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
  console.log(JSON.stringify({ gate: 'Zeratul-reaction-owners', status: result.status, failures: result.failures.length }));
  if (process.argv.includes('--legacy-control')) {
    const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
      factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
      factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'cold-recovery.json',
      contractVersion: 'T28-W3-07-independent-owners-preserve-3.49-and-3.46-v1',
    }, steps: [{ name: 'coldRecovery', repairRef, openProduct: sourceProduct, check: async () => {
      const cases = [];
      const specs = [
        { folder: 'zeratul-prophetic-vision', id: 'melee-use-hidden-consumers',
          room: 'wave2-zeratul-vision-melee-use-hidden-consumers', release: 'wave3-zeratul-vision-melee-use-hidden-consumers-v1',
          options: { includeRanged: true, includeMelee: true, includeTargetReactions: true,
            includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true } },
        { folder: 'zeratul-after-action-hidden', id: 'move', room: 'wave2-zeratul-after-action-move',
          release: 'wave3-zeratul-after-action-move-v1', options: { includeMelee: true, includeHits: true } },
      ];
      for (const spec of specs) {
        const prefix = parent + spec.folder + '/' + spec.id + '/';
        const authority = await read(prefix + 'authority.json');
        const product = registry(path.join(root, parent, spec.folder));
        let native;
        try {
          const context = await product.resolver.resolve({ releaseId: spec.release, purpose: 'area_ability_component' });
          const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state,
            definitionIds: authority.state.officialCharacteristicStatusFamilySourceBundle.definitionIds, ...spec.options });
          assert.deepEqual(runtime.descriptor, await read(prefix + 'runtime.json'));
          native = openWave3EngineeringRoomV1({ directory: path.join(root, prefix), filename: 'room.sqlite',
            rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
          const before = await native.store.loadRoom(spec.room);
          await native.restoreDependencies(spec.room, authority);
          const bundle = await native.store.loadReplayBundle(spec.room);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          for (let revision = 0; revision <= before.stateRevision; revision++) {
            const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
            assert.equal(replay.ok, true, JSON.stringify(replay));
            assert.deepEqual(replay.envelope, (await read(prefix + 'checkpoint-r' + revision + '.json')).envelope);
          }
          assert.deepEqual(await native.store.loadRoom(spec.room), before);
          cases.push({ room: spec.room, version: runtime.descriptor.runtimeVersion, receipts: receipts.length,
            checkpoints: before.stateRevision + 1, exact: true });
        } finally { native?.close(); product.close(); }
      }
      const ref = await save('legacy-control.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } }] });
    console.log(JSON.stringify({ gate: 'legacy-control', status: legacy.status, failures: legacy.failures.length }));
  }
}
