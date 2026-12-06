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
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1, commitWave3RangedBatchV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const prior = parent + 'immortal-armour-reaction/';
const photon = parent + 'immortal-photon-weapons/';
const output = parent + 'immortal-phase-weapons/';
const directory = path.join(root, output);
const weapons = ['Left Phase Disruptor', 'Right Phase Disruptor'];
const weaponIds = ['unit:immortal/left-phase-disruptor-assault-phase@1', 'unit:immortal/right-phase-disruptor-assault-phase@1'];
const releaseId = 'wave3-u83-c84-r50-immortal-phase-weapons-v1';
const roomId = 'wave2-immortal-phase-weapons';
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
  const product = registry(path.join(root, prior));
  try { return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-immortal-armour-reaction-use-v1',
    purpose: 'ability_component' }); } finally { product.close(); }
}
function runtimeFor(context, state, definitions = weaponIds) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state, definitionIds: [],
    includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true,
    weaponDefinitionIds: definitions });
}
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
function createScene(context, candidates, base, legacyDisclosurePolicy) {
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide: candidates,
    legacyDisclosurePolicy,
    reactionDefinitionIds: base.officialReactionFamilySourceBundle.definitionIds });
  const state = { ...roster.state, round: 1, phase: 'assault', activeSideKey: 'player2', firstPlayerSideKey: 'player1',
    engagementScale: candidates.player1.scaleId, armyBuildingEngagementScale: candidates.player1.scaleId,
    board: structuredClone(base.board), log: [], officialFaqReactionPolicy: structuredClone(base.officialFaqReactionPolicy),
    officialModelGapTransitPolicy: structuredClone(base.officialModelGapTransitPolicy),
    officialStatusStayInPlayDataBundle: structuredClone(base.officialStatusStayInPlayDataBundle),
    officialMissionRuntimeDescriptor: structuredClone(base.officialMissionRuntimeDescriptor),
    supplyLossLedger: createOfficialSupplyLossLedgerV1({ round: 1,
      rulesRuntimeHash: base.officialMissionRuntimeDescriptor.runtimeHash }),
    phaseFirstActorByRound: { '1:assault': { round: 1, phase: 'assault', chosenFirstActorSideKey: 'player2' } } };
  for (const piece of state.pieces) {
    piece.isOnField = true;
    piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: (piece.id === 'attacker' ? 17 : 10) + index % 2 * (model.baseWidthInches + 0.1),
      yInches: (piece.id === 'defender-biological' ? 22 : 12) + Math.floor(index / 2) * (model.baseDepthInches + 0.1) }));
  }
  state.pieces.find(row => row.id === 'attacker').statuses = ['Shielded'];
  return { state, audits: state.armyCompositionUpgradeAuditsBySide };
}
function checkFixedRolls(runtime, state, targetUnitId, expectedArmoured) {
  const query = runtime.query(state, { queryKind: 'ranged_attack_preview', pieceId: 'attacker',
    weaponName: weapons[0], parameters: { targetUnitId } });
  const action = query.result.action.sourceAction;
  const context = runtime.ranged.inspectContext(state, action);
  assert.equal(context.mechanicalPlan.normalRangeInches, 12);
  assert.equal(context.mechanicalPlan.maximumRangeInches, 12);
  const layout = context.mechanicalPlan.chance.layout;
  const rolls = [...Array(layout.hit).fill(6), ...Array(layout.surge).fill(3),
    ...Array(layout.armour).fill(1), ...Array(layout.evade).fill(1)];
  const result = runtime.ranged.resolveChance(state, action, { chanceReveals: rolls });
  const stages = result.resolution.stages;
  assert.equal(stages.hit.dice, 4);
  assert.equal(stages.effects.surgeMatched, expectedArmoured);
  assert.equal(stages.effects.pierceMatched, expectedArmoured);
  assert.equal(stages.damage.damagePerDie, expectedArmoured ? 3 : 1);
  assert.equal(stages.damage.totalDamage, expectedArmoured ? 12 : 4);
  assert.equal(result.casualtyDomain.maximumCasualties, undefined);
  return { targetUnitId, sourceAction: action, profile: context.profile, rolls,
    resolution: result.resolution, casualtyDomain: result.casualtyDomain,
    counterfactualFixedRolls: true, nativeReceiptCreated: false };
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'candidate-preflight.json',
  contractVersion: 'T28-W3-07-paid-phase-ir-conditional-armoured-and-native-sequence-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const preflight = await read(output + 'candidate-preflight.json');
    assert.equal(preflight.sourceDatasetHash, context.dataset.datasetHash);
    assert.equal(preflight.verdicts.player1.status, 'legal');
    assert.equal(preflight.verdicts.player2.status, 'legal');
    const source = context.dataset.recordsByKey['army_units:immortal'].payload;
    const upgrades = source.upgrades.filter(row => weapons.includes(row.name));
    assert.equal(upgrades.length, 2);
    const evidenceRef = await save('read.json', { upgrades, sourceDatasetHash: context.dataset.datasetHash,
      scope: 'declared_skirmish_500_phase_weapon_ir_native_batches_and_cold_recovery',
      fullMatch: false, modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef: 'scripts/verify-wave2-immortal-phase-weapons-v1.mjs#base-edge-outside-range', openProduct: sourceProduct, check: async context => {
    const preflight = await read(output + 'candidate-preflight.json');
    const base = (await read(prior + 'use/authority.json')).state;
    const original = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state;
    const { state, audits } = createScene(context, preflight.candidatesBySide, base, original.officialRosterDisclosureDataBundle);
    assert.equal(audits.player1.armyResourceBudgetResult.mineralSpent, 330);
    assert.equal(audits.player2.armyResourceBudgetResult.mineralSpent, 340);
    const runtime = runtimeFor(context, state);
    assert.equal(runtime.descriptor.currentProductAbilityExactCount, 3);
    assert.deepEqual(runtime.weaponBundle.definitionIds, [...weaponIds].sort());
    const menu = runtime.enumerate(state);
    assert.ok(!menu.parameterDomains.some(row => /Photon/.test(row.weaponName || '')));
    for (const [index, weaponName] of weapons.entries()) {
      assert.ok(menu.parameterDomains.some(row => row.weaponName === weaponName));
      const query = runtime.query(state, { queryKind: 'ranged_attack_preview', pieceId: 'attacker',
        weaponName, parameters: { targetUnitId: 'defender-armoured' } });
      assert.equal(query.result.action.sourceDefinitionId, weaponIds[index]);
      const crossed = structuredClone(query.result.action);
      crossed.sourceDefinitionId = weaponIds[1 - index];
      assert.throws(() => runtime.apply(state, crossed, {}), /WEAPON_BINDING_INVALID/);
    }
    const fixed = [checkFixedRolls(runtime, state, 'defender-armoured', true),
      checkFixedRolls(runtime, state, 'defender-biological', false)];
    const outside = structuredClone(state);
    outside.pieces.find(row => row.id === 'attacker').models[0].xInches = 30;
    assert.ok(!runtime.enumerate(outside).parameterDomains.some(row => weapons.includes(row.weaponName)));
    const descriptorRef = await save('runtime.json', runtime.descriptor);
    const m = context.manifest;
    const manifest = createOfficialReleaseManifestV2({ releaseId, dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef,
      snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef,
      referenceSources: m.source.references, sourcePolicy: m.source.policy,
      components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
    const product = registry();
    try {
      product.resolver.register(manifest);
      const resolved = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
      await save('authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
        scenario: { scale: 500, fullMatch: false, placementAndPhaseDeclared: true } }));
    } finally { product.close(); }
    const evidenceRef = await save('compile.json', { audits, weaponSourceBundle: runtime.weaponBundle,
      fixedRollComparisons: fixed, photonReplacementsVerified: true, crossedBindingRejected: true,
      range12OnlyVerified: true, longRangeAndConcentratedFireNotInherited: true });
    return { evidenceRef, checkpointRef: output + 'authority.json' };
  } },
  { name: 'consume', openProduct, check: async product => {
    const { native, runtime } = product;
    const credentials = await native.create(roomId, product.authority);
    const shots = [];
    for (const [index, weaponName] of weapons.entries()) {
      const operationKey = index === 0 ? 'left' : 'right';
      const completed = await saved(operationKey + '-result.json');
      if (completed) { shots.push(completed); continue; }
      const before = await saved(operationKey + '-before.json');
      const state = before?.envelope.state || (await native.store.loadRoom(roomId)).envelope.state;
      const targetPieceId = state.pieces.find(row => row.id === 'defender-armoured').currentModels > 0
        ? 'defender-armoured' : 'defender-biological';
      const shot = await commitWave3RangedBatchV1({ directory, native, runtime, roomId, credentials,
        attackerSideKey: 'player2', attackerPieceId: 'attacker', targetPieceId, weaponName, operationKey });
      assert.equal(shot.query.result.action.sourceDefinitionId, weaponIds[index]);
      assert.equal(shot.event.stages.hit.dice, 4);
      assert.equal(shot.event.stages.effects.pierceMatched, targetPieceId === 'defender-armoured');
      assert.equal(shot.event.stages.effects.surgeMatched, targetPieceId === 'defender-armoured');
      assert.equal(shot.event.stages.damage.damagePerDie, targetPieceId === 'defender-armoured' ? 3 : 1);
      assert.equal(shot.event.concentratedFire, undefined);
      const menu = runtime.enumerate(shot.after.envelope.state);
      assert.ok(!menu.parameterDomains.some(row => row.weaponName === weapons[0]));
      if (index === 0) assert.ok(menu.parameterDomains.some(row => row.weaponName === weapons[1]));
      const value = { operationKey, weaponName, targetPieceId, revision: shot.after.stateRevision, event: shot.event,
        queryEqualsNative: true, idempotentReplayVerified: shot.committed.idempotentReplayVerified,
        remainingUnits: shot.after.envelope.state.pieces.map(row => ({ id: row.id, models: row.currentModels,
          supply: row.currentSupply, damageMarker: row.damageMarker })) };
      await save(operationKey + '-result.json', value);
      shots.push(value);
    }
    const evidenceRef = await save('consume.json', { shots, diceChanged: false, nextBatchTargetChosenAfterPreviousResolution: true });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'successor', openProduct, check: async product => {
    const { native } = product;
    const credentials = await native.create(roomId, product.authority);
    await native.commit({ roomId, credential: credentials.player2, operationKey: 'finish-activation',
      select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
    const current = await native.store.loadRoom(roomId);
    assert.equal(current.envelope.state.activeSideKey, 'player1');
    const menu = await native.room.legalSpace({ roomId, seatToken: credentials.player1.seatToken });
    assert.equal(menu.ok, true, JSON.stringify(menu));
    assert.ok(menu.legalSpace.parameterDomains.length || menu.legalSpace.finiteActions.length);
    await save('checkpoint.json', { envelope: current.envelope });
    const evidenceRef = await save('successor.json', { revision: current.stateRevision, nextSide: 'player1', nextMenuAvailable: true });
    return { evidenceRef, checkpointRef: output + 'checkpoint.json' };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const { native } = product;
    await native.create(roomId, product.authority);
    const bundle = await native.store.loadReplayBundle(roomId);
    const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const checkpoints = [];
    for (const name of ['left-casualty-checkpoint.json', 'left-checkpoint.json', 'right-casualty-checkpoint.json',
      'right-checkpoint.json', 'checkpoint.json']) {
      const checkpoint = await saved(name);
      if (!checkpoint) continue;
      const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope,
        journal: receipts.slice(0, checkpoint.envelope.stateRevision) });
      assert.equal(replay.ok, true, JSON.stringify(replay));
      assert.deepEqual(replay.envelope, checkpoint.envelope);
      checkpoints.push(name);
    }
    assert.deepEqual((await native.store.loadRoom(roomId)).envelope, (await read(output + 'checkpoint.json')).envelope);
    const legacyProduct = registry(path.join(root, photon));
    const legacyCases = [];
    try {
      const context = await legacyProduct.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-immortal-photon-weapons-v1', purpose: 'ability_component' });
      const authority = await read(photon + 'authority.json');
      const runtime = runtimeFor(context, authority.state,
        ['unit:immortal/left-photon-disruptor-assault-phase@1', 'unit:immortal/right-photon-disruptor-assault-phase@1']);
      assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
      for (const id of ['sample-1', 'sample-2']) {
        const old = openWave3EngineeringRoomV1({ directory: path.join(root, photon, id), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const oldRoomId = 'wave2-immortal-photon-' + id;
          const before = await old.store.loadRoom(oldRoomId);
          await old.restoreDependencies(oldRoomId, authority);
          const journal = await old.store.loadReplayBundle(oldRoomId);
          const accepted = journal.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const replay = old.engine.replay({ initialEnvelope: journal.initialEnvelope, journal: accepted });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, before.envelope);
          assert.deepEqual(await old.store.loadRoom(oldRoomId), before);
          legacyCases.push({ id, receipts: accepted.length, fullReplayExact: true, originalRoomUnchanged: true });
        } finally { old.close(); }
      }
    } finally { legacyProduct.close(); }
    const evidenceRef = await save('cold-recovery.json', { revision: bundle.currentEnvelope?.stateRevision,
      receipts: receipts.length, checkpoints, fullReplayExact: true, legacyCases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;
