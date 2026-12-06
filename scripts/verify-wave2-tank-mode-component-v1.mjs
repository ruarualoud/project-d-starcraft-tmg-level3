import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2,
  bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialStandardRoomInitialStateAuthorityV1 } from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import { createOfficialAbilityEffectIrCatalogueV1 } from '../packages/source-data/official-ability-effect-ir-v1.mjs';
import { createOfficialSiegeModeDataBundleV2 } from '../packages/source-data/official-status-stay-in-play-data-bundle-v1.mjs';
import { resolveOfficialSiegeModeRulesV1, resolveOfficialSiegeModeReserveRemovalV1 } from '../packages/rule-atoms/official-status-stay-in-play-rules-kernel-v1.mjs';
import { openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const directory = path.join(root, 'build/ticket-28-wave2-capabilities-20261113-v1/tank-mode');
const repairMode = process.argv.includes('--heal-repair');
const sourceReleaseId = 'wave3-u83-c84-r50-tank-mode-component-v1';
const releaseId = sourceReleaseId + (repairMode ? '-heal-v2' : '');
const roomId = 'wave2-tank-mode-component' + (repairMode ? '-heal-v2' : '');
const roomFilename = repairMode ? 'heal-recovery-room.sqlite' : 'room.sqlite';
const artifactName = name => repairMode ? 'heal-' + name : name;
const read = async ref => JSON.parse(await fs.readFile(path.resolve(root, ref), 'utf8'));
const save = async (name, value) => {
  const file = path.join(directory, artifactName(name));
  await atomicWrite(file, JSON.stringify(value, null, 2) + '\n');
  return file;
};
const ref = name => path.relative(root, path.join(directory, artifactName(name)));
function openRegistry() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
  return { store, resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function openProduct() {
  const registry = openRegistry();
  try {
    const context = await registry.resolver.resolve({ releaseId, purpose: 'ability_component' });
    const selection = await read(ref('selection.json'));
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds: selection.definitionIds });
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const bound = bindOfficialReleaseRulesRuntimeV2({ context, runtime });
    const native = openWave3EngineeringRoomV1({ directory, filename: roomFilename, rulesRuntime: bound });
    return { ...registry, context, runtime, native, close: () => { native.close(); registry.close(); } };
  } catch (error) { registry.close(); throw error; }
}
function siege(state) {
  return resolveOfficialSiegeModeRulesV1({ state, statusStayInPlayDataBundle: state.officialStatusStayInPlayDataBundle,
    pieceId: 'tank-1', procedureKind: 'evaluate_siege_mode_rules', rulesOwnedStateRequested: true });
}
function payment(domain, state) {
  const factionCard = state.cardResources[domain.sideKey].find(card => card.cardKind === 'faction');
  return { activeUnitId: 'tank-1', paymentCardInstanceIds: domain.parameterSchema.paymentCardInstanceIds.enum
    .find(ids => ids.length === 1 && ids[0] === factionCard.cardInstanceId) };
}
function conditionalState(stateInput) {
  const state = structuredClone(stateInput);
  state.round = 1;
  state.phase = 'movement';
  state.activeSideKey = 'player1';
  state.board = { widthInches: 36, heightInches: 36, tokens: [], effectMarkers: [], terrain: [] };
  state.log = [];
  for (const piece of state.pieces) {
    piece.isOnField = true;
    piece.isInReserves = false;
    for (const [index, model] of piece.models.entries()) {
      model.isOnField = true;
      model.xInches = piece.sideKey === 'player1' ? 10 : 24 + index % 3 * 1.5;
      model.yInches = piece.sideKey === 'player1' ? 10 : 20 + Math.floor(index / 3) * 1.5;
    }
  }
  const tank = state.pieces.find(piece => piece.id === 'tank-1');
  tank.damageMarker = 2;
  tank.models[0].damage = 2;
  tank.models[0].remainingWounds -= 2;
  return state;
}
function authority(context, state) {
  const body = { source: 'server_factory', releaseId: context.manifest.releaseId,
    releaseManifestHash: context.manifest.manifestHash, dataVersion: '83/84/50', state,
    dependencies: {
      sourceSnapshot: { artifactId: 'wave3-frozen-command-center', content: context.snapshot },
      dataSnapshot: { artifactId: 'wave3-selected-characteristic-component-data', content: {
        normalizedDatasetHash: context.dataset.datasetHash, sourceSnapshotHash: context.snapshot.snapshotHash,
        releaseManifest: context.manifest, combat: state.officialCombatProfileBundle,
        unitFacts: state.officialUnitCardSupplyDataBundle, cards: state.officialCardBuildPaymentDataBundle } },
      geometryArtifact: { artifactId: 'wave3-source-geometry', content: state.officialModelBaseGeometryDataBundle },
    }, serverSeatPlan: ['player1', 'player2'].map(seatKey => ({
      seatKey, label: seatKey, roleMode: 'player', principalType: 'human' })),
    conditionalEngineeringScenario: { battlefieldPlacementAndRoundAreDeclared: true,
      deploymentActionsExecuted: false, completeMatch: false }, trainingTruth: false };
  return { ...body, receiptHash: hash(body) };
}

await fs.mkdir(directory, { recursive: true });
if (repairMode) {
  // The old r1 API result is a public summary, not a restorable state. Retain
  // that failed Room and initialize a versioned engineering branch from the
  // already-compiled roster. Exactly one deterministic mode action restores
  // the required prefix. The successful data/compile/consume gates stay saved.
  const registry = openRegistry();
  try {
    const context = await registry.resolver.resolve({ releaseId: sourceReleaseId, purpose: 'ability_component' });
    const selection = await read(path.relative(root, path.join(directory, 'selection.json')));
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds: selection.definitionIds });
    await save('runtime.json', runtime.descriptor);
    await save('selection.json', selection);
    const manifest = context.manifest;
    const nextManifest = createOfficialReleaseManifestV2({ releaseId, snapshot: context.snapshot, dataset: context.dataset,
      sourceRevision: await read(manifest.source.sourceRevisionRef), snapshotRef: manifest.source.snapshotRef,
      datasetRef: manifest.source.datasetRef, sourceRevisionRef: manifest.source.sourceRevisionRef,
      referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref: ref('runtime.json'),
        version: runtime.descriptor.runtimeVersion, integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
    registry.resolver.register(nextManifest);
    const nextContext = await registry.resolver.resolve({ releaseId, purpose: 'ability_component' });
    const original = await read(path.relative(root, path.join(directory, 'authority.json')));
    const state = structuredClone(original.state);
    state.officialStatusStayInPlayDataBundle = createOfficialSiegeModeDataBundleV2({ context: nextContext });
    assert.deepEqual(state.pieces, original.state.pieces);
    assert.deepEqual(state.cardResources, original.state.cardResources);
    await save('authority.json', authority(nextContext, state));
    await save('recovery-origin.json', { sourceReleaseId, releaseId,
      originalRoomId: 'wave2-tank-mode-component', originalRoomRetained: true,
      originalFailureRef: ref('verification/boundary.json').replace('heal-verification', 'verification'),
      actualRecoverySource: 'saved_compiled_authority', nativeModePrefixActionsRequired: 1,
      originalGameplayInitializationRetained: true, runtimeVersion: runtime.descriptor.runtimeVersion });
  } finally { registry.close(); }
}
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'),
  identity: { factoryModule: 'packages/product-composition/official-release-roster-state-v2.mjs',
    factoryExport: 'createOfficialReleaseRosterStateV2',
    sourceRef: 'content/source-releases/wave3-20261112-unit-characteristics-release-v2.json',
    contractVersion: 'T28-W3-07-tank-mode-native-component-v1' }, steps: [
    { name: 'read', openProduct: async () => ({
      dataset: await read('build/ticket-28-wave3-release-context-20261112-v1/legacy-dataset.json'),
      snapshot: await read('build/ticket-28-wave3-release-context-20261112-v1/legacy-snapshot.json'),
      previous: await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json'),
    }), check: async ({ dataset, snapshot, previous }) => {
      const current = createOfficialStandardRoomInitialStateAuthorityV1({ dataset, snapshot });
      for (const key of ['officialRosterDisclosureDataBundle', 'officialCharacteristicStatusFamilySourceBundle']) {
        assert.deepEqual(current.state[key], previous.state[key]);
      }
      const evidenceRef = await save('read.json', { oldSourceAndStatusBundlesUnchanged: true,
        disclosureHash: current.state.officialRosterDisclosureDataBundle.bundleHash,
        characteristicHash: current.state.officialCharacteristicStatusFamilySourceBundle.bundleHash });
      return { evidenceRef, checkpointRef: evidenceRef };
    } },
    { name: 'compile', repairRef: 'T28-W3-07-fixture-use-resolved-immutable-release',
      openProduct: async () => ({ manifest: await read(
      'content/source-releases/wave3-20261112-unit-characteristics-release-v2.json') }),
      check: async ({ manifest }) => {
        const [dataset, snapshot, sourceRevision] = await Promise.all([
          read(manifest.source.datasetRef), read(manifest.source.snapshotRef), read(manifest.source.sourceRevisionRef) ]);
        const resources = Object.fromEntries(await Promise.all(Object.entries(manifest.components).map(async ([key, component]) =>
          [key, await read(component.ref)])));
        const context = { manifest, dataset, snapshot, resources };
        const catalogue = createOfficialAbilityEffectIrCatalogueV1({ dataset, identityCatalogue: resources.abilityIdentities });
        const definitionIds = [['army_units:siege_tank', 'Mode Transformation'], ['tactical_cards:factory__tech_lab_', 'Field Repair']]
          .map(([recordKey, name]) => {
            const definition = catalogue.definitions.find(row => row.recordKey === recordKey && row.definitionName === name);
            assert.ok(definition, `${recordKey}:${name}`);
            return definition.definitionId;
          });
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds });
        await save('runtime.json', runtime.descriptor);
        await save('selection.json', { definitionIds, sourceDefinitions: runtime.bundle.routes });
        const nextManifest = createOfficialReleaseManifestV2({ releaseId, snapshot, dataset, sourceRevision,
          snapshotRef: manifest.source.snapshotRef, datasetRef: manifest.source.datasetRef,
          sourceRevisionRef: manifest.source.sourceRevisionRef, referenceSources: manifest.source.references,
          sourcePolicy: manifest.source.policy, components: { ...manifest.components,
            rulesRuntime: { ref: ref('runtime.json'), version: runtime.descriptor.runtimeVersion,
              integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
        const registry = openRegistry();
        let sourceContext;
        try {
          registry.resolver.register(nextManifest);
          sourceContext = await registry.resolver.resolve({ releaseId, purpose: 'ability_component' });
        } finally { registry.close(); }
        const oldAuthority = await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json');
        const candidatesBySide = {
          player1: { sideKey: 'player1', scaleId: 'Skirmish', mineralBudget: 500,
            factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:factory__tech_lab_'],
            units: [{ unitInstanceId: 'tank-1', recordKey: 'army_units:siege_tank', compositionKind: 'small',
              upgrades: [{ upgradeName: 'Mode Transformation' }] }] },
          player2: { sideKey: 'player2', scaleId: 'Skirmish', mineralBudget: 500,
            factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: [],
            units: [{ unitInstanceId: 'marine-1', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] }] },
        };
        const setup = createOfficialReleaseRosterStateV2({ context: sourceContext, candidatesBySide,
          legacyDisclosurePolicy: oldAuthority.state.officialRosterDisclosureDataBundle });
        const state = conditionalState(setup.state);
        state.officialCharacteristicStatusFamilySourceBundle = runtime.bundle;
        state.officialStatusStayInPlayDataBundle = createOfficialSiegeModeDataBundleV2({ context: sourceContext });
        const tank = state.pieces.find(piece => piece.id === 'tank-1');
        assert.equal(tank.currentSupply, 2);
        assert.equal(tank.sizeCharacteristic, 2);
        assert.equal(tank.models[0].baseWidthInches, 5.906);
        assert.ok(tank.equipment.some(row => row.equipmentName === 'Shock Cannon'));
        assert.ok(tank.selectedUpgradeNames.includes('Mode Transformation'));
        assert.deepEqual(siege(state).profileEligibility.filter(row => row.eligible).map(row => row.profileName).sort(),
          ['Rolling Over', 'Twin Cannon']);
        const source = authority(sourceContext, state);
        await save('authority.json', source);
        const evidenceRef = await save('compile.json', { rosterConstructionHash: setup.rosterConstructionHash,
          tank, definitionIds, fullSourceDefinitions: catalogue.definitions.length,
          registeredDefinitions: runtime.bundle.routeCount, completeMatch: false });
        return { evidenceRef, checkpointRef: ref('authority.json') };
      } },
    { name: 'consume', repairRef: 'T28-W3-07-fixture-derive-actual-faction-card-instance',
      openProduct, check: async ({ native, runtime }) => {
      const source = await read(ref('authority.json'));
      const credentials = await native.create(roomId, source);
      const aggregate = await native.store.loadRoom(roomId);
      const state = aggregate.envelope.state;
      const domains = runtime.enumerate(state, { sideKey: 'player1' }).parameterDomains;
      const domain = domains.find(row => row.abilityName === 'Mode Transformation');
      assert.ok(domain);
      const parameters = payment(domain, state);
      assert.deepEqual(parameters.paymentCardInstanceIds,
        [state.cardResources.player1.find(card => card.cardKind === 'faction').cardInstanceId]);
      const before = hash(state);
      const query = runtime.query(state, { queryKind: 'instantiate_parameterized_action',
        domainId: domain.sourceDomain.domainId, parameters });
      assert.equal(query.precision, 'exact');
      assert.equal(hash(state), before);
      assert.throws(() => runtime.instantiate(state, domain, { ...parameters, sizeCharacteristic: 99 }),
        /CHARACTERISTIC_COMPONENT_SEMANTIC_PARAMETERS_REQUIRED/);
      assert.throws(() => runtime.instantiate(state, domain, { ...parameters, paymentCardInstanceIds: [] }),
        /CHARACTERISTIC_STATUS_PAYMENT_SELECTION_INVALID/);
      const noUpgrade = structuredClone(state);
      noUpgrade.pieces.find(piece => piece.id === 'tank-1').selectedUpgradeNames = [];
      noUpgrade.pieces.find(piece => piece.id === 'tank-1').equipment = [];
      assert.ok(!runtime.enumerate(noUpgrade, { sideKey: 'player1' }).parameterDomains.some(row => row.abilityName === 'Mode Transformation'));
      const result = await native.commit({ roomId, credential: credentials.player1, operationKey: 'gain-mode',
        select: row => row.abilityName === 'Mode Transformation', parameters: row => payment(row, state) });
      const after = await native.store.loadRoom(roomId);
      const tank = after.envelope.state.pieces.find(piece => piece.id === 'tank-1');
      assert.equal(tank.sizeCharacteristic, 3);
      assert.equal(tank.statuses.filter(row => row.statusName === 'siege_mode').length, 1);
      assert.equal(after.stateRevision, 1);
      assert.equal(after.envelope.state.cardResources.player1.find(row => row.cardKind === 'faction').readiness, 'exhausted');
      const rules = siege(after.envelope.state);
      assert.equal(rules.siegeModeActive, true);
      assert.deepEqual(rules.forbiddenActionTypes, ['charge', 'close_ranks', 'disengage', 'move', 'run']);
      assert.deepEqual(rules.profileEligibility.filter(row => row.eligible).map(row => row.profileName), ['Shock Cannon']);
      assert.equal(rules.currentOfficialCarrierAvailable, true);
      assert.ok(!runtime.enumerate(after.envelope.state, { sideKey: 'player1' }).parameterDomains.some(row => row.abilityName === 'Mode Transformation'));
      assert.throws(() => runtime.instantiate(after.envelope.state, domain, parameters), /CHARACTERISTIC_COMPONENT_DOMAIN_STALE/);
      const evidenceRef = await save('consume.json', { revision: after.stateRevision, queryAction: query.result.action,
        appliedSourceAction: result.preview.core.action.sourceAction,
        tank, rules, idempotentReplayVerified: result.idempotentReplayVerified });
      await save('native-r1-checkpoint.json', { envelope: after.envelope,
        sourceRoomId: roomId, signatureReceipt: result.result.receipt });
      return { evidenceRef, checkpointRef: ref('native-r1-checkpoint.json') };
    } },
    { name: 'successor', repairRef: repairMode ? 'T28-W3-07-native-heal-wound-projection-v2' : undefined,
      openProduct, check: async ({ native, runtime, context }) => {
      const credentials = await native.create(roomId, await read(ref('authority.json')));
      if (repairMode) {
        const before = await native.store.loadRoom(roomId);
        await native.commit({ roomId, credential: credentials.player1, operationKey: 'gain-mode-prefix',
          select: row => row.abilityName === 'Mode Transformation',
          parameters: row => payment(row, before.envelope.state) });
        const prefix = await native.store.loadRoom(roomId);
        await save('native-r1-checkpoint.json', { sourceRoomId: roomId, envelope: prefix.envelope });
      }
      const preRepair = await native.store.loadRoom(roomId);
      const repairDomain = runtime.enumerate(preRepair.envelope.state, { sideKey: 'player1' }).parameterDomains
        .find(row => row.abilityName === 'Field Repair');
      assert.ok(repairDomain);
      assert.throws(() => runtime.query(preRepair.envelope.state, { queryKind: 'instantiate_parameterized_action',
        domainId: repairDomain.sourceDomain.domainId,
        parameters: { activeUnitId: 'tank-1', paymentCardInstanceIds: [], targetUnitId: 'marine-1' } }),
      /CHARACTERISTIC_STATUS_TARGET_SELECTION_INVALID/);
      const result = await native.commit({ roomId, credential: credentials.player1, operationKey: 'repair-after-mode',
        select: row => row.abilityName === 'Field Repair',
        parameters: () => ({ activeUnitId: 'tank-1', paymentCardInstanceIds: [] }) });
      const saved = await native.store.loadRoom(roomId);
      const tank = saved.envelope.state.pieces.find(piece => piece.id === 'tank-1');
      assert.equal(tank.damageMarker, 0);
      assert.equal(tank.models[0].remainingWounds, 14);
      assert.equal(tank.sizeCharacteristic, 3);
      assert.equal(saved.stateRevision, 2);
      const cleanup = runtime.adapter.lifecycle(saved.envelope.state, { eventKind: 'cleanup_and_refresh' });
      assert.equal(siege(cleanup).siegeModeActive, true);
      // A separately declared next-movement window reuses the native r2 result.
      // This checks mode loss, without claiming that a whole round was played.
      const next = structuredClone(cleanup);
      next.round = 2;
      delete next.selectedRosterActivationWindow;
      for (const card of next.cardResources.player1) card.readiness = 'ready';
      const lossAuthority = authority(context, next);
      await save('loss-authority.json', lossAuthority);
      const lossId = roomId + '-next-window';
      const lossCredentials = await native.create(lossId, lossAuthority);
      await native.commit({ roomId: lossId, credential: lossCredentials.player1, operationKey: 'lose-mode',
        select: row => row.abilityName === 'Mode Transformation', parameters: row => payment(row, next) });
      const lost = await native.store.loadRoom(lossId);
      const normalTank = lost.envelope.state.pieces.find(piece => piece.id === 'tank-1');
      assert.equal(normalTank.sizeCharacteristic, 2);
      assert.equal(siege(lost.envelope.state).siegeModeActive, false);
      assert.equal(lost.envelope.state.board.effectMarkers.filter(row => row.label === 'siege_mode').length, 0);
      const returned = structuredClone(saved.envelope.state);
      const reserveTank = returned.pieces.find(piece => piece.id === 'tank-1');
      reserveTank.isOnField = false;
      reserveTank.isInReserves = true;
      const removal = resolveOfficialSiegeModeReserveRemovalV1({ state: returned,
        statusStayInPlayDataBundle: returned.officialStatusStayInPlayDataBundle, pieceId: reserveTank.id,
        procedureKind: 'remove_siege_mode_on_reserve', rulesOwnedStateRequested: true });
      assert.equal(removal.mutation.piecePatches[0].set.sizeCharacteristic, 2);
      assert.equal(removal.mutation.removeEffectMarkerIds.length, 1);
      const evidenceRef = await save('successor.json', { revision: saved.stateRevision, tank,
        fieldRepairIdempotent: result.idempotentReplayVerified, modeSurvivesCleanup: true,
        nextWindowLossRevision: lost.stateRevision, normalTank, reserveRemoval: removal,
        reserveReturnActionExecuted: false, fullRoundExecuted: false });
      return { evidenceRef, checkpointRef: path.relative(root, path.join(directory, roomFilename)) };
    } },
    { name: 'coldRecovery', openProduct, check: async ({ native, runtime }) => {
      await native.create(roomId, await read(ref('authority.json')));
      const aggregate = await native.store.loadRoom(roomId);
      assert.equal(aggregate.stateRevision, 2);
      const tank = aggregate.envelope.state.pieces.find(piece => piece.id === 'tank-1');
      assert.equal(tank.damageMarker, 0);
      assert.equal(tank.sizeCharacteristic, 3);
      assert.equal(siege(aggregate.envelope.state).siegeModeActive, true);
      assert.ok(!runtime.enumerate(aggregate.envelope.state, { sideKey: 'player1' }).parameterDomains
        .some(row => ['Mode Transformation', 'Field Repair'].includes(row.abilityName)));
      const evidenceRef = await save('cold-recovery.json', { revision: aggregate.stateRevision,
        stateHash: aggregate.envelope.stateHash, restoredTank: tank,
        repeatedAbilitiesUnavailable: true, restoredRelease: aggregate.envelope.matchBinding.releaseBinding });
      return { evidenceRef, checkpointRef: path.relative(root, path.join(directory, roomFilename)) };
    } },
  ] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed),
  failures: result.failures.map(row => ({ step: row.step, kind: row.kind, message: row.message.slice(0,800) })) }));
