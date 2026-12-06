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
import { resolveOfficialCurrentSupplyValueV1 } from '../packages/rule-atoms/official-unit-card-supply-rules-kernel-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'cocoon-spawn-larva/';
const directory = path.join(root, output);
const definitionId = 'card:cocoon/spawn-larva-any@1';
const specs = [{ id: 'before', survivors: 16, returned: 2 }, { id: 'after', survivors: 5, returned: 1 }];
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const roomId = id => 'wave2-cocoon-spawn-larva-' + id;
const releaseId = id => 'wave3-cocoon-spawn-larva-' + id + '-v1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'tank-coordinated-strike'));
  try {
    return await product.resolver.resolve({ releaseId: 'wave3-tank-coordinated-strike-source-projection-v1', purpose: 'area_ability_component' });
  } finally { product.close(); }
}
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: state, definitionIds: [] });
const swarm = state => state.pieces.find(row => row.id === 'swarm');
const live = piece => piece.models.filter(row => !row.isDestroyed && row.isOnField !== false);
const events = state => (state.log || []).flatMap(row => row.events || []);
const respawnDomain = (runtime, state) => runtime.enumerate(state).parameterDomains
  .find(row => row.definitionId === definitionId && row.pieceId === 'swarm');
function currentSupply(state, piece) {
  return resolveOfficialCurrentSupplyValueV1({ unitCardSupplyDataBundle: state.officialUnitCardSupplyDataBundle,
    recordKey: piece.officialUnitRecordKey, currentModels: piece.currentModels,
    isDestroyed: piece.isDestroyed, rulesOwnedCurrentModelCountRequested: true }).currentSupplyValue;
}
function setSurvivors(state, count) {
  const piece = swarm(state);
  piece.models.forEach((model, index) => Object.assign(model, {
    isDestroyed: index >= count, isOnField: index < count, damage: index >= count ? 1 : 0,
    remainingWounds: index >= count ? 0 : 1 }));
  piece.currentModels = count;
  piece.isDestroyed = count === 0;
  piece.isOnField = count > 0;
  piece.destroyedModelIds = piece.models.filter(row => row.isDestroyed).map(row => row.id);
  piece.currentSupply = currentSupply(state, piece);
}
async function sceneFor(context, spec) {
  const base = (await read(parent + 'tank-coordinated-strike/source-projection/authority.json')).state;
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:kerrigan_s_swarm', tacticalCardRecordKeys: ['tactical_cards:cocoon', 'tactical_cards:accelerating_creep'], units: [
        { unitInstanceId: 'swarm', recordKey: 'army_units:swarmling__zergling_', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'unique', recordKey: 'army_units:kerrigan_swarm_raptor__zergling_', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'roach', recordKey: 'army_units:roach', compositionKind: 'small', upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: [], units: [
        { unitInstanceId: 'enemy', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] }] },
  };
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    unitLifecycleDefinitionIds: [definitionId] });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle', 'engagementScale',
    'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger', 'officialModelGapTransitPolicy',
    'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry'];
  let state = { ...Object.fromEntries(fields.filter(key => base[key] !== undefined).map(key => [key, structuredClone(base[key])])),
    ...setup.state, round: 1, phase: 'movement', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  state.board.tokens = []; state.board.markers = []; state.board.effectMarkers = [];
  const positions = { swarm: [10, 10], unique: [10, 25], roach: [20, 25], enemy: [43, 25] };
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: positions[piece.id][0] + index % 6 * (model.baseWidthInches + 0.1),
      yInches: positions[piece.id][1] + Math.floor(index / 6) * (model.baseDepthInches + 0.1) }));
  }
  setSurvivors(state, spec.survivors);
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, scale: 'Standard', budget: 2000, initialSurvivors: spec.survivors,
    declaredPhaseAndPlacements: true, declaredPriorCasualties: true, fullRosterSpend: false, fullMatch: false, modelCalls: 0 };
}
function placement(state, count) {
  const piece = swarm(state); const anchor = live(piece)[0];
  const separation = Math.round(anchor.baseWidthInches * 1000);
  const returned = piece.models.filter(row => row.isDestroyed).slice(0, count);
  return { activeUnitId: piece.id, paymentCardInstanceIds: [], placementPlan: {
    leadingModelId: returned[0].id,
    placements: returned.map((model, index) => ({ modelId: model.id, contactModelId: anchor.id,
      xMilliInches: Math.round(anchor.xInches * 1000) - (index === 0 ? separation : 0),
      yMilliInches: Math.round(anchor.yInches * 1000) - (index === 1 ? separation : 0), rotationDegrees: 0 })) } };
}
function moveParameters(state) {
  const models = live(swarm(state));
  const middle = { x: (Math.min(...models.map(m => m.xInches)) + Math.max(...models.map(m => m.xInches))) / 2,
    y: (Math.min(...models.map(m => m.yInches)) + Math.max(...models.map(m => m.yInches))) / 2 };
  const leading = [...models].sort((a, b) => Math.hypot(a.xInches - middle.x, a.yInches - middle.y)
    - Math.hypot(b.xInches - middle.x, b.yInches - middle.y))[0];
  const end = { x: leading.xInches + 1, y: leading.yInches };
  const spacing = leading.baseWidthInches + 0.01;
  const points = [];
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
    if (!q && !r || Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) > 2) continue;
    points.push({ x: end.x + spacing * (q + r / 2), y: end.y + spacing * Math.sqrt(3) / 2 * r });
  }
  const placements = [...models].filter(model => model.id !== leading.id)
    .sort((a, b) => Math.hypot(b.xInches - end.x, b.yInches - end.y) - Math.hypot(a.xInches - end.x, a.yInches - end.y))
    .map(model => {
      points.sort((a, b) => Math.hypot(a.x - model.xInches, a.y - model.yInches)
        - Math.hypot(b.x - model.xInches, b.y - model.yInches));
      const point = points.shift();
      assert.ok(Math.hypot(point.x - model.xInches, point.y - model.yInches) <= 4, 'declared fixture endpoint must respect per-model Speed');
      return { modelId: model.id, xMilliInches: Math.round(point.x * 1000), yMilliInches: Math.round(point.y * 1000),
        rotationDegrees: 0, elevationId: 'ground', supportSurfaceIds: [] };
    });
  return { leadingModelId: leading.id,
    path: [{ xMilliInches: Math.round(leading.xInches * 1000), yMilliInches: Math.round(leading.yInches * 1000) },
      { xMilliInches: Math.round(end.x * 1000), yMilliInches: Math.round(end.y * 1000) }], placements };
}
async function registerScene(context, spec, scene) {
  const runtime = runtimeFor(context, scene.state);
  const descriptorRef = await save(spec.id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const m = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(spec.id), dataset: context.dataset,
      snapshot: context.snapshot, sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef,
      snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references,
      sourcePolicy: m.source.policy, components: { ...m.components, rulesRuntime: { ref: descriptorRef,
        version: runtime.descriptor.runtimeVersion, integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'area_ability_component' });
    const { state, ...scenario } = scene;
    return await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state, scenario }));
  } finally { product.close(); }
}
async function currentAuthority(product, spec) {
  const file = spec.id + '/current-factory/authority.json';
  try { return await read(output + file); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const prior = await read(output + spec.id + '/authority.json');
  const context = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'area_ability_component' });
  const runtime = runtimeFor(context, prior.state);
  assert.equal(runtime.descriptor.runtimeVersion, '3.60.0');
  const atoms = prior.state.officialRespawnMorphDataBundle.ruleClauses.filter(row => row.clauseId.startsWith('core:11:respawn-'));
  assert.equal(atoms.length, 5);
  assert.ok(atoms.every(row => runtime.descriptor.executableRuleAtomIds.includes(row.atomId)));
  assert.equal(runtime.descriptor.sourceBundleHash, runtime.unitLifecycleBundle.bundleHash);
  const descriptorRef = await save(spec.id + '/current-factory/runtime.json', runtime.descriptor);
  const m = context.manifest;
  product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(spec.id) + '-current', dataset: context.dataset,
    snapshot: context.snapshot, sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef,
    snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references,
    sourcePolicy: m.source.policy, components: { ...m.components, rulesRuntime: { ref: descriptorRef,
      version: runtime.descriptor.runtimeVersion, integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
  const resolved = await product.resolver.resolve({ releaseId: releaseId(spec.id) + '-current', purpose: 'area_ability_component' });
  const authority = createWave3ComponentEngineeringAuthorityV1({ context: resolved, state: prior.state,
    scenario: { ...prior.conditionalEngineeringScenario, descriptorSourceRepair: output + 'product-repair-01.json' } });
  await save(file, authority);
  return authority;
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec) {
    const authority = await currentAuthority(product, spec);
    const context = await product.resolver.resolve({ releaseId: releaseId(spec.id) + '-current', purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, authority.state);
    assert.deepEqual(runtime.descriptor, await read(output + spec.id + '/current-factory/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, spec.id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { spec, context, authority, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.spec.id));
  await save(branch.spec.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
function nextChoice(branch, state) {
  const moved = swarm(state).activatedPhases.movement;
  const respawned = (state.unitLifecycleUseHistory || []).some(row => row.definitionId === definitionId);
  const type = !respawned && (branch.spec.id === 'before' || moved) ? 'resolve_unit_lifecycle_ability'
    : !moved ? 'move' : 'finish_activation';
  const domain = branch.runtime.enumerate(state).parameterDomains.find(row => row.actionType === type && row.pieceId === 'swarm');
  assert.ok(domain, JSON.stringify({ type, menu: branch.runtime.enumerate(state).parameterDomains.map(row => [row.actionType, row.pieceId]) }));
  return { domain, parameters: type === 'resolve_unit_lifecycle_ability' ? placement(state, branch.spec.returned)
    : type === 'move' ? moveParameters(state) : {} };
}
async function commitNext(branch, credentials, recoveredBefore = null) {
  const roomBeforeQuery = await checkpoint(branch);
  const before = recoveredBefore || roomBeforeQuery; const state = before.envelope.state;
  const choice = nextChoice(branch, state);
  const query = choice.domain.definitionId === definitionId ? branch.runtime.query(state, {
    queryKind: 'unit_lifecycle_placement_preview', pieceId: 'swarm', parameters: choice.parameters }) : null;
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.spec.id)), roomBeforeQuery);
  const committed = await branch.native.commit({ roomId: roomId(branch.spec.id), credential: credentials.player1,
    operationKey: 'step-' + before.stateRevision, select: row => row.domainId === choice.domain.domainId,
    parameters: () => choice.parameters });
  const after = await checkpoint(branch);
  if (query) {
    assert.deepEqual(committed.preview.core.action, query.result.action);
    assert.deepEqual(query.result.canonicalParameters.placementPlan, { ...choice.parameters.placementPlan,
      placements: choice.parameters.placementPlan.placements.map(row => ({ ...row, outcome: 'placed' }))
        .sort((a, b) => a.modelId.localeCompare(b.modelId)) });
    assert.equal(swarm(after.envelope.state).currentModels, branch.spec.survivors + branch.spec.returned);
    const result = committed.preview.core.action.sourceAction.unitLifecyclePlan.canonicalParameters.respawnResolution;
    assert.equal(result.supplyBracketUnchanged, true);
    assert.equal(result.currentSupplyBefore, result.currentSupplyAfter);
    for (const id of result.returnedModelIds) {
      const model = swarm(after.envelope.state).models.find(row => row.id === id);
      assert.equal(model.remainingWounds, 1); assert.equal(model.damage, 0);
      assert.equal(model.isDestroyed, false); assert.equal(model.isOnField, true);
    }
    await save(branch.spec.id + '/respawned.json', { envelope: after.envelope, result,
      queryEqualsNative: true, queryNoMutation: true, idempotentReplay: committed.idempotentReplayVerified });
  }
  return { type: choice.domain.actionType, revision: after.stateRevision };
}
function factsControls(runtime, state) {
  const original = structuredClone(state); const domain = respawnDomain(runtime, state);
  assert.ok(domain); const parameters = placement(state, 2); const rejected = [];
  const rejectState = (name, mutate) => {
    const altered = structuredClone(state); mutate(altered);
    if (name === 'actor_source_hash') assert.throws(() => respawnDomain(runtime, altered), /SELECTED_SPATIAL_ACTION_ROUTE_PROFILE_STALE/);
    else assert.equal(!!respawnDomain(runtime, altered), false, name);
    rejected.push(name);
  };
  for (const [name, mutate] of [
    ['not_biological', s => { swarm(s).combatTags = ['ground', 'mechanical']; }],
    ['unique', s => { swarm(s).combatTags.push('unique'); }],
    ['size_two', s => { swarm(s).sizeCharacteristic = 2; }],
    ['enemy', s => { swarm(s).sideKey = 'player2'; }],
    ['reserves', s => { swarm(s).isOnField = false; swarm(s).isInReserves = true; swarm(s).models.forEach(model => { model.isOnField = false; }); }],
    ['structure', s => { swarm(s).isStructure = true; }],
    ['destroyed_unit', s => setSurvivors(s, 0)],
    ['no_destroyed_models', s => setSurvivors(s, 18)],
    ['next_model_increases_supply', s => setSurvivors(s, 6)],
    ['wrong_phase', s => { s.phase = 'assault'; }],
    ['no_initiative', s => { s.phaseFirstActorByRound = {}; }],
    ['passed', s => { s.players.player1.passedPhases.movement = true; }],
    ['exhausted_card', s => { s.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:cocoon').readiness = 'exhausted'; }],
    ['card_source_hash', s => { s.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:cocoon').sourceRecordHash = '0'.repeat(64); }],
    ['actor_source_hash', s => { swarm(s).sourceRecordHash = '0'.repeat(64); }],
  ]) rejectState(name, mutate);
  assert.equal(runtime.enumerate(state).parameterDomains.some(row => row.definitionId === definitionId && ['roach', 'unique', 'enemy'].includes(row.pieceId)), false);
  rejected.push('real_size_two_and_unique_units');
  const invalidPlacement = (name, mutate, pattern) => {
    const changed = structuredClone(parameters); mutate(changed);
    assert.throws(() => runtime.instantiate(state, domain, changed), pattern, name);
    assert.throws(() => runtime.query(state, { queryKind: 'unit_lifecycle_placement_preview', pieceId: 'swarm', parameters: changed }), pattern, name);
    rejected.push(name);
  };
  invalidPlacement('not_base_contact', p => { p.placementPlan.placements[0].xMilliInches -= 3000; }, /CONTACT/);
  invalidPlacement('full_base_outside', p => { p.placementPlan.placements[0].xMilliInches = 0; }, /CANNOT_BE_SET_LEGALLY/);
  invalidPlacement('overlap', p => { p.placementPlan.placements[0].xMilliInches = 10000; }, /CANNOT_BE_SET_LEGALLY/);
  invalidPlacement('returned_chain', p => { p.placementPlan.placements[1].contactModelId = p.placementPlan.placements[0].modelId; }, /EXISTING_MODEL_CONTACT/);
  invalidPlacement('living_model', p => { p.placementPlan.placements[0].modelId = live(swarm(state))[0].id; }, /PLACEMENT_PLAN_INVALID/);
  for (const key of ['triggerEventHash', 'respawnResolution', 'sourceDefinitionId', 'sourceInstanceId', 'stateHashBefore']) {
    invalidPlacement('caller_' + key, p => { p[key] = 'untrusted'; }, /SEMANTIC_PARAMETERS_REQUIRED/);
  }
  const partial = structuredClone(state); setSurvivors(partial, 5);
  const partialDomain = respawnDomain(runtime, partial);
  assert.ok(partialDomain);
  assert.throws(() => runtime.instantiate(partial, partialDomain, placement(partial, 2)), /SUPPLY_BRACKET_INCREASE/);
  assert.equal(runtime.instantiate(partial, partialDomain, placement(partial, 1)).action.sourceAction.unitLifecyclePlan.canonicalParameters.respawnResolution.currentModelsAfter, 6);
  rejected.push('two_cross_bracket_one_legal');
  const near = structuredClone(state); const enemy = near.pieces.find(row => row.id === 'enemy');
  const returned = parameters.placementPlan.placements[0];
  enemy.models.forEach((model, index) => { model.xInches = returned.xMilliInches / 1000 - 1.6 - index * 1.3; model.yInches = 10; });
  assert.throws(() => runtime.instantiate(near, respawnDomain(runtime, near), placement(near, 2)), /CANNOT_BE_SET_LEGALLY/);
  rejected.push('enemy_engagement');
  assert.deepEqual(state, original);
  return { rejected, noMutation: true, assumptions: 'declared Movement and casualties, actual frozen profiles and geometry' };
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'acceptance-card.zh-CN.md',
  contractVersion: 'T28-W3-07-Cocoon-Spawn-Larva-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const record = context.dataset.recordsByKey['tactical_cards:cocoon'];
    const source = record.payload.boosts.find(row => row.name === 'Spawn Larva');
    assert.equal(source.description, 'Spawn Larva <Active> <Movement Phase>: The active Friendly non-Unique Biological Unit with a Size Characteristic of 1 resolves the RESPAWN (2) effect.');
    const ref = await save('read.json', { source, sourceRecordHash: record.sourceRecordHash, payloadHash: record.payloadHash,
      ruleSource: context.dataset.recordsByKey['rules_sections:FuahgilWtc8nccVSp2Vv'].payloadHash, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const cases = [];
    for (const spec of specs) {
      const scene = await sceneFor(context, spec); const runtime = runtimeFor(context, scene.state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.59.0');
      assert.deepEqual(runtime.unitLifecycleBundle.definitionIds, [definitionId]);
      assert.equal(runtime.unitLifecycleBundle.routes[0].phase, 'movement');
      assert.equal(scene.state.officialRangedFamilySourceBundle, undefined);
      assert.equal(scene.state.board.widthInches, 54); assert.equal(scene.state.board.heightInches, 36);
      assert.equal(scene.state.board.terrain.length, 9);
      if (spec.id === 'before') await save('facts-controls.json', factsControls(runtime, scene.state));
      const tampered = structuredClone(scene.state);
      tampered.officialRespawnMorphDataBundle.eligibleUnitProfiles[0].hitPoints += 1;
      const { bundleHash, ...body } = tampered.officialRespawnMorphDataBundle;
      tampered.officialRespawnMorphDataBundle.bundleHash = hash(body);
      assert.throws(() => runtimeFor(context, tampered), /RESPAWN_SOURCE_MISMATCH/);
      cases.push({ id: spec.id, authorityRef: await registerScene(context, spec, scene) });
    }
    const ref = await save('compile.json', { cases, currentVersion: '3.59.0', sourceFactTamperingRejected: true });
    return { evidenceRef: ref, checkpointRef: cases[0].authorityRef };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec.id), branch.authority);
        const current = await checkpoint(branch);
        if (current.stateRevision === 0) await commitNext(branch, credentials);
        else if (spec.id === 'before' && current.stateRevision === 1) {
          const prior = await read(output + spec.id + '/checkpoint-r0.json');
          await commitNext(branch, credentials, { envelope: prior.envelope, stateRevision: 0 });
        }
        cases.push({ id: spec.id, revision: (await checkpoint(branch)).stateRevision });
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec.id), branch.authority);
        for (let count = 0; count < 4; count++) {
          const current = await checkpoint(branch);
          if (current.envelope.state.activeSideKey === 'player2') break;
          await commitNext(branch, credentials);
        }
        const current = await checkpoint(branch); const state = current.envelope.state;
        assert.equal(current.stateRevision, 3); assert.equal(state.activeSideKey, 'player2');
        assert.equal(state.selectedRosterActivationWindow, undefined);
        assert.equal(swarm(state).currentModels, spec.survivors + spec.returned);
        assert.equal(swarm(state).currentSupply, spec.survivors >= 7 ? 1 : 0);
        assert.equal(swarm(state).activatedPhases.movement, true);
        assert.equal(events(state).filter(row => row.type === 'models_respawned').length, 1);
        assert.equal(events(state).filter(row => row.type === 'tactical_card_exhausted').length, 1);
        assert.equal(state.unitLifecycleUseHistory.filter(row => row.definitionId === definitionId).length, 1);
        const nextMenu = await branch.native.room.legalSpace({ roomId: roomId(spec.id), seatToken: credentials.player2.seatToken });
        assert.equal(nextMenu.ok, true);
        assert.ok(nextMenu.legalSpace.parameterDomains.some(row => row.actionType === 'move' && row.pieceId === 'enemy'));
        cases.push({ id: spec.id, revision: 3, nextSide: 'player2', nextUnitMoveAvailable: true,
          returned: spec.returned, currentModels: swarm(state).currentModels, supply: swarm(state).currentSupply });
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        await branch.native.restoreDependencies(roomId(spec.id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(spec.id));
        const replayBundle = await branch.native.store.loadReplayBundle(roomId(spec.id));
        const receipts = replayBundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (let revision = 0; revision <= before.stateRevision; revision++) {
          const replay = branch.native.engine.replay({ initialEnvelope: replayBundle.initialEnvelope, journal: receipts.slice(0, revision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, (await read(output + spec.id + '/checkpoint-r' + revision + '.json')).envelope);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(spec.id)), before);
        cases.push({ id: spec.id, receipts: receipts.length, checkpoints: before.stateRevision + 1, allExact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ gate: 'cocoon-spawn-larva', status: result.status, failures: result.failures.length }));
