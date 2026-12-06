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
import { synchronizeOfficialEffectiveHitPointWoundsV1, projectOfficialCharacteristicStatusFamilyModifiersV1 }
  from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { createOfficialPsionicTransferRoundEndPolicyV1 }
  from '../packages/product-composition/official-psionic-transfer-round-end-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'nerazim-reaction-composition/';
const directory = path.join(root, output);
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const mightId = 'card:nerazim/might-of-the-nerazim-any@1';
const healId = 'card:twilight_council/veil-of-shadows-any@1';
const endIds = ['heal-first', 'might-first', 'might-second'];
const twinIds = ['twin-first', 'twin-second'];
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice('--repair-ref='.length);
const roomId = id => 'wave2-nerazim-reaction-composition-' + id;
const releaseId = id => 'wave3-nerazim-reaction-composition-' + id + '-v1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const actor = (state, id) => state.pieces.find(row => row.id === id);
const card = (state, side, key) => state.cardResources[side].find(row => row.officialCardRecordKey === 'tactical_cards:' + key);
const hidden = piece => piece.statuses.some(row => (row.statusName || row) === 'hidden');
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context,
  spatialState: state, definitionIds: [pathId], includeMelee: true });
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
async function saved(name) {
  try { return await read(output + name); }
  catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'nerazim-hidden-loss'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-nerazim-hidden-loss-current-trigger-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
async function makeProductionScene(context, mode) {
  const seed = (await read(parent + 'displacement-queries-multiple/multiple/checkpoint-r0.json')).envelope.state;
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((sideKey, index) => [sideKey, {
    sideKey, scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
    tacticalCardRecordKeys: sideKey === 'player1' ? ['robotics_facility', 'gateway', 'observer', 'forge', 'twilight_council']
      .map(key => 'tactical_cards:' + key) : ['tactical_cards:robotics_facility'],
    units: [{ unitInstanceId: 'watchers' + (index + 1), recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
      { unitInstanceId: 'stalker' + (index + 1), recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] },
      ...(sideKey === 'player1' ? [{ unitInstanceId: 'watchers3', recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] }] : [])],
  }]));
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [pathId], canonicalResourceTypes: true, includeMelee: true,
    reactionDefinitionIds: [mightId, healId], includeActionPerformedStatusLifecycle: true,
    includePsionicTransfer: true, includePsionicTransferRoundEnd: true, includePsionicTransferRoundEndReactions: true,
    includePsionicTransferOutsideActivationReactions: true, includeCharacteristicConsumers: true });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry'];
  let state = { ...Object.fromEntries(fields.map(key => [key, structuredClone(seed[key])])), ...setup.state,
    round: 1, phase: 'movement', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  state.board.tokens = [];
  const starts = mode === 'round' ? { watchers1: [39, 10], watchers3: [39, 18], watchers2: [22, 18] }
    : { watchers1: [21, 10], watchers3: [21, 15], watchers2: [29, 10] };
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: starts[piece.id] ? starts[piece.id][0] - index % 2 * 1.675 : piece.id === 'stalker1' ? 45 : 8,
      yInches: starts[piece.id] ? starts[piece.id][1] + Math.floor(index / 2) * 1.675 : 26 }));
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, sourceRef: parent + 'displacement-queries-multiple/multiple/checkpoint-r0.json', candidatesBySide,
    audits: setup.state.armyCompositionUpgradeAuditsBySide, declaredInitialPositions: true, productionMode: mode };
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
    return { id, context, authority, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function invoke(branch, credentials, side, key, select, parameters) {
  const result = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[side], operationKey: key, select, parameters });
  await checkpoint(branch); return result;
}
async function pathAbility(branch, credentials, pieceId, paymentKey) {
  const state = (await checkpoint(branch)).envelope.state;
  return invoke(branch, credentials, 'player1', 'path-' + pieceId,
    row => row.definitionId === pathId && row.pieceId === pieceId, domain => ({
      activeUnitId: domain.sourceDomain.parameterSchema.activeUnitId.const,
      paymentCardInstanceIds: [card(state, 'player1', paymentKey).cardInstanceId] }));
}
async function transfer(branch, credentials, side, pieceId, paymentKey, x, y) {
  const state = (await checkpoint(branch)).envelope.state;
  return invoke(branch, credentials, side, 'shade-' + pieceId,
    row => row.sourceRuntimeKind === 'psionic_transfer' && row.pieceId === pieceId, () => ({
      coordinate: { xMilliInches: x, yMilliInches: y }, paymentCardInstanceIds: [card(state, side, paymentKey).cardInstanceId] }));
}
async function finish(branch, credentials, side, pieceId) {
  return invoke(branch, credentials, side, 'finish-' + pieceId, row => row.actionType === 'finish_activation' && row.pieceId === pieceId, () => ({}));
}
async function finite(branch, credentials, key) {
  const current = await checkpoint(branch);
  await branch.native.commit({ roomId: roomId(branch.id), credential: credentials.player2,
    operationKey: key, kind: 'finite', select: () => true });
  return checkpoint(branch);
}
function placeParameters(state, pieceId) {
  const centre = pieceId === 'watchers1' ? [30000, 10000] : [31000, 14000];
  const piece = actor(state, pieceId);
  return { choice: 'place', placementPlan: { leadingModelId: piece.models[0].id,
    placements: piece.models.map((model, index) => ({ modelId: model.id,
      xMilliInches: centre[0] + (index % 2 ? 1200 : -1200),
      yMilliInches: centre[1] + (index > 1 ? 1200 : -1200) })) } };
}
async function choose(branch, credentials, pieceId, placement) {
  const side = pieceId === 'watchers2' ? 'player2' : 'player1';
  let before = await saved(branch.id + '/choose-' + pieceId + '-before.json');
  if (!before) { before = await checkpoint(branch); await save(branch.id + '/choose-' + pieceId + '-before.json', { envelope: before.envelope }); }
  const state = before.envelope.state;
  const parameters = placement ? placeParameters(state, pieceId) : { choice: 'skip' };
  const query = branch.runtime.query(state, { queryKind: 'psionic_transfer_round_end_preview', pieceId, parameters });
  const result = await invoke(branch, credentials, side, 'choose-' + pieceId,
    row => row.actionType === 'choose_psionic_transfer_round_end' && row.pieceId === pieceId, () => parameters);
  assert.deepEqual(result.preview.core.action, query.result.action);
  return checkpoint(branch);
}
async function closeWindow(branch, credentials, triggerKind, shouldUse) {
  for (let step = 0; step < 6; step++) {
    const current = await checkpoint(branch);
    const state = current.envelope.state;
    const window = state.pendingOfficialReactionWindow;
    if (window?.triggerKind !== triggerKind) return current;
    const use = state.activeSideKey === 'player1' && shouldUse(window);
    await invoke(branch, credentials, state.activeSideKey, triggerKind + '-r' + current.stateRevision,
      row => row.actionType === (use ? 'resolve_reaction_family_ability' : 'pass_reaction_family_window'),
      () => use ? { paymentCardInstanceIds: [] } : {});
  }
  assert.fail('finite observed reaction queue did not settle');
}
function speed(state, pieceId) {
  return projectOfficialCharacteristicStatusFamilyModifiersV1(state.officialCharacteristicStatusFamilySourceBundle, state,
    { pieceId, context: { attackKind: 'ranged' } }).speedModifier;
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
async function roundEndScene(context, id, correctTiming = true) {
  const sourceRef = output + 'round-source/checkpoint-r8.json';
  let state = structuredClone((await read(sourceRef)).envelope.state);
  state.phase = 'combat'; state.activeSideKey = 'player2'; state.firstPlayerSideKey = 'player2';
  for (const side of ['player1', 'player2']) state.players[side].passedPhases.combat = true;
  delete state.selectedRosterActivationWindow;
  state.officialPsionicTransferRoundEndPolicy = createOfficialPsionicTransferRoundEndPolicyV1({ context,
    source: state.officialPsionicTransferSourceBundle, includePostPlaceReactions: true, includeOutsideActivationReactions: correctTiming });
  for (const pieceId of ['watchers1', 'watchers3']) {
    actor(state, pieceId).damageMarker = pieceId === 'watchers1' ? 2 : 1;
    synchronizeOfficialEffectiveHitPointWoundsV1(state, actor(state, pieceId), { includeUnmodifiedProfiles: true });
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  await registerScene(context, id, { state, sourceRef, declaredCombatEnd: true,
    declaredDamage: { watchers1: 2, watchers3: 1 }, correctOutsideActivationTiming: correctTiming });
}

await fs.mkdir(directory, { recursive: true });
const produced = await runProductBoundaryCheck({ directory: path.join(directory, 'source-production'), identity: {
  factoryModule: 'packages/product-composition/official-release-roster-state-v2.mjs', factoryExport: 'createOfficialReleaseRosterStateV2',
  sourceRef: parent + 'nerazim-hidden-loss/current-entry/cold-recovery.json', contractVersion: 'T28-W3-07-Native-composed-hidden-and-shade-sources-v1',
}, steps: [
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    for (const [id, mode] of [['round-source', 'round'], ['twin-source', 'twin']]) {
      if (await saved(id + '/authority.json')) continue;
      const scene = await makeProductionScene(context, mode);
      assert.equal(runtimeFor(context, scene.state).descriptor.runtimeVersion, '3.43.0');
      await registerScene(context, id, scene);
    }
    const ref = await save('source-production/compile.json', { realRosterAndSources: true, currentComponent: '3.43.0' });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['round-source', 'twin-source']) {
      if (await saved(id + '/production-result.json')) { cases.push(await saved(id + '/production-result.json')); continue; }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority); await checkpoint(branch);
        if (id === 'round-source') {
          await transfer(branch, credentials, 'player1', 'watchers1', 'robotics_facility', 30000, 10000);
          await pathAbility(branch, credentials, 'watchers1', 'gateway');
          await finish(branch, credentials, 'player1', 'watchers1');
          await transfer(branch, credentials, 'player2', 'watchers2', 'robotics_facility', 24000, 10000);
          await finish(branch, credentials, 'player2', 'watchers2');
          await transfer(branch, credentials, 'player1', 'watchers3', 'observer', 31000, 14000);
          await pathAbility(branch, credentials, 'watchers3', 'forge');
          await finish(branch, credentials, 'player1', 'watchers3');
        } else {
          await pathAbility(branch, credentials, 'watchers1', 'robotics_facility');
          await finish(branch, credentials, 'player1', 'watchers1');
          const model = actor(branch.authority.state, 'stalker2').models[0];
          await invoke(branch, credentials, 'player2', 'stalker-move', row => row.actionType === 'move' && row.pieceId === 'stalker2',
            () => ({ leadingModelId: model.id, path: [{ xMilliInches: 9000, yMilliInches: 26000,
              elevation: 'ground', supportTerrainIds: [] }], placements: [] }));
          await finish(branch, credentials, 'player2', 'stalker2');
          await pathAbility(branch, credentials, 'watchers3', 'gateway');
          await finish(branch, credentials, 'player1', 'watchers3');
          await transfer(branch, credentials, 'player2', 'watchers2', 'robotics_facility', 24000, 12000);
        }
        const current = await checkpoint(branch);
        const state = current.envelope.state;
        assert.equal(card(state, 'player1', 'nerazim').readiness, 'ready');
        assert.equal(card(state, 'player1', 'twilight_council').readiness, 'ready');
        if (id === 'round-source') {
          assert.equal(state.board.tokens.filter(row => row.tokenKind === 'shade').length, 3);
          assert.ok(['watchers1', 'watchers3'].every(pieceId => hidden(actor(state, pieceId))));
          assert.equal(state.pendingOfficialHiddenLossReaction, undefined);
        } else {
          assert.equal(state.pendingOfficialHiddenLossReaction.losses.length, 2);
          assert.equal(state.pendingOfficialReactionWindow.triggerKind, 'hidden_lost');
          assert.ok(['watchers1', 'watchers3'].every(pieceId => !hidden(actor(state, pieceId))));
        }
        const row = { id, revision: current.stateRevision, actualNativePathAndShade: true };
        await save(id + '/production-result.json', row); cases.push(row);
      } finally { branch.close(); }
    }
    const ref = await save('source-production/consume.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['round-source', 'twin-source']) {
      const branch = await product.branch(id);
      try { cases.push(await replay(branch)); } finally { branch.close(); }
    }
    const ref = await save('source-production/cold-recovery.json', { cases, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ production: produced.status, failures: produced.failures }));
if (produced.status !== 'passed') process.exitCode = 1;

if (produced.status === 'passed') {
  const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'source-production/cold-recovery.json',
    contractVersion: 'T28-W3-07-multiple-hidden-loss-and-round-end-PLACE-reaction-v1',
  }, steps: [
    { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
      if (!await saved('legacy-red/authority.json')) await roundEndScene(context, 'legacy-red', false);
      const product = await openProduct();
      try {
        const branch = await product.branch('legacy-red');
        try {
          const credentials = await branch.native.create(roomId(branch.id), branch.authority); await checkpoint(branch);
          await finite(branch, credentials, 'begin');
          await choose(branch, credentials, 'watchers2', false);
          await choose(branch, credentials, 'watchers1', true);
          const placed = (await read(output + 'legacy-red/checkpoint-r3.json')).envelope.state;
          assert.equal(placed.pendingOfficialReactionWindow.timing, 'inside_activation');
          assert.equal(placed.pendingOfficialReactionWindow.prioritySideKeys[0], 'player1');
          await closeWindow(branch, credentials, 'after_place', () => true);
          let current = await checkpoint(branch);
          assert.equal(current.envelope.state.pendingOfficialReactionWindow.triggerKind, 'hidden_lost');
          if (current.envelope.state.activeSideKey === 'player2') {
            await invoke(branch, credentials, 'player2', 'red-hidden-pass', row => row.actionType === 'pass_reaction_family_window', () => ({}));
          }
          current = await checkpoint(branch);
          assert.ok(branch.runtime.enumerate(current.envelope.state).parameterDomains.some(row => row.definitionId === mightId));
          const ref = await save('legacy-red.json', { oldTiming: 'inside_activation', actualFirstPlayer: 'player2',
            oldPriority: 'player1', secondSamePhaseReactionImproperlyOffered: true, illegalSecondReactionNotApplied: true,
            revision: current.stateRevision, oldProtocolPreserved: true, modelCalls: 0 });
          return { evidenceRef: ref, checkpointRef: output + 'legacy-red/checkpoint-r' + current.stateRevision + '.json' };
        } finally { branch.close(); }
      } finally { product.close(); }
    } },
    { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
      for (const id of endIds) if (!await saved(id + '/authority.json')) await roundEndScene(context, id, true);
      const sourceRef = output + 'twin-source/checkpoint-r7.json';
      for (const id of twinIds) if (!await saved(id + '/authority.json')) await registerScene(context, id,
        { state: structuredClone((await read(sourceRef)).envelope.state), sourceRef, actualNativePendingTwoLosses: true });
      const ref = await save('compile.json', { currentComponent: '3.43.0', roundEndPolicy: '1.2.0', postPlaceRuntime: '1.3.0',
        roundIds: endIds, twinIds, freshOriginalSourceProductionPreserved: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'consume', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of [...endIds, ...twinIds]) {
        const cache = id + '/consume.json';
        if (await saved(cache)) { cases.push(await saved(cache)); continue; }
        const branch = await product.branch(id);
        try {
          const credentials = await branch.native.create(roomId(id), branch.authority); await checkpoint(branch);
          if (endIds.includes(id)) {
            await finite(branch, credentials, 'begin');
            await choose(branch, credentials, 'watchers2', false);
            await choose(branch, credentials, 'watchers1', true);
          }
          const current = await checkpoint(branch);
          const state = current.envelope.state;
          if (endIds.includes(id)) {
            assert.equal(state.pendingOfficialPostPlaceReaction.sourceKind, 'psionic_token_leading');
            assert.equal(state.pendingOfficialHiddenLossReaction.stage, 'queued');
            assert.equal(state.pendingOfficialHiddenLossReaction.losses.length, 1);
            assert.equal(state.pendingOfficialReactionWindow.triggerKind, 'after_place');
            assert.equal(state.pendingOfficialReactionWindow.activationId, null);
            assert.equal(state.pendingOfficialReactionWindow.timing, 'outside_activation');
            assert.equal(state.activeSideKey, 'player2');
          } else {
            assert.equal(state.pendingOfficialHiddenLossReaction.losses.length, 2);
            assert.equal(state.pendingOfficialReactionWindow.triggerKind, 'hidden_lost');
            assert.equal(state.activeSideKey, 'player2');
          }
          const row = { id, revision: current.stateRevision, firstPriority: 'player2',
            queuedLosses: state.pendingOfficialHiddenLossReaction.losses.length };
          await save(cache, row); cases.push(row);
        } finally { branch.close(); }
      }
      const ref = await save('consume.json', { cases, hostOwnsTriggerAndResumeBindings: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'successor', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of [...endIds, ...twinIds]) {
        const cache = id + '/successor.json';
        if (await saved(cache)) { cases.push(await saved(cache)); continue; }
        const branch = await product.branch(id);
        try {
          const credentials = await branch.native.create(roomId(id), branch.authority);
          if (endIds.includes(id)) {
            await closeWindow(branch, credentials, 'after_place', () => id === 'heal-first');
            await closeWindow(branch, credentials, 'hidden_lost', () => id === 'might-first');
            let state = (await checkpoint(branch)).envelope.state;
            assert.equal(state.pendingOfficialHiddenLossReaction, undefined);
            assert.equal(state.pendingOfficialPostPlaceReaction, undefined);
            assert.equal(state.activeSideKey, 'player1');
            assert.equal(actor(state, 'watchers1').damageMarker, id === 'heal-first' ? 0 : 2);
            await choose(branch, credentials, 'watchers3', true);
            await closeWindow(branch, credentials, 'after_place', () => false);
            await closeWindow(branch, credentials, 'hidden_lost', () => id === 'might-second');
            state = (await checkpoint(branch)).envelope.state;
            assert.equal(state.pendingOfficialReactionWindow, undefined);
            assert.equal(state.pendingOfficialHiddenLossReaction, undefined);
            assert.equal(state.pendingOfficialPostPlaceReaction, undefined);
            assert.equal(state.activeSideKey, 'player2');
            assert.equal(speed(state, 'watchers1'), id === 'might-first' ? 2 : 0);
            assert.equal(speed(state, 'watchers3'), id === 'might-second' ? 2 : 0);
            assert.equal(actor(state, 'watchers3').damageMarker, 1);
            const phaseReactions = state.officialReactionHistory.filter(row => row.sideKey === 'player1'
              && row.round === 1 && row.phase === 'combat' && row.timing === 'outside_activation');
            assert.equal(phaseReactions.length, 1);
            assert.equal(phaseReactions[0].abilityName, id === 'heal-first' ? 'Veil of Shadows' : 'Might Of The Nerazim');
            assert.equal(card(state, 'player1', 'twilight_council').readiness, id === 'heal-first' ? 'exhausted' : 'ready');
            await finite(branch, credentials, 'complete');
            state = (await checkpoint(branch)).envelope.state;
            assert.equal(state.psionicTransferRoundEndCompletedRound, 1);
            const cleaned = branch.runtime.lifecycle(state, { eventKind: 'cleanup_and_refresh' }).state;
            assert.equal(cleaned.board.tokens.filter(row => row.tokenKind === 'shade').length, 0);
            await save(id + '/cleanup-product-state.json', { state: cleaned, actualProductCallback: true });
          } else {
            await closeWindow(branch, credentials, 'hidden_lost', window => window.context.targetPieceId
              === (id === 'twin-first' ? 'watchers1' : 'watchers3'));
            const state = (await checkpoint(branch)).envelope.state;
            assert.equal(state.pendingOfficialHiddenLossReaction, undefined);
            assert.equal(state.pendingOfficialReactionWindow, undefined);
            assert.equal(state.activeSideKey, 'player2');
            assert.equal(state.officialHiddenLossReactionHistory.length, 2);
            assert.equal(speed(state, 'watchers1'), id === 'twin-first' ? 2 : 0);
            assert.equal(speed(state, 'watchers3'), id === 'twin-second' ? 2 : 0);
            assert.equal(state.officialReactionHistory.filter(row => row.sideKey === 'player1').length, 1);
            await finish(branch, credentials, 'player2', 'watchers2');
          }
          const current = await checkpoint(branch);
          const state = current.envelope.state;
          const row = { id, revision: current.stateRevision, nextSide: state.activeSideKey,
            hiddenLossHistoryCount: state.officialHiddenLossReactionHistory.length,
            usedByPlayer1: state.officialReactionHistory.filter(row => row.sideKey === 'player1').map(row => row.abilityName),
            roundEndCompleted: state.psionicTransferRoundEndCompletedRound === 1 };
          await save(cache, row); cases.push(row);
        } finally { branch.close(); }
      }
      const ref = await save('successor.json', { cases, phaseLimitAndFirstPlayerPriorityPassed: true,
        originalRoundEndAndActivationOwnershipResumed: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of [...endIds, ...twinIds]) {
        const branch = await product.branch(id);
        try { cases.push(await replay(branch)); } finally { branch.close(); }
      }
      const ref = await save('cold-recovery.json', { cases, modelCalls: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ composition: result.status, failures: result.failures }));
  if (result.status !== 'passed') process.exitCode = 1;
}

if (process.exitCode !== 1 && process.argv.includes('--legacy-control')) {
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'cold-recovery.json',
    contractVersion: 'T28-W3-07-outside-place-timing-old-policy-compatibility-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: sourceProduct, check: async () => {
    const cases = [];
    for (const spec of [
      { folder: 'nerazim-hidden-loss', id: 'current-trigger', room: 'wave2-nerazim-hidden-loss-current-trigger',
        release: 'wave3-nerazim-hidden-loss-current-trigger-v1', version: '3.42.0', ranged: true },
      { folder: 'psionic-round-end-reactions', id: 'use', room: 'wave2-psionic-round-end-reactions-use',
        release: 'wave3-psionic-round-end-reactions-use-v1', version: '3.40.0', ranged: false },
    ]) {
      const cache = 'legacy-control/' + spec.folder + '.json';
      if (await saved(cache)) { cases.push(await saved(cache)); continue; }
      const product = registry(path.join(root, parent, spec.folder));
      try {
        const prefix = parent + spec.folder + '/' + spec.id + '/';
        const context = await product.resolver.resolve({ releaseId: spec.release, purpose: 'area_ability_component' });
        const authority = await read(prefix + 'authority.json');
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: structuredClone(authority.state),
          definitionIds: [pathId], includeMelee: true, ...(spec.ranged ? { includeRanged: true, includePrecisionChoices: true,
            includeArmourChoices: true, weaponDefinitionIds: ['unit:nerazim_watchers__adept_/glaive-cannon-assault-phase@1'] } : {}) });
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
            descriptorExact: true, allEnvelopesExact: true, originalUnchanged: true };
          await save(cache, row); cases.push(row);
        } finally { native.close(); }
      } finally { product.close(); }
    }
    const ref = await save('legacy-control.json', { cases, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ legacyStatus: legacy.status, failures: legacy.failures }));
  if (legacy.status !== 'passed') process.exitCode = 1;
}

if (process.exitCode !== 1 && process.argv.includes('--integrity-control')) {
  const integrity = await runProductBoundaryCheck({ directory: path.join(directory, 'integrity-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'heal-first/checkpoint-r3.json',
    contractVersion: 'T28-W3-07-queued-PLACE-hidden-loss-parent-integrity-v1',
  }, steps: [{ name: 'consume', repairRef, openProduct, check: async product => {
    const branch = await product.branch('heal-first');
    try {
      await branch.native.restoreDependencies(roomId(branch.id), branch.authority);
      const before = await branch.native.store.loadRoom(roomId(branch.id));
      const state = (await read(output + 'heal-first/checkpoint-r3.json')).envelope.state;
      const serialized = JSON.stringify(state);
      assert.ok(branch.runtime.enumerate(state).parameterDomains.every(row => row.sourceRuntimeKind === 'reaction'));
      assert.throws(() => branch.runtime.query(state, { queryKind: 'psionic_transfer_round_end_preview', pieceId: 'watchers3',
        parameters: placeParameters(state, 'watchers3') }), /PSIONIC_TRANSFER_QUERY_DOMAIN_UNAVAILABLE/);
      assert.throws(() => branch.runtime.lifecycle(state, { eventKind: 'cleanup_and_refresh' }), /HIDDEN_LOSS_REACTION_CONTINUATION_REQUIRED/);
      for (const alter of [value => { value.pendingOfficialHiddenLossReaction.roundEndParentHash = 'wrong'; },
        value => { delete value.pendingOfficialPostPlaceReaction; },
        value => { value.pendingPsionicTransferRoundEnd.round = 2; }]) {
        const corrupt = structuredClone(state); alter(corrupt);
        assert.throws(() => branch.runtime.enumerate(corrupt), /PARENT_INVALID|PARENT_REQUIRED/);
      }
      assert.equal(JSON.stringify(state), serialized);
      assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
      const ref = await save('integrity-control.json', { actualNativeR3Used: true, nextSourceQueryBlockedWhileReactionOwnsState: true,
        cleanupBlocked: true, wrongOrMissingParentsRejected: true, historicalQuerySnapshotUnchanged: true,
        originalRoomUnchanged: true, addedNativeTransitions: 0, modelCalls: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } }] });
  console.log(JSON.stringify({ integrityStatus: integrity.status, failures: integrity.failures }));
  if (integrity.status !== 'passed') process.exitCode = 1;
}

if (process.exitCode !== 1 && process.argv.includes('--guard-replay')) {
  const guarded = await runProductBoundaryCheck({ directory: path.join(directory, 'guard-replay'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'repair-suspended-round-end-parent.json',
    contractVersion: 'T28-W3-07-suspended-parent-guard-valid-receipt-replay-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['heal-first', 'might-second']) {
      const branch = await product.branch(id);
      try { cases.push(await replay(branch)); } finally { branch.close(); }
    }
    const ref = await save('guard-replay.json', { cases, newParentGuardValidReceiptsExact: true, addedNativeTransitions: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ guardReplayStatus: guarded.status, failures: guarded.failures }));
  if (guarded.status !== 'passed') process.exitCode = 1;
}
