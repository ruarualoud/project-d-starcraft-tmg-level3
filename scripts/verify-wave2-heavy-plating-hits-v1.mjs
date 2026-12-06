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
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const directory = path.join(root, parent, 'heavy-plating-hits');
const definitionIds = ['unit:siege_tank/heavy-plating-any-phase@1', 'unit:zeratul/shadow-strike-combat-phase@1'];
const specs = [{ id: 'single', targets: ['target-tank'] }, { id: 'multiple', targets: ['enemy-marines', 'target-tank'] }];
const roomId = id => 'wave2-heavy-plating-hits-' + id;
const releaseId = id => 'wave3-u83-c84-r50-heavy-plating-hits-' + id + '-v1';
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
  context, definitionIds, spatialState: state, includeMelee: true, includeHits: true });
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
  return { activeUnitId: 'zeratul-1', paymentCardInstanceIds: domain.parameterSchema.paymentCardInstanceIds.enum[0],
    ...(spec.targets.length > 1 ? { targetOrder: spec.targets } : {}) };
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'heavy-plating/numeric/authority.json',
  contractVersion: 'T28-W3-07-shadow-strike-native-hits-tough-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const zeratul = context.dataset.recordsByKey['army_units:zeratul'].payload;
    const source = zeratul.upgrades.find(row => row.name === 'Shadow Strike');
    assert.equal(source.description, 'All Enemy Units Engaged with this Unit suffer HITS 4 (1).');
    assert.equal(source.activation, '<Active>\n(1 Psionic Energy)');
    const evidenceRef = await save('read.json', { source, unitsVersion: context.dataset.dataVersions.unitsVersion,
      sourceSnapshotHash: context.snapshot.snapshotHash });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef: 'packages/product-composition/official-characteristic-status-family-adapter-v1.mjs#canonical-resource-types', openProduct: sourceProduct, check: async context => {
    const base = (await read(parent + 'heavy-plating/numeric/authority.json')).state;
    const disclosure = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle;
    const candidatesBySide = {
      player1: { sideKey: 'player1', scaleId: 'Skirmish', mineralBudget: 500,
        factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: [], units: [
          { unitInstanceId: 'zeratul-1', recordKey: 'army_units:zeratul', compositionKind: 'small', upgrades: [] }] },
      player2: { sideKey: 'player2', scaleId: 'Skirmish', mineralBudget: 500,
        factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:factory__tech_lab_'], units: [
          { unitInstanceId: 'target-tank', recordKey: 'army_units:siege_tank', compositionKind: 'small', upgrades: [] },
          { unitInstanceId: 'enemy-marines', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] }] },
    };
    for (const spec of specs) {
      const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide, legacyDisclosurePolicy: disclosure, includeMelee: true });
      const state = { ...setup.state, round: 1, phase: 'combat', activeSideKey: 'player1', log: [],
        engagementScale: 'Skirmish', armyBuildingEngagementScale: 'Skirmish', board: structuredClone(base.board),
        officialModelGapTransitPolicy: structuredClone(base.officialModelGapTransitPolicy),
        officialStatusStayInPlayDataBundle: structuredClone(base.officialStatusStayInPlayDataBundle),
        officialMissionRuntimeDescriptor: structuredClone(base.officialMissionRuntimeDescriptor),
        supplyLossLedger: createOfficialSupplyLossLedgerV1({ round: 1, rulesRuntimeHash: base.officialMissionRuntimeDescriptor.runtimeHash }),
        phaseFirstActorByRound: { '1:combat': { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player1' } } };
      for (const piece of state.pieces) {
        piece.isOnField = true; piece.isInReserves = false;
        for (const [index, model] of piece.models.entries()) {
          model.isOnField = true;
          if (piece.id === 'zeratul-1') Object.assign(model, { xInches: 12, yInches: 12 });
          else if (piece.id === 'target-tank') Object.assign(model, { xInches: 16.2, yInches: 12 });
          else Object.assign(model, spec.id === 'multiple'
            ? { xInches: 10.5 - index % 3 * 1.3, yInches: 13.2 + Math.floor(index / 3) * 1.3 }
            : { xInches: 29 + index % 3 * 1.3, yInches: 25 + Math.floor(index / 3) * 1.3 });
        }
      }
      const runtime = runtimeFor(context, state);
      state.officialCharacteristicStatusFamilySourceBundle = runtime.bundle;
      assert.equal(runtime.descriptor.runtimeVersion, '3.3.0');
      assert.throws(() => createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds,
        spatialState: state, includeMelee: true }), /HITS_CONSUMER_REQUIRED/);
      const domain = runtime.enumerate(state).parameterDomains.find(row => row.abilityName === 'Shadow Strike');
      assert.ok(domain);
      assert.deepEqual(domain.constraints.automaticHits, { targetUnitIds: spec.targets, hits: 4, damagePerHit: 1 });
      assert.equal(domain.constraints.resourceType, 'PE');
      assert.equal(domain.constraints.resourceCost, 1);
      const selected = parameters(domain, spec);
      for (const extra of [{ hits: 100 }, { damagePerHit: 99 }, { targetUnitId: 'enemy-marines' }]) {
        assert.throws(() => runtime.instantiate(state, domain, { ...selected, ...extra }), /PARAMETERS_REQUIRED|HITS_TARGET_ORDER_INVALID|TARGET_SELECTION_INVALID/);
      }
      if (spec.targets.length > 1) assert.throws(() => runtime.instantiate(state, domain,
        { ...selected, targetOrder: ['target-tank', 'target-tank'] }), /HITS_TARGET_ORDER_INVALID/);
      const inactive = structuredClone(state);
      inactive.phase = 'movement';
      assert.equal(runtime.enumerate(inactive).parameterDomains.some(row => row.abilityName === 'Shadow Strike'), false);
      const far = structuredClone(state);
      Object.assign(far.pieces.find(row => row.id === 'zeratul-1').models[0], { xInches: 3, yInches: 3 });
      assert.equal(runtime.enumerate(far).parameterDomains.some(row => row.abilityName === 'Shadow Strike'), false);
      await save(spec.id + '/runtime.json', runtime.descriptor);
      const m = context.manifest;
      const manifest = createOfficialReleaseManifestV2({ releaseId: releaseId(spec.id), dataset: context.dataset, snapshot: context.snapshot,
        sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
        sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
        components: { ...m.components, rulesRuntime: { ref: ref(spec.id + '/runtime.json'), version: '3.3.0',
          integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
      const product = registry();
      try {
        product.resolver.register(manifest);
        const resolved = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'ability_component' });
        await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
          scenario: { fullMatch: false, placementAndPhaseDeclared: true, scale: 500, sourceAbility: 'Shadow Strike', targets: spec.targets } }));
      } finally { product.close(); }
    }
    const evidenceRef = await save('compile.json', { cases: specs, candidatesBySide, semanticOnly: true, sourceHits: 4 });
    return { evidenceRef, checkpointRef: ref('single/authority.json') };
  } },
  { name: 'consume', openProduct, check: async product => {
    const results = [];
    for (const spec of specs) {
      const old = await saved(spec.id + '/consume.json');
      if (old) { results.push(old); continue; }
      const branch = await product.branch(spec);
      try {
        const { native, authority, runtime } = branch;
        const credentials = await native.create(roomId(spec.id), authority);
        const initial = (await native.store.loadRoom(roomId(spec.id))).envelope;
        const domain = runtime.enumerate(initial.state).parameterDomains.find(row => row.abilityName === 'Shadow Strike');
        const query = runtime.query(initial.state, { queryKind: 'characteristic_status_projection', pieceId: 'zeratul-1' });
        assert.ok(query);
        assert.deepEqual((await native.store.loadRoom(roomId(spec.id))).envelope, initial);
        const declared = await native.commit({ roomId: roomId(spec.id), credential: credentials.player1,
          operationKey: 'source-declare', select: row => row.abilityName === 'Shadow Strike', parameters: row => parameters(row, spec) });
        assert.equal(declared.preview.core.chanceTicket, null);
        const current = await native.store.loadRoom(roomId(spec.id));
        await save(spec.id + '/declared-checkpoint.json', { envelope: current.envelope });
        const work = current.envelope.state;
        const raw = runtime.hits.enumerate(work).candidates[0];
        const sourceAction = Object.fromEntries(Object.entries(raw).filter(([key]) => !['isEnabled', 'disabledReason'].includes(key)));
        const context = runtime.hits.inspectContext(work, sourceAction);
        assert.deepEqual(context.targets.map(row => row.targetUnitId), spec.targets);
        assert.ok(context.targets.every(row => row.layout.hit === 0 && row.layout.surge === 0 && row.layout.armour === 4 && row.layout.evade === 0));
        const standalone = runtime.hits.inspectArmour(work, sourceAction, { targetUnitId: 'target-tank', armourRolls: [1, 2, 5, 6] });
        assert.equal(standalone.tough, 1);
        assert.deepEqual(standalone.failedDieIndices, [0, 1]);
        const menu = runtime.enumerate(work);
        assert.equal(menu.parameterDomains.length, 0);
        assert.equal(menu.candidates.length, 1);
        assert.equal(menu.candidates[0].actionType, 'roll_automatic_hits_armour_pool');
        assert.equal(menu.candidates[0].chance.count, 4);
        assert.deepEqual(menu.candidates[0].chance.layout, { armour: 4 });
        assert.equal(runtime.enumerate(work, { sideKey: 'player2' }).candidates.length, 0);
        const value = { id: spec.id, revision: current.stateRevision, queryReadOnly: true,
          paidEvents: current.envelope.state.log.flatMap(row => row.events || []).filter(row => row.type === 'ability_resource_paid'),
          context, declarationHadNoChance: true, nextArmourDice: 4 };
        assert.equal(value.paidEvents.length, 1);
        await save(spec.id + '/consume.json', value);
        results.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('consume.json', { cases: results });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'successor', repairRef: 'packages/product-composition/official-automatic-hits-runtime-v1.mjs#casualty-field-adaptation', openProduct, check: async product => {
    const results = [];
    for (const spec of specs) {
      const old = await saved(spec.id + '/successor.json');
      if (old) { results.push(old); continue; }
      const branch = await product.branch(spec);
      try {
        const { native, authority, runtime } = branch;
        const credentials = await native.create(roomId(spec.id), authority);
        const observations = [];
        for (let step = 0; step < 18; step++) {
          const current = await native.store.loadRoom(roomId(spec.id));
          const state = current.envelope.state;
          if (!state.pendingOfficialAutomaticHits && !state.pendingOfficialHitsPoolChoice) break;
          const menu = runtime.enumerate(state);
          const common = { roomId: roomId(spec.id), credential: credentials[state.activeSideKey], operationKey: 'pools-' + current.stateRevision };
          const choice = menu.parameterDomains[0];
          if (choice?.actionType === 'choose_automatic_hits_tough_armour') {
            const selected = choice.parameterSchema.convertedFailedArmourDieIndices.items.enum[0];
            for (const invalid of [[selected, selected], [999]]) assert.throws(() => runtime.instantiate(state, choice,
              { convertedFailedArmourDieIndices: invalid }), /SELECTION_INVALID/);
            assert.equal(state.activeSideKey, 'player2');
            await save(spec.id + '/armour-checkpoint.json', { envelope: current.envelope });
            const commit = await native.commit({ ...common, select: row => row.actionType === choice.actionType,
              parameters: () => ({ convertedFailedArmourDieIndices: [selected] }) });
            assert.equal(commit.preview.core.chanceTicket, null);
            observations.push({ revision: current.stateRevision, targetId: choice.constraints.targetUnitId,
              armourFacts: choice.constraints.armourFacts, selected, choiceHadNoChance: true });
            await save(spec.id + '/choice-checkpoint.json', { envelope: (await native.store.loadRoom(roomId(spec.id))).envelope });
          } else if (choice?.actionType === 'choose_automatic_hits_casualties') {
            assert.deepEqual(choice, JSON.parse(JSON.stringify(choice)), 'casualty domain must retain all required fields across Native JSON');
            const field = choice.parameterSchema.required[0];
            await native.commit({ ...common, select: row => row.actionType === choice.actionType,
              parameters: row => ({ [field]: row.parameterSchema[field].enum[0] }) });
            observations.push({ revision: current.stateRevision, defenderCasualtyChoice: true });
          } else {
            assert.equal(menu.candidates.length, 1);
            await native.commit({ ...common, kind: 'finite', select: () => true });
          }
        }
        const current = await native.store.loadRoom(roomId(spec.id));
        const state = current.envelope.state;
        assert.equal(state.pendingOfficialAutomaticHits, undefined);
        assert.equal(state.pendingOfficialHitsPoolChoice, undefined);
        assert.equal(state.activeSideKey, 'player1');
        assert.equal(state.selectedRosterActivationWindow.pieceId, 'zeratul-1');
        const events = state.log.flatMap(row => row.events || []);
        const damage = events.filter(row => row.type === 'automatic_hits_damage');
        assert.deepEqual(damage.map(row => row.targetId), spec.targets);
        for (const event of damage) {
          const s = event.stages;
          const saves = s.armourRolls.filter(value => value !== 1 && (value === 6 || value >= s.armourThreshold)).length;
          assert.equal(s.hits, 4);
          assert.deepEqual(s.hitRolls, []); assert.deepEqual(s.surgeRolls, []); assert.deepEqual(s.evadeRolls, []);
          assert.equal(s.totalDamage, 4 - saves - s.convertedFailedArmourDieIndices.length);
        }
        assert.equal(events.filter(row => row.type === 'ability_resource_paid').length, 1);
        assert.equal(runtime.enumerate(state).parameterDomains.some(row => row.abilityName === 'Shadow Strike'), false);
        const next = await native.room.legalSpace({ roomId: roomId(spec.id), seatToken: credentials.player1.seatToken });
        assert.equal(next.ok, true, JSON.stringify(next));
        assert.ok(next.legalSpace.parameterDomains.some(row => row.actionType === 'fight' && row.pieceId === 'zeratul-1'));
        await save(spec.id + '/checkpoint.json', { envelope: current.envelope });
        const value = { id: spec.id, revision: current.stateRevision, damage, observations,
          savedPoolEvents: events.filter(row => ["automatic_hits_armour_pool_rolled", "melee_tough_choice_committed",
            "automatic_hits_pending_defender_casualty"].includes(row.type)),
          sourcePaidOnce: true, nextCoreFightActor: 'zeratul-1', originalActivationPreserved: true };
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
        const prefixes = [];
        for (const name of ['declared-checkpoint.json', 'armour-checkpoint.json', 'choice-checkpoint.json']) {
          const checkpoint = await saved(spec.id + '/' + name);
          if (!checkpoint) continue;
          const expected = checkpoint.envelope;
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, expected);
          prefixes.push(name);
        }
        const replay = await native.room.replayRoom({ roomId: roomId(spec.id), seatToken: credentials.player1.seatToken });
        assert.equal(replay.ok, true, JSON.stringify(replay)); assert.equal(replay.matchesCurrent, true);
        results.push({ id: spec.id, revision: current.stateRevision, receiptCount: receipts.length, prefixes, fullReplayExact: true });
      } finally { branch.close(); }
    }
    // Only the shared pool wrapper's two old real receipts sequences are
    // affected. Reuse their original binding and compare their exact state.
    const previous = path.join(root, parent, 'heavy-plating-melee');
    const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(previous, 'releases.sqlite') });
    try {
      const resolver = createOfficialReleaseResolverV2({ store, loadArtifact: read });
      for (const id of ['single', 'split']) {
        const context = await resolver.resolve({ releaseId: 'wave3-u83-c84-r50-heavy-plating-melee-' + id + '-v1', purpose: 'ability_component' });
        const authority = await read(parent + 'heavy-plating-melee/' + id + '/authority.json');
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds: [definitionIds[0]],
          spatialState: authority.state, includeMelee: true });
        assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
        const native = openWave3EngineeringRoomV1({ directory: path.join(previous, id), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const oldId = 'wave2-heavy-plating-melee-' + id;
          const current = await native.store.loadRoom(oldId);
          await native.restoreDependencies(oldId, authority);
          const bundle = await native.store.loadReplayBundle(oldId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, current.envelope);
          results.push({ id: 'previous-melee-' + id, receiptCount: receipts.length, fullReplayExact: true });
        } finally { native.close(); }
      }
    } finally { store.close(); }
    const evidenceRef = await save('cold-recovery.json', { cases: results });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));

// Read-only proof from the accepted declarations. The deterministic loss case
// has an explicit damage precondition and never creates a Native receipt.
const compatibility = await runProductBoundaryCheck({ directory: path.join(directory, 'source-compatibility'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: ref('single/declared-checkpoint.json'),
  contractVersion: 'T28-W3-07-hits-query-and-special-ability-loss-contract-v1',
}, steps: [{ name: 'consume', openProduct, check: async product => {
  const results = [];
  for (const spec of specs) {
    const branch = await product.branch(spec);
    try {
      const { native, authority, runtime } = branch;
      await native.create(roomId(spec.id), authority);
      const before = await native.store.loadRoom(roomId(spec.id));
      const replay = await native.store.loadReplayBundle(roomId(spec.id));
      const initial = replay.initialEnvelope.state;
      const domain = runtime.enumerate(initial).parameterDomains.find(row => row.abilityName === 'Shadow Strike');
      const selection = parameters(domain, spec);
      const query = runtime.query(initial, { queryKind: 'instantiate_parameterized_action',
        domainId: domain.sourceDomain.domainId, parameters: selection });
      const instantiated = runtime.instantiate(initial, domain, selection);
      assert.deepEqual(query.result.action, instantiated.action.sourceAction);
      const operations = (await fs.readdir(path.join(directory, spec.id))).filter(name => /^operation-.*\.json$/.test(name));
      const declaration = (await Promise.all(operations.map(name => read(ref(spec.id + '/' + name)))))
        .find(row => row.preview?.core.action?.abilityName === 'Shadow Strike');
      assert.ok(declaration);
      assert.deepEqual(instantiated.action, declaration.preview.core.action);
      results.push({ id: spec.id, sourceQueryMatchesNativePreview: true, roomUnchanged: true });
      if (spec.id === 'single') {
        const counterfactual = structuredClone((await read(ref('single/declared-checkpoint.json'))).envelope.state);
        const tank = counterfactual.pieces.find(piece => piece.id === 'target-tank');
        tank.damageMarker = 13;
        tank.models[0].damage = 13;
        tank.models[0].remainingWounds = 1;
        const supplyBefore = tank.currentSupply;
        const source = runtime.hits.enumerate(counterfactual).candidates[0];
        const action = Object.fromEntries(Object.entries(source).filter(([key]) => !['isEnabled', 'disabledReason'].includes(key)));
        const resolved = runtime.hits.apply(counterfactual, action, { chanceReveals: [1, 1, 1, 1],
          toughConvertedFailedDieIndicesByTarget: { 'target-tank': [0] } });
        const loss = resolved.state.supplyLossLedger.entries.find(row => row.unitId === 'target-tank');
        assert.equal(loss.causeKind, 'opponent_special_ability_damage');
        assert.equal(loss.attributionStatus, 'exact_opponent_special_ability_witness');
        assert.equal(loss.scoreable, true);
        assert.equal(loss.supplyDelta, supplyBefore);
        assert.equal(resolved.state.supplyLossLedger.scoreableLossCreditedToSide.player1, supplyBefore);
        assert.equal(counterfactual.pieces.find(piece => piece.id === 'target-tank').currentSupply, supplyBefore);
        results.push({ id: 'conditional-damage-loss', counterfactualOnly: true, nativeReceiptCreated: false,
          priorDamageMarker: 13, fixedArmourRolls: [1, 1, 1, 1], converted: [0], loss });
      }
      assert.deepEqual((await native.store.loadRoom(roomId(spec.id))).envelope, before.envelope);
    } finally { branch.close(); }
  }
  const evidenceRef = await save('source-compatibility.json', { cases: results });
  return { evidenceRef, checkpointRef: evidenceRef };
} }] });
console.log(JSON.stringify({ compatibility: compatibility.status }));
