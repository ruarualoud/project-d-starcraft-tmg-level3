import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2, refreshOfficialReleaseRosterDerivedStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { synchronizeOfficialEffectiveHitPointWoundsV1 } from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { createOfficialRoundSupplyStateV1 } from '../packages/rule-atoms/official-round-supply-state-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'void-seeker-personal-transport/';
const directory = path.join(root, output);
const sourceRef = 'content/source-releases/wave3-20261116-deep-tunnel-geometry-release-v2.json';
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const ids = ['single', 'shade', 'area'];
const passiveId = 'unit:zeratul/one-with-the-shadows-any-phase@1';
const voidId = 'unit:zeratul/void-prison-movement-phase@1';
const roomId = id => 'wave2-personal-transport-' + id;
const releaseId = id => 'wave3-personal-transport-' + id + '-v1';
const piece = (state, id) => state.pieces.find(row => row.id === id);
const actorId = id => id === 'single' ? 'stalker1' : id === 'shade' ? 'watchers1' : 'zeratul1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
  definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds });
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
  const manifest = await read(sourceRef); product.resolver.register(manifest);
  return { ...product, context: await product.resolver.resolve({ releaseId: manifest.releaseId, purpose: 'area_ability_component' }) };
}
async function makeScene(context, id) {
  const prior = (await read(parent + 'void-seeker-anakh-hidden/seed-current/checkpoint-r0.json')).envelope.state;
  const legacy = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state;
  const tokenFrame = (await read(parent + 'zeratul-void-prison/source/authority.json')).state;
  const units = [
    { unitInstanceId: 'zeratul1', recordKey: 'army_units:zeratul', compositionKind: 'small', upgrades: [] },
    { unitInstanceId: 'stalker1', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] },
    { unitInstanceId: 'watchers1', recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
  ];
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
      tacticalCardRecordKeys: ['tactical_cards:void_seeker', 'tactical_cards:robotics_facility', 'tactical_cards:gateway'], units },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
      tacticalCardRecordKeys: ['tactical_cards:robotics_facility'],
      units: [{ unitInstanceId: 'stalker2', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] },
  };
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide, canonicalResourceTypes: true,
    characteristicDefinitionIds: [passiveId, voidId], includeCharacteristicConsumers: true,
    includePersonalTransport: true, includePsionicTransfer: id === 'shade',
    legacyDisclosurePolicy: legacy.officialRosterDisclosureDataBundle });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialStatusStayInPlayDataBundle'];
  const state = { ...Object.fromEntries(fields.map(key => [key, structuredClone(prior[key])])), ...roster.state,
    round: 1, phase: 'movement', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  for (const field of ['officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry']) {
    state[field] = structuredClone(tokenFrame[field]);
  }
  for (const unit of state.pieces) {
    unit.isOnField = unit.id === actorId(id) || unit.id === 'stalker2'; unit.isInReserves = !unit.isOnField;
    unit.models.forEach((model, index) => {
      model.isOnField = unit.isOnField;
      if (unit.isOnField) Object.assign(model, { xInches: unit.id === 'stalker2' ? 8 : 43 + (index % 2) * 1.8,
        yInches: unit.id === 'stalker2' ? 26 : 12 + Math.floor(index / 2) * 1.8 });
    });
  }
  // Declared damaged engineering input. The shared profile updater owns wounds.
  if (id === 'single') {
    piece(state, actorId(id)).damageMarker = 2;
    synchronizeOfficialEffectiveHitPointWoundsV1(state, piece(state, actorId(id)), { includeUnmodifiedProfiles: true });
  }
  const gameplay = legacy.officialCurrentProductGameplayDataBundle;
  const profile = gameplay.missionScoringProfile;
  const currentMission = context.dataset.recordsByKey[profile.recordKey].payload;
  assert.equal(Number(currentMission.startingSupply), profile.startingSupply);
  assert.equal(currentMission.extraSupply, profile.extraSupplyPerRound + ' per round');
  assert.equal(Number(currentMission.gameLength), profile.gameLengthRounds);
  const next = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  next.officialRoundSupplyState = createOfficialRoundSupplyStateV1({ state: next, gameplayDataBundle: gameplay,
    rulesRuntimeHash: runtimeFor(context, next).descriptor.runtimeHash });
  return next;
}
async function registerScene(context, id, state) {
  const runtime = runtimeFor(context, state);
  const ref = await save(id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const manifest = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef,
      snapshotRef: manifest.source.snapshotRef, sourceRevisionRef: manifest.source.sourceRevisionRef,
      referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const current = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: current, state, scenario: {
      budget: 2000, fullRosterSpend: false, fullMatch: false, phaseAndPositionsDeclared: true, declaredDamage: id === 'single' ? 2 : 0,
      nativePhaseTransitions: 0, missionIntegrationScope: 'declared_unchanged_Hold_Position_supply_only_not_full_Wave3_mission_integration',
      modelCalls: 0 } }));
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
    return { id, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current.envelope;
}
async function invoke(branch, credentials, key, select, choose) {
  const beforeRef = branch.id + '/' + key + '-before.json';
  let before;
  try { before = (await read(output + beforeRef)).envelope; }
  catch (error) { if (error.code !== 'ENOENT') throw error; before = await checkpoint(branch); await save(beforeRef, { envelope: before }); }
  const domain = branch.runtime.enumerate(before.state).parameterDomains.find(select);
  assert(domain, 'actual semantic choice missing for ' + key);
  const parameters = choose(domain, before.state);
  const prior = await branch.native.store.loadRoom(roomId(branch.id));
  const action = branch.runtime.instantiate(before.state, domain, parameters).action;
  if (key === 'transport') {
    const options = branch.runtime.query(before.state, { queryKind: 'personal_transport_options', pieceId: actorId(branch.id) });
    assert.deepEqual(options.result.parameterDomains.find(row => row.domainId === domain.domainId), domain);
    const preview = branch.runtime.query(before.state, { queryKind: 'personal_transport_preview', pieceId: actorId(branch.id), parameters });
    assert.deepEqual(preview.result.action, action);
    await save(branch.id + '/query.json', { options, preview });
    const invalid = structuredClone(parameters); invalid.deployment.path[0].yMilliInches = -1000;
    assert.throws(() => branch.runtime.instantiate(before.state, domain, invalid), /SELECTED_SPATIAL_|DEPLOY_|MODEL_BASE_/);
    assert.throws(() => branch.runtime.instantiate(before.state, { ...domain, abilityName: 'forged' }, parameters), /DOMAIN_STALE/);
    assert.throws(() => branch.runtime.apply(before.state, { ...action, sourceActionHash: '0'.repeat(64) }), /COMPONENT_ACTION_INVALID/);
  }
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), prior, 'read/preview/rejection wrote Room');
  const committed = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[before.state.activeSideKey],
    operationKey: key, select, parameters: () => parameters });
  assert.deepEqual(committed.preview.core.action, action);
  const current = await checkpoint(branch);
  const revision = committed.preview.core.expectedStateRevision + 1;
  return current.stateRevision === revision ? current : (await read(output + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
}
function deployParameters(domain, state) {
  const deploy = domain.sourceDomain.deploymentDomain;
  const unit = piece(state, domain.pieceId);
  const lead = unit.models.find(row => !row.isDestroyed);
  const radius = Math.round(lead.baseWidthInches * 1000) / 2;
  const endY = Math.floor(36000 + radius - deploy.constraints.maxDistanceMilliInches + 100);
  const spacing = Math.ceil(lead.baseWidthInches * 1000) + 100;
  const positions = unit.models.filter(row => !row.isDestroyed).map((model, index) => ({ modelId: model.id,
    xMilliInches: 20000 + (index % 2) * spacing, yMilliInches: endY - Math.floor(index / 2) * spacing,
    elevation: 'ground', supportTerrainIds: [] }));
  return { deployment: { leadingModelId: lead.id, entrySegmentId: 'red-entry-1', entryAlongEdgeMilliInches: 20000,
    path: [{ xMilliInches: 20000, yMilliInches: endY, elevation: 'ground', supportTerrainIds: [] }], placements: positions.slice(1) } };
}
async function replay(branch, { baseRef = output, boundRoomId = roomId(branch.id) } = {}) {
  await branch.native.restoreDependencies(boundRoomId, branch.authority);
  const before = await branch.native.store.loadRoom(boundRoomId);
  const bundle = await branch.native.store.loadReplayBundle(boundRoomId);
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  for (let revision = 0; revision <= before.stateRevision; revision++) {
    const expected = (await read(baseRef + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
    const result = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
    assert.equal(result.ok, true, JSON.stringify(result)); assert.deepEqual(result.envelope, expected);
  }
  assert.deepEqual(await branch.native.store.loadRoom(boundRoomId), before);
  return { id: branch.id, receipts: receipts.length, checkpoints: before.stateRevision + 1, exact: true };
}
await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-release-roster-state-v2.mjs', factoryExport: 'createOfficialReleaseRosterStateV2',
  sourceRef, contractVersion: 'T28-W3-07-Personal-Transport-atomic-return-standard-deploy-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async product => {
    for (const id of ids) {
      const state = await makeScene(product.context, id);
      const runtime = runtimeFor(product.context, state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.68.0');
      const domain = runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'resolve_personal_transport' && row.pieceId === actorId(id));
      assert(domain, 'transport domain missing from Root');
      const source = state.officialPersonalTransportSourceBundle;
      assert.equal(source.reserveRules.ruleClauses.length, 9);
      const forged = structuredClone(state); forged.officialPersonalTransportSourceBundle.sourceText = 'fake';
      assert.throws(() => runtimeFor(product.context, forged), /PERSONAL_TRANSPORT_SOURCE_MISMATCH/);
      for (const mode of ['wrong-phase', 'exhausted', 'activated', 'engaged']) {
        const probe = structuredClone(state);
        if (mode === 'wrong-phase') probe.phase = 'assault';
        if (mode === 'exhausted') probe.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:void_seeker').readiness = 'exhausted';
        if (mode === 'activated') piece(probe, actorId(id)).activatedPhases.movement = true;
        if (mode === 'engaged') { const enemy = piece(probe, 'stalker2').models[0], actor = piece(probe, actorId(id)).models[0];
          enemy.xInches = actor.xInches - (enemy.baseWidthInches + actor.baseWidthInches) / 2 - 0.1; enemy.yInches = actor.yInches; }
        assert(!runtime.personalTransport.enumerate(probe).parameterDomains.some(row => row.pieceId === actorId(id)), mode);
      }
      await registerScene(product.context, id, state);
    }
    const ref = await save('read.json', { cases: ids, actualSourceAndReserveRules: true, negativeModes: ['wrong-phase','exhausted','activated','engaged','forged-source'], modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct, check: async product => {
    for (const id of ids) { const branch = await product.branch(id);
      try { await branch.native.create(roomId(id), branch.authority); await checkpoint(branch); } finally { branch.close(); } }
    const ref = await save('compile.json', { actualNativeRooms: ids }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        if (id === 'shade') await invoke(branch, credentials, 'shade', row => row.actionType === 'set_psionic_transfer_shade' && row.pieceId === actorId(id),
          () => ({ coordinate: { xMilliInches: 41000, yMilliInches: 12000 }, paymentCardInstanceIds: ['player1-tactical-2'] }));
        if (id === 'area') await invoke(branch, credentials, 'void', row => row.abilityName === 'Void Prison' && row.pieceId === actorId(id),
          () => ({ activeUnitId: actorId(id), paymentCardInstanceIds: ['player1-tactical-2'], coordinate: { xMilliInches: 43000, yMilliInches: 12000 } }));
        const after = await invoke(branch, credentials, 'transport', row => row.actionType === 'resolve_personal_transport' && row.pieceId === actorId(id), deployParameters);
        const before = (await read(output + id + '/transport-before.json')).envelope.state;
        const actor = piece(after.state, actorId(id));
        const old = piece(before, actorId(id));
        assert.equal(actor.isOnField, true); assert.equal(actor.isInReserves, false); assert.equal(actor.isDestroyed, false);
        assert.equal(actor.activatedPhases.movement, true); assert.equal(actor.currentSupply, old.currentSupply);
        assert.equal(actor.damageMarker, old.damageMarker);
        assert.deepEqual(actor.models.map(row => [row.damage, row.remainingWounds]), old.models.map(row => [row.damage, row.remainingWounds]));
        assert.deepEqual(actor.selectedUpgradeNames, old.selectedUpgradeNames);
        assert.equal(after.state.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:void_seeker').readiness, 'exhausted');
        const history = after.state.personalTransportHistory.at(-1);
        assert.equal(history.supplyAfterReturn.onTableSupplyBySide.player1, before.officialRoundSupplyState.onTableSupplyBySide.player1 - actor.currentSupply);
        assert.equal(history.supplyAfterReturn.availableSupplyBySide.player1, before.officialRoundSupplyState.availableSupplyBySide.player1 + actor.currentSupply);
        assert.deepEqual(after.state.officialRoundSupplyState.onTableSupplyBySide, before.officialRoundSupplyState.onTableSupplyBySide);
        assert.equal(after.state.personalTransportHistory.length, 1);
        if (id === 'shade') {
          assert.equal(before.board.tokens.filter(row => row.createdByPieceId === actor.id).length, 1);
          assert.equal(after.state.board.tokens.filter(row => row.createdByPieceId === actor.id).length, 0);
          assert.equal(after.state.pendingPsionicTransferEffects.length, 0);
        }
        if (id === 'area') {
          assert.equal(before.characteristicAreaEffects.length, 1); assert.equal(after.state.characteristicAreaEffects.length, 0);
          assert(!after.state.board.markers.some(row => row.anchorId === actor.id));
          assert.equal(after.state.characteristicAfterActionPassiveHistory.length, 1);
        }
        cases.push({ id, revision: after.stateRevision, preservedDamage: actor.damageMarker || 0, models: actor.currentModels,
          supplyReleased: history.releasedSupply, actualQueryEqualsPreview: true, invalidPreviewNoWrite: true });
        await save(id + '/consume-case.json', cases.at(-1));
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) { const branch = await product.branch(id); try {
      const credentials = await branch.native.create(roomId(id), branch.authority);
      const after = await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation' && row.pieceId === actorId(id), () => ({}));
      assert.equal(after.state.activeSideKey, 'player2');
      assert(branch.runtime.enumerate(after.state).parameterDomains.some(row => row.sideKey === 'player2'));
      cases.push({ id, revision: after.stateRevision, nextPlayerEnabled: true });
    } finally { branch.close(); } }
    const ref = await save('successor.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = []; for (const id of ids) { const branch = await product.branch(id); try { cases.push(await replay(branch)); } finally { branch.close(); } }
    const baseRef = parent + 'void-seeker-anakh-hidden/';
    const legacy = registry(path.join(root, baseRef)); const oldCases = [];
    try { for (const id of ['move-use-current', 'move-pass-current', 'seed-current']) {
      const authority = await read(baseRef + id + '/authority.json');
      const context = await legacy.resolver.resolve({ releaseId: 'wave3-void-seeker-anakh-' + id + '-v1', purpose: 'area_ability_component' });
      const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: structuredClone(authority.state),
        definitionIds: authority.state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeMelee: true, includeHits: true });
      assert.deepEqual(runtime.descriptor, await read(baseRef + id + '/runtime.json'));
      const native = openWave3EngineeringRoomV1({ directory: path.join(root, baseRef, id), filename: 'room.sqlite', rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
      try { oldCases.push(await replay({ id, authority, native }, { baseRef, boundRoomId: 'wave2-void-seeker-anakh-' + id })); } finally { native.close(); }
    } } finally { legacy.close(); }
    const ref = await save('cold-recovery.json', { cases, oldCases, modelCalls: 0 }); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
