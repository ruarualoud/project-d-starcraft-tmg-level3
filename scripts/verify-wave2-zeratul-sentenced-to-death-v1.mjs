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
const output = parent + 'zeratul-sentenced-to-death/';
const directory = path.join(root, output);
const passiveId = 'unit:zeratul/one-with-the-shadows-any-phase@1';
const markId = 'unit:zeratul/sentenced-to-death-movement-phase@1';
const bladeId = 'unit:zeratul/master-warp-blade-combat-phase@1';
const ids = ['source', 'marked', 'unmarked', 'split'];
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-zeratul-sentenced-' + id;
const releaseId = id => 'wave3-zeratul-sentenced-' + id + '-v1';
const actor = (state, id = 'zeratul1') => state.pieces.find(piece => piece.id === id);
const hidden = piece => piece.statuses.some(status => (status.statusName || status) === 'hidden');
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
  definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeMelee: true, includeHits: false });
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
async function makeScene(context, id, nativeSource = null) {
  const sourceRef = parent + 'zeratul-after-action-hidden/combat/checkpoint-r0.json';
  const prior = (await read(sourceRef)).envelope.state;
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
      tacticalCardRecordKeys: ['tactical_cards:robotics_facility','tactical_cards:gateway'], units: [
        { unitInstanceId: 'zeratul1', recordKey: 'army_units:zeratul', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'stalker1', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
      tacticalCardRecordKeys: ['tactical_cards:robotics_facility'], units: [
        { unitInstanceId: 'watchers2', recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'stalker2', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] },
  };
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [markId, passiveId], meleeWeaponDefinitionIds: [bladeId],
    canonicalResourceTypes: true, includeMelee: true, includeCharacteristicConsumers: true });
  const frameFields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry',
    'officialStatusStayInPlayDataBundle'];
  const phase = id === 'source' ? 'movement' : 'combat';
  let state = { ...Object.fromEntries(frameFields.filter(key => prior[key] !== undefined).map(key => [key, structuredClone(prior[key])])),
    ...setup.state, phase, round: 1, activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { ['1:' + phase]: { round: 1, phase, chosenFirstActorSideKey: 'player1' } } };
  state.board.tokens = [];state.board.effectMarkers = nativeSource ? structuredClone(nativeSource.board.effectMarkers) : [];
  const positions = { zeratul1: [[32,12]], stalker1: [[45,26]], stalker2: [[28.7,12]],
    watchers2: [[33.993,12.805],[33.993,11.195],[32.874,13.964],[32.874,10.036]] };
  for (const piece of state.pieces) {
    piece.isOnField = true;piece.isInReserves = false;
    piece.models.forEach((model, i) => Object.assign(model, { isOnField: true,
      xInches: positions[piece.id][i][0], yInches: positions[piece.id][i][1] }));
    if (nativeSource) {
      const source = nativeSource.pieces.find(row => row.id === piece.id);
      piece.statuses = structuredClone(source.statuses);
      if (source.officialAbilityEffects) piece.officialAbilityEffects = structuredClone(source.officialAbilityEffects);
    }
  }
  if (nativeSource) {
    state.cardResources = structuredClone(nativeSource.cardResources);
    state.characteristicStatusAbilityHistory = structuredClone(nativeSource.characteristicStatusAbilityHistory);
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, sourceRef, candidatesBySide, nativeEffectSourceRef: nativeSource ? output + 'source/checkpoint-r2.json' : null };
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
async function invoke(branch, credentials, key, select, parameters, kind = 'parameterized', actingSideKey = null) {
  const current = await checkpoint(branch);
  const side = actingSideKey || current.envelope.state.activeSideKey;
  const result = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[side], operationKey: key,
    select, parameters, kind });
  await checkpoint(branch); return result;
}
async function settle(branch, credentials) {
  for (let step = 0; step < 32; step++) {
    const current = await checkpoint(branch);
    const state = current.envelope.state;
    const pending = branch.runtime.meleeChoices?.hasPending(state) || state.pendingAction;
    if (!pending) return current;
    const menu = branch.runtime.enumerate(state);
    if (menu.parameterDomains.length) {
      const domain = menu.parameterDomains[0];
      const sourceSchema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
      const field = sourceSchema.required[0];
      const value = sourceSchema[field] || sourceSchema.properties?.[field];
      const selected = value.items ? [] : value.enum[0];
      await invoke(branch, credentials, 'melee-r' + current.stateRevision, row => row.domainId === domain.domainId,
        () => ({ [field]: selected }));
    } else {
      assert.equal(menu.candidates.length, 1);
      await invoke(branch, credentials, 'melee-r' + current.stateRevision, () => true, null, 'finite');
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
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'zeratul-after-action-hidden/combat/authority.json',
  contractVersion: 'T28-W3-07-native-mark-target-conditional-melee-critical-v1',
}, steps: [
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const scene = await makeScene(context, 'source');
    const runtime = runtimeFor(context, scene.state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.47.0');
    const domain = runtime.enumerate(scene.state).parameterDomains.find(row => row.definitionId === markId);
    assert.ok(domain);
    const sourceDomain = domain.sourceDomain || domain;
    assert.ok(sourceDomain.parameterSchema.targetUnitId.enum.includes('watchers2'));
    assert.equal(sourceDomain.parameterSchema.targetUnitId.enum.includes('stalker1'), false);
    await registerScene(context, 'source', scene);
    const ref = await save('compile.json', { sourceBound: true, nativeBudget: 2000, fullRosterSpend: false,
      actualDomain: sourceDomain, phase: scene.state.phase, sceneAndCombatForkDeclared: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const branch = await product.branch('source');
    try {
      const credentials = await branch.native.create(roomId('source'), branch.authority);
      await invoke(branch, credentials, 'mark', row => row.definitionId === markId,
        () => ({ activeUnitId: 'zeratul1', targetUnitId: 'watchers2', paymentCardInstanceIds: ['player1-tactical-1'] }));
      const marked = (await checkpoint(branch)).envelope.state;
      const effect = actor(marked).officialAbilityEffects.find(row => row.effectKind === 'targeted_melee_critical');
      assert.equal(effect.targetPieceId, 'watchers2'); assert.equal(effect.value, 2);
      assert.equal(marked.cardResources.player1.find(row => row.cardInstanceId === 'player1-tactical-1').readiness, 'exhausted');
      assert.ok(actor(marked, 'watchers2').statuses.some(row => row.sourceDefinitionId === markId));
      const query = (pieceId, targetPieceId, attackKind) => branch.runtime.query(marked, {
        queryKind: 'characteristic_status_projection', pieceId, context: { targetPieceId, attackKind, weaponName: 'Master Warp Blade' } }).result;
      assert.equal(query('zeratul1','watchers2','close_combat').criticalHit, 2);
      assert.equal(query('zeratul1','stalker2','close_combat').criticalHit, 0);
      assert.equal(query('zeratul1','watchers2','ranged').criticalHit, 0);
      assert.equal(query('stalker1','watchers2','close_combat').criticalHit, 0);
      await save('mark-source.json', { effect, markedTarget: query('zeratul1','watchers2','close_combat'),
        otherTarget: query('zeratul1','stalker2','close_combat'), ranged: query('zeratul1','watchers2','ranged'),
        otherAttacker: query('stalker1','watchers2','close_combat') });
      await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation' && row.pieceId === 'zeratul1', () => ({}));
      const final = await checkpoint(branch);
      assert.equal(final.stateRevision, 2);assert.equal(hidden(actor(final.envelope.state)), false);
      for (const id of ids.filter(id => id !== 'source')) {
        await registerScene(branch.context, id, await makeScene(branch.context, id, final.envelope.state));
      }
      const ref = await save('consume.json', { sourceRevision: 2, nativeEffectCarriedToDeclaredCombat: true,
        combatIds: ids.filter(id => id !== 'source'), markPaymentCount: 1, budget: 2000, modelCalls: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids.filter(id => id !== 'source')) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        const current = await checkpoint(branch);
        const savedStart = await read(output + id + '/attack-start.json').catch(error => { if (error.code === 'ENOENT') return null; throw error; });
        const domain = savedStart ? null : branch.runtime.enumerate(current.envelope.state).parameterDomains.find(row => row.actionType === 'fight' && row.pieceId === 'zeratul1');
        assert.ok(savedStart || domain);
        const allocations = id === 'marked' ? [{ targetUnitId: 'watchers2', dice: 4 }]
          : id === 'unmarked' ? [{ targetUnitId: 'stalker2', dice: 4 }]
          : [{ targetUnitId: 'watchers2', dice: 2 },{ targetUnitId: 'stalker2', dice: 2 }];
        const parameters = { closeRanksMode: 'decline', allocations, surgeTargetUnitId: id === 'unmarked' ? 'stalker2' : 'watchers2' };
        if (!savedStart) await invoke(branch, credentials, 'fight', row => row.domainId === domain.domainId, () => parameters);
        const first = savedStart || await checkpoint(branch);
        const plan = first.envelope.state.pendingOfficialMeleePoolChoice?.attackAction.meleePlan
          || first.envelope.state.pendingAction?.meleePlan;
        assert.ok(plan);
        const chancePlan = plan.fightChancePlan;
        assert.equal(chancePlan.criticalTargetUnitId, id === 'unmarked' ? null : 'watchers2');
        assert.equal(Boolean(chancePlan.criticalHitPlan), id !== 'unmarked');
        assert.deepEqual(chancePlan.targets.map(row => ({ targetUnitId: row.targetUnitId, dice: row.dice })),
          [...allocations].sort((a,b) => a.targetUnitId.localeCompare(b.targetUnitId)));
        await save(id + '/declared-fight-plan.json', plan);
        if (!savedStart) await save(id + '/attack-start.json', { envelope: first.envelope });
        const final = await settle(branch, credentials);
        assert.equal(hidden(actor(final.envelope.state)), true);
        const attack = final.envelope.state.log.flatMap(row => row.events || []).find(row => row.type === 'close_combat_attack');
        assert.ok(attack);
        await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation' && row.pieceId === 'zeratul1', () => ({}), 'parameterized', 'player1');
        const aggregate = await checkpoint(branch);
        const cleanup = branch.runtime.lifecycle(aggregate.envelope.state, { eventKind: 'cleanup_and_refresh' });
        assert.equal(actor(cleanup.state).officialAbilityEffects.some(row => row.effectKind === 'targeted_melee_critical'), false);
        assert.equal(actor(cleanup.state,'watchers2').statuses.some(row => row.sourceDefinitionId === markId), false);
        assert.equal(cleanup.state.board.effectMarkers.some(row => row.sourceDefinitionId === markId), false);
        assert.equal(hidden(actor(cleanup.state)), true);
        await save(id + '/cleanup-product-result.json', cleanup);
        cases.push({ id, revision: aggregate.stateRevision, declaredAllocations: allocations,
          attackEvent: attack, attackStartRef: output + id + '/attack-start.json',
          criticalTargetSelectedByHost: id === 'unmarked' ? null : 'watchers2', cleanupScope: 'product_callback' });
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
console.log(JSON.stringify({ gate: 'verification', status: result.status,
  failures: result.failures.map(row => ({ step: row.step, kind: row.kind, message: row.message.slice(0,1500) })) }));
if (result.status !== 'passed') process.exitCode = 1;


if (process.exitCode !== 1 && process.argv.includes('--facts-and-legacy')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'facts-and-legacy'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'mark-source.json',
    contractVersion: 'T28-W3-07-conditional-target-identity-and-legacy-fight-v1',
  }, steps: [
    { name: 'consume', repairRef, openProduct, check: async product => {
      const branch = await product.branch('marked');
      try {
        const aggregate = await branch.native.store.loadRoom(roomId('marked'));
        const state = (await read(output + 'marked/checkpoint-r0.json')).envelope.state;
        const domain = branch.runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'fight' && row.pieceId === 'zeratul1');
        const parameters = { closeRanksMode: 'decline', allocations: [{ targetUnitId: 'watchers2', dice: 2 },
          { targetUnitId: 'stalker2', dice: 2 }], surgeTargetUnitId: 'watchers2' };
        assert.throws(() => branch.runtime.instantiate(state, domain, { ...parameters, criticalTargetUnitId: 'stalker2' }),
          /SELECTED_MELEE_EFFECT_TARGET_REQUIRED/);
        assert.throws(() => branch.runtime.instantiate(state, domain, { ...parameters,
          allocations: [{ targetUnitId: 'stalker2', dice: 4 }], surgeTargetUnitId: 'stalker2', criticalTargetUnitId: 'watchers2' }),
          /SELECTED_MELEE_EFFECT_TARGET_INVALID/);
        const auto = branch.runtime.instantiate(state, domain, parameters);
        const explicit = branch.runtime.instantiate(state, domain, { ...parameters, criticalTargetUnitId: 'watchers2' });
        assert.deepEqual(auto, explicit);
        assert.equal(auto.action.sourceAction.attackAction.meleePlan.fightChancePlan.criticalHitPlan.maximumBypassArmourDice, 2);
        const source = await product.branch('source');
        const targetControls = [];
        try {
          for (const kind of ['reserve', 'structure']) {
            const initial = structuredClone(source.authority.state);
            const target = actor(initial, 'watchers2');
            if (kind === 'reserve') { target.isOnField = false;target.isInReserves = true; }
            else target.isStructure = true;
            const menu = source.runtime.adapter.legalSpace(initial);
            const ability = menu.parameterDomains.find(row => row.definitionId === markId);
            assert.ok(ability); assert.equal(ability.parameterSchema.targetUnitId.enum.includes('watchers2'), false);
            targetControls.push({ kind, targetExcluded: true, scope: 'declared_query_counterexample' });
          }
        } finally { source.close(); }
        assert.deepEqual(await branch.native.store.loadRoom(roomId('marked')), aggregate);
        const saved = await save('facts-control.json', { wrongCriticalTargetRejected: true, unallocatedTargetRejected: true,
          uniqueTargetAutoAndExplicitExact: true, capacity: 2, targetControls, addedNativeTransitions: 0, modelCalls: 0 });
        return { evidenceRef: saved, checkpointRef: saved };
      } finally { branch.close(); }
    } },
    { name: 'successor', repairRef, openProduct, check: async product => {
      const sourceState = (await read(output + 'source/checkpoint-r1.json')).envelope.state;
      const nativeMarker = actor(sourceState, 'watchers2').statuses.find(row => row.sourceDefinitionId === markId);
      assert.ok(nativeMarker);
      assert.ok(sourceState.board.effectMarkers.some(row => row.statusEffectHash === nativeMarker.statusEffectHash));
      const cases = [];
      for (const id of ids.filter(id => id !== 'source')) {
        const branch = await product.branch(id);
        try {
          const aggregate = await branch.native.store.loadRoom(roomId(id));
          const restored = branch.runtime.lifecycle(aggregate.envelope.state, { eventKind: 'cleanup_and_refresh' });
          const saved = await read(output + id + '/cleanup-product-result.json');
          assert.deepEqual(restored, saved);
          assert.equal(saved.state.board.effectMarkers.some(row => row.statusEffectHash === nativeMarker.statusEffectHash), false);
          assert.equal(actor(saved.state).officialAbilityEffects.some(row => row.sourceDefinitionId === markId), false);
          assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), aggregate);
          cases.push({ id, nativeMarkerHash: nativeMarker.statusEffectHash, savedCleanupExactOnColdFactory: true,
            nativeMarkerRemovedAtCleanup: true, actorEffectRemoved: true, originalRoomUnchanged: true });
        } finally { branch.close(); }
      }
      const saved = await save('marker-cleanup-cold-control.json', { nativeMarkerCreationConfirmed: true, cases,
        cleanupScope: 'product_callback', addedNativeTransitions: 0, modelCalls: 0 });
      return { evidenceRef: saved, checkpointRef: saved };
    } },
    { name: 'coldRecovery', repairRef, openProduct: async () => ({ close() {} }), check: async () => {
      const cases = await read(output + 'legacy-progress.json').catch(error => { if (error.code === 'ENOENT') return []; throw error; });
      for (const target of [
        { folder: 'zeratul-after-action-hidden', local: 'combat/', room: 'wave2-zeratul-after-action-combat',
          release: 'wave3-zeratul-after-action-combat-v1', includeHits: true, queryPassive: true },
        { folder: 'nerazim-close-ranks-reactions', local: 'use/', room: 'wave2-nerazim-close-ranks-use',
          release: 'wave3-nerazim-close-ranks-use-v1', includeHits: false, queryPassive: false },
      ]) {
        if (cases.some(row => row.roomId === target.room)) continue;
        const product = registry(path.join(root, parent, target.folder));
        try {
          const context = await product.resolver.resolve({ releaseId: target.release, purpose: 'area_ability_component' });
          const base = parent + target.folder + '/' + target.local;
          const authority = await read(base + 'authority.json');
          const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: structuredClone(authority.state),
            definitionIds: authority.state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeMelee: true, includeHits: target.includeHits });
          assert.deepEqual(runtime.descriptor, await read(base + 'runtime.json'));
          if (target.queryPassive) assert.equal(runtime.query(authority.state, {
            queryKind: 'characteristic_status_projection', pieceId: 'zeratul1' }).result.gainsHiddenAfterCompletedAction, true);
          const native = openWave3EngineeringRoomV1({ directory: path.join(root, base), filename: 'room.sqlite',
            rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
          try {
            await native.restoreDependencies(target.room, authority);
            const aggregate = await native.store.loadRoom(target.room);
            const bundle = await native.store.loadReplayBundle(target.room);
            const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
            const checkpoints = (await fs.readdir(path.join(root, base))).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
            for (const name of checkpoints) {
              const expected = (await read(base + name)).envelope;
              const actual = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
              assert.equal(actual.ok, true, JSON.stringify(actual));assert.deepEqual(actual.envelope, expected);
            }
            assert.deepEqual(await native.store.loadRoom(target.room), aggregate);
            cases.push({ roomId: target.room, version: runtime.descriptor.runtimeVersion, receipts: receipts.length,
              checkpoints: checkpoints.length, allEnvelopesExact: true, originalRoomUnchanged: true });
            await save('legacy-progress.json', cases);
          } finally { native.close(); }
        } finally { product.close(); }
      }
      const saved = await save('legacy-control.json', cases);return { evidenceRef: saved, checkpointRef: saved };
    } },
  ] });
  console.log(JSON.stringify({ gate: 'facts-and-legacy', status: control.status,
    failures: control.failures.map(row => ({ step: row.step, kind: row.kind, message: row.message.slice(0,1500) })) }));
  if (control.status !== 'passed') process.exitCode = 1;
}


if (process.exitCode !== 1 && process.argv.includes('--hidden-target-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'hidden-target-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'source/authority.json',
    contractVersion: 'T28-W3-07-los-ability-hidden-acting-model-four-inch-v1',
  }, steps: [
    { name: 'consume', repairRef, openProduct, check: async product => {
      const branch = await product.branch('source');
      try {
        const aggregate = await branch.native.store.loadRoom(roomId('source'));
        const far = structuredClone(branch.authority.state);
        actor(far, 'stalker2').models[0].xInches = 25;
        const domainFor = state => branch.runtime.enumerate(state).parameterDomains.find(row => row.definitionId === markId);
        const targetIds = domain => (domain.sourceDomain || domain).parameterSchema.targetUnitId.enum;
        assert.ok(targetIds(domainFor(far)).includes('stalker2'), 'clear visible far enemy is selectable');
        actor(far, 'stalker2').statuses.push({ statusName: 'hidden', statusKind: 'status',
          declaredEngineeringCondition: true });
        const hiddenDomain = domainFor(far);
        const beforeRef = path.join(directory, 'hidden-target-before.json');
        try { await fs.access(beforeRef); } catch (error) { if (error.code !== 'ENOENT') throw error;
          await save('hidden-target-before.json', { kind: 'declared_query_counterexample', hiddenFarTargetIds: targetIds(hiddenDomain),
            actorCentre: [32,12], targetCentre: [25,12], physicalBasesMm: [40,80], rangeLimitInches: 4, addedNativeTransitions: 0 }); }
        assert.equal(targetIds(hiddenDomain).includes('stalker2'), false);
        const near = structuredClone(far);actor(near, 'stalker2').models[0].xInches = 28.7;
        assert.ok(targetIds(domainFor(near)).includes('stalker2'), 'near hidden enemy retains targeting eligibility');
        assert.throws(() => branch.runtime.instantiate(far, hiddenDomain, {
          activeUnitId: 'zeratul1', targetUnitId: 'stalker2', paymentCardInstanceIds: ['player1-tactical-1'] }),
          /CHARACTERISTIC_STATUS_TARGET/);
        assert.deepEqual(await branch.native.store.loadRoom(roomId('source')), aggregate);
        const saved = await save('hidden-target-control.json', { hiddenFarExcluded: true, hiddenFarInstantiationRejected: true,
          hiddenNearRetained: true, nonHiddenFarRetained: true, sameActingModelRangeAndLos: true,
          distanceAuthority: 'full physical-base nearest-edge geometry', originalRoomUnchanged: true,
          scope: 'declared_query_counterexamples', modelCalls: 0, addedNativeTransitions: 0 });
        return { evidenceRef: saved, checkpointRef: saved };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const branch = await product.branch('source');
      try { const saved = await save('hidden-target-source-replay.json', await replay(branch));return { evidenceRef: saved, checkpointRef: saved }; }
      finally { branch.close(); }
    } },
  ] });
  console.log(JSON.stringify({ gate: 'hidden-target-control', status: control.status,
    failures: control.failures.map(row => ({ step: row.step, kind: row.kind, message: row.message.slice(0,1500) })) }));
  if (control.status !== 'passed') process.exitCode = 1;
}
