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
const output = parent + 'displacement-movement/';
const directory = path.join(root, output);
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-displacement-movement-' + id;
const releaseId = id => 'wave3-displacement-movement-' + id + '-v1';
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state, definitionIds: [pathId] });
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice('--repair-ref='.length);
async function save(name, value) { await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n'); return output + name; }
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'displacement-query'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-displacement-query-contact-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
async function makeState(context, id) {
  const originalId = id === 'closest' ? 'blocked-clearance' : id === 'enemy' ? 'enemy-controller' : 'contact';
  const authority = await read(parent + 'displacement-query/' + originalId + '/authority.json');
  const state = id === 'run' ? structuredClone((await read(parent + 'watchers-shade/far/checkpoint-r5.json')).envelope.state)
    : structuredClone(authority.state);
  const unit = (unitInstanceId, recordKey) => ({ unitInstanceId, recordKey, compositionKind: 'small', upgrades: [] });
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((sideKey, index) => [sideKey, {
    sideKey, scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: [],
    units: [unit('watchers' + (index + 1), 'army_units:nerazim_watchers__adept_'), unit('stalker' + (index + 1), 'army_units:stalker')],
  }]));
  const legacyDisclosurePolicy = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle;
  const fresh = createOfficialReleaseRosterStateV2({ context, candidatesBySide, legacyDisclosurePolicy,
    characteristicDefinitionIds: [pathId], canonicalResourceTypes: true, includeActionPerformedStatusLifecycle: true,
    includePsionicTransfer: true, includePsionicDisplacement: true });
  state.officialPsionicDisplacementPolicy = fresh.state.officialPsionicDisplacementPolicy;
  state.officialPsionicDisplacementQueryPolicy = fresh.state.officialPsionicDisplacementQueryPolicy;
  if (id === 'run') {
    state.phase = 'assault';
    state.activeSideKey = 'player2';
    delete state.selectedRosterActivationWindow;
    state.phaseFirstActorByRound['1:assault'] = { round: 1, phase: 'assault', chosenFirstActorSideKey: state.activeSideKey };
  }
  return refreshOfficialReleaseRosterDerivedStateV2({ context, state });
}
function coreRequest(state, id) {
  const actor = state.pieces.find(piece => piece.id === (id === 'enemy' ? 'stalker1' : 'watchers2'));
  const positions = actor.models.map((model, index) => ({ modelId: model.id,
    xMilliInches: id === 'closest' ? [14000, 12325, 14000, 15675][index]
      : Math.round((model.xInches + (id === 'enemy' ? -5 : id === 'plain' ? -1 : 4)) * 1000),
    yMilliInches: id === 'closest' ? [10000, 10000, 11675, 10000][index] : Math.round(model.yInches * 1000),
    elevation: 'ground', supportTerrainIds: [] }));
  const { modelId, ...point } = positions[0];
  return { queryKind: 'psionic_transfer_displacement', pieceId: actor.id, actionType: id === 'run' ? 'run' : 'move',
    tokenId: state.board.tokens.find(row => row.tokenKind === 'shade').tokenId,
    parameters: { leadingModelId: modelId, path: [point], placements: positions.slice(1) } };
}
function selection(runtime, state, id) {
  const core = coreRequest(state, id);
  const coordinates = id === 'plain' ? [] : [{ tokenId: core.tokenId,
    coordinate: runtime.query(state, core).solution.bestWitness.coordinate }];
  return { ...core, parameters: { ...core.parameters, ...(coordinates.length ? { tokenDisplacements: coordinates } : {}) } };
}
async function registerScene(context, state, id) {
  const runtime = runtimeFor(context, state);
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
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
      scenario: { sourceRef: id === 'run' ? parent + 'watchers-shade/far/checkpoint-r5.json'
        : parent + 'displacement-query/' + (id === 'closest' ? 'blocked-clearance' : id === 'enemy' ? 'enemy-controller' : 'contact') + '/authority.json',
        actualNativeSourceReused: true, budget: 2000, fullRosterSpend: false, fullMatch: false, conditionalEngineeringPositions: true,
        declaredPhase: state.phase, fullFrozenBoardPreserved: true, completeDisplacementMovementKinds: false } }));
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
    return { id, authority, context, runtime, folder, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs', factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: parent + 'displacement-query/contact/checkpoint.json', contractVersion: 'T28-W3-07-displacement-atomic-move-run-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const original = (await read(parent + 'displacement-query/contact/authority.json')).state;
    const old = runtimeFor(context, structuredClone(original));
    const request = coreRequest(original, 'contact');
    const domain = old.enumerate(original).parameterDomains.find(row => row.pieceId === request.pieceId && row.actionType === request.actionType);
    assert.throws(() => old.instantiate(original, domain, request.parameters), /PSIONIC_TRANSFER_DISPLACEMENT_CONSUMER_REQUIRED/);
    const ref = await save('read.json', { originalGapCapturedAtActualProductEntry: true, originalVersion: '3.36.0', newModelsCalled: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const reused = [];
    for (const id of ['contact', 'closest', 'enemy', 'run', 'plain']) {
      try {
        await fs.access(path.join(directory, id, 'authority.json'));
        reused.push(id);
        continue;
      } catch (error) { if (error.code !== 'ENOENT') throw error; }
      const state = await makeState(context, id);
      const runtime = runtimeFor(context, state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.37.0');
      const selected = selection(runtime, state, id);
      const domain = runtime.enumerate(state).parameterDomains.find(row => row.pieceId === selected.pieceId && row.actionType === selected.actionType);
      assert.ok(domain.parameterSchema.tokenDisplacements.optional);
      const candidate = runtime.instantiate(state, domain, selected.parameters);
      assert.equal(candidate.action.sourceRuntimeKind, id === 'plain' ? 'spatial' : 'psionic_displacement');
      const query = runtime.query(state, { queryKind: 'psionic_displacement_preview', pieceId: selected.pieceId,
        actionType: selected.actionType, parameters: selected.parameters });
      assert.deepEqual(candidate, query.result);
      if (id !== 'plain') {
        assert.throws(() => runtime.instantiate(state, domain, coreRequest(state, id).parameters), /PSIONIC_DISPLACEMENT_PLACEMENTS_REQUIRED/);
        const extra = structuredClone(selected.parameters);
        extra.tokenDisplacements[0].policyHash = 'model-authored';
        assert.throws(() => runtime.instantiate(state, domain, extra), /PSIONIC_DISPLACEMENT_CHOICES_INVALID/);
        const duplicate = structuredClone(selected.parameters);
        duplicate.tokenDisplacements.push(duplicate.tokenDisplacements[0]);
        assert.throws(() => runtime.instantiate(state, domain, duplicate), /PSIONIC_DISPLACEMENT_CHOICES_INVALID/);
        const distant = structuredClone(selected.parameters);
        distant.tokenDisplacements[0].coordinate = { xMilliInches: 1000, yMilliInches: 1000 };
        assert.throws(() => runtime.instantiate(state, domain, distant), /PSIONIC_DISPLACEMENT_COORDINATE_NOT_RULE_LEGAL/);
      }
      await registerScene(context, state, id);
    }
    const ref = await save('compile.json', { sourceBoundExecutionPolicy: true, actualCoreApplyPrepared: true,
      coordinateGateSharedWithQuery: true, missingExtraDuplicateFarChoicesRejected: true, reusedCompletedCases: reused });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['contact', 'closest', 'enemy', 'run', 'plain']) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        let initial;
        try { initial = (await read(output + id + '/checkpoint-r0.json')).envelope.state; }
        catch (error) {
          if (error.code !== 'ENOENT') throw error;
          const created = await checkpoint(branch);
          assert.equal(created.stateRevision, 0);
          initial = created.envelope.state;
        }
        const selected = selection(branch.runtime, initial, id);
        const query = branch.runtime.query(initial, { queryKind: 'psionic_displacement_preview', pieceId: selected.pieceId,
          actionType: selected.actionType, parameters: selected.parameters });
        const before = await branch.native.store.loadRoom(roomId(id));
        const applied = await branch.native.commit({ roomId: roomId(id), credential: credentials[initial.activeSideKey], operationKey: 'movement',
          select: row => row.pieceId === selected.pieceId && row.actionType === selected.actionType, parameters: () => selected.parameters });
        assert.deepEqual(applied.preview.core.action, query.result.action);
        const current = await checkpoint(branch);
        assert.equal(current.stateRevision, 1);
        const originalToken = initial.board.tokens.find(row => row.tokenKind === 'shade');
        const token = current.envelope.state.board.tokens.find(row => row.tokenId === originalToken.tokenId);
        for (const field of ['tokenId', 'tokenKind', 'createdByPieceId', 'createdRound', 'baseDiameterMm', 'stayInPlay']) assert.deepEqual(token[field], originalToken[field]);
        if (id === 'plain') assert.deepEqual(token, originalToken);
        else {
          const expected = selected.parameters.tokenDisplacements[0].coordinate;
          assert.deepEqual(token.coordinate, { x: expected.xMilliInches / 1000, y: expected.yMilliInches / 1000 });
          assert.equal(current.envelope.state.psionicShadeDisplacementHistory.length, 1);
          assert.equal(current.envelope.state.log.at(-1).events.filter(event => event.type === 'psionic_shade_displaced').length, 1);
        }
        assert.deepEqual(current.envelope.state.cardResources, initial.cardResources);
        assert.deepEqual(current.envelope.state.pendingPsionicTransferEffects, initial.pendingPsionicTransferEffects);
        assert.deepEqual(current.envelope.state.psionicTransferUseHistory, initial.psionicTransferUseHistory);
        const journal = await branch.native.store.loadReplayBundle(roomId(id));
        assert.equal(journal.privateJournal.filter(row => row.payload.type === 'accepted_transition').length, 1);
        const stateBeforeStale = structuredClone(current.envelope.state);
        if (id !== 'plain') assert.throws(() => branch.runtime.apply(current.envelope.state, query.result.action, {}), /PSIONIC_DISPLACEMENT_ACTION_STALE/);
        assert.deepEqual((await branch.native.store.loadRoom(roomId(id))).envelope.state, stateBeforeStale);
        cases.push({ id, revision: current.stateRevision, nativeAtomicDisplacement: id !== 'plain',
          tokenIdentityPreserved: true, resourcePaymentNotDuplicated: true, sameQueryAndPreview: true,
          gap: id !== 'plain' ? query.result.action.sourceAction.evidence[0].gapMilliInches : null,
          controller: initial.activeSideKey, creator: token.createdByPieceId, originalRevision: before.stateRevision });
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['contact', 'closest', 'enemy', 'run', 'plain']) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        const current = await branch.native.store.loadRoom(roomId(id));
        await branch.native.commit({ roomId: roomId(id), credential: credentials[current.envelope.state.activeSideKey], operationKey: 'finish',
          select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
        const after = await checkpoint(branch);
        assert.equal(after.stateRevision, 2);
        assert.notEqual(after.envelope.state.activeSideKey, branch.authority.state.activeSideKey);
        cases.push({ id, revision: after.stateRevision, nextSide: after.envelope.state.activeSideKey });
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['contact', 'closest', 'enemy', 'run', 'plain']) {
      const branch = await product.branch(id);
      try {
        await branch.native.restoreDependencies(roomId(id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(id));
        const bundle = await branch.native.store.loadReplayBundle(roomId(id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (let revision = 0; revision <= before.stateRevision; revision++) {
          const expected = (await read(output + id + '/checkpoint-r' + revision + '.json')).envelope;
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
        cases.push({ id, receipts: receipts.length, checkpoints: before.stateRevision + 1, replayExact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));

if (result.status === 'passed' && process.argv.includes('--legacy-control')) {
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
    sourceRef: parent + 'displacement-query/compile.json',
    contractVersion: 'T28-W3-07-displacement-atomic-old-query-round-end-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: async () => ({ close() {} }), check: async () => {
    const cases = [];
    for (const group of [
      { folder: 'displacement-query', version: '3.36.0', ids: ['contact', 'blocked-clearance', 'enemy-controller'] },
      { folder: 'watchers-round-end', version: '3.35.0', ids: ['movement', 'place'] },
    ]) {
      const product = registry(path.join(root, parent, group.folder));
      try {
        for (const id of group.ids) {
          const ref = parent + group.folder + '/' + id;
          const folder = path.join(root, ref);
          const authority = await read(ref + '/authority.json');
          const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: 'area_ability_component' });
          const runtime = runtimeFor(context, structuredClone(authority.state));
          assert.equal(runtime.descriptor.runtimeVersion, group.version);
          assert.deepEqual(runtime.descriptor, await read(ref + '/runtime.json'));
          const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite', rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
          try {
            const oldRoomId = 'wave2-' + group.folder + '-' + id;
            await native.restoreDependencies(oldRoomId, authority);
            const before = await native.store.loadRoom(oldRoomId);
            const bundle = await native.store.loadReplayBundle(oldRoomId);
            const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
            const files = (await fs.readdir(folder)).filter(name => /^checkpoint-r\d+\.json$/.test(name));
            if (group.folder === 'displacement-query') {
              const saved = await read(ref + '/query.json');
              const expected = (await read(ref + '/checkpoint.json')).envelope;
              assert.deepEqual(before.envelope, expected);
              assert.deepEqual(runtime.query(before.envelope.state, saved.request), saved.query);
              assert.equal(receipts.length, 0);
            }
            for (const file of files) {
              const expected = (await read(ref + '/' + file)).envelope;
              const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
              assert.equal(replay.ok, true, JSON.stringify(replay));
              assert.deepEqual(replay.envelope, expected);
            }
            assert.deepEqual(await native.store.loadRoom(oldRoomId), before);
            cases.push({ group: group.folder, id, receipts: receipts.length,
              checkpoints: files.length || 1, descriptorExact: true, replayOrQueryExact: true, originalRoomUnchanged: true });
          } finally { native.close(); }
        }
      } finally { product.close(); }
    }
    const ref = await save('legacy-control.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ legacyStatus: legacy.status, failures: legacy.failures.map(row => ({ step: row.step, message: row.message.slice(0, 1200) })) }));
}
