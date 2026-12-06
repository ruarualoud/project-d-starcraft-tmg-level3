import { createOfficialTerrainPieceV1 } from '../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import { evaluateOfficialElevatedLineOfSightV1 } from '../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';
import { projectOfficialRangedTerrainForLosV1 } from '../packages/product-composition/official-ranged-terrain-projection-v1.mjs';
import { createOfficialModelBaseFootprintV1 } from '../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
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
import { OFFICIAL_TEMPLATE_ADAPTIVE_BATCH_ORDER_POLICY_V13 }
  from '../packages/rule-atoms/official-template-batch-order-policy-v13.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'tank-coordinated-strike/';
const directory = path.join(root, output);
const strikeId = 'unit:siege_tank/coordinated-strike-movement-phase@1';
const modeId = 'unit:siege_tank/mode-transformation-movement-phase@1';
const ids = [modeId, strikeId, 'unit:siege_tank/indomitable-assault-phase@1', 'unit:siege_tank/point-blank-assault-phase@1'];
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const roomId = id => 'wave2-tank-coordinated-strike-' + id;
const releaseId = id => 'wave3-tank-coordinated-strike-' + id + '-v1';
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n'); return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'tank-engaged-targeting'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-tank-engaged-targeting-siege-outgoing-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
    definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds,
    includeRanged: true, includeTemplateAttacks: true, includeTemplateBatchOrder: true,
    includePrecisionChoices: true, includeArmourChoices: true });
}
async function sourceScene(context) {
  const base = (await read(parent + 'zeratul-void-prison/source/authority.json')).state;
  const templateAsset = (await read(parent + 'tank-template-attack/authority.json')).state.officialBlastTemplateGeometryAsset;
  const tank = unitInstanceId => ({ unitInstanceId, recordKey: 'army_units:siege_tank', compositionKind: 'small',
    upgrades: [{ upgradeName: 'Mode Transformation' }, { upgradeName: 'Coordinated Strike' }] });
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:factory__tech_lab_', 'tactical_cards:armory'],
      units: [tank('tank-1'), tank('tank-2'), { unitInstanceId: 'spotter', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: [], units: [
        { unitInstanceId: 'enemy-marines', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'enemy-scout', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] }] },
  };
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: ids, canonicalResourceTypes: true,
    includeCharacteristicConsumers: true, includeHiddenRangedAndEvade: true, includeIndomitableTemplateBatches: true,
    blastTemplateGeometryAsset: templateAsset,
    includeTemplateBatchOrder: true, templateBatchOrderPolicy: OFFICIAL_TEMPLATE_ADAPTIVE_BATCH_ORDER_POLICY_V13 });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry',
    'officialStatusStayInPlayDataBundle'];
  let state = { ...Object.fromEntries(fields.filter(key => base[key] !== undefined).map(key => [key, structuredClone(base[key])])),
    ...setup.state, round: base.round, phase: 'movement', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { [base.round + ':movement']: { round: base.round, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  state.board.tokens = []; state.board.markers = []; state.board.effectMarkers = [];
  const positions = { 'tank-1': [10, 10], 'tank-2': [10, 24], spotter: [34, 10], 'enemy-marines': [40.5, 10], 'enemy-scout': [46, 25] };
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: positions[piece.id][0] + index % 3 * 1.3,
      yInches: positions[piece.id][1] + Math.floor(index / 3) * 1.3 }));
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, roundAndPositionsDeclared: true, fullMatch: false, fullRosterSpend: false,
    modelCalls: 0, observationModeChoiceByController: true };
}
function parametersFor(spec) {
  return { primaryTargetUnitId: 'enemy-marines', primaryTargetModelId: 'enemy-marines-model-1', spotterModelId: 'spotter-model-1' };
}
function previewFor(runtime, state, spec) {
  return runtime.query(state, { queryKind: 'blast_template_attack_preview', pieceId: spec.attackerId, parameters: parametersFor(spec) });
}
function rawAction(query) { return query.result.action.sourceAction.attackAction || query.result.action.sourceAction; }
function origins(runtime, state, pieceId) {
  return runtime.query(state, { queryKind: 'characteristic_status_projection', pieceId }).result.coordinatedStrikeOrigins;
}
async function ability(branch, credentials, pieceId, abilityName, targetUnitId) {
  return invoke(branch, credentials, pieceId + '-' + abilityName,
    row => row.pieceId === pieceId && row.abilityName === abilityName,
    row => { const schema = row.sourceDomain.parameterSchema;
      return { activeUnitId: pieceId, paymentCardInstanceIds: schema.paymentCardInstanceIds.enum[0],
        ...(targetUnitId ? { targetUnitId } : {}) }; }, 'parameterized', 'player1');
}
async function finish(branch, credentials, pieceId, sideKey) {
  return invoke(branch, credentials, 'finish-' + pieceId, row => row.pieceId === pieceId && row.actionType === 'finish_activation', () => ({}), 'parameterized', sideKey);
}
async function registerScene(context, spec, scene) {
  const runtime = runtimeFor(context, scene.state); const descriptorRef = await save(spec.id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const manifest = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(spec.id), dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef, snapshotRef: manifest.source.snapshotRef,
      sourceRevisionRef: manifest.source.sourceRevisionRef, referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'area_ability_component' });
    const { state, ...scenario } = scene;
    await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state, scenario }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec) {
    const authority = await read(output + spec.id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, authority.state);
    assert.deepEqual(runtime.descriptor, await read(output + spec.id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, spec.id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { spec, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.spec.id));
  await save(branch.spec.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope }); return current;
}
async function invoke(branch, credentials, key, select, parameters, kind = 'parameterized', actorSide = null) {
  const current = await checkpoint(branch);
  const result = await branch.native.commit({ roomId: roomId(branch.spec.id), credential: credentials[actorSide || current.envelope.state.activeSideKey],
    operationKey: key, select, parameters, kind }); await checkpoint(branch); return result;
}
async function settle(branch, credentials) {
  for (let index = 0; index < 40; index++) {
    const current = await checkpoint(branch); const state = current.envelope.state;
    const pending = state.pendingOfficialBlastTemplateAttack || state.pendingOfficialRangedPrecisionChoice
      || state.pendingCurrentProductRangedCasualtyChoice || state.pendingAction;
    if (!pending) return current;
    const menu = branch.runtime.enumerate(state);
    if (menu.parameterDomains.length) {
      const domain = menu.parameterDomains[0]; const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
      const field = schema.required[0]; const spec = schema[field] || schema.properties?.[field];
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, row => row.domainId === domain.domainId,
        () => ({ [field]: spec.items ? (spec.items.enum || []).slice(0, spec.minItems || 0) : spec.enum[0] }));
    } else {
      assert.equal(menu.candidates.length, 1);
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, () => true, null, 'finite');
    }
  }
  assert.fail('bounded attack continuation did not settle');
}

const specs = [{ id: 'before-overwrite', attackerId: 'tank-1' }, { id: 'after-overwrite', attackerId: 'tank-2' }];
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'tank-engaged-targeting/successor.json',
  contractVersion: 'T28-W3-07-Coordinated-Strike-native-source-origin-latest-owner-v1',
}, steps: [
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const scene = await sourceScene(context); const runtime = runtimeFor(context, scene.state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.54.0');
    const domain = runtime.enumerate(scene.state).parameterDomains.find(row => row.pieceId === 'tank-1' && row.abilityName === 'Coordinated Strike');
    assert.ok(domain);
    assert.equal(domain.sourceDomain.constraints.resourceCost, 0);
    assert.deepEqual(domain.sourceDomain.parameterSchema.paymentCardInstanceIds.enum, [[]]);
    assert.ok(domain.sourceDomain.parameterSchema.targetUnitId.enum.includes('spotter'));
    assert.ok(!domain.sourceDomain.parameterSchema.targetUnitId.enum.includes('enemy-marines'));
    const engaged = structuredClone(scene.state);
    engaged.pieces.find(row => row.id === 'enemy-marines').models.forEach((model, index) => {
      model.xInches = 34 + index % 3 * 1.3; model.yInches = 12.2 + Math.floor(index / 3) * 1.3;
    });
    const engagedDomain = runtime.enumerate(engaged).parameterDomains.find(row => row.pieceId === 'tank-1' && row.abilityName === 'Coordinated Strike');
    assert.ok(!engagedDomain.sourceDomain.parameterSchema.targetUnitId.enum.includes('spotter'));
    await registerScene(context, { id: 'source' }, scene);
    const ref = await save('compile.json', { rootVersion: runtime.descriptor.runtimeVersion, domain, engagedTargetExcluded: true,
      definitionIds: scene.state.officialCharacteristicStatusFamilySourceBundle.definitionIds, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const branch = await product.branch({ id: 'source' });
    try {
      const credentials = await branch.native.create(roomId('source'), branch.authority);
      await checkpoint(branch);
      await ability(branch, credentials, 'tank-1', 'Mode Transformation');
      const before = (await checkpoint(branch)).envelope.state.cardResources;
      await ability(branch, credentials, 'tank-1', 'Coordinated Strike', 'spotter');
      let current = await checkpoint(branch);
      assert.deepEqual(current.envelope.state.cardResources, before);
      assert.equal(origins(branch.runtime, current.envelope.state, 'tank-1').length, 6);
      await finish(branch, credentials, 'tank-1', 'player1');
      const first = await checkpoint(branch); await save('source-after-first.json', { sourceCheckpointRef: output + 'source/checkpoint-r' + first.stateRevision + '.json', envelope: first.envelope });
      const scout = first.envelope.state.pieces.find(row => row.id === 'enemy-scout');
      await invoke(branch, credentials, 'opponent-move', row => row.pieceId === scout.id && row.actionType === 'move',
        () => ({ leadingModelId: scout.models[0].id, path: [{ xMilliInches: 47000, yMilliInches: 25000 }],
          placements: scout.models.slice(1).map(model => ({ modelId: model.id, xMilliInches: Math.round((model.xInches + 1) * 1000), yMilliInches: Math.round(model.yInches * 1000) })) }), 'parameterized', 'player2');
      await finish(branch, credentials, scout.id, 'player2');
      await ability(branch, credentials, 'tank-2', 'Mode Transformation');
      const secondBefore = (await checkpoint(branch)).envelope.state.cardResources;
      await ability(branch, credentials, 'tank-2', 'Coordinated Strike', 'spotter');
      current = await checkpoint(branch);
      assert.deepEqual(current.envelope.state.cardResources, secondBefore);
      assert.equal(origins(branch.runtime, current.envelope.state, 'tank-1').length, 0);
      assert.equal(origins(branch.runtime, current.envelope.state, 'tank-2').length, 6);
      await finish(branch, credentials, 'tank-2', 'player1');
      const final = await checkpoint(branch);
      const applied = final.envelope.state.log.flatMap(row => row.events || []).filter(row => row.type === 'coordinated_strike_applied');
      assert.equal(applied.length, 2); assert.equal(applied[1].replaced[0].sourcePieceId, 'tank-1');
      for (const spec of specs) {
        const source = spec.id === 'before-overwrite' ? first : final;
        let state = structuredClone(source.envelope.state);
        state.phase = 'assault'; state.activeSideKey = 'player1';
        state.phaseFirstActorByRound[state.round + ':assault'] = { round: state.round, phase: 'assault', chosenFirstActorSideKey: 'player1' };
        state = refreshOfficialReleaseRosterDerivedStateV2({ context: branch.context, state });
        await registerScene(branch.context, spec, { state, sourceRef: output + 'source/checkpoint-r' + source.stateRevision + '.json',
          phaseDeclared: true, fullMatch: false, fullRosterSpend: false, modelCalls: 0 });
      }
      const ref = await save('consume.json', { sourceRevision: final.stateRevision, applied, paidForStrike: 0,
        firstOwner: 'tank-1', latestOwner: 'tank-2', branchIds: specs.map(row => row.id) });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const prior = await read(output + spec.id + '/result.json').catch(error => { if (error.code === 'ENOENT') return null; throw error; });
      if (prior) { cases.push(prior); continue; }
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec.id), branch.authority);
        const state = (await checkpoint(branch)).envelope.state;
        const normal = { queryKind: 'blast_template_attack_preview', pieceId: spec.attackerId,
          parameters: { primaryTargetUnitId: 'enemy-marines', primaryTargetModelId: 'enemy-marines-model-1' } };
        assert.throws(() => branch.runtime.query(state, normal), /NO_VISIBLE_TARGET_IN_RANGE/);
        const preview = previewFor(branch.runtime, state, spec);
        const raw = rawAction(preview); const context = branch.runtime.templateAttack.inspectContext(state, raw);
        assert.equal(context.geometry.maximumRangeInches, 8);
        assert.equal(context.geometry.coordinatedStrikeOrigin.modelId, 'spotter-model-1');
        assert.equal(context.geometry.eligibleAttackerModelIds[0], spec.attackerId + '-model-1');
        if (spec.id === 'after-overwrite') assert.throws(() => previewFor(branch.runtime, state, { attackerId: 'tank-1' }), /CHARACTERISTIC_TEMPLATE_QUERY_DOMAIN_UNAVAILABLE/);
        const applied = await invoke(branch, credentials, 'attack', row => row.pieceId === spec.attackerId && row.weaponName === 'Shock Cannon', () => parametersFor(spec), 'parameterized', 'player1');
        assert.deepEqual(applied.preview.core.action, preview.result.action);
        await settle(branch, credentials); await finish(branch, credentials, spec.attackerId, 'player1');
        const final = await checkpoint(branch);
        assert.equal(final.envelope.state.activeSideKey, 'player2');
        const saved = { id: spec.id, revision: final.stateRevision, preview, context,
          events: final.envelope.state.log.flatMap(row => row.events || []).filter(row => row.type === 'ranged_attack'), modelCalls: 0 };
        assert.equal(saved.events.length, 1);
        await save(spec.id + '/result.json', saved); cases.push(saved);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of [{ id: 'source' }, ...specs]) {
      const branch = await product.branch(spec);
      try {
        await branch.native.restoreDependencies(roomId(spec.id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(spec.id)); const bundle = await branch.native.store.loadReplayBundle(roomId(spec.id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (let revision = 0; revision <= before.stateRevision; revision++) {
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, (await read(output + spec.id + '/checkpoint-r' + revision + '.json')).envelope);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(spec.id)), before);
        cases.push({ id: spec.id, receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, failures: result.failures.length }));

const currentSpecs = specs.map(spec => ({ ...spec, id: spec.id + '-mode-bound' }));
if (process.argv.includes('--mode-dependency') || process.argv.includes('--controls')) {
  const modeGate = await runProductBoundaryCheck({ directory: path.join(directory, 'mode-dependency'), identity: {
    factoryModule: 'packages/product-composition/official-release-roster-state-v2.mjs',
    factoryExport: 'createOfficialReleaseRosterStateV2', sourceRef: output + 'source/checkpoint-r8.json',
    contractVersion: 'T28-W3-07-Coordinated-Strike-required-mode-consumer-v1',
  }, steps: [
    { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
      const fresh = await sourceScene(context);
      assert.ok(fresh.state.officialSiegeModeDataBundle);
      assert.equal(fresh.state.officialCoordinatedStrikeConsumerPolicy.version, '1.1.0');
      assert.equal(runtimeFor(context, fresh.state).descriptor.runtimeVersion, '3.54.0');
      await save('current-source-initial.json', fresh);
      const cases = [];
      for (const [index, spec] of currentSpecs.entries()) {
        const original = await read(output + specs[index].id + '/authority.json');
        const old = runtimeFor(context, original.state); const noMode = structuredClone(original.state);
        noMode.pieces.find(row => row.id === spec.attackerId).statuses = [];
        const oldAccepted = old.descriptor.runtimeVersion === '3.53.0'
          ? old.query(noMode, { queryKind: 'blast_template_coverage', pieceId: spec.attackerId,
            weaponName: 'Shock Cannon', ...parametersFor(spec) }) : null;
        if (oldAccepted) assert.equal(oldAccepted.ok, true);
        const state = structuredClone(original.state);
        state.officialSiegeModeDataBundle = structuredClone(fresh.state.officialSiegeModeDataBundle);
        state.officialCoordinatedStrikeConsumerPolicy = structuredClone(fresh.state.officialCoordinatedStrikeConsumerPolicy);
        const current = runtimeFor(context, state); assert.equal(current.descriptor.runtimeVersion, '3.54.0');
        const withoutMode = structuredClone(state); withoutMode.pieces.find(row => row.id === spec.attackerId).statuses = [];
        assert.throws(() => current.query(withoutMode, { queryKind: 'blast_template_coverage', pieceId: spec.attackerId,
          weaponName: 'Shock Cannon', ...parametersFor(spec) }), /MODE_WEAPON_UNAVAILABLE/);
        const withoutData = structuredClone(state); delete withoutData.officialSiegeModeDataBundle;
        assert.throws(() => runtimeFor(context, withoutData), /MODE_DATA_REQUIRED/);
        await registerScene(context, spec, { state, sourceRef: original.conditionalEngineeringScenario.sourceRef,
          reusedNativeSourcePrefix: true, phaseDeclared: true, fullRosterSpend: false, fullMatch: false, modelCalls: 0 });
        cases.push({ id: spec.id, oldMissingDependencyAllowed: oldAccepted, sourcePrefixRef: original.conditionalEngineeringScenario.sourceRef,
          runtimeVersion: current.descriptor.runtimeVersion, currentModeAndMissingDataRejected: true });
      }
      const ref = await save('mode-dependency-compile.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'consume', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const spec of currentSpecs) {
        const branch = await product.branch(spec);
        try {
          const credentials = await branch.native.create(roomId(spec.id), branch.authority);
          const state = (await checkpoint(branch)).envelope.state;
          const noPolicy = structuredClone(state); delete noPolicy.officialCoordinatedStrikeConsumerPolicy;
          assert.throws(() => runtimeFor(branch.context, noPolicy), /CURRENT_CONSUMER_REQUIRED/);
          const query = previewFor(branch.runtime, state, spec);
          const applied = await invoke(branch, credentials, 'attack', row => row.pieceId === spec.attackerId && row.weaponName === 'Shock Cannon',
            () => parametersFor(spec), 'parameterized', 'player1');
          assert.deepEqual(applied.preview.core.action, query.result.action);
          cases.push({ id: spec.id, revision: (await checkpoint(branch)).stateRevision });
        } finally { branch.close(); }
      }
      const ref = await save('mode-dependency-consume.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'successor', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const spec of currentSpecs) {
        const prior = await read(output + spec.id + '/result.json').catch(error => { if (error.code === 'ENOENT') return null; throw error; });
        if (prior) { cases.push(prior); continue; }
        const branch = await product.branch(spec);
        try {
          const credentials = await branch.native.create(roomId(spec.id), branch.authority);
          await settle(branch, credentials); await finish(branch, credentials, spec.attackerId, 'player1');
          const final = await checkpoint(branch);
          assert.equal(final.envelope.state.activeSideKey, 'player2');
          const saved = { id: spec.id, revision: final.stateRevision,
            events: final.envelope.state.log.flatMap(row => row.events || []).filter(row => row.type === 'ranged_attack'), modelCalls: 0 };
          assert.equal(saved.events.length, 1); await save(spec.id + '/result.json', saved); cases.push(saved);
        } finally { branch.close(); }
      }
      const ref = await save('mode-dependency-successor.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const spec of currentSpecs) {
        const branch = await product.branch(spec);
        try {
          await branch.native.restoreDependencies(roomId(spec.id), branch.authority);
          const before = await branch.native.store.loadRoom(roomId(spec.id)); const bundle = await branch.native.store.loadReplayBundle(roomId(spec.id));
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          for (let revision = 0; revision <= before.stateRevision; revision++) {
            const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
            assert.equal(replay.ok, true, JSON.stringify(replay));
            assert.deepEqual(replay.envelope, (await read(output + spec.id + '/checkpoint-r' + revision + '.json')).envelope);
          }
          assert.deepEqual(await branch.native.store.loadRoom(roomId(spec.id)), before);
          cases.push({ id: spec.id, version: branch.runtime.descriptor.runtimeVersion, receipts: receipts.length,
            checkpoints: before.stateRevision + 1, allEnvelopesExact: true });
        } finally { branch.close(); }
      }
      const ref = await save('mode-dependency-cold-recovery.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ gate: 'coordinated-mode-dependency', status: modeGate.status, failures: modeGate.failures.length }));
}

if (process.argv.includes('--controls')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'controls'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'successor.json',
    contractVersion: 'T28-W3-07-Coordinated-Strike-geometry-lifetime-legacy-v1',
  }, steps: [
    { name: 'consume', repairRef, openProduct, check: async product => {
      const branch = await product.branch(currentSpecs[0]);
      try {
        const before = await branch.native.store.loadRoom(roomId(branch.spec.id)); const state = branch.authority.state;
        const query = parameters => branch.runtime.query(state, { queryKind: 'blast_template_attack_preview', pieceId: 'tank-1', parameters });
        const coverage = (current, parameters) => branch.runtime.query(current,
          { queryKind: 'blast_template_coverage', pieceId: 'tank-1', weaponName: 'Shock Cannon', ...parameters });
        const params = parametersFor(specs[0]);
        assert.throws(() => query({ ...params, sourceEffectHash: 'invented' }), /DECLARATION_PARAMETERS_INVALID/);
        assert.throws(() => query({ ...params, spotterModelId: 'enemy-marines-model-1' }), /ACTING_MODEL_UNAVAILABLE/);
        const nearTank = structuredClone(state);
        nearTank.pieces.find(row => row.id === 'enemy-marines').models.forEach((model, index) => { model.xInches = 20 + index % 3 * 1.3; });
        assert.equal(coverage(nearTank, { primaryTargetUnitId: 'enemy-marines', primaryTargetModelId: 'enemy-marines-model-1' }).ok, true);
        assert.throws(() => coverage(nearTank, params), /NO_VISIBLE_TARGET_IN_RANGE/);
        const edge = structuredClone(state);
        const source = edge.pieces.find(row => row.id === 'spotter'); const target = edge.pieces.find(row => row.id === 'enemy-marines');
        const footprint = piece => createOfficialModelBaseFootprintV1({ piece, model: piece.models[0], dataBundle: edge.officialModelBaseGeometryDataBundle });
        const firstX = (footprint(source).center.xMilliInches + footprint(source).radiusMilliInches + 8000 + footprint(target).radiusMilliInches) / 1000;
        target.models.forEach((model, index) => { model.xInches = firstX + index % 3 * 1.3; model.yInches = 10 + Math.floor(index / 3) * 1.3; });
        const onEdge = coverage(edge, params);
        assert.equal(Math.min(...onEdge.result.primaryPairs.map(pair => pair.distanceInches)), 8);
        target.models.forEach(model => { model.xInches += 0.004; });
        assert.throws(() => coverage(edge, params), /NO_VISIBLE_TARGET_IN_RANGE/);
        const wall = (id, x) => ({ ...createOfficialTerrainPieceV1({ id, terrainKind: 'impassable', size: 3,
          standableHorizontalSurface: false, footprint: { shape: 'axis_aligned_rectangle',
            minXMilliInches: x, maxXMilliInches: x + 400, minYMilliInches: 4000, maxYMilliInches: 17000 } }),
          terrainId: id, elevationSurface: false, isRemoved: false, accessPoints: [] });
        const withWall = (original, terrain) => { const next = structuredClone(original); next.board.terrain.push(terrain);
          next.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({
            terrainEntries: [...next.board.specialTerrainAgreement.terrainEntries,
              { terrainId: terrain.id, terrainKind: terrain.terrainKind, adjacentElevationPairs: [], accessPoints: [] }] });
          return next; };
        const blocked = withWall(state, wall('spotter-los-wall', 38000));
        assert.throws(() => coverage(blocked, params), /NO_VISIBLE_TARGET_IN_RANGE/);
        const hidden = structuredClone(state); hidden.pieces.find(row => row.id === 'enemy-marines').statuses.push('hidden');
        assert.throws(() => coverage(hidden, params), /NO_VISIBLE_TARGET_IN_RANGE/);
        assert.equal(coverage(hidden, { ...params, spotterModelId: 'spotter-model-3' }).ok, true);
        const noMode = structuredClone(state); noMode.pieces.find(row => row.id === 'tank-1').statuses = [];
        assert.throws(() => coverage(noMode, params), /MODE_WEAPON_UNAVAILABLE/);
        const dead = structuredClone(state); dead.pieces.find(row => row.id === 'spotter').isDestroyed = true;
        assert.throws(() => coverage(dead, params), /ACTING_MODEL_UNAVAILABLE/);
        const changed = structuredClone(state);
        changed.pieces.find(row => row.id === 'spotter').officialAbilityEffects.find(row => row.effectKind === 'coordinated_strike').sourcePieceId = 'tank-2';
        assert.throws(() => coverage(changed, params), /EFFECT_BINDING_INVALID/);
        const lifecycle = [];
        for (const eventKind of ['activation_end', 'round_end', 'cleanup_and_refresh']) {
          const next = branch.runtime.lifecycle(state, { eventKind, pieceId: 'tank-1' }).state;
          const count = origins(branch.runtime, next, 'tank-1').length;
          assert.equal(count, eventKind === 'cleanup_and_refresh' ? 0 : 6);
          assert.deepEqual(origins(runtimeFor(branch.context, next), next, 'tank-1'), origins(branch.runtime, next, 'tank-1'));
          lifecycle.push({ eventKind, origins: count });
        }
        const sourceInitial = (await read(output + 'current-source-initial.json')).state;
        const noSourceLos = withWall(sourceInitial, wall('ability-los-wall', 20000));
        assert.equal(evaluateOfficialElevatedLineOfSightV1({ state: projectOfficialRangedTerrainForLosV1(noSourceLos).projected,
          attacker: noSourceLos.pieces.find(row => row.id === 'tank-1'), attackerModelId: 'tank-1-model-1',
          target: noSourceLos.pieces.find(row => row.id === 'spotter'), targetModelId: 'spotter-model-1',
          dataBundle: noSourceLos.officialTerrainLosDataBundle }).visible, false);
        const domain = branch.runtime.enumerate(noSourceLos).parameterDomains.find(row => row.pieceId === 'tank-1' && row.abilityName === 'Coordinated Strike');
        assert.ok(domain.sourceDomain.parameterSchema.targetUnitId.enum.includes('spotter'));
        assert.equal(branch.runtime.instantiate(noSourceLos, domain,
          { activeUnitId: 'tank-1', paymentCardInstanceIds: [], targetUnitId: 'spotter' }).action.actionType,
          'resolve_characteristic_status_ability');
        assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.spec.id)), before);
        const ref = await save('controls.json', { exactBaseEdgeInches: 8, outsideByInches: 0.004,
          normalModeChoicePreserved: true, noSourceToSpotterLosRequired: true, actingModelLosRequired: true,
          hiddenWithinFourUsesSameActingModel: true, sourceAndEffectInjectionRejected: true,
          lifecycle, noRoomMutation: true, modelCalls: 0 });
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', repairRef, openProduct: sourceProduct, check: async () => {
      const cases = []; const legacy = registry(path.join(root, parent, 'tank-engaged-targeting'));
      try {
        for (const id of ['outgoing', 'siege-outgoing']) {
          const prefix = parent + 'tank-engaged-targeting/' + id + '/';
          const authority = await read(prefix + 'authority.json');
          const context = await legacy.resolver.resolve({ releaseId: 'wave3-tank-engaged-targeting-' + id + '-v1', purpose: 'area_ability_component' });
          const template = Boolean(authority.state.officialTemplateBatchOrderPolicy);
          const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state,
            definitionIds: authority.state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeRanged: true,
            includeTemplateAttacks: template, includeTemplateBatchOrder: template, includePrecisionChoices: true, includeArmourChoices: true });
          assert.deepEqual(runtime.descriptor, await read(prefix + 'runtime.json'));
          const native = openWave3EngineeringRoomV1({ directory: path.join(root, prefix), filename: 'room.sqlite',
            rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
          try {
            const room = 'wave2-tank-engaged-targeting-' + id; const before = await native.store.loadRoom(room);
            await native.restoreDependencies(room, authority); const replayBundle = await native.store.loadReplayBundle(room);
            const receipts = replayBundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
            for (let revision = 0; revision <= before.stateRevision; revision++) {
              const replay = native.engine.replay({ initialEnvelope: replayBundle.initialEnvelope, journal: receipts.slice(0, revision) });
              assert.equal(replay.ok, true, JSON.stringify(replay));
              assert.deepEqual(replay.envelope, (await read(prefix + 'checkpoint-r' + revision + '.json')).envelope);
            }
            assert.deepEqual(await native.store.loadRoom(room), before);
            cases.push({ id, version: runtime.descriptor.runtimeVersion, receipts: receipts.length,
              checkpoints: before.stateRevision + 1, allEnvelopesExact: true });
          } finally { native.close(); }
        }
      } finally { legacy.close(); }
      const ref = await save('legacy-control.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ gate: 'coordinated-strike-controls', status: control.status, failures: control.failures.length }));
}

if (process.argv.includes('--source-projection')) {
  const sourceGate = await runProductBoundaryCheck({ directory: path.join(directory, 'source-projection'), identity: {
    factoryModule: 'packages/product-composition/official-release-roster-state-v2.mjs', factoryExport: 'createOfficialReleaseRosterStateV2',
    sourceRef: output + 'current-source-initial.json', contractVersion: 'T28-W3-07-Coordinated-Strike-current-source-domain-v1',
  }, steps: [
    { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
      const scene = await sourceScene(context); const runtime = runtimeFor(context, scene.state);
      const domain = runtime.enumerate(scene.state).parameterDomains.find(row => row.pieceId === 'tank-1' && row.abilityName === 'Coordinated Strike');
      assert.equal(domain.sourceDomain.constraints.rangeMilliInches, null);
      assert.equal(domain.sourceDomain.constraints.coordinatedStrike.actingModelRangeMilliInches, 8000);
      assert.equal(domain.sourceDomain.constraints.coordinatedStrike.selectedUnitLineOfSightRequired, false);
      assert.ok(domain.sourceDomain.parameterSchema.targetUnitId.enum.includes('spotter'));
      await registerScene(context, { id: 'source-projection' }, scene);
      const ref = await save('source-projection-domain.json', domain); return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'consume', repairRef, openProduct, check: async product => {
      const branch = await product.branch({ id: 'source-projection' });
      try {
        const credentials = await branch.native.create(roomId(branch.spec.id), branch.authority);
        const before = await checkpoint(branch);
        await ability(branch, credentials, 'tank-1', 'Coordinated Strike', 'spotter');
        const after = await checkpoint(branch);
        assert.deepEqual(after.envelope.state.cardResources, before.envelope.state.cardResources);
        assert.equal(origins(branch.runtime, after.envelope.state, 'tank-1').length, 6);
        const ref = await save('source-projection-consume.json', { revision: after.stateRevision, cost: 0, origins: 6 });
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { branch.close(); }
    } },
    { name: 'successor', repairRef, openProduct, check: async product => {
      const branch = await product.branch({ id: 'source-projection' });
      try {
        const credentials = await branch.native.create(roomId(branch.spec.id), branch.authority);
        await finish(branch, credentials, 'tank-1', 'player1');
        const after = await checkpoint(branch);
        assert.equal(after.envelope.state.activeSideKey, 'player2');
        assert.equal(origins(branch.runtime, after.envelope.state, 'tank-1').length, 6);
        const ref = await save('source-projection-successor.json', { revision: after.stateRevision, nextSide: 'player2', origins: 6 });
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const branch = await product.branch({ id: 'source-projection' });
      try {
        await branch.native.restoreDependencies(roomId(branch.spec.id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(branch.spec.id)); const bundle = await branch.native.store.loadReplayBundle(roomId(branch.spec.id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (let revision = 0; revision <= before.stateRevision; revision++) {
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, (await read(output + branch.spec.id + '/checkpoint-r' + revision + '.json')).envelope);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.spec.id)), before);
        const ref = await save('source-projection-cold.json', { receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true });
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { branch.close(); }
    } },
  ] });
  console.log(JSON.stringify({ gate: 'current-source-projection', status: sourceGate.status, failures: sourceGate.failures.length }));
}
