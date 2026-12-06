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
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'watchers-round-end/';
const directory = path.join(root, output);
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const transferId = 'unit:nerazim_watchers__adept_/psionic-transfer-movement-phase@1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-watchers-round-end-' + id;
const releaseId = id => 'wave3-watchers-round-end-' + id + '-v1';
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context,
  spatialState: state, definitionIds: [pathId] });
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice('--repair-ref='.length);
const schemaOf = domain => domain.sourceDomain?.parameterSchema || domain.parameterSchema;
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'corrosive-bile-producer'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-corrosive-bile-producer-large-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
async function makeState(context) {
  const seed = (await read(parent + 'corrosive-bile-producer/large/authority.json')).state;
  const environment = Object.fromEntries(['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry']
    .map(key => [key, structuredClone(seed[key])]));
  const legacyDisclosurePolicy = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle;
  const unit = (unitInstanceId, recordKey) => ({ unitInstanceId, recordKey, compositionKind: 'small', upgrades: [] });
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
      tacticalCardRecordKeys: ['tactical_cards:robotics_facility'], units: [unit('watchers1', 'army_units:nerazim_watchers__adept_'),
        unit('watchers3', 'army_units:nerazim_watchers__adept_'), unit('stalker1', 'army_units:stalker')] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
      tacticalCardRecordKeys: [], units: [unit('watchers2', 'army_units:nerazim_watchers__adept_'), unit('stalker2', 'army_units:stalker')] },
  };
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide, legacyDisclosurePolicy,
    characteristicDefinitionIds: [pathId], canonicalResourceTypes: true, includeActionPerformedStatusLifecycle: true,
    includePsionicTransfer: true, includePsionicTransferRoundEnd: true });
  const state = { ...environment, ...roster.state, log: [], phase: 'movement', round: 1, activeSideKey: 'player1', firstPlayerSideKey: 'player1',
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  delete state.selectedRosterActivationWindow;
  for (const piece of state.pieces) {
    piece.isOnField = true;
    piece.isInReserves = false;
    piece.models.forEach((model, index) => {
      const positions = { watchers1: [26, 10], watchers2: [10, 10], watchers3: [44, 10], stalker1: [45, 26], stalker2: [8, 26] };
      const [x, y] = positions[piece.id];
      Object.assign(model, { isOnField: true, xInches: x - index % 2 * 1.675, yInches: y + Math.floor(index / 2) * 1.675 });
    });
  }
  return refreshOfficialReleaseRosterDerivedStateV2({ context, state });
}
async function registerScene(context, state, id, scenario = {}) {
  const runtime = runtimeFor(context, state);
  const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const manifest = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset,
      snapshot: context.snapshot, sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef,
      snapshotRef: manifest.source.snapshotRef, sourceRevisionRef: manifest.source.sourceRevisionRef,
      referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state, scenario: {
      budget: 2000, fullRosterSpend: false, fullMatch: false, declaredRound: 1, declaredPhase: state.phase,
      declaredInitialPositions: true, fullFrozenBoardPreserved: true, enabledFactionHiddenLossReaction: false,
      postPlaceReactionSourceEnabled: false, displacementConsumerPending: true, ...scenario } }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const authority = await read(output + id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, structuredClone(authority.state));
    assert.deepEqual(runtime.descriptor, await read(output + id + '/runtime.json'));
    const folder = path.join(directory, id);
    const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite', rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { id, folder, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function invoke(branch, credentials, operationKey, actionType, pieceId, parameters, queryKind) {
  const beforeRef = branch.id + '/' + operationKey + '-before.json';
  let before;
  try { before = (await read(output + beforeRef)).envelope; }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    before = (await branch.native.store.loadRoom(roomId(branch.id))).envelope;
    await save(beforeRef, { envelope: before });
  }
  const aggregate = await branch.native.store.loadRoom(roomId(branch.id));
  const domain = parameters && branch.runtime.enumerate(before.state).parameterDomains.find(row => row.actionType === actionType && row.pieceId === pieceId);
  const semantic = parameters && parameters(domain, before.state);
  const query = queryKind && branch.runtime.query(before.state, { queryKind, pieceId, parameters: semantic });
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), aggregate, 'query mutated the Room');
  const applied = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[before.state.activeSideKey], operationKey,
    kind: parameters ? 'parameterized' : 'finite', select: row => {
      const candidate = parameters ? row : row.action;
      return candidate.actionType === actionType && (pieceId === undefined || candidate.pieceId === pieceId);
    },
    parameters: () => semantic });
  if (query) assert.deepEqual(applied.preview.core.action, query.result.action);
  const revision = applied.preview.core.expectedStateRevision + 1;
  const latest = await checkpoint(branch);
  const envelope = latest.stateRevision === revision ? latest.envelope
    : (await read(output + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
  return { envelope, applied };
}
function move(domain, state) {
  const actor = state.pieces.find(piece => piece.id === domain.pieceId);
  const positions = actor.models.map(model => ({ modelId: model.id, xMilliInches: Math.round((model.xInches - 1) * 1000),
    yMilliInches: Math.round(model.yInches * 1000), elevation: 'ground', supportTerrainIds: [] }));
  const { modelId, ...point } = positions[0];
  return { leadingModelId: modelId, path: [point], placements: positions.slice(1) };
}
function placement(state, pieceId) {
  const actor = state.pieces.find(piece => piece.id === pieceId);
  const token = state.board.tokens.find(row => row.createdByPieceId === pieceId);
  const models = actor.models.filter(model => !model.isDestroyed && model.isOnField !== false);
  return { leadingModelId: models[0].id, placements: models.map((model, index) => ({ modelId: model.id,
    xMilliInches: Math.round(token.coordinate.x * 1000) + (index % 2 ? 1200 : -1200),
    yMilliInches: Math.round(token.coordinate.y * 1000) + (index < 2 ? -1200 : 1200) })) };
}
async function replay(branch) {
  await branch.native.restoreDependencies(roomId(branch.id), branch.authority);
  const original = await branch.native.store.loadRoom(roomId(branch.id));
  const bundle = await branch.native.store.loadReplayBundle(roomId(branch.id));
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  const files = (await fs.readdir(branch.folder)).filter(name => /^checkpoint-r\d+\.json$/.test(name));
  for (const file of files) {
    const expected = (await read(output + branch.id + '/' + file)).envelope;
    const result = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
    assert.equal(result.ok, true, JSON.stringify(result));
    assert.deepEqual(result.envelope, expected);
  }
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), original);
  return { id: branch.id, receipts: receipts.length, checkpoints: files.length, replayExact: true };
}

await fs.mkdir(directory, { recursive: true });
const boundary = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: 'build/ticket-28-wave3-source-candidate-20261112-v1/compiled/dataset.json',
  contractVersion: 'T28-W3-07-shade-round-end-choice-and-cleanup-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const state = await makeState(context);
    const runtime = runtimeFor(context, state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.35.0');
    assert.equal(runtime.descriptor.psionicTransferRoundEndPending, false);
    assert.equal(runtime.descriptor.psionicTransferDisplacementPending, true);
    assert.equal(runtime.descriptor.psionicTransferRoundEndRuntime.roundEndConsumerReady, true);
    assert.equal(runtime.query(state, { queryKind: 'psionic_transfer_round_end' }).result.canStart, false);
    const ref = await save('read.json', { policy: state.officialPsionicTransferRoundEndPolicy, runtime: runtime.descriptor,
      actualRosterFactory: true, additionalPlayer1Card: 'tactical_cards:robotics_facility' });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const state = await makeState(context);
    const bad = structuredClone(state);
    bad.officialPsionicTransferRoundEndPolicy.optionalPlacement = false;
    assert.throws(() => runtimeFor(context, bad), /PSIONIC_TRANSFER_ROUND_END_POLICY_MISMATCH/);
    await registerScene(context, state, 'movement');
    const ref = await save('compile.json', { explicitPolicyFactory: true, wrongPolicyRejected: true,
      terrainCount: state.board.terrain.length, board: [state.board.widthInches, state.board.heightInches] });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const branch = await product.branch('movement');
    try {
      const credentials = await branch.native.create(roomId(branch.id), branch.authority);
      await checkpoint(branch);
      let current;
      for (const pieceId of ['watchers1', 'watchers2', 'watchers3']) {
        current = await invoke(branch, credentials, pieceId + '-shade', 'set_psionic_transfer_shade', pieceId,
          domain => ({ coordinate: { xMilliInches: { watchers1: 32000, watchers2: 14000, watchers3: 39000 }[pieceId], yMilliInches: 10000 },
            paymentCardInstanceIds: schemaOf(domain).paymentCardInstanceIds.choices[0] }), 'psionic_transfer_placement_preview');
        current = await invoke(branch, credentials, pieceId + '-move', 'move', pieceId, move);
        current = await invoke(branch, credentials, pieceId + '-finish', 'finish_activation', pieceId, () => ({}));
      }
      assert.equal(current.envelope.state.board.tokens.filter(row => row.tokenKind === 'shade').length, 3);
      assert.throws(() => branch.runtime.lifecycle(current.envelope.state, { eventKind: 'cleanup_and_refresh' }), /PSIONIC_TRANSFER_ROUND_END_CHOICES_REQUIRED/);
      assert.throws(() => branch.runtime.lifecycle(current.envelope.state, { eventKind: 'round_end' }), /PSIONIC_TRANSFER_ROUND_END_CHOICES_REQUIRED/);
      const ref = await save('consume.json', { revision: current.envelope.stateRevision, tokens: 3, realNativePayments: 3,
        cleanupCannotBypassChoices: true, sameQueryAndNativePreview: true });
      return { evidenceRef: ref, checkpointRef: output + 'movement/checkpoint-r9.json' };
    } finally { branch.close(); }
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const movementBranch = await product.branch('movement');
    try {
      const original = (await movementBranch.native.store.loadRoom(roomId('movement'))).envelope.state;
      for (const id of ['place', 'skip', 'casualty', 'destroyed']) {
        const state = structuredClone(original);
        state.phase = 'combat';
        state.activeSideKey = 'player1';
        state.firstPlayerSideKey = 'player2';
        state.phaseFirstActorByRound['1:combat'] = { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player2' };
        delete state.selectedRosterActivationWindow;
        for (const side of ['player1', 'player2']) state.players[side].passedPhases.combat = true;
        if (['casualty', 'destroyed'].includes(id)) {
          const target = state.pieces.find(piece => piece.id === 'watchers2');
          const removed = id === 'casualty' ? target.models.slice(-1) : target.models;
          for (const model of removed) { model.isDestroyed = true; model.isOnField = false; model.remainingWounds = 0; }
          target.destroyedModelIds = removed.map(model => model.id).sort();
          target.currentModels = target.models.filter(model => !model.isDestroyed).length;
          if (id === 'destroyed') { target.isDestroyed = true; target.isOnField = false; target.currentSupply = 0; }
        }
        await registerScene(movementBranch.context, refreshOfficialReleaseRosterDerivedStateV2({ context: movementBranch.context, state }), id,
          { sourceRef: output + 'movement/checkpoint-r9.json', independentDeclaredCombatEnd: true,
            declaredModelRemovalCondition: ['casualty', 'destroyed'].includes(id) });
      }
    } finally { movementBranch.close(); }
    const cases = [];
    for (const id of ['place', 'skip', 'casualty', 'destroyed']) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        await checkpoint(branch);
        let current = await invoke(branch, credentials, 'begin', 'begin_psionic_transfer_round_end');
        assert.equal(current.envelope.state.activeSideKey, 'player2');
        assert.ok(branch.runtime.enumerate(current.envelope.state).parameterDomains.every(row => row.pieceId === 'watchers2'));
        const domain = branch.runtime.enumerate(current.envelope.state).parameterDomains[0];
        const plan = id !== 'destroyed' && placement(current.envelope.state, 'watchers2');
        if (id === 'destroyed') assert.deepEqual(schemaOf(domain).choice.enum, ['skip']);
        else {
          assert.throws(() => branch.runtime.instantiate(current.envelope.state, domain, { choice: 'place', tokenId: 'model-authored', placementPlan: plan }), /PSIONIC_TRANSFER_ROUND_END_CHOICE_INVALID/);
          const missing = structuredClone(plan);
          missing.placements.pop();
          assert.throws(() => branch.runtime.instantiate(current.envelope.state, domain, { choice: 'place', placementPlan: missing }), /MODEL_BASE_GEOMETRY_PLACEMENT_DENOMINATOR_INVALID/);
          const duplicate = structuredClone(plan);
          duplicate.placements[1].modelId = duplicate.placements[0].modelId;
          assert.throws(() => branch.runtime.instantiate(current.envelope.state, domain, { choice: 'place', placementPlan: duplicate }), /MODEL_BASE_GEOMETRY_PLACEMENT_MODEL_INVALID/);
          const far = structuredClone(plan);
          far.placements[0].xMilliInches = 20000;
          assert.throws(() => branch.runtime.instantiate(current.envelope.state, domain, { choice: 'place', placementPlan: far }), /MODEL_BASE_GEOMETRY_WHOLLY_WITHIN_REQUIRED/);
        }
        const choice = ['skip', 'destroyed'].includes(id) ? { choice: 'skip' } : { choice: 'place', placementPlan: plan };
        current = await invoke(branch, credentials, 'watchers2-choice', 'choose_psionic_transfer_round_end', 'watchers2', () => choice, 'psionic_transfer_round_end_preview');
        assert.equal(current.envelope.state.activeSideKey, 'player1');
        assert.equal(branch.runtime.enumerate(current.envelope.state).parameterDomains.length, 2);
        for (const pieceId of ['watchers3', 'watchers1']) {
          current = await invoke(branch, credentials, pieceId + '-choice', 'choose_psionic_transfer_round_end', pieceId,
            (selected, state) => ({ choice: 'place', placementPlan: placement(state, pieceId) }), 'psionic_transfer_round_end_preview');
        }
        current = await invoke(branch, credentials, 'complete', 'complete_psionic_transfer_round_end');
        assert.equal(current.envelope.state.pendingPsionicTransferRoundEnd, undefined);
        assert.equal(current.envelope.state.activeSideKey, 'player1');
        assert.deepEqual(current.envelope.state.resolvedPsionicTransferRoundEnd.map(row => row.sourcePieceId), ['watchers2', 'watchers3', 'watchers1']);
        const after = current.envelope.state;
        const source = branch.authority.state.pieces.find(piece => piece.id === 'watchers2');
        const target = after.pieces.find(piece => piece.id === 'watchers2');
        if (['skip', 'destroyed'].includes(id)) assert.deepEqual(target.models, source.models);
        if (id === 'casualty') assert.deepEqual(target.models.find(model => model.isDestroyed), source.models.find(model => model.isDestroyed));
        const cleaned = branch.runtime.lifecycle(after, { eventKind: 'cleanup_and_refresh' }).state;
        assert.equal(cleaned.board.tokens.filter(token => token.tokenKind === 'shade').length, 0);
        assert.equal(cleaned.pendingPsionicTransferEffects.length, 0);
        assert.deepEqual(branch.runtime.lifecycle(cleaned, { eventKind: 'cleanup_and_refresh' }).state.psionicTransferCleanupHistory, cleaned.psionicTransferCleanupHistory);
        assert.equal(branch.runtime.query(cleaned, { queryKind: 'psionic_transfer_projection' }).result.length, 0);
        await save(id + '/cleanup-product-state.json', { state: cleaned, nativeReceipt: false, realLifecycleCallback: true });
        cases.push({ id, revision: current.envelope.stateRevision, firstPlayerPriority: true, controllerChoosesOwnOrder: true,
          choice, source2LiveModels: target.models.filter(model => !model.isDestroyed).length,
          nativeRoundEndComplete: true, cleanupProductCallback: true });
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['movement', 'place', 'skip', 'casualty', 'destroyed']) {
      const branch = await product.branch(id);
      try {
        cases.push(await replay(branch));
        if (id !== 'movement') {
          const state = (await branch.native.store.loadRoom(roomId(id))).envelope.state;
          const cleaned = branch.runtime.lifecycle(state, { eventKind: 'cleanup_and_refresh' }).state;
          assert.deepEqual(cleaned, (await read(output + id + '/cleanup-product-state.json')).state);
        }
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases, cleanupCallbackColdResultExact: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: boundary.status, passed: Object.keys(boundary.passed), failures: boundary.failures }));

if (boundary.status === 'passed') {
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'watchers-shade/compile.json',
    contractVersion: 'T28-W3-07-shade-round-end-previous-producer-compatibility-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: async () => registry(path.join(root, parent, 'watchers-shade')),
    check: async product => {
      const cases = [];
      for (const id of ['near', 'far', 'gain-hidden', 'run']) {
        const ref = parent + 'watchers-shade/' + id;
        const folder = path.join(root, ref);
        await fs.access(path.join(folder, 'room.sqlite'));
        const authority = await read(ref + '/authority.json');
        const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: 'area_ability_component' });
        const runtime = runtimeFor(context, structuredClone(authority.state));
        assert.equal(runtime.descriptor.runtimeVersion, '3.34.0');
        assert.deepEqual(runtime.descriptor, await read(ref + '/runtime.json'));
        const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite', rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const oldRoomId = 'wave2-watchers-shade-' + id;
          await native.restoreDependencies(oldRoomId, authority);
          const before = await native.store.loadRoom(oldRoomId);
          const bundle = await native.store.loadReplayBundle(oldRoomId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const files = (await fs.readdir(folder)).filter(name => /^checkpoint-r\d+\.json$/.test(name));
          for (const file of files) {
            const expected = (await read(ref + '/' + file)).envelope;
            const result = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
            assert.equal(result.ok, true, JSON.stringify(result));
            assert.deepEqual(result.envelope, expected);
          }
          assert.deepEqual(await native.store.loadRoom(oldRoomId), before);
          cases.push({ id, receipts: receipts.length, checkpoints: files.length, descriptorExact: true, replayExact: true });
        } finally { native.close(); }
      }
      const ref = await save('legacy-control.json', { cases });
      return { evidenceRef: ref, checkpointRef: ref };
    } }] });
  console.log(JSON.stringify({ legacyStatus: legacy.status, failures: legacy.failures }));
}

if (boundary.status === 'passed' && process.argv.includes('--contract-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'contract-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'place/checkpoint-r1.json',
    contractVersion: 'T28-W3-07-shade-round-end-parent-and-invalid-placement-v1',
  }, steps: [{ name: 'compile', repairRef, openProduct, check: async product => {
    const branch = await product.branch('place');
    const casualty = await product.branch('casualty');
    try {
      const state = (await read(output + 'place/checkpoint-r1.json')).envelope.state;
      const domain = branch.runtime.enumerate(state).parameterDomains[0];
      const plan = placement(state, 'watchers2');
      const badParent = structuredClone(state);
      badParent.pendingPsionicTransferRoundEnd.parentHash = 'bad-parent';
      assert.throws(() => branch.runtime.query(badParent, { queryKind: 'psionic_transfer_round_end' }), /PSIONIC_TRANSFER_ROUND_END_PARENT_INVALID/);
      const badToken = structuredClone(state);
      badToken.pendingPsionicTransferEffects[0].tokenId = 'missing-token';
      assert.throws(() => branch.runtime.query(badToken, { queryKind: 'psionic_transfer_round_end' }), /PSIONIC_TRANSFER_EFFECT_BINDING_INVALID/);
      const outside = structuredClone(plan);
      outside.placements[0].xMilliInches = 0;
      assert.throws(() => branch.runtime.instantiate(state, domain, { choice: 'place', placementPlan: outside }), /MODEL_BASE_GEOMETRY_PLACEMENT_OUTSIDE_BATTLEFIELD/);
      const overlap = structuredClone(plan);
      const token = state.board.tokens.find(row => row.createdByPieceId === 'watchers2');
      overlap.placements[0].xMilliInches = Math.round(token.coordinate.x * 1000);
      overlap.placements[0].yMilliInches = Math.round(token.coordinate.y * 1000);
      assert.throws(() => branch.runtime.instantiate(state, domain, { choice: 'place', placementPlan: overlap }), /TOKEN_MODEL_END_OVERLAP_PROHIBITED/);
      const candidate = branch.runtime.instantiate(state, domain, { choice: 'place', placementPlan: plan }).action;
      const staleDomain = structuredClone(candidate);
      staleDomain.sourceAction.domainId = 'unknown-source-domain';
      staleDomain.sourceActionHash = hash(staleDomain.sourceAction);
      assert.throws(() => branch.runtime.apply(state, staleDomain, {}), /PSIONIC_TRANSFER_ROUND_END_CHOICE_INVALID/);
      const injured = (await read(output + 'casualty/checkpoint-r1.json')).envelope.state;
      const injuredDomain = casualty.runtime.enumerate(injured).parameterDomains[0];
      const injuredPlan = placement(injured, 'watchers2');
      const dead = injured.pieces.find(piece => piece.id === 'watchers2').models.find(model => model.isDestroyed);
      injuredPlan.placements.push({ modelId: dead.id, xMilliInches: 14000, yMilliInches: 10000 });
      assert.throws(() => casualty.runtime.instantiate(injured, injuredDomain, { choice: 'place', placementPlan: injuredPlan }), /MODEL_BASE_GEOMETRY_PLACEMENT_DENOMINATOR_INVALID/);
      const ref = await save('contract-control/compile.json', { actualSavedNativeParents: true, noNewNativeWrites: true,
        badParentRejected: true, badTokenRejected: true, outsideBoardRejected: true, tokenOverlapRejected: true,
        staleDomainTypedError: true, destroyedModelCannotBeAdded: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); casualty.close(); }
  } }] });
  console.log(JSON.stringify({ contractControlStatus: control.status, failures: control.failures }));
}
