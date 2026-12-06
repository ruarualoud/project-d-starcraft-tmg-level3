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
import { synchronizeOfficialEffectiveHitPointWoundsV1 }
  from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { OFFICIAL_FAQ_REACTION_POLICY_V13 } from '../packages/rule-atoms/official-faq-reaction-policy-v13.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'psionic-round-end-reactions/';
const directory = path.join(root, output);
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const healId = 'card:twilight_council/veil-of-shadows-any@1';
const ids = ['use', 'pass', 'no-card', 'cross-owner'];
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice('--repair-ref='.length);
const roomId = id => 'wave2-psionic-round-end-reactions-' + id;
const releaseId = id => 'wave3-psionic-round-end-reactions-' + id + '-v1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: state, definitionIds: [pathId], includeMelee: true });
const piece = (state, id) => state.pieces.find(row => row.id === id);
const twilight = state => state.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:twilight_council');
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'displacement-queries-multiple'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-displacement-queries-multiple-multiple-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
async function makeScene(context, id) {
  const sourceRef = id === 'cross-owner' ? parent + 'watchers-round-end/movement/checkpoint-r9.json'
    : parent + 'displacement-queries-multiple/multiple/checkpoint-r8.json';
  const seed = (await read(sourceRef)).envelope.state;
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((sideKey, index) => [sideKey, {
    sideKey, scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
    tacticalCardRecordKeys: sideKey === 'player1' ? ['tactical_cards:robotics_facility',
      ...(id === 'no-card' ? [] : ['tactical_cards:twilight_council'])] : [],
    units: [{ unitInstanceId: 'watchers' + (index + 1), recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
      { unitInstanceId: 'stalker' + (index + 1), recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] },
      ...(sideKey === 'player1' ? [{ unitInstanceId: 'watchers3', recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] }] : [])],
  }]));
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [pathId], canonicalResourceTypes: true, includeMelee: true,
    reactionDefinitionIds: [healId], includeActionPerformedStatusLifecycle: true,
    includePsionicTransfer: true, includePsionicTransferRoundEnd: true,
    includePsionicDisplacement: true, includePsionicCloseRanksDisplacement: true,
    includePsionicDisplacementMovementQueries: true, includePsionicTransferRoundEndReactions: true });
  let state = { ...structuredClone(seed), ...setup.state, pieces: structuredClone(seed.pieces),
    phase: 'combat', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    officialFaqReactionPolicy: structuredClone(OFFICIAL_FAQ_REACTION_POLICY_V13) };
  delete state.selectedRosterActivationWindow;
  for (const sideKey of ['player1', 'player2']) {
    state.players[sideKey] = { ...structuredClone(seed.players[sideKey]), passedPhases: { ...seed.players[sideKey].passedPhases, combat: true } };
    state.cardResources[sideKey] = setup.state.cardResources[sideKey].map(card =>
      structuredClone(seed.cardResources[sideKey].find(old => old.cardInstanceId === card.cardInstanceId) || card));
  }
  for (const id of ['watchers1', 'watchers3']) {
    const actor = piece(state, id);
    actor.damageMarker = id === 'watchers3' ? 2 : 1;
    synchronizeOfficialEffectiveHitPointWoundsV1(state, actor, { includeUnmodifiedProfiles: true });
    assert.ok(actor.models.every(model => model.remainingWounds > 0));
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, sourceRef, candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide,
    declaredCombatEnded: true, declaredInitialDamage: { watchers3: 2, watchers1: 1 },
    reusedActualNativeShadeProductionAndDisplacement: id !== 'cross-owner' };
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
async function invoke(branch, credentials, key, actionType, actorId, parameters) {
  const current = await checkpoint(branch);
  await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[current.envelope.state.activeSideKey], operationKey: key,
    select: row => row.actionType === actionType && (!actorId || row.pieceId === actorId), parameters: () => parameters });
  return checkpoint(branch);
}
async function finite(branch, credentials, key) {
  const current = await checkpoint(branch);
  await branch.native.commit({ roomId: roomId(branch.id), credential: credentials.player1,
    operationKey: key, kind: 'finite', select: () => true });
  return checkpoint(branch);
}
function placeParameters(state, actorId, crossOwner = false) {
  const positions = crossOwner ? [[30800, 8800], [33200, 8800], [30800, 11200], [33200, 11200]] : actorId === 'watchers3'
    ? [[32100, 13250], [33500, 14000], [32000, 14850], [30580, 12600]]
    : [[36600, 10600], [36600, 12300], [37950, 11450], [35500, 13900]];
  const actor = piece(state, actorId);
  return { choice: 'place', placementPlan: { leadingModelId: actor.models[0].id,
    placements: actor.models.map((model, index) => ({ modelId: model.id,
      xMilliInches: positions[index][0], yMilliInches: positions[index][1] })) } };
}
async function choose(branch, credentials, actorId, choice) {
  const current = await checkpoint(branch);
  const beforeRef = output + branch.id + '/choose-' + actorId + '-before.json';
  let before;
  try { before = await read(beforeRef); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    before = { envelope: current.envelope }; await save(branch.id + '/choose-' + actorId + '-before.json', before);
  }
  const state = before.envelope.state;
  const parameters = choice === 'place' ? placeParameters(state, actorId, branch.id === 'cross-owner') : { choice: 'skip' };
  const query = branch.runtime.query(state, { queryKind: 'psionic_transfer_round_end_preview', pieceId: actorId, parameters });
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), current);
  const committed = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[piece(state, actorId).sideKey],
    operationKey: 'choose-' + actorId, select: row => row.actionType === 'choose_psionic_transfer_round_end' && row.pieceId === actorId,
    parameters: () => parameters });
  assert.deepEqual(committed.preview.core.action, query.result.action);
  return checkpoint(branch);
}
async function closeReaction(branch, credentials, useHeal) {
  for (let step = 0; step < 4; step++) {
    const current = await checkpoint(branch);
    const state = current.envelope.state;
    if (!state.pendingOfficialReactionWindow) return current;
    const use = useHeal && state.activeSideKey === 'player1';
    await invoke(branch, credentials, 'reaction-' + current.stateRevision,
      use ? 'resolve_reaction_family_ability' : 'pass_reaction_family_window', null, use ? { paymentCardInstanceIds: [] } : {});
  }
  assert.fail('reaction did not close within its actual two-side opportunity');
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
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: parent + 'displacement-queries-multiple/multiple/checkpoint-r8.json',
  contractVersion: 'T28-W3-07-token-leading-place-reaction-owner-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const scene = await makeScene(context, 'use');
    const legacy = structuredClone(scene.state);
    const old = (await read(parent + 'displacement-queries-multiple/multiple/checkpoint-r8.json')).envelope.state;
    legacy.officialPsionicTransferRoundEndPolicy = old.officialPsionicTransferRoundEndPolicy;
    assert.throws(() => runtimeFor(context, legacy), /CHARACTERISTIC_POST_PLACE_PRODUCER_REQUIRED/);
    const route = scene.state.officialReactionFamilySourceBundle.routes.find(row => row.definitionId === healId);
    assert.equal(route.triggerKind, 'after_place'); assert.equal(route.effectKind, 'post_place_heal');
    const ref = await save('read.json', { missingTokenLeadingProducerCaptured: true, sourceText: route.sourceText,
      sourceFeatureHash: route.sourceFeatureHash, oldProtocol: old.officialPsionicTransferRoundEndPolicy.version, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    for (const id of ids) {
      try { await fs.access(path.join(directory, id, 'authority.json')); continue; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      const scene = await makeScene(context, id);
      assert.equal(runtimeFor(context, scene.state).descriptor.runtimeVersion, '3.40.0');
      await registerScene(context, id, scene);
    }
    const ref = await save('compile.json', { ids, roundEndPolicy: '1.1.0', runtimeVersion: '3.40.0', originalShadeEffectsPreserved: true,
      newCardFromRealBuilder: true, partialStandard2000Rosters: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        await checkpoint(branch);
        await finite(branch, credentials, 'begin');
        if (id === 'cross-owner') await choose(branch, credentials, 'watchers3', 'skip');
        const actorId = id === 'cross-owner' ? 'watchers1' : 'watchers3';
        const placed = await choose(branch, credentials, actorId, 'place');
        const state = placed.envelope.state;
        if (id === 'no-card') {
          assert.equal(state.pendingOfficialPostPlaceReaction, undefined);
          assert.equal(state.pendingOfficialReactionWindow, undefined);
        } else {
          const child = state.pendingOfficialPostPlaceReaction;
          assert.ok(child); assert.equal(child.sourceKind, 'psionic_token_leading');
          assert.equal(child.roundEndParentHash, state.pendingPsionicTransferRoundEnd.parentHash);
          assert.equal(child.resumeSideKey || child.sideKey, id === 'cross-owner' ? 'player2' : 'player1');
          const menu = branch.runtime.enumerate(state);
          assert.ok(menu.parameterDomains.length > 0);
          assert.ok(menu.parameterDomains.every(row => row.sourceRuntimeKind === 'reaction'));
          assert.equal(menu.candidates.length, 0);
          assert.throws(() => branch.runtime.lifecycle(state, { eventKind: 'cleanup_and_refresh' }), /ROUND_END_CHOICES_REQUIRED/);
          for (const alter of [value => { value.pendingOfficialPostPlaceReaction.roundEndParentHash = 'wrong'; },
            value => { piece(value, actorId).models[0].xInches += 0.1; },
            value => { delete value.pendingOfficialPostPlaceReaction; }]) {
            const corrupt = structuredClone(state); alter(corrupt);
            assert.throws(() => branch.runtime.enumerate(corrupt), /POST_PLACE_REACTION_PARENT/);
          }
        }
        cases.push({ id, revision: placed.stateRevision, nextOwner: state.pendingPsionicTransferRoundEnd.ownerSideKey,
          reactionOpened: Boolean(state.pendingOfficialReactionWindow), queryEqualsNativePreview: true });
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases, forgedOrMissingParentAndMovedSourceRejected: true, cleanupBlockedDuringReaction: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const marker = id + '/successor.json';
      try { cases.push(await read(output + marker)); continue; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        let current = await closeReaction(branch, credentials, id !== 'pass');
        let state = current.envelope.state;
        assert.equal(state.pendingOfficialPostPlaceReaction, undefined);
        assert.equal(state.activeSideKey, id === 'cross-owner' ? 'player2' : 'player1');
        const healed = id === 'cross-owner' ? 'watchers1' : 'watchers3';
        assert.equal(piece(state, healed).damageMarker, id === 'pass' || id === 'no-card' ? 2 : 0);
        if (id !== 'no-card') assert.equal(twilight(state).readiness, id === 'pass' ? 'ready' : 'exhausted');
        const actorId = id === 'cross-owner' ? 'watchers2' : 'watchers1';
        current = await choose(branch, credentials, actorId, id === 'pass' || id === 'cross-owner' ? 'skip' : 'place');
        state = current.envelope.state;
        assert.equal(state.pendingOfficialReactionWindow, undefined);
        assert.equal(state.pendingOfficialPostPlaceReaction, undefined);
        assert.equal(piece(state, 'watchers1').damageMarker, id === 'cross-owner' ? 0 : 1);
        current = await finite(branch, credentials, 'complete');
        state = current.envelope.state;
        assert.equal(state.psionicTransferRoundEndCompletedRound, 1);
        assert.equal(state.pendingPsionicTransferRoundEnd, undefined);
        const cleaned = branch.runtime.lifecycle(state, { eventKind: 'cleanup_and_refresh' }).state;
        assert.equal(cleaned.board.tokens.some(token => token.tokenKind === 'shade'), false);
        assert.deepEqual(branch.runtime.lifecycle(cleaned, { eventKind: 'cleanup_and_refresh' }).state.psionicTransferCleanupHistory,
          cleaned.psionicTransferCleanupHistory);
        await save(id + '/cleanup-product-state.json', { state: cleaned, actualProductCallback: true, nativeFullMatchNotTested: true });
        const row = { id, revision: current.stateRevision, healedUnit: healed, damageMarker: piece(state, healed).damageMarker,
          cardReadiness: twilight(state)?.readiness ?? null, resolvedOrder: state.resolvedPsionicTransferRoundEnd.map(row => row.sourcePieceId),
          reactionConsumedOnce: state.officialPostPlaceReactionHistory?.length || 0,
          crossOwnerReturned: id === 'cross-owner', cleanupProductCallbackPassed: true };
        await save(marker, row); cases.push(row);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', { cases, usePassUnownedAndActuallyExhaustedCardCovered: true, skipDoesNotTriggerPlace: true });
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

if (result.status === 'passed' && process.argv.includes('--legacy-control')) {
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'cold-recovery.json',
    contractVersion: 'T28-W3-07-token-leading-place-old-round-end-and-direct-place-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: sourceProduct, check: async () => {
    const specs = [
      { folder: 'displacement-queries-multiple', id: 'round-end', release: 'wave3-displacement-queries-multiple-round-end-v1',
        room: 'wave2-displacement-queries-multiple-round-end', purpose: 'area_ability_component',
        version: '3.39.0', options: { definitionIds: [pathId], includeMelee: true } },
      { folder: 'place-heal', id: 'blink-lost', release: 'wave3-u83-c84-r50-place-heal-blink-lost-v1',
        room: 'wave3-place-heal-blink-lost', purpose: 'ability_component', version: '3.24.0', options: { definitionIds: [] } },
    ];
    const cases = [];
    for (const spec of specs) {
      const cache = 'legacy-control/' + spec.id + '.json';
      try { cases.push(await read(output + cache)); continue; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      const product = registry(path.join(root, parent, spec.folder));
      try {
        const prefix = parent + spec.folder + '/' + spec.id + '/';
        const context = await product.resolver.resolve({ releaseId: spec.release, purpose: spec.purpose });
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
          for (const name of files) {
            const expected = (await read(prefix + name)).envelope;
            const actual = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
            assert.equal(actual.ok, true, JSON.stringify(actual)); assert.deepEqual(actual.envelope, expected);
          }
          assert.deepEqual(await native.store.loadRoom(spec.room), before);
          const row = { room: spec.room, version: spec.version, receipts: receipts.length, checkpoints: files.length,
            descriptorExact: true, allEnvelopesExact: true, roomUnchanged: true };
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
