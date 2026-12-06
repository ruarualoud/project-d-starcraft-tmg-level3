import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2,
  bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialMeleeFamilyAdapterV1 } from '../packages/product-composition/official-melee-family-adapter-v1.mjs';
import { createOfficialSupplyLossLedgerV1 } from '../packages/rule-atoms/official-supply-loss-ledger-v1.mjs';
import { OFFICIAL_IMPACT_ALLOCATION_POLICY_V13 } from '../packages/rule-atoms/official-impact-allocation-policy-v13.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const directory = path.join(root, parent, 'heavy-plating-impact');
const releaseId = 'wave3-u83-c84-r50-heavy-plating-impact-v1';
const heavyId = 'unit:siege_tank/heavy-plating-any-phase@1';
const impactId = 'unit:goliath/devastating-charge-assault-phase@1';
const read = async name => JSON.parse(await fs.readFile(path.join(root, name), 'utf8'));
const ref = name => path.relative(root, path.join(directory, name));
let executionSource = null;
const roomId = index => (executionSource?.roomPrefix || 'wave2-heavy-plating-impact') + '-sample-' + index;
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return ref(name);
}
async function saved(name) {
  try { return await read(ref(name)); } catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
async function sourceProduct() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(root, parent, 'point-defense/releases.sqlite') });
  try { return await createOfficialReleaseResolverV2({ store, loadArtifact: read }).resolve({
    releaseId: 'wave3-u83-c84-r50-point-defense-blast-v1', purpose: 'ability_component' });
  } finally { store.close(); }
}
function registry() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
  return { store, resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context,
  definitionIds: [heavyId], spatialState: state, includeMelee: true,
  includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true });
async function openProduct() {
  const product = registry();
  try {
    const selection = await saved('execution-source.json');
    const context = await product.resolver.resolve({ releaseId: selection?.releaseId || releaseId, purpose: 'ability_component' });
    const authority = await read(selection?.authorityRef || ref('authority.json'));
    const runtime = runtimeFor(context, authority.state);
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory, filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { ...product, context, authority, runtime, native,
      close() { native.close(); product.close(); } };
  } catch (error) { product.close(); throw error; }
}

async function prepareCatalogueRepair() {
  if (!await saved('catalogue-closure-repair.json') || await saved('execution-source.json')) return;
  const original = await openProduct();
  let checkpoint;
  try {
    const id = 'wave2-heavy-plating-impact-sample-0';
    const current = await original.native.store.loadRoom(id);
    assert.ok(current);
    assert.equal(current.stateRevision, 2);
    assert.equal(current.envelope.state.pendingAction.stage, 'resolve_mandatory_impact');
    await original.native.restoreDependencies(id, original.authority);
    const bundle = await original.native.store.loadReplayBundle(id);
    const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const replay = original.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
    assert.equal(replay.ok, true, JSON.stringify(replay));
    assert.deepEqual(replay.envelope, current.envelope);
    checkpoint = current.envelope;
    await save('original-prefix-cold.json', { roomId: id, revision: current.stateRevision,
      receiptCount: receipts.length, fullReplayExact: true, sourceCheckpointRef: ref('sample-0-impact-ready.json') });
  } finally { original.close(); }
  const context = await sourceProduct();
  const runtime = runtimeFor(context, checkpoint.state);
  assert.equal(runtime.descriptor.runtimeVersion, '3.2.1');
  assert.ok(runtime.descriptor.executableRuleAtomIds.includes(OFFICIAL_IMPACT_ALLOCATION_POLICY_V13.ruleAtomId));
  await save('repair-runtime.json', runtime.descriptor);
  const m = context.manifest;
  const correctedReleaseId = releaseId + '-catalogue-repair-v1';
  const manifest = createOfficialReleaseManifestV2({ releaseId: correctedReleaseId, dataset: context.dataset, snapshot: context.snapshot,
    sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
    sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
    components: { ...m.components, rulesRuntime: { ref: ref('repair-runtime.json'), version: '3.2.1',
      integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
  const product = registry();
  try {
    product.resolver.register(manifest);
    const resolved = await product.resolver.resolve({ releaseId: correctedReleaseId, purpose: 'ability_component' });
    await save('repair-authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state: checkpoint.state,
      scenario: { fullMatch: false, originalNativePrefixRef: ref('sample-0-impact-ready.json'), originalPrefixRevision: 2,
        originalPrefixReplayRef: ref('original-prefix-cold.json'), correctedCatalogueVersion: '3.2.1',
        initialStateFromOriginalNativeCheckpoint: true, maximumEngineeringSamples: 8 } }));
    await save('execution-source.json', { releaseId: correctedReleaseId, authorityRef: ref('repair-authority.json'),
      roomPrefix: 'wave2-heavy-plating-impact-corrected', sourceCheckpointRef: ref('sample-0-impact-ready.json') });
  } finally { product.close(); }
}

await fs.mkdir(directory, { recursive: true });
await prepareCatalogueRepair();
executionSource = await saved('execution-source.json');
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'heavy-plating/numeric/authority.json',
  contractVersion: 'T28-W3-07-native-charge-impact-tough-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const feature = context.dataset.recordsByKey['army_units:goliath'].payload.upgrades.find(row => row.name === 'Devastating Charge');
    assert.match(feature.description, /IMPACT \(4\) 3\+/);
    const evidenceRef = await save('read.json', { source: feature,
      policy: OFFICIAL_IMPACT_ALLOCATION_POLICY_V13, maximumNativeSamples: 8, positiveBranchOnlyIsEngineeringCoverage: true });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', openProduct: sourceProduct, check: async context => {
    const base = (await read(parent + 'heavy-plating/numeric/authority.json')).state;
    const disclosure = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle;
    const candidate = sideKey => ({ sideKey, scaleId: 'Skirmish', mineralBudget: 500,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:factory__tech_lab_'], units: [] });
    const candidatesBySide = { player1: candidate('player1'), player2: candidate('player2') };
    const marine = unitInstanceId => ({ unitInstanceId, recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] });
    candidatesBySide.player1.units = [{ unitInstanceId: 'goliath-1', recordKey: 'army_units:goliath', compositionKind: 'small', upgrades: [] }, marine('friendly-marines')];
    candidatesBySide.player2.units = [{ unitInstanceId: 'target-tank', recordKey: 'army_units:siege_tank', compositionKind: 'small', upgrades: [] }, marine('enemy-marines')];
    const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide, legacyDisclosurePolicy: disclosure,
      includeMelee: true, meleeModifierDefinitionIds: [impactId] });
    const state = { ...setup.state, round: 1, phase: 'assault', activeSideKey: 'player1',
      engagementScale: 'Skirmish', armyBuildingEngagementScale: 'Skirmish', log: [],
      board: structuredClone(base.board), officialModelGapTransitPolicy: structuredClone(base.officialModelGapTransitPolicy),
      officialStatusStayInPlayDataBundle: structuredClone(base.officialStatusStayInPlayDataBundle),
      officialMissionRuntimeDescriptor: structuredClone(base.officialMissionRuntimeDescriptor),
      officialImpactAllocationPolicy: OFFICIAL_IMPACT_ALLOCATION_POLICY_V13,
      supplyLossLedger: createOfficialSupplyLossLedgerV1({ round: 1, rulesRuntimeHash: base.officialMissionRuntimeDescriptor.runtimeHash }),
      phaseFirstActorByRound: { '1:assault': { round: 1, phase: 'assault', chosenFirstActorSideKey: 'player1' } } };
    for (const piece of state.pieces) {
      Object.assign(piece, { isOnField: true, isInReserves: false, deploymentStatus: 'declared_engineering_placement' });
      for (const [index, model] of piece.models.entries()) {
        model.isOnField = true;
        const positions = piece.id === 'goliath-1' ? [10, 12] : piece.id === 'target-tank' ? [20, 12]
          : piece.id === 'friendly-marines' ? [9 + index % 3 * 1.3, 24 + Math.floor(index / 3) * 1.3]
            : [26 + index % 3 * 1.3, 18 + Math.floor(index / 3) * 1.3];
        [model.xInches, model.yInches] = positions;
      }
    }
    const runtime = runtimeFor(context, state);
    state.officialCharacteristicStatusFamilySourceBundle = runtime.bundle;
    assert.equal(runtime.descriptor.runtimeVersion, '3.2.1');
    assert.equal(runtime.catalogue.definitions.find(row => row.definitionId === impactId).execution.status, 'executable_exact');
    const query = runtime.query(state, { queryKind: 'melee_modifiers', pieceId: 'goliath-1' });
    assert.equal(query.result.devastatingCharge.definitionId, impactId);
    assert.equal(query.result.devastatingCharge.impactDicePerEligibleModel, 4);
    assert.equal(query.result.devastatingCharge.hitThreshold, 3);
    assert.throws(() => createOfficialMeleeFamilyAdapterV1(state.officialMeleeFamilySourceBundle), /LEGACY_ADAPTER_SOURCE_REQUIRED/);
    const wrong = structuredClone(state);
    wrong.officialMeleeFamilySourceBundle.routes[0].impactDicePerEligibleModel = 99;
    assert.throws(() => runtimeFor(context, wrong), /MELEE_MODIFIER_SOURCE_MISMATCH/);
    await save('runtime.json', runtime.descriptor);
    const m = context.manifest;
    const manifest = createOfficialReleaseManifestV2({ releaseId, dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
      sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
      components: { ...m.components, rulesRuntime: { ref: ref('runtime.json'), version: '3.2.1',
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
    const product = registry();
    try {
      product.resolver.register(manifest);
      const resolved = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
      await save('authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
        scenario: { fullMatch: false, placementAndPhaseDeclared: true, scale: 500,
          chargeExecutedNatively: true, impactSource: impactId, maximumEngineeringSamples: 8 } }));
    } finally { product.close(); }
    const evidenceRef = await save('compile.json', { candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide,
      sourceQuery: query, tamperedSourceRejected: true, legacyDenominatorRejectsSubset: true });
    return { evidenceRef, checkpointRef: ref('authority.json') };
  } },
  { name: 'consume', repairRef: ref('catalogue-closure-repair.json'), openProduct, check: async product => {
    const { native, authority, runtime } = product;
    const outcomes = [];
    for (let index = 0; index < 8; index++) {
      const id = roomId(index);
      const credentials = await native.create(id, authority);
      const initial = (await native.store.loadReplayBundle(id)).initialEnvelope;
      const actor = initial.state.pieces.find(row => row.id === 'goliath-1');
      const target = initial.state.pieces.find(row => row.id === 'target-tank');
      const contactX = Math.round(target.models[0].xInches * 1000)
        - Math.round(target.models[0].baseWidthInches * 500) - Math.round(actor.models[0].baseWidthInches * 500);
      if (initial.state.pendingAction?.stage !== 'resolve_mandatory_impact') {
        const declaration = await native.commit({ roomId: id, credential: credentials.player1, operationKey: 'declare-charge',
        select: row => row.actionType === 'charge' && row.pieceId === 'goliath-1', parameters: () => ({
          leadingModelId: actor.models[0].id, targets: [{ unitId: 'target-tank', modelId: target.models[0].id }] }) });
      assert.ok(declaration.preview.core.chanceTicket);
        await native.commit({ roomId: id, credential: credentials.player1, operationKey: 'resolve-charge',
        select: row => row.actionType === 'resolve_charge', parameters: () => ({ outcome: 'success',
          path: [{ xMilliInches: contactX, yMilliInches: 12000, elevation: 'ground', supportTerrainIds: [] }], placements: [] }) });
      }
      let current = await native.store.loadRoom(id);
      assert.equal(current.envelope.state.pendingAction.sourceDefinitionId, impactId);
      assert.equal(current.envelope.state.pendingAction.impactDice, 4);
      assert.equal(current.envelope.state.pendingAction.baseHitThreshold, 3);
      const readyName = 'sample-' + index + '-impact-ready' + (executionSource ? '-corrected' : '') + '.json';
      if (!await saved(readyName)) await save(readyName, { envelope: current.envelope });
      await native.commit({ roomId: id, credential: credentials.player1, operationKey: 'declare-impact',
        select: row => row.actionType === 'resolve_impact', parameters: row => ({
          allocations: row.parameterSchema.eligibleModels.map(model => ({ modelId: model.modelId,
            targetUnitId: 'target-tank', dice: model.impactDice })) }) });
      await native.commit({ roomId: id, credential: credentials.player1, operationKey: 'roll-armour', kind: 'finite',
        select: row => row.action.actionType === 'roll_melee_attack_armour_pool' });
      current = await native.store.loadRoom(id);
      const frame = current.envelope.state.pendingOfficialMeleePoolChoice;
      if (frame.stage === 'tough') {
        const selected = frame.current.armourFacts.failedDieIndices[0];
        assert.equal(current.envelope.state.activeSideKey, 'player2');
        assert.equal(frame.current.armourFacts.tough, 1);
        const value = { roomId: id, index, selected, revision: current.stateRevision, impactReadyRef: ref(readyName),
          sourceDefinitionId: impactId, sourceQuery: runtime.query(initial.state, { queryKind: 'melee_modifiers', pieceId: 'goliath-1' }),
          outcomes, armourFacts: frame.current.armourFacts };
        await save('armour-checkpoint.json', { envelope: current.envelope });
        const evidenceRef = await save('consume.json', value);
        return { evidenceRef, checkpointRef: ref('armour-checkpoint.json') };
      }
      assert.equal(frame.stage, 'evade');
      await native.commit({ roomId: id, credential: credentials.player1, operationKey: 'no-failed-armour-complete',
        kind: 'finite', select: row => row.action.actionType === 'resolve_melee_attack_evade_pool' });
      outcomes.push({ roomId: id, noFailedArmour: true, armourFacts: frame.current.armourFacts });
      await save('sample-' + index + '-no-choice.json', { outcome: outcomes.at(-1), envelope: (await native.store.loadRoom(id)).envelope });
    }
    assert.fail('bounded Native samples produced no failed Armour choice; source outcomes retained');
  } },
  { name: 'successor', openProduct, check: async product => {
    const { native, authority } = product;
    const sample = await read(ref('consume.json'));
    const credentials = await native.create(sample.roomId, authority);
    const chosen = await native.commit({ roomId: sample.roomId, credential: credentials.player2, operationKey: 'choose-tough',
      select: row => row.actionType === 'choose_melee_tough_armour',
      parameters: () => ({ convertedFailedArmourDieIndices: [sample.selected] }) });
    assert.equal(chosen.preview.core.chanceTicket, null);
    await save('choice-checkpoint.json', { envelope: (await native.store.loadRoom(sample.roomId)).envelope });
    await native.commit({ roomId: sample.roomId, credential: credentials.player1, operationKey: 'resolve-impact-evade', kind: 'finite',
      select: row => row.action.actionType === 'resolve_melee_attack_evade_pool' });
    let current = await native.store.loadRoom(sample.roomId);
    assert.equal(current.envelope.state.pendingAction, undefined);
    assert.equal(current.envelope.state.pendingOfficialMeleePoolChoice, undefined);
    const impact = current.envelope.state.log.flatMap(row => row.events || []).find(row => row.type === 'impact_damage');
    assert.ok(impact);
    assert.equal(impact.stages.hitThreshold, 3);
    assert.equal(impact.stages.armourSaves, impact.stages.originalArmourSaves + 1);
    assert.deepEqual(impact.stages.convertedFailedArmourDieIndices, [sample.selected]);
    if (current.envelope.state.activeSideKey === 'player1') await native.commit({ roomId: sample.roomId,
      credential: credentials.player1, operationKey: 'finish-activation', select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
    current = await native.store.loadRoom(sample.roomId);
    assert.equal(current.envelope.state.activeSideKey, 'player2');
    const legal = await native.room.legalSpace({ roomId: sample.roomId, seatToken: credentials.player2.seatToken });
    assert.equal(legal.ok, true, JSON.stringify(legal));
    assert.ok(legal.legalSpace.parameterDomains.some(row => row.actionType === 'ranged_attack'));
    await save('checkpoint.json', { envelope: current.envelope });
    const evidenceRef = await save('successor.json', { roomId: sample.roomId, revision: current.stateRevision, impact,
      nextActor: 'player2', sampleCount: sample.index + 1, nativeChargeAndSourceImpact: true, choiceHasNoChance: true });
    return { evidenceRef, checkpointRef: ref('checkpoint.json') };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const { native, authority } = product;
    const sample = await read(ref('consume.json'));
    const credentials = await native.create(sample.roomId, authority);
    const current = await native.store.loadRoom(sample.roomId);
    assert.deepEqual(current.envelope, (await read(ref('checkpoint.json'))).envelope);
    const bundle = await native.store.loadReplayBundle(sample.roomId);
    const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    for (const checkpoint of [sample.impactReadyRef, ref('armour-checkpoint.json'), ref('choice-checkpoint.json')]) {
      const expected = (await read(checkpoint)).envelope;
      const prefix = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
      assert.equal(prefix.ok, true, JSON.stringify(prefix));
      assert.deepEqual(prefix.envelope, expected);
    }
    const replay = await native.room.replayRoom({ roomId: sample.roomId, seatToken: credentials.player1.seatToken });
    assert.equal(replay.ok, true, JSON.stringify(replay));
    assert.equal(replay.matchesCurrent, true);
    assert.deepEqual((await native.store.loadRoom(sample.roomId)).envelope, current.envelope);
    const evidenceRef = await save('cold-recovery.json', { roomId: sample.roomId, revision: current.stateRevision,
      receiptCount: receipts.length, chargeImpactAndChoicePrefixesExact: true, fullReplayExact: true, currentUnchanged: true });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
