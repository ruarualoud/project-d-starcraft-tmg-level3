import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialSupplyLossLedgerV1 } from '../packages/rule-atoms/official-supply-loss-ledger-v1.mjs';
import { OFFICIAL_IMPACT_ALLOCATION_POLICY_V13 } from '../packages/rule-atoms/official-impact-allocation-policy-v13.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const phase = parent + 'immortal-phase-weapons/';
const output = parent + 'immortal-impact/';
const directory = path.join(root, output);
const impactId = 'unit:immortal/devastating-charge-assault-phase@1';
const releaseId = 'wave3-u83-c84-r50-immortal-impact-v1';
const roomId = 'wave2-immortal-impact';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
async function saved(name) {
  try { return await read(output + name); } catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, phase));
  try { return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-immortal-phase-weapons-v1',
    purpose: 'ability_component' }); } finally { product.close(); }
}
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context,
  spatialState: state, definitionIds: [], includeMelee: true });
async function openProduct() {
  const product = registry();
  try {
    const context = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
    const authority = await read(output + 'authority.json');
    const runtime = runtimeFor(context, authority.state);
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory, filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { ...product, context, authority, runtime, native, close() { native.close(); product.close(); } };
  } catch (error) { product.close(); throw error; }
}
async function saveRoom(native, name) {
  const current = await native.store.loadRoom(roomId);
  if (!await saved(name)) await save(name, { envelope: current.envelope });
  return current;
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'standalone-source-red.json',
  contractVersion: 'T28-W3-07-standalone-immortal-impact-source-native-charge-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const source = context.dataset.recordsByKey['army_units:immortal'].payload.upgrades.find(row => row.name === 'Devastating Charge');
    assert.match(source.description, /IMPACT \(4\) 3\+/);
    const red = await read(output + 'standalone-source-red.json');
    assert.equal(red.sourceOnlyError, 'CHARACTERISTIC_STATUS_DEFINITION_SELECTION_INVALID');
    const evidenceRef = await save('read.json', { source, red, scale: 500, fullMatch: false,
      placementAndPhaseDeclared: true, modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs#standalone-source-descriptor', openProduct: sourceProduct, check: async context => {
    const original = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state;
    const base = (await read(phase + 'authority.json')).state;
    const candidatesBySide = structuredClone((await read(phase + 'candidate-preflight.json')).candidatesBySide);
    candidatesBySide.player2.units[0].upgrades = [];
    const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
      legacyDisclosurePolicy: original.officialRosterDisclosureDataBundle,
      includeMelee: true, meleeModifierDefinitionIds: [impactId] });
    const state = { ...roster.state, round: 1, phase: 'assault', activeSideKey: 'player2', firstPlayerSideKey: 'player1',
      engagementScale: 'Skirmish', armyBuildingEngagementScale: 'Skirmish', board: structuredClone(base.board), log: [],
      officialModelGapTransitPolicy: structuredClone(base.officialModelGapTransitPolicy),
      officialStatusStayInPlayDataBundle: structuredClone(base.officialStatusStayInPlayDataBundle),
      officialMissionRuntimeDescriptor: structuredClone(base.officialMissionRuntimeDescriptor),
      officialImpactAllocationPolicy: OFFICIAL_IMPACT_ALLOCATION_POLICY_V13,
      supplyLossLedger: createOfficialSupplyLossLedgerV1({ round: 1, rulesRuntimeHash: base.officialMissionRuntimeDescriptor.runtimeHash }),
      phaseFirstActorByRound: { '1:assault': { round: 1, phase: 'assault', chosenFirstActorSideKey: 'player2' } } };
    for (const piece of state.pieces) {
      piece.isOnField = true;
      piece.isInReserves = false;
      piece.deploymentStatus = 'declared_engineering_placement';
      piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
        xInches: piece.id === 'attacker' ? 10 : piece.id === 'defender-armoured' ? 14.3 : 26 + index % 2 * (model.baseWidthInches + 0.1),
        yInches: piece.id === 'defender-armoured' ? 12 + index * (model.baseDepthInches + 0.1)
          : piece.id === 'attacker' ? 12 : 22 + Math.floor(index / 2) * (model.baseDepthInches + 0.1) }));
    }
    const runtime = runtimeFor(context, state);
    assert.equal(runtime.descriptor.currentProductAbilityExactCount, 1);
    const query = runtime.query(state, { queryKind: 'melee_modifiers', pieceId: 'attacker' });
    assert.equal(query.result.devastatingCharge.definitionId, impactId);
    assert.equal(query.result.devastatingCharge.impactDicePerEligibleModel, 4);
    assert.equal(query.result.devastatingCharge.hitThreshold, 3);
    const wrong = structuredClone(state);
    wrong.officialMeleeFamilySourceBundle.routes[0].impactDicePerEligibleModel = 99;
    assert.throws(() => runtimeFor(context, wrong), /MELEE_MODIFIER_SOURCE_MISMATCH/);
    const empty = structuredClone(state);
    delete empty.officialMeleeFamilySourceBundle;
    assert.throws(() => runtimeFor(context, empty), /CHARACTERISTIC_STATUS_DEFINITION_SELECTION_INVALID/);
    const weaponOnly = structuredClone(base);
    delete weaponOnly.officialReactionFamilySourceBundle;
    const weaponRuntime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: weaponOnly,
      definitionIds: [], includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true,
      weaponDefinitionIds: ['unit:immortal/left-phase-disruptor-assault-phase@1', 'unit:immortal/right-phase-disruptor-assault-phase@1'] });
    assert.equal(weaponRuntime.descriptor.currentProductAbilityExactCount, 2);
    const descriptorRef = await save('runtime.json', runtime.descriptor);
    const m = context.manifest;
    const manifest = createOfficialReleaseManifestV2({ releaseId, dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
      sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
      components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
    const product = registry();
    try {
      product.resolver.register(manifest);
      const resolved = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
      await save('authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
        scenario: { scale: 500, placementAndPhaseDeclared: true, fullMatch: false, standaloneSource: true } }));
    } finally { product.close(); }
    const evidenceRef = await save('compile.json', { candidatesBySide, audits: state.armyCompositionUpgradeAuditsBySide,
      sourceQuery: query, sourceOnlyAccepted: true, weaponOnlyAccepted: true, sourceTamperRejected: true,
      emptySourceRejected: true, productionSourceCalculatorsReused: true });
    return { evidenceRef, checkpointRef: output + 'authority.json' };
  } },
  { name: 'consume', openProduct, check: async product => {
    const { native, runtime } = product;
    const credentials = await native.create(roomId, product.authority);
    const initial = (await native.store.loadReplayBundle(roomId)).initialEnvelope.state;
    const actor = initial.pieces.find(row => row.id === 'attacker');
    const target = initial.pieces.find(row => row.id === 'defender-armoured');
    await native.commit({ roomId, credential: credentials.player2, operationKey: 'declare-charge',
      select: row => row.actionType === 'charge' && row.pieceId === 'attacker', parameters: () => ({
        leadingModelId: actor.models[0].id, targets: [{ unitId: target.id, modelId: target.models[0].id }] }) });
    await saveRoom(native, 'charge-roll-checkpoint.json');
    const contactX = Math.round(target.models[0].xInches * 1000)
      - Math.round(target.models[0].baseWidthInches * 500) - Math.round(actor.models[0].baseWidthInches * 500);
    await native.commit({ roomId, credential: credentials.player2, operationKey: 'resolve-charge',
      select: row => row.actionType === 'resolve_charge', parameters: () => ({ outcome: 'success',
        path: [{ xMilliInches: contactX, yMilliInches: 12000, elevation: 'ground', supportTerrainIds: [] }], placements: [] }) });
    const ready = await saveRoom(native, 'impact-ready-checkpoint.json');
    assert.equal(ready.envelope.state.pendingAction.sourceDefinitionId, impactId);
    assert.equal(ready.envelope.state.pendingAction.impactDice, 4);
    assert.equal(ready.envelope.state.pendingAction.baseHitThreshold, 3);
    const menu = runtime.enumerate(ready.envelope.state);
    const domain = menu.parameterDomains.find(row => row.actionType === 'resolve_impact');
    assert.ok(domain);
    const parameters = { allocations: domain.parameterSchema.eligibleModels.map(model => ({ modelId: model.modelId,
      targetUnitId: target.id, dice: model.impactDice })) };
    const expected = runtime.instantiate(ready.envelope.state, domain, parameters).action;
    const applied = await native.commit({ roomId, credential: credentials.player2, operationKey: 'declare-impact',
      select: row => row.domainId === domain.domainId, parameters: () => parameters });
    assert.deepEqual(applied.preview.core.action, expected);
    await saveRoom(native, 'hit-pool-checkpoint.json');
    const evidenceRef = await save('consume.json', { sourceDefinitionId: impactId, impactDice: 4, hitThreshold: 3,
      chargeAndResolveExecutedNatively: true, sourceMenuMatchesPreview: true, rollsChanged: false });
    return { evidenceRef, checkpointRef: output + 'hit-pool-checkpoint.json' };
  } },
  { name: 'successor', openProduct, check: async product => {
    const { native, runtime } = product;
    const credentials = await native.create(roomId, product.authority);
    let current;
    let impact;
    for (let step = 0; step < 8; step++) {
      current = await native.store.loadRoom(roomId);
      const state = current.envelope.state;
      impact = state.log.flatMap(row => row.events || []).find(row => row.type === 'impact_damage');
      if (impact) break;
      const menu = runtime.enumerate(state);
      const casualty = menu.parameterDomains.find(row => row.parameterSchema.required.includes('casualtySelectionHash'));
      if (casualty) {
        await saveRoom(native, 'casualty-checkpoint.json');
        const chosen = await native.commit({ roomId, credential: credentials[state.activeSideKey],
          operationKey: 'casualty-' + current.stateRevision, select: row => row.domainId === casualty.domainId,
          parameters: row => ({ casualtySelectionHash: row.parameterSchema.casualtySelectionHash.enum[0] }) });
        assert.equal(chosen.preview.core.chanceTicket, null);
      } else {
        assert.equal(menu.candidates.length, 1);
        await saveRoom(native, 'pool-' + current.stateRevision + '-checkpoint.json');
        await native.commit({ roomId, credential: credentials[state.activeSideKey],
          operationKey: 'pool-' + current.stateRevision, kind: 'finite', select: () => true });
      }
    }
    assert.ok(impact, 'IMPACT did not reach its real damage successor');
    assert.equal(impact.stages.hitThreshold, 3);
    assert.equal(current.envelope.state.pendingOfficialMeleePoolChoice, undefined);
    assert.equal(current.envelope.state.pendingAction, undefined);
    if (current.envelope.state.activeSideKey === 'player2') {
      await native.commit({ roomId, credential: credentials.player2, operationKey: 'finish-activation',
        select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
    }
    current = await saveRoom(native, 'checkpoint.json');
    assert.equal(current.envelope.state.activeSideKey, 'player1');
    const menu = await native.room.legalSpace({ roomId, seatToken: credentials.player1.seatToken });
    assert.equal(menu.ok, true, JSON.stringify(menu));
    assert.ok(menu.legalSpace.parameterDomains.length || menu.legalSpace.finiteActions.length);
    const evidenceRef = await save('successor.json', { revision: current.stateRevision, impact, nextSide: 'player1',
      nextMenuAvailable: true, pieces: current.envelope.state.pieces.map(row => ({ id: row.id, models: row.currentModels,
        supply: row.currentSupply, damageMarker: row.damageMarker })) });
    return { evidenceRef, checkpointRef: output + 'checkpoint.json' };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const { native } = product;
    await native.create(roomId, product.authority);
    const current = await native.store.loadRoom(roomId);
    const bundle = await native.store.loadReplayBundle(roomId);
    const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const checkpoints = (await fs.readdir(directory)).filter(name => name.endsWith('checkpoint.json'));
    for (const name of checkpoints) {
      const checkpoint = await read(output + name);
      const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope,
        journal: receipts.slice(0, checkpoint.envelope.stateRevision) });
      assert.equal(replay.ok, true, JSON.stringify(replay));
      assert.deepEqual(replay.envelope, checkpoint.envelope);
    }
    assert.deepEqual(current.envelope, (await read(output + 'checkpoint.json')).envelope);
    const priorProduct = registry(path.join(root, phase));
    try {
      const context = await priorProduct.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-immortal-phase-weapons-v1', purpose: 'ability_component' });
      const authority = await read(phase + 'authority.json');
      const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state,
        definitionIds: [], includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true,
        includeArmourReactions: true, weaponDefinitionIds: ['unit:immortal/left-phase-disruptor-assault-phase@1',
          'unit:immortal/right-phase-disruptor-assault-phase@1'] });
      assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
      const old = openWave3EngineeringRoomV1({ directory: path.join(root, phase), filename: 'room.sqlite',
        rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
      try {
        const id = 'wave2-immortal-phase-weapons';
        const before = await old.store.loadRoom(id);
        await old.restoreDependencies(id, authority);
        const oldBundle = await old.store.loadReplayBundle(id);
        const oldReceipts = oldBundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const replay = old.engine.replay({ initialEnvelope: oldBundle.initialEnvelope, journal: oldReceipts });
        assert.equal(replay.ok, true, JSON.stringify(replay));
        assert.deepEqual(replay.envelope, before.envelope);
        assert.deepEqual(await old.store.loadRoom(id), before);
        const evidenceRef = await save('cold-recovery.json', { revision: current.stateRevision,
          receipts: receipts.length, checkpoints, fullReplayExact: true,
          legacyPhaseReceipts: oldReceipts.length, legacyPhaseRoomUnchanged: true, legacyPhaseReplayExact: true,
          earlierPhotonCompatibilityRef: phase + 'cold-recovery.json' });
        return { evidenceRef, checkpointRef: evidenceRef };
      } finally { old.close(); }
    } finally { priorProduct.close(); }
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;
