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
import { createOfficialAbilityEffectIrCatalogueV1 } from '../packages/source-data/official-ability-effect-ir-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'nerazim-darkness-cleanup/';
const directory = path.join(root, output);
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const darknessId = 'card:nerazim/darkness-descends-any@1';
const mightId = 'card:nerazim/might-of-the-nerazim-any@1';
const healId = 'card:twilight_council/veil-of-shadows-any@1';
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-nerazim-darkness-cleanup-' + id;
const releaseId = id => 'wave3-nerazim-darkness-cleanup-' + id + '-v1';
const actor = (state, id) => state.pieces.find(piece => piece.id === id);
const hidden = piece => piece.statuses.some(status => (status.statusName || status) === 'hidden');
const faction = state => state.cardResources.player1.find(card => card.officialCardRecordKey === 'tactical_cards:nerazim');
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
  definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeMelee: true });
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'nerazim-close-ranks-reactions'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-nerazim-close-ranks-source-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
async function makeScene(context, id) {
  const sourceRef = parent + 'nerazim-close-ranks-reactions/' + (id === 'darkness-clear' ? 'source/checkpoint-r0.json' : 'use/checkpoint-r7.json');
  const prior = (await read(sourceRef)).envelope.state;
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((sideKey, index) => [sideKey, {
    sideKey, scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
    tacticalCardRecordKeys: (index ? ['robotics_facility'] : ['robotics_facility', 'gateway', 'twilight_council']).map(key => 'tactical_cards:' + key),
    units: [{ unitInstanceId: 'watchers' + (index + 1), recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
      { unitInstanceId: 'stalker' + (index + 1), recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }],
  }]));
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [pathId, darknessId], reactionDefinitionIds: [mightId, healId], canonicalResourceTypes: true,
    includeMelee: true, includeActionPerformedStatusLifecycle: true, includeCharacteristicConsumers: true, includeHiddenExpiryCleanup: true,
    includePsionicTransfer: true, includePsionicTransferRoundEnd: true, includePsionicTransferRoundEndReactions: true,
    includePsionicTransferOutsideActivationReactions: true, includePsionicDisplacement: true, includePsionicCloseRanksDisplacement: true,
    includePsionicDisplacementMovementQueries: true, includePsionicCloseRanksReactions: true });
  let state = { ...structuredClone(prior), ...setup.state, pieces: structuredClone(prior.pieces), board: structuredClone(prior.board),
    cardResources: structuredClone(setup.state.cardResources) };
  for (const side of ['player1', 'player2']) for (const card of state.cardResources[side]) {
    const existing = prior.cardResources[side].find(row => row.officialCardRecordKey === card.officialCardRecordKey);
    if (existing) Object.assign(card, structuredClone(existing));
  }
  if (prior.pendingPsionicTransferEffects) state.pendingPsionicTransferEffects = structuredClone(prior.pendingPsionicTransferEffects);
  if (id === 'might') {
    state.firstPlayerSideKey = 'player2'; state.activeSideKey = 'player2';
    for (const player of Object.values(state.players)) { player.passedCombat = true; player.passedPhases = { ...(player.passedPhases || {}), combat: true }; }
  }
  if (id === 'darkness-clear') {
    const positions = [[43,14],[44.675,14],[43,15.675],[41.325,14]];
    actor(state, 'watchers1').models.forEach((model, i) => Object.assign(model, { xInches: positions[i][0], yInches: positions[i][1] }));
  }
  delete state.selectedRosterActivationWindow;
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
      scenario: { ...scope, budget: 2000, fullRosterSpend: false, fullMatch: false, frozenBoardPreserved: true,
        initialPositionsDeclared: true, mightCaseRoundEndDeclared: id === 'might', newModelCalls: 0 } }));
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
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function invoke(branch, credentials, key, select, parameters, kind = 'parameterized') {
  const current = await checkpoint(branch);
  const side = current.envelope.state.activeSideKey;
  const result = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[side], operationKey: key,
    select, parameters, kind });
  await checkpoint(branch); return result;
}
function cleanupInitial(state) {
  const next = structuredClone(state);
  next.phase = 'cleanup'; next.gameClock.phase = 'cleanup';
  next.activeSideKey = next.firstPlayerSideKey;
  delete next.selectedRosterActivationWindow;
  return next;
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
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'nerazim-close-ranks-reactions/scope.json',
  contractVersion: 'T28-W3-07-darkness-active-cleanup-before-refresh-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const catalogue = createOfficialAbilityEffectIrCatalogueV1({ dataset: context.dataset, identityCatalogue: context.resources.abilityIdentities });
    const source = catalogue.definitions.find(row => row.definitionId === darknessId);
    assert.equal(source.recordKey, 'tactical_cards:nerazim'); assert.equal(source.phase, 'movement');
    assert.equal(source.activationKind, 'active');
    const ref = await save('read.json', { definition: source, sourceCardIsUniqueFaction: context.dataset.recordsByKey['tactical_cards:nerazim'].payload.isUnique,
      policy: 'remove expiring HIDDEN before refreshing exhausted faction card', frozenDataOnly: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    for (const id of ['darkness-clear', 'might']) {
      const scene = await makeScene(context, id);
      const runtime = runtimeFor(context, scene.state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.45.0');
      assert.equal(scene.state.officialCharacteristicConsumerPolicy.version, '1.1.0');
      if (id === 'darkness-clear') {
        const menu = runtime.enumerate(scene.state);
        assert.ok(menu.parameterDomains.some(row => row.definitionId === darknessId && row.pieceId === 'watchers1'));
        assert.equal(menu.parameterDomains.some(row => row.definitionId === darknessId && row.pieceId === 'stalker1'), false);
        const assault = structuredClone(scene.state); assault.phase = 'assault';
        assert.equal(runtime.enumerate(assault).parameterDomains.some(row => row.definitionId === darknessId), false);
      }
      await registerScene(context, id, scene);
    }
    const ref = await save('compile.json', { sourceBound: true, biologicalOnly: true, movementOnly: true,
      currentReactionDisplacementRoundEndPoliciesEnabled: true }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const context = await sourceProduct();
    const rebuilt = await makeScene(context, 'darkness-clear');
    await registerScene(context, 'darkness-clear', rebuilt);
    const branch = await product.branch('darkness-clear');
    try {
      const credentials = await branch.native.create(roomId(branch.id), branch.authority);
      await checkpoint(branch);
      const initial = (await read(output + 'darkness-clear/checkpoint-r0.json')).envelope.state;
      const domain = branch.runtime.enumerate(initial).parameterDomains.find(row => row.definitionId === darknessId && row.pieceId === 'watchers1');
      const parameters = { activeUnitId: domain.sourceDomain.parameterSchema.activeUnitId.const, paymentCardInstanceIds: [] };
      const preview = branch.runtime.instantiate(initial, domain, parameters);
      const native = await invoke(branch, credentials, 'darkness-clear', row => row.definitionId === darknessId && row.pieceId === 'watchers1', () => parameters);
      assert.deepEqual(native.preview.core.action, preview.action);
      const granted = (await read(output + 'darkness-clear/checkpoint-r1.json')).envelope.state;
      assert.equal(hidden(actor(granted, 'watchers1')), true); assert.equal(faction(granted).readiness, 'exhausted');
      assert.equal(actor(granted, 'watchers1').statuses.find(row => row.statusName === 'hidden').expiresAt, 'cleanup_and_refresh');
      await invoke(branch, credentials, 'move', row => row.actionType === 'move' && row.pieceId === 'watchers1', () => ({
        leadingModelId: actor(initial, 'watchers1').models[0].id, path: [{ xMilliInches: 43000, yMilliInches: 10000 }],
        placements: [[44675,10000],[43000,11675],[41325,10000]].map((point, i) => ({ modelId: actor(initial, 'watchers1').models[i + 1].id,
          xMilliInches: point[0], yMilliInches: point[1] })) }));
      await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation' && row.pieceId === 'watchers1', () => ({}));
      const final = await checkpoint(branch);
      assert.equal(hidden(actor(final.envelope.state, 'watchers1')), true);
      assert.equal(faction(final.envelope.state).readiness, 'exhausted');
      assert.equal(final.envelope.state.characteristicStatusAbilityHistory.filter(row => row.definitionId === darknessId).length, 1);
      const ref = await save('consume.json', { darknessNativeUsedOnce: true, ordinaryMovePreservesRoundEndHidden: true,
        factionCardExhaustedUntilRefresh: true, finalRevision: final.stateRevision });return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    const branch = await product.branch('might');
    try {
      const credentials = await branch.native.create(roomId(branch.id), branch.authority);
      await checkpoint(branch);
      await invoke(branch, credentials, 'begin-end-round', () => true, null, 'finite');
      await invoke(branch, credentials, 'skip-shade', row => row.actionType === 'choose_psionic_transfer_round_end' && row.pieceId === 'watchers2', () => ({ choice: 'skip' }));
      await invoke(branch, credentials, 'complete-end-round', () => true, null, 'finite');
      const final = await checkpoint(branch);
      const state = cleanupInitial(final.envelope.state);
      const before = projectOfficialCharacteristicStatusFamilyModifiersV1(state.officialCharacteristicStatusFamilySourceBundle, state,
        { pieceId: 'watchers1', context: { attackKind: 'close_combat', weaponName: 'Strike' } });
      assert.equal(before.speedModifier, 2);
      await save('might/cleanup-input.json', { state });
      const result = branch.runtime.lifecycle(state, { eventKind: 'cleanup_and_refresh' });
      const after = projectOfficialCharacteristicStatusFamilyModifiersV1(result.state.officialCharacteristicStatusFamilySourceBundle, result.state,
        { pieceId: 'watchers1', context: { attackKind: 'close_combat', weaponName: 'Strike' } });
      assert.equal(after.speedModifier, 0); assert.equal(after.criticalHit, 0);
      assert.equal(result.state.board.tokens.some(token => token.tokenKind === 'shade'), false);
      assert.equal(result.state.officialHiddenLossReactionHistory.length, state.officialHiddenLossReactionHistory.length);
      await save('might/cleanup-result.json', result);
      cases.push({ id: 'might', actualMightSourceRetained: true, nativeRoundEndComplete: true, speedBefore: 2, speedAfter: 0,
        actualShadeRemovedByProductCleanup: true, addedHiddenLosses: 0 });
    } finally { branch.close(); }
    const dark = await product.branch('darkness-clear');
    try {
      const aggregate = await dark.native.store.loadRoom(roomId('darkness-clear'));
      const state = cleanupInitial(aggregate.envelope.state);
      const before = structuredClone(state);
      const atEndRound = dark.runtime.lifecycle(state, { eventKind: 'round_end' });
      assert.equal(hidden(actor(atEndRound.state, 'watchers1')), true);
      await save('darkness-clear/cleanup-input.json', { state: atEndRound.state });
      const result = dark.runtime.lifecycle(atEndRound.state, { eventKind: 'cleanup_and_refresh' });
      assert.equal(hidden(actor(result.state, 'watchers1')), false);
      assert.equal(faction(result.state).readiness, 'ready');
      assert.equal(result.state.pendingOfficialHiddenLossReaction, undefined);
      assert.equal(result.state.pendingOfficialReactionWindow, undefined);
      const loss = result.state.officialHiddenLossReactionHistory.at(-1);
      assert.equal(loss.pieceId, 'watchers1'); assert.equal(loss.activationId, null);
      assert.equal(loss.reason, 'no_legal_reaction_opportunity');
      assert.equal(result.state.officialHiddenLossReactionHistory.length, 1);
      const markerHash = actor(state, 'watchers1').statuses.find(row => row.statusName === 'hidden').statusEffectHash;
      assert.equal(result.state.board.effectMarkers.some(row => row.statusEffectHash === markerHash), false);
      assert.equal(result.state.characteristicStatusAbilityHistory.filter(row => row.definitionId === darknessId).length, 1);
      const repeated = dark.runtime.lifecycle(result.state, { eventKind: 'cleanup_and_refresh' });
      const facts = value => Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'log'));
      assert.deepEqual(facts(repeated.state), facts(result.state));
      assert.deepEqual(repeated.state.log.slice(0, result.state.log.length), result.state.log);
      const newLogs = repeated.state.log.slice(result.state.log.length);
      assert.equal(newLogs.length, 1);
      assert.deepEqual(newLogs[0].action, { actionType: 'ability_lifecycle', eventKind: 'cleanup_and_refresh' });
      assert.deepEqual(newLogs[0].events, [{ type: 'official_ability_lifecycle_applied', eventKind: 'cleanup_and_refresh',
        pieceId: null, trainingTruth: false }]);
      assert.deepEqual(state, before); assert.deepEqual(await dark.native.store.loadRoom(roomId('darkness-clear')), aggregate);
      await save('darkness-clear/cleanup-result.json', result);
      cases.push({ id: 'darkness-clear', retainedThroughRoundEndEffects: true, removedBeforeCardRefresh: true,
        sourceActuallyExhausted: true, mightNoLegalOpportunityRecordedOnce: true, factionReadyAfterCleanup: true,
        noRetroactiveReaction: true, repeatedCleanupFactsExact: true, repeatedCallbackAuditRecorded: true, originalNativeRoomUnchanged: true });
      const context = dark.context;
      const pathSource = (await read(parent + 'nerazim-close-ranks-reactions/source/checkpoint-r2.json')).envelope.state;
      const pathState = cleanupInitial({ ...structuredClone(pathSource),
        officialCharacteristicConsumerPolicy: structuredClone(state.officialCharacteristicConsumerPolicy),
        officialFaqReactionPolicy: structuredClone(state.officialFaqReactionPolicy) });
      const pathRuntime = runtimeFor(context, pathState);
      const pathResult = pathRuntime.lifecycle(pathState, { eventKind: 'cleanup_and_refresh' });
      assert.equal(hidden(actor(pathResult.state, 'watchers1')), true);
      assert.equal(pathResult.state.officialHiddenLossReactionHistory?.length || 0, 0);
      cases.push({ id: 'path-control', actualNativePathSource: true, untilActionHiddenRetained: true, addedHiddenLosses: 0 });
    } finally { dark.close(); }
    const ref = await save('successor.json', { cases, cleanupResultsAreProductCallbacks: true, addedCleanupNativeReceipts: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['darkness-clear', 'might']) {
      const branch = await product.branch(id);
      try {
        cases.push(await replay(branch));
        const stored = await read(output + id + '/cleanup-result.json');
        const initial = (await read(output + id + '/cleanup-input.json')).state;
        const restored = branch.runtime.lifecycle(initial, { eventKind: 'cleanup_and_refresh' });
        assert.deepEqual(restored, stored);
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases, cleanupCallbackColdReadExact: true });return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ gate: 'verification', status: result.status, failures: result.failures.map(row => ({ step: row.step, kind: row.kind, message: row.message.slice(0,1300) })) }));
if (result.status !== 'passed') process.exitCode = 1;

if (process.exitCode !== 1 && process.argv.includes('--legacy-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'nerazim-close-ranks-reactions/cold-recovery.json',
    contractVersion: 'T28-W3-07-cleanup-observation-preserves-prior-consumers-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: async () => ({ close() {} }), check: async () => {
    const cases = [];
    for (const target of [
      { folder: 'nerazim-close-ranks-reactions', local: 'use/', room: 'wave2-nerazim-close-ranks-use', release: 'wave3-nerazim-close-ranks-use-v1' },
      { folder: 'nerazim-reaction-composition', local: 'heal-first/', room: 'wave2-nerazim-reaction-composition-heal-first', release: 'wave3-nerazim-reaction-composition-heal-first-v1' },
    ]) {
      const product = registry(path.join(root, parent, target.folder));
      try {
        const context = await product.resolver.resolve({ releaseId: target.release, purpose: 'area_ability_component' });
        const base = parent + target.folder + '/' + target.local;
        const authority = await read(base + 'authority.json');
        const runtime = runtimeFor(context, structuredClone(authority.state));
        assert.deepEqual(runtime.descriptor, await read(base + 'runtime.json'));
        const native = openWave3EngineeringRoomV1({ directory: path.join(root, base), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          await native.restoreDependencies(target.room, authority);
          const before = await native.store.loadRoom(target.room);
          const bundle = await native.store.loadReplayBundle(target.room);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          for (let revision = 0; revision <= before.stateRevision; revision++) {
            const expected = (await read(base + 'checkpoint-r' + revision + '.json')).envelope;
            const actual = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
            assert.equal(actual.ok, true, JSON.stringify(actual)); assert.deepEqual(actual.envelope, expected);
          }
          assert.deepEqual(await native.store.loadRoom(target.room), before);
          cases.push({ roomId: target.room, version: runtime.descriptor.runtimeVersion, receipts: receipts.length,
            checkpoints: before.stateRevision + 1, allEnvelopesExact: true, originalRoomUnchanged: true });
        } finally { native.close(); }
      } finally { product.close(); }
    }
    const ref = await save('legacy-control.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ gate: 'legacy-control', status: control.status, failures: control.failures.length }));
}



if (process.exitCode !== 1 && process.argv.includes('--ordering-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'ordering-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'darkness-clear/cleanup-input.json',
    contractVersion: 'T28-W3-07-hidden-expiry-exhaustion-before-refresh-counterexample-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const branch = await product.branch('darkness-clear');
    try {
      const aggregate = await branch.native.store.loadRoom(roomId(branch.id));
      const state = (await read(output + 'darkness-clear/cleanup-input.json')).state;
      assert.equal(faction(state).readiness, 'exhausted');
      const { cleanupOfficialSelectedRosterAbilityEffectsV1 } = await import('../packages/product-composition/official-selected-roster-ability-runtime-v1.mjs');
      const incorrectlyRefreshed = cleanupOfficialSelectedRosterAbilityEffectsV1(state);
      assert.equal(faction(incorrectlyRefreshed).readiness, 'ready');
      const removal = branch.runtime.router.dispatch({ operation: 'lifecycle', state: incorrectlyRefreshed,
        request: { eventKind: 'cleanup_and_refresh' } });
      const wrongOrder = branch.runtime.hiddenLossReactions.afterTransition(incorrectlyRefreshed, removal,
        { actionType: 'characteristic_status_lifecycle', eventKind: 'cleanup_and_refresh',
          sideKey: state.firstPlayerSideKey, phase: state.phase });
      assert.equal(wrongOrder.state.pendingOfficialReactionWindow.triggerKind, 'hidden_lost');
      const menu = branch.runtime.enumerate(wrongOrder.state);
      assert.ok(menu.parameterDomains.some(row => row.definitionId === mightId));
      assert.throws(() => branch.runtime.lifecycle(incorrectlyRefreshed, { eventKind: 'cleanup_and_refresh' }),
        /CHARACTERISTIC_CLEANUP_HIDDEN_REACTION_CONTINUATION_UNSUPPORTED/);
      assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), aggregate);
      const ref = await save('ordering-control.json', { kind: 'deliberately_reordered_product_callbacks_diagnostic',
        actualExhaustedDarknessSourceRef: output + 'darkness-clear/cleanup-input.json',
        wrongOrderWouldOfferMight: true, wrongOrderNativeApplied: false, currentOrderHasNoRetroactiveReaction: true,
        readySourceCleanupNeedsFutureContinuation: true, originalRoomUnchanged: true, addedNativeTransitions: 0, modelCalls: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } }] });
  console.log(JSON.stringify({ gate: 'ordering-control', status: control.status, failures: control.failures.length }));
}
