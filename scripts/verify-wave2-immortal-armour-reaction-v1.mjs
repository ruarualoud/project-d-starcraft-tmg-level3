import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { readOfficialRangedChoiceParentV1 } from '../packages/product-composition/official-ranged-choice-context-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const sourceDirectory = parent + 'immortal-reaction-source/';
const output = parent + 'immortal-armour-reaction/';
const directory = path.join(root, output);
const ids = ['use', 'decline'];
const roomId = id => 'wave2-immortal-armour-reaction-' + id;
const releaseId = id => 'wave3-u83-c84-r50-immortal-armour-reaction-' + id + '-v1';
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
  const product = registry(path.join(root, sourceDirectory));
  try { return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-immortal-reaction-source-use-v1',
    purpose: 'ability_component' }); } finally { product.close(); }
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state, definitionIds: [],
    includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true });
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'ability_component' });
    const authority = await read(output + id + '/authority.json');
    const runtime = runtimeFor(context, authority.state);
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, close: () => native.close() };
  } };
}
async function finishPools(branch, id, credentials) {
  for (let step = 0; step < 12; step++) {
    const { native, runtime } = branch;
    const current = await native.store.loadRoom(roomId(id));
    const state = current.envelope.state;
    const parent = readOfficialRangedChoiceParentV1(state);
    if (!parent && !state.pendingCurrentProductRangedCasualtyChoice) return current;
    const menu = runtime.enumerate(state);
    const common = { roomId: roomId(id), credential: credentials[state.activeSideKey],
      operationKey: 'pool-' + current.stateRevision };
    if (menu.parameterDomains.length) {
      const domain = menu.parameterDomains[0];
      const field = domain.parameterSchema.required[0];
      let parameters;
      if (field === 'convertedFailedArmourDieIndices') {
        const indices = domain.parameterSchema[field].items.enum.slice(0, domain.parameterSchema[field].maxItems);
        parameters = { [field]: indices };
        await save(id + '/armour-checkpoint.json', { envelope: current.envelope });
        assert.equal(domain.constraints.tough, id === 'use' ? 2 : 0);
        assert.throws(() => runtime.instantiate(state, domain, { [field]: [999] }), /TOUGH_SELECTION_INVALID/);
      } else if (field === 'casualtySelectionHash') {
        parameters = { [field]: domain.parameterSchema[field].enum[0] };
      } else assert.fail('Unexpected continuation field ' + field);
      const committed = await native.commit({ ...common, select: row => row.domainId === domain.domainId,
        parameters: () => parameters });
      assert.equal(committed.preview.core.chanceTicket, null);
    } else {
      assert.equal(menu.candidates.length, 1);
      await native.commit({ ...common, kind: 'finite', select: () => true });
    }
  }
  assert.fail('Finite Armour continuation did not settle');
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: sourceDirectory + 'use/authority.json',
  contractVersion: 'T28-W3-07-native-before-armour-reaction-continuation-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const previous = await read(sourceDirectory + 'verification/boundary.json');
    assert.equal(previous.status, 'passed');
    const definition = context.dataset.recordsByKey['army_units:immortal'].payload.upgrades.find(row => row.name === 'Shield Overcharge');
    const evidenceRef = await save('read.json', { definition, previousSourceBoundary: sourceDirectory + 'verification/boundary.json',
      scope: 'declared_skirmish_500_actual_numeric_attack_trigger_and_parent_continuation',
      fullMatch: false, fullRound: false, modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', openProduct: sourceProduct, check: async context => {
    const original = await read(sourceDirectory + 'use/authority.json');
    const state = structuredClone(original.state);
    delete state.pendingOfficialReactionWindow;
    state.log = [];
    const runtime = runtimeFor(context, state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.7.0');
    const domain = runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'ranged_attack');
    assert.ok(domain);
    const action = runtime.instantiate(state, domain, { targetUnitId: 'target' }).action;
    assert.equal(action.sourceAction.actionType, 'roll_ranged_attack_hit_pool');
    assert.deepEqual(action, JSON.parse(JSON.stringify(action)));
    const raw = action.sourceAction.attackAction;
    const fullCount = raw.rangedPlan.chance.count;
    assert.ok(action.chance.count < fullCount);
    const zeroArmour = runtime.apply(state, action, { chanceReveals: Array(action.chance.count).fill(1) }).state;
    assert.equal(zeroArmour.pendingOfficialReactionWindow, undefined);
    assert.equal(readOfficialRangedChoiceParentV1(zeroArmour).armourDemand.armourDice, 0);
    const withoutShield = structuredClone(state);
    withoutShield.pieces.find(row => row.id === 'target').statuses = [];
    const noReactionDomain = runtime.enumerate(withoutShield).parameterDomains.find(row => row.actionType === 'ranged_attack');
    assert.equal(runtime.instantiate(withoutShield, noReactionDomain, { targetUnitId: 'target' }).action.sourceAction.actionType,
      'ranged_attack');
    for (const id of ids) {
      const product = registry();
      try {
        const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
        const m = context.manifest;
        const manifest = createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset,
          snapshot: context.snapshot, sourceRevision: await read(m.source.sourceRevisionRef),
          datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef,
          referenceSources: m.source.references, sourcePolicy: m.source.policy,
          components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: '3.7.0',
            integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
        product.resolver.register(manifest);
        const resolved = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'ability_component' });
        await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
          scenario: { scale: 500, placementAndPhaseDeclared: true, fullMatch: false, triggerWindowDeclared: false } }));
      } finally { product.close(); }
    }
    const evidenceRef = await save('compile.json', { sourceArmyRosterRef: sourceDirectory + 'compile.json',
      originalAttack: raw, prefixCount: action.chance.count, fullCount,
      noArmourDemandSkipsReaction: true, unshieldedSkipsReaction: true, counterfactualOnlyForNegativeDiceCase: true });
    return { evidenceRef, checkpointRef: output + 'use/authority.json' };
  } },
  { name: 'consume', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const prior = await saved(id + '/consume.json');
      if (prior) { cases.push(prior); continue; }
      const branch = await product.branch(id);
      try {
        const { native, authority, runtime } = branch;
        const credentials = await native.create(roomId(id), authority);
        await native.commit({ roomId: roomId(id), credential: credentials.player1, operationKey: 'hit-pool',
          select: row => row.actionType === 'ranged_attack', parameters: () => ({ targetUnitId: 'target' }) });
        let current = await native.store.loadRoom(roomId(id));
        const firstParent = readOfficialRangedChoiceParentV1(current.envelope.state);
        assert.equal(firstParent.stage, 'reaction');
        assert.ok(firstParent.armourDemand.armourDice > 0);
        assert.equal(firstParent.armourRolls, undefined);
        await save(id + '/hit-checkpoint.json', { envelope: current.envelope });
        await native.commit({ roomId: roomId(id), credential: credentials.player1, operationKey: 'attacker-reaction-pass',
          select: row => row.actionType === 'pass_reaction_family_window', parameters: () => ({}) });
        current = await native.store.loadRoom(roomId(id));
        const state = current.envelope.state;
        assert.equal(state.activeSideKey, 'player2');
        const parent = readOfficialRangedChoiceParentV1(state);
        assert.deepEqual(parent.prefixRolls, firstParent.prefixRolls);
        const menu = runtime.enumerate(state);
        const choice = menu.parameterDomains.find(row => row.actionType === 'resolve_reaction_family_ability');
        assert.ok(choice);
        const semantic = { paymentCardInstanceIds: choice.parameterSchema.paymentCardInstanceIds.const };
        assert.throws(() => runtime.instantiate(state, choice, { ...semantic, tough: 99 }), /SEMANTIC_PARAMETERS_REQUIRED/);
        const nativeAction = runtime.instantiate(state, choice, semantic).action;
        assert.throws(() => runtime.apply(state, { ...nativeAction, sourceRuntimeKind: 'reaction' }, {}), /REACTION_WINDOW_REQUIRED/);
        const tampered = structuredClone(state);
        tampered.pendingOfficialRangedPrecisionChoice.prefixRolls[0] = 7;
        assert.throws(() => runtime.enumerate(tampered), /PRECISION_PARENT_INVALID/);
        const query = runtime.query(state, { queryKind: 'reaction_window' });
        assert.equal(query.result.triggerHash, parent.armourReactionTriggerHash);
        assert.deepEqual(await native.store.loadRoom(roomId(id)), current);
        const applied = await native.commit({ roomId: roomId(id), credential: credentials.player2, operationKey: 'defender-reaction',
          select: row => row.actionType === (id === 'use' ? 'resolve_reaction_family_ability' : 'pass_reaction_family_window'),
          parameters: row => id === 'use' ? { paymentCardInstanceIds: row.parameterSchema.paymentCardInstanceIds.const } : {} });
        assert.equal(applied.preview.core.chanceTicket, null);
        const resolved = await native.store.loadRoom(roomId(id));
        const savedParent = readOfficialRangedChoiceParentV1(resolved.envelope.state);
        assert.equal(savedParent.stage, 'defence');
        assert.equal(savedParent.toughValue, id === 'use' ? 2 : 0);
        assert.equal(savedParent.armourRolls, undefined);
        assert.deepEqual(savedParent.prefixRolls, firstParent.prefixRolls);
        await save(id + '/reaction-checkpoint.json', { envelope: resolved.envelope });
        const value = { id, revision: resolved.stateRevision, actualTriggerCreated: true,
          prefixRolls: savedParent.prefixRolls, armourDemand: savedParent.armourDemand,
          tough: savedParent.toughValue, defenceDiceRolledBeforeReaction: false, queryReadOnly: true };
        await save(id + '/consume.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('consume.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'successor', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const prior = await saved(id + '/successor.json');
      if (prior) { cases.push(prior); continue; }
      const branch = await product.branch(id);
      try {
        const { native, authority } = branch;
        const credentials = await native.create(roomId(id), authority);
        const current = await finishPools(branch, id, credentials);
        const state = current.envelope.state;
        const event = state.log.flatMap(row => row.events || []).find(row => row.type === 'ranged_attack');
        assert.ok(event);
        const stages = event.stages;
        const naturalSaves = stages.armour.rolls.filter(roll => roll !== 1 && (roll === 6 || roll >= stages.armour.threshold)).length;
        const selected = stages.armour.convertedFailedDieIndices || [];
        assert.equal(stages.armour.toughValue, id === 'use' ? 2 : 0);
        assert.equal(stages.armour.saves, naturalSaves + selected.length);
        assert.ok(selected.length <= (id === 'use' ? 2 : 0));
        const first = await read(output + id + '/hit-checkpoint.json');
        assert.deepEqual(stages.hit.rolls, first.envelope.state.pendingOfficialRangedPrecisionChoice.hitRolls);
        const payments = state.log.flatMap(row => row.events || []).filter(row => row.type === 'reaction_resource_paid');
        assert.equal(payments.length, id === 'use' ? 1 : 0);
        const reaction = state.officialReactionResolutionHistory.find(row => row.triggerKind === 'before_armour_roll');
        assert.equal(reaction.consumedByHost, true);
        const legal = await native.room.legalSpace({ roomId: roomId(id), seatToken: credentials[state.activeSideKey].seatToken });
        assert.equal(legal.ok, true, JSON.stringify(legal));
        assert.ok(legal.legalSpace.parameterDomains.length || legal.legalSpace.finiteActions.length);
        await save(id + '/checkpoint.json', { envelope: current.envelope });
        const value = { id, revision: current.stateRevision, event, payments,
          convertedDice: selected.length, savedHitDiceReused: true, reactionConsumedExactlyOnce: true, nextLegalSpaceAvailable: true };
        await save(id + '/successor.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('successor.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        const { native, authority } = branch;
        await native.create(roomId(id), authority);
        const current = await native.store.loadRoom(roomId(id));
        const bundle = await native.store.loadReplayBundle(roomId(id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (const file of ['hit-checkpoint.json', 'reaction-checkpoint.json', 'armour-checkpoint.json', 'checkpoint.json']) {
          const checkpoint = await saved(id + '/' + file);
          if (!checkpoint) continue;
          const expected = checkpoint.envelope;
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(current.envelope, (await read(output + id + '/checkpoint.json')).envelope);
        cases.push({ id, revision: current.stateRevision, receipts: receipts.length, fullReplayExact: true });
      } finally { branch.close(); }
    }
    const evidenceRef = await save('cold-recovery.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;
