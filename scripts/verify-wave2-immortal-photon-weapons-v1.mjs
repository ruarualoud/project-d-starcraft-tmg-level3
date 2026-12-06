import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const prior = parent + 'immortal-armour-reaction/';
const output = parent + 'immortal-photon-weapons/';
const directory = path.join(root, output);
const weapons = ['Left Photon Disruptor', 'Right Photon Disruptor'];
const weaponIds = ['unit:immortal/left-photon-disruptor-assault-phase@1', 'unit:immortal/right-photon-disruptor-assault-phase@1'];
const roomId = id => 'wave2-immortal-photon-' + id;
const releaseId = 'wave3-u83-c84-r50-immortal-photon-weapons-v1';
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
  const context = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
  const authority = await read(output + 'authority.json');
  const runtime = runtimeFor(context, authority.state);
  assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
  return { ...product, context, authority, runtime, async branch(id) {
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { native, runtime, authority, close: () => native.close() };
  } };
}
async function settleCasualty(branch, id, credentials, prefix) {
  for (let step = 0; step < 4; step++) {
    const current = await branch.native.store.loadRoom(roomId(id));
    const state = current.envelope.state;
    if (!state.pendingCurrentProductRangedCasualtyChoice) return current;
    const menu = branch.runtime.enumerate(state);
    const domain = menu.parameterDomains.find(row => row.sourceDomain?.resolutionStage === 'defender_casualty_selection'
      || row.parameterSchema.required.includes('casualtySelectionHash'));
    assert.ok(domain);
    await save(id + '/' + prefix + '-casualty-checkpoint.json', { envelope: current.envelope });
    const applied = await branch.native.commit({ roomId: roomId(id), credential: credentials[state.activeSideKey],
      operationKey: prefix + '-casualty-' + current.stateRevision,
      select: row => row.domainId === domain.domainId,
      parameters: row => ({ casualtySelectionHash: row.parameterSchema.casualtySelectionHash.enum[0] }) });
    assert.equal(applied.preview.core.chanceTicket, null);
  }
  assert.fail('Actual casualty selection did not settle');
}
async function shoot(branch, id, credentials, weaponIndex) {
  const prefix = weaponIndex === 0 ? 'left' : 'right';
  const previous = await saved(id + '/' + prefix + '-result.json');
  if (previous) return previous;
  const { native, runtime } = branch;
  const current = await native.store.loadRoom(roomId(id));
  const beforeFile = id + '/' + prefix + '-before.json';
  const before = await saved(beforeFile) || { envelope: current.envelope };
  if (!await saved(beforeFile)) await save(beforeFile, before);
  const query = runtime.query(before.envelope.state, { queryKind: 'ranged_attack_preview', pieceId: 'target',
    weaponName: weapons[weaponIndex], parameters: { targetUnitId: 'actor' } });
  assert.equal(query.result.action.sourceDefinitionId, weaponIds[weaponIndex]);
  assert.deepEqual(await native.store.loadRoom(roomId(id)), current);
  const applied = await native.commit({ roomId: roomId(id), credential: credentials.player2,
    operationKey: prefix + '-shot', select: row => row.pieceId === 'target' && row.weaponName === weapons[weaponIndex],
    parameters: () => ({ targetUnitId: 'actor' }) });
  assert.deepEqual(applied.preview.core.action, query.result.action);
  const after = await settleCasualty(branch, id, credentials, prefix);
  const event = after.envelope.state.log.flatMap(row => row.events || [])
    .find(row => row.type === 'ranged_attack' && row.weaponName === weapons[weaponIndex]);
  assert.ok(event);
  assert.equal(event.stages.hit.dice, 4);
  assert.equal(event.stages.damage.damagePerDie, 2);
  assert.equal(event.stages.effects.surgeMatched, false);
  assert.equal(event.concentratedFire.maximumCasualties, 1);
  const beforeModels = before.envelope.state.pieces.find(row => row.id === 'actor').currentModels;
  const damage = event.stages.damage.totalDamage;
  const naturalKills = Math.floor(damage / 2);
  const kills = Math.min(naturalKills, 1, beforeModels);
  assert.equal(event.casualtyModelIds.length, kills);
  assert.equal(event.postDamageMarker, 0);
  assert.equal(event.concentratedFire.discardedOverflowDamage, damage - kills * 2);
  assert.equal(after.envelope.state.pieces.find(row => row.id === 'actor').currentModels, beforeModels - kills);
  const menu = branch.runtime.enumerate(after.envelope.state);
  if (weaponIndex === 0) {
    assert.ok(!menu.parameterDomains.some(row => row.weaponName === weapons[0]));
    assert.ok(menu.parameterDomains.some(row => row.weaponName === weapons[1]));
  }
  await save(id + '/' + prefix + '-checkpoint.json', { envelope: after.envelope });
  const result = { weapon: weapons[weaponIndex], definitionId: weaponIds[weaponIndex],
    revision: after.stateRevision, event, queryEqualsNative: true, idempotentReplayVerified: applied.idempotentReplayVerified,
    overflowObserved: event.concentratedFire.discardedOverflowDamage > 0 };
  await save(id + '/' + prefix + '-result.json', result);
  return result;
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: prior + 'use/authority.json',
  contractVersion: 'T28-W3-07-photon-ir-sequential-weapons-and-concentrated-fire-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const profile = context.dataset.recordsByKey['army_units:immortal'].payload;
    const evidenceRef = await save('read.json', { weapons: profile.upgrades.filter(row => weapons.includes(row.name)),
      scope: 'native_selected_photon_weapon_ir_and_casualty_cap_in_declared_skirmish_500', fullMatch: false,
      nativeSampleLimit: 4, modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef: 'scripts/verify-wave2-immortal-photon-weapons-v1.mjs#source-range-contract', openProduct: sourceProduct, check: async context => {
    const state = structuredClone((await read(prior + 'use/authority.json')).state);
    state.activeSideKey = 'player2';
    state.phaseFirstActorByRound['1:assault'].chosenFirstActorSideKey = 'player2';
    state.log = [];
    const runtime = runtimeFor(context, state);
    assert.equal(runtime.descriptor.currentProductAbilityExactCount, 3);
    assert.deepEqual(runtime.weaponBundle.definitionIds, [...weaponIds].sort());
    for (const [index, name] of weapons.entries()) {
      const row = runtime.weaponBundle.routes.find(row => row.definitionId === weaponIds[index]);
      assert.equal(row.profileKey, 'army_units:immortal::assault::' + name);
      const query = runtime.query(state, { queryKind: 'ranged_attack_preview', pieceId: 'target',
        weaponName: name, parameters: { targetUnitId: 'actor' } });
      assert.equal(query.result.action.sourceDefinitionId, weaponIds[index]);
      const bad = structuredClone(query.result.action);
      bad.sourceDefinitionId = weaponIds[1 - index];
      assert.throws(() => runtime.apply(state, bad, {}), /WEAPON_BINDING_INVALID/);
    }
    const longState = structuredClone(state);
    longState.pieces.find(row => row.id === 'actor').models.forEach(model => { model.xInches += 22; });
    const longQuery = runtime.query(longState, { queryKind: 'ranged_attack_preview', pieceId: 'target',
      weaponName: weapons[0], parameters: { targetUnitId: 'actor' } });
    const longContext = runtime.ranged.inspectContext(longState, longQuery.result.action.sourceAction);
    assert.equal(longContext.mechanicalPlan.normalRangeInches, 12);
    assert.equal(longContext.mechanicalPlan.maximumRangeInches, 16);
    assert.ok(longContext.geometry.modelAttackRows.every(row => row.rangeBand === 'extended'));
    assert.ok(longContext.profileForBatch.hitDice.every(die => die.hitThreshold === 4));
    const outside = structuredClone(state);
    outside.pieces.find(row => row.id === 'actor').models.forEach(model => { model.yInches += 19; });
    assert.ok(!runtime.enumerate(outside).parameterDomains.some(row => row.weaponName === weapons[0]));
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
        scenario: { scale: 500, fullMatch: false, placementAndPhaseDeclared: true, nativeSampleLimit: 4 } }));
    } finally { product.close(); }
    const evidenceRef = await save('compile.json', { sourceRosterRef: prior + 'use/authority.json',
      weaponSourceBundle: runtime.weaponBundle, irDefinitionsRegistered: 2, crossedBindingRejected: true,
      longRangeContext: { distanceInches: longContext.mechanicalPlan.distanceInches,
        rangeBand: longContext.mechanicalPlan.rangeBand, hitThresholds: longContext.profileForBatch.hitDice.map(row => row.hitThreshold) },
      outsideRangeRejected: true, rangeScenariosDeclaredAndReadOnly: true });
    return { evidenceRef, checkpointRef: output + 'authority.json' };
  } },
  { name: 'consume', openProduct, check: async product => {
    const cases = [];
    for (let sample = 1; sample <= 4; sample++) {
      const id = 'sample-' + sample;
      const prior = await saved(id + '/native.json');
      if (prior) {
        cases.push(prior);
        if (prior.overflowObserved) break;
        continue;
      }
      await fs.mkdir(path.join(directory, id), { recursive: true });
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), product.authority);
        const results = [];
        for (let weapon = 0; weapon < weapons.length; weapon++) results.push(await shoot(branch, id, credentials, weapon));
        const value = { id, shots: results, overflowObserved: results.some(row => row.overflowObserved) };
        await save(id + '/native.json', value); cases.push(value);
        if (value.overflowObserved) break;
      } finally { branch.close(); }
    }
    const evidenceRef = await save('consume.json', { cases, maximumSamples: 4,
      overflowObserved: cases.some(row => row.overflowObserved), diceChanged: false });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'successor', openProduct, check: async product => {
    const consumed = await read(output + 'consume.json');
    const cases = [];
    for (const sample of consumed.cases) {
      const id = sample.id;
      const previous = await saved(id + '/successor.json');
      if (previous) { cases.push(previous); continue; }
      const branch = await product.branch(id);
      try {
        const { native } = branch;
        const credentials = await native.create(roomId(id), product.authority);
        await native.commit({ roomId: roomId(id), credential: credentials.player2, operationKey: 'finish-activation',
          select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
        const current = await native.store.loadRoom(roomId(id));
        assert.equal(current.envelope.state.activeSideKey, 'player1');
        const menu = await native.room.legalSpace({ roomId: roomId(id), seatToken: credentials.player1.seatToken });
        assert.equal(menu.ok, true, JSON.stringify(menu));
        assert.ok(menu.legalSpace.parameterDomains.length || menu.legalSpace.finiteActions.length);
        await save(id + '/checkpoint.json', { envelope: current.envelope });
        const value = { id, revision: current.stateRevision, nextSide: 'player1', nextLegalSpaceAvailable: true,
          modelsRemaining: current.envelope.state.pieces.find(row => row.id === 'actor').currentModels };
        await save(id + '/successor.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('successor.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const cases = [];
    for (const sample of (await read(output + 'consume.json')).cases) {
      const id = sample.id;
      const branch = await product.branch(id);
      try {
        const { native } = branch;
        await native.create(roomId(id), product.authority);
        const current = await native.store.loadRoom(roomId(id));
        const bundle = await native.store.loadReplayBundle(roomId(id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (const file of ['left-casualty-checkpoint.json', 'left-checkpoint.json', 'right-casualty-checkpoint.json',
          'right-checkpoint.json', 'checkpoint.json']) {
          const checkpoint = await saved(id + '/' + file);
          if (!checkpoint) continue;
          const expected = checkpoint.envelope;
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(current.envelope, (await read(output + id + '/checkpoint.json')).envelope);
        cases.push({ id, revision: current.stateRevision, receipts: receipts.length, fullReplayExact: true });
      } finally { branch.close(); }
    }
    const legacyProduct = registry(path.join(root, prior));
    const legacyCases = [];
    try {
      for (const id of ['use', 'decline']) {
        const context = await legacyProduct.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-immortal-armour-reaction-' + id + '-v1',
          purpose: 'ability_component' });
        const authority = await read(prior + id + '/authority.json');
        const runtime = runtimeFor(context, authority.state, []);
        assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
        const native = openWave3EngineeringRoomV1({ directory: path.join(root, prior, id), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const oldId = 'wave2-immortal-armour-reaction-' + id;
          const before = await native.store.loadRoom(oldId);
          await native.restoreDependencies(oldId, authority);
          const bundle = await native.store.loadReplayBundle(oldId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, before.envelope);
          assert.deepEqual(await native.store.loadRoom(oldId), before);
          legacyCases.push({ id, receipts: receipts.length, fullReplayExact: true, originalRoomUnchanged: true });
        } finally { native.close(); }
      }
    } finally { legacyProduct.close(); }
    const evidenceRef = await save('cold-recovery.json', { cases, legacyCases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;
