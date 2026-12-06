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
import { projectOfficialCharacteristicStatusFamilyModifiersV1 }
  from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { openOfficialSelectedRosterSpecialAbilityWindowV1 } from '../packages/product-composition/official-selected-roster-ability-runtime-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'zeratul-after-action-hidden/';
const directory = path.join(root, output);
const passiveId = 'unit:zeratul/one-with-the-shadows-any-phase@1';
const strikeId = 'unit:zeratul/shadow-strike-combat-phase@1';
const bladeId = 'unit:zeratul/master-warp-blade-combat-phase@1';
const mightId = 'card:nerazim/might-of-the-nerazim-any@1';
const ids = ['move', 'finish-before-action', 'combat', 'farsight-use', 'farsight-pass'];
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-zeratul-after-action-' + id;
const releaseId = id => 'wave3-zeratul-after-action-' + id + '-v1';
const actor = (state, id = 'zeratul1') => state.pieces.find(piece => piece.id === id);
const hidden = piece => piece.statuses.some(status => (status.statusName || status) === 'hidden');
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
  definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeMelee: true, includeHits: true });
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n'); return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'nerazim-darkness-cleanup'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-nerazim-darkness-cleanup-darkness-clear-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
async function makeScene(context, id) {
  const sourceRef = parent + 'nerazim-darkness-cleanup/darkness-clear/checkpoint-r0.json';
  const prior = (await read(sourceRef)).envelope.state;
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
      tacticalCardRecordKeys: ['tactical_cards:robotics_facility','tactical_cards:gateway'],
      units: [{ unitInstanceId: 'zeratul1', recordKey: 'army_units:zeratul', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'stalker1', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
      tacticalCardRecordKeys: ['tactical_cards:robotics_facility'],
      units: [{ unitInstanceId: 'watchers2', recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'stalker2', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] },
  };
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [passiveId, strikeId], meleeWeaponDefinitionIds: [bladeId], canonicalResourceTypes: true,
    reactionDefinitionIds: [mightId], includeMelee: true, includeCharacteristicConsumers: true,
    includeHiddenExpiryCleanup: true, includeActionPerformedStatusLifecycle: true, includePsionicTransfer: true });
  const phase = id === 'combat' ? 'combat' : 'movement';
  const first = id.startsWith('farsight') ? 'player2' : 'player1';
  const frameFields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry',
    'officialStatusStayInPlayDataBundle'];
  let state = { ...Object.fromEntries(frameFields.filter(key => prior[key] !== undefined).map(key => [key, structuredClone(prior[key])])),
    ...setup.state,
    phase, round: 1, activeSideKey: first, firstPlayerSideKey: first, log: [],
    phaseFirstActorByRound: { ['1:' + phase]: { round: 1, phase, chosenFirstActorSideKey: first } } };
  state.board.tokens = []; state.pendingPsionicTransferEffects = [];
  delete state.selectedRosterActivationWindow;
  const positions = id === 'combat' ? {
    zeratul1: [[32,12]], stalker1: [[45,26]], stalker2: [[8,26]],
    watchers2: [[33.993,12.805],[33.993,11.195],[32.874,13.964],[32.874,10.036]],
  } : { zeratul1: [[43,12]], stalker1: [[45,26]], stalker2: [[8,26]],
    watchers2: [[30,12],[31.675,12],[30,13.675],[28.325,12]] };
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, i) => Object.assign(model, { isOnField: true,
      xInches: positions[piece.id][i][0], yInches: positions[piece.id][i][1] }));
  }
  if (id === 'finish-before-action') openOfficialSelectedRosterSpecialAbilityWindowV1(state, 'player1', 'zeratul1', 'movement');
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, sourceRef, candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide };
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
      scenario: { ...scope, budget: 2000, fullRosterSpend: false, fullMatch: false,
        phaseAndPositionsDeclared: true, frozenBoardPreserved: true, modelCalls: 0 } }));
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
    return { id, context, authority, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });return current;
}
async function invoke(branch, credentials, key, select, parameters, kind = 'parameterized') {
  const current = await checkpoint(branch);
  const side = current.envelope.state.activeSideKey;
  const result = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[side], operationKey: key,
    select, parameters, kind });
  await checkpoint(branch); return result;
}
async function settle(branch, credentials, type) {
  for (let step = 0; step < 32; step++) {
    const current = await checkpoint(branch);
    const state = current.envelope.state;
    const pending = type === 'hits' ? state.pendingOfficialAutomaticHits || state.pendingOfficialHitsPoolChoice
      : branch.runtime.meleeChoices?.hasPending(state) || state.pendingAction;
    if (!pending) return current;
    const menu = branch.runtime.enumerate(state);
    if (menu.parameterDomains.length) {
      const domain = menu.parameterDomains[0];
      const sourceSchema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
      const field = sourceSchema.required[0];
      const value = sourceSchema[field] || sourceSchema.properties?.[field];
      const selected = value.items ? [] : value.enum[0];
      await invoke(branch, credentials, type + '-r' + current.stateRevision, row => row.domainId === domain.domainId,
        () => ({ [field]: selected }));
    } else {
      assert.equal(menu.candidates.length, 1);
      await invoke(branch, credentials, type + '-r' + current.stateRevision, () => true, null, 'finite');
    }
  }
  assert.fail('saved Native pool sequence did not settle');
}
async function replay(branch) {
  await branch.native.restoreDependencies(roomId(branch.id), branch.authority);
  const before = await branch.native.store.loadRoom(roomId(branch.id));
  const bundle = await branch.native.store.loadReplayBundle(roomId(branch.id));
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  for (let revision = 0; revision <= before.stateRevision; revision++) {
    const expected = (await read(output + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
    const result = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
    assert.equal(result.ok, true, JSON.stringify(result));assert.deepEqual(result.envelope, expected);
  }
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
  return { id: branch.id, receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true };
}
await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'nerazim-darkness-cleanup/scope.json',
  contractVersion: 'T28-W3-07-zeratul-completed-action-hidden-shared-hook-v1',
}, steps: [
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    for (const id of ids) {
      const scene = await makeScene(context, id);
      const runtime = runtimeFor(context, scene.state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.46.0');
      const projection = runtime.query(scene.state, { queryKind: 'characteristic_status_projection', pieceId: 'zeratul1' });
      await registerScene(context, id, scene);
      await save(id + '/initial-projection.json', projection);
    }
    const ref = await save('compile.json', { actualRosterAndSource: true, passiveId, ordinaryActionCompletionShared: true, ids });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      if (id === 'finish-before-action') {
        const context = await sourceProduct();
        await registerScene(context, id, await makeScene(context, id));
      }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        await checkpoint(branch);
        if (id.startsWith('farsight')) {
          await invoke(branch, credentials, 'shade', row => row.sourceRuntimeKind === 'psionic_transfer' && row.pieceId === 'watchers2',
            () => ({ coordinate: { xMilliInches: 35000, yMilliInches: 12000 }, paymentCardInstanceIds: ['player2-tactical-1'] }));
          await invoke(branch, credentials, 'finish-watcher', row => row.actionType === 'finish_activation' && row.pieceId === 'watchers2', () => ({}));
        }
        if (id === 'finish-before-action') {
          await invoke(branch, credentials, 'no-action-finish', row => row.actionType === 'finish_activation' && row.pieceId === 'zeratul1', () => ({}));
          const state = (await checkpoint(branch)).envelope.state;
          assert.equal(hidden(actor(state)), false);assert.equal(state.characteristicAfterActionPassiveHistory, undefined);
        } else if (id === 'combat') {
          const state = (await checkpoint(branch)).envelope.state;
          const domain = branch.runtime.enumerate(state).parameterDomains.find(row => row.abilityName === 'Shadow Strike');
          assert.ok(domain);
          await invoke(branch, credentials, 'shadow-strike', row => row.domainId === domain.domainId,
            () => ({ activeUnitId: 'zeratul1', paymentCardInstanceIds: ['player1-tactical-1'] }));
          const final = await settle(branch, credentials, 'hits');
          assert.equal(hidden(actor(final.envelope.state)), false);
          assert.equal(final.envelope.state.characteristicAfterActionPassiveHistory, undefined);
          await save(id + '/after-special-ability.json', { envelope: final.envelope });
        } else {
          const x = id === 'move' ? 45000 : 41000;
          await invoke(branch, credentials, 'move', row => row.actionType === 'move' && row.pieceId === 'zeratul1',
            () => ({ leadingModelId: 'zeratul1-model-1', path: [{ xMilliInches: x, yMilliInches: 12000 }], placements: [] }));
          const state = (await checkpoint(branch)).envelope.state;
          assert.equal(state.characteristicAfterActionPassiveHistory.length, 1);
          assert.equal(hidden(actor(state)), id === 'move');
          if (id.startsWith('farsight')) assert.equal(state.pendingOfficialReactionWindow.triggerKind, 'hidden_lost');
        }
        cases.push({ id, revision: (await checkpoint(branch)).stateRevision });
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', cases);return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        if (id === 'combat') {
          const state = (await checkpoint(branch)).envelope.state;
          const domain = branch.runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'fight' && row.pieceId === 'zeratul1');
          assert.ok(domain);
          const parameters = { closeRanksMode: 'decline', allocations: [{ targetUnitId: 'watchers2', dice: 4 }],
            ...(domain.sourceDomain.parameterSchema.required.includes('surgeTargetUnitId') ? { surgeTargetUnitId: 'watchers2' } : {}) };
          await invoke(branch, credentials, 'master-warp-blade', row => row.domainId === domain.domainId, () => parameters);
          const first = await checkpoint(branch);
          assert.equal(hidden(actor(first.envelope.state)), false);
          const final = await settle(branch, credentials, 'melee');
          assert.equal(hidden(actor(final.envelope.state)), true);
          assert.equal(final.envelope.state.characteristicAfterActionPassiveHistory.length, 1);
        }
        if (id.startsWith('farsight')) {
          for (let step = 0; step < 4; step++) {
            const current = await checkpoint(branch);
            if (!current.envelope.state.pendingOfficialReactionWindow) break;
            const use = id === 'farsight-use' && current.envelope.state.activeSideKey === 'player1';
            await invoke(branch, credentials, 'reaction-r' + current.stateRevision,
              row => row.actionType === (use ? 'resolve_reaction_family_ability' : 'pass_reaction_family_window'),
              () => use ? { paymentCardInstanceIds: [] } : {});
          }
          const state = (await checkpoint(branch)).envelope.state;
          assert.equal(state.pendingOfficialHiddenLossReaction, undefined);
          assert.equal(state.officialHiddenLossReactionHistory.length, 1);
          assert.equal(hidden(actor(state)), false);
          const modifiers = projectOfficialCharacteristicStatusFamilyModifiersV1(state.officialCharacteristicStatusFamilySourceBundle,
            state, { pieceId: 'zeratul1', context: { attackKind: 'close_combat', weaponName: 'Master Warp Blade' } });
          assert.equal(modifiers.speedModifier, id === 'farsight-use' ? 2 : 0);
        }
        if (id !== 'finish-before-action') {
          await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation' && row.pieceId === 'zeratul1', () => ({}));
        }
        const final = await checkpoint(branch);
        const state = final.envelope.state;
        const history = state.characteristicAfterActionPassiveHistory || [];
        assert.equal(history.length, id === 'finish-before-action' ? 0 : 1);
        assert.equal(state.selectedRosterActivationWindow, undefined);
        const events = state.log.flatMap(row => row.events || []);
        cases.push({ id, revision: final.stateRevision, hidden: hidden(actor(state)), passiveCompletions: history,
          specialHits: events.filter(row => row.type === 'automatic_hits_damage'), meleeAttacks: events.filter(row => row.type === 'close_combat_attack') });
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', cases);return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) { const branch = await product.branch(id);try { cases.push(await replay(branch)); } finally { branch.close(); } }
    const ref = await save('cold-recovery.json', cases);return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ gate: 'verification', status: result.status, failures: result.failures.map(row => ({ step: row.step, kind: row.kind, message: row.message.slice(0,1200) })) }));
if (result.status !== 'passed') process.exitCode = 1;


if (process.exitCode !== 1 && process.argv.includes('--compatibility-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'compatibility-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'cold-recovery.json',
    contractVersion: 'T28-W3-07-after-action-hook-and-owned-hits-compatibility-v1',
  }, steps: [
    { name: 'consume', repairRef, openProduct: async () => ({ close() {} }), check: async () => {
      const { createOfficialAutomaticHitsRuntimeV1 } = await import('../packages/product-composition/official-automatic-hits-runtime-v1.mjs');
      const state = (await read(output + 'combat/authority.json')).state;
      const sourceBundle = state.officialCharacteristicStatusFamilySourceBundle;
      const original = structuredClone(state);
      assert.throws(() => createOfficialAutomaticHitsRuntimeV1({ sourceBundle, state }), /AUTOMATIC_HITS_REACTION_CONSUMER_REQUIRED/);
      const owned = createOfficialAutomaticHitsRuntimeV1({ sourceBundle, state, independentlyOwnedReactionTriggers: ['hidden_lost'] });
      assert.equal(owned.descriptor.runtimeVersion, '2.1.0');
      assert.deepEqual(owned.descriptor.independentlyOwnedReactionTriggers, ['hidden_lost']);
      assert.throws(() => createOfficialAutomaticHitsRuntimeV1({ sourceBundle, state,
        independentlyOwnedReactionTriggers: ['before_armour_roll'] }), /AUTOMATIC_HITS_INDEPENDENT_REACTION_OWNERS_INVALID/);
      assert.throws(() => createOfficialAutomaticHitsRuntimeV1({ sourceBundle, state,
        independentlyOwnedReactionTriggers: ['after_place'] }), /AUTOMATIC_HITS_REACTION_CONSUMER_REQUIRED/);
      const armourState = (await read(parent + 'hits-armour-reaction/first/authority.json')).state;
      const armourBefore = structuredClone(armourState);
      assert.throws(() => createOfficialAutomaticHitsRuntimeV1({ sourceBundle: armourState.officialCharacteristicStatusFamilySourceBundle,
        state: armourState, independentlyOwnedReactionTriggers: ['hidden_lost'] }), /AUTOMATIC_HITS_REACTION_CONSUMER_REQUIRED/);
      const armour = createOfficialAutomaticHitsRuntimeV1({ sourceBundle: armourState.officialCharacteristicStatusFamilySourceBundle,
        state: armourState, includeArmourReactions: true });
      assert.equal(armour.descriptor.runtimeVersion, '2.0.0');
      assert.deepEqual(state, original); assert.deepEqual(armourState, armourBefore);
      const saved = await save('consumer-ownership-control.json', { actualFrozenSourceBundles: true,
        missingOwnerRejected: true, wrongOwnerRejected: true, armourCannotBeDelegatedAsIndependent: true,
        missingArmourConsumerRejected: true, hiddenLossOwnedVersion: '2.1.0', oldArmourVersion: '2.0.0',
        originalStatesUnchanged: true, addedNativeTransitions: 0, modelCalls: 0 });
      return { evidenceRef: saved, checkpointRef: saved };
    } },
    { name: 'coldRecovery', repairRef, openProduct: async () => ({ close() {} }), check: async () => {
      const cases = await read(output + 'legacy-progress.json').catch(error => { if (error.code === 'ENOENT') return []; throw error; });
      for (const target of [
        { folder: 'nerazim-darkness-cleanup', local: 'darkness-clear/', room: 'wave2-nerazim-darkness-cleanup-darkness-clear',
          release: 'wave3-nerazim-darkness-cleanup-darkness-clear-v1', includeHits: false },
        { folder: 'nerazim-close-ranks-reactions', local: 'use/', room: 'wave2-nerazim-close-ranks-use',
          release: 'wave3-nerazim-close-ranks-use-v1', includeHits: false },
        { folder: 'hits-armour-reaction', local: 'first/', room: 'wave3-hits-armour-reaction-first',
          release: 'wave3-u83-c84-r50-hits-armour-reaction-first-v1', purpose: 'ability_component', includeHits: true, includeArmourReactions: true },
      ]) {
        if (cases.some(row => row.roomId === target.room)) continue;
        const product = registry(path.join(root, parent, target.folder));
        try {
          const context = await product.resolver.resolve({ releaseId: target.release, purpose: target.purpose || 'area_ability_component' });
          const base = parent + target.folder + '/' + target.local;
          const authority = await read(base + 'authority.json');
          const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: structuredClone(authority.state),
            definitionIds: authority.state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeMelee: true,
            includeHits: target.includeHits, includeArmourReactions: target.includeArmourReactions === true });
          assert.deepEqual(runtime.descriptor, await read(base + 'runtime.json'));
          const native = openWave3EngineeringRoomV1({ directory: path.join(root, base), filename: 'room.sqlite',
            rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
          try {
            await native.restoreDependencies(target.room, authority);
            const aggregate = await native.store.loadRoom(target.room);
            const bundle = await native.store.loadReplayBundle(target.room);
            const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
            const checkpointFiles = (await fs.readdir(path.join(root, base))).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
            assert.ok(checkpointFiles.length);
            for (const name of checkpointFiles) {
              const expected = (await read(base + name)).envelope;
              const replayed = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
              assert.equal(replayed.ok, true, JSON.stringify(replayed)); assert.deepEqual(replayed.envelope, expected);
            }
            assert.deepEqual(await native.store.loadRoom(target.room), aggregate);
            cases.push({ roomId: target.room, version: runtime.descriptor.runtimeVersion,
              receipts: receipts.length, checkpoints: checkpointFiles.length,
              allEnvelopesExact: true, originalRoomUnchanged: true });
            await save('legacy-progress.json', cases);
          } finally { native.close(); }
        } finally { product.close(); }
      }
      const saved = await save('legacy-control.json', cases); return { evidenceRef: saved, checkpointRef: saved };
    } },
  ] });
  console.log(JSON.stringify({ gate: 'compatibility-control', status: control.status,
    failures: control.failures.map(row => ({ step: row.step, kind: row.kind, message: row.message.slice(0,1200) })) }));
  if (control.status !== 'passed') process.exitCode = 1;
}


if (process.exitCode !== 1 && process.argv.includes('--projection-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'projection-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'move/authority.json',
    contractVersion: 'T28-W3-07-after-action-passive-public-query-consumer-v1',
  }, steps: [
    { name: 'consume', repairRef, openProduct, check: async product => {
      const branch = await product.branch('move');
      try {
        const state = branch.authority.state;
        const query = branch.runtime.query(state, { queryKind: 'characteristic_status_projection', pieceId: 'zeratul1' });
        const redFile = path.join(directory, 'projection-before.json');
        try { await fs.access(redFile); } catch (error) { if (error.code !== 'ENOENT') throw error; await save('projection-before.json', query); }
        assert.equal(query.result.gainsHiddenAfterCompletedAction, true);
        const other = branch.runtime.query(state, { queryKind: 'characteristic_status_projection', pieceId: 'stalker1' });
        assert.equal(Object.hasOwn(other.result, 'gainsHiddenAfterCompletedAction'), false);
        const saved = await save('projection-control.json', { passive: query, otherUnit: other, modelCalls: 0, addedNativeTransitions: 0 });
        return { evidenceRef: saved, checkpointRef: saved };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ids) { const branch = await product.branch(id);try { cases.push(await replay(branch)); } finally { branch.close(); } }
      const saved = await save('projection-cold-recovery.json', cases);return { evidenceRef: saved, checkpointRef: saved };
    } },
  ] });
  console.log(JSON.stringify({ gate: 'projection-control', status: control.status,
    failures: control.failures.map(row => ({ step: row.step, kind: row.kind, message: row.message.slice(0,1200) })) }));
  if (control.status !== 'passed') process.exitCode = 1;
}
