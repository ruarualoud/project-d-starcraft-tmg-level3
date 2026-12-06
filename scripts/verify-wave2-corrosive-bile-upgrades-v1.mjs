import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2, refreshOfficialReleaseRosterDerivedStateV2 }
  from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 }
  from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { resolveOfficialEffectiveCombatProfileV1 }
  from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { inspectOfficialCorrosiveBileUpgradesV1 }
  from '../packages/product-composition/official-corrosive-bile-upgrades-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'corrosive-bile-upgrades/';
const directory = path.join(root, output);
const definitionIds = ['unit:ravager/squadron-any-phase@1'];
const upgradeIds = ['unit:ravager/bloated-bile-ducts-any-phase@1', 'unit:ravager/potent-bile-assault-phase@1'];
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = stage => 'wave2-bile-upgrades-' + stage;
const releaseId = stage => 'wave3-bile-upgrades-' + stage + '-v1';
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: state, definitionIds, includeHits: true });

async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'corrosive-bile-producer'));
  try {
    return await product.resolver.resolve({
      releaseId: 'wave3-u83-c84-r50-corrosive-bile-producer-large-v1', purpose: 'area_ability_component' });
  } finally { product.close(); }
}
function candidates(compositionKind = 'large', upgrades = ['Bloated Bile Ducts', 'Potent Bile']) {
  return {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:zerg_swarm', tacticalCardRecordKeys: ['tactical_cards:accelerating_creep'],
      units: [{ unitInstanceId: 'ravagers', recordKey: 'army_units:ravager', compositionKind,
        upgrades: upgrades.map(upgradeName => ({ upgradeName })) }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: [],
      units: [{ unitInstanceId: 'stalkers', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] },
  };
}
async function makeState(context, compositionKind, upgrades) {
  const seed = (await read(parent + 'corrosive-bile-producer/large/authority.json')).state;
  const legacyDisclosurePolicy = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json'))
    .state.officialRosterDisclosureDataBundle;
  const roster = createOfficialReleaseRosterStateV2({ context,
    candidatesBySide: candidates(compositionKind, upgrades), legacyDisclosurePolicy,
    characteristicDefinitionIds: definitionIds, includeCorrosiveBile: true,
    includeCorrosiveBileDamage: true, corrosiveBileUpgradeDefinitionIds: upgradeIds });
  const state = { ...structuredClone(seed), ...roster.state, log: [] };
  for (const piece of state.pieces) {
    piece.isOnField = true;
    piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, {
      isOnField: true, xInches: piece.id === 'ravagers' ? 10 : 16.5,
      yInches: piece.id === 'ravagers' ? 10 + index * 3.75 : 11.875,
    }));
  }
  return refreshOfficialReleaseRosterDerivedStateV2({ context, state });
}
async function registerScene(context, state, stage, extra = {}) {
  const runtime = runtimeFor(context, state);
  const descriptorRef = await save(stage + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const manifest = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({
      releaseId: releaseId(stage), dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef,
      snapshotRef: manifest.source.snapshotRef, sourceRevisionRef: manifest.source.sourceRevisionRef,
      referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref: descriptorRef,
        version: runtime.descriptor.runtimeVersion, integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } },
    }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(stage), purpose: 'area_ability_component' });
    await save(stage + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
      scenario: { budget: 2000, fullRosterSpend: false, fullMatch: false, phase: state.phase,
        declaredInitialPlacements: true, ...extra } }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(stage) {
    const context = await product.resolver.resolve({ releaseId: releaseId(stage), purpose: 'area_ability_component' });
    const authority = await read(output + stage + '/authority.json');
    const runtime = runtimeFor(context, structuredClone(authority.state));
    assert.deepEqual(runtime.descriptor, await read(output + stage + '/runtime.json'));
    const folder = path.join(directory, stage);
    const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, folder, stage, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.stage));
  await save(branch.stage + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
function placement(runtime, state) {
  const domain = runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'set_corrosive_bile');
  assert.ok(domain, 'upgraded ability must be in the actual menu');
  const actor = state.pieces.find(piece => piece.id === 'ravagers');
  return { domain, parameters: {
    paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.choices[0],
    placements: actor.models.map(model => ({ modelId: model.id, xMilliInches: 12800,
      yMilliInches: Math.round(model.yInches * 1000) })),
  } };
}
function choose(runtime, state) {
  const menu = runtime.enumerate(state);
  const domain = menu.parameterDomains[0];
  if (!domain) {
    assert.equal(menu.candidates.length, 1);
    return { finite: Object.fromEntries(Object.entries(menu.candidates[0])
      .filter(([key]) => !['isEnabled', 'disabledReason', 'score', 'details'].includes(key))) };
  }
  const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
  const parameters = {};
  for (const field of schema.required) {
    const specification = schema[field];
    if (Object.hasOwn(specification, 'const')) parameters[field] = specification.const;
    else if (specification.items) parameters[field] = specification.items.enum.slice(0, specification.maxItems);
    else parameters[field] = specification.enum[0];
  }
  return { domain, parameters };
}
function phaseEnd(state) {
  const next = structuredClone(state);
  next.phase = 'assault';
  delete next.selectedRosterActivationWindow;
  for (const side of ['player1', 'player2']) next.players[side].passedPhases.assault = true;
  return next;
}
function fixedEnd(runtime, state) {
  let current = structuredClone(state);
  const events = [];
  for (let step = 0; step < 96; step++) {
    if (current.corrosiveBilePhaseEndCompletedRound === 1) return { state: current, events };
    const selected = choose(runtime, current);
    const action = selected.domain ? runtime.instantiate(current, selected.domain, selected.parameters).action : selected.finite;
    const result = runtime.apply(current, action, { chanceReveals: Array(action.chance?.count || 0).fill(4) });
    current = result.state;
    events.push(...result.events);
  }
  assert.fail('bounded effect queue did not finish');
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: 'build/ticket-28-wave3-source-candidate-20261112-v1/compiled/dataset.json',
  contractVersion: 'T28-W3-07-corrosive-bile-upgrade-components-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const payload = context.dataset.recordsByKey['army_units:ravager'].payload;
    const ref = await save('source.json', { upgrades: [payload.upgrades[1], payload.upgrades[6]],
      sourcePayloadHash: context.dataset.recordsByKey['army_units:ravager'].payloadHash });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef: output + 'ir-fixture-repair.json', openProduct: sourceProduct, check: async context => {
    const state = await makeState(context, 'large', ['Bloated Bile Ducts', 'Potent Bile']);
    const runtime = runtimeFor(context, state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.31.0');
    for (const id of upgradeIds) {
      const execution = runtime.catalogue.definitions.find(row => row.definitionId === id).execution;
      assert.equal(execution.status, 'executable_exact');
      assert.equal(execution.adapterId, 'official-corrosive-bile-runtime-v1');
    }
    const controls = [];
    for (const selected of [[], ['Bloated Bile Ducts'], ['Potent Bile'], ['Bloated Bile Ducts', 'Potent Bile']]) {
      const control = await makeState(context, 'small', selected);
      const modifiers = inspectOfficialCorrosiveBileUpgradesV1(control, 'ravagers');
      assert.equal(modifiers.effectRangeMilliInches, selected.includes('Bloated Bile Ducts') ? 2000 : 1000);
      assert.equal(Boolean(modifiers.potent), selected.includes('Potent Bile'));
      controls.push({ selected, modifiers });
    }
    const malformed = structuredClone(state);
    malformed.officialCorrosiveBileUpgradeSourceBundle.areaRangeMilliInches = 3000;
    assert.throws(() => runtimeFor(context, malformed), /CHARACTERISTIC_CORROSIVE_BILE_UPGRADE_SOURCE_MISMATCH/);
    await registerScene(context, state, 'producer');
    const ref = await save('compile.json', { controls, actualRosterFactory: true,
      audits: state.armyCompositionUpgradeAuditsBySide, malformedSourceRejected: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', openProduct, check: async product => {
    const branch = await product.branch('producer');
    try {
      const credentials = await branch.native.create(roomId(branch.stage), branch.authority);
      const before = await checkpoint(branch);
      const selected = placement(branch.runtime, before.envelope.state);
      const query = branch.runtime.query(before.envelope.state, { queryKind: 'corrosive_bile_placement_preview',
        pieceId: 'ravagers', parameters: selected.parameters });
      assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.stage)), before);
      const committed = await branch.native.commit({ roomId: roomId(branch.stage), credential: credentials.player1,
        operationKey: 'place', select: row => row.domainId === selected.domain.domainId, parameters: () => selected.parameters });
      assert.deepEqual(committed.preview.core.action, query.result.action);
      await checkpoint(branch);
      const actor = before.envelope.state.pieces.find(piece => piece.id === 'ravagers');
      await branch.native.commit({ roomId: roomId(branch.stage), credential: credentials.player1,
        operationKey: 'move', select: row => row.actionType === 'move' && row.pieceId === 'ravagers',
        parameters: () => ({ leadingModelId: actor.models[0].id, path: [{ xMilliInches: 9000, yMilliInches: 10000,
          elevation: 'ground', supportTerrainIds: [] }], placements: [{ modelId: actor.models[1].id,
          xMilliInches: 10000, yMilliInches: 13750, elevation: 'ground', supportTerrainIds: [] }] }) });
      await checkpoint(branch);
      await branch.native.commit({ roomId: roomId(branch.stage), credential: credentials.player1,
        operationKey: 'finish', select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
      const after = await checkpoint(branch);
      const projection = branch.runtime.query(after.envelope.state, { queryKind: 'corrosive_bile_projection' });
      assert.equal(projection.effects[0].tokens.filter(token => token.targets.some(target => target.pieceId === 'stalkers')).length, 2);
      const ref = await save('consume.json', { revision: after.stateRevision, projection, queryEqualsNative: true });
      return { evidenceRef: ref, checkpointRef: output + 'producer/checkpoint-r' + after.stateRevision + '.json' };
    } finally { branch.close(); }
  } },
  { name: 'successor', openProduct, check: async product => {
    const producer = await product.branch('producer');
    let initial;
    try { initial = phaseEnd((await producer.native.store.loadRoom(roomId('producer'))).envelope.state); }
    finally { producer.close(); }
    const context = await sourceProduct();
    const runtime = runtimeFor(context, initial);
    const fixed = fixedEnd(runtime, initial);
    const damage = fixed.events.filter(event => event.type === 'automatic_hits_damage' && event.targetId === 'stalkers');
    assert.equal(damage.length, 2);
    assert.ok(damage.every(event => event.stages.armourThreshold === 5 && event.stages.totalDamage === 5));
    assert.equal(fixed.events.filter(event => event.type === 'potent_bile_armour_debuff_applied').length, 1);
    assert.equal(fixed.state.pieces.find(piece => piece.id === 'ravagers').statuses.filter(s => s.sourceDefinitionId === upgradeIds[1]).length, 0);
    const target = fixed.state.pieces.find(piece => piece.id === 'stalkers');
    assert.equal(target.statuses.filter(s => s.sourceDefinitionId === upgradeIds[1]).length, 1);
    assert.equal(resolveOfficialEffectiveCombatProfileV1(fixed.state, target).armourThreshold, 5);
    const roundEnd = runtime.lifecycle(fixed.state, { eventKind: 'round_end' }).state;
    assert.equal(resolveOfficialEffectiveCombatProfileV1(roundEnd, roundEnd.pieces.find(p => p.id === 'stalkers')).armourThreshold, 5);
    const cleanup = runtime.lifecycle(roundEnd, { eventKind: 'cleanup_and_refresh' }).state;
    assert.equal(resolveOfficialEffectiveCombatProfileV1(cleanup, cleanup.pieces.find(p => p.id === 'stalkers')).armourThreshold, 4);
    assert.equal(cleanup.board.effectMarkers.filter(marker => marker.sourceDefinitionId === upgradeIds[1]).length, 0);
    const deadSource = structuredClone(initial);
    const deadActor = deadSource.pieces.find(piece => piece.id === 'ravagers');
    deadActor.isDestroyed = true;
    deadActor.isOnField = false;
    deadActor.models.forEach(model => { model.isDestroyed = true; model.isOnField = false; });
    const deadProjection = runtime.query(deadSource, { queryKind: 'corrosive_bile_projection' });
    assert.equal(deadProjection.effects[0].upgradeModifiers.effectRangeMilliInches, 1000);
    assert.equal(deadProjection.effects[0].upgradeModifiers.potent, null);
    assert.equal(deadProjection.effects[0].tokens.some(token => token.targets.some(t => t.pieceId === 'stalkers')), false);
    await save('fixed-control.json', { damage, events: fixed.events, lifecycleCleanupPassed: true,
      sourceDeathDeclaredProjection: deadProjection, actualNativeDice: false });
    await registerScene(context, initial, 'end', { atPhaseEndDeclared: true, bothPlayersPassed: true,
      sourceCheckpointRef: output + 'producer/checkpoint-r3.json', continuousNativePhaseProgression: false });
    const branch = await product.branch('end');
    try {
      const credentials = await branch.native.create(roomId(branch.stage), branch.authority);
      await checkpoint(branch);
      for (let step = 0; step < 96; step++) {
        const current = await branch.native.store.loadRoom(roomId(branch.stage));
        if (current.envelope.state.corrosiveBilePhaseEndCompletedRound === 1) break;
        const selected = choose(branch.runtime, current.envelope.state);
        const common = { roomId: roomId(branch.stage), credential: credentials[current.envelope.state.activeSideKey],
          operationKey: 'end-r' + current.stateRevision };
        if (selected.domain) await branch.native.commit({ ...common, select: row => row.domainId === selected.domain.domainId,
          parameters: () => selected.parameters });
        else await branch.native.commit({ ...common, kind: 'finite', select: row => row.action.actionType === selected.finite.actionType });
        await checkpoint(branch);
      }
      const after = await checkpoint(branch);
      assert.equal(after.envelope.state.corrosiveBilePhaseEndCompletedRound, 1);
      assert.equal(after.envelope.state.board.tokens.length, 0);
      const events = after.envelope.state.log.flatMap(row => row.events || []);
      const enemyDamage = events.filter(event => event.type === 'automatic_hits_damage' && event.targetId === 'stalkers');
      assert.equal(enemyDamage.length, 2);
      assert.ok(enemyDamage.every(event => event.stages.armourThreshold === 5));
      const ref = await save('successor.json', { revision: after.stateRevision, enemyDamage,
        debuffApplications: events.filter(event => event.type === 'potent_bile_armour_debuff_applied'), actualNativeDice: true });
      return { evidenceRef: ref, checkpointRef: output + 'end/checkpoint-r' + after.stateRevision + '.json' };
    } finally { branch.close(); }
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const cases = [];
    for (const stage of ['producer', 'end']) {
      const branch = await product.branch(stage);
      try {
        await branch.native.restoreDependencies(roomId(stage), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(stage));
        const bundle = await branch.native.store.loadReplayBundle(roomId(stage));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const files = (await fs.readdir(branch.folder)).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
        for (const file of files) {
          const expected = (await read(output + stage + '/' + file)).envelope;
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(stage)), before);
        cases.push({ stage, receipts: receipts.length, checkpoints: files.length, replayExact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;

if (result.status === 'passed' && process.argv.includes('--integrity-and-legacy')) {
  const additional = await runProductBoundaryCheck({ directory: path.join(directory, 'integrity-and-legacy'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'successor.json',
    contractVersion: 'T28-W3-07-bile-upgrade-status-integrity-and-legacy-v1',
  }, steps: [
    { name: 'compile', openProduct, check: async product => {
      const branch = await product.branch('end');
      try {
        const files = (await fs.readdir(branch.folder)).filter(name => /^checkpoint-r\d+\.json$/u.test(name))
          .sort((left, right) => Number(left.match(/r(\d+)/u)[1]) - Number(right.match(/r(\d+)/u)[1]));
        let source;
        let checkpointRef;
        for (const file of files) {
          const state = (await read(output + 'end/' + file)).envelope.state;
          const target = state.pieces.find(piece => piece.id === 'stalkers');
          if (target.currentModels > 0 && target.statuses.some(status => status.sourceDefinitionId === upgradeIds[1])) {
            source = state;
            checkpointRef = output + 'end/' + file;
            break;
          }
        }
        assert.ok(source, 'native living-target status checkpoint required');
        const before = await branch.native.store.loadRoom(roomId('end'));
        const projected = branch.runtime.query(source, { queryKind: 'characteristic_status_projection', pieceId: 'stalkers' });
        assert.equal(projected.result.armourPenalty, 1);
        assert.deepEqual(await branch.native.store.loadRoom(roomId('end')), before);
        const missing = structuredClone(source);
        delete missing.officialCorrosiveBileUpgradeSourceBundle;
        assert.throws(() => resolveOfficialEffectiveCombatProfileV1(missing, missing.pieces.find(piece => piece.id === 'stalkers')),
          /CORROSIVE_BILE_UPGRADE_SOURCE_INVALID/);
        const forged = structuredClone(source);
        const forgedTarget = forged.pieces.find(piece => piece.id === 'stalkers');
        forgedTarget.statuses.find(status => status.sourceDefinitionId === upgradeIds[1]).modifier = -2;
        assert.throws(() => resolveOfficialEffectiveCombatProfileV1(forged, forgedTarget), /POTENT_BILE_ARMOUR_STATUS_INVALID/);
        const removed = structuredClone(source);
        const actor = removed.pieces.find(piece => piece.id === 'ravagers');
        actor.isOnField = false;
        actor.isDestroyed = true;
        assert.equal(resolveOfficialEffectiveCombatProfileV1(removed, removed.pieces.find(piece => piece.id === 'stalkers')).armourThreshold, 5);
        const ref = await save('status-integrity.json', { checkpointRef, actualQuery: projected,
          missingSourceRejected: true, forgedModifierRejected: true,
          appliedDebuffSurvivesDeclaredSourceRemoval: true, queryLeavesRoomUnchanged: true });
        return { evidenceRef: ref, checkpointRef };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', openProduct: async () => ({}), check: async () => {
      const cases = [];
      for (const spec of [
        { source: 'corrosive-bile-resolution/outside-reactions/end-r2', registry: 'corrosive-bile-resolution',
          roomId: 'wave2-bile-resolution-outside-reactions-end-r2', options: { definitionIds, includeHits: true, includeArmourReactions: true } },
        { source: 'corrosive-bile-producer/large', registry: 'corrosive-bile-producer',
          roomId: 'wave2-corrosive-bile-producer-large', options: { definitionIds } },
      ]) {
        const folder = path.join(root, parent, spec.source);
        await fs.access(path.join(folder, 'room.sqlite'));
        const product = registry(path.join(root, parent, spec.registry));
        let native;
        try {
          const authority = await read(parent + spec.source + '/authority.json');
          const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: 'area_ability_component' });
          const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
            spatialState: structuredClone(authority.state), ...spec.options });
          assert.deepEqual(runtime.descriptor, await read(parent + spec.source + '/runtime.json'));
          native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
            rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
          await native.restoreDependencies(spec.roomId, authority);
          const before = await native.store.loadRoom(spec.roomId);
          const bundle = await native.store.loadReplayBundle(spec.roomId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const files = (await fs.readdir(folder)).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
          for (const file of files) {
            const expected = (await read(parent + spec.source + '/' + file)).envelope;
            const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
            assert.equal(replay.ok, true, JSON.stringify(replay));
            assert.deepEqual(replay.envelope, expected);
          }
          assert.deepEqual(await native.store.loadRoom(spec.roomId), before);
          cases.push({ source: spec.source, receipts: receipts.length, checkpoints: files.length,
            descriptorExact: true, replayExact: true });
        } finally { native?.close(); product.close(); }
      }
      const ref = await save('legacy-control.json', { cases });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ additionalStatus: additional.status, failures: additional.failures }));
  if (additional.status !== 'passed') process.exitCode = 1;
}
