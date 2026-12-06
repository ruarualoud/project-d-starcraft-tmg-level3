import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialSupplyPoolDataBundleV1 } from '../packages/source-data/official-supply-pool-data-bundle-v1.mjs';
import { resolveOfficialRoundOneSupplyPoolV1 } from '../packages/rule-atoms/official-supply-pool-rules-kernel-v1.mjs';
import { projectOfficialDeploymentSupplyV1 } from '../packages/rule-atoms/official-deployment-supply-projection-v1.mjs';
import { OFFICIAL_PHYSICAL_GAP_TRANSIT_POLICY_V13 } from '../packages/rule-atoms/official-model-gap-transit-policy-v13.mjs';
import { createOfficialArmyBuilderQueryPortV1 } from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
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
const output = parent + 'ravager-burrow-ambush/';
const directory = path.join(root, output);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const definitionId = 'unit:ravager/burrow-ambush-movement-phase@1';
const definitionIds = ['unit:ravager/squadron-any-phase@1'];
const reactionIds = ['card:twilight_council/veil-of-shadows-any@1'];
const ids = ['small', 'large'];
const roomId = id => 'wave2-ravager-burrow-ambush-' + id;
const releaseId = id => 'wave3-u83-c84-r50-ravager-burrow-ambush-' + id + '-v1';
const actor = state => state.pieces.find(piece => piece.id === 'ravagers');
const enemy = state => state.pieces.find(piece => piece.id === 'stalkers');
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
async function saved(name) {
  try { return await read(output + name); }
  catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'ravager-movement-ranged'));
  try {
    return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-ravager-large-light-v1', purpose: 'ability_component' });
  } finally { product.close(); }
}
function candidatesFor(id, purchase = true) {
  return {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:zerg_swarm', tacticalCardRecordKeys: ['tactical_cards:accelerating_creep'],
      units: [{ unitInstanceId: 'ravagers', recordKey: 'army_units:ravager', compositionKind: id,
        upgrades: purchase ? [{ upgradeName: 'Burrow Ambush' }] : [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: ['tactical_cards:twilight_council'],
      units: [{ unitInstanceId: 'stalkers', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] },
  };
}
async function sceneFor(context, id, purchase = true) {
  const legacy = await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json');
  const candidatesBySide = candidatesFor(id, purchase);
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: legacy.state.officialRosterDisclosureDataBundle, includeShieldedLifecycle: true,
    characteristicDefinitionIds: definitionIds, relocationDefinitionIds: [definitionId], reactionDefinitionIds: reactionIds });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'officialMissionDeploymentDraftDataBundle', 'officialMissionDeploymentDraft', 'officialMissionDeploymentDraftBinding',
    'selectedDeployment', 'selectedMission', 'armyBuildingEngagementScale',
    'officialStatusStayInPlayDataBundle', 'officialMissionRuntimeDescriptor', 'supplyLossLedger'];
  let state = { ...Object.fromEntries(fields.map(key => [key, structuredClone(legacy.state[key])])), ...setup.state,
    round: 1, phase: 'movement', engagementScale: 'Standard',
    activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    officialModelGapTransitPolicy: structuredClone(OFFICIAL_PHYSICAL_GAP_TRANSIT_POLICY_V13),
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  // Keep the complete frozen board and its matching agreements. Removing only
  // terrain leaves dangling access points; an ad-hoc empty board also omits the
  // ordinary movement contract. These declared paths use clear frozen ground.
  state.board = structuredClone(legacy.state.board);
  const target = enemy(state);
  target.isOnField = true; target.isInReserves = false;
  target.models.forEach(model => Object.assign(model, { isOnField: true, xInches: 40, yInches: 4 }));
  const legacyDataset = await read('build/ticket-28-wave3-release-context-20261112-v1/legacy-dataset.json');
  const supplyData = createOfficialSupplyPoolDataBundleV1({ dataset: legacyDataset, gameplayDataBundle: legacy.state.officialGameplayDataBundle });
  const supply = resolveOfficialRoundOneSupplyPoolV1({ supplyPoolDataBundle: supplyData,
    unitCardSupplyDataBundle: state.officialUnitCardSupplyDataBundle, round: 1,
    playerSideKeys: ['player1', 'player2'], rulesOwnedSupplyPoolRequested: true });
  for (const sideKey of ['player1', 'player2']) state.players[sideKey].supply = supply.supplyPoolBySide[sideKey];
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, supply, candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide };
}
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state, definitionIds });
function parameters(state, x = 12000, y = 26000) {
  return { leadingModelId: actor(state).models[0].id,
    entrySegmentId: state.officialDeploymentGeometryBinding.entryEdgesByPlayer.player1.segments[0].segmentId,
    placements: actor(state).models.map((model, index) => ({ modelId: model.id,
      xMilliInches: x, yMilliInches: y - index * 3750, elevation: 'ground', supportTerrainIds: [], rotationDegrees: 0 })) };
}
function query(runtime, state, input = parameters(state)) {
  return runtime.query(state, { queryKind: 'relocation_preview', pieceId: 'ravagers', definitionId, parameters: input });
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const repaired = await saved(id + '/repaired-r2/authority.json');
    const prefix = repaired ? id + '/repaired-r2' : id;
    const authority = repaired || await read(output + id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: 'ability_component' });
    const runtime = runtimeFor(context, structuredClone(authority.state));
    assert.deepEqual(runtime.descriptor, await read(output + prefix + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, prefix), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, prefix, close: () => native.close() };
  } };
}
async function checkpoint(branch, id) {
  const current = await branch.native.store.loadRoom(roomId(id));
  await save(branch.prefix + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}

async function deployAndVerify(branch, id) {
  const credentials = await branch.native.create(roomId(id), branch.authority);
  const before = await checkpoint(branch, id);
  const incomplete = parameters(before.envelope.state);
  incomplete.placements = incomplete.placements.slice(1);
  assert.throws(() => query(branch.runtime, before.envelope.state, incomplete));
  const preview = query(branch.runtime, before.envelope.state);
  assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
  const applied = await branch.native.commit({ roomId: roomId(id), credential: credentials.player1, operationKey: 'burrow-ambush',
    select: row => row.definitionId === definitionId, parameters: () => parameters(before.envelope.state) });
  assert.deepEqual(applied.preview.core.action, preview.result.action);
  const current = await checkpoint(branch, id);
  const state = current.envelope.state;
  assert.equal(actor(state).isInReserves, false); assert.equal(actor(state).isOnField, true);
  assert.equal(actor(state).activatedPhases.movement, true); assert.equal(state.activeSideKey, 'player2');
  assert.equal(state.selectedRosterActivationWindow, undefined); assert.equal(state.pendingOfficialReactionWindow, undefined);
  assert.deepEqual(state.cardResources, before.envelope.state.cardResources);
  assert.equal(state.relocationAbilityHistory.length, 1);
  assert.equal(state.activeAbilityUseHistory?.length || 0, 0);
  assert.equal(branch.runtime.enumerate(state).parameterDomains.some(row => row.definitionId === definitionId), false);
  const supply = projectOfficialDeploymentSupplyV1(state, 'player1');
  assert.equal(supply.committed, id === 'large' ? 2 : 1); assert.equal(supply.available, id === 'large' ? 4 : 5);
  const event = state.log.flatMap(row => row.events || []).find(row => row.type === 'relocation_ability_resolved');
  assert.equal(event.deploymentResolved, true);
  const value = { id, revision: current.stateRevision, supply, event, queryEqualsNative: true,
    purchasePaidInRosterOnly: true, cardsUnchanged: true, nextSide: state.activeSideKey,
    models: actor(state).models.map(model => ({ id: model.id, xInches: model.xInches, yInches: model.yInches })) };
  await save(branch.prefix + '/consume.json', value);
  return value;
}

async function rebuildAffectedFixture(product, branch, id) {
  const source = branch.authority.state;
  const dangling = (source.board.accessPoints || []).some(point => !source.board.terrain.some(terrain => terrain.id === point.terrainId));
  if (!dangling) return branch;
  const context = branch.context;
  const scene = await sceneFor(context, id);
  assert.deepEqual(scene.state.board, (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.board);
  const runtime = runtimeFor(context, scene.state);
  const prefix = id + '/repaired-r2';
  const descriptorRef = await save(prefix + '/runtime.json', runtime.descriptor);
  const m = context.manifest;
  const newReleaseId = releaseId(id) + '-fixture-r2';
  product.resolver.register(createOfficialReleaseManifestV2({ releaseId: newReleaseId, dataset: context.dataset, snapshot: context.snapshot,
    sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
    sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
    components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: '3.26.0',
      integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
  const resolved = await product.resolver.resolve({ releaseId: newReleaseId, purpose: 'ability_component' });
  await save(prefix + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state: scene.state,
    scenario: { ...branch.authority.conditionalEngineeringScenario, fixtureRepairRef: output + 'frozen-board-fixture-repair.json',
      emptyTerrainDeclared: false, frozenTerrainRetained: true,
      replacedFixtureOnly: true, originalFixtureRetained: true, missionSupplyResolution: scene.supply } }));
  const repaired = await product.branch(id);
  try { await deployAndVerify(repaired, id); }
  catch (error) { repaired.close(); throw error; }
  branch.close();
  return repaired;
}

await fs.mkdir(directory, { recursive: true });
if (process.argv.includes('--capture-source-gap')) {
  const context = await sourceProduct();
  await assert.rejects(() => sceneFor(context, 'small'), /RELOCATION_COMPONENT_SOURCE_UNSUPPORTED/);
  await save('source-gap-red.json', { actualRosterFactoryInvoked: true, sourceDefinitionId: definitionId,
    sourceCompiler: 'createOfficialRelocationFamilySourceBundleV2', rejectedAsUnsupported: true, modelCalls: 0 });
  console.log('current release Burrow Ambush source admission gap captured');
} else if (process.argv.includes('--inspect-successor')) {
  const product = await openProduct();
  const branch = await product.branch('small');
  try {
    const current = await branch.native.store.loadRoom(roomId('small'));
    const menu = branch.runtime.enumerate(current.envelope.state);
    const spatial = branch.runtime.spatial.enumerate(current.envelope.state, { includeDisabled: true });
    await save('successor-diagnostic.json', { revision: current.stateRevision, menu, spatial });
    console.log(JSON.stringify(spatial.candidates));
  } finally { branch.close(); product.close(); }
} else {
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'source-gap-red.json',
  contractVersion: 'T28-W3-07-ravager-reserve-place-and-end-activation-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    assert.equal((await read(output + 'source-gap-red.json')).actualRosterFactoryInvoked, true);
    const legacy = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state;
    const mission = context.dataset.recordsByKey[legacy.selectedMission.profile.recordKey];
    const deployment = context.dataset.recordsByKey[legacy.selectedDeployment.profile.recordKey];
    const normalize = value => String(value).replace(/\s+/gu, ' ').trim();
    assert.equal(Number(mission.payload.startingSupply), legacy.selectedMission.profile.startingSupply);
    assert.equal(Number.parseInt(mission.payload.extraSupply, 10), legacy.selectedMission.profile.supplyEscalationPerRound);
    assert.equal(Number(mission.payload.gameLength), legacy.selectedMission.profile.gameLengthRounds);
    for (const [field, oldField] of [['missionParams', 'missionParameters'], ['scoringConditions', 'scoringConditions'],
      ['additionalConditions', 'additionalConditions']]) assert.equal(normalize(mission.payload[field]), normalize(legacy.selectedMission.profile[oldField]));
    assert.equal(deployment.payloadHash, legacy.selectedDeployment.profile.payloadHash);
    const port = createOfficialArmyBuilderQueryPortV1({ unitCompositionUpgradeDataBundle: context.resources.armyBuilder, releaseContext: context });
    for (const id of ids) for (const candidate of Object.values(candidatesFor(id))) {
      const verdict = port.evaluateRosterCandidate(candidate); assert.equal(verdict.status, 'legal', JSON.stringify(verdict));
    }
    const ref = await save('read.json', { source: context.dataset.recordsByKey['army_units:ravager'].payload.upgrades.find(row => row.name === 'Burrow Ambush'),
      missionFactComparison: { currentPayloadHash: mission.payloadHash, previousPayloadHash: legacy.selectedMission.profile.payloadHash,
        substantiveFieldsEqual: true, timestampAndTextFormattingDiffer: true },
      deploymentPayloadExact: true, previousReference: 'build/ticket-28-wave3-release-context-20261112-v1/native-authority.json',
      scope: 'Standard_Hold_Position_Gauntlet_unchanged_geometry_and_starting_Supply_only', fullWave3MissionUpgrade: false });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', openProduct: sourceProduct, check: async context => {
    const cases = [];
    for (const id of ids) {
      const prior = await saved(id + '/compiled.json'); if (prior) { cases.push(prior); continue; }
      const scene = await sceneFor(context, id);
      const runtime = runtimeFor(context, scene.state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.26.0');
      const domain = runtime.enumerate(scene.state).parameterDomains.find(row => row.definitionId === definitionId);
      assert.ok(domain);
      assert.equal(domain.sourceDomain.constraints.coherencyRangeMilliInches, 4000);
      assert.equal(domain.sourceDomain.constraints.maxDistanceMilliInches, 18000);
      assert.equal(domain.sourceDomain.constraints.minimumEnemyGapMilliInchesExclusive, 10000);
      assert.equal(domain.sourceDomain.parameterSchema.required.includes('paymentCardInstanceIds'), false);
      const preview = query(runtime, scene.state);
      assert.equal(preview.result.action.sourceAction.definitionId, definitionId);
      assert.throws(() => query(runtime, scene.state, parameters(scene.state, 12000, 19000)), /RELOCATION_EDGE_DISTANCE_EXCEEDED/);
      assert.throws(() => query(runtime, scene.state, parameters(scene.state, 53000, 26000)), /RELOCATION_ENTRY_SEGMENT_EXCEEDED/);
      const nearEnemy = structuredClone(scene.state);
      enemy(nearEnemy).models[0].xInches = 28; enemy(nearEnemy).models[0].yInches = 26;
      const radiusSum = (actor(nearEnemy).models[0].baseWidthInches + enemy(nearEnemy).models[0].baseWidthInches) * 500;
      assert.throws(() => query(runtime, nearEnemy, parameters(nearEnemy, 28000 + Math.floor(radiusSum) + 10000)), /RELOCATION_ENEMY_GAP_REQUIRED/);
      assert.ok(query(runtime, nearEnemy, parameters(nearEnemy, 28000 + Math.ceil(radiusSum) + 10020)));
      const noSupply = structuredClone(scene.state); noSupply.players.player1.supply = 0;
      assert.equal(runtime.enumerate(noSupply).parameterDomains.some(row => row.definitionId === definitionId), false);
      const wrongPhase = structuredClone(scene.state); wrongPhase.phase = 'assault';
      assert.equal(runtime.enumerate(wrongPhase).parameterDomains.some(row => row.definitionId === definitionId), false);
      const noUpgrade = await sceneFor(context, id, false);
      assert.equal(runtimeFor(context, noUpgrade.state).enumerate(noUpgrade.state).parameterDomains.some(row => row.definitionId === definitionId), false);
      const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
      const product = registry();
      try {
        const m = context.manifest;
        product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset, snapshot: context.snapshot,
          sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
          sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
          components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: '3.26.0',
            integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
        const resolved = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'ability_component' });
        await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state: scene.state,
          scenario: { budget: 2000, fullRosterSpend: false, round: 1, phase: 'movement', fullMatch: false,
            existingEnemyDeploymentDeclared: true, frozenTerrainRetained: true, missionSupplyResolution: scene.supply,
            candidatesBySide: scene.candidatesBySide, actualBuilderAudits: scene.audits,
            geometryReference: 'build/ticket-28-wave3-release-context-20261112-v1/native-authority.json' } }));
      } finally { product.close(); }
      const value = { id, supply: projectOfficialDeploymentSupplyV1(scene.state, 'player1', 'ravagers'),
        queryRef: await save(id + '/query.json', preview), sourceIRRegistered: true };
      await save(id + '/compiled.json', value); cases.push(value);
    }
    const ref = await save('compile.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const prior = await saved(id + '/consume.json'); if (prior) { cases.push(prior); continue; }
      const branch = await product.branch(id);
      try {
        cases.push(await deployAndVerify(branch, id));
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef: output + 'frozen-board-fixture-repair.json', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const prior = await saved(id + '/successor.json'); if (prior) { cases.push(prior); continue; }
      let branch = await product.branch(id);
      try {
        branch = await rebuildAffectedFixture(product, branch, id);
        const credentials = await branch.native.create(roomId(id), branch.authority);
        const current = await checkpoint(branch, id);
        assert.ok(branch.runtime.enumerate(current.envelope.state).parameterDomains.some(row => row.actionType === 'move' && row.pieceId === 'stalkers'));
        assert.equal(branch.runtime.enumerate(current.envelope.state, { sideKey: 'player1' }).parameterDomains.some(row => row.pieceId === 'ravagers'), false);
        const modelId = enemy(current.envelope.state).models[0].id;
        await branch.native.commit({ roomId: roomId(id), credential: credentials.player2, operationKey: 'opponent-move',
          select: row => row.actionType === 'move' && row.pieceId === 'stalkers', parameters: () => ({ leadingModelId: modelId,
            path: [{ xMilliInches: 40000, yMilliInches: 5000, elevation: 'ground', supportTerrainIds: [] }], placements: [] }) });
        await checkpoint(branch, id);
        await branch.native.commit({ roomId: roomId(id), credential: credentials.player2, operationKey: 'opponent-finish',
          select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
        const after = await checkpoint(branch, id);
        assert.equal(enemy(after.envelope.state).activatedPhases.movement, true);
        assert.equal(after.envelope.state.relocationAbilityHistory.length, 1);
        const value = { id, revision: after.stateRevision, opponentMovedAndFinished: true, deploymentNotReexecuted: true,
          qualifiedAuthorityRef: output + branch.prefix + '/authority.json', qualifiedConsumeRef: output + branch.prefix + '/consume.json' };
        await save(id + '/successor.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        await branch.native.restoreDependencies(roomId(id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(id));
        const bundle = await branch.native.store.loadReplayBundle(roomId(id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const files = (await fs.readdir(path.join(directory, branch.prefix))).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
        for (const file of files) {
          const expected = (await read(output + branch.prefix + '/' + file)).envelope;
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
        cases.push({ id, artifactPrefix: output + branch.prefix, receipts: receipts.length, checkpoints: files.length, replayExact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;

if (result.status === 'passed' && process.argv.includes('--legacy-control')) {
  const legacySpecs = [
    ...['blink-lost', 'void-engage', 'blink-large-after'].map(id => ({ source: 'place-heal/' + id,
      roomId: 'wave3-place-heal-' + id, options: { definitionIds: [] } })),
    { source: 'ravager-movement-ranged/move-large', roomId: 'wave2-ravager-move-large',
      options: { definitionIds, weaponDefinitionIds: ['unit:ravager/plasma-discharge-assault-phase@1'],
        includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true } },
  ];
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'source-gap-red.json',
    contractVersion: 'T28-W3-07-reserve-place-source-legacy-v1',
  }, steps: [{ name: 'coldRecovery', openProduct: async () => ({}), check: async () => {
    const cases = [];
    for (const spec of legacySpecs) {
      const sourceDirectory = path.join(root, parent, spec.source);
      await fs.access(path.join(sourceDirectory, 'room.sqlite'));
      const sourceBase = parent + spec.source;
      const authority = await read(sourceBase + '/authority.json');
      const product = registry(path.dirname(sourceDirectory));
      let native;
      try {
        const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: 'ability_component' });
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
          spatialState: structuredClone(authority.state), ...spec.options });
        assert.deepEqual(runtime.descriptor, await read(sourceBase + '/runtime.json'));
        native = openWave3EngineeringRoomV1({ directory: sourceDirectory, filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        await native.restoreDependencies(spec.roomId, authority);
        const before = await native.store.loadRoom(spec.roomId);
        const bundle = await native.store.loadReplayBundle(spec.roomId);
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const files = (await fs.readdir(sourceDirectory)).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
        assert.ok(files.length > 0);
        for (const file of files) {
          const expected = (await read(sourceBase + '/' + file)).envelope;
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope,
            journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(await native.store.loadRoom(spec.roomId), before);
        cases.push({ source: spec.source, receipts: receipts.length, checkpoints: files.length,
          descriptorExact: true, replayExact: true, currentUnchanged: true });
      } finally { native?.close(); product.close(); }
    }
    const ref = await save('legacy-control.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ legacyStatus: legacy.status }));
  if (legacy.status !== 'passed') process.exitCode = 1;
}
}
