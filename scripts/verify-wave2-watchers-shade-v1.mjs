import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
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

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'watchers-shade/';
const directory = path.join(root, output);
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const transferId = 'unit:nerazim_watchers__adept_/psionic-transfer-movement-phase@1';
const farsightId = 'unit:nerazim_watchers__adept_/nerazim-farsight-any-phase@1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-watchers-shade-' + id;
const releaseId = id => 'wave3-watchers-shade-' + id + '-v1';
const hidden = (state, id = 'watchers1') => state.pieces.find(piece => piece.id === id).statuses
  .some(status => (status.statusName || status) === 'hidden');
const events = state => state.log.flatMap(row => row.events || []);
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: state, definitionIds: [pathId] });
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice('--repair-ref='.length);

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
  try {
    return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-corrosive-bile-producer-large-v1',
      purpose: 'area_ability_component' });
  } finally { product.close(); }
}
async function makeState(context, id) {
  const seed = (await read(parent + 'corrosive-bile-producer/large/authority.json')).state;
  const environment = Object.fromEntries(['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry']
    .map(key => [key, structuredClone(seed[key])]));
  const legacyDisclosurePolicy = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json'))
    .state.officialRosterDisclosureDataBundle;
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((sideKey, index) => [sideKey, {
    sideKey, scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: [],
    units: [{ unitInstanceId: 'watchers' + (index + 1), recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
      { unitInstanceId: 'stalker' + (index + 1), recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }],
  }]));
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide, legacyDisclosurePolicy,
    characteristicDefinitionIds: [pathId], canonicalResourceTypes: true,
    includeActionPerformedStatusLifecycle: true, includePsionicTransfer: true });
  const first = id === 'gain-hidden' ? 'player2' : 'player1';
  const state = { ...environment, ...roster.state, log: [], phase: 'movement', round: 1,
    activeSideKey: first, firstPlayerSideKey: first,
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: first } } };
  delete state.selectedRosterActivationWindow;
  for (const piece of state.pieces) {
    piece.isOnField = true;
    piece.isInReserves = false;
    piece.models.forEach((model, index) => {
      const position = {
        watchers1: { x: (id === 'far' ? 26 : 22) - index % 2 * 1.675, y: 10 + Math.floor(index / 2) * 1.675 },
        watchers2: { x: 10 - index % 2 * 1.675, y: 10 + Math.floor(index / 2) * 1.675 },
        stalker1: { x: 44, y: 26 }, stalker2: { x: 8, y: 26 },
      }[piece.id];
      Object.assign(model, { isOnField: true, xInches: position.x, yInches: position.y });
    });
  }
  return refreshOfficialReleaseRosterDerivedStateV2({ context, state });
}
function ability(runtime, state) {
  const domain = runtime.enumerate(state).parameterDomains.find(row => row.definitionId === pathId);
  assert.ok(domain, 'actual Path of Shadows domain required');
  const schema = domain.sourceDomain.parameterSchema;
  return { domain, parameters: { activeUnitId: schema.activeUnitId.const,
    paymentCardInstanceIds: schema.paymentCardInstanceIds.enum[0] } };
}
function transfer(runtime, state) {
  const domain = runtime.enumerate(state).parameterDomains.find(row => row.definitionId === transferId && row.pieceId === 'watchers2');
  assert.ok(domain, 'actual Psionic Transfer domain required');
  return { domain, parameters: { coordinate: { xMilliInches: 14000, yMilliInches: 10000 },
    paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.choices[0] } };
}
function movement(runtime, state, pieceId, deltaX, actionType = 'move') {
  const domain = runtime.enumerate(state).parameterDomains.find(row => row.actionType === actionType && row.pieceId === pieceId);
  assert.ok(domain, 'actual ' + actionType + ' domain required for ' + pieceId);
  const piece = state.pieces.find(row => row.id === pieceId);
  const placed = piece.models.filter(model => !model.isDestroyed).map(model => ({ modelId: model.id,
    xMilliInches: Math.round((model.xInches + deltaX) * 1000), yMilliInches: Math.round(model.yInches * 1000),
    elevation: 'ground', supportTerrainIds: [] }));
  const { modelId, ...point } = placed[0];
  return { domain, parameters: { leadingModelId: modelId, path: [point], placements: placed.slice(1) } };
}
function finish(runtime, state) {
  const domain = runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'finish_activation');
  assert.ok(domain, 'actual activation successor required');
  return { domain, parameters: {} };
}
async function registerScene(context, state, id) {
  const runtime = runtimeFor(context, state);
  const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const manifest = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset,
      snapshot: context.snapshot, sourceRevision: await read(manifest.source.sourceRevisionRef),
      datasetRef: manifest.source.datasetRef, snapshotRef: manifest.source.snapshotRef,
      sourceRevisionRef: manifest.source.sourceRevisionRef, referenceSources: manifest.source.references,
      sourcePolicy: manifest.source.policy, components: { ...manifest.components, rulesRuntime: {
        ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
      scenario: { budget: 2000, fullRosterSpend: false, fullMatch: false, declaredRound: 1,
        declaredPhase: state.phase, declaredInitialPositions: true, fullFrozenBoardPreserved: true,
        enabledFactionHiddenLossReaction: false, displacementConsumerPending: true, roundEndConsumerPending: true,
        ...(id === 'run' ? { sourceRef: output + 'far/checkpoint-r5.json', independentDeclaredAssault: true } : {}) } }));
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
    const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { id, authority, context, runtime, folder, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function commitChoice(branch, credentials, operationKey, select) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  const selected = select(current.envelope.state);
  const committed = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[current.envelope.state.activeSideKey],
    operationKey, select: row => row.domainId === selected.domain.domainId, parameters: () => selected.parameters });
  return { committed, after: await checkpoint(branch) };
}
async function verifyReplay(branch, ref) {
  await branch.native.restoreDependencies(roomId(branch.id), branch.authority);
  const before = await branch.native.store.loadRoom(roomId(branch.id));
  const bundle = await branch.native.store.loadReplayBundle(roomId(branch.id));
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  const files = (await fs.readdir(branch.folder)).filter(name => /^checkpoint-r\d+\.json$/.test(name));
  for (const file of files) {
    const expected = (await read(ref + '/' + file)).envelope;
    const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
    assert.equal(replay.ok, true, JSON.stringify(replay));
    assert.deepEqual(replay.envelope, expected);
  }
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
  return { id: branch.id, receipts: receipts.length, checkpoints: files.length, replayExact: true };
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: 'build/ticket-28-wave3-source-candidate-20261112-v1/compiled/dataset.json',
  contractVersion: 'T28-W3-07-watchers-shade-producer-farsight-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const state = await makeState(context, 'gain-hidden');
    const runtime = runtimeFor(context, state);
    assert.equal(state.officialBattlefieldAssetComponentProfile.componentEvidence.shade.baseDiameterMm, 40);
    assert.equal(runtime.descriptor.runtimeVersion, '3.34.0');
    for (const id of [transferId, farsightId]) assert.equal(runtime.catalogue.definitions.find(row => row.definitionId === id).execution.status, 'executable_exact');
    const ref = await save('read.json', { source: state.officialPsionicTransferSourceBundle,
      physical: state.officialBattlefieldAssetComponentProfile.componentEvidence.shade,
      catalogueHash: runtime.catalogue.catalogueHash });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const state = await makeState(context, 'gain-hidden');
    const runtime = runtimeFor(context, state);
    const selected = transfer(runtime, state);
    const candidate = runtime.instantiate(state, selected.domain, selected.parameters);
    const query = runtime.query(state, { queryKind: 'psionic_transfer_placement_preview', pieceId: 'watchers2', parameters: selected.parameters });
    assert.deepEqual(candidate, query.result);
    assert.equal(candidate.action.sourceAction.token.baseDiameterMm, 40);
    assert.equal(candidate.action.sourceAction.token.createdByPieceId, 'watchers2');
    const reject = (parameters, code) => assert.throws(() => runtime.instantiate(state, selected.domain, parameters), code);
    reject({ ...selected.parameters, coordinate: { xMilliInches: 22000, yMilliInches: 6000 } }, /BATTLEFIELD_ASSET_SHADE_WHOLE_BASE_RANGE_REQUIRED/);
    reject({ ...selected.parameters, coordinate: { xMilliInches: 10000, yMilliInches: 10000 } }, /BATTLEFIELD_ASSET_TOKEN_OVERLAPS_MODEL/);
    reject({ ...selected.parameters, tokenId: 'model-authored' }, /PSIONIC_TRANSFER_PARAMETERS_INVALID/);
    reject({ ...selected.parameters, coordinate: { xMilliInches: 0, yMilliInches: 10000 } }, /BATTLEFIELD_ASSET_FULL_BASE_OUTSIDE_BATTLEFIELD/);
    const wrongProfile = structuredClone(state);
    wrongProfile.officialBattlefieldAssetComponentProfile.componentEvidence.shade.baseDiameterMm = 28;
    assert.throws(() => runtimeFor(context, wrongProfile), /PSIONIC_TRANSFER_PHYSICAL_RELEASE_MISMATCH/);
    const wrongSource = structuredClone(state);
    wrongSource.officialPsionicTransferSourceBundle.resourceCost = 0;
    assert.throws(() => runtimeFor(context, wrongSource), /CHARACTERISTIC_PSIONIC_TRANSFER_SOURCE_MISMATCH/);
    const wrongPhase = { ...state, phase: 'assault' };
    assert.ok(!runtime.enumerate(wrongPhase).parameterDomains.some(row => row.definitionId === transferId));
    for (const id of ['near', 'far', 'gain-hidden']) await registerScene(context, await makeState(context, id), id);
    const ref = await save('compile.json', { queryMatchesCandidate: true, hostOwnsIdentity: true,
      geometryRangeAndOverlapRejected: true, releaseMismatchRejected: true, wrongPhaseRejected: true,
      frozenBoard: { width: state.board.width, height: state.board.height, terrainCount: state.board.terrain.length } });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['near', 'far', 'gain-hidden']) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        let current = await checkpoint(branch);
        if (id !== 'gain-hidden') {
          current = (await commitChoice(branch, credentials, 'hidden', state => ability(branch.runtime, state))).after;
          assert.equal(hidden(current.envelope.state), true);
          current = (await commitChoice(branch, credentials, 'hold', state => finish(branch.runtime, state))).after;
          assert.equal(hidden(current.envelope.state), true);
          assert.equal(current.envelope.state.activeSideKey, 'player2');
        }
        const before = await branch.native.store.loadRoom(roomId(id));
        const query = branch.runtime.query(before.envelope.state, { queryKind: 'psionic_transfer_placement_preview',
          pieceId: 'watchers2', parameters: transfer(branch.runtime, before.envelope.state).parameters });
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
        const commit = await commitChoice(branch, credentials, 'shade', state => transfer(branch.runtime, state));
        assert.deepEqual(commit.committed.preview.core.action, query.result.action);
        current = commit.after;
        assert.equal(current.envelope.state.board.tokens.filter(token => token.tokenKind === 'shade').length, 1);
        assert.equal(branch.runtime.enumerate(current.envelope.state).parameterDomains.some(row => row.definitionId === transferId), false);
        assert.equal(events(current.envelope.state).filter(event => event.type === 'psionic_transfer_shade_set').length, 1);
        if (id !== 'gain-hidden') {
          assert.equal(hidden(current.envelope.state), id === 'far');
          assert.equal(events(current.envelope.state).filter(event => event.type === 'nerazim_farsight_hidden_lost').length, id === 'far' ? 0 : 1);
        }
        const overlap = movement(branch.runtime, current.envelope.state, 'watchers2', 4);
        assert.throws(() => branch.runtime.instantiate(current.envelope.state, overlap.domain, overlap.parameters), /PSIONIC_TRANSFER_DISPLACEMENT_CONSUMER_REQUIRED/);
        current = (await commitChoice(branch, credentials, 'move-away', state => movement(branch.runtime, state, 'watchers2', -1))).after;
        current = (await commitChoice(branch, credentials, 'finish', state => finish(branch.runtime, state))).after;
        assert.equal(current.envelope.state.activeSideKey, 'player1');
        if (id === 'gain-hidden') {
          current = (await commitChoice(branch, credentials, 'hidden-in-aura', state => ability(branch.runtime, state))).after;
          assert.equal(hidden(current.envelope.state), false);
          assert.equal(events(current.envelope.state).filter(event => event.type === 'nerazim_farsight_hidden_lost').length, 1);
          current = (await commitChoice(branch, credentials, 'hold-after-aura', state => finish(branch.runtime, state))).after;
        }
        const state = current.envelope.state;
        const projected = branch.runtime.query(state, { queryKind: 'psionic_transfer_projection' });
        const sourceDead = structuredClone(state);
        sourceDead.pieces.find(piece => piece.id === 'watchers2').isDestroyed = true;
        const disabled = branch.runtime.query(sourceDead, { queryKind: 'psionic_transfer_projection' });
        assert.equal(disabled.result[0].sourceActive, false);
        assert.ok(disabled.result[0].targets.every(target => !target.applies));
        const missingToken = structuredClone(state);
        missingToken.board.tokens = [];
        assert.throws(() => branch.runtime.query(missingToken, { queryKind: 'psionic_transfer_projection' }), /PSIONIC_TRANSFER_EFFECT_BINDING_INVALID/);
        const payment = events(state).find(event => event.type === 'psionic_transfer_shade_set');
        assert.equal(payment.resourceType, 'PE');
        assert.equal(payment.resourceCost, 1);
        cases.push({ id, revision: current.stateRevision, hidden: hidden(state), payment, projected,
          hiddenMarkers: state.board.effectMarkers.filter(marker => marker.label === 'hidden').length,
          sourceDeathIsDeclaredCondition: true, sourceDeathDisablesFarsight: true });
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const branch = await product.branch('far');
    try {
      const original = await branch.native.store.loadRoom(roomId('far'));
      const state = structuredClone(original.envelope.state);
      state.phase = 'assault';
      state.activeSideKey = 'player1';
      state.phaseFirstActorByRound['1:assault'] = { round: 1, phase: 'assault', chosenFirstActorSideKey: 'player1' };
      delete state.selectedRosterActivationWindow;
      await registerScene(branch.context, state, 'run');
    } finally { branch.close(); }
    const run = await product.branch('run');
    try {
      const credentials = await run.native.create(roomId('run'), run.authority);
      await checkpoint(run);
      let current = (await commitChoice(run, credentials, 'run-into-aura', state => movement(run.runtime, state, 'watchers1', -4, 'run'))).after;
      const projected = run.runtime.query(current.envelope.state, { queryKind: 'psionic_transfer_projection' });
      assert.equal(projected.result[0].targets.find(target => target.pieceId === 'watchers1').applies, true);
      assert.equal(hidden(current.envelope.state), false);
      assert.equal(events(current.envelope.state).filter(event => event.type === 'nerazim_farsight_hidden_lost').length, 0,
        'Path expires after the actor Run, so this must not be counted as Farsight removal');
      assert.equal(current.envelope.state.actionPerformedStatusHistory.at(-1).pieceId, 'watchers1');
      current = (await commitChoice(run, credentials, 'finish-run', state => finish(run.runtime, state))).after;
      assert.equal(current.envelope.state.activeSideKey, 'player2');
      const ref = await save('successor.json', { revision: current.stateRevision, projected,
        independentDeclaredAssault: true, pathExpiryDisambiguated: true, actualNativeRun: true, nextSide: 'player2' });
      return { evidenceRef: ref, checkpointRef: output + 'run/checkpoint-r2.json' };
    } finally { run.close(); }
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['near', 'far', 'gain-hidden', 'run']) {
      const branch = await product.branch(id);
      try { cases.push(await verifyReplay(branch, output + id)); }
      finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));

if (result.status === 'passed') {
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'watchers-active-ranged/compile.json',
    contractVersion: 'T28-W3-07-watchers-shade-no-source-legacy-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: async () => registry(path.join(root, parent, 'watchers-active-ranged')),
    check: async product => {
      const cases = [];
      for (const id of ['hold-corrected', 'ranged']) {
        const ref = parent + 'watchers-active-ranged/' + id;
        const folder = path.join(root, ref);
        const authority = await read(ref + '/authority.json');
        const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: 'ability_component' });
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: structuredClone(authority.state),
          definitionIds: [pathId], includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true,
          weaponDefinitionIds: ['unit:nerazim_watchers__adept_/glaive-cannon-assault-phase@1'] });
        assert.deepEqual(runtime.descriptor, await read(ref + '/runtime.json'));
        const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const oldRoomId = 'wave2-watchers-' + id;
          await native.restoreDependencies(oldRoomId, authority);
          const before = await native.store.loadRoom(oldRoomId);
          const bundle = await native.store.loadReplayBundle(oldRoomId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, before.envelope);
          assert.deepEqual(await native.store.loadRoom(oldRoomId), before);
          cases.push({ id, receipts: receipts.length, descriptorExact: true, finalEnvelopeExact: true });
        } finally { native.close(); }
      }
      const ref = await save('legacy-control.json', { cases });
      return { evidenceRef: ref, checkpointRef: ref };
    } }] });
  console.log(JSON.stringify({ legacyStatus: legacy.status, failures: legacy.failures }));
}

if (result.status === 'passed' && process.argv.includes('--endpoint-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'endpoint-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'far/checkpoint-r3.json',
    contractVersion: 'T28-W3-07-shade-full-footprint-and-marker-control-v1',
  }, steps: [
    { name: 'compile', repairRef, openProduct, check: async product => {
      const branch = await product.branch('far');
      try {
        const state = (await read(output + 'far/checkpoint-r3.json')).envelope.state;
        const sourceDisabled = structuredClone(state);
        sourceDisabled.pieces.find(piece => piece.id === 'watchers2').structureRules = { specialAbilitiesDisabledThroughRound: 1 };
        assert.ok(!branch.runtime.enumerate(sourceDisabled).parameterDomains.some(row => row.definitionId === transferId));
        assert.equal(branch.runtime.query(sourceDisabled, { queryKind: 'psionic_transfer_projection' }).result[0].sourceActive, false);
        const malformed = structuredClone(state);
        malformed.psionicTransferUseHistory = [];
        assert.throws(() => branch.runtime.query(malformed, { queryKind: 'psionic_transfer_projection' }), /PSIONIC_TRANSFER_EFFECT_BINDING_INVALID/);
        const movementChoice = movement(branch.runtime, state, 'watchers2', 1);
        const actor = state.pieces.find(piece => piece.id === 'watchers2');
        movementChoice.parameters.placements = [
          { modelId: actor.models[1].id, xMilliInches: 14000, yMilliInches: 10000, elevation: 'ground', supportTerrainIds: [] },
          { modelId: actor.models[2].id, xMilliInches: 11000, yMilliInches: 11675, elevation: 'ground', supportTerrainIds: [] },
          { modelId: actor.models[3].id, xMilliInches: 12675, yMilliInches: 11675, elevation: 'ground', supportTerrainIds: [] },
        ];
        assert.throws(() => branch.runtime.instantiate(state, movementChoice.domain, movementChoice.parameters), /TOKEN_MODEL_END_OVERLAP_PROHIBITED/);
        const before = (await read(output + 'near/checkpoint-r2.json')).envelope.state;
        const after = (await read(output + 'near/checkpoint-r3.json')).envelope.state;
        const statuses = before.pieces.find(piece => piece.id === 'watchers1').statuses.filter(status => status.statusName === 'hidden');
        assert.equal(statuses.length, 1);
        for (const status of statuses) {
          assert.ok(before.board.effectMarkers.some(marker => marker.statusEffectHash === status.statusEffectHash));
          assert.ok(!after.board.effectMarkers.some(marker => marker.statusEffectHash === status.statusEffectHash));
        }
        const far = (await read(output + 'far/checkpoint-r3.json')).envelope.state;
        assert.ok(far.board.effectMarkers.some(marker => marker.label === 'hidden'));
        const ref = await save('endpoint-control/compile.json', { fullModelBaseGeometryUsed: true,
          nonLeadingOverlapRejected: true, sourceDisabled: true, missingHistoryRejected: true,
          nearMarkerRemoved: true, farMarkerPreserved: true });
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ['near', 'far', 'gain-hidden', 'run']) {
        const branch = await product.branch(id);
        try { cases.push(await verifyReplay(branch, output + id)); }
        finally { branch.close(); }
      }
      const ref = await save('endpoint-control/cold-recovery.json', { cases, finalGuardNativeReplayExact: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ endpointControlStatus: control.status, failures: control.failures }));
}
