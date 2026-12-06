import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2, refreshOfficialReleaseRosterDerivedStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'nerazim-cleanup-continuation/';
const directory = path.join(root, output);
const manifestRef = 'content/source-releases/wave3-20261116-deep-tunnel-geometry-release-v2.json';
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const darknessId = 'card:nerazim/darkness-descends-any@1';
const mightId = 'card:nerazim/might-of-the-nerazim-any@1';
const cleanupType = 'resolve_current_product_cleanup_refresh';
const initiativeType = 'resolve_current_product_next_round_initiative';
const ids = ['exhausted', 'ready-use', 'ready-pass', 'both-priority'];
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-cleanup-continuation-' + id;
const releaseId = id => 'wave3-cleanup-continuation-' + id + '-v1';
const card = (state, side) => state.cardResources[side].find(row => row.officialCardRecordKey === 'tactical_cards:nerazim');
const hidden = piece => piece.statuses.some(status => (status.statusName || status) === 'hidden');
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
  definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds });
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n'); return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(); const manifest = await read(manifestRef); product.resolver.register(manifest);
  return { ...product, context: await product.resolver.resolve({ releaseId: manifest.releaseId, purpose: 'area_ability_component' }) };
}
async function makeSource(context) {
  const prior = (await read(parent + 'void-seeker-personal-transport/single/authority.json')).state;
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((side, index) => [side, {
    sideKey: side, scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
    tacticalCardRecordKeys: ['tactical_cards:robotics_facility'],
    units: [{ unitInstanceId: 'watchers' + (index + 1), recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
      { unitInstanceId: 'stalker' + (index + 1), recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }],
  }]));
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide, canonicalResourceTypes: true,
    characteristicDefinitionIds: [pathId, darknessId], reactionDefinitionIds: [mightId],
    includeCharacteristicConsumers: true, includeHiddenExpiryCleanup: true, includeActionPerformedStatusLifecycle: true,
    includeCleanupReactionContinuation: true,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialStatusStayInPlayDataBundle'];
  const state = { ...Object.fromEntries(fields.map(key => [key, structuredClone(prior[key])])), ...roster.state,
    round: 1, phase: 'movement', activeSideKey: 'player1', firstPlayerSideKey: 'player1', scores: { player1: 2, player2: 1 }, log: [],
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  for (const unit of state.pieces) {
    unit.isOnField = unit.id.startsWith('watchers'); unit.isInReserves = !unit.isOnField;
    unit.models.forEach((model, index) => {
      model.isOnField = unit.isOnField;
      if (unit.isOnField) Object.assign(model, { xInches: (unit.sideKey === 'player1' ? 43 : 10) + index % 2 * 1.8,
        yInches: (unit.sideKey === 'player1' ? 12 : 24) + Math.floor(index / 2) * 1.8 });
    });
  }
  return refreshOfficialReleaseRosterDerivedStateV2({ context, state });
}
async function registerScene(context, id, state, extra = {}) {
  const runtime = runtimeFor(context, state); const ref = await save(id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const manifest = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef, snapshotRef: manifest.source.snapshotRef,
      sourceRevisionRef: manifest.source.sourceRevisionRef, referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref, version: runtime.descriptor.runtimeVersion, integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const current = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: current, state,
      scenario: { budget: 2000, fullRosterSpend: false, fullMatch: false, phaseAndPositionsDeclared: true,
        nativePhaseTransitionsBeforeInitialRoom: 0, modelCalls: 0, ...extra } }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const authority = await read(output + id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, structuredClone(authority.state)); assert.deepEqual(runtime.descriptor, await read(output + id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, id), filename: 'room.sqlite', rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { id, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope }); return current.envelope;
}
async function invoke(branch, credentials, key, select, choose = () => ({}), kind = 'parameterized') {
  let before;
  try { before = (await read(output + branch.id + '/' + key + '-before.json')).envelope; }
  catch (error) { if (error.code !== 'ENOENT') throw error; before = await checkpoint(branch); await save(branch.id + '/' + key + '-before.json', { envelope: before }); }
  const menu = branch.runtime.enumerate(before.state);
  const item = (kind === 'finite' ? menu.candidates : menu.parameterDomains).find(select); assert(item, 'actual semantic choice missing for ' + key);
  const parameters = choose(item, before.state);
  const action = kind === 'finite' ? Object.fromEntries(Object.entries(item).filter(([key]) => !['isEnabled','disabledReason','score','details'].includes(key)))
    : branch.runtime.instantiate(before.state, item, parameters).action;
  const committed = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[item.sideKey], operationKey: key, select: kind === 'finite' ? row => select(row.action) : select, kind, parameters: () => parameters });
  assert.deepEqual(committed.preview.core.action, action);
  const current = await checkpoint(branch); const revision = committed.preview.core.expectedStateRevision + 1;
  return current.stateRevision === revision ? current : (await read(output + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
}
async function makeBranches(product) {
  const source = await product.branch('source');
  try {
    const origin = await checkpoint(source);
    for (const id of ids) {
      try { await read(output + id + '/authority.json'); continue; } catch (error) { if (error.code !== 'ENOENT') throw error; }
      const state = structuredClone(origin.state);
      state.phase = 'cleanup'; if (state.gameClock) state.gameClock.phase = 'cleanup';
      state.firstPlayerSideKey = 'player2'; state.activeSideKey = 'player2';
      state.currentProductMatchLifecycle = { schema: 'starcraft_tmg_current_product_match_lifecycle_v1', round: 1, step: 'cleanup_and_refresh', trainingTruth: false };
      for (const player of Object.values(state.players)) player.passedPhases = { movement: true, assault: true, combat: true };
      for (const unit of state.pieces) unit.activatedPhases = { movement: true, assault: true, combat: true };
      delete state.selectedRosterActivationWindow;
      if (id !== 'exhausted') card(state, 'player1').readiness = 'ready';
      if (id === 'both-priority') card(state, 'player2').readiness = 'ready';
      await registerScene(source.context, id, refreshOfficialReleaseRosterDerivedStateV2({ context: source.context, state }), {
        realHiddenSourceRef: output + 'source/checkpoint-r' + origin.stateRevision + '.json', cleanupEntryDeclared: true,
        readyConditionDeclared: id !== 'exhausted', firstPlayerMarkerDeclared: 'player2', originalFactionExhaustionPreserved: id === 'exhausted' });
    }
  } finally { source.close(); }
}
async function replay(branch, baseRef = output, boundRoomId = roomId(branch.id)) {
  await branch.native.restoreDependencies(boundRoomId, branch.authority);
  const before = await branch.native.store.loadRoom(boundRoomId); const bundle = await branch.native.store.loadReplayBundle(boundRoomId);
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  for (let revision = 0; revision <= before.stateRevision; revision++) {
    const expected = (await read(baseRef + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
    const result = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
    assert.equal(result.ok, true, JSON.stringify(result)); assert.deepEqual(result.envelope, expected);
  }
  assert.deepEqual(await branch.native.store.loadRoom(boundRoomId), before);
  return { id: branch.id, receipts: receipts.length, checkpoints: before.stateRevision + 1, exact: true };
}
await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-release-roster-state-v2.mjs', factoryExport: 'createOfficialReleaseRosterStateV2',
  sourceRef: manifestRef, contractVersion: 'T28-W3-07-Might-persistent-cleanup-before-refresh-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async product => {
    assert.equal((await read(output + 'red.json')).expectedGapReproduced, true);
    const state = await makeSource(product.context); const runtime = runtimeFor(product.context, state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.69.0'); assert.equal(runtime.hiddenLossReactions.descriptor.runtimeVersion, '1.3.0');
    const forged = structuredClone(state); forged.officialCleanupContinuationPolicy.expireBeforeReactionsBeforeRefresh = false;
    assert.throws(() => runtimeFor(product.context, forged), /CLEANUP_CONTINUATION_BINDING_INVALID/);
    assert(!runtime.enumerate(state).candidates.some(row => row.actionType === cleanupType));
    await registerScene(product.context, 'source', state);
    const ref = await save('read.json', { nativeSourceFactory: true, sourceRules: ['8.9.5','10.1','10.4'], wrongPhaseAbsent: true, policyForgeryRejected: true, modelCalls: 0 }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct, check: async product => {
    const branch = await product.branch('source'); try { await branch.native.create(roomId(branch.id), branch.authority); await checkpoint(branch); } finally { branch.close(); }
    const ref = await save('compile.json', { actualNativeSourceRoom: true }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const source = await product.branch('source');
    try { const credentials = await source.native.create(roomId(source.id), source.authority);
      for (const side of ['player1','player2']) {
        const unitId = side === 'player1' ? 'watchers1' : 'watchers2';
        await invoke(source, credentials, side + '-darkness', row => row.definitionId === darknessId && row.pieceId === unitId,
          () => ({ activeUnitId: unitId, paymentCardInstanceIds: [] }));
        await invoke(source, credentials, side + '-finish', row => row.actionType === 'finish_activation' && row.pieceId === unitId);
      }
      const actual = await checkpoint(source); assert.equal(actual.state.pieces.filter(hidden).length, 2);
      assert.equal(card(actual.state, 'player1').readiness, 'exhausted'); assert.equal(card(actual.state, 'player2').readiness, 'exhausted');
    } finally { source.close(); }
    await makeBranches(product); const cases = [];
    for (const id of ids) {
      try { cases.push(await read(output + id + '/consume-case.json')); continue; } catch (error) { if (error.code !== 'ENOENT') throw error; }
      let branch = await product.branch(id);
      try {
        let credentials = await branch.native.create(roomId(id), branch.authority);
        const started = await invoke(branch, credentials, 'cleanup', row => row.actionType === cleanupType, () => ({}), 'finite');
        assert.equal(started.state.pieces.some(hidden), false);
        if (id === 'exhausted') {
          assert.equal(started.state.pendingOfficialCharacteristicCleanup, undefined);
          assert.equal(started.state.officialHiddenLossReactionHistory.filter(row => row.reason === 'no_legal_reaction_opportunity').length, 2);
        } else {
          assert(started.state.pendingOfficialCharacteristicCleanup); assert.equal(started.state.activeSideKey, 'player2');
          assert.equal(card(started.state, 'player1').readiness, 'ready');
          const aggregate = await branch.native.store.loadRoom(roomId(id));
          const query = branch.runtime.query(started.state, { queryKind: 'cleanup_continuation_status' });
          assert.equal(query.result.sourceRefreshPending, true);
          assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), aggregate);
          const forged = structuredClone(started.state); forged.pendingOfficialCharacteristicCleanup.parentHash = '0'.repeat(64);
          assert.throws(() => branch.runtime.enumerate(forged), /CLEANUP_CONTINUATION_PARENT_INVALID/);
          const orphan = structuredClone(started.state); delete orphan.pendingOfficialCharacteristicCleanup;
          assert.throws(() => branch.runtime.enumerate(orphan), /CLEANUP_CONTINUATION_PARENT_MISSING/);
          assert.throws(() => branch.runtime.lifecycle(started.state, { eventKind: 'cleanup_and_refresh' }), /CLEANUP_CONTINUATION_PHASE_OR_STEP_INVALID/);
          await save(id + '/suspended.json', { envelope: started, query });
          branch.close(); branch = await product.branch(id); credentials = await branch.native.create(roomId(id), branch.authority);
          assert.deepEqual((await branch.native.store.loadRoom(roomId(id))).envelope, started);
          for (let step = 0; step < 12; step++) {
            const current = await checkpoint(branch); if (!current.state.pendingOfficialCharacteristicCleanup) break;
            const menu = branch.runtime.enumerate(current.state);
            const use = id !== 'ready-pass' && menu.parameterDomains.find(row => row.actionType === 'resolve_reaction_family_ability');
            const domain = use || menu.parameterDomains.find(row => row.actionType === 'pass_reaction_family_window');
            assert(domain, 'cleanup reaction continuation missing');
            await invoke(branch, credentials, 'reaction-r' + current.stateRevision, row => row.domainId === domain.domainId);
          }
        }
        const after = await checkpoint(branch);
        assert.equal(after.state.pendingOfficialCharacteristicCleanup, undefined); assert.equal(after.state.pendingOfficialHiddenLossReaction, undefined);
        assert.equal(after.state.pendingOfficialReactionWindow, undefined); assert.equal(after.state.currentProductMatchLifecycle.step, 'determine_initiative');
        assert.equal(after.state.officialCleanupContinuationHistory.length, 1);
        for (const side of ['player1','player2']) { assert.equal(card(after.state, side).readiness, 'ready'); assert.deepEqual(after.state.players[side].passedPhases, {}); }
        for (const unit of after.state.pieces) {
          assert.deepEqual(unit.activatedPhases, { movement: false, assault: false, combat: false });
          assert.equal((unit.officialAbilityEffects || []).filter(row => row.sourceDefinitionId === mightId && row.expiresAt === 'cleanup_and_refresh').length, 0);
        }
        const useEvents = after.state.log.flatMap(row => row.events || []).filter(row => row.type === 'reaction_ability_resolved' && row.definitionId === mightId);
        assert.equal(useEvents.length, id === 'ready-use' ? 1 : id === 'both-priority' ? 2 : 0);
        assert(after.state.officialReactionHistory?.every(row => row.activationId === null) ?? true);
        assert.throws(() => branch.runtime.lifecycle(after.state, { eventKind: 'cleanup_and_refresh' }), /CLEANUP_CONTINUATION_PHASE_OR_STEP_INVALID/);
        const summary = { id, revision: after.stateRevision, mightUses: useEvents.length, cleanupCompletions: 1,
          allCardsRefreshedAfterReaction: true, parentColdReopened: id !== 'exhausted', currentRoundEffectsExpired: true };
        await save(id + '/consume-case.json', summary); cases.push(summary);
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) { const branch = await product.branch(id); try {
      const credentials = await branch.native.create(roomId(id), branch.authority);
      const next = await invoke(branch, credentials, 'initiative', row => row.actionType === initiativeType, () => ({}), 'finite');
      assert.equal(next.state.round, 2); assert.equal(next.state.phase, 'start_of_round'); assert.equal(next.state.activeSideKey, 'player2');
      assert.equal(next.state.stage, 'mission_start_of_round');
      cases.push({ id, revision: next.stateRevision, round: 2, phase: 'start_of_round', actualSharedMatchSuccessor: true });
    } finally { branch.close(); } }
    const ref = await save('successor.json', { cases, fullNewMissionActivation: false }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = []; for (const id of ['source', ...ids]) { const branch = await product.branch(id); try { cases.push(await replay(branch)); } finally { branch.close(); } }
    const baseRef = parent + 'void-seeker-personal-transport/'; const legacy = registry(path.join(root, baseRef)); const oldCases = [];
    try { for (const id of ['single','shade','area']) {
      const authority = await read(baseRef + id + '/authority.json');
      const context = await legacy.resolver.resolve({ releaseId: 'wave3-personal-transport-' + id + '-v1', purpose: 'area_ability_component' });
      const runtime = runtimeFor(context, structuredClone(authority.state)); assert.deepEqual(runtime.descriptor, await read(baseRef + id + '/runtime.json'));
      const native = openWave3EngineeringRoomV1({ directory: path.join(root, baseRef, id), filename: 'room.sqlite', rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
      try { oldCases.push(await replay({ id, authority, native }, baseRef, 'wave2-personal-transport-' + id)); } finally { native.close(); }
    } } finally { legacy.close(); }
    const ref = await save('cold-recovery.json', { cases, oldCases, modelCalls: 0 }); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
