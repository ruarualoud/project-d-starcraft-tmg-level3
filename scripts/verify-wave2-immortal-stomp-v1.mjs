import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialAbilityEffectIrCatalogueV1 } from '../packages/source-data/official-ability-effect-ir-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialMeleeFamilySourceBundleV2 } from '../packages/product-composition/official-melee-family-adapter-v1.mjs';
import { createOfficialSupplyLossLedgerV1 } from '../packages/rule-atoms/official-supply-loss-ledger-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1, completeWave3MeleePoolsV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const prior = parent + 'immortal-indomitable/';
const output = parent + 'immortal-stomp/';
const directory = path.join(root, output);
const definitionId = 'unit:immortal/stomp-combat-phase@1';
const specs = [{ id: 'single' }, { id: 'split' }];
const releaseId = id => 'wave3-u83-c84-r50-immortal-stomp-' + id + '-v1';
const roomId = id => 'wave2-immortal-stomp-' + id;
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
async function saved(name) {
  try { return await read(output + name); } catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, prior));
  try { return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-immortal-indomitable-outgoing-v1', purpose: 'ability_component' }); }
  finally { product.close(); }
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state, definitionIds: [], includeMelee: true });
}
async function createScene(context, spec) {
  const original = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state;
  const base = (await read(prior + 'outgoing/authority.json')).state;
  const candidatesBySide = structuredClone((await read(prior + 'compile.json')).cases[0].candidatesBySide);
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: original.officialRosterDisclosureDataBundle, includeMelee: true,
    meleeWeaponDefinitionIds: [definitionId] });
  const state = { ...roster.state, round: 1, phase: 'combat', activeSideKey: 'player2', firstPlayerSideKey: 'player1',
    engagementScale: 'Skirmish', armyBuildingEngagementScale: 'Skirmish', board: structuredClone(base.board), log: [],
    officialModelGapTransitPolicy: structuredClone(base.officialModelGapTransitPolicy),
    officialStatusStayInPlayDataBundle: structuredClone(base.officialStatusStayInPlayDataBundle),
    officialMissionRuntimeDescriptor: structuredClone(base.officialMissionRuntimeDescriptor),
    supplyLossLedger: createOfficialSupplyLossLedgerV1({ round: 1, rulesRuntimeHash: base.officialMissionRuntimeDescriptor.runtimeHash }),
    phaseFirstActorByRound: { '1:combat': { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player2' } } };
  const immortal = state.pieces.find(row => row.id === 'immortal');
  const marines = state.pieces.find(row => row.id === 'marines');
  const blockers = state.pieces.find(row => row.id === 'blockers');
  const contactRight = 16 + immortal.models[0].baseWidthInches / 2 + marines.models[0].baseWidthInches / 2 + 0.5;
  const contactLeft = 16 - immortal.models[0].baseWidthInches / 2 - blockers.models[0].baseWidthInches / 2 - 0.5;
  for (const piece of state.pieces) {
    piece.isOnField = true;
    piece.isInReserves = false;
    piece.deploymentStatus = 'declared_engineering_placement';
    piece.models.forEach((model, index) => {
      let x; let y;
      if (piece.id === 'immortal') { x = 16; y = 12; }
      else if (piece.id === 'marines') { x = contactRight + index % 2 * (model.baseWidthInches + 0.1);
        y = 12 + Math.floor(index / 2) * (model.baseDepthInches + 0.1); }
      else if (piece.id === 'blockers' && spec.id === 'split') { x = contactLeft; y = 12 + index * (model.baseDepthInches + 0.1); }
      else if (piece.id === 'blockers') { x = 8 + index * (model.baseWidthInches + 0.1); y = 28; }
      else { x = 25 + index * (model.baseWidthInches + 0.1); y = 29; }
      Object.assign(model, { isOnField: true, xInches: x, yInches: y });
    });
  }
  return { state, candidatesBySide };
}
function parametersFor(spec) {
  return { closeRanksMode: 'decline', allocations: spec.id === 'single'
    ? [{ targetUnitId: 'marines', dice: 3 }]
    : [{ targetUnitId: 'marines', dice: 2 }, { targetUnitId: 'blockers', dice: 1 }] };
}
function queryFight(runtime, state, spec) {
  return runtime.query(state, { queryKind: 'melee_action_preview', actionType: 'fight', pieceId: 'immortal',
    weaponName: 'Stomp', parameters: parametersFor(spec) });
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec) {
    const context = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'ability_component' });
    const authority = await read(output + spec.id + '/authority.json');
    const runtime = runtimeFor(context, authority.state);
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, spec.id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, close: () => native.close() };
  } };
}

await fs.mkdir(directory, { recursive: true });
if (process.argv.includes('--capture-red')) {
  const context = await sourceProduct();
  const scene = await createScene(context, specs[0]);
  const sourceBundle = createOfficialMeleeFamilySourceBundleV2({
    catalogue: createOfficialAbilityEffectIrCatalogueV1({ dataset: context.dataset, identityCatalogue: context.resources.abilityIdentities }),
    definitionIds: [definitionId], attackProfileCatalogueV2: scene.state.officialAttackProfileCatalogueV2 });
  let actualError;
  try { runtimeFor(context, scene.state); } catch (error) { actualError = error.message; }
  assert.ok(actualError, 'old composition must reproduce the missing standalone melee weapon path');
  await save('red.json', { sourceBundle, actualError,
    sourceFactoryProducedMeleeWeaponBundle: Boolean(scene.state.officialMeleeWeaponSourceBundle),
    modelCalls: 0, nativeActionsAdded: 0 });
  console.log(JSON.stringify({ status: 'red_captured', actualError }));
  process.exit(0);
}

function rawAttack(action) {
  let source = action;
  while (source && !source.meleePlan) source = source.attackAction || source.sourceAction;
  assert.ok(source?.meleePlan);
  return source;
}

const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'red.json',
  contractVersion: 'T28-W3-07-formal-melee-weapon-ir-stomp-native-single-split-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const source = context.dataset.recordsByKey['army_units:immortal'].payload.upgrades.find(row => row.name === 'Stomp');
    assert.equal(source.description, 'RANGE: E | TARGET: Ground | RoA: 3 | HIT: 3+ | DMG: 1\nSURGE: -');
    const evidenceRef = await save('read.json', { source, red: await read(output + 'red.json'),
      scope: 'declared_skirmish_500_formal_melee_weapon_ir_single_and_split_targets', fullMatch: false, modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef: 'scripts/verify-wave2-immortal-stomp-v1.mjs#rules-canonical-allocation-order', openProduct: sourceProduct, check: async context => {
    const cases = [];
    for (const spec of specs) {
      const { state, candidatesBySide } = await createScene(context, spec);
      const runtime = runtimeFor(context, state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.10.0');
      assert.equal(runtime.descriptor.currentProductAbilityExactCount, 1);
      assert.deepEqual(runtime.meleeWeaponBundle, state.officialMeleeWeaponSourceBundle);
      assert.equal(runtime.catalogue.definitions.find(row => row.definitionId === definitionId).execution.status, 'executable_exact');
      assert.equal(runtime.weaponAdapter.descriptor.adapterVersion, '1.1.0');
      const snapshot = JSON.stringify(state);
      const query = queryFight(runtime, state, spec);
      assert.equal(query.result.action.sourceDefinitionId, definitionId);
      const action = rawAttack(query.result.action);
      assert.equal(action.meleePlan.attackDice, 3);
      assert.equal(action.meleePlan.printedRateOfAttack, 3);
      assert.deepEqual(action.meleePlan.allocations, parametersFor(spec).allocations
        .sort((left, right) => left.targetUnitId.localeCompare(right.targetUnitId)));
      const profile = state.officialAttackProfileCatalogueV2.profilesByProfileKey[action.meleePlan.profileKey];
      assert.equal(profile.hitThreshold, 3); assert.equal(profile.damage, 1);
      const crossed = structuredClone(query.result.action);
      crossed.sourceDefinitionId = 'unit:immortal/left-photon-disruptor-assault-phase@1';
      assert.throws(() => runtime.apply(state, crossed, {}), /WEAPON_BINDING_INVALID/);
      const wrong = structuredClone(state);
      wrong.officialMeleeWeaponSourceBundle.routes[0].sourceProfileHash = '0'.repeat(64);
      assert.throws(() => runtimeFor(context, wrong), /MELEE_WEAPON_SOURCE_MISMATCH/);
      const empty = structuredClone(state);
      delete empty.officialMeleeWeaponSourceBundle;
      assert.throws(() => runtimeFor(context, empty), /DEFINITION_SELECTION_INVALID/);
      const domain = runtime.enumerate(state).parameterDomains.find(row => row.pieceId === 'immortal' && row.weaponName === 'Stomp');
      assert.ok(domain);
      const parameters = parametersFor(spec);
      parameters.allocations[0].dice++;
      assert.throws(() => runtime.instantiate(state, domain, parameters), /ALLOCATION_INVALID/);
      const inspected = runtime.melee.inspectContext(state, action);
      const rolls = inspected.targets.flatMap(row => [...Array(row.layout.hit).fill(6), ...Array(row.layout.surge || 0).fill(1),
        ...Array(row.layout.armour).fill(1), ...Array(row.layout.evade).fill(1)]);
      const fixed = runtime.melee.resolveChance(state, action, { chanceReveals: rolls });
      assert.equal(fixed.rows.reduce((sum, row) => sum + row.resolution.totalDamage, 0), 3);
      assert.equal(fixed.rows.find(row => row.targetUnitId === 'marines').casualtyDomain.casualtyCount, 1);
      assert.equal(JSON.stringify(state), snapshot);
      const descriptorRef = await save(spec.id + '/runtime.json', runtime.descriptor);
      const m = context.manifest;
      const manifest = createOfficialReleaseManifestV2({ releaseId: releaseId(spec.id), dataset: context.dataset, snapshot: context.snapshot,
        sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
        sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
        components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: '3.10.0',
          integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
      const product = registry();
      try {
        product.resolver.register(manifest);
        const resolved = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'ability_component' });
        await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
          scenario: { scale: 500, fullMatch: false, placementAndPhaseDeclared: true, targetAllocation: spec.id,
            closeRanksMode: 'decline' } }));
      } finally { product.close(); }
      cases.push({ id: spec.id, candidatesBySide, audits: state.armyCompositionUpgradeAuditsBySide,
        query, profile, fixedRollCounterfactual: { rolls, result: fixed, nativeReceiptCreated: false },
        irExecution: runtime.catalogue.definitions.find(row => row.definitionId === definitionId).execution });
    }
    const combinedState = (await createScene(context, specs[0])).state;
    const combined = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: combinedState,
      definitionIds: [], includeMelee: true, includeRanged: true,
      weaponDefinitionIds: ['unit:immortal/left-photon-disruptor-assault-phase@1', 'unit:immortal/right-photon-disruptor-assault-phase@1'] });
    assert.equal(combined.descriptor.currentProductAbilityExactCount, 3);
    assert.equal(combined.weaponAdapter.descriptor.coveredDefinitionCount, 3);
    for (const id of [definitionId, 'unit:immortal/left-photon-disruptor-assault-phase@1', 'unit:immortal/right-photon-disruptor-assault-phase@1']) {
      assert.equal(combined.catalogue.definitions.find(row => row.definitionId === id).execution.status, 'executable_exact');
    }
    const evidenceRef = await save('compile.json', { cases, rangedMeleeShareOneAdapter: true,
      combinedDefinitions: 3, sourceTamperAndOverAllocationRejected: true });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'consume', openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const previous = await saved(spec.id + '/consume.json');
      if (previous) { cases.push(previous); continue; }
      const branch = await product.branch(spec);
      try {
        const { native, runtime } = branch;
        const credentials = await native.create(roomId(spec.id), branch.authority);
        const query = queryFight(runtime, branch.authority.state, spec);
        const applied = await native.commit({ roomId: roomId(spec.id), credential: credentials.player2, operationKey: 'stomp-hit-pool',
          select: row => row.actionType === 'fight' && row.pieceId === 'immortal' && row.weaponName === 'Stomp',
          parameters: () => parametersFor(spec) });
        assert.deepEqual(applied.preview.core.action, query.result.action);
        assert.equal(applied.preview.core.action.sourceDefinitionId, definitionId);
        const current = await native.store.loadRoom(roomId(spec.id));
        assert.equal(current.envelope.state.pendingOfficialMeleePoolChoice.attackAction.meleePlan.attackDice, 3);
        await save(spec.id + '/hit-checkpoint.json', { envelope: current.envelope });
        const value = { id: spec.id, revision: current.stateRevision, nativeHitPoolRolled: true,
          sourceDefinitionId: definitionId, queryEqualsNative: true, idempotentReplayVerified: applied.idempotentReplayVerified };
        await save(spec.id + '/consume.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('consume.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'successor', openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const previous = await saved(spec.id + '/successor.json');
      if (previous) { cases.push(previous); continue; }
      const branch = await product.branch(spec);
      try {
        const { native, runtime } = branch;
        const credentials = await native.create(roomId(spec.id), branch.authority);
        let current = await completeWave3MeleePoolsV1({ directory: path.join(directory, spec.id), native, runtime,
          roomId: roomId(spec.id), credentials, operationPrefix: 'stomp-pool' });
        const events = current.envelope.state.log.flatMap(row => row.events || []).filter(row =>
          row.type === 'close_combat_attack' && row.pieceId === 'immortal');
        assert.equal(events.length, spec.id === 'single' ? 1 : 2);
        for (const event of events) {
          assert.equal(event.weaponName, 'Stomp'); assert.equal(event.stages.hitThreshold, 3);
          assert.equal(event.stages.damagePerDie, 1);
          assert.equal(event.stages.hitRolls.length, parametersFor(spec).allocations.find(row => row.targetUnitId === event.targetId).dice);
        }
        assert.equal(current.envelope.state.pieces.find(row => row.id === 'immortal').activatedPhases.combat, true);
        if (current.envelope.state.activeSideKey === 'player2') await native.commit({ roomId: roomId(spec.id),
          credential: credentials.player2, operationKey: 'finish-activation', select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
        current = await native.store.loadRoom(roomId(spec.id));
        assert.equal(current.envelope.state.activeSideKey, 'player1');
        const menu = await native.room.legalSpace({ roomId: roomId(spec.id), seatToken: credentials.player1.seatToken });
        assert.equal(menu.ok, true, JSON.stringify(menu));
        assert.ok(menu.legalSpace.parameterDomains.length || menu.legalSpace.finiteActions.length);
        await save(spec.id + '/checkpoint.json', { envelope: current.envelope });
        const value = { id: spec.id, revision: current.stateRevision, events, nextSide: 'player1', nextMenuAvailable: true,
          casualties: events.flatMap(row => row.casualtyModelIds),
          units: current.envelope.state.pieces.map(row => ({ id: row.id, models: row.currentModels, supply: row.currentSupply,
            damageMarker: row.damageMarker })) };
        await save(spec.id + '/successor.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('successor.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        const { native } = branch;
        await native.create(roomId(spec.id), branch.authority);
        const bundle = await native.store.loadReplayBundle(roomId(spec.id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const checkpoints = (await fs.readdir(path.join(directory, spec.id))).filter(name => name.endsWith('checkpoint.json'));
        for (const name of checkpoints) {
          const checkpoint = await read(output + spec.id + '/' + name);
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope,
            journal: receipts.slice(0, checkpoint.envelope.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, checkpoint.envelope);
        }
        assert.deepEqual((await native.store.loadRoom(roomId(spec.id))).envelope, (await read(output + spec.id + '/checkpoint.json')).envelope);
        cases.push({ id: spec.id, receipts: receipts.length, checkpoints, fullReplayExact: true });
      } finally { branch.close(); }
    }
    const previous = registry(path.join(root, prior));
    const legacy = [];
    try {
      for (const id of ['outgoing', 'incoming']) {
        const context = await previous.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-immortal-indomitable-' + id + '-v1', purpose: 'ability_component' });
        const authority = await read(prior + id + '/authority.json');
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state,
          definitionIds: ['unit:immortal/indomitable-assault-phase@1'], includeRanged: true, includePrecisionChoices: true,
          includeArmourChoices: true, weaponDefinitionIds: ['unit:immortal/left-photon-disruptor-assault-phase@1',
            'unit:immortal/right-photon-disruptor-assault-phase@1'] });
        assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
        const native = openWave3EngineeringRoomV1({ directory: path.join(root, prior, id), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const oldId = 'wave2-immortal-indomitable-' + id;
          const before = await native.store.loadRoom(oldId);
          await native.restoreDependencies(oldId, authority);
          const bundle = await native.store.loadReplayBundle(oldId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, before.envelope);
          assert.deepEqual(await native.store.loadRoom(oldId), before);
          legacy.push({ id, receipts: receipts.length, originalRoomUnchanged: true, fullReplayExact: true });
        } finally { native.close(); }
      }
    } finally { previous.close(); }
    const oldMeleeFolder = parent + 'heavy-plating-melee/';
    const oldMelee = registry(path.join(root, oldMeleeFolder));
    try {
      for (const id of ['single', 'split']) {
        const context = await oldMelee.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-heavy-plating-melee-' + id + '-v1', purpose: 'ability_component' });
        const authority = await read(oldMeleeFolder + id + '/authority.json');
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state,
          definitionIds: ['unit:siege_tank/heavy-plating-any-phase@1'], includeMelee: true });
        assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
        const native = openWave3EngineeringRoomV1({ directory: path.join(root, oldMeleeFolder, id), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const oldId = 'wave2-heavy-plating-melee-' + id;
          const before = await native.store.loadRoom(oldId);
          await native.restoreDependencies(oldId, authority);
          const bundle = await native.store.loadReplayBundle(oldId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, before.envelope);
          assert.deepEqual(await native.store.loadRoom(oldId), before);
          legacy.push({ id: 'melee-' + id, receipts: receipts.length, originalRoomUnchanged: true, fullReplayExact: true });
        } finally { native.close(); }
      }
    } finally { oldMelee.close(); }
    const evidenceRef = await save('cold-recovery.json', { cases, legacy });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;
