import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2,
  bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialSupplyLossLedgerV1 } from '../packages/rule-atoms/official-supply-loss-ledger-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const directory = path.join(root, parent, 'heavy-plating-melee');
const definitionIds = ['unit:siege_tank/heavy-plating-any-phase@1'];
const specs = [{ id: 'single', targetUnitIds: ['target-tank'] },
  { id: 'split', targetUnitIds: ['enemy-marines', 'target-tank'] }];
const releaseId = id => 'wave3-u83-c84-r50-heavy-plating-melee-' + id + '-v1';
const roomId = id => 'wave2-heavy-plating-melee-' + id;
const read = async name => JSON.parse(await fs.readFile(path.join(root, name), 'utf8'));
const ref = name => path.relative(root, path.join(directory, name));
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
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({
  context, definitionIds, spatialState: state, includeMelee: true });
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec) {
    const context = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'ability_component' });
    const authority = await read(ref(spec.id + '/authority.json'));
    const runtime = runtimeFor(context, authority.state);
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, spec.id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, close: () => native.close() };
  } };
}
function parameters(domain, spec) {
  const total = domain.constraints.declineCloseRanksAttackDice;
  const allocations = spec.id === 'single' ? [{ targetUnitId: 'target-tank', dice: total }]
    : [{ targetUnitId: 'enemy-marines', dice: 6 }, { targetUnitId: 'target-tank', dice: total - 6 }];
  return { closeRanksMode: 'decline', allocations };
}
async function advanceToTough(branch, spec, credentials) {
  const { native } = branch;
  for (let step = 0; step < 20; step++) {
    const current = await native.store.loadRoom(roomId(spec.id));
    const state = current.envelope.state;
    const frame = state.pendingOfficialMeleePoolChoice;
    if (frame?.stage === 'tough' && frame.targets[frame.targetIndex].targetUnitId === 'target-tank') return current;
    if (!frame) assert.fail('this real fixture needs at least one failed Tank Armour die');
    const common = { roomId: roomId(spec.id), credential: credentials[state.activeSideKey], operationKey: 'prefix-' + current.stateRevision };
    if (frame.stage === 'precision') await native.commit({ ...common,
      select: row => row.actionType === 'choose_melee_precision_hits', parameters: () => ({ convertedFailedHitDieIndices: [] }) });
    else await native.commit({ ...common, kind: 'finite', select: () => true });
  }
  assert.fail('finite target pools did not reach Tank Armour choice');
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'heavy-plating/numeric/authority.json',
  contractVersion: 'T28-W3-07-source-melee-tough-single-and-split-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const previous = await read(parent + 'heavy-plating/numeric/authority.json');
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: [definitionIds[0], 'unit:siege_tank/mode-transformation-movement-phase@1',
        'unit:goliath/ares-class-targeting-system-any-phase@1'], spatialState: previous.state,
      includeRanged: true, includeTemplateAttacks: true, includePrecisionChoices: true,
      includePointDefenseChoices: true, includeArmourChoices: true });
    assert.deepEqual(runtime.descriptor, await read(parent + 'heavy-plating/numeric/runtime.json'));
    const facts = context.resources.unitCharacteristics.unitProfiles.find(row => row.recordKey === 'army_units:marine');
    assert.equal(facts.compositions.find(row => row.kind === 'large').startingModels, 9);
    const evidenceRef = await save('read.json', { legacy30DescriptorUnchanged: true, marineCompositions: facts.compositions });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', openProduct: sourceProduct, check: async context => {
    const base = (await read(parent + 'heavy-plating/numeric/authority.json')).state;
    const disclosure = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle;
    const candidatesBySide = {
      player1: { sideKey: 'player1', scaleId: 'Skirmish', mineralBudget: 500,
        factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: [], units: [
          { unitInstanceId: 'marine-1', recordKey: 'army_units:marine', compositionKind: 'large', upgrades: [{ upgradeName: 'Bayonet' }] }] },
      player2: { sideKey: 'player2', scaleId: 'Skirmish', mineralBudget: 500,
        factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:factory__tech_lab_'], units: [
          { unitInstanceId: 'target-tank', recordKey: 'army_units:siege_tank', compositionKind: 'small', upgrades: [] },
          { unitInstanceId: 'enemy-marines', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] }] },
    };
    for (const spec of specs) {
      const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide, legacyDisclosurePolicy: disclosure, includeMelee: true });
      const state = { ...setup.state, round: 1, phase: 'combat', activeSideKey: 'player1',
        engagementScale: 'Skirmish', armyBuildingEngagementScale: 'Skirmish', log: [],
        board: structuredClone(base.board), officialModelGapTransitPolicy: structuredClone(base.officialModelGapTransitPolicy),
        officialStatusStayInPlayDataBundle: structuredClone(base.officialStatusStayInPlayDataBundle),
        officialMissionRuntimeDescriptor: structuredClone(base.officialMissionRuntimeDescriptor),
        supplyLossLedger: createOfficialSupplyLossLedgerV1({ round: 1,
          rulesRuntimeHash: base.officialMissionRuntimeDescriptor.runtimeHash }),
        phaseFirstActorByRound: { '1:combat': { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player1' } } };
      for (const piece of state.pieces) {
        piece.isOnField = true;
        piece.isInReserves = false;
        for (const [index, model] of piece.models.entries()) {
          model.isOnField = true;
          if (piece.id === 'target-tank') Object.assign(model, { xInches: 20, yInches: 14 });
          else if (piece.id === 'marine-1') {
            const angle = index * 2 * Math.PI / piece.models.length;
            Object.assign(model, { xInches: 20 + 3.65 * Math.cos(angle), yInches: 14 + 3.65 * Math.sin(angle) });
          } else Object.assign(model, spec.id === 'split'
            ? { xInches: 24.95 + index % 3 * 1.3, yInches: 14 + Math.floor(index / 3) * 1.3 }
            : { xInches: 29 + index % 3 * 1.3, yInches: 25 + Math.floor(index / 3) * 1.3 });
        }
      }
      const runtime = runtimeFor(context, state);
      state.officialCharacteristicStatusFamilySourceBundle = runtime.bundle;
      const missing = { ...state };
      delete missing.officialAttackProfileCatalogueV2;
      assert.throws(() => runtimeFor(context, missing), /MELEE_SOURCE_CATALOGUE_REQUIRED/);
      assert.throws(() => runtimeFor(context, { ...state, officialAttackProfileCatalogueV2: {
        ...state.officialAttackProfileCatalogueV2, previousCatalogueHash: '0'.repeat(64) } }), /MELEE_SOURCE_CATALOGUE_REQUIRED/);
      assert.equal(runtime.descriptor.runtimeVersion, '3.1.0');
      const domain = runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'fight' && row.pieceId === 'marine-1');
      assert.ok(domain, 'Source must derive a real engaged Bayonet menu');
      assert.deepEqual(domain.constraints.targetUnitIds, spec.targetUnitIds);
      assert.equal(domain.constraints.declineCloseRanksAttackDice, 18);
      const m = context.manifest;
      await save(spec.id + '/runtime.json', runtime.descriptor);
      const manifest = createOfficialReleaseManifestV2({ releaseId: releaseId(spec.id), dataset: context.dataset, snapshot: context.snapshot,
        sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
        sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
        components: { ...m.components, rulesRuntime: { ref: ref(spec.id + '/runtime.json'), version: '3.1.0',
          integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
      const product = registry();
      try {
        product.resolver.register(manifest);
        const resolved = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'ability_component' });
        await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
          scenario: { fullMatch: false, placementAndPhaseDeclared: true, scale: 500,
            sourceBoundMeleeCatalogue: true, targetSplit: spec.targetUnitIds } }));
      } finally { product.close(); }
    }
    const evidenceRef = await save('compile.json', { candidatesBySide, bayonetModels: 9, attackDice: 18, cases: specs });
    return { evidenceRef, checkpointRef: ref('single/authority.json') };
  } },
  { name: 'consume', openProduct, check: async product => {
    const results = [];
    for (const spec of specs) {
      const prior = await saved(spec.id + '/consume.json');
      if (prior) { results.push(prior); continue; }
      const branch = await product.branch(spec);
      try {
        const { native, authority, runtime } = branch;
        const credentials = await native.create(roomId(spec.id), authority);
        const initial = (await native.store.loadReplayBundle(roomId(spec.id))).initialEnvelope;
        const domain = runtime.enumerate(initial.state).parameterDomains.find(row => row.actionType === 'fight' && row.pieceId === 'marine-1');
        const params = parameters(domain, spec);
        const query = runtime.query(initial.state, { queryKind: 'melee_action_preview', actionType: 'fight',
          pieceId: 'marine-1', weaponName: 'Bayonet', parameters: params });
        const raw = query.result.action.sourceAction.attackAction;
        const work = runtime.melee.inspectContext(initial.state, raw);
        const reveals = work.poolPlan.targets.flatMap(target => [6, ...Array(target.layout.hit - 1).fill(1),
          ...Array(target.layout.surge || 0).fill(1), ...Array(target.layout.armour).fill(1), ...Array(target.layout.evade).fill(1)]);
        const decline = runtime.melee.resolveChance(initial.state, raw, { chanceReveals: reveals,
          toughConvertedFailedDieIndicesByTarget: { 'target-tank': [] } });
        const convert = runtime.melee.resolveChance(initial.state, raw, { chanceReveals: reveals,
          toughConvertedFailedDieIndicesByTarget: { 'target-tank': [0] } });
        assert.equal(decline.rows.find(row => row.targetUnitId === 'target-tank').resolution.totalDamage, 1);
        assert.equal(convert.rows.find(row => row.targetUnitId === 'target-tank').resolution.totalDamage, 0);
        await save(spec.id + '/counterfactual.json', { counterfactualOnly: true, decline, convert });
        assert.deepEqual((await native.store.loadRoom(roomId(spec.id))).envelope, initial);
        const committed = await native.commit({ roomId: roomId(spec.id), credential: credentials.player1,
          operationKey: 'declare-fight', select: row => row.actionType === 'fight' && row.pieceId === 'marine-1', parameters: row => parameters(row, spec) });
        assert.deepEqual(committed.preview.core.action, query.result.action);
        const current = await advanceToTough(branch, spec, credentials);
        const frame = current.envelope.state.pendingOfficialMeleePoolChoice;
        assert.equal(current.envelope.state.activeSideKey, 'player2');
        assert.equal(frame.current.armourFacts.tough, 1);
        const selected = frame.current.armourFacts.failedDieIndices[0];
        const choiceDomain = runtime.enumerate(current.envelope.state).parameterDomains[0];
        for (const p of [{ convertedFailedArmourDieIndices: [selected, selected] },
          { convertedFailedArmourDieIndices: [999] }, { convertedFailedArmourDieIndices: [selected], toughValue: 20 }]) {
          assert.throws(() => runtime.instantiate(current.envelope.state, choiceDomain, p), /MELEE_POOL_SELECTION_INVALID/);
        }
        assert.equal(runtime.enumerate(current.envelope.state, { sideKey: 'player1' }).parameterDomains.length, 0);
        await save(spec.id + '/armour-checkpoint.json', { envelope: current.envelope });
        const value = { id: spec.id, revision: current.stateRevision, selected,
          armourFacts: frame.current.armourFacts, completedTargetIds: frame.completed.map(row => row.targetUnitId),
          illegalAndWrongOwnerRejected: true, queryReadOnly: true };
        await save(spec.id + '/consume.json', value);
        results.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('consume.json', { cases: results });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'successor', openProduct, check: async product => {
    const results = [];
    for (const spec of specs) {
      const prior = await saved(spec.id + '/successor.json');
      if (prior) { results.push(prior); continue; }
      const branch = await product.branch(spec);
      try {
        const { native, authority } = branch;
        const credentials = await native.create(roomId(spec.id), authority);
        const evidence = await read(ref(spec.id + '/consume.json'));
        const choice = await native.commit({ roomId: roomId(spec.id), credential: credentials.player2, operationKey: 'tough-choice',
          select: row => row.actionType === 'choose_melee_tough_armour',
          parameters: () => ({ convertedFailedArmourDieIndices: [evidence.selected] }) });
        assert.equal(choice.preview.core.chanceTicket, null);
        await save(spec.id + '/choice-checkpoint.json', { envelope: (await native.store.loadRoom(roomId(spec.id))).envelope });
        for (let step = 0; step < 12; step++) {
          const current = await native.store.loadRoom(roomId(spec.id));
          if (!current.envelope.state.pendingOfficialMeleePoolChoice && !current.envelope.state.pendingAction) break;
          const active = current.envelope.state.activeSideKey;
          const legal = await native.room.legalSpace({ roomId: roomId(spec.id), seatToken: credentials[active].seatToken });
          assert.equal(legal.ok, true, JSON.stringify(legal));
          const casualty = legal.legalSpace.parameterDomains.find(row => row.parameterKind === 'official_selected_roster_melee_casualty_selection_v1');
          const common = { roomId: roomId(spec.id), credential: credentials[active], operationKey: 'successor-' + current.stateRevision };
          if (casualty) await native.commit({ ...common, select: row => row.domainId === casualty.domainId,
            parameters: row => ({ casualtySelectionHash: row.parameterSchema.casualtySelectionHash.enum[0] }) });
          else await native.commit({ ...common, kind: 'finite', select: () => true });
        }
        let current = await native.store.loadRoom(roomId(spec.id));
        const attacks = current.envelope.state.log.flatMap(row => row.events || []).filter(row => row.type === 'close_combat_attack');
        assert.deepEqual(attacks.map(row => row.targetId), spec.targetUnitIds);
        const tank = attacks.find(row => row.targetId === 'target-tank');
        assert.deepEqual(tank.stages.convertedFailedArmourDieIndices, [evidence.selected]);
        assert.equal(tank.stages.armourSaves, tank.stages.originalArmourSaves + 1);
        if (current.envelope.state.activeSideKey === 'player1') await native.commit({ roomId: roomId(spec.id),
          credential: credentials.player1, operationKey: 'finish-activation', select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
        current = await native.store.loadRoom(roomId(spec.id));
        assert.equal(current.envelope.state.activeSideKey, 'player2');
        const next = await native.room.legalSpace({ roomId: roomId(spec.id), seatToken: credentials.player2.seatToken });
        assert.equal(next.ok, true, JSON.stringify(next));
        assert.ok(next.legalSpace.parameterDomains.some(row => row.actionType === 'fight'));
        await save(spec.id + '/checkpoint.json', { envelope: current.envelope });
        const value = { id: spec.id, revision: current.stateRevision, attacks, nextActor: 'player2' };
        await save(spec.id + '/successor.json', value);
        results.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('successor.json', { cases: results });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const results = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        const { native, authority } = branch;
        const credentials = await native.create(roomId(spec.id), authority);
        const current = await native.store.loadRoom(roomId(spec.id));
        assert.deepEqual(current.envelope, (await read(ref(spec.id + '/checkpoint.json'))).envelope);
        const bundle = await native.store.loadReplayBundle(roomId(spec.id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (const name of ['armour-checkpoint.json', 'choice-checkpoint.json']) {
          const expected = (await read(ref(spec.id + '/' + name))).envelope;
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, expected);
        }
        const replay = await native.room.replayRoom({ roomId: roomId(spec.id), seatToken: credentials.player1.seatToken });
        assert.equal(replay.ok, true, JSON.stringify(replay));
        assert.equal(replay.matchesCurrent, true);
        assert.deepEqual((await native.store.loadRoom(roomId(spec.id))).envelope, current.envelope);
        results.push({ id: spec.id, revision: current.stateRevision, fullReplayExact: true, choicePrefixesExact: true });
      } finally { branch.close(); }
    }
    const previous = path.join(root, parent, 'heavy-plating');
    const oldStore = createSqliteOfficialReleaseStoreV1({ filename: path.join(previous, 'releases.sqlite') });
    try {
      const resolver = createOfficialReleaseResolverV2({ store: oldStore, loadArtifact: read });
      for (const id of ['numeric', 'blast']) {
        const oldRoomId = 'wave2-heavy-plating-' + id;
        const context = await resolver.resolve({ releaseId: 'wave3-u83-c84-r50-heavy-plating-' + id + '-v1', purpose: 'ability_component' });
        const authority = await read(parent + 'heavy-plating/' + id + '/authority.json');
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
          definitionIds: [definitionIds[0], 'unit:siege_tank/mode-transformation-movement-phase@1', 'unit:goliath/ares-class-targeting-system-any-phase@1'],
          spatialState: authority.state, includeRanged: true, includeTemplateAttacks: true, includePrecisionChoices: true,
          includePointDefenseChoices: true, includeArmourChoices: true, ...(id === 'blast'
            ? { weaponDefinitionIds: ['unit:siege_tank/twin-cannon-assault-phase@1', 'unit:siege_tank/shock-cannon-assault-phase@1'] } : {}) });
        assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
        const native = openWave3EngineeringRoomV1({ directory: path.join(previous, id), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const current = await native.store.loadRoom(oldRoomId);
          assert.ok(current);
          await native.restoreDependencies(oldRoomId, authority);
          const bundle = await native.store.loadReplayBundle(oldRoomId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, current.envelope);
          results.push({ id: 'previous-ranged-' + id, receiptCount: receipts.length, fullReplayExact: true });
        } finally { native.close(); }
      }
    } finally { oldStore.close(); }
    const evidenceRef = await save('cold-recovery.json', { cases: results });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
