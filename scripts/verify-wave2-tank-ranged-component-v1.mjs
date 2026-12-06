import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createOfficialAttackProfileCatalogueV1, createOfficialAttackProfileCatalogueV3,
  getOfficialAttackProfileV1, getOfficialAttackProfileV3, verifyOfficialAttackProfileCatalogueV1 }
  from '../packages/source-data/official-attack-profile-catalogue-v1.mjs';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2,
  bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { deriveOfficialEngagementGraphV2 } from '../packages/rule-atoms/official-engagement-graph-v2.mjs';
import { normalizeOfficialElevationV1 } from '../packages/rule-atoms/official-elevation-contract-v1.mjs';
import { createOfficialSupplyLossLedgerV1 } from '../packages/rule-atoms/official-supply-loss-ledger-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previous = 'build/ticket-28-wave2-capabilities-20261113-v1/large-terrain/';
const spatial = 'build/ticket-28-wave2-capabilities-20261113-v1/tank-spatial/';
const legacy = 'build/ticket-28-wave3-release-context-20261112-v1/';
const directory = path.join(root, 'build/ticket-28-wave2-capabilities-20261113-v1/tank-weapons');
const repairMode = process.argv.includes('--elevation-repair');
const openTargetScene = process.argv.includes('--unengaged-scene');
const baseReleaseId = 'wave3-u83-c84-r50-tank-numeric-ranged-component-v1';
const releaseId = baseReleaseId + (repairMode ? '-elevation-v2' : '');
const authorityName = openTargetScene ? 'open-target-authority.json' : repairMode ? 'elevation-authority.json' : 'authority.json';
const roomId = 'wave2-tank-numeric-ranged' + (repairMode ? '-elevation-v2' : '') + (openTargetScene ? '-open-target' : '');
const read = async ref => JSON.parse(await fs.readFile(path.resolve(root, ref), 'utf8'));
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
  const product = registry(path.resolve(root, previous));
  try {
    return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-large-terrain-component-v1', purpose: 'ability_component' });
  } finally { product.close(); }
}
function actor(state) { return state.pieces.find(piece => piece.id === 'tank-1'); }
function target(state) { return state.pieces.find(piece => piece.id === 'opponent-marines'); }
function shootDomain(runtime, state) {
  return runtime.enumerate(state, { sideKey: 'player1' }).parameterDomains
    .find(row => row.pieceId === 'tank-1' && row.weaponName === 'Twin Cannon');
}
function scene(setup, source, old) {
  const state = structuredClone(setup.state);
  const sourceState = source.state;
  state.round = 2;
  state.phase = 'assault';
  state.activeSideKey = 'player1';
  state.engagementScale = 'Skirmish';
  state.armyBuildingEngagementScale = 'Skirmish';
  state.board = structuredClone(sourceState.board);
  state.officialModelGapTransitPolicy = sourceState.officialModelGapTransitPolicy;
  state.officialStatusStayInPlayDataBundle = sourceState.officialStatusStayInPlayDataBundle;
  state.officialLargeTerrainRemovalPolicy = sourceState.officialLargeTerrainRemovalPolicy;
  state.phaseFirstActorByRound = { '2:assault': { round: 2, phase: 'assault', chosenFirstActorSideKey: 'player1' } };
  state.officialMissionRuntimeDescriptor = old.state.officialMissionRuntimeDescriptor;
  state.supplyLossLedger = createOfficialSupplyLossLedgerV1({ round: 2,
    rulesRuntimeHash: state.officialMissionRuntimeDescriptor.runtimeHash });
  state.log = [];
  for (const piece of state.pieces) {
    const prior = sourceState.pieces.find(row => row.id === piece.id);
    piece.isOnField = true;
    piece.isInReserves = false;
    piece.activatedPhases = { movement: true, assault: false, combat: false };
    for (const [index, model] of piece.models.entries()) {
      model.isOnField = true;
      model.xInches = prior.models[index].xInches;
      model.yInches = prior.models[index].yInches;
      if (piece.sideKey === 'player2') {
        model.xInches = 20 + index % 3 * 1.3;
        model.yInches = 10 + Math.floor(index / 3) * 1.3;
      }
      if (piece.id === 'friendly-marines') {
        model.xInches = 6 + index % 3 * 1.3;
        model.yInches = 18 + Math.floor(index / 3) * 1.3;
      }
    }
  }
  // This is an empty declared battlefield. Keep the accepted source factory's
  // completeness contract and empty special-terrain agreement, without a fake
  // claim that movement, deployment, mission setup or scoring was executed.
  const empty = sourceState.board.specialTerrainAgreement;
  const agreement = { ...empty, terrainEntries: [] };
  delete agreement.agreementHash;
  state.board.terrain = [];
  state.board.tokens = [];
  state.board.accessPoints = [];
  state.board.specialTerrainAgreement = { ...agreement, agreementHash: hash(agreement) };
  return state;
}
async function openProduct() {
  const product = registry(directory);
  try {
    const context = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
    const authority = await read(ref(authorityName));
    const selection = await read(spatial + 'selection.json');
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: selection.definitionIds, spatialState: authority.state, includeRanged: true });
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory, filename: openTargetScene ? 'open-target-room.sqlite' : repairMode ? 'elevation-room.sqlite' : 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { ...product, runtime, native, authority, close: () => { native.close(); product.close(); } };
  } catch (error) { product.close(); throw error; }
}

await fs.mkdir(directory, { recursive: true });
if (repairMode) {
  const product = registry(directory);
  try {
    const previousContext = await product.resolver.resolve({ releaseId: baseReleaseId, purpose: 'ability_component' });
    const original = await read(ref('authority.json'));
    const repairedState = structuredClone(original.state);
    if (openTargetScene) for (const piece of repairedState.pieces) for (const [index, model] of piece.models.entries()) {
      if (piece.sideKey === 'player2') {
        model.xInches = 20 + index % 3 * 1.3;
        model.yInches = 10 + Math.floor(index / 3) * 1.3;
      }
      if (piece.id === 'friendly-marines') {
        model.xInches = 6 + index % 3 * 1.3;
        model.yInches = 18 + Math.floor(index / 3) * 1.3;
      }
    }
    const selection = await read(spatial + 'selection.json');
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context: previousContext,
      definitionIds: selection.definitionIds, spatialState: repairedState, includeRanged: true });
    await save('elevation-runtime.json', runtime.descriptor);
    const manifest = previousContext.manifest;
    const next = createOfficialReleaseManifestV2({ releaseId, dataset: previousContext.dataset,
      snapshot: previousContext.snapshot, sourceRevision: await read(manifest.source.sourceRevisionRef),
      datasetRef: manifest.source.datasetRef, snapshotRef: manifest.source.snapshotRef,
      sourceRevisionRef: manifest.source.sourceRevisionRef, referenceSources: manifest.source.references,
      sourcePolicy: manifest.source.policy, components: { ...manifest.components,
        rulesRuntime: { ref: ref('elevation-runtime.json'), version: runtime.descriptor.runtimeVersion,
          integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
    product.resolver.register(next);
    const context = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
    await save(authorityName, createWave3ComponentEngineeringAuthorityV1({ context, state: repairedState,
      scenario: { ...original.conditionalEngineeringScenario, sourceRepair: 'shared_elevation_alias_contract',
        originalAuthorityRef: ref('authority.json'), originalRoomRetained: true } }));
    await save(openTargetScene ? 'open-target-repair-origin.json' : 'elevation-repair-origin.json', { baseReleaseId, releaseId,
      originalRoomRetained: true, originalCompiledRulesFactsRetained: true, declaredPositionsChanged: openTargetScene,
      sourceRepair: 'ground_level is normalized by the same contract as engagement and spatial actions' });
  } finally { product.close(); }
}
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-release-roster-state-v2.mjs',
  factoryExport: 'createOfficialReleaseRosterStateV2', sourceRef: previous + 'authority.json',
  contractVersion: 'T28-W3-07-tank-numeric-ranged-native-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const old = await read(legacy + 'native-authority.json');
    const catalogue = createOfficialAttackProfileCatalogueV1({ dataset: await read(legacy + 'legacy-dataset.json'),
      snapshot: await read(legacy + 'legacy-snapshot.json'), recordKeys: old.state.officialAttackProfileCatalogue.unitRecordKeys });
    assert.deepEqual(catalogue, old.state.officialAttackProfileCatalogue);
    const source = await read(previous + 'authority.json');
    const selection = await read(spatial + 'selection.json');
    const priorRuntime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: selection.definitionIds, spatialState: source.state });
    assert.deepEqual(priorRuntime.descriptor, await read(previous + 'runtime.json'));
    const evidenceRef = await save('read.json', { legacyAttackCatalogueUnchanged: true,
      legacyCatalogueHash: catalogue.catalogueHash, previousRuntimeHashUnchanged: priorRuntime.descriptor.runtimeHash });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', openProduct: sourceProduct, check: async context => {
    const old = await read(legacy + 'native-authority.json');
    const candidatesBySide = (await read(spatial + 'compile.json')).candidatesBySide;
    const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
      legacyDisclosurePolicy: old.state.officialRosterDisclosureDataBundle });
    const state = scene(setup, await read(previous + 'authority.json'), old);
    const catalogue = state.officialAttackProfileCatalogue;
    assert.deepEqual(catalogue, createOfficialAttackProfileCatalogueV3({ context,
      recordKeys: [...new Set(state.pieces.map(piece => piece.officialUnitRecordKey))] }));
    const twin = getOfficialAttackProfileV1(catalogue,
      { recordKey: 'army_units:siege_tank', phase: 'assault', weaponName: 'Twin Cannon' });
    assert.equal(twin.rateOfAttack, 8);
    assert.equal(twin.hitThreshold, 3);
    const shock = getOfficialAttackProfileV3(catalogue,
      { recordKey: 'army_units:siege_tank', phase: 'assault', weaponName: 'Shock Cannon' });
    assert.equal(shock.rateOfAttack, null);
    assert.equal(shock.templateWeapon.rateOfAttackExpression, 'BT+4');
    assert.equal(shock.templateWeapon.mainTargetRateModifier, 4);
    assert.equal(shock.surge.diceExpression, 'BT');
    assert.equal(shock.requiredStatus, 'siege_mode');
    assert.throws(() => getOfficialAttackProfileV1(catalogue, shock.profileKey), /REQUIRES_TEMPLATE_RUNTIME/);
    const tampered = structuredClone(catalogue);
    tampered.templateProfiles[0].templateWeapon.mainTargetRateModifier = 99;
    assert.throws(() => verifyOfficialAttackProfileCatalogueV1(tampered), /HASH_MISMATCH/);
    const selection = await read(spatial + 'selection.json');
    state.officialCharacteristicStatusFamilySourceBundle = (await read(previous + 'authority.json'))
      .state.officialCharacteristicStatusFamilySourceBundle;
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: selection.definitionIds, spatialState: state, includeRanged: true });
    assert.equal(runtime.descriptor.runtimeVersion, '2.3.1');
    assert.ok(runtime.descriptor.pendingTemplateRoutes.some(row => row.weaponName === 'Shock Cannon'));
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
        scenario: { battlefieldAndAssaultWindowDeclared: true, completeRoundExecuted: false,
          completeMatch: false, numericRangedOnly: true, legacyMissionDescriptorUsedOnlyForSupplyLedger: true } }));
    } finally { product.close(); }
    const evidenceRef = await save('compile.json', { rosterConstructionHash: setup.rosterConstructionHash,
      twin, shock, numericProfileCount: catalogue.profiles.length, templateProfileCount: catalogue.templateProfiles.length,
      numericGetterRejectsTemplate: true, pendingTemplateRoutes: runtime.descriptor.pendingTemplateRoutes });
    return { evidenceRef, checkpointRef: ref('authority.json') };
  } },
  { name: 'consume', repairRef: openTargetScene ? 'T28-W3-07-fixture-clear-actual-enemy-engagement-and-lock-pending-window' : repairMode ? 'T28-W3-07-source-elevation-and-typed-route-diagnostics' : undefined, openProduct, check: async ({ native, authority, runtime }) => {
    const credentials = await native.create(roomId, authority);
    const state = (await native.store.loadRoom(roomId)).envelope.state;
    assert.deepEqual(deriveOfficialEngagementGraphV2(state).engagedUnitIds, []);
    const legal = await native.room.legalSpace({ roomId, seatToken: credentials.player1.seatToken });
    assert.equal(legal.ok, true, JSON.stringify(legal));
    const domain = legal.legalSpace.parameterDomains.find(row => row.pieceId === 'tank-1' && row.weaponName === 'Twin Cannon');
    assert.ok(domain);
    const before = hash(state);
    const query = runtime.ranged.query({ state, request: { queryKind: 'line_of_sight_and_attack_pool',
      domainId: domain.sourceDomain.domainId, parameters: { targetUnitId: target(state).id } } });
    assert.equal(hash(state), before);
    const normalized = structuredClone(state);
    for (const piece of normalized.pieces) for (const model of piece.models) {
      model.elevation = normalizeOfficialElevationV1(model.elevation);
    }
    const normalizedDomain = shootDomain(runtime, normalized);
    const normalizedQuery = runtime.ranged.query({ state: normalized, request: {
      queryKind: 'line_of_sight_and_attack_pool', domainId: normalizedDomain.sourceDomain.domainId,
      parameters: { targetUnitId: target(normalized).id } } });
    assert.deepEqual(query.result.action, normalizedQuery.result.action);
    const invalid = structuredClone(state);
    target(invalid).models[0].elevation = 'orbital';
    assert.throws(() => runtime.enumerate(invalid, { sideKey: 'player1' }), /ELEVATION/);
    assert.equal(query.result.action.rangedPlan.chance.layout.hit, 8);
    assert.equal(query.result.action.rangedPlan.weaponName, 'Twin Cannon');
    const mode = structuredClone(state);
    actor(mode).sizeCharacteristic = 3;
    actor(mode).statuses.push({ statusName: 'siege_mode' });
    assert.equal(shootDomain(runtime, mode), undefined);
    assert.ok(!runtime.enumerate(mode, { sideKey: 'player1' }).parameterDomains.some(row => row.weaponName === 'Shock Cannon'));
    await save('query.json', query);
    const evidenceRef = await save('consume.json', { nativeMenuContainsTwin: true,
      hitDice: query.result.action.rangedPlan.chance.layout.hit, chance: query.result.action.rangedPlan.chance,
      queryDidNotMutate: true, canonicalAndAliasActionsEqual: true, invalidElevationRejected: true, siegeModeExcludesTwin: true, shockTemplateNotInvented: true });
    return { evidenceRef, checkpointRef: ref('query.json') };
  } },
  { name: 'successor', repairRef: 'T28-W3-07-ranged-evade-booleans-survive-native-json',
    openProduct, check: async ({ native, authority, runtime }) => {
    const credentials = await native.create(roomId, authority);
    const before = (await native.store.loadRoom(roomId)).envelope.state;
    const currentDomain = shootDomain(runtime, before);
    const query = runtime.ranged.query({ state: before, request: {
      queryKind: 'line_of_sight_and_attack_pool', domainId: currentDomain.sourceDomain.domainId,
      parameters: { targetUnitId: 'opponent-marines' } } });
    const queryAction = query.result.action;
    assert.equal(queryAction.rangedPlan.evadeEligible, false);
    assert.equal(queryAction.rangedPlan.mechanicalEvadeAdapterUsed, false);
    assert.deepEqual(queryAction, JSON.parse(JSON.stringify(queryAction)));
    await save('query-serialization-repair.json', query);
    const shot = await native.commit({ roomId, credential: credentials.player1, operationKey: 'twin-cannon-shot',
      select: row => row.pieceId === 'tank-1' && row.weaponName === 'Twin Cannon',
      parameters: () => ({ targetUnitId: 'opponent-marines' }) });
    assert.deepEqual(shot.preview.core.action.sourceAction, queryAction);
    assert.ok(shot.preview.core.chanceTicket);
    let current = await native.store.loadRoom(roomId);
    await save('shot-checkpoint.json', { envelope: current.envelope, sourceRoomId: roomId });
    const pending = current.envelope.state.pendingCurrentProductRangedCasualtyChoice;
    if (pending) {
      const locked = await native.room.legalSpace({ roomId, seatToken: credentials[pending.defenderSideKey].seatToken });
      assert.equal(locked.ok, true, JSON.stringify(locked));
      assert.ok(locked.legalSpace.parameterDomains.every(row => row.parameterKind === 'official_selected_roster_ranged_casualty_selection_v1'));
      await native.commit({ roomId, credential: credentials[pending.defenderSideKey], operationKey: 'defender-casualties',
        select: row => row.parameterKind === 'official_selected_roster_ranged_casualty_selection_v1',
        parameters: row => ({ casualtySelectionHash: row.parameterSchema.casualtySelectionHash.enum[0] }) });
      current = await native.store.loadRoom(roomId);
    }
    if (current.envelope.state.pendingCurrentProductRangedSequence) {
      await native.commit({ roomId, credential: credentials.player1, operationKey: 'finish-ranged-sequence', kind: 'finite',
        select: row => row.action.actionType === 'finish_ranged_attack_sequence' });
      current = await native.store.loadRoom(roomId);
    }
    assert.equal(actor(current.envelope.state).activatedPhases.assault, true);
    if (current.envelope.state.selectedRosterActivationWindow) {
      await native.commit({ roomId, credential: credentials.player1, operationKey: 'finish-tank-activation',
        select: row => row.actionType === 'finish_activation' && row.pieceId === 'tank-1', parameters: () => ({}) });
    }
    const after = await native.store.loadRoom(roomId);
    assert.equal(after.envelope.state.activeSideKey, 'player2');
    assert.equal(after.envelope.state.rangedActionHistory.length, 1);
    assert.ok(!after.envelope.state.pendingCurrentProductRangedCasualtyChoice);
    const otherMenu = await native.room.legalSpace({ roomId, seatToken: credentials.player2.seatToken });
    assert.equal(otherMenu.ok, true, JSON.stringify(otherMenu));
    assert.ok(otherMenu.legalSpace.parameterDomains.some(row => row.actionType === 'ranged_attack' && row.sideKey === 'player2'));
    await save('checkpoint.json', { envelope: after.envelope, sourceRoomId: roomId });
    const evidenceRef = await save('successor.json', { revision: after.stateRevision,
      queryEqualsNativeAction: true, queryJsonRoundTripExact: true, evadeFactsExplicitBooleans: true,
      nativeChanceTicketCreated: true, idempotentReplayVerified: true,
      targetModelsBefore: target(authority.state).currentModels, targetModelsAfter: target(after.envelope.state).currentModels,
      targetDamageAfter: target(after.envelope.state).damageMarker,
      defenderCasualtyChoiceConsumed: Boolean(pending), nextActor: after.envelope.state.activeSideKey,
      supplyLossLedger: after.envelope.state.supplyLossLedger, nextActorHasRangedMenu: true,
      nativeAttackHistory: after.envelope.state.rangedActionHistory });
    return { evidenceRef, checkpointRef: ref('checkpoint.json') };
  } },
  { name: 'coldRecovery', openProduct, check: async ({ native, authority }) => {
    const credentials = await native.create(roomId, authority);
    const current = await native.store.loadRoom(roomId);
    assert.deepEqual(current.envelope, (await read(ref('checkpoint.json'))).envelope);
    const menu = await native.room.legalSpace({ roomId, seatToken: credentials.player2.seatToken });
    assert.equal(menu.ok, true, JSON.stringify(menu));
    assert.ok(menu.legalSpace.parameterDomains.some(row => row.actionType === 'ranged_attack' && row.sideKey === 'player2'));
    const evidenceRef = await save('cold-recovery.json', { revision: current.stateRevision,
      stateHash: current.envelope.stateHash, restoredExactly: true,
      nativeChanceAndAttackHistoryPreserved: true, nextRangedMenuValid: true });
    return { evidenceRef, checkpointRef: ref('checkpoint.json') };
  } },
] });
console.log(JSON.stringify({ status: result.status, steps: Object.keys(result.passed), failures: result.failures }));
