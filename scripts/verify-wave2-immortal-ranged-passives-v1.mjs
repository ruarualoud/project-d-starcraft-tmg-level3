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
const prior = parent + 'immortal-phase-weapons/';
const output = parent + 'immortal-ranged-passives/';
const directory = path.join(root, output);
const definitionIds = ['unit:immortal/fury-unyielding-assault-phase@1', 'unit:immortal/for-the-ancients-assault-phase@1'];
const weaponIds = ['unit:immortal/left-photon-disruptor-assault-phase@1', 'unit:immortal/right-photon-disruptor-assault-phase@1'];
const weapons = ['Left Photon Disruptor', 'Right Photon Disruptor'];
const specs = [{ id: 'same-marker', precision: 0, criticalHit: 1 }, { id: 'far', precision: 1, criticalHit: 0 }];
const releaseId = id => 'wave3-u83-c84-r50-immortal-ranged-passives-' + id + '-v1';
const roomId = id => 'wave2-immortal-ranged-passives-' + id;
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
  try { return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-immortal-phase-weapons-v1', purpose: 'ability_component' }); }
  finally { product.close(); }
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state, definitionIds,
    includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true, weaponDefinitionIds: weaponIds });
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec, id = spec.id) {
    const context = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'ability_component' });
    const authority = await read(output + spec.id + '/authority.json');
    const runtime = runtimeFor(context, authority.state);
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    await fs.mkdir(path.join(directory, id), { recursive: true });
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, close: () => native.close() };
  } };
}
function target(state) { return state.pieces.find(row => row.id === 'defender-biological'); }
function actor(state) { return state.pieces.find(row => row.id === 'attacker'); }
function placeAtUnitGap(state, gap) {
  const defender = target(state);
  const closestX = Math.max(...defender.models.map(model => model.xInches));
  actor(state).models[0].xInches = closestX + defender.models[0].baseWidthInches / 2
    + actor(state).models[0].baseWidthInches / 2 + gap;
}
function placeAtMarkerGap(state, marker, gap) {
  const defender = target(state);
  const radius = marker.diameterMillimeters / 25.4 / 2;
  const width = defender.models[0].baseWidthInches;
  const rightmost = marker.xInches - radius - width / 2 - gap;
  defender.models.forEach((model, index) => { model.xInches = rightmost - (1 - index % 2) * (width + 0.1); });
}
function createScene(context, spec, preflight, original, base, purchased = true) {
  const candidatesBySide = structuredClone(preflight.candidatesBySide);
  candidatesBySide.player2.units[0].upgrades = purchased
    ? [{ upgradeName: 'Fury Unyielding' }, { upgradeName: 'For the Ancients' }] : [];
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: original.officialRosterDisclosureDataBundle, characteristicDefinitionIds: definitionIds });
  const marker = structuredClone(original.board.missionMarkers.find(row => row.number === 4));
  const state = { ...roster.state, round: 1, phase: 'assault', activeSideKey: 'player2', firstPlayerSideKey: 'player1',
    engagementScale: 'Skirmish', armyBuildingEngagementScale: 'Skirmish', log: [],
    board: { ...structuredClone(base.board), missionMarkers: spec.id === 'same-marker' ? [marker] : [],
      missionMarkerControlGeometry: structuredClone(original.board.missionMarkerControlGeometry) },
    officialModelGapTransitPolicy: structuredClone(base.officialModelGapTransitPolicy),
    officialStatusStayInPlayDataBundle: structuredClone(base.officialStatusStayInPlayDataBundle),
    officialMissionRuntimeDescriptor: structuredClone(base.officialMissionRuntimeDescriptor),
    supplyLossLedger: createOfficialSupplyLossLedgerV1({ round: 1, rulesRuntimeHash: base.officialMissionRuntimeDescriptor.runtimeHash }),
    phaseFirstActorByRound: { '1:assault': { round: 1, phase: 'assault', chosenFirstActorSideKey: 'player2' } } };
  for (const piece of state.pieces) {
    piece.isOnField = true;
    piece.isInReserves = false;
    piece.deploymentStatus = 'declared_engineering_placement';
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: piece.id === 'defender-armoured' ? 29 + index * (model.baseWidthInches + 0.1)
        : piece.id === 'attacker' ? 20 : 10 + index % 2 * (model.baseWidthInches + 0.1),
      yInches: piece.id === 'defender-armoured' ? 28 : 12 + Math.floor(index / 2) * (model.baseDepthInches + 0.1) }));
  }
  if (spec.id === 'same-marker') {
    actor(state).models[0].xInches = marker.xInches + marker.diameterMillimeters / 25.4 / 2
      + actor(state).models[0].baseWidthInches / 2 + 2;
    placeAtMarkerGap(state, marker, 2);
  } else placeAtUnitGap(state, 9);
  return { state, candidatesBySide };
}
function projection(runtime, state, extra = {}) {
  return runtime.query(state, { queryKind: 'characteristic_status_projection', pieceId: 'attacker',
    context: { targetPieceId: 'defender-biological', attackKind: 'ranged', weaponName: weapons[0], ...extra } });
}
function inspectShot(runtime, state, expected) {
  const before = JSON.stringify(state);
  const facts = projection(runtime, state);
  assert.equal(facts.result.precision, expected.precision);
  assert.equal(facts.result.criticalHit, expected.criticalHit);
  const query = runtime.query(state, { queryKind: 'ranged_attack_preview', pieceId: 'attacker', weaponName: weapons[0],
    parameters: { targetUnitId: 'defender-biological' } });
  const inner = query.result.action.sourceAction;
  const action = inner.attackAction || inner;
  assert.equal(action.rangedPlan.activePrecisionValue, expected.precision);
  assert.equal(action.rangedPlan.activeCriticalHitValue, expected.criticalHit);
  const context = runtime.ranged.inspectContext(state, action);
  assert.equal(context.profileForBatch.precision, expected.precision);
  assert.equal(context.profileForBatch.criticalHit, expected.criticalHit);
  assert.equal(JSON.stringify(state), before);
  return { facts, query, action, context };
}
function fixedResolution(runtime, state, action, firstHit) {
  const layout = runtime.ranged.inspectContext(state, action).mechanicalPlan.chance.layout;
  const rolls = [firstHit, ...Array(layout.hit - 1).fill(6), ...Array(layout.surge).fill(1),
    ...Array(layout.armour).fill(6), ...Array(layout.evade).fill(1)];
  const declined = runtime.ranged.resolveChance(state, action, { chanceReveals: rolls });
  const selected = action.rangedPlan.activePrecisionValue
    ? runtime.ranged.resolveChance(state, action, { chanceReveals: rolls, precisionConvertedFailedHitDieIndices: [0] }) : null;
  return { fixedRollCounterfactual: true, nativeReceiptCreated: false, rolls,
    declined: declined.resolution, selected: selected?.resolution || null };
}
function choosePrecision(domain) {
  assert.deepEqual(domain.parameterSchema.required, ['convertedFailedHitDieIndices']);
  const field = domain.parameterSchema.convertedFailedHitDieIndices;
  return { convertedFailedHitDieIndices: field.items.enum.slice(0, field.maxItems) };
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'source-red.json',
  contractVersion: 'T28-W3-07-conditional-ranged-passives-source-query-native-choice-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const source = context.dataset.recordsByKey['army_units:immortal'].payload.upgrades
      .filter(row => ['Fury Unyielding', 'For the Ancients'].includes(row.name));
    assert.equal(source.length, 2);
    for (const row of source) { assert.equal(row.costS, 20); assert.equal(row.costL, 20); }
    const evidenceRef = await save('read.json', { source, sourceRed: await read(output + 'source-red.json'),
      scope: 'declared_skirmish_500_two_conditional_passive_sources', fullMatch: false,
      modelCalls: 0, maximumFarNativeSamples: 3 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef: 'scripts/verify-wave2-immortal-ranged-passives-v1.mjs#fixed-roll-host-option-name', openProduct: sourceProduct, check: async context => {
    const preflight = await read(prior + 'candidate-preflight.json');
    const original = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state;
    const base = (await read(prior + 'authority.json')).state;
    const cases = [];
    for (const spec of specs) {
      const { state, candidatesBySide } = createScene(context, spec, preflight, original, base);
      const runtime = runtimeFor(context, state);
      assert.deepEqual(runtime.bundle, state.officialCharacteristicStatusFamilySourceBundle);
      assert.equal(runtime.descriptor.runtimeVersion, '3.8.0');
      assert.equal(runtime.descriptor.currentProductAbilityExactCount, 4);
      assert.equal(state.armyCompositionUpgradeAuditsBySide.player2.armyResourceBudgetResult.mineralSpent, 320);
      const inspected = inspectShot(runtime, state, spec);
      const fixed = fixedResolution(runtime, state, inspected.action, spec.id === 'far' ? 1 : 6);
      if (spec.id === 'far') {
        assert.equal(fixed.selected.stages.hit.hits, fixed.declined.stages.hit.hits + 1);
        assert.deepEqual(fixed.selected.stages.hit.convertedFailedHitDieIndices, [0]);
      } else {
        assert.equal(fixed.declined.stages.effects.bypassedArmourHits, 1);
        assert.equal(fixed.declined.stages.damage.totalDamage, 2);
      }
      const descriptorRef = await save(spec.id + '/runtime.json', runtime.descriptor);
      const m = context.manifest;
      const manifest = createOfficialReleaseManifestV2({ releaseId: releaseId(spec.id), dataset: context.dataset, snapshot: context.snapshot,
        sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
        sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
        components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: '3.8.0',
          integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
      const product = registry();
      try {
        product.resolver.register(manifest);
        const resolved = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'ability_component' });
        await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
          scenario: { scale: 500, fullMatch: false, placementAndPhaseDeclared: true, conditions: spec,
            maximumFarNativeSamples: 3 } }));
      } finally { product.close(); }
      cases.push({ id: spec.id, candidatesBySide, audits: state.armyCompositionUpgradeAuditsBySide,
        facts: inspected.facts, action: inspected.action, fixed });
      const unpurchased = createScene(context, spec, preflight, original, base, false).state;
      assert.equal(projection(runtime, unpurchased).result.precision, 0);
      assert.equal(projection(runtime, unpurchased).result.criticalHit, 0);
      if (spec.id === 'same-marker') {
        const unpurchasedShot = inspectShot(runtime, unpurchased, { precision: 0, criticalHit: 0 });
        assert.equal(fixedResolution(runtime, unpurchased, unpurchasedShot.action, 6).declined.stages.damage.totalDamage, 0);
        const removed = structuredClone(state);
        removed.board.missionMarkers[0].isRemoved = true;
        assert.equal(projection(runtime, removed).result.criticalHit, 0);
        const outside = structuredClone(state);
        placeAtMarkerGap(outside, outside.board.missionMarkers[0], 3.05);
        assert.equal(projection(runtime, outside).result.criticalHit, 0);
        const exact = structuredClone(state);
        placeAtMarkerGap(exact, exact.board.missionMarkers[0], 3);
        assert.equal(projection(runtime, exact).result.criticalHit, 1);
      } else {
        const exact = structuredClone(state);
        placeAtUnitGap(exact, 8);
        assert.equal(projection(runtime, exact).result.precision, 0);
        const beyond = structuredClone(state);
        placeAtUnitGap(beyond, 8.05);
        assert.equal(projection(runtime, beyond).result.precision, 1);
        const separate = structuredClone(state);
        separate.board.missionMarkers = [1, 4].map(number => structuredClone(original.board.missionMarkers.find(row => row.number === number)));
        separate.board.missionMarkers[0].xInches = actor(separate).models[0].xInches;
        separate.board.missionMarkers[1].xInches = target(separate).models[0].xInches;
        separate.board.missionMarkers.forEach(marker => { marker.yInches = 12; });
        const measured = projection(runtime, separate).result;
        const fury = measured.conditionalWeaponChecks.find(row => row.definitionId === definitionIds[0]);
        assert.equal(fury.applies, false);
        assert.ok(fury.markerChecks.some(row => row.attackerWithin));
        assert.ok(fury.markerChecks.some(row => row.targetWithin));
        await save('different-markers.json', measured);
      }
      const phase = structuredClone(state);
      phase.phase = 'combat';
      assert.equal(projection(runtime, phase).result.precision, 0);
      assert.equal(projection(runtime, phase).result.criticalHit, 0);
      const melee = projection(runtime, state, { attackKind: 'close_combat', weaponName: 'Stomp' });
      assert.equal(melee.result.precision, 0); assert.equal(melee.result.criticalHit, 0);
      assert.equal(projection(runtime, state, { distanceInches: -999 }).result.precision, spec.precision);
    }
    const evidenceRef = await save('compile.json', { cases, queryUsesAuthoritativeGeometry: true,
      purchasedAndUnpurchasedBuilderCases: true, sameMarkerIdentityRequired: true, boundaryChecksPassed: true,
      fixedRollsAreNotNativeHistory: true });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'consume', openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      for (let sample = 1; sample <= (spec.id === 'far' ? 3 : 1); sample++) {
        const id = spec.id + '-sample-' + sample;
        const prior = await saved(id + '/native.json');
        if (prior) { cases.push(prior); if (spec.id !== 'far' || prior.precisionSelectionObserved) break; continue; }
        const branch = await product.branch(spec, id);
        try {
          const { native, runtime } = branch;
          const credentials = await native.create(roomId(id), branch.authority);
          const shots = [];
          for (const [index, weaponName] of weapons.entries()) {
            const operationKey = index === 0 ? 'left' : 'right';
            const completed = await saved(id + '/' + operationKey + '-result.json');
            if (completed) { shots.push(completed); continue; }
            const shot = await commitWave3RangedBatchV1({ directory: path.join(directory, id), native, runtime,
              roomId: roomId(id), credentials, attackerSideKey: 'player2', attackerPieceId: 'attacker',
              targetPieceId: 'defender-biological', weaponName, operationKey, selectPoolParameters: choosePrecision });
            assert.equal(shot.event.stages.effects.criticalHitCapacity, spec.criticalHit);
            assert.equal(shot.event.stages.effects.precisionValue, spec.precision);
            assert.equal(shot.query.result.action.sourceDefinitionId, weaponIds[index]);
            const value = { weaponName, revision: shot.after.stateRevision, event: shot.event,
              queryEqualsNative: true, idempotentReplayVerified: shot.committed.idempotentReplayVerified };
            await save(id + '/' + operationKey + '-result.json', value); shots.push(value);
          }
          const value = { id, specId: spec.id, shots,
            precisionSelectionObserved: shots.some(row => row.event.stages.hit.convertedFailedHitDieIndices.length > 0) };
          await save(id + '/native.json', value); cases.push(value);
          if (spec.id !== 'far' || value.precisionSelectionObserved) break;
        } finally { branch.close(); }
      }
    }
    assert.ok(cases.some(row => row.specId === 'far' && row.precisionSelectionObserved), 'bounded samples did not cover actual Precision choice');
    const evidenceRef = await save('consume.json', { cases, actualDiceChanged: false });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'successor', openProduct, check: async product => {
    const cases = [];
    for (const sample of (await read(output + 'consume.json')).cases) {
      const previous = await saved(sample.id + '/successor.json');
      if (previous) { cases.push(previous); continue; }
      const spec = specs.find(row => row.id === sample.specId);
      const branch = await product.branch(spec, sample.id);
      try {
        const { native } = branch;
        const credentials = await native.create(roomId(sample.id), branch.authority);
        await native.commit({ roomId: roomId(sample.id), credential: credentials.player2, operationKey: 'finish-activation',
          select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
        const current = await native.store.loadRoom(roomId(sample.id));
        assert.equal(current.envelope.state.activeSideKey, 'player1');
        const menu = await native.room.legalSpace({ roomId: roomId(sample.id), seatToken: credentials.player1.seatToken });
        assert.equal(menu.ok, true, JSON.stringify(menu));
        assert.ok(menu.legalSpace.parameterDomains.length || menu.legalSpace.finiteActions.length);
        await save(sample.id + '/checkpoint.json', { envelope: current.envelope });
        const value = { id: sample.id, specId: sample.specId, revision: current.stateRevision,
          nextSide: 'player1', nextMenuAvailable: true, models: target(current.envelope.state).currentModels };
        await save(sample.id + '/successor.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('successor.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const cases = [];
    for (const sample of (await read(output + 'consume.json')).cases) {
      const branch = await product.branch(specs.find(row => row.id === sample.specId), sample.id);
      try {
        const { native } = branch;
        await native.create(roomId(sample.id), branch.authority);
        const bundle = await native.store.loadReplayBundle(roomId(sample.id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const checkpoints = (await fs.readdir(path.join(directory, sample.id))).filter(name => name.endsWith('checkpoint.json'));
        for (const name of checkpoints) {
          const checkpoint = await read(output + sample.id + '/' + name);
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope,
            journal: receipts.slice(0, checkpoint.envelope.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, checkpoint.envelope);
        }
        assert.deepEqual((await native.store.loadRoom(roomId(sample.id))).envelope, (await read(output + sample.id + '/checkpoint.json')).envelope);
        cases.push({ id: sample.id, receipts: receipts.length, checkpoints, fullReplayExact: true });
      } finally { branch.close(); }
    }
    const legacy = [];
    for (const config of [
      { folder: prior, releaseId: 'wave3-u83-c84-r50-immortal-phase-weapons-v1', roomId: 'wave2-immortal-phase-weapons',
        options: { definitionIds: [], includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true,
          includeArmourReactions: true, weaponDefinitionIds: ['unit:immortal/left-phase-disruptor-assault-phase@1',
            'unit:immortal/right-phase-disruptor-assault-phase@1'] } },
      { folder: parent + 'ranged-precision/', releaseId: 'wave3-u83-c84-r50-ranged-precision-v1', roomId: 'wave3-goliath-precision',
        options: { definitionIds: ['unit:goliath/ares-class-targeting-system-any-phase@1'], includeRanged: true, includePrecisionChoices: true } },
    ]) {
      const previous = registry(path.join(root, config.folder));
      try {
        const context = await previous.resolver.resolve({ releaseId: config.releaseId, purpose: 'ability_component' });
        const authority = await read(config.folder + 'authority.json');
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state, ...config.options });
        assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
        const native = openWave3EngineeringRoomV1({ directory: path.join(root, config.folder), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const before = await native.store.loadRoom(config.roomId);
          await native.restoreDependencies(config.roomId, authority);
          const bundle = await native.store.loadReplayBundle(config.roomId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, before.envelope);
          assert.deepEqual(await native.store.loadRoom(config.roomId), before);
          legacy.push({ roomId: config.roomId, receipts: receipts.length, originalRoomUnchanged: true, fullReplayExact: true });
        } finally { native.close(); }
      } finally { previous.close(); }
    }
    const evidenceRef = await save('cold-recovery.json', { cases, legacy });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;
