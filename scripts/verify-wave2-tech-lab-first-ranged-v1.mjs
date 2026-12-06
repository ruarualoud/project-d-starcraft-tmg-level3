import { isOfficialSiegeModeWeaponEligibleV1 } from '../packages/rule-atoms/official-status-stay-in-play-rules-kernel-v1.mjs';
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
const currentFactory = process.argv.includes('--current-factory');
const output = parent + 'tech-lab-first-ranged/' + (currentFactory ? 'current-factory/' : '');
const directory = path.join(root, output);
const roomId = id => 'wave2-tech-lab-first-ranged-' + id;
const releaseId = id => 'wave3-tech-lab-first-ranged-' + id + (currentFactory ? '-v2' : '-v1');
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const poundId = 'card:factory__tech_lab_/pound-em-flat-any@1';
const specs = [{ id: 'numeric', weapon: 'Twin Cannon' }, { id: 'template', weapon: 'Shock Cannon' }];
async function save(name, value) { await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n'); return output + name; }
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'tank-coordinated-strike'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-tank-coordinated-strike-source-projection-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
    definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds,
    includeRanged: true, includeTemplateAttacks: true, includeTemplateBatchOrder: true,
    includePrecisionChoices: true, includeArmourChoices: true });
}
async function sceneFor(context, spec) {
  const base = (await read(parent + 'tank-coordinated-strike/source-projection/authority.json')).state;
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:terran_armed_forces',
      tacticalCardRecordKeys: ['tactical_cards:factory__tech_lab_', 'tactical_cards:armory'], units: [
        { unitInstanceId: 'tank-1', recordKey: 'army_units:siege_tank', compositionKind: 'small',
          upgrades: [{ upgradeName: 'Mode Transformation' }] },
        { unitInstanceId: 'goliath-1', recordKey: 'army_units:goliath', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'marine-ally', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: [],
      units: ['enemy', 'rear-enemy'].map(unitInstanceId =>
        ({ unitInstanceId, recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] })) },
  };
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: ['unit:siege_tank/mode-transformation-movement-phase@1', poundId],
    canonicalResourceTypes: true, includeCharacteristicConsumers: true, includeHiddenRangedAndEvade: true,
    blastTemplateGeometryAsset: base.officialBlastTemplateGeometryAsset, includeTemplateBatchOrder: true,
    templateBatchOrderPolicy: OFFICIAL_TEMPLATE_ADAPTIVE_BATCH_ORDER_POLICY_V13 });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle', 'engagementScale',
    'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger', 'officialModelGapTransitPolicy',
    'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry'];
  let state = { ...Object.fromEntries(fields.filter(key => base[key] !== undefined).map(key => [key, structuredClone(base[key])])), ...setup.state,
    round: base.round, phase: 'assault', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { [base.round + ':assault']: { round: base.round, phase: 'assault', chosenFirstActorSideKey: 'player1' } } };
  state.board.tokens = []; state.board.markers = []; state.board.effectMarkers = [];
  const positions = { 'tank-1': [10, 10], 'goliath-1': [18.5, 26], 'marine-ally': [10, 25],
    enemy: [18.5, 10], 'rear-enemy': [spec.id === 'template' ? 22.6 : 46, spec.id === 'template' ? 10 : 28] };
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: positions[piece.id][0] + index % 3 * 1.3, yInches: positions[piece.id][1] + Math.floor(index / 3) * 1.3 }));
    if (piece.sideKey === 'player1') piece.statuses.push('stationary');
  }
  if (spec.id === 'template') {
    const mode = (await read(parent + 'tank-coordinated-strike/source/checkpoint-r1.json')).envelope.state.pieces.find(row => row.id === 'tank-1').statuses;
    state.pieces.find(row => row.id === 'tank-1').statuses.push(...structuredClone(mode));
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, phaseAndPositionsDeclared: true,
    modeSourceRef: spec.id === 'template' ? parent + 'tank-coordinated-strike/source/checkpoint-r1.json' : null,
    fullRosterSpend: false, fullMatch: false, budget: 2000, modelCalls: 0 };
}
function projection(runtime, state, spec, attackKind = 'ranged') {
  return runtime.query(state, { queryKind: 'characteristic_status_projection', pieceId: 'tank-1',
    context: { attackKind, weaponName: spec.weapon } }).result;
}
function boostDomain(runtime, state, pieceId = 'tank-1') {
  return runtime.enumerate(state).parameterDomains.find(row => row.definitionId === poundId && row.pieceId === pieceId);
}
function attackRequest(spec) {
  return spec.id === 'template'
    ? { queryKind: 'blast_template_attack_preview', pieceId: 'tank-1', parameters: { primaryTargetUnitId: 'enemy', primaryTargetModelId: 'enemy-model-1',
      ...(currentFactory ? { templateCenter: { xInches: 19.8, yInches: 10.65 } } : {}) } }
    : { queryKind: 'ranged_attack_preview', pieceId: 'tank-1', weaponName: spec.weapon, parameters: { targetUnitId: 'enemy' } };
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
  const choices = [];
  for (let index = 0; index < 40; index++) {
    const current = await checkpoint(branch); const state = current.envelope.state;
    const pending = state.pendingOfficialBlastTemplateAttack || state.pendingOfficialRangedPrecisionChoice
      || state.pendingCurrentProductRangedCasualtyChoice || state.pendingAction;
    if (!pending) return { current, choices };
    const menu = branch.runtime.enumerate(state);
    if (menu.parameterDomains.length) {
      const domain = menu.parameterDomains[0]; const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
      const field = schema.required[0]; const parameter = schema[field] || schema.properties?.[field];
      const count = field === 'convertedFailedHitDieIndices' ? parameter.maxItems : parameter.minItems || 0;
      const value = parameter.items ? (parameter.items.enum || []).slice(0, count) : parameter.enum[0];
      if (field === 'convertedFailedHitDieIndices') {
        assert.equal(parameter.maxItems, Math.min(2, parameter.items.enum.length));
        assert.equal(projection(branch.runtime, state, branch.spec).precision, 2);
        choices.push({ revision: current.stateRevision, parent: structuredClone(state.pendingOfficialRangedPrecisionChoice), selected: value });
      }
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, row => row.domainId === domain.domainId,
        () => ({ [field]: value }));
    } else {
      assert.equal(menu.candidates.length, 1);
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, () => true, null, 'finite');
    }
  }
  assert.fail('bounded Precision continuation did not settle');
}
await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'tank-coordinated-strike/source/checkpoint-r1.json',
  contractVersion: 'T28-W3-07-Tech-Lab-first-ranged-v1',
}, steps: [
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const cases = [];
    for (const spec of specs) {
      const scene = await sceneFor(context, spec); const runtime = runtimeFor(context, scene.state);
      assert.equal(runtime.descriptor.runtimeVersion, currentFactory ? '3.57.0' : '3.56.0');
      if (currentFactory) {
        assert.ok(scene.state.officialSiegeModeDataBundle);
        const tank = scene.state.pieces.find(row => row.id === 'tank-1');
        assert.equal(isOfficialSiegeModeWeaponEligibleV1(scene.state, tank, 'Twin Cannon'), spec.id === 'numeric');
        assert.equal(isOfficialSiegeModeWeaponEligibleV1(scene.state, tank, 'Shock Cannon'), spec.id === 'template');
        const opposite = specs.find(row => row.id !== spec.id);
        assert.throws(() => runtime.query(scene.state, attackRequest(opposite)), /DOMAIN_UNAVAILABLE/);
        if (spec.id === 'template') {
          const coverage = runtime.query(scene.state, attackRequest(spec)).result.action.sourceAction;
          assert.equal(coverage.canonicalParameters.batchOrderUnitIds.length, 2);
        }
      }
      const route = runtime.bundle.routes.find(row => row.definitionId === poundId);
      assert.equal(route.phase, 'assault'); assert.equal(route.requiredActorTag, 'mechanical');
      assert.equal(route.requiresStationary, true); assert.equal(route.value, 2);
      const before = structuredClone(scene.state);
      assert.ok(boostDomain(runtime, scene.state));
      assert.equal(boostDomain(runtime, scene.state, 'marine-ally'), undefined);
      const moving = structuredClone(scene.state); moving.pieces.find(row => row.id === 'tank-1').statuses = [];
      assert.equal(boostDomain(runtime, moving), undefined);
      const wrongPhase = structuredClone(scene.state); wrongPhase.phase = 'movement';
      assert.equal(boostDomain(runtime, wrongPhase), undefined);
      const exhausted = structuredClone(scene.state);
      exhausted.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:factory__tech_lab_').readiness = 'exhausted';
      assert.equal(boostDomain(runtime, exhausted), undefined);
      assert.deepEqual(scene.state, before);
      await registerScene(context, spec, scene); cases.push({ id: spec.id, source: route, noRoomMutation: true });
    }
    const ref = await save('compile.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec.id), branch.authority);
        const before = await checkpoint(branch);
        assert.equal(projection(branch.runtime, before.envelope.state, spec).precision, 0);
        await invoke(branch, credentials, 'boost', row => row.definitionId === poundId && row.pieceId === 'tank-1',
          () => ({ activeUnitId: 'tank-1', paymentCardInstanceIds: [] }));
        const after = await checkpoint(branch); const state = after.envelope.state;
        assert.equal(after.stateRevision, 1);
        assert.equal(projection(branch.runtime, state, spec).precision, 2);
        assert.equal(projection(branch.runtime, state, spec, 'close_combat').precision, 0);
        assert.equal(state.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:factory__tech_lab_').readiness, 'exhausted');
        assert.equal(boostDomain(branch.runtime, state), undefined);
        assert.equal(state.activeAbilityUseHistory.filter(row => row.abilityName === "Pound 'em Flat!").length, 1);
        cases.push({ id: spec.id, revision: 1, before: projection(branch.runtime, before.envelope.state, spec), after: projection(branch.runtime, state, spec) });
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      try { cases.push(await read(output + spec.id + '/successor.json')); continue; } catch (error) { if (error.code !== 'ENOENT') throw error; }
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec.id), branch.authority);
        const before = await checkpoint(branch);
        const priorChoices = [];
        for (let revision = 2; revision < before.stateRevision; revision++) {
          const stored = (await read(output + spec.id + '/checkpoint-r' + revision + '.json')).envelope.state;
          const parent = stored.pendingOfficialRangedPrecisionChoice;
          if (parent?.stage === 'choice') {
            const chosen = (await read(output + spec.id + '/checkpoint-r' + (revision + 1) + '.json')).envelope.state.pendingOfficialRangedPrecisionChoice;
            priorChoices.push({ revision, parent, selected: chosen.convertedFailedHitDieIndices });
          }
        }
        if (before.stateRevision === 1) {
          const request = attackRequest(spec); const preview = branch.runtime.query(before.envelope.state, request);
          const committed = await invoke(branch, credentials, 'attack', row => row.pieceId === 'tank-1'
            && row.actionType === (spec.id === 'template' ? 'blast_template_attack' : 'ranged_attack')
            && (spec.id === 'template' || row.weaponName === spec.weapon), () => request.parameters);
          assert.deepEqual(committed.preview.core.action, preview.result.action);
        }
        const { current: after, choices: newChoices } = await settle(branch, credentials);
        const choices = [...priorChoices, ...newChoices];
        const rolledHitActions = after.envelope.state.log.map(row => row.action)
          .filter(action => action.actionType === 'roll_ranged_attack_hit_pool');
        assert.equal(rolledHitActions.length, currentFactory && spec.id === 'template' ? 2 : 1);
        assert.ok(rolledHitActions.every(action => action.precisionValue === 2));
        assert.equal(projection(branch.runtime, after.envelope.state, spec).precision, 0);
        assert.equal(after.envelope.state.pieces.find(row => row.id === 'tank-1').officialAbilityEffects.filter(row => row.sourceDefinitionId === poundId).length, 0);
        if (after.envelope.state.pendingCurrentProductRangedSequence) {
          await invoke(branch, credentials, 'finish-ranged-sequence', row => row.actionType === 'finish_ranged_attack_sequence', null, 'finite');
        }
        await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation' && row.pieceId === 'tank-1', () => ({}));
        const finished = await checkpoint(branch); assert.equal(finished.envelope.state.activeSideKey, 'player2');
        const events = finished.envelope.state.log.flatMap(row => row.events || []);
        const attacks = events.filter(row => row.type === 'ranged_attack');
        assert.equal(attacks.length, currentFactory && spec.id === 'template' ? 2 : 1);
        const value = { id: spec.id, revision: finished.stateRevision, choices, attacks, modelCalls: 0 };
        await save(spec.id + '/successor.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        const before = await branch.native.store.loadRoom(roomId(spec.id)); await branch.native.restoreDependencies(roomId(spec.id), branch.authority);
        const bundle = await branch.native.store.loadReplayBundle(roomId(spec.id));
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
console.log(JSON.stringify({ gate: 'tech-lab-first-ranged', status: result.status, failures: result.failures.length }));

if (currentFactory && process.argv.includes('--controls')) {
  const result = await runProductBoundaryCheck({ directory: path.join(directory, 'controls'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'successor.json',
    contractVersion: 'T28-W3-07-Tech-Lab-consumer-controls-v1',
  }, steps: [
    { name: 'consume', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const spec of specs) {
        const branch = await product.branch(spec);
        try {
          const before = await branch.native.store.loadRoom(roomId(spec.id));
          const boosted = (await read(output + spec.id + '/checkpoint-r1.json')).envelope.state;
          const movingAfterBoost = structuredClone(boosted);
          movingAfterBoost.pieces.find(row => row.id === 'tank-1').statuses = [];
          assert.equal(projection(branch.runtime, movingAfterBoost, spec).precision, 2);
          const noModeData = structuredClone(boosted); delete noModeData.officialSiegeModeDataBundle;
          assert.throws(() => runtimeFor(branch.context, noModeData), /MODE_DEPENDENCY_REQUIRED/);
          const initial = (await read(output + spec.id + '/checkpoint-r0.json')).envelope.state;
          const domain = boostDomain(branch.runtime, initial);
          assert.throws(() => branch.runtime.instantiate(initial, domain, { activeUnitId: 'marine-ally', paymentCardInstanceIds: [] }), /ACTION_INPUT_INVALID/);
          const cleaned = branch.runtime.lifecycle(boosted, { eventKind: 'cleanup_and_refresh' });
          assert.equal(projection(branch.runtime, cleaned.state, spec).precision, 0);
          assert.equal(cleaned.state.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:factory__tech_lab_').readiness, 'ready');
          const { log: repeatedLog, ...repeatedFacts } = branch.runtime.lifecycle(cleaned.state, { eventKind: 'cleanup_and_refresh' }).state;
          const { log: firstLog, ...firstFacts } = cleaned.state;
          assert.deepEqual(repeatedFacts, firstFacts);
          assert.equal(repeatedLog.length, firstLog.length + 1);
          const hit = (await read(output + spec.id + '/checkpoint-r2.json')).envelope.state;
          const precisionDomain = branch.runtime.enumerate(hit).parameterDomains.find(row => row.actionType === 'choose_ranged_precision_hits');
          assert.ok(precisionDomain);
          const declined = branch.runtime.instantiate(hit, precisionDomain, { convertedFailedHitDieIndices: [] });
          const passed = branch.runtime.apply(hit, declined.action);
          assert.deepEqual(passed.state.pendingOfficialRangedPrecisionChoice.convertedFailedHitDieIndices, []);
          assert.throws(() => branch.runtime.instantiate(hit, precisionDomain, { convertedFailedHitDieIndices: [999] }), /PRECISION/);
          let fixedSpillover = null;
          if (spec.id === 'template') {
            const between = (await read(output + spec.id + '/checkpoint-r5.json')).envelope.state;
            const next = branch.runtime.query(between, { queryKind: 'blast_template_next_batch_preview', pieceId: 'tank-1', targetUnitId: 'rear-enemy' }).result.action;
            const fixed = branch.runtime.apply(between, next, { chanceReveals: Array(next.sourceAction.chance.count).fill(1) });
            const parent = fixed.state.pendingOfficialRangedPrecisionChoice;
            assert.equal(parent.maximumConvertedDice, 2);
            assert.equal(parent.stage, 'choice');
            fixedSpillover = { maximumConvertedDice: parent.maximumConvertedDice, hitRolls: parent.hitRolls,
              scope: 'fixed_failure_counterfactual_no_Native_receipt' };
          }
          const beforeState = structuredClone(hit);
          const after = branch.runtime.query(hit, { queryKind: 'characteristic_status_projection', pieceId: 'tank-1',
            context: { attackKind: 'ranged', weaponName: spec.weapon } });
          assert.equal(after.result.precision, 2); assert.deepEqual(hit, beforeState);
          assert.deepEqual(await branch.native.store.loadRoom(roomId(spec.id)), before);
          cases.push({ id: spec.id, conditionEvaluatedAtBoostUse: true, missingDependencyRejected: true,
            unusedBoostCleanupAndRefresh: true, cleanupIdempotent: true, declineAllowed: true, wrongFactAndIndexRejected: true,
            noRoomMutation: true, cleanupScope: 'product_callback_on_real_boost_state', fixedSpillover });
        } finally { branch.close(); }
      }
      const ref = await save('controls.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'coldRecovery', repairRef, openProduct: sourceProduct, check: async () => {
      const cases = [];
      for (const spec of [
        { folder: 'tank-coordinated-strike', id: 'source-projection', release: 'wave3-tank-coordinated-strike-source-projection-v1', room: 'wave2-tank-coordinated-strike-source-projection' },
        { folder: 'tank-declaration-reactions', id: 'pass', release: 'wave3-tank-declaration-pass-v1', room: 'wave2-tank-declaration-pass' },
      ]) {
        const prefix = parent + spec.folder + '/' + spec.id + '/'; const product = registry(path.join(root, parent, spec.folder)); let native;
        try {
          const authority = await read(prefix + 'authority.json');
          const context = await product.resolver.resolve({ releaseId: spec.release, purpose: 'area_ability_component' });
          const runtime = runtimeFor(context, authority.state); assert.deepEqual(runtime.descriptor, await read(prefix + 'runtime.json'));
          native = openWave3EngineeringRoomV1({ directory: path.join(root, prefix), filename: 'room.sqlite', rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
          const before = await native.store.loadRoom(spec.room); await native.restoreDependencies(spec.room, authority);
          const bundle = await native.store.loadReplayBundle(spec.room);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          for (let revision = 0; revision <= before.stateRevision; revision++) {
            const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
            assert.equal(replay.ok, true, JSON.stringify(replay));
            assert.deepEqual(replay.envelope, (await read(prefix + 'checkpoint-r' + revision + '.json')).envelope);
          }
          assert.deepEqual(await native.store.loadRoom(spec.room), before);
          cases.push({ room: spec.room, version: runtime.descriptor.runtimeVersion, receipts: receipts.length,
            checkpoints: before.stateRevision + 1, allEnvelopesExact: true });
        } finally { native?.close(); product.close(); }
      }
      const ref = await save('legacy-control.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ gate: 'tech-lab-first-ranged-controls', status: result.status, failures: result.failures.length }));
}
