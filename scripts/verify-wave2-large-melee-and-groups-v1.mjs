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
import { createOfficialTerrainPieceV1 } from '../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import { createOfficialSupplyLossLedgerV1 } from '../packages/rule-atoms/official-supply-loss-ledger-v1.mjs';
import { createOfficialPremadeMapConfiguratorV1 } from '../packages/product-composition/official-premade-map-configurator-v1.mjs';
import { createOfficialStandardRoomInitialStateAuthorityV1 } from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import { compileOfficialSemanticRoomTerrainInputV1 } from '../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs';
import { auditSemanticGeometryClassSeparationV1 } from '../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1, completeWave3MeleePoolsV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'large-melee-and-groups/';
const directory = path.join(root, output);
const ids = ['charge', 'close-ranks', 'group'];
const largeId = 'unit:siege_tank/large-any-phase@1';
const heavyId = 'unit:siege_tank/heavy-plating-any-phase@1';
const rollingId = 'unit:siege_tank/rolling-over-combat-phase@1';
const impactId = 'unit:siege_tank/devastating-charge-assault-phase@1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-large-melee-' + id;
const releaseId = id => 'wave3-large-melee-' + id + '-v1';
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const unit = (state, id) => state.pieces.find(row => row.id === id);
const schema = domain => domain.sourceDomain?.parameterSchema || domain.parameterSchema;
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context,
  spatialState: state, definitionIds: [largeId, heavyId], includeMelee: true });
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry();
  const m = await read('content/source-releases/wave3-20261116-deep-tunnel-geometry-release-v2.json');
  product.resolver.register(m);
  return { ...product, context: await product.resolver.resolve({ releaseId: m.releaseId, purpose: 'area_ability_component' }) };
}
function lowWall() {
  return { ...createOfficialTerrainPieceV1({ id: 'large-low-wall', terrainKind: 'impassable', size: 1,
    standableHorizontalSurface: false, footprint: { minXMilliInches: 13100, maxXMilliInches: 13500,
      minYMilliInches: 9800, maxYMilliInches: 10200 } }),
    terrainId: 'large-low-wall', isRemoved: false, accessPoints: [], elevationSurface: false };
}
function groupWitnesses(preview) {
  const grouped = new Map();
  for (const row of preview.rulesTerrain) {
    const rect = row.footprintMilliInches;
    const group = grouped.get(row.terrainGroupId) || { id: row.terrainGroupId, minX: Infinity, maxX: -Infinity,
      minY: Infinity, maxY: -Infinity, instances: row.instanceIds };
    group.minX = Math.min(group.minX, rect.minXMilliInches / 1000); group.maxX = Math.max(group.maxX, rect.maxXMilliInches / 1000);
    group.minY = Math.min(group.minY, rect.minYMilliInches / 1000); group.maxY = Math.max(group.maxY, rect.maxYMilliInches / 1000);
    grouped.set(group.id, group);
  }
  const witnesses = [];
  for (const group of grouped.values()) {
    const end = { x: (group.minX + group.maxX) / 2, y: (group.minY + group.maxY) / 2 };
    if (end.x < 3.1 || end.x > 50.9 || end.y < 3.1 || end.y > 32.9) continue;
    const width = group.maxX - group.minX, height = group.maxY - group.minY;
    if (Math.max(width, height) < 8 || Math.min(width, height) > 5) continue;
    const offsets = width >= height ? [[0, 7], [0, -7]] : [[7, 0], [-7, 0]];
    for (const [dx, dy] of offsets) {
      const start = { x: end.x + dx, y: end.y + dy };
      if (start.x > 3.1 && start.x < 50.9 && start.y > 3.1 && start.y < 32.9) witnesses.push({ group, start, end });
    }
  }
  assert(witnesses.length, 'BOUNDED_GROUP_WITNESS_NOT_FOUND');
  return witnesses;
}
async function makeGroupEnvironment() {
  try { return await read(output + 'map-environment.json'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const configurator = createOfficialPremadeMapConfiguratorV1();
  const seedId = 'standard-d6-1';
  const initial = configurator.preview({ seedId });
  const values = structuredClone(initial.recommendedTerrainSetup.valuesByInstance);
  for (const row of Object.values(values)) {
    row.attributes = { ...row.attributes, terrainKind: 'grass', size: 2, heightTier: 'ground_level', standableHorizontalSurface: false };
    row.accessPoints = [];
    delete row.useSourceAccessPoints;
  }
  const preview = configurator.preview({ seedId, terrainSetup: { valuesByInstance: values } });
  const rejected = [];
  let witness, configuration;
  for (const proposed of groupWitnesses(preview)) {
    const candidateValues = structuredClone(values);
    for (const row of Object.values(candidateValues)) if (row.terrainGroupId === proposed.group.id) {
      row.attributes = { ...row.attributes, terrainKind: 'impassable', size: 1 };
    }
    const candidate = { seedId, terrainSetup: { valuesByInstance: candidateValues } };
    const prepared = configurator.prepareRoomConfiguration(candidate, { roomId: 'large-group-declared-setup' });
    const audit = auditSemanticGeometryClassSeparationV1(prepared.semanticTerrain.binding);
    if (!audit.overlapFree) {
      rejected.push({ terrainGroupId: proposed.group.id, violations: audit.violations });
      continue;
    }
    witness = proposed; configuration = candidate;
    break;
  }
  await save('group-witness-selection.json', { rejected, selectedGroupId: witness?.group.id || null,
    actualSourceClassSeparationAuditUsed: true, boundedEngineeringWitnessSearch: true });
  assert(witness, 'BOUNDED_NONOVERLAPPING_GROUP_WITNESS_NOT_FOUND');
  const prefix = 'build/ticket-28-wave3-release-context-20261112-v1/';
  const authority = createOfficialStandardRoomInitialStateAuthorityV1({
    dataset: await read(prefix + 'legacy-dataset.json'), snapshot: await read(prefix + 'legacy-snapshot.json'),
    roomId: 'large-group-declared-setup', mapConfiguration: configuration });
  const state = authority.state;
  const fields = ['board', 'officialCompetitiveMapRoomFreeze', 'officialTerrainHeightTierLedger', 'officialMissionMarkerPlacement'];
  const result = { configuration, witness, fields: Object.fromEntries(fields.map(key => [key, state[key]])),
    officialRoomFactoryUsed: true, editedTerrainForIsolatedGroupProbe: true, balanceAcceptanceClaimed: false };
  await save('map-environment.json', result);
  return result;
}
async function makeState(context, id) {
  const seed = (await read(parent + 'corrosive-bile-producer/large/authority.json')).state;
  const environment = Object.fromEntries(['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry']
    .map(key => [key, structuredClone(seed[key])]));
  const base = (await read(parent + 'tank-spatial/compile.json')).candidatesBySide.player1;
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((side, index) => {
    const candidate = structuredClone(base);
    candidate.sideKey = side; candidate.scaleId = 'Standard'; candidate.mineralBudget = 2000;
    for (const piece of candidate.units) piece.unitInstanceId = piece.recordKey === 'army_units:siege_tank'
      ? index ? 'target' : 'actor' : 'reserve-marine-' + side;
    return [side, candidate];
  }));
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide, canonicalResourceTypes: true,
    characteristicDefinitionIds: [largeId, heavyId], includeMelee: true,
    meleeWeaponDefinitionIds: [rollingId], meleeModifierDefinitionIds: [impactId],
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle });
  const phase = id === 'charge' ? 'assault' : id === 'close-ranks' ? 'combat' : 'movement';
  const state = { ...environment, ...roster.state, round: 2, phase, log: [], activeSideKey: 'player1', firstPlayerSideKey: 'player1',
    phaseFirstActorByRound: { ['2:' + phase]: { round: 2, phase, chosenFirstActorSideKey: 'player1' } } };
  assert.equal(seed.supplyLossLedger.entries.length, 0, 'isolated scene must not discard historical losses');
  state.supplyLossLedger = createOfficialSupplyLossLedgerV1({ round: state.round,
    rulesRuntimeHash: state.officialMissionRuntimeDescriptor.runtimeHash });
  state.board.tokens = []; state.board.effectMarkers = []; state.board.markers = [];
  let positions = { actor: { x: 10, y: 10 }, target: { x: id === 'charge' ? 17.406 : 16.656, y: 10 } };
  if (id === 'group') {
    const map = await makeGroupEnvironment();
    Object.assign(state, structuredClone(map.fields));
    const corners = [[5, 5], [49, 5], [5, 31], [49, 31]];
    const enemy = corners.find(([x, y]) => Math.min(Math.hypot(x - map.witness.start.x, y - map.witness.start.y),
      Math.hypot(x - map.witness.end.x, y - map.witness.end.y)) > 18);
    assert(enemy, 'declared far opponent position required');
    positions = { actor: map.witness.start, target: { x: enemy[0], y: enemy[1] } };
  } else {
    state.board.terrain = [lowWall()]; state.board.accessPoints = [];
    state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({ terrainEntries: [{
      terrainId: 'large-low-wall', terrainKind: 'impassable', adjacentElevationPairs: [], accessPoints: [] }] });
  }
  for (const piece of state.pieces) {
    const fielded = Object.hasOwn(positions, piece.id);
    piece.isOnField = fielded; piece.isInReserves = !fielded;
    piece.activatedPhases = { movement: phase !== 'movement', assault: phase === 'combat', combat: false };
    if (!fielded) continue;
    const position = positions[piece.id];
    for (const model of piece.models) Object.assign(model, { isOnField: true, xInches: position.x, yInches: position.y,
      elevation: 'ground', supportTerrainIds: [] });
  }
  return refreshOfficialReleaseRosterDerivedStateV2({ context, state });
}
async function registerScene(context, id, state) {
  const runtime = runtimeFor(context, state);
  const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const m = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset,
      snapshot: context.snapshot, sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef,
      snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references,
      sourcePolicy: m.source.policy, components: { ...m.components, rulesRuntime: { ref: descriptorRef,
        version: runtime.descriptor.runtimeVersion, integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const current = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: current, state, scenario: {
      budget: 2000, fullRosterSpend: false, fullMatch: false, declaredPhase: state.phase, declaredInitialPositions: true,
      initialBaseGapInches: id === 'charge' ? 1.5 : id === 'close-ranks' ? 0.75 : null,
      sourceMapEditedForIsolatedGroupProbe: id === 'group', mapBalanceAcceptanceClaimed: false, modelCalls: 0 } }));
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
    return { id, folder, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const result = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + result.stateRevision + '.json', { envelope: result.envelope });
  return result.envelope;
}
async function invoke(branch, credentials, key, actionType, parameters, queryKind) {
  let envelope;
  try { envelope = (await read(output + branch.id + '/' + key + '-before.json')).envelope; }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    envelope = (await branch.native.store.loadRoom(roomId(branch.id))).envelope;
    await save(branch.id + '/' + key + '-before.json', { envelope });
  }
  const menu = branch.runtime.enumerate(envelope.state);
  const domain = menu.parameterDomains.find(row => row.actionType === actionType && row.pieceId === 'actor');
  assert(domain, 'actual semantic domain required for ' + actionType);
  const chosen = parameters(domain, envelope.state);
  const before = await branch.native.store.loadRoom(roomId(branch.id));
  const query = branch.runtime.query(envelope.state, { queryKind, pieceId: 'actor', actionType, parameters: chosen });
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
  const committed = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[envelope.state.activeSideKey],
    operationKey: key, select: row => row.actionType === actionType && row.pieceId === 'actor', parameters: () => chosen });
  assert.deepEqual(committed.preview.core.action, query.result.action);
  const latest = await checkpoint(branch);
  const revision = committed.preview.core.expectedStateRevision + 1;
  return latest.stateRevision === revision ? latest : (await read(output + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
}
const point = (x, y) => ({ xMilliInches: Math.round(x * 1000), yMilliInches: Math.round(y * 1000), elevation: 'ground', supportTerrainIds: [] });
function poolParameters(domain) {
  const contract = schema(domain);
  return Object.fromEntries(contract.required.map(field => {
    const definition = contract[field];
    if (definition.enum) return [field, definition.enum[0]];
    if (definition.items?.enum) return [field, definition.items.enum.slice(0, definition.maxItems)];
    throw Error('FIXTURE_POOL_FIELD_UNSUPPORTED:' + field);
  }));
}
async function replay(branch) {
  await branch.native.restoreDependencies(roomId(branch.id), branch.authority);
  const before = await branch.native.store.loadRoom(roomId(branch.id));
  const bundle = await branch.native.store.loadReplayBundle(roomId(branch.id));
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  const files = (await fs.readdir(branch.folder)).filter(name => /^checkpoint-r\d+\.json$/.test(name) || /^combat-.*-checkpoint\.json$/.test(name));
  const revisions = new Map();
  for (const file of files) {
    const expected = (await read(output + branch.id + '/' + file)).envelope;
    if (revisions.has(expected.stateRevision)) assert.deepEqual(revisions.get(expected.stateRevision), expected);
    revisions.set(expected.stateRevision, expected);
  }
  for (const [revision, expected] of revisions) {
    const result = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
    assert.equal(result.ok, true, JSON.stringify(result)); assert.deepEqual(result.envelope, expected);
  }
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
  return { id: branch.id, receipts: receipts.length, checkpoints: revisions.size, replayExact: true };
}

await fs.mkdir(directory, { recursive: true });
if (process.argv.includes('--capture-overlay-baseline')) {
  assert.equal(await fs.access(path.join(directory, 'overlay-baseline.json')).then(() => true, () => false), false,
    'preserve the original pre-change baseline');
  const configurator = createOfficialPremadeMapConfiguratorV1();
  const seedId = 'standard-d6-1';
  const values = structuredClone(configurator.preview({ seedId }).recommendedTerrainSetup.valuesByInstance);
  for (const row of Object.values(values)) {
    row.attributes = { ...row.attributes, terrainKind: 'grass', size: 2, heightTier: 'ground_level', standableHorizontalSurface: false };
    row.accessPoints = []; delete row.useSourceAccessPoints;
  }
  const cases = [{ seedId, terrainSetup: configurator.preview({ seedId }).recommendedTerrainSetup },
    { seedId, terrainSetup: { valuesByInstance: values } }];
  for (const spec of cases) {
    spec.terrainSetup = { valuesByInstance: spec.terrainSetup.valuesByInstance };
    const prepared = configurator.prepareRoomConfiguration(spec, { roomId: 'large-map-legacy-control' });
    spec.compiledHash = hash(compileOfficialSemanticRoomTerrainInputV1(prepared.semanticTerrain));
  }
  await save('overlay-baseline.json', { cases, capturedBeforeLowImpassableFix: true });
  console.log('Original default and declared-grass overlay baselines saved');
  process.exit(0);
}
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'large-movement-windows/compile.json',
  contractVersion: 'T28-W3-07-large-charge-close-ranks-logical-group-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async product => {
    const baseline = await read(output + 'overlay-baseline.json');
    const configurator = createOfficialPremadeMapConfiguratorV1();
    for (const { compiledHash, ...spec } of baseline.cases) {
      const prepared = configurator.prepareRoomConfiguration(spec, { roomId: 'large-map-legacy-control' });
      assert.equal(hash(compileOfficialSemanticRoomTerrainInputV1(prepared.semanticTerrain)), compiledHash,
        'existing valid source geometry and overlay must remain byte-exact');
    }
    const specs = [];
    for (const id of ids) {
      const state = await makeState(product.context, id);
      const runtime = runtimeFor(product.context, state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.65.0');
      await registerScene(product.context, id, state);
      specs.push({ id, phase: state.phase, terrainCount: state.board.terrain.length,
        actualRosterFactory: true, nativeMapSetupFactory: id === 'group' });
    }
    const evidenceRef = await save('read.json', { specs, modelCalls: 0, originalValidOverlayCasesExact: baseline.cases.length });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        await branch.native.create(roomId(id), branch.authority);
        const current = await checkpoint(branch);
        const menu = branch.runtime.enumerate(current.state);
        assert(menu.parameterDomains.some(row => row.pieceId === 'actor' && row.actionType === (id === 'charge' ? 'charge' : id === 'close-ranks' ? 'fight' : 'move')));
        cases.push({ id, realNativeInitialEnvelope: true });
      } finally { branch.close(); }
    }
    const evidenceRef = await save('compile.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        let current;
        if (id === 'charge') {
          await invoke(branch, credentials, 'charge', 'charge', (domain, state) => ({ leadingModelId: unit(state, 'actor').models[0].id,
            targets: [{ unitId: 'target', modelId: unit(state, 'target').models[0].id }] }), 'melee_action_preview');
          current = await invoke(branch, credentials, 'resolve-charge', 'resolve_charge', (domain, state) => {
            const actor = unit(state, 'actor').models[0], target = unit(state, 'target').models[0];
            const x = target.xInches - target.baseWidthInches / 2 - actor.baseWidthInches / 2;
            return { outcome: 'success', path: [point(x, 10)], placements: [] };
          }, 'melee_action_preview');
          assert.equal(current.state.board.terrain[0].isRemoved, true);
          current = await invoke(branch, credentials, 'impact', 'resolve_impact', domain => ({ allocations:
            schema(domain).eligibleModels.map(model => ({ modelId: model.modelId, targetUnitId: 'target', dice: model.impactDice })) }), 'melee_action_preview');
        } else if (id === 'close-ranks') {
          current = await invoke(branch, credentials, 'fight-close', 'fight', (domain, state) => ({ closeRanksMode: 'move',
            leadingModelId: unit(state, 'actor').models[0].id, path: [point(10.75, 10)], placements: [],
            allocations: [{ targetUnitId: 'target', dice: 2 }] }), 'melee_action_preview');
        } else {
          const map = await read(output + 'map-environment.json');
          current = await invoke(branch, credentials, 'group-move', 'move', (domain, state) => ({
            leadingModelId: unit(state, 'actor').models[0].id, path: [point(map.witness.end.x, map.witness.end.y)], placements: [] }), 'legal_full_path_movement');
          const group = current.state.officialCompetitiveMapRoomFreeze.overlayReceipt.logicalTerrainGroups.find(row => row.terrainGroupId === map.witness.group.id);
          assert(group);
          assert(group.rectangularRulesPieceIds.every(terrainId => current.state.board.terrain.find(row => row.id === terrainId).isRemoved));
          const operation = JSON.parse(await fs.readFile(path.join(branch.folder,
            (await fs.readdir(branch.folder)).find(name => name.startsWith('operation-') && name.endsWith('.json'))), 'utf8'));
          const removal = operation.preview.core.action.sourceAction.spatialPlan.largeTerrainRemoval;
          const expanded = removal.largeTerrainRemoval.groups.find(row => row.terrainGroupId === group.terrainGroupId);
          assert(expanded.contactedTerrainIds.length < expanded.completeGroupMemberCount);
          await save('group-removal.json', { group, expanded, allMembersRemoved: true,
            actualProductMapFreezeHash: current.state.officialCompetitiveMapRoomFreeze.roomFreezeHash });
        }
        if (id !== 'group') {
          await completeWave3MeleePoolsV1({ directory: branch.folder, native: branch.native, runtime: branch.runtime,
            roomId: roomId(id), credentials, operationPrefix: 'combat', selectPoolParameters: poolParameters });
          current = await checkpoint(branch);
          assert.equal(current.state.board.terrain[0].isRemoved, true);
          assert.equal(unit(current.state, 'actor').models[0].xInches, id === 'charge' ? 11.5 : 10.75);
        }
        cases.push({ id, revision: current.stateRevision, exactQueryAndNative: true,
          actualLargeTerrainRemoval: true, damageContinuationSettled: id !== 'group' });
      } finally { branch.close(); }
    }
    const evidenceRef = await save('consume.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        await branch.native.commit({ roomId: roomId(id), credential: credentials.player1, operationKey: 'finish',
          select: row => row.actionType === 'finish_activation' && row.pieceId === 'actor', parameters: () => ({}) });
        const current = await checkpoint(branch);
        assert.equal(current.state.activeSideKey, 'player2');
        const menu = branch.runtime.enumerate(current.state);
        const nextChoices = [...menu.parameterDomains, ...menu.candidates]
          .filter(row => row.sideKey === 'player2' && row.isEnabled !== false);
        if (id === 'charge') {
          const meleeMenu = branch.runtime.melee.enumerate(current.state, { includeDisabled: true });
          const spatialMenu = branch.runtime.spatial.enumerate(current.state, { includeDisabled: true });
          const reasons = [...meleeMenu.candidates, ...spatialMenu.candidates]
            .filter(row => row.pieceId === 'target').map(row => ({ actionType: row.actionType, disabledReason: row.disabledReason }));
          assert(reasons.some(row => row.actionType === 'charge'
            && row.disabledReason === 'SELECTED_MELEE_CHARGE_REQUIRES_UNENGAGED'));
          assert(reasons.some(row => row.actionType === 'run'
            && row.disabledReason === 'SELECTED_SPATIAL_ENGAGED_ACTION_PROHIBITED'));
          assert.equal(nextChoices.length, 0);
          cases.push({ id, revision: current.stateRevision, nativeHandoffVerified: true, nextPlayerEnabled: false,
            reasons, fullMatchPassAndPhaseAdvanceVerified: false });
        } else {
          assert(nextChoices.length > 0);
          cases.push({ id, revision: current.stateRevision, nextPlayerEnabled: true });
        }
      } finally { branch.close(); }
    }
    const evidenceRef = await save('successor.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try { cases.push(await replay(branch)); } finally { branch.close(); }
    }
    const evidenceRef = await save('cold-recovery.json', { cases, modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
