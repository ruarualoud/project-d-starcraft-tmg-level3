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
import { projectOfficialDeploymentSupplyV1 } from '../packages/rule-atoms/official-deployment-supply-projection-v1.mjs';
import { hasOfficialPhaseActivationAvailableV1 } from '../packages/rule-atoms/official-phase-activation-availability-v1.mjs';
import { createOfficialSupplyLossLedgerV1 } from '../packages/rule-atoms/official-supply-loss-ledger-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1, commitWave3RangedBatchV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'cocoon-ravager-morph/';
const directory = path.join(root, output);
const definitionId = 'card:cocoon/ravager-morph-any@1';
const spawnId = 'card:cocoon/spawn-larva-any@1';
const specs = [
  { id: 'before', recordKey: 'army_units:roach', survivors: 3, sourceIndex: 1, order: 'before' },
  { id: 'after', recordKey: 'army_units:corpser__roach_', survivors: 2, sourceIndex: 0, order: 'after' },
  { id: 'last', recordKey: 'army_units:vile__roach_', survivors: 1, sourceIndex: 0, order: 'before' },
];
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-cocoon-ravager-morph-' + id;
const releaseId = id => 'wave3-cocoon-ravager-morph-' + id + '-v1';
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n'); return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'tank-coordinated-strike'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-tank-coordinated-strike-source-projection-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
const actor = state => state.pieces.find(row => row.id === 'roach');
const created = state => state.pieces.find(row => row.isMorphed === true);
const live = piece => piece.models.filter(model => !model.isDestroyed && model.isOnField !== false);
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: state, definitionIds: [], includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true });
const morphDomain = (runtime, state) => runtime.enumerate(state).parameterDomains.find(row => row.definitionId === definitionId && row.pieceId === 'roach');
async function sceneFor(context, spec) {
  const base = (await read(parent + 'tank-coordinated-strike/source-projection/authority.json')).state;
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:zerg_swarm', tacticalCardRecordKeys: ['tactical_cards:cocoon', 'tactical_cards:accelerating_creep'], units: [
        { unitInstanceId: 'roach', recordKey: spec.recordKey, compositionKind: 'small',
          upgrades: spec.id === 'before' ? [{ upgradeName: 'Tunneling Claws' }] : [] },
        { unitInstanceId: 'swarm', recordKey: 'army_units:swarmling__zergling_', compositionKind: 'small', upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: [], units: [
        { unitInstanceId: 'enemy', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] }] },
  };
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    unitLifecycleDefinitionIds: [definitionId, spawnId] });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle', 'engagementScale',
    'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger', 'officialModelGapTransitPolicy',
    'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry'];
  let state = { ...Object.fromEntries(fields.filter(key => base[key] !== undefined).map(key => [key, structuredClone(base[key])])),
    ...setup.state, round: 1, phase: 'movement', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  const startingSupply = Number(context.dataset.recordsByKey['faction_cards:mission_hold_position'].payload.startingSupply);
  assert.equal(startingSupply, 6);
  for (const side of ['player1', 'player2']) state.players[side].supply = startingSupply;
  state.board.tokens = []; state.board.markers = []; state.board.effectMarkers = [];
  const positions = { roach: [10, 10], swarm: [25, 26], enemy: [18.5, 10] };
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: positions[piece.id][0] + index % 3 * (model.baseWidthInches + 0.2),
      yInches: positions[piece.id][1] + Math.floor(index / 3) * (model.baseDepthInches + 0.2) }));
  }
  const roach = actor(state);
  const hitPoints = state.officialCombatProfileBundle.profilesByRecordKey[spec.recordKey].hitPoints;
  const triangle = [[10, 10], [12.2, 10], [11.1, 11.9]];
  roach.models.forEach((model, index) => { model.xInches = triangle[index][0]; model.yInches = triangle[index][1]; });
  roach.models.forEach((model, index) => Object.assign(model, {
    isDestroyed: index >= spec.survivors, isOnField: index < spec.survivors,
    remainingWounds: index >= spec.survivors ? 0 : index === 0 ? hitPoints - 1 : hitPoints,
    damage: index >= spec.survivors ? hitPoints : index === 0 ? 1 : 0 }));
  roach.currentModels = spec.survivors;
  roach.damageMarker = 1;
  roach.destroyedModelIds = roach.models.filter(row => row.isDestroyed).map(row => row.id);
  roach.currentSupply = resolveOfficialCurrentSupplyValueV1({ unitCardSupplyDataBundle: state.officialUnitCardSupplyDataBundle,
    recordKey: spec.recordKey, currentModels: spec.survivors, isDestroyed: false, rulesOwnedCurrentModelCountRequested: true }).currentSupplyValue;
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, round: 1, phase: 'movement', declaredPriorCasualtiesAndDamage: true,
    declaredPositions: true, missionSupplySource: 'faction_cards:mission_hold_position', startingSupply,
    fullRosterSpend: false, budget: 2000, fullMatch: false, modelCalls: 0 };
}
function morphParameters(state, spec) {
  const model = actor(state).models[spec.sourceIndex];
  const profile = state.officialModelBaseGeometryDataBundle.profiles.find(row => row.recordKey === 'army_units:ravager');
  const separation = Math.round((model.baseWidthInches * 1000 + profile.baseWidthMilliInches) / 2);
  return { activeUnitId: 'roach', sourceModelId: model.id, paymentCardInstanceIds: [],
    coordinate: { xMilliInches: Math.round(model.xInches * 1000) + (spec.id === 'before' ? separation : -separation),
      yMilliInches: Math.round(model.yInches * 1000) } };
}
function moveParameters(state) {
  const models = live(actor(state)); const leading = models[0];
  return { leadingModelId: leading.id,
    path: [{ xMilliInches: Math.round(leading.xInches * 1000), yMilliInches: Math.round(leading.yInches * 1000) },
      { xMilliInches: Math.round(leading.xInches * 1000) + 1000, yMilliInches: Math.round(leading.yInches * 1000) }],
    placements: models.slice(1).map(model => ({ modelId: model.id, xMilliInches: Math.round(model.xInches * 1000) + 1000,
      yMilliInches: Math.round(model.yInches * 1000), rotationDegrees: 0, elevationId: 'ground', supportSurfaceIds: [] })) };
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
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec) {
    const context = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'area_ability_component' });
    const authority = await read(output + spec.id + '/authority.json'); const runtime = runtimeFor(context, authority.state);
    assert.deepEqual(runtime.descriptor, await read(output + spec.id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, spec.id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { spec, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.spec.id));
  await save(branch.spec.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function next(branch, credentials) {
  const before = await checkpoint(branch); const state = before.envelope.state;
  const moved = actor(state).activatedPhases.movement;
  const type = !created(state) && (branch.spec.order === 'before' || moved) ? 'resolve_unit_lifecycle_ability'
    : !moved ? 'move' : 'finish_activation';
  const domain = branch.runtime.enumerate(state).parameterDomains.find(row => row.pieceId === 'roach' && row.actionType === type);
  assert.ok(domain, JSON.stringify({ type, domains: branch.runtime.enumerate(state).parameterDomains.map(row => [row.actionType, row.pieceId]) }));
  const parameters = type === 'resolve_unit_lifecycle_ability' ? morphParameters(state, branch.spec) : type === 'move' ? moveParameters(state) : {};
  const query = type === 'resolve_unit_lifecycle_ability' ? branch.runtime.query(state, {
    queryKind: 'unit_lifecycle_placement_preview', pieceId: 'roach', parameters }) : null;
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.spec.id)), before);
  const committed = await branch.native.commit({ roomId: roomId(branch.spec.id), credential: credentials.player1,
    operationKey: 'step-' + before.stateRevision, select: row => row.domainId === domain.domainId, parameters: () => parameters });
  const after = await checkpoint(branch);
  if (query) {
    assert.deepEqual(committed.preview.core.action, query.result.action);
    assert.deepEqual(query.result.canonicalParameters, parameters);
    const unit = created(after.envelope.state); assert.ok(unit);
    assert.equal(unit.currentModels, 1); assert.equal(unit.currentSupply, 1);
    assert.equal(unit.models[0].remainingWounds, 9); assert.equal(unit.isSummoned, false);
    assert.deepEqual(unit.selectedUpgradeNames, []);
    assert.equal(actor(after.envelope.state).currentModels, branch.spec.survivors - 1);
    assert.equal(after.envelope.state.pieces.length, before.envelope.state.pieces.length + 1);
    assert.deepEqual(after.envelope.state.supplyLossLedger, state.supplyLossLedger);
    await save(branch.spec.id + '/morphed.json', { envelope: after.envelope, queryEqualsNative: true, queryReadOnly: true,
      resolution: query.result.action.sourceAction.unitLifecyclePlan.canonicalParameters.morphResolution });
  }
  return after;
}
function compileControls(context, runtime, state, spec) {
  const domain = morphDomain(runtime, state); assert.ok(domain);
  const parameters = morphParameters(state, spec); const rejected = [];
  for (const [name, mutate] of [
    ['wrong_phase', s => { s.phase = 'assault'; }],
    ['exhausted', s => { s.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:cocoon').readiness = 'exhausted'; }],
    ['passed', s => { s.players.player1.passedPhases.movement = true; }],
    ['no_initiative', s => { s.phaseFirstActorByRound = {}; }],
    ['enemy_owner', s => { actor(s).sideKey = 'player2'; }],
    ['card_forgery', s => { s.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:cocoon').sourceRecordHash = '0'.repeat(64); }],
    ['no_available_supply', s => { s.players.player1.supply = projectOfficialDeploymentSupplyV1(s, 'player1').committed; }],
  ]) {
    const bad = structuredClone(state); mutate(bad);
    assert.equal(!!morphDomain(runtime, bad), false, name); rejected.push(name);
  }
  assert.equal(runtime.enumerate(state).parameterDomains.some(row => row.definitionId === definitionId && row.pieceId === 'swarm'), false);
  rejected.push('non_roach');
  const testParameters = (name, change, pattern) => {
    const selected = structuredClone(parameters); change(selected);
    assert.throws(() => runtime.instantiate(state, domain, selected), pattern, name);
    assert.throws(() => runtime.query(state, { queryKind: 'unit_lifecycle_placement_preview', pieceId: 'roach', parameters: selected }), pattern, name);
    rejected.push(name);
  };
  testParameters('far_contact', p => { p.coordinate.yMilliInches += 14000; }, /PARENT_BASE_CONTACT_REQUIRED/);
  testParameters('outside_base', p => { p.coordinate.xMilliInches = 0; }, /GEOMETRY/);
  testParameters('overlap', p => { const model = actor(state).models[spec.sourceIndex]; p.coordinate.xMilliInches = Math.round(model.xInches * 1000); }, /GEOMETRY/);
  testParameters('bad_model', p => { p.sourceModelId = 'not-a-live-roach'; }, /MORPH_SOURCE_MODEL_INVALID/);
  for (const key of ['createdPieceId', 'morphResolution', 'sourceFeatureHash', 'placementPlan', 'triggerEventHash', 'stateHashBefore']) {
    testParameters('caller_' + key, p => { p[key] = 'untrusted'; }, /SEMANTIC_PARAMETERS_REQUIRED/);
  }
  const forged = structuredClone(state);
  forged.officialRespawnMorphDataBundle.currentMorphCarriers[0].createdUnitProfile.hitPoints = 90;
  const { bundleHash, ...body } = forged.officialRespawnMorphDataBundle;
  forged.officialRespawnMorphDataBundle.bundleHash = hash(body);
  assert.throws(() => runtimeFor(context, forged), /RESPAWN_SOURCE_MISMATCH/);
  rejected.push('rehash_data_forgery');
  return { rejected, sameQueryAndInstantiateRefusal: true, sourceUnitTypes: state.officialRespawnMorphDataBundle.currentMorphCarriers[0].sourceUnitProfiles.map(row => row.recordKey) };
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'acceptance-card.zh-CN.md',
  contractVersion: 'T28-W3-07-Cocoon-Ravager-Morph-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const record = context.dataset.recordsByKey['tactical_cards:cocoon'];
    const source = record.payload.boosts.find(row => row.name === 'Ravager Morph');
    assert.ok(source.description.includes('MORPH (Ravager) 1.'));
    const ref = await save('read.json', { source, sourceRecordHash: record.sourceRecordHash, payloadHash: record.payloadHash,
      ruleSource: context.dataset.recordsByKey['rules_sections:FuahgilWtc8nccVSp2Vv'].payloadHash, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const cases = [];
    for (const spec of specs) {
      const scene = await sceneFor(context, spec); const runtime = runtimeFor(context, scene.state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.61.0');
      assert.equal(runtime.unitLifecycleBundle.routeCount, 2);
      assert.deepEqual(runtime.unitLifecycleBundle.generatedUnitRecordKeys, ['army_units:ravager']);
      assert.equal(runtime.descriptor.sourceBundleHash, runtime.unitLifecycleBundle.bundleHash);
      assert.equal(runtime.descriptor.executableRuleAtomIds.includes('rule-atom:singleton:core-11-morph-available-supply:332943c395d8'), true);
      assert.ok(scene.state.officialCombatProfileBundle.profilesByRecordKey['army_units:ravager']);
      await save(spec.id + '/controls.json', compileControls(context, runtime, scene.state, spec));
      cases.push({ id: spec.id, authorityRef: await registerScene(context, spec, scene) });
    }
    const ref = await save('compile.json', { cases, version: '3.61.0' });
    return { evidenceRef: ref, checkpointRef: cases[0].authorityRef };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec.id), branch.authority);
        let current = await checkpoint(branch);
        while (!created(current.envelope.state) && current.stateRevision < 3) current = await next(branch, credentials);
        assert.ok(created(current.envelope.state));
        cases.push({ id: spec.id, revision: current.stateRevision });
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
        let current = await checkpoint(branch);
        for (let count = 0; count < 3 && current.envelope.state.activeSideKey === 'player1'; count++) current = await next(branch, credentials);
        const state = current.envelope.state; const unit = created(state); const source = actor(state);
        assert.equal(state.activeSideKey, 'player2'); assert.equal(state.selectedRosterActivationWindow, undefined);
        assert.equal(current.stateRevision, spec.id === 'last' ? 1 : 3);
        assert.equal(source.currentModels, spec.survivors - 1);
        assert.equal(source.currentSupply, spec.survivors === 3 ? 1 : 0);
        assert.equal(source.damageMarker, spec.id === 'before' ? 1 : 0);
        assert.equal(source.isDestroyed, spec.id === 'last');
        assert.equal(source.destroyedModelIds.includes(source.models[spec.sourceIndex].id), false, 'Morph removal must not fabricate a Destroyed-model return candidate');
        if (spec.id === 'before') assert.ok(source.selectedUpgradeNames.includes('Tunneling Claws'));
        assert.equal(state.unitLifecycleUseHistory.filter(row => row.definitionId === definitionId).length, 1);
        assert.equal(state.log.flatMap(row => row.events || []).filter(row => row.type === 'tactical_card_exhausted').length, 1);
        const menu = await branch.native.room.legalSpace({ roomId: roomId(spec.id), seatToken: credentials.player2.seatToken });
        assert.equal(menu.ok, true); assert.ok(menu.legalSpace.parameterDomains.some(row => row.actionType === 'move' && row.pieceId === 'enemy'));
        const locks = [];
        for (const phase of ['movement', 'assault', 'combat']) {
          const probe = structuredClone(state);
          probe.phase = phase; probe.activeSideKey = 'player1';
          probe.phaseFirstActorByRound['1:' + phase] = { round: 1, phase, chosenFirstActorSideKey: 'player1' };
          const generated = created(probe); generated.activatedPhases = { movement: false, assault: false, combat: false };
          assert.equal(branch.runtime.enumerate(probe).parameterDomains.some(row => row.pieceId === generated.id), false, phase);
          const isolated = { ...probe, pieces: [generated] };
          assert.equal(hasOfficialPhaseActivationAvailableV1(isolated, 'player1', phase), false);
          locks.push(phase);
        }
        const morphEvent = state.log.flatMap(row => row.events || []).find(row => row.type === 'model_morphed');
        assert.equal(morphEvent.enemyKillCredit, 0); assert.equal(morphEvent.sourceRemovalCause, 'morph');
        cases.push({ id: spec.id, revision: current.stateRevision, modelsAfter: source.currentModels,
          sourceSupply: source.currentSupply, createdSupply: unit.currentSupply, createdHP: unit.models[0].remainingWounds,
          nextSide: 'player2', threePhaseLock: locks, nativeNextMenu: true, enemyKillCredit: morphEvent.enemyKillCredit, missionScoringExecuted: false });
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
        const bundle = await branch.native.store.loadReplayBundle(roomId(spec.id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (let revision = 0; revision <= before.stateRevision; revision++) {
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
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
console.log(JSON.stringify({ gate: 'cocoon-ravager-morph', status: result.status, failures: result.failures.length }));

if (process.argv.includes('--post-controls')) {
  const post = await runProductBoundaryCheck({ directory: path.join(directory, 'post-controls'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'before/morphed.json',
    contractVersion: 'T28-W3-07-Cocoon-Morph-generated-unit-consumers-v1',
  }, steps: [
    { name: 'compile', repairRef, openProduct, check: async product => {
      const branch = await product.branch(specs[0]);
      try {
        const terminal = (await read(output + 'before/checkpoint-r3.json')).envelope.state;
        const cleaned = branch.runtime.lifecycle(terminal, { eventKind: 'cleanup_and_refresh' }).state;
        assert.equal(cleaned.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:cocoon').readiness, 'ready');
        assert.deepEqual(cleaned.unitLifecycleUseHistory, terminal.unitLifecycleUseHistory);
        const state = structuredClone(cleaned);
        state.round = 2; state.phase = 'movement'; state.activeSideKey = 'player1';
        for (const piece of state.pieces) piece.activatedPhases = { movement: false, assault: false, combat: false };
        for (const player of Object.values(state.players)) player.passedPhases = {};
        state.phaseFirstActorByRound['2:movement'] = { round: 2, phase: 'movement', chosenFirstActorSideKey: 'player1' };
        state.supplyLossLedger = createOfficialSupplyLossLedgerV1({ round: 2, rulesRuntimeHash: state.officialMissionRuntimeDescriptor.runtimeHash });
        assert.equal(!!morphDomain(branch.runtime, state), false, 'Once per Game survives the next round and card refresh');
        assert.equal(branch.runtime.enumerate(state).parameterDomains.some(row => row.actionType === 'move' && row.pieceId === created(state).id), true);
        state.phase = 'assault';
        state.phaseFirstActorByRound['2:assault'] = { round: 2, phase: 'assault', chosenFirstActorSideKey: 'player1' };
        const preview = branch.runtime.query(state, { queryKind: 'ranged_attack_preview', pieceId: created(state).id,
          weaponName: 'Plasma Discharge', parameters: { targetUnitId: 'enemy' } });
        assert.equal(preview.result.action.sourceAction.pieceId, created(state).id);
        assert.equal(created(state).includedInArmyListDuringArmyBuilding, false);
        assert.equal(created(state).includedInFinalScore, true);
        const source = branch.authority.state;
        const parameter = morphParameters(source, specs[0]);
        const near = structuredClone(source); const enemy = near.pieces.find(row => row.id === 'enemy');
        const newWidth = near.officialModelBaseGeometryDataBundle.profiles.find(row => row.recordKey === 'army_units:ravager').baseWidthMilliInches;
        enemy.models.forEach((model, index) => {
          model.xInches = parameter.coordinate.xMilliInches / 1000 + newWidth / 2000 + model.baseWidthInches / 2 + 1 + index * (model.baseWidthInches + 0.2);
          model.yInches = parameter.coordinate.yMilliInches / 1000;
        });
        assert.throws(() => branch.runtime.query(near, { queryKind: 'unit_lifecycle_placement_preview', pieceId: 'roach', parameters: morphParameters(near, specs[0]) }), /ENGAGEMENT|ENEMY_SEPARATION/);
        const ref = await registerScene(branch.context, { id: 'ranged' }, { state, sourceNativeCheckpoint: output + 'before/checkpoint-r3.json',
          declaredRound2AssaultWindow: true, clearedOrdinaryPhaseMarkers: true, retainedMorphOnceGameHistory: true,
          newUnitGeneratedByActualNative: true, fullMatch: false, modelCalls: 0 });
        const evidence = await save('post-compile.json', { authorityRef: ref, refreshReady: true, onceGameBlocksNextRound: true,
          sourceHistoryRetained: true, generatedUnitMoveAndRangedAvailableNextRound: true,
          exactEnemyOneInchRejected: true, declarationScope: 'next round window on real generated state; not Native round scheduler' });
        return { evidenceRef: evidence, checkpointRef: ref };
      } finally { branch.close(); }
    } },
    { name: 'consume', repairRef, openProduct, check: async product => {
      const branch = await product.branch({ id: 'ranged' });
      try {
        const credentials = await branch.native.create(roomId('ranged'), branch.authority);
        await checkpoint(branch);
        const nativeCommit = branch.native.commit;
        branch.native.commit = async args => { const committed = await nativeCommit(args); await checkpoint(branch); return committed; };
        const unit = created(branch.authority.state);
        const shot = await commitWave3RangedBatchV1({ directory: path.join(directory, 'ranged'), native: branch.native,
          runtime: branch.runtime, roomId: roomId('ranged'), credentials, attackerSideKey: 'player1',
          attackerPieceId: unit.id, targetPieceId: 'enemy', weaponName: 'Plasma Discharge', operationKey: 'generated-plasma',
          selectPoolParameters: domain => {
            const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
            const field = schema.required[0]; const parameter = schema[field] || schema.properties?.[field];
            return { [field]: parameter.items ? parameter.items.enum.slice(0, parameter.minItems || 0) : parameter.enum[0] };
          } });
        const current = await checkpoint(branch);
        assert.equal(created(current.envelope.state).id, unit.id);
        assert.equal(current.envelope.state.pieces.filter(row => row.isMorphed).length, 1);
        const ref = await save('generated-ranged.json', { sourceGeneratedPieceId: unit.id, revision: current.stateRevision,
          actualNativeWeapon: 'Plasma Discharge', damageEvent: shot.event, queryActionHash: hash(shot.query.result.action), modelCalls: 0 });
        return { evidenceRef: ref, checkpointRef: output + 'ranged/checkpoint-r' + current.stateRevision + '.json' };
      } finally { branch.close(); }
    } },
    { name: 'successor', repairRef, openProduct, check: async product => {
      const branch = await product.branch({ id: 'ranged' });
      try {
        const credentials = await branch.native.create(roomId('ranged'), branch.authority);
        let current = await checkpoint(branch);
        if (branch.runtime.enumerate(current.envelope.state).candidates.some(row => row.actionType === 'finish_ranged_attack_sequence')) {
          await branch.native.commit({ roomId: roomId('ranged'), credential: credentials.player1, operationKey: 'finish-generated-weapon-sequence',
            kind: 'finite', select: row => row.action.actionType === 'finish_ranged_attack_sequence' });
          current = await checkpoint(branch);
        }
        const domains = branch.runtime.enumerate(current.envelope.state).parameterDomains;
        const finish = domains.find(row => row.actionType === 'finish_activation' && row.pieceId === created(current.envelope.state).id);
        assert.ok(finish);
        await branch.native.commit({ roomId: roomId('ranged'), credential: credentials.player1, operationKey: 'finish-generated-activation',
          select: row => row.domainId === finish.domainId, parameters: () => ({}) });
        const after = await checkpoint(branch);
        const expectedSide = hasOfficialPhaseActivationAvailableV1(after.envelope.state, 'player2', 'assault') ? 'player2' : 'player1';
        assert.equal(after.envelope.state.activeSideKey, expectedSide);
        assert.equal(after.envelope.state.selectedRosterActivationWindow, undefined);
        const ref = await save('generated-successor.json', { revision: after.stateRevision, nextSide: expectedSide, originalGeneratedUnitActivated: true });
        return { evidenceRef: ref, checkpointRef: output + 'ranged/checkpoint-r' + after.stateRevision + '.json' };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const branch = await product.branch({ id: 'ranged' });
      try {
        await branch.native.restoreDependencies(roomId('ranged'), branch.authority);
        const before = await branch.native.store.loadRoom(roomId('ranged'));
        const bundle = await branch.native.store.loadReplayBundle(roomId('ranged'));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (let revision = 0; revision <= before.stateRevision; revision++) {
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, (await read(output + 'ranged/checkpoint-r' + revision + '.json')).envelope);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId('ranged')), before);
        const ref = await save('generated-cold.json', { receipts: receipts.length, checkpoints: before.stateRevision + 1, allExact: true });
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { branch.close(); }
    } },
  ] });
  console.log(JSON.stringify({ gate: 'cocoon-morph-post-controls', status: post.status, failures: post.failures.length }));
}

if (process.argv.includes('--compatibility')) {
  const old = await runProductBoundaryCheck({ directory: path.join(directory, 'compatibility'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'cold-recovery.json',
    contractVersion: 'T28-W3-07-Morph-legacy-Spawn-and-Rapid-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: async () => ({}), check: async () => {
    const cases = [];
    for (const family of ['cocoon-spawn-larva', 'rapid-ingress-producer']) {
      const product = registry(path.join(root, parent, family));
      try {
        for (const id of ['before', 'after']) {
          const spawn = family === 'cocoon-spawn-larva';
          const prefix = parent + family + '/' + id + '/';
          const authority = await read(prefix + (spawn ? 'current-factory/' : '') + 'authority.json');
          const release = spawn ? 'wave3-cocoon-spawn-larva-' + id + '-v1-current'
            : 'wave3-u83-c84-r50-rapid-ingress-producer-' + id + '-v1';
          const context = await product.resolver.resolve({ releaseId: release, purpose: spawn ? 'area_ability_component' : 'ability_component' });
          const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state,
            definitionIds: spawn ? [] : ['unit:immortal/for-the-ancients-assault-phase@1'],
            ...(spawn ? {} : { weaponDefinitionIds: ['unit:immortal/left-photon-disruptor-assault-phase@1', 'unit:immortal/right-photon-disruptor-assault-phase@1'],
              includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true, includePointDefenseChoices: true }) });
          assert.deepEqual(runtime.descriptor, await read(prefix + (spawn ? 'current-factory/' : '') + 'runtime.json'));
          const native = openWave3EngineeringRoomV1({ directory: path.join(root, prefix), filename: 'room.sqlite',
            rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
          try {
            const key = spawn ? 'wave2-cocoon-spawn-larva-' + id : 'wave3-rapid-ingress-producer-' + id;
            const before = await native.store.loadRoom(key);
            await native.restoreDependencies(key, authority);
            const bundle = await native.store.loadReplayBundle(key);
            const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
            const checkpoints = (await fs.readdir(path.join(root, prefix))).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
            for (const file of checkpoints) {
              const expected = (await read(prefix + file)).envelope;
              const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
              assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
            }
            assert.deepEqual(await native.store.loadRoom(key), before);
            cases.push({ family, id, receipts: receipts.length, checkpoints: checkpoints.length,
              originalDescriptorExact: true, allEnvelopesExact: true, originalRoomUnchanged: true });
          } finally { native.close(); }
        }
      } finally { product.close(); }
    }
    const ref = await save('legacy-compatibility.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ gate: 'cocoon-morph-compatibility', status: old.status, failures: old.failures.length }));
}
