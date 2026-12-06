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
import { resolveOfficialEffectiveCombatProfileV1 }
  from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { createOfficialCurrentProductCasualtyDomainV1, resolveOfficialCurrentProductCasualtyDomainV1,
  applyOfficialSelectedRosterResolvedDamageV1 }
  from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
import { deriveOfficialEngagementGraphV2 } from '../packages/rule-atoms/official-engagement-graph-v2.mjs';
import { createOfficialPsionicTransferRuntimeV1 } from '../packages/product-composition/official-psionic-transfer-runtime-v1.mjs';
import { createOfficialPsionicSourceLifecyclePolicyV1 } from '../packages/source-data/official-psionic-source-lifecycle-policy-v1.mjs';
import { projectOfficialDestroyedSourceTokenIdsV1 }
  from '../packages/rule-atoms/official-unit-destruction-lifecycle-rules-kernel-v1.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const currentPolicy = process.argv.includes('--current-policy');
const scope = 'watchers-native-casualty' + (currentPolicy ? '-current' : '');
const output = parent + 'watchers-native-casualty/' + (currentPolicy ? 'current-policy/' : '');
const directory = path.join(root, output);
const sourceRef = parent + 'displacement-queries-multiple/multiple/checkpoint-r8.json';
const shadowId = 'unit:zeratul/shadow-strike-combat-phase@1';
const cases = ['partial', 'destroyed'];
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const piece = (state, id) => state.pieces.find(row => row.id === id);
const live = unit => unit.models.filter(model => model.isOnField !== false && !model.isDestroyed);
const roomId = id => 'wave2-' + scope + '-' + id;
const releaseId = id => 'wave3-' + scope + '-' + id + '-v1';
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
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
    definitionIds: [shadowId], includeMelee: true, includeHits: true });
}
async function makeScene(context, id) {
  const seed = (await read(sourceRef)).envelope.state;
  const unit = (unitInstanceId, recordKey) => ({ unitInstanceId, recordKey, compositionKind: 'small', upgrades: [] });
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: ['tactical_cards:robotics_facility'],
      units: [unit('watchers1', 'army_units:nerazim_watchers__adept_'), unit('stalker1', 'army_units:stalker')] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: [],
      units: [unit('zeratul2', 'army_units:zeratul')] },
  };
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [shadowId], canonicalResourceTypes: true, includeMelee: true,
    meleeWeaponDefinitionIds: ['unit:zeratul/master-warp-blade-combat-phase@1'],
    includeShieldedLifecycle: true, includePsionicTransfer: true, includePsionicTransferRoundEnd: true,
    includePsionicSourceDestructionCleanup: currentPolicy });
  const environmentKeys = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry'];
  let state = { ...Object.fromEntries(environmentKeys.map(key => [key, structuredClone(seed[key])])),
    ...setup.state, log: [], round: 1, phase: 'combat', activeSideKey: 'player2', firstPlayerSideKey: 'player1',
    phaseFirstActorByRound: { '1:combat': { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player1' } } };
  const freshProducer = id === 'producer';
  const effects = freshProducer ? [] : seed.pendingPsionicTransferEffects.filter(row => row.sourcePieceId === 'watchers1');
  assert.equal(effects.length, freshProducer ? 0 : 1);
  state.pendingPsionicTransferEffects = structuredClone(effects);
  state.psionicTransferUseHistory = freshProducer ? []
    : structuredClone(seed.psionicTransferUseHistory.filter(row => row.pieceId === 'watchers1'));
  if (freshProducer) {
    state.phase = 'movement'; state.activeSideKey = 'player1';
    state.phaseFirstActorByRound = { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } };
  }
  state.board.tokens = structuredClone(seed.board.tokens.filter(row => effects.some(effect => effect.tokenId === row.tokenId)));
  state.board.effectMarkers = []; state.board.markers = [];
  const target = piece(state, 'watchers1');
  for (const actor of state.pieces) {
    actor.isOnField = true; actor.isInReserves = false;
    actor.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: actor.id === 'watchers1' ? 32 + index % 2 * 1.65 : actor.id === 'zeratul2' ? 29.6 : 45,
      yInches: actor.id === 'watchers1' ? 10 + Math.floor(index / 2) * 1.65 : actor.id === 'zeratul2' ? 10.825 : 26 }));
  }
  const targetProfile = resolveOfficialEffectiveCombatProfileV1(state, target);
  const initialDamage = freshProducer ? 0 : id === 'partial' ? 4 : 13;
  const damageDomain = createOfficialCurrentProductCasualtyDomainV1({ targetPiece: target, targetProfile,
    incomingDamage: initialDamage, visibleModelIds: target.models.map(model => model.id),
    engagementGraph: deriveOfficialEngagementGraphV2(state), attackResolutionHash: hash({ declaredInitialDamage: initialDamage, id }),
    rulesRuntimeHash: state.officialMissionRuntimeDescriptor.runtimeHash });
  const initialSelection = resolveOfficialCurrentProductCasualtyDomainV1(damageDomain, damageDomain.legalSelections[0].selectionHash);
  applyOfficialSelectedRosterResolvedDamageV1(state, target, targetProfile, initialSelection);
  assert.equal(live(target).length, freshProducer || id === 'partial' ? 4 : 1);
  assert.equal(live(target)[0].remainingWounds, freshProducer ? 5 : 1);
  // Put the actual surviving model next to Zeratul; destroyed models stay out of play.
  live(target).forEach((model, index) => Object.assign(model, {
    xInches: 32 + index % 2 * 1.65, yInches: 10 + Math.floor(index / 2) * 1.65 }));
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, sourceRef, initialDamage, initialSelection,
    declaredCombatStart: true, declaredInitialDamage: true, actualShadeProducerReused: true,
    budget: 2000, fullRosterSpend: false, fullMatch: false, modelCalls: 0 };
}
async function registerScene(context, id, scene) {
  const runtime = runtimeFor(context, scene.state);
  const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const m = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
      sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
      components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    const { state, ...scenario } = scene;
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state, scenario }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const authority = await read(output + id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, authority.state);
    assert.deepEqual(runtime.descriptor, await read(output + id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { id, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function invoke(branch, credentials, key, select, parameters, kind = 'parameterized') {
  const current = await checkpoint(branch);
  await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[current.envelope.state.activeSideKey],
    operationKey: key, select, parameters, kind });
  return checkpoint(branch);
}
async function settle(branch, credentials) {
  for (let index = 0; index < 12; index++) {
    const current = await checkpoint(branch); const state = current.envelope.state;
    if (!state.pendingOfficialAutomaticHits && !state.pendingOfficialHitsPoolChoice && !state.pendingOfficialMeleePoolChoice) return current;
    const menu = branch.runtime.enumerate(state);
    if (menu.parameterDomains.length) {
      const domain = menu.parameterDomains[0]; const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
      const field = schema.required[0]; const spec = schema[field] || schema.properties?.[field];
      const value = spec.items ? spec.items.enum.slice(0, spec.minItems || 0) : spec.enum[0];
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, row => row.domainId === domain.domainId, () => ({ [field]: value }));
    } else {
      assert.equal(menu.candidates.length, 1);
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, () => true, null, 'finite');
    }
  }
  assert.fail('bounded casualty continuation did not settle');
}
function placements(state) {
  const models = live(piece(state, 'watchers1'));
  const token = state.board.tokens.find(row => row.createdByPieceId === 'watchers1');
  return { leadingModelId: models[0].id, placements: models.map((model, index) => ({ modelId: model.id,
    xMilliInches: Math.round(token.coordinate.x * 1000) + (index % 2 ? 1200 : -1200),
    yMilliInches: Math.round(token.coordinate.y * 1000) + (index < 2 ? -1200 : 1200) })) };
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef,
  contractVersion: currentPolicy ? 'T28-W3-07-Native-source-destruction-shade-cleanup-v1'
    : 'T28-W3-07-Native-casualty-to-source-owned-shade-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const source = context.dataset.recordsByKey['army_units:nerazim_watchers__adept_'].payload.upgrades.find(row => row.name === 'Psionic Transfer');
    assert.match(source.description, /all models of this Unit in Coherency/);
    const ref = await save('read.json', { source, sourceRef, role: 'fact_probe', modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    for (const id of cases) {
      const scene = await makeScene(context, id);
      const runtime = runtimeFor(context, scene.state);
      const projection = runtime.query(scene.state, { queryKind: 'psionic_transfer_projection' });
      assert.equal(projection.result.length, 1); assert.equal(projection.result[0].sourceActive, true);
      assert.ok(projection.result[0].targets.some(row => row.pieceId === 'zeratul2' && row.applies));
      await registerScene(context, id, scene);
    }
    const ref = await save('compile.json', { cases, fullMatch: false, phaseAndInitialDamageDeclared: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const results = [];
    for (const id of cases) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        let current = await checkpoint(branch);
        if (!current.envelope.state.log.some(row => row.events.some(event => event.type === 'automatic_hits_damage'))) {
          await invoke(branch, credentials, 'shadow', row => row.abilityName === 'Shadow Strike', domain => ({
            activeUnitId: 'zeratul2', paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.enum[0] }));
          current = await settle(branch, credentials);
        }
        let target = piece(current.envelope.state, 'watchers1');
        if (id === 'destroyed' && live(target).length) {
          await invoke(branch, credentials, 'fallback-fight', row => row.actionType === 'fight' && row.pieceId === 'zeratul2',
            () => ({ closeRanksMode: 'decline', allocations: [{ targetUnitId: 'watchers1', dice: 4 }] }));
          current = await settle(branch, credentials); target = piece(current.envelope.state, 'watchers1');
        }
        assert.ok(id === 'partial' ? live(target).length > 0 && live(target).length < 4 : live(target).length === 0,
          'Native dice did not produce the required casualty branch; preserve the actual result');
        if (branch.runtime.enumerate(current.envelope.state).parameterDomains.some(row => row.actionType === 'finish_activation')) {
          current = await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation', () => ({}));
        }
        assert.equal(current.envelope.state.selectedRosterActivationWindow, undefined);
        const projection = branch.runtime.query(current.envelope.state, { queryKind: 'psionic_transfer_projection' });
        const removedOnDestruction = currentPolicy && id === 'destroyed';
        if (removedOnDestruction) {
          assert.deepEqual(projection.result, []);
          assert.equal(current.envelope.state.pendingPsionicTransferEffects.length, 0);
          assert.equal(current.envelope.state.board.tokens.length, 0);
          assert.equal(current.envelope.state.psionicTransferDestructionHistory.length, 1);
        } else assert.equal(projection.result[0].sourceActive, id === 'partial');
        if (id === 'destroyed' && !removedOnDestruction) assert.ok(projection.result[0].targets.every(row => !row.applies));
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), current);
        const result = { id, revision: current.stateRevision, survivingModelIds: live(target).map(row => row.id),
          supply: target.currentSupply, sourceActive: projection.result[0]?.sourceActive ?? false,
          removedOnDestruction,
          actualNativeDamage: current.envelope.state.log.flatMap(row => row.events).filter(row => row.type === 'automatic_hits_damage'),
          queryReadonly: true };
        await save(id + '/consume.json', result); results.push(result);
        const state = structuredClone(current.envelope.state);
        for (const side of ['player1', 'player2']) state.players[side].passedPhases.combat = true;
        await registerScene(branch.context, id + '-round-end', { state, nativeSourceRef: output + id + '/checkpoint-r' + current.stateRevision + '.json',
          declaredCombatEnded: true, nativePhaseTransitionExecuted: false, fullMatch: false });
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases: results }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const results = [];
    for (const id of cases) {
      const branch = await product.branch(id + '-round-end');
      try {
        const credentials = await branch.native.create(roomId(branch.id), branch.authority);
        let current = await checkpoint(branch);
        if (currentPolicy && id === 'destroyed') {
          const menu = branch.runtime.query(current.envelope.state, { queryKind: 'psionic_transfer_round_end' });
          assert.equal(menu.result.canStart, false);
          assert.equal(menu.result.menu.parameterDomains.length, 0);
          assert.equal(menu.result.menu.candidates.length, 0);
          const cleaned = branch.runtime.lifecycle(current.envelope.state, { eventKind: 'cleanup_and_refresh' }).state;
          assert.equal(cleaned.pendingPsionicTransferEffects.length, 0);
          assert.equal(cleaned.board.tokens.length, 0);
          assert.equal(cleaned.psionicTransferDestructionHistory.length, 1);
          await save(branch.id + '/cleanup-product-state.json', { state: cleaned, nativeReceipt: false, realLifecycleCallback: true });
          const result = { id: branch.id, revision: 0, survivingModelIds: [], choice: 'not_queued_source_destroyed',
            noStaleRoundEndChoice: true, nativePhaseTransitionExecuted: false };
          await save(branch.id + '/successor.json', result); results.push(result);
          continue;
        }
        if (!current.envelope.state.pendingPsionicTransferRoundEnd && !current.envelope.state.psionicTransferRoundEndCompletedRound) {
          current = await invoke(branch, credentials, 'begin', row => row.action.actionType === 'begin_psionic_transfer_round_end', null, 'finite');
        }
        if (current.envelope.state.pendingPsionicTransferRoundEnd?.stage === 'choose') {
          const domain = branch.runtime.enumerate(current.envelope.state).parameterDomains[0];
          const schema = domain.sourceDomain.parameterSchema;
          assert.deepEqual(schema.choice.enum, id === 'partial' ? ['place', 'skip'] : ['skip']);
          assert.deepEqual(schema.placementPlan.exactModelIds, live(piece(current.envelope.state, 'watchers1')).map(row => row.id).sort());
          const parameters = id === 'partial' ? { choice: 'place', placementPlan: placements(current.envelope.state) } : { choice: 'skip' };
          const query = branch.runtime.query(current.envelope.state, { queryKind: 'psionic_transfer_round_end_preview',
            pieceId: 'watchers1', parameters });
          const instantiated = branch.runtime.instantiate(current.envelope.state, domain, parameters);
          assert.deepEqual(query.result.action, instantiated.action);
          current = await invoke(branch, credentials, 'choose', row => row.domainId === domain.domainId, () => parameters);
        }
        if (current.envelope.state.pendingPsionicTransferRoundEnd) {
          current = await invoke(branch, credentials, 'complete', row => row.action.actionType === 'complete_psionic_transfer_round_end', null, 'finite');
        }
        const after = current.envelope.state;
        assert.equal(after.pendingPsionicTransferRoundEnd, undefined);
        const cleaned = branch.runtime.lifecycle(after, { eventKind: 'cleanup_and_refresh' }).state;
        assert.equal(cleaned.pendingPsionicTransferEffects.length, 0);
        assert.equal(cleaned.board.tokens.filter(row => row.tokenKind === 'shade').length, 0);
        assert.deepEqual(branch.runtime.lifecycle(cleaned, { eventKind: 'cleanup_and_refresh' }).state.psionicTransferCleanupHistory, cleaned.psionicTransferCleanupHistory);
        await save(branch.id + '/cleanup-product-state.json', { state: cleaned, nativeReceipt: false, realLifecycleCallback: true });
        const result = { id: branch.id, revision: current.stateRevision, survivingModelIds: live(piece(after, 'watchers1')).map(row => row.id),
          choice: after.resolvedPsionicTransferRoundEnd.at(-1).choice, cleanupIdempotent: true, queryEqualsCompiledAction: true,
          nativePhaseTransitionExecuted: false };
        await save(branch.id + '/successor.json', result); results.push(result);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', { cases: results }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const results = [];
    for (const id of cases.flatMap(value => [value, value + '-round-end'])) {
      const branch = await product.branch(id);
      try {
        await branch.native.restoreDependencies(roomId(id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(id));
        const bundle = await branch.native.store.loadReplayBundle(roomId(id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const files = (await fs.readdir(path.join(directory, id))).filter(name => /^checkpoint-r\d+\.json$/.test(name));
        for (const file of files) {
          const expected = (await read(output + id + '/' + file)).envelope;
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
        }
        if (id.endsWith('-round-end')) {
          const cleaned = branch.runtime.lifecycle(before.envelope.state, { eventKind: 'cleanup_and_refresh' }).state;
          assert.deepEqual(cleaned, (await read(output + id + '/cleanup-product-state.json')).state);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
        results.push({ id, receipts: receipts.length, checkpoints: files.length, replayExact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases: results }); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;

if (result.status === 'passed' && process.argv.includes('--facts-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'facts-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'cold-recovery.json',
    contractVersion: 'T28-W3-07-actual-casualty-shade-facts-v1',
  }, steps: [{ name: 'consume', repairRef, openProduct, check: async product => {
    const results = [];
    for (const id of cases) {
      const branch = await product.branch(id + '-round-end');
      try {
        await branch.native.restoreDependencies(roomId(branch.id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(branch.id));
        const projection = branch.runtime.query(before.envelope.state, { queryKind: 'psionic_transfer_projection' });
        if (currentPolicy && id === 'destroyed') {
          assert.deepEqual(projection.result, []);
          assert.throws(() => branch.runtime.query(before.envelope.state, { queryKind: 'psionic_transfer_round_end_preview',
            pieceId: 'watchers1', parameters: { choice: 'place', placementPlan: { leadingModelId: 'removed', placements: [] } } }),
          /CHARACTERISTIC_PSIONIC_TRANSFER_QUERY_DOMAIN_UNAVAILABLE/);
          assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
          results.push({ id, queryReadonly: true, destroyedSourcePlacementRejected: true, noStaleEffectReference: true });
          continue;
        }
        assert.equal(projection.result[0].sourceActive, id === 'partial');
        const choice = (await read(output + branch.id + '/checkpoint-r1.json')).envelope.state;
        const menu = branch.runtime.enumerate(choice);
        const domain = menu.parameterDomains.find(row => row.actionType === 'choose_psionic_transfer_round_end');
        assert.ok(domain);
        if (id === 'partial') {
          const plan = placements(choice);
          const removed = piece(choice, 'watchers1').models.find(row => row.isDestroyed);
          assert.ok(removed);
          plan.placements.push({ modelId: removed.id, xMilliInches: 36000, yMilliInches: 14000 });
          assert.throws(() => branch.runtime.instantiate(choice, domain, { choice: 'place', placementPlan: plan }),
            /MODEL_BASE_GEOMETRY_PLACEMENT_DENOMINATOR_INVALID/);
        } else {
          assert.throws(() => branch.runtime.instantiate(choice, domain, { choice: 'place', placementPlan: {
            leadingModelId: piece(choice, 'watchers1').models[0].id, placements: [] } }), /PSIONIC_TRANSFER_ROUND_END_CHOICE_INVALID/);
        }
        const missing = structuredClone(before.envelope.state);
        missing.pieces = missing.pieces.filter(row => row.id !== 'watchers1');
        assert.throws(() => branch.runtime.query(missing, { queryKind: 'psionic_transfer_projection' }),
          /PSIONIC_TRANSFER_EFFECT_BINDING_INVALID/);
        assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
        results.push({ id, queryReadonly: true, missingSourceRejected: true,
          destroyedModelPlacementRejected: id === 'partial', destroyedSourcePlacementRejected: id === 'destroyed' });
      } finally { branch.close(); }
    }
    const ref = await save('facts-control.json', { cases: results, nativeActions: 0, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ factsControl: control.status, failures: control.failures }));
  if (control.status !== 'passed') process.exitCode = 1;
}

if (result.status === 'passed' && currentPolicy && process.argv.includes('--producer-control')) {
  const producer = await runProductBoundaryCheck({ directory: path.join(directory, 'producer-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'cold-recovery.json',
    contractVersion: 'T28-W3-07-source-lifecycle-current-producer-v1',
  }, steps: [
    { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
      const scene = await makeScene(context, 'producer');
      assert.equal(scene.state.pendingPsionicTransferEffects.length, 0);
      assert.equal(runtimeFor(context, scene.state).descriptor.runtimeVersion, '3.62.0');
      await registerScene(context, 'producer', scene);
      return { evidenceRef: output + 'producer/authority.json', checkpointRef: output + 'producer/authority.json' };
    } },
    { name: 'consume', repairRef, openProduct, check: async product => {
      const branch = await product.branch('producer');
      try {
        const credentials = await branch.native.create(roomId(branch.id), branch.authority);
        let current = await checkpoint(branch);
        if (!current.envelope.state.psionicTransferUseHistory.length) {
          const domain = branch.runtime.enumerate(current.envelope.state).parameterDomains.find(row => row.actionType === 'set_psionic_transfer_shade');
          assert.ok(domain);
          const parameters = { coordinate: { xMilliInches: 38000, yMilliInches: 10000 },
            paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.choices[0] };
          const query = branch.runtime.query(current.envelope.state, { queryKind: 'psionic_transfer_placement_preview', pieceId: 'watchers1', parameters });
          const commit = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials.player1,
            operationKey: 'shade', select: row => row.domainId === domain.domainId, parameters: () => parameters });
          assert.deepEqual(commit.preview.core.action, query.result.action);
          current = await checkpoint(branch);
        }
        if (current.envelope.state.selectedRosterActivationWindow) {
          current = await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation', () => ({}));
        }
        assert.equal(current.envelope.state.pendingPsionicTransferEffects.length, 1);
        assert.equal(current.envelope.state.board.tokens[0].baseDiameterMm, 40);
        assert.equal(current.envelope.state.psionicTransferDestructionHistory, undefined);
        const ref = await save('producer/consume.json', { revision: current.stateRevision,
          currentProducerNativeExecuted: true, queryEqualsNativePreview: true, originalActivationFinished: true });
        return { evidenceRef: ref, checkpointRef: output + 'producer/checkpoint-r' + current.stateRevision + '.json' };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const branch = await product.branch('producer');
      try {
        await branch.native.restoreDependencies(roomId(branch.id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(branch.id));
        const bundle = await branch.native.store.loadReplayBundle(roomId(branch.id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (let revision = 0; revision <= before.stateRevision; revision++) {
          const expected = (await read(output + 'producer/checkpoint-r' + revision + '.json')).envelope;
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
        const ref = await save('producer/cold-recovery.json', { receipts: receipts.length, checkpoints: before.stateRevision + 1, replayExact: true });
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { branch.close(); }
    } },
  ] });
  console.log(JSON.stringify({ producerControl: producer.status, failures: producer.failures }));
  if (producer.status !== 'passed') process.exitCode = 1;
}

if (result.status === 'passed' && currentPolicy && process.argv.includes('--legacy-control')) {
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
    sourceRef: parent + 'watchers-native-casualty/source-destruction-red.json',
    contractVersion: 'T28-W3-07-source-cleanup-legacy-version-isolation-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: sourceProduct, check: async () => {
    let comparedCases = 0;
    for (let mask = 0; mask < 256; mask++) {
      const tokens = Array.from({ length: 4 }, (_, index) => ({ id: 'token-' + index,
        createdByPieceId: mask & 1 << index ? 'source' : 'other', stayInPlay: Boolean(mask & 1 << (index + 4)) }));
      const expected = { removeBoardTokenIds: tokens.filter(token => token.createdByPieceId === 'source' && token.stayInPlay !== true).map(token => token.id).sort(),
        stayInPlayTokenIds: tokens.filter(token => token.createdByPieceId === 'source' && token.stayInPlay === true).map(token => token.id).sort() };
      assert.deepEqual(projectOfficialDestroyedSourceTokenIdsV1(tokens, 'source'), expected);
      assert.deepEqual(projectOfficialDestroyedSourceTokenIdsV1(tokens.map(({ id, ...rest }) => ({ ...rest, tokenId: id })), 'source', 'tokenId'), expected);
      comparedCases++;
    }
    const results = [];
    const original = parent + 'watchers-native-casualty/';
    const product = registry(path.join(root, original));
    try {
      for (const id of cases.flatMap(value => [value, value + '-round-end'])) {
        const prefix = original + id + '/';
        const legacyRoomId = 'wave2-watchers-native-casualty-' + id;
        const context = await product.resolver.resolve({ releaseId: 'wave3-watchers-native-casualty-' + id + '-v1', purpose: 'area_ability_component' });
        const authority = await read(prefix + 'authority.json');
        const runtime = runtimeFor(context, authority.state);
        assert.deepEqual(runtime.descriptor, await read(prefix + 'runtime.json'));
        const native = openWave3EngineeringRoomV1({ directory: path.join(root, prefix), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          await native.restoreDependencies(legacyRoomId, authority);
          const before = await native.store.loadRoom(legacyRoomId);
          const bundle = await native.store.loadReplayBundle(legacyRoomId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, before.envelope);
          assert.deepEqual(await native.store.loadRoom(legacyRoomId), before);
          results.push({ id, receipts: receipts.length, fullReplayExact: true, descriptorExact: true, originalRoomUnchanged: true });
        } finally { native.close(); }
      }
    } finally { product.close(); }
    const ref = await save('legacy-control.json', { cases: results, comparedTokenPartitions: comparedCases,
      oldRuleBehaviorPreserved: true, oldDefectRetainedOnlyUnderOriginalVersion: true, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ legacyControl: legacy.status, failures: legacy.failures }));
  if (legacy.status !== 'passed') process.exitCode = 1;
}

if (result.status === 'passed' && currentPolicy && process.argv.includes('--multiple-source-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'multiple-source-control'), identity: {
    factoryModule: 'packages/product-composition/official-psionic-transfer-runtime-v1.mjs',
    factoryExport: 'createOfficialPsionicTransferRuntimeV1', sourceRef,
    contractVersion: 'T28-W3-07-current-source-destruction-isolation-v1',
  }, steps: [{ name: 'consume', repairRef, openProduct: sourceProduct, check: async context => {
    const state = structuredClone((await read(sourceRef)).envelope.state);
    state.officialPsionicSourceLifecyclePolicy = createOfficialPsionicSourceLifecyclePolicyV1({ context });
    const runtime = createOfficialPsionicTransferRuntimeV1({ context, source: state.officialPsionicTransferSourceBundle, state });
    const otherEffect = structuredClone(state.pendingPsionicTransferEffects.find(row => row.sourcePieceId === 'watchers3'));
    const otherToken = structuredClone(state.board.tokens.find(row => row.createdByPieceId === 'watchers3'));
    const target = piece(state, 'watchers1');
    const profile = resolveOfficialEffectiveCombatProfileV1(state, target);
    const domain = createOfficialCurrentProductCasualtyDomainV1({ targetPiece: target, targetProfile: profile,
      incomingDamage: 100, visibleModelIds: live(target).map(row => row.id), engagementGraph: deriveOfficialEngagementGraphV2(state),
      attackResolutionHash: hash({ probe: 'two-source-death' }), rulesRuntimeHash: state.officialMissionRuntimeDescriptor.runtimeHash });
    applyOfficialSelectedRosterResolvedDamageV1(state, target, profile,
      resolveOfficialCurrentProductCasualtyDomainV1(domain, domain.legalSelections[0].selectionHash));
    const observed = runtime.afterTransition({ state, events: [] });
    assert.deepEqual(observed.state.pendingPsionicTransferEffects, [otherEffect]);
    assert.deepEqual(observed.state.board.tokens, [otherToken]);
    assert.deepEqual(runtime.afterTransition(observed), observed);
    const tampered = structuredClone(state);
    tampered.officialPsionicSourceLifecyclePolicy.preserveStayInPlay = false;
    assert.throws(() => createOfficialPsionicTransferRuntimeV1({ context,
      source: tampered.officialPsionicTransferSourceBundle, state: tampered }), /PSIONIC_SOURCE_LIFECYCLE_POLICY_MISMATCH/);
    assert.throws(() => projectOfficialDestroyedSourceTokenIdsV1([], undefined), /UNIT_DESTRUCTION_PIECE_REQUIRED/);
    assert.throws(() => projectOfficialDestroyedSourceTokenIdsV1([], ''), /UNIT_DESTRUCTION_PIECE_REQUIRED/);
    const ref = await save('multiple-source-control.json', { sourceRef, remainingEffectExact: true, remainingTokenExact: true,
      repeatTransitionIdempotent: true, modifiedPolicyRejected: true, missingSourceIdRejected: true,
      scope: 'Readonly actual two-Native-Shade state with deterministic damage and current source lifecycle', nativeActions: 0, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ multipleSourceControl: control.status, failures: control.failures }));
  if (control.status !== 'passed') process.exitCode = 1;
}
