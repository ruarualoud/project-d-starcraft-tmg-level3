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

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'displacement-queries-multiple/';
const directory = path.join(root, output);
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const transferId = 'unit:nerazim_watchers__adept_/psionic-transfer-movement-phase@1';
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice('--repair-ref='.length);
const roomId = id => 'wave2-displacement-queries-multiple-' + id;
const releaseId = id => 'wave3-displacement-queries-multiple-' + id + '-v1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: state, definitionIds: [pathId], includeMelee: true });
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'close-ranks-displacement'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-close-ranks-displacement-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
async function makeMultipleScene(context) {
  const seed = (await read(parent + 'watchers-round-end/movement/checkpoint-r9.json')).envelope.state;
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((sideKey, index) => [sideKey, {
    sideKey, scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
    tacticalCardRecordKeys: sideKey === 'player1' ? ['tactical_cards:robotics_facility'] : [],
    units: [{ unitInstanceId: 'watchers' + (index + 1), recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
      { unitInstanceId: 'stalker' + (index + 1), recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] },
      ...(sideKey === 'player1' ? [{ unitInstanceId: 'watchers3', recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] }] : [])],
  }]));
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [pathId], canonicalResourceTypes: true, includeMelee: true,
    includeActionPerformedStatusLifecycle: true, includePsionicTransfer: true, includePsionicTransferRoundEnd: true,
    includePsionicDisplacement: true, includePsionicCloseRanksDisplacement: true, includePsionicDisplacementMovementQueries: true });
  const environmentFields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry'];
  let state = { ...Object.fromEntries(environmentFields.map(key => [key, structuredClone(seed[key])])), ...setup.state,
    round: 1, phase: 'movement', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  state.board.tokens = [];
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    for (const model of piece.models) {
      const previous = seed.pieces.find(row => row.id === piece.id).models.find(row => row.id === model.id);
      Object.assign(model, { isOnField: true, xInches: previous.xInches, yInches: previous.yInches });
      if (piece.id === 'stalker2') Object.assign(model, { xInches: 29, yInches: 14 });
    }
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, audits: setup.state.armyCompositionUpgradeAuditsBySide,
    sourceRef: parent + 'watchers-round-end/movement/checkpoint-r9.json', declaredInitialPositions: true, newNativeShadeProductionRequired: true };
}
async function operationParameters(id) {
  const folder = id === 'close' ? parent + 'close-ranks-displacement/' : parent + 'displacement-special-movement/' + id + '/';
  const actionType = id === 'blink' ? 'resolve_relocation_ability' : id === 'charge' ? 'resolve_charge' : 'fight';
  for (const file of (await fs.readdir(path.join(root, folder))).filter(name => /^operation-.*\.json$/.test(name))) {
    const saved = await read(folder + file);
    const action = saved.preview.core.action;
    if (action.actionType !== actionType || action.sourceRuntimeKind !== 'psionic_displacement') continue;
    const original = action.sourceAction.originalAction;
    return { actionType, pieceId: original.pieceId,
      ...(id === 'blink' ? { definitionId: 'unit:stalker/blink-movement-phase@1' } : {}),
      ...(id === 'close' ? { weaponName: original.weaponName } : {}),
      parameters: original.relocationPlan?.canonicalParameters || original.chargeResolutionPlan?.canonicalParameters || original.meleePlan.canonicalParameters };
  }
  throw Error('SAVED_MOVEMENT_PARAMETERS_MISSING_' + id);
}
async function genericScene(context, id, policy) {
  const sourceRef = id === 'close' ? parent + 'close-ranks-displacement/checkpoint-r0.json'
    : parent + 'displacement-special-movement/' + id + '/checkpoint-r' + (id === 'charge' ? 1 : 0) + '.json';
  const state = structuredClone((await read(sourceRef)).envelope.state);
  state.officialPsionicDisplacementPolicy = structuredClone(policy);
  return { state, sourceRef, declaredInitialPositions: false, reusedActualNativeBeforeMovement: true };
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
        fullFrozenBoardPreserved: true, newModelCalls: 0 } }));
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
    return { id, context, authority, runtime, native, folder, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function savedState(branch, revision) {
  try { return (await read(output + branch.id + '/checkpoint-r' + revision + '.json')).envelope.state; }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const current = await checkpoint(branch);
    assert.equal(current.stateRevision, revision);
    return current.envelope.state;
  }
}
async function invoke(branch, credentials, sideKey, key, actionType, pieceId, parameters) {
  const value = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[sideKey], operationKey: key,
    select: row => row.actionType === actionType && row.pieceId === pieceId, parameters: () => parameters });
  await checkpoint(branch);
  return value;
}
function moveWatchers(state) {
  const actor = state.pieces.find(piece => piece.id === 'watchers2');
  return { leadingModelId: actor.models[0].id,
    path: [{ xMilliInches: 8000, yMilliInches: 10000, elevation: 'ground', supportTerrainIds: [] }],
    placements: actor.models.slice(1).map(model => ({ modelId: model.id, xMilliInches: Math.round(model.xInches * 1000) - 1000,
      yMilliInches: Math.round(model.yInches * 1000), elevation: 'ground', supportTerrainIds: [] })) };
}
function multipleRequest(state) {
  return { pieceId: 'stalker2', actionType: 'move', parameters: {
    leadingModelId: state.pieces.find(piece => piece.id === 'stalker2').models[0].id,
    path: [{ xMilliInches: 33000, yMilliInches: 10000, elevation: 'ground', supportTerrainIds: [] }], placements: [] } };
}
function queriedChoices(runtime, state, request, tokenIds) {
  const choices = [];
  const queries = [];
  for (const tokenId of tokenIds) {
    const queryRequest = { queryKind: 'psionic_transfer_displacement', ...request, tokenId, precedingDisplacements: choices };
    const query = runtime.query(state, queryRequest);
    assert.ok(query.solution.bestWitness);
    assert.equal(query.mutationAuthority, false);
    assert.equal(query.fullMovementExecutableNotCertified, true);
    queries.push({ request: structuredClone(queryRequest), result: query });
    choices.push({ tokenId, coordinate: query.solution.bestWitness.coordinate });
  }
  return { choices, queries };
}
async function replay(branch) {
  await branch.native.restoreDependencies(roomId(branch.id), branch.authority);
  const before = await branch.native.store.loadRoom(roomId(branch.id));
  const bundle = await branch.native.store.loadReplayBundle(roomId(branch.id));
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  for (let revision = 0; revision <= before.stateRevision; revision++) {
    const expected = (await read(output + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
    const actual = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
    assert.equal(actual.ok, true, JSON.stringify(actual));
    assert.deepEqual(actual.envelope, expected);
  }
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
  return { id: branch.id, receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true };
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'watchers-round-end/movement/checkpoint-r9.json',
  contractVersion: 'T28-W3-07-shared-query-multiple-source-shades-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const original = (await read(parent + 'displacement-special-movement/blink/checkpoint-r0.json')).envelope.state;
    const runtime = runtimeFor(context, original);
    const request = await operationParameters('blink');
    const legacyRequest = { pieceId: request.pieceId, actionType: request.actionType, parameters: request.parameters };
    assert.throws(() => runtime.query(original, { queryKind: 'psionic_transfer_displacement', ...legacyRequest,
      tokenId: original.board.tokens.find(token => token.tokenKind === 'shade').tokenId }), /PSIONIC_DISPLACEMENT_MOVEMENT_DOMAIN_UNAVAILABLE/);
    const ref = await save('read.json', { originalSpecialMovementQueryGapCaptured: true, sourceVersion: '3.37.0', modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const scene = await makeMultipleScene(context);
    assert.equal(runtimeFor(context, scene.state).descriptor.runtimeVersion, '3.39.0');
    for (const id of ['multiple', 'blink', 'charge', 'close']) {
      try { await fs.access(path.join(directory, id, 'authority.json')); continue; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      await registerScene(context, id, id === 'multiple' ? scene : await genericScene(context, id, scene.state.officialPsionicDisplacementPolicy));
    }
    const ref = await save('compile.json', { policyVersion: '1.2.0', producerAndRoundEndComposition: true,
      sharedRegisteredMovementInstantiation: true, sourceBoundQuery: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const branch = await product.branch('multiple');
    try {
      const credentials = await branch.native.create(roomId(branch.id), branch.authority);
      await savedState(branch, 0);
      for (const [beforeRevision, pieceId, x] of [[0, 'watchers1', 32000], [4, 'watchers3', 34000]]) {
        const state = await savedState(branch, beforeRevision);
        const domain = branch.runtime.enumerate(state).parameterDomains.find(row => row.pieceId === pieceId && row.definitionId === transferId);
        assert.ok(domain);
        await invoke(branch, credentials, 'player1', 'produce-' + pieceId, domain.actionType, pieceId, {
          coordinate: { xMilliInches: x, yMilliInches: 10000 },
          paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.choices[0] });
        await invoke(branch, credentials, 'player1', 'finish-' + pieceId, 'finish_activation', pieceId, {});
        if (beforeRevision === 0) {
          const opponent = await savedState(branch, 2);
          await invoke(branch, credentials, 'player2', 'opponent-move', 'move', 'watchers2', moveWatchers(opponent));
          await invoke(branch, credentials, 'player2', 'opponent-finish', 'finish_activation', 'watchers2', {});
        }
      }
      const current = await checkpoint(branch);
      assert.equal(current.stateRevision, 6);
      assert.equal(current.envelope.state.activeSideKey, 'player2');
      assert.equal(current.envelope.state.board.tokens.filter(token => token.tokenKind === 'shade').length, 2);
      assert.equal(current.envelope.state.cardResources.player1.filter(card => card.readiness === 'exhausted').length, 2);
      const ref = await save('consume.json', { nativeProducerReceipts: 6, nativeTwoSources: true, twoDistinctPayments: true,
        sourcePieceIds: current.envelope.state.board.tokens.map(token => token.createdByPieceId), originalEnemyActivationLegal: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const branch = await product.branch('multiple');
    try {
      const credentials = await branch.native.create(roomId(branch.id), branch.authority);
      const state = await savedState(branch, 6);
      const before = await branch.native.store.loadRoom(roomId(branch.id));
      const request = multipleRequest(state);
      const tokenIds = state.board.tokens.map(token => token.tokenId);
      const first = queriedChoices(branch.runtime, state, request, tokenIds);
      const reverse = queriedChoices(branch.runtime, state, request, tokenIds.toReversed());
      const full = { ...request, parameters: { ...request.parameters, tokenDisplacements: first.choices } };
      const query = branch.runtime.query(state, { queryKind: 'psionic_displacement_preview', ...full });
      const reversed = branch.runtime.query(state, { queryKind: 'psionic_displacement_preview', ...request,
        parameters: { ...request.parameters, tokenDisplacements: reverse.choices } });
      assert.equal(reversed.result.action.sourceAction.evidence.length, 2);
      const domain = branch.runtime.enumerate(state).parameterDomains.find(row => row.pieceId === request.pieceId && row.actionType === 'move');
      assert.throws(() => branch.runtime.instantiate(state, domain, { ...request.parameters,
        tokenDisplacements: first.choices.slice(0, 1) }), /PSIONIC_DISPLACEMENT_PLACEMENTS_REQUIRED/);
      assert.throws(() => branch.runtime.query(state, { queryKind: 'psionic_transfer_displacement', ...request, tokenId: tokenIds[0],
        precedingDisplacements: [first.choices[0]] }), /PSIONIC_DISPLACEMENT_QUERY_TOKEN_ALREADY_SELECTED/);
      assert.throws(() => branch.runtime.query(state, { queryKind: 'psionic_transfer_displacement', ...request, tokenId: tokenIds[0],
        precedingDisplacements: null }), /PSIONIC_DISPLACEMENT_CHOICES_INVALID/);
      assert.throws(() => branch.runtime.query(state, { queryKind: 'psionic_transfer_displacement', ...request, tokenId: tokenIds[0],
        stateRef: 'model-authored' }), /PSIONIC_DISPLACEMENT_QUERY_PARAMETERS_INVALID/);
      assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
      await save('multiple/query-evidence.json', { first, reverse, fullQuery: query, reversedFullQuery: reversed });
      const applied = await invoke(branch, credentials, 'player2', 'displace-two', 'move', request.pieceId, full.parameters);
      assert.deepEqual(applied.preview.core.action, query.result.action);
      const after = await savedState(branch, 7);
      assert.equal(after.psionicShadeDisplacementHistory.length, 1);
      assert.equal(after.log.at(-1).events.filter(event => event.type === 'psionic_shade_displaced').length, 2);
      for (let index = 0; index < 2; index++) {
        assert.equal(query.result.action.sourceAction.evidence[index].resultHash, first.queries[index].result.solution.resultHash);
        assert.equal(query.result.action.sourceAction.evidence[index].baseContact, true);
      }
      await invoke(branch, credentials, 'player2', 'mover-finish', 'finish_activation', request.pieceId, {});
      const final = await checkpoint(branch);
      assert.equal(final.stateRevision, 8);
      const ref = await save('successor.json', { nativeRevision: 8, twoOrdersQueried: true, sharedPerTokenProofExact: true,
        bothTokensUpdatedAtomically: true, leadingController: 'player2', tokenCreators: 'player1', nextSide: final.envelope.state.activeSideKey });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const branch = await product.branch('multiple');
    try {
      const replayed = await replay(branch);
      const ref = await save('cold-recovery.json', replayed);
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed),
  failures: result.failures.map(row => ({ step: row.step, message: row.message.slice(0, 1400) })) }));

if (result.status === 'passed' && process.argv.includes('--generic-sources')) {
  const generic = await runProductBoundaryCheck({ directory: path.join(directory, 'generic-sources'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'compile.json',
    contractVersion: 'T28-W3-07-generic-coordinate-query-to-native-special-movement-v1',
  }, steps: [
    { name: 'consume', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ['blink', 'charge', 'close']) {
        const branch = await product.branch(id);
        try {
          const credentials = await branch.native.create(roomId(id), branch.authority);
          const initial = await savedState(branch, 0);
          const before = await branch.native.store.loadRoom(roomId(id));
          const request = await operationParameters(id);
          const tokenId = initial.board.tokens.find(token => token.tokenKind === 'shade').tokenId;
          const selected = queriedChoices(branch.runtime, initial, request, [tokenId]);
          const full = { ...request, parameters: { ...request.parameters, tokenDisplacements: selected.choices } };
          const query = branch.runtime.query(initial, { queryKind: 'psionic_displacement_preview', ...full });
          assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
          assert.throws(() => branch.runtime.query(initial, { queryKind: 'psionic_transfer_displacement', ...request,
            definitionId: 'unit:unknown/no-such-ability@1', tokenId }), /PSIONIC_DISPLACEMENT_MOVEMENT_DOMAIN_UNAVAILABLE/);
          const applied = await invoke(branch, credentials, initial.activeSideKey, 'movement', request.actionType, request.pieceId, full.parameters);
          assert.deepEqual(applied.preview.core.action, query.result.action);
          const after = await checkpoint(branch);
          assert.equal(after.stateRevision, 1);
          assert.equal(query.result.action.sourceAction.evidence[0].resultHash, selected.queries[0].result.solution.resultHash);
          assert.equal(query.result.action.sourceAction.evidence[0].baseContact, true);
          if (id === 'close') {
            assert.equal(applied.preview.core.chanceTicket, null);
            assert.ok(after.envelope.state.pendingOfficialDisplacedCloseRanksFight);
          }
          if (id === 'blink') {
            assert.equal(after.envelope.state.cardResources.player1.find(card => card.officialCardRecordKey === 'tactical_cards:robotics_facility').readiness, 'exhausted');
            assert.ok(after.envelope.state.pendingOfficialPostPlaceReaction);
          }
          await save(id + '/query-evidence.json', { requestsAndResults: selected.queries, fullQuery: query });
          cases.push({ id, nativeReceipts: 1, movementQueryAndNativeProofExact: true, stateUnchangedByQueries: true,
            movementOnlyBoundary: true, finalTokenCoordinate: after.envelope.state.board.tokens.find(token => token.tokenId === tokenId).coordinate });
        } finally { branch.close(); }
      }
      const ref = await save('generic-sources/consume.json', { cases });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ['blink', 'charge', 'close']) {
        const branch = await product.branch(id);
        try { cases.push(await replay(branch)); }
        finally { branch.close(); }
      }
      const ref = await save('generic-sources/cold-recovery.json', { cases });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ genericStatus: generic.status,
    failures: generic.failures.map(row => ({ step: row.step, message: row.message.slice(0, 1400) })) }));
}

if (result.status === 'passed' && process.argv.includes('--round-end-composition')) {
  const roundEnd = await runProductBoundaryCheck({ directory: path.join(directory, 'round-end-composition'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'multiple/checkpoint-r8.json',
    contractVersion: 'T28-W3-07-displaced-two-shades-round-end-composition-v1',
  }, steps: [
    { name: 'compile', repairRef, openProduct, check: async product => {
      const source = await product.branch('multiple');
      try {
        const state = structuredClone((await read(output + 'multiple/checkpoint-r8.json')).envelope.state);
        state.phase = 'combat';
        state.activeSideKey = 'player1';
        state.firstPlayerSideKey = 'player1';
        delete state.selectedRosterActivationWindow;
        state.phaseFirstActorByRound['1:combat'] = { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player1' };
        for (const sideKey of ['player1', 'player2']) state.players[sideKey].passedPhases.combat = true;
        const scene = { state: refreshOfficialReleaseRosterDerivedStateV2({ context: source.context, state }),
          sourceRef: output + 'multiple/checkpoint-r8.json', declaredCombatEnd: true, actualDisplacedTokenCoordinatesPreserved: true };
        await registerScene(source.context, 'round-end', scene);
        const ref = await save('round-end-composition/compile.json', { allDisplacedTokensPreserved: true, independentCombatEndDeclaration: true });
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { source.close(); }
    } },
    { name: 'consume', repairRef, openProduct, check: async product => {
      const branch = await product.branch('round-end');
      try {
        const credentials = await branch.native.create(roomId(branch.id), branch.authority);
        await savedState(branch, 0);
        const begin = branch.runtime.enumerate(await savedState(branch, 0)).candidates;
        assert.equal(begin.length, 1);
        assert.equal(begin[0].actionType, 'begin_psionic_transfer_round_end');
        await branch.native.commit({ roomId: roomId(branch.id), credential: credentials.player1, operationKey: 'begin', kind: 'finite', select: () => true });
        await checkpoint(branch);
        const formations = {
          watchers3: [[32100, 13250], [33500, 14000], [32000, 14850], [30580, 12600]],
          watchers1: [[36600, 10600], [36600, 12300], [37950, 11450], [35500, 13900]],
        };
        for (const [index, pieceId] of ['watchers3', 'watchers1'].entries()) {
          const state = await savedState(branch, index + 1);
          const piece = state.pieces.find(row => row.id === pieceId);
          const parameters = { choice: 'place', placementPlan: { leadingModelId: piece.models[0].id,
            placements: piece.models.map((model, at) => ({ modelId: model.id,
              xMilliInches: formations[pieceId][at][0], yMilliInches: formations[pieceId][at][1] })) } };
          const query = branch.runtime.query(state, { queryKind: 'psionic_transfer_round_end_preview', pieceId, parameters });
          const applied = await invoke(branch, credentials, 'player1', 'place-' + pieceId, 'choose_psionic_transfer_round_end', pieceId, parameters);
          assert.deepEqual(applied.preview.core.action, query.result.action);
        }
        const beforeComplete = await savedState(branch, 3);
        const complete = branch.runtime.enumerate(beforeComplete).candidates;
        assert.equal(complete.length, 1);
        assert.equal(complete[0].actionType, 'complete_psionic_transfer_round_end');
        await branch.native.commit({ roomId: roomId(branch.id), credential: credentials.player1, operationKey: 'complete', kind: 'finite', select: () => true });
        const current = await checkpoint(branch);
        assert.equal(current.stateRevision, 4);
        assert.deepEqual(current.envelope.state.resolvedPsionicTransferRoundEnd.map(row => row.sourcePieceId), ['watchers3', 'watchers1']);
        assert.equal(current.envelope.state.psionicShadeDisplacementHistory.length, 1);
        assert.equal(current.envelope.state.pendingPsionicTransferRoundEnd, undefined);
        const ref = await save('round-end-composition/consume.json', { nativeReceipts: 4, nativeCheckpoints: 5,
          controllerOrder: ['watchers3', 'watchers1'], actualDisplacedTokensUsedAsLeadingReference: true,
          allEightModelsPlaced: true, queryAndNativeExact: true, tokenDisplacementNotRepeated: true });
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { branch.close(); }
    } },
    { name: 'successor', repairRef, openProduct, check: async product => {
      const branch = await product.branch('round-end');
      try {
        const state = (await read(output + 'round-end/checkpoint-r4.json')).envelope.state;
        const cleaned = branch.runtime.lifecycle(state, { eventKind: 'cleanup_and_refresh' }).state;
        assert.equal(cleaned.board.tokens.filter(token => token.tokenKind === 'shade').length, 0);
        assert.equal(cleaned.pendingPsionicTransferEffects.length, 0);
        assert.deepEqual(branch.runtime.lifecycle(cleaned, { eventKind: 'cleanup_and_refresh' }).state.psionicTransferCleanupHistory,
          cleaned.psionicTransferCleanupHistory);
        const ref = await save('round-end-composition/cleanup-product-state.json', { state: cleaned,
          nativeReceipt: false, actualLifecycleCallback: true, sourceCleanupOnce: true });
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const branch = await product.branch('round-end');
      try {
        const ref = await save('round-end-composition/cold-recovery.json', await replay(branch));
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { branch.close(); }
    } },
  ] });
  console.log(JSON.stringify({ roundEndStatus: roundEnd.status,
    failures: roundEnd.failures.map(row => ({ step: row.step, message: row.message.slice(0, 1400) })) }));
}

if (result.status === 'passed' && process.argv.includes('--legacy-control')) {
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'displacement-query/compile.json',
    contractVersion: 'T28-W3-07-shared-choice-projection-old-policy-controls-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: async () => ({ close() {} }), check: async () => {
    const cases = [];
    for (const spec of [
      { folder: 'displacement-query', id: 'contact', version: '3.36.0', room: 'wave2-displacement-query-contact', includeMelee: false, queryOnly: true },
      { folder: 'displacement-query', id: 'blocked-clearance', version: '3.36.0', room: 'wave2-displacement-query-blocked-clearance', includeMelee: false, queryOnly: true },
      { folder: 'displacement-movement', id: 'contact', version: '3.37.0', room: 'wave2-displacement-movement-contact', includeMelee: false },
      { folder: 'displacement-special-movement', id: 'blink', version: '3.37.0', room: 'wave2-displacement-special-blink', includeMelee: true },
      { folder: 'close-ranks-displacement', id: '', version: '3.38.0', room: 'wave2-close-ranks-displacement', includeMelee: true },
    ]) {
      const groupRef = parent + spec.folder;
      const ref = groupRef + (spec.id ? '/' + spec.id : '');
      const product = registry(path.join(root, groupRef));
      try {
        const authority = await read(ref + '/authority.json');
        const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: 'area_ability_component' });
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: structuredClone(authority.state),
          definitionIds: [pathId], includeMelee: spec.includeMelee });
        assert.equal(runtime.descriptor.runtimeVersion, spec.version);
        assert.deepEqual(runtime.descriptor, await read(ref + '/runtime.json'));
        const folder = path.join(root, ref);
        const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          await native.restoreDependencies(spec.room, authority);
          const before = await native.store.loadRoom(spec.room);
          const bundle = await native.store.loadReplayBundle(spec.room);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const checkpoints = (await fs.readdir(folder)).filter(name => /^checkpoint-r\d+\.json$/.test(name));
          if (spec.queryOnly) {
            const saved = await read(ref + '/query.json');
            assert.deepEqual(runtime.query(before.envelope.state, saved.request), saved.query);
            assert.deepEqual(before.envelope, (await read(ref + '/checkpoint.json')).envelope);
            assert.equal(receipts.length, 0);
          }
          for (const file of checkpoints) {
            const expected = (await read(ref + '/' + file)).envelope;
            const replayed = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
            assert.equal(replayed.ok, true, JSON.stringify(replayed));
            assert.deepEqual(replayed.envelope, expected);
          }
          assert.deepEqual(await native.store.loadRoom(spec.room), before);
          cases.push({ folder: spec.folder, id: spec.id, receipts: receipts.length, checkpoints: checkpoints.length || 1,
            queryOnly: Boolean(spec.queryOnly), descriptorExact: true, originalRoomUnchanged: true, queryOrReplayExact: true });
        } finally { native.close(); }
      } finally { product.close(); }
    }
    const ref = await save('legacy-control.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ legacyStatus: legacy.status,
    failures: legacy.failures.map(row => ({ step: row.step, message: row.message.slice(0, 1400) })) }));
}
