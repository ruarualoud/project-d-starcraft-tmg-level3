import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2,
  bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { createOfficialSupplyLossLedgerV1 } from '../packages/rule-atoms/official-supply-loss-ledger-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const directory = path.join(root, parent, 'tank-aftershock');
const modeReleaseId = 'wave3-u83-c84-r50-tank-aftershock-mode-v1';
const assaultReleaseId = 'wave3-u83-c84-r50-tank-aftershock-assault-v1';
const modeRoomId = 'wave2-aftershock-native-mode';
const cases = [{ id: 'goliath', targetId: 'target-goliath', damage: 3 },
  { id: 'marine', targetId: 'opponent-marines', damage: 2 }];
const read = async name => JSON.parse(await fs.readFile(path.join(root, name), 'utf8'));
const ref = name => path.relative(root, path.join(directory, name));
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return ref(name);
}
async function saved(name) {
  try { return await read(ref(name)); } catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
function registry() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
  return { store, resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(root, parent, 'point-defense/releases.sqlite') });
  try {
    return await createOfficialReleaseResolverV2({ store, loadArtifact: read }).resolve({
      releaseId: 'wave3-u83-c84-r50-point-defense-blast-v1', purpose: 'ability_component' });
  } finally { store.close(); }
}
async function definitionIds() {
  return [...(await read(parent + 'tank-spatial/selection.json')).definitionIds,
    'unit:siege_tank/aftershock-rounds-assault-phase@1'];
}
async function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds: await definitionIds(),
    spatialState: state, includeRanged: true, includeTemplateAttacks: true, includePrecisionChoices: true });
}
async function register(product, context, state, prefix, releaseId, scenario) {
  const runtime = await runtimeFor(context, state);
  await save(prefix + '-runtime.json', runtime.descriptor);
  const manifest = context.manifest;
  const next = createOfficialReleaseManifestV2({ releaseId, dataset: context.dataset, snapshot: context.snapshot,
    sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef,
    snapshotRef: manifest.source.snapshotRef, sourceRevisionRef: manifest.source.sourceRevisionRef,
    referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
    components: { ...manifest.components, rulesRuntime: { ref: ref(prefix + '-runtime.json'), version: '2.9.0',
      integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
  product.resolver.register(next);
  const resolved = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
  const authority = createWave3ComponentEngineeringAuthorityV1({ context: resolved, state, scenario });
  await save(prefix + '-authority.json', authority);
  return { runtime, context: resolved, authority };
}
async function openProduct() {
  const product = registry();
  return { ...product, async room({ releaseId, prefix, filename }) {
    const context = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
    const authority = await read(ref(prefix + '-authority.json'));
    const runtime = await runtimeFor(context, authority.state);
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory, filename,
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, close: () => native.close() };
  } };
}
function projection(runtime, state, targetId) {
  return runtime.query(state, { queryKind: 'characteristic_status_projection', pieceId: 'tank-1',
    context: { targetPieceId: targetId, attackKind: 'ranged', weaponName: 'Shock Cannon' } });
}
function assaultScene(sourceState) {
  const state = structuredClone(sourceState);
  state.phase = 'assault';
  state.activeSideKey = 'player1';
  state.log = [];
  delete state.selectedRosterActivationWindow;
  delete state.phaseAbilityWindow;
  state.gameClock = { ...state.gameClock, phase: 'assault', transition: 0 };
  state.phaseFirstActorByRound['1:assault'] = { round: 1, phase: 'assault', chosenFirstActorSideKey: 'player1' };
  return state;
}
async function drainTemplate(native, roomId, credentials) {
  for (let index = 0; index < 10; index++) {
    const current = await native.store.loadRoom(roomId);
    const parent = current.envelope.state.pendingOfficialBlastTemplateAttack;
    if (!parent) return;
    const common = { roomId, credential: credentials[current.envelope.state.activeSideKey],
      operationKey: 'template-' + current.stateRevision };
    if (parent.stage === 'casualty') {
      await native.commit({ ...common, select: row => row.actionType === 'choose_blast_template_casualties',
        parameters: row => ({ casualtySelectionHash: row.parameterSchema.casualtySelectionHash.enum[0] }) });
    } else await native.commit({ ...common, kind: 'finite', select: () => true });
  }
  assert.fail('finite template batches did not finish');
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: parent + 'point-defense/blast/authority.json', contractVersion: 'T28-W3-07-native-aftershock-target-size-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const source = await read(parent + 'point-defense/blast/authority.json');
    const prior = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: (await read(parent + 'tank-spatial/selection.json')).definitionIds,
      spatialState: source.state, includeRanged: true, includeTemplateAttacks: true,
      includePrecisionChoices: true, includePointDefenseChoices: true });
    assert.deepEqual(prior.descriptor, await read(parent + 'point-defense/blast/runtime.json'));
    const feature = context.dataset.recordsByKey['army_units:siege_tank'].payload.upgrades.find(row => row.name === 'Aftershock Rounds');
    assert.equal(feature.costS, 0);
    assert.match(feature.description, /current target Unit/);
    const evidenceRef = await save('read.json', { legacy27DescriptorUnchanged: true, source: feature });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef: ref('fixture-ledger-repair.json'), openProduct: sourceProduct, check: async context => {
    const base = (await read(parent + 'point-defense/blast/authority.json')).state;
    const legacy = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state;
    const candidate = sideKey => ({ sideKey, scaleId: 'Skirmish', mineralBudget: 500,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:factory__tech_lab_'], units: [] });
    const candidatesBySide = { player1: candidate('player1'), player2: candidate('player2') };
    candidatesBySide.player1.units = [{ unitInstanceId: 'tank-1', recordKey: 'army_units:siege_tank',
      compositionKind: 'small', upgrades: [{ upgradeName: 'Mode Transformation' }] }];
    candidatesBySide.player2.units = [{ unitInstanceId: 'target-goliath', recordKey: 'army_units:goliath',
      compositionKind: 'small', upgrades: [] }, { unitInstanceId: 'opponent-marines', recordKey: 'army_units:marine',
      compositionKind: 'small', upgrades: [] }];
    const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
      legacyDisclosurePolicy: legacy.officialRosterDisclosureDataBundle,
      blastTemplateGeometryAsset: await read('content/source-releases/wave3-20261113-blast-template-v1.json') });
    // Copy only the independent rule assets required by this component. Roster
    // data and source bundles come from the new factory, never the old scene.
    const state = { ...setup.state, round: 1, phase: 'movement', activeSideKey: 'player1',
      engagementScale: 'Skirmish', armyBuildingEngagementScale: 'Skirmish', log: [],
      board: structuredClone(base.board), officialModelGapTransitPolicy: structuredClone(base.officialModelGapTransitPolicy),
      officialStatusStayInPlayDataBundle: structuredClone(base.officialStatusStayInPlayDataBundle),
      officialMissionRuntimeDescriptor: structuredClone(base.officialMissionRuntimeDescriptor),
      supplyLossLedger: createOfficialSupplyLossLedgerV1({ round: 1,
        rulesRuntimeHash: base.officialMissionRuntimeDescriptor.runtimeHash }), phaseFirstActorByRound: {
        '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
    const marinePositions = [[20, 10], [18.7, 10], [17.4, 10], [20, 11.3], [18.7, 11.3], [17.4, 11.3]];
    for (const piece of state.pieces) {
      piece.isOnField = true;
      piece.isInReserves = false;
      for (const [index, model] of piece.models.entries()) {
        model.isOnField = true;
        [model.xInches, model.yInches] = piece.id === 'tank-1' ? [10, 10]
          : piece.id === 'target-goliath' ? [22.5, 10] : marinePositions[index];
      }
    }
    state.officialCharacteristicStatusFamilySourceBundle = (await runtimeFor(context, state)).bundle;
    const product = registry();
    try {
      const { runtime } = await register(product, context, state, 'mode', modeReleaseId, {
        fullMatch: false, roundAndPlacementDeclared: true, nextPhaseWillBeDeclared: true,
        sourceRosterRef: ref('roster.json'), heavyPlatingConsumerPresent: false });
      assert.equal(runtime.descriptor.runtimeVersion, '2.9.0');
      const aftershockDefinitionId = (await definitionIds()).at(-1);
      assert.equal(runtime.catalogue.definitions.find(row => row.definitionId === aftershockDefinitionId).execution.status, 'executable_exact');
    } finally { product.close(); }
    const evidenceRef = await save('roster.json', { candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide });
    return { evidenceRef, checkpointRef: ref('mode-authority.json') };
  } },
  { name: 'consume', repairRef: ref('fixture-source-size-repair.json'), openProduct, check: async product => {
    const branch = await product.room({ releaseId: modeReleaseId, prefix: 'mode', filename: 'mode-room.sqlite' });
    try {
      const { native, authority, runtime } = branch;
      const credentials = await native.create(modeRoomId, authority);
      const initial = { envelope: (await native.store.loadReplayBundle(modeRoomId)).initialEnvelope };
      const declaredNoMode = assaultScene(initial.envelope.state);
      assert.equal(projection(runtime, declaredNoMode, 'target-goliath').result.damageSetTo, null);
      const committed = await native.commit({ roomId: modeRoomId, credential: credentials.player1, operationKey: 'native-mode',
        select: row => row.abilityName === 'Mode Transformation', parameters: row => {
          const card = initial.envelope.state.cardResources.player1.find(card => card.cardKind === 'faction');
          return { activeUnitId: 'tank-1', paymentCardInstanceIds:
            row.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1 && ids[0] === card.cardInstanceId) };
        } });
      assert.equal(committed.preview.core.chanceTicket, null);
      const current = await native.store.loadRoom(modeRoomId);
      assert.equal(current.envelope.state.pieces.find(row => row.id === 'tank-1').sizeCharacteristic, 3);
      const state = assaultScene(current.envelope.state);
      assert.equal(projection(runtime, state, 'target-goliath').result.damageSetTo, 3);
      assert.equal(projection(runtime, state, 'opponent-marines').result.damageSetTo, 2);
      assert.equal(projection(runtime, state, 'tank-1').result.damageCharacteristicSource.currentValue, 3);
      const invalid = structuredClone(state);
      delete invalid.pieces.find(row => row.id === 'target-goliath').sizeCharacteristic;
      assert.throws(() => projection(runtime, invalid, 'target-goliath'), /CURRENT_TARGET_SIZE_REQUIRED/);
      await save('mode-checkpoint.json', { envelope: current.envelope });
      await register(product, branch.context, state, 'assault', assaultReleaseId, {
        fullMatch: false, assaultPhaseDeclared: true, modeExecutedNatively: true,
        modeSourceCheckpointRef: ref('mode-checkpoint.json'), phaseTransitionExecuted: false,
        heavyPlatingConsumerPresent: false });
      const evidenceRef = await save('consume.json', { revision: current.stateRevision, modeNative: true,
        projections: { goliath: 3, marine: 2, nativeModeSize: 3 }, missingCurrentSizeRejected: true,
        queryScope: 'conditional_characteristic_projection_not_attack_legality' });
      return { evidenceRef, checkpointRef: ref('mode-checkpoint.json') };
    } finally { branch.close(); }
  } },
  { name: 'successor', openProduct, check: async product => {
    const results = [];
    for (const spec of cases) {
      const prior = await saved(spec.id + '-successor.json');
      if (prior) { results.push(prior); continue; }
      const branch = await product.room({ releaseId: assaultReleaseId, prefix: 'assault', filename: spec.id + '-room.sqlite' });
      try {
        const { native, authority, runtime } = branch;
        const roomId = 'wave2-aftershock-' + spec.id;
        const credentials = await native.create(roomId, authority);
        const current = await native.store.loadRoom(roomId);
        const parameters = { primaryTargetUnitId: spec.targetId, primaryTargetModelId: spec.targetId + '-model-1' };
        const query = runtime.query(current.envelope.state, { queryKind: 'blast_template_attack_preview', pieceId: 'tank-1', parameters });
        const pool = runtime.templateAttack.resolveChance(current.envelope.state, query.result.action, {
          chanceReveals: [...Array(query.result.action.chance.layout.hit).fill(6),
            ...Array(query.result.action.chance.layout.armour).fill(1), ...Array(query.result.action.chance.layout.evade).fill(1)] });
        assert.equal(pool.resolution.stages.damage.damagePerDie, spec.damage);
        assert.equal(pool.context.profileForBatch.pierceMatched, false);
        assert.equal(pool.context.profileForBatch.damageCharacteristicSource.currentValue, spec.damage);
        await save(spec.id + '-query.json', query);
        await save(spec.id + '-counterfactual.json', { counterfactualOnly: true, pool });
        assert.deepEqual((await native.store.loadRoom(roomId)).envelope, current.envelope);
        const declared = await native.commit({ roomId, credential: credentials.player1, operationKey: 'declare-template',
          select: row => row.actionType === 'blast_template_attack', parameters: () => parameters });
        assert.deepEqual(declared.preview.core.action.sourceAction, query.result.action);
        await save(spec.id + '-declared-checkpoint.json', { envelope: (await native.store.loadRoom(roomId)).envelope });
        await drainTemplate(native, roomId, credentials);
        const resolved = await native.store.loadRoom(roomId);
        const events = resolved.envelope.state.log.flatMap(row => row.events || []).filter(row => row.type === 'ranged_attack');
        assert.equal(events.length, 2);
        for (const event of events) assert.equal(event.stages.damage.damagePerDie, event.targetId === 'target-goliath' ? 3 : 2);
        await native.commit({ roomId, credential: credentials.player1, operationKey: 'finish-activation',
          select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
        const after = await native.store.loadRoom(roomId);
        assert.equal(after.envelope.state.activeSideKey, 'player2');
        await save(spec.id + '-checkpoint.json', { envelope: after.envelope });
        const value = { id: spec.id, revision: after.stateRevision, attacks: events, nextActor: 'player2' };
        await save(spec.id + '-successor.json', value);
        results.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('successor.json', { cases: results });
    return { evidenceRef, checkpointRef: ref('successor.json') };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const results = [];
    for (const spec of [{ id: 'mode', releaseId: modeReleaseId, prefix: 'mode', filename: 'mode-room.sqlite', roomId: modeRoomId },
      ...cases.map(row => ({ id: row.id, releaseId: assaultReleaseId, prefix: 'assault', filename: row.id + '-room.sqlite',
        roomId: 'wave2-aftershock-' + row.id }))]) {
      const prior = await saved(spec.id + '-cold-recovery.json');
      if (prior) { results.push(prior); continue; }
      const branch = await product.room(spec);
      try {
        const { native, authority } = branch;
        const credentials = await native.create(spec.roomId, authority);
        const before = await native.store.loadRoom(spec.roomId);
        assert.deepEqual(before.envelope, (await read(ref(spec.id + '-checkpoint.json'))).envelope);
        const replay = await native.room.replayRoom({ roomId: spec.roomId, seatToken: credentials.player1.seatToken });
        assert.equal(replay.ok, true, JSON.stringify(replay));
        assert.equal(replay.matchesCurrent, true);
        assert.deepEqual((await native.store.loadRoom(spec.roomId)).envelope, before.envelope);
        const value = { id: spec.id, revision: before.stateRevision, fullReplayExact: true, currentUnchanged: true };
        await save(spec.id + '-cold-recovery.json', value);
        results.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('cold-recovery.json', { cases: results });
    return { evidenceRef, checkpointRef: ref('cold-recovery.json') };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
