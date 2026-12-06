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
import { createOfficialTerrainPieceV1 } from '../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const previous = parent + 'tank-weapons/';
const directory = path.join(root, parent, 'tank-template-coverage');
const releaseId = 'wave3-u83-c84-r50-tank-template-coverage-v1';
const roomId = 'wave2-tank-template-coverage';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const ref = name => path.relative(root, path.join(directory, name));
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return ref(name);
}
function registry(directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
  return { store, resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, previous));
  try {
    return await product.resolver.resolve({
      releaseId: 'wave3-u83-c84-r50-tank-numeric-ranged-component-v1-elevation-v2', purpose: 'ability_component' });
  } finally { product.close(); }
}
const tank = state => state.pieces.find(piece => piece.id === 'tank-1');
const target = state => state.pieces.find(piece => piece.id === 'opponent-marines');
const request = state => ({ queryKind: 'blast_template_coverage', pieceId: 'tank-1', weaponName: 'Shock Cannon',
  primaryTargetUnitId: target(state).id,
  primaryTargetModelId: target(state).models.find(model => model.isDestroyed !== true && model.isOnField !== false)?.id });

function declaredScene(setup, source, modeCheckpoint) {
  const state = structuredClone(setup.state);
  for (const key of ['board', 'round', 'phase', 'activeSideKey', 'engagementScale', 'armyBuildingEngagementScale',
    'phaseFirstActorByRound', 'officialModelGapTransitPolicy', 'officialStatusStayInPlayDataBundle',
    'officialLargeTerrainRemovalPolicy', 'officialMissionRuntimeDescriptor',
    'officialCharacteristicStatusFamilySourceBundle', 'supplyLossLedger']) {
    state[key] = structuredClone(source.state[key]);
  }
  for (const piece of state.pieces) {
    const before = source.state.pieces.find(row => row.id === piece.id);
    piece.isOnField = true;
    piece.isInReserves = false;
    piece.activatedPhases = { movement: true, assault: false, combat: false };
    for (const [index, model] of piece.models.entries()) {
      model.isOnField = true;
      model.xInches = before.models[index].xInches;
      model.yInches = before.models[index].yInches;
      if (piece.id === 'friendly-marines') {
        model.xInches = 14.6 + index % 3 * 1.3;
        model.yInches = 10 + Math.floor(index / 3) * 1.3;
      }
    }
  }
  const provenTank = tank(modeCheckpoint.envelope.state);
  assert.ok(provenTank.statuses.some(row => row.statusName === 'siege_mode'));
  assert.equal(provenTank.sizeCharacteristic, 3);
  assert.equal(tank(state).sourceRecordHash, provenTank.sourceRecordHash);
  tank(state).statuses = structuredClone(provenTank.statuses);
  tank(state).sizeCharacteristic = provenTank.sizeCharacteristic;
  // Import the accepted Mode outcome into a declared Assault scene. This is
  // neither a new Mode payment nor evidence of an executed phase transition.
  state.cardResources.player1 = structuredClone(modeCheckpoint.envelope.state.cardResources.player1);
  return state;
}

async function openProduct() {
  const product = registry(directory);
  try {
    const context = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
    const authority = await read(ref('authority.json'));
    const selection = await read(parent + 'tank-spatial/selection.json');
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: selection.definitionIds, spatialState: authority.state, includeRanged: true });
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory, filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { ...product, authority, runtime, native, close: () => { native.close(); product.close(); } };
  } catch (error) { product.close(); throw error; }
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: previous + 'open-target-authority.json', contractVersion: 'T28-W3-07-tank-blast-coverage-query-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const source = await read(previous + 'open-target-authority.json');
    const selection = await read(parent + 'tank-spatial/selection.json');
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: selection.definitionIds, spatialState: source.state, includeRanged: true });
    assert.deepEqual(runtime.descriptor, await read(previous + 'elevation-runtime.json'));
    const asset = await read('content/source-releases/wave3-20261113-blast-template-v1.json');
    assert.equal(asset.geometry.diameterMilliInches, 5000);
    assert.equal(asset.geometry.radiusMm, 63.5);
    assert.equal(asset.placementRule.alignment, 'maximum_primary_base_coverage');
    const evidenceRef = await save('read.json', { priorNumericDescriptorUnchanged: true,
      originalTemplateConformanceUnmodified: true, assetHash: asset.assetHash, radiusMm: 63.5 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', openProduct: sourceProduct, check: async context => {
    const source = await read(previous + 'open-target-authority.json');
    const legacy = await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json');
    const candidatesBySide = (await read(parent + 'tank-spatial/compile.json')).candidatesBySide;
    const asset = await read('content/source-releases/wave3-20261113-blast-template-v1.json');
    const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
      legacyDisclosurePolicy: legacy.state.officialRosterDisclosureDataBundle, blastTemplateGeometryAsset: asset });
    const checkpointRef = parent + 'tank-mode/heal-native-r1-checkpoint.json';
    const state = declaredScene(setup, source, await read(checkpointRef));
    const selection = await read(parent + 'tank-spatial/selection.json');
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: selection.definitionIds, spatialState: state, includeRanged: true });
    assert.equal(runtime.descriptor.runtimeVersion, '2.4.0');
    assert.equal(runtime.descriptor.templateDamageResolutionPending, true);
    const invalid = structuredClone(asset);
    invalid.geometry.radiusMilliInches = 1000;
    assert.throws(() => createOfficialReleaseRosterStateV2({ context, candidatesBySide,
      legacyDisclosurePolicy: legacy.state.officialRosterDisclosureDataBundle, blastTemplateGeometryAsset: invalid }),
    /BLAST_TEMPLATE_GEOMETRY_ASSET_INVALID/);
    await save('runtime.json', runtime.descriptor);
    const manifest = context.manifest;
    const next = createOfficialReleaseManifestV2({ releaseId, dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef,
      snapshotRef: manifest.source.snapshotRef, sourceRevisionRef: manifest.source.sourceRevisionRef,
      referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref: ref('runtime.json'),
        version: runtime.descriptor.runtimeVersion, integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
    const product = registry(directory);
    try {
      product.resolver.register(next);
      const candidate = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
      await save('authority.json', createWave3ComponentEngineeringAuthorityV1({ context: candidate, state,
        scenario: { declaredAssaultScene: true, modeImportedFromAcceptedNativeCheckpoint: checkpointRef,
          phaseTransitionExecuted: false, templateDamageExecuted: false, completeMatch: false } }));
    } finally { product.close(); }
    const evidenceRef = await save('compile.json', { rosterConstructionHash: setup.rosterConstructionHash,
      sourceGeometryHash: state.officialBlastTemplateGeometryAsset.assetHash,
      tamperedGeometryRejected: true, acceptedModeCheckpointRef: checkpointRef });
    return { evidenceRef, checkpointRef: ref('authority.json') };
  } },
  { name: 'consume', openProduct, check: async ({ native, authority, runtime }) => {
    await native.create(roomId, authority);
    const aggregate = await native.store.loadRoom(roomId);
    const state = aggregate.envelope.state;
    const before = hash(state);
    const coverage = runtime.query(state, request(state));
    assert.equal(hash(state), before);
    assert.equal(coverage.mutationAuthority, false);
    assert.equal(coverage.result.completeAttackResolution, false);
    const main = coverage.result.batches.find(row => row.mainTarget);
    const friendly = coverage.result.batches.find(row => row.unitId === 'friendly-marines');
    assert.equal(main.affectedModelIds.length, 6);
    assert.equal(main.baseAttackDice, 10);
    assert.equal(main.surgeResult, 6);
    assert.equal(main.surgeDice, 0);
    assert.equal(main.surgeMatched, true);
    assert.equal(friendly.affectedModelIds.length, 2);
    assert.equal(friendly.baseAttackDice, 2);
    assert.equal(friendly.sourceRateOfAttackModifier, 0);
    assert.equal(friendly.surgeResult, 0);
    const shifted = runtime.query(state, { ...request(state), templateCenter: { xInches: 21.8, yInches: 10 } });
    assert.equal(shifted.result.maximumPrimaryCoverage, true);
    assert.ok(!shifted.result.batches.some(row => row.unitId === 'friendly-marines'));
    assert.throws(() => runtime.query(state, { ...request(state), templateCenter: { xInches: 22, yInches: 10 } }),
      /MAXIMUM_PRIMARY_COVERAGE_REQUIRED/);
    assert.throws(() => runtime.query(state, { ...request(state), radius: 10 }), /SEMANTIC_REQUEST_REQUIRED/);
    const normal = structuredClone(state);
    tank(normal).statuses = tank(normal).statuses.filter(row => row.statusName !== 'siege_mode');
    tank(normal).sizeCharacteristic = 2;
    assert.throws(() => runtime.query(normal, request(normal)), /MODE_WEAPON_UNAVAILABLE/);
    for (const size of [1, 2]) {
      const blocked = structuredClone(state);
      const wall = { ...createOfficialTerrainPieceV1({ id: 'template-trace-wall', size, terrainKind: 'ordinary',
        standableHorizontalSurface: false, footprint: { shape: 'axis_aligned_rectangle',
          minXMilliInches: 21940, maxXMilliInches: 21960, minYMilliInches: 9000, maxYMilliInches: 12000 } }),
        isRemoved: false, elevationSurface: false, terrainId: 'template-trace-wall', accessPoints: [] };
      blocked.board.terrain = [wall];
      blocked.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({
        terrainEntries: [{ terrainId: wall.id, terrainKind: 'ordinary', adjacentElevationPairs: [], accessPoints: [] }] });
      const query = runtime.query(blocked, request(blocked));
      assert.equal(query.result.assessments.find(row => row.modelId === target(state).models[2].id).affected, size === 1);
      await save('terrain-size-' + size + '.json', query);
    }
    const after = await native.store.loadRoom(roomId);
    assert.deepEqual(after.envelope, aggregate.envelope);
    assert.equal(after.privateJournalSequence, aggregate.privateJournalSequence);
    await save('query.json', coverage);
    await save('shifted-query.json', shifted);
    await save('query-checkpoint.json', { envelope: aggregate.envelope, sourceRoomId: roomId });
    const evidenceRef = await save('consume.json', { source: 'component.query from actual Native Room state',
      main, friendly, shiftedTemplateAvoidedFriendly: true, invalidCoverageRejected: true,
      callerRadiusRejected: true, noModeRejected: true, terrainSizeOneRetainedAndSizeTwoBlocked: true,
      nativeRevisionAndJournalUnchanged: true });
    return { evidenceRef, checkpointRef: ref('query-checkpoint.json') };
  } },
  { name: 'successor', repairRef: 'T28-W3-07-coverage-fixture-use-native-surviving-primary-after-casualties', openProduct, check: async ({ native, authority, runtime }) => {
    const credentials = await native.create(roomId, authority);
    await native.commit({ roomId, credential: credentials.player1, operationKey: 'screen-numeric-shot',
      select: row => row.actionType === 'ranged_attack' && row.pieceId === 'friendly-marines',
      parameters: () => ({ targetUnitId: 'opponent-marines' }) });
    let aggregate = await native.store.loadRoom(roomId);
    const pending = aggregate.envelope.state.pendingCurrentProductRangedCasualtyChoice;
    if (pending) {
      await native.commit({ roomId, credential: credentials[pending.defenderSideKey], operationKey: 'screen-casualties',
        select: row => row.parameterKind === 'official_selected_roster_ranged_casualty_selection_v1',
        parameters: row => ({ casualtySelectionHash: row.parameterSchema.casualtySelectionHash.enum[0] }) });
    }
    aggregate = await native.store.loadRoom(roomId);
    if (aggregate.envelope.state.selectedRosterActivationWindow) {
      await native.commit({ roomId, credential: credentials.player1, operationKey: 'finish-screen-activation',
        select: row => row.actionType === 'finish_activation' && row.pieceId === 'friendly-marines',
        parameters: () => ({}) });
      aggregate = await native.store.loadRoom(roomId);
    }
    assert.equal(aggregate.envelope.state.activeSideKey, 'player2');
    assert.throws(() => runtime.query(aggregate.envelope.state, request(aggregate.envelope.state)),
      /SELECTED_RANGED_PHASE_UNAVAILABLE|BLAST_TEMPLATE_CARRIER_OR_PRIMARY_INVALID/);
    await save('checkpoint.json', { envelope: aggregate.envelope, sourceRoomId: roomId });
    const evidenceRef = await save('successor.json', { revision: aggregate.stateRevision,
      actualSuccessor: 'friendly Marine numeric attack, followed by defender casualty choice when required',
      oldTemplateQueryCannotBypassChangedNativeTurn: true, templateAttackExecuted: false });
    return { evidenceRef, checkpointRef: ref('checkpoint.json') };
  } },
  { name: 'coldRecovery', openProduct, check: async ({ native, authority, runtime }) => {
    await native.create(roomId, authority);
    const aggregate = await native.store.loadRoom(roomId);
    assert.deepEqual(aggregate.envelope, (await read(ref('checkpoint.json'))).envelope);
    assert.throws(() => runtime.query(aggregate.envelope.state, request(aggregate.envelope.state)),
      /SELECTED_RANGED_PHASE_UNAVAILABLE|BLAST_TEMPLATE_CARRIER_OR_PRIMARY_INVALID/);
    const historic = (await read(ref('query-checkpoint.json'))).envelope.state;
    assert.deepEqual(runtime.query(historic, request(historic)), await read(ref('query.json')));
    const evidenceRef = await save('cold-recovery.json', { revision: aggregate.stateRevision,
      restoredExactly: true, originalCoverageReconstructedExactly: true, currentTurnRestrictionPreserved: true });
    return { evidenceRef, checkpointRef: ref('checkpoint.json') };
  } },
] });
console.log(JSON.stringify({ status: result.status, steps: Object.keys(result.passed), failures: result.failures }));
