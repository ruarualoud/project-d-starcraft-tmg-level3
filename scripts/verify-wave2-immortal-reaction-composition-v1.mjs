import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 }
  from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { readOfficialRangedChoiceParentV1 } from '../packages/product-composition/official-ranged-choice-context-v1.mjs';
import { createOfficialTargetReactionAttackContextV1, readOfficialAttackTargetReactionParentV1 }
  from '../packages/product-composition/official-attack-target-reaction-context-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'immortal-reaction-composition/';
const directory = path.join(root, output);
const ids = ['barrier', 'shield'];
const definitionIds = ['unit:immortal/for-the-ancients-assault-phase@1'];
const reactionIds = ['unit:immortal/improved-barrier-any-phase@1', 'unit:immortal/shield-overcharge-any-phase@1'];
const roomId = id => 'wave2-immortal-reaction-composition-' + id;
const releaseId = id => 'wave3-u83-c84-r50-immortal-reaction-composition-' + id + '-v1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
async function saved(name) {
  try { return await read(output + name); }
  catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
function registry() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(root, parent, 'immortal-barrier-attack/releases.sqlite') });
  try { return await createOfficialReleaseResolverV2({ store, loadArtifact: read }).resolve({
    releaseId: 'wave3-u83-c84-r50-immortal-barrier-attack-use-v1', purpose: 'ability_component' });
  } finally { store.close(); }
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state, definitionIds,
    includeRanged: true, includeTargetReactions: true, includePrecisionChoices: true,
    includeArmourChoices: true, includeArmourReactions: true });
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'ability_component' });
    const authority = await read(output + id + '/authority.json');
    const runtime = runtimeFor(context, authority.state);
    assert.deepEqual(runtime.descriptor, await read(output + id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, close: () => native.close() };
  } };
}
function selectedChoice(runtime, state, id) {
  const menu = runtime.enumerate(state);
  const window = state.pendingOfficialReactionWindow;
  const child = readOfficialRangedChoiceParentV1(state);
  if (window) {
    const name = window.triggerKind === 'attack_target_selected' ? 'Improved Barrier' : 'Shield Overcharge';
    const use = state.activeSideKey === 'player2'
      && (name === 'Improved Barrier' ? id === 'barrier' : id === 'shield');
    const domain = menu.parameterDomains.find(row => use
      ? row.actionType === 'resolve_reaction_family_ability' && row.sourceDomain.abilityName === name
      : row.actionType === 'pass_reaction_family_window');
    assert.ok(domain, 'expected reaction choice absent from the real menu');
    return { domain, parameters: use ? { paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.const } : {} };
  }
  if (child?.stage === 'choice' || child?.stage === 'armour_choice') {
    const key = child.stage === 'choice' ? 'convertedFailedHitDieIndices' : 'convertedFailedArmourDieIndices';
    const domain = menu.parameterDomains[0];
    const field = domain.sourceDomain.parameterSchema[key];
    return { domain, parameters: { [key]: field.items.enum.slice(0, field.maxItems) } };
  }
  assert.equal(menu.candidates.length, 1, 'a declared attack continuation should have one finite stage');
  const action = Object.fromEntries(Object.entries(menu.candidates[0])
    .filter(([key]) => !['isEnabled', 'disabledReason', 'score', 'details'].includes(key)));
  return { action };
}
function fixedChance(action) {
  const layout = action.chance?.layout;
  if (!layout) return [];
  const rolls = [];
  for (const stage of action.chance.revealOrder) {
    for (let index = 0; index < layout[stage]; index++) rolls.push(stage === 'hit' && index > 0 ? 6 : 1);
  }
  return rolls;
}
function fixedWalk(runtime, stateInput, id, allRollsOne = false) {
  let state = structuredClone(stateInput);
  const trace = [];
  const domain = runtime.enumerate(state).parameterDomains.find(row => row.weaponName === 'Left Photon Disruptor');
  const declaration = runtime.instantiate(state, domain, { targetUnitId: 'target' }).action;
  state = runtime.apply(state, declaration, {}).state;
  trace.push({ actionType: declaration.actionType, chanceCount: 0, postStateHash: hash(state) });
  for (let step = 0; step < 16; step++) {
    const chosen = selectedChoice(runtime, state, id);
    const action = chosen.action || runtime.instantiate(state, chosen.domain, chosen.parameters).action;
    const rolls = fixedChance(action).map(value => allRollsOne ? 1 : value);
    const before = state;
    if (state.pendingOfficialRangedPrecisionChoice) {
      const missingChild = structuredClone(state);
      delete missingChild.pendingOfficialRangedPrecisionChoice;
      assert.throws(() => runtime.enumerate(missingChild), /ATTACK_TARGET_REACTION_PARENT_INVALID/);
    }
    const result = runtime.apply(state, action, { chanceReveals: rolls });
    state = result.state;
    trace.push({ actionType: action.actionType, sourceRuntimeKind: action.sourceRuntimeKind,
      sideKey: action.sideKey, parameters: chosen.parameters || null, rolls,
      beforeStateHash: hash(before), postStateHash: hash(state), events: result.events });
    const event = result.events.find(row => row.type === 'ranged_attack');
    if (event) return { state, trace, event };
  }
  assert.fail('fixed engineering continuation exceeded its bounded stage count');
}
async function checkpoint(id, current) {
  return save(id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: parent + 'immortal-barrier-attack/compile.json',
  contractVersion: 'T28-W3-07-target-precision-armour-composition-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const unit = context.dataset.recordsByKey['army_units:immortal'].payload;
    const source = unit.upgrades.filter(row => ['For the Ancients', 'Shield Overcharge', 'Improved Barrier'].includes(row.name));
    assert.equal(source.length, 3);
    const ref = await save('read.json', { source, scope: 'declared_skirmish_500_numeric_nested_choices', modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef: 'scripts/verify-wave2-immortal-reaction-composition-v1.mjs#source-base-placement-and-owned-context', openProduct: sourceProduct, check: async context => {
    const base = (await read(parent + 'immortal-barrier-attack/use/authority.json')).state;
    const candidatesBySide = {
      player1: { sideKey: 'player1', scaleId: 'Skirmish', mineralBudget: 500,
        factionRecordKey: 'tactical_cards:khalai', tacticalCardRecordKeys: [],
        units: [{ unitInstanceId: 'actor', recordKey: 'army_units:immortal', compositionKind: 'small',
          upgrades: [{ upgradeName: 'For the Ancients' }] }] },
      player2: { sideKey: 'player2', scaleId: 'Skirmish', mineralBudget: 500,
        factionRecordKey: 'tactical_cards:khalai', tacticalCardRecordKeys: [],
        units: [{ unitInstanceId: 'target', recordKey: 'army_units:immortal', compositionKind: 'small',
          upgrades: [{ upgradeName: 'Shield Overcharge' }] }] },
    };
    const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
      legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
      characteristicDefinitionIds: definitionIds, reactionDefinitionIds: reactionIds });
    const state = { ...structuredClone(base), ...setup.state, log: [] };
    for (const piece of state.pieces) {
      piece.isOnField = true; piece.isInReserves = false;
      piece.models.forEach(model => Object.assign(model, { isOnField: true,
        xInches: 10, yInches: 12 }));
      piece.statuses = ['Shielded'];
    }
    const actorModel = state.pieces.find(row => row.id === 'actor').models[0];
    const targetModel = state.pieces.find(row => row.id === 'target').models[0];
    targetModel.xInches = actorModel.xInches + (actorModel.baseWidthInches + targetModel.baseWidthInches) / 2 + 13;
    const runtime = runtimeFor(context, state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.13.0');
    assert.equal(runtime.descriptor.currentProductAbilityExactCount, 3);
    const sourceDomain = runtime.ranged.enumerate(state).parameterDomains.find(row => row.weaponName === 'Left Photon Disruptor');
    const rawAttack = runtime.ranged.instantiate(state, sourceDomain, { targetUnitId: 'target' }).action;
    const contextBefore = runtime.ranged.inspectContext(state, rawAttack);
    assert.equal(contextBefore.attackerAbilityModifiers.precision, 1);
    assert.ok(contextBefore.geometry.distanceInches > 12 && contextBefore.geometry.distanceInches <= 16);
    const comparisons = [];
    for (const id of ids) {
      const walk = fixedWalk(runtime, state, id);
      assert.equal(walk.event.stages.hit.convertedFailedHitDieIndices.length, 1);
      assert.equal(walk.event.stages.hit.hits, 4);
      assert.equal(walk.event.stages.damage.damagePerDie, id === 'barrier' ? 1 : 2);
      assert.equal(walk.state.pendingOfficialAttackTargetReaction, undefined);
      assert.equal(walk.state.pendingOfficialRangedPrecisionChoice, undefined);
      const reactions = walk.state.officialReactionHistory;
      assert.deepEqual(reactions.map(row => row.abilityName), [id === 'barrier' ? 'Improved Barrier' : 'Shield Overcharge']);
      if (id === 'shield') assert.equal(walk.event.stages.armour.convertedFailedDieIndices.length, 2);
      const ref = await save(id + '/fixed-walk.json', { counterfactualOnly: true, nativeReceiptsCreated: false, ...walk });
      comparisons.push({ id, evidenceRef: ref, damage: walk.event.stages.damage,
        actionTypes: walk.trace.map(row => row.actionType) });
    }
    for (const id of ids) {
      const product = registry();
      try {
        const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
        const m = context.manifest;
        const manifest = createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset,
          snapshot: context.snapshot, sourceRevision: await read(m.source.sourceRevisionRef),
          datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef,
          referenceSources: m.source.references, sourcePolicy: m.source.policy,
          components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: '3.13.0',
            integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
        product.resolver.register(manifest);
        const resolved = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'ability_component' });
        await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
          scenario: { scale: 500, fullMatch: false, placementAndPhaseDeclared: true,
            nativeAttackTriggerRequired: true, nestedPrecisionAndArmourChoices: true } }));
      } finally { product.close(); }
    }
    const ref = await save('compile.json', { candidatesBySide, audits: state.armyCompositionUpgradeAuditsBySide,
      sourceBundle: runtime.reactionBundle, distanceInches: contextBefore.geometry.distanceInches,
      precisionSource: definitionIds[0], comparisons });
    return { evidenceRef: ref, checkpointRef: output + 'barrier/authority.json' };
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
        let current = await native.store.loadRoom(roomId(id));
        const query = runtime.query(current.envelope.state, { queryKind: 'ranged_attack_preview', pieceId: 'actor',
          weaponName: 'Left Photon Disruptor', parameters: { targetUnitId: 'target' } });
        const declared = await native.commit({ roomId: roomId(id), credential: credentials.player1,
          operationKey: 'declare-target', select: row => row.weaponName === 'Left Photon Disruptor',
          parameters: () => ({ targetUnitId: 'target' }) });
        assert.equal(declared.preview.core.chanceTicket, null);
        assert.deepEqual(declared.preview.core.action, query.result.action);
        for (let step = 0; step < 2; step++) {
          current = await native.store.loadRoom(roomId(id)); await checkpoint(id, current);
          const chosen = selectedChoice(runtime, current.envelope.state, id);
          await native.commit({ roomId: roomId(id), credential: credentials[current.envelope.state.activeSideKey],
            operationKey: 'target-choice-' + current.stateRevision,
            select: row => row.domainId === chosen.domain.domainId, parameters: () => chosen.parameters });
        }
        current = await native.store.loadRoom(roomId(id)); await checkpoint(id, current);
        assert.equal(current.envelope.state.pendingOfficialAttackTargetReaction.stage, 'ready');
        const ref = await save(id + '/consume.json', { id, revision: current.stateRevision, attackDiceRolled: false,
          selected: id === 'barrier' ? 'Improved Barrier' : 'pass' });
        cases.push({ id, evidenceRef: ref });
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const prior = await saved(id + '/successor.json');
      if (prior) { cases.push(prior); continue; }
      const branch = await product.branch(id);
      try {
        const { native, authority, runtime } = branch;
        const credentials = await native.create(roomId(id), authority);
        let current;
        for (let step = 0; step < 16; step++) {
          current = await native.store.loadRoom(roomId(id)); await checkpoint(id, current);
          if (current.envelope.state.log.flatMap(row => row.events || []).some(row => row.type === 'ranged_attack')) break;
          const chosen = selectedChoice(runtime, current.envelope.state, id);
          const input = { roomId: roomId(id), credential: credentials[current.envelope.state.activeSideKey],
            operationKey: 'attack-stage-' + current.stateRevision };
          if (chosen.domain) await native.commit({ ...input,
            select: row => row.domainId === chosen.domain.domainId, parameters: () => chosen.parameters });
          else await native.commit({ ...input, kind: 'finite', select: row => row.action.actionType === chosen.action.actionType });
        }
        current = await native.store.loadRoom(roomId(id)); await checkpoint(id, current);
        const event = current.envelope.state.log.flatMap(row => row.events || []).find(row => row.type === 'ranged_attack');
        assert.ok(event, 'original attack must settle');
        assert.equal(event.stages.damage.damagePerDie, id === 'barrier' ? 1 : 2);
        assert.equal(current.envelope.state.pendingOfficialAttackTargetReaction, undefined);
        assert.equal(current.envelope.state.pendingOfficialRangedPrecisionChoice, undefined);
        const attackRevision = current.stateRevision;
        await native.commit({ roomId: roomId(id), credential: credentials.player1, operationKey: 'finish-sidearm-sequence',
          kind: 'finite', select: row => row.action.actionType === 'finish_ranged_attack_sequence' });
        current = await native.store.loadRoom(roomId(id)); await checkpoint(id, current);
        await native.commit({ roomId: roomId(id), credential: credentials.player1, operationKey: 'finish-activation',
          select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
        current = await native.store.loadRoom(roomId(id)); await checkpoint(id, current);
        assert.equal(current.envelope.state.activeSideKey, 'player2');
        const menu = await native.room.legalSpace({ roomId: roomId(id), seatToken: credentials.player2.seatToken });
        assert.equal(menu.ok, true, JSON.stringify(menu));
        assert.ok(menu.legalSpace.parameterDomains.length || menu.legalSpace.finiteActions.length);
        const reactions = current.envelope.state.officialReactionHistory;
        assert.deepEqual(reactions.map(row => row.abilityName), id === 'barrier' ? ['Improved Barrier']
          : event.stages.armour.dice > 0 ? ['Shield Overcharge'] : []);
        assert.ok(current.envelope.state.officialReactionResolutionHistory.every(row => row.consumedByHost));
        await save(id + '/checkpoint.json', { envelope: current.envelope });
        const value = { id, attackRevision, revision: current.stateRevision, event, reactions,
          nextSide: current.envelope.state.activeSideKey, allParentsClosed: true, nextMenuAvailable: true };
        await save(id + '/successor.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        const { native, authority } = branch;
        await native.restoreDependencies(roomId(id), authority);
        const before = await native.store.loadRoom(roomId(id));
        const replayBundle = await native.store.loadReplayBundle(roomId(id));
        const receipts = replayBundle.privateJournal.filter(row => row.payload.type === 'accepted_transition')
          .map(row => row.payload.payload.receipt);
        const checkpoints = (await fs.readdir(path.join(directory, id))).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
        for (const name of checkpoints) {
          const checkpoint = await read(output + id + '/' + name);
          const replay = native.engine.replay({ initialEnvelope: replayBundle.initialEnvelope,
            journal: receipts.slice(0, checkpoint.envelope.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, checkpoint.envelope);
        }
        assert.deepEqual(before.envelope, (await read(output + id + '/checkpoint.json')).envelope);
        assert.deepEqual(await native.store.loadRoom(roomId(id)), before);
        cases.push({ id, revision: before.stateRevision, receipts: receipts.length,
          checkpoints: checkpoints.length, exactReplay: true, currentUnchanged: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;

if (result.status === 'passed' && process.argv.includes('--capture-ownership-red')) {
  const source = (await read(output + 'barrier/checkpoint-r1.json')).envelope.state;
  const childSource = (await read(output + 'barrier/checkpoint-r4.json')).envelope.state;
  const invalid = structuredClone(source);
  invalid.pendingOfficialRangedPrecisionChoice = structuredClone(childSource.pendingOfficialRangedPrecisionChoice);
  const parent = readOfficialAttackTargetReactionParentV1(invalid);
  assert.equal(parent.stage, 'reaction');
  await save('premature-child-red.json', { reproduced: true,
    sourceCheckpoint: output + 'barrier/checkpoint-r1.json', childCheckpoint: output + 'barrier/checkpoint-r4.json',
    prematureChildAcceptedByParent: true, nativeActions: 0, modelCalls: 0 });
  console.log(JSON.stringify({ prematureChildAcceptedByParent: true, nativeActions: 0 }));
}

if (result.status === 'passed' && process.argv.includes('--check-handoff')) {
  const integrity = await runProductBoundaryCheck({ directory: path.join(directory, 'handoff-integrity'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
    sourceRef: output + 'barrier/checkpoint-r4.json', contractVersion: 'T28-W3-07-nested-owner-projection-integrity-v1',
  }, steps: [{ name: 'compile', openProduct, check: async product => {
    const branch = await product.branch('barrier');
    try {
      const { runtime } = branch;
      const state = (await read(output + 'barrier/checkpoint-r4.json')).envelope.state;
      const original = structuredClone(state);
      const child = readOfficialRangedChoiceParentV1(state);
      assert.equal(child.stage, 'choice');
      const view = createOfficialTargetReactionAttackContextV1(state);
      const context = runtime.ranged.inspectContext(view, child.attackAction);
      assert.equal(context.profileForBatch.damagePerDie, 1);
      assert.equal(context.mechanicalPlan.planHash, child.attackAction.rangedPlan.attackPlanHash);
      const roundTrip = JSON.parse(JSON.stringify(view));
      assert.deepEqual(runtime.ranged.inspectContext(roundTrip, child.attackAction), context);
      assert.throws(() => runtime.enumerate(view), /ATTACK_TARGET_REACTION_PARENT_INVALID/);
      const missing = structuredClone(state);
      delete missing.pendingOfficialRangedPrecisionChoice;
      assert.throws(() => runtime.enumerate(missing), /ATTACK_TARGET_REACTION_PARENT_INVALID/);
      const crossed = structuredClone(state);
      crossed.pendingOfficialAttackTargetReaction.childParentHash = '0'.repeat(64);
      const parentBody = Object.fromEntries(Object.entries(crossed.pendingOfficialAttackTargetReaction)
        .filter(([key]) => key !== 'parentHash'));
      crossed.pendingOfficialAttackTargetReaction.parentHash = hash(parentBody);
      assert.throws(() => runtime.enumerate(crossed), /ATTACK_TARGET_REACTION_PARENT_INVALID/);
      const badView = structuredClone(view);
      badView.pendingOfficialAttackTargetReaction.contextChild.attackAction.targetId = 'actor';
      assert.throws(() => runtime.ranged.inspectContext(badView, child.attackAction), /PARENT_INVALID/);
      assert.deepEqual(state, original);
      const ref = await save('handoff-integrity.json', { sourceCheckpoint: output + 'barrier/checkpoint-r4.json',
        validAttackContextProjection: true, jsonRoundTripExact: true, projectionRejectedByComponent: true,
        missingChildRejected: true, resealedCrossedChildRejected: true, corruptedProjectionChildRejected: true,
        originalUnchanged: true, modelCalls: 0, nativeActions: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } }, { name: 'consume', openProduct, check: async product => {
    const branch = await product.branch('barrier');
    try {
      const source = (await read(output + 'barrier/checkpoint-r1.json')).envelope.state;
      const childSource = (await read(output + 'barrier/checkpoint-r4.json')).envelope.state;
      const invalid = structuredClone(source);
      invalid.pendingOfficialRangedPrecisionChoice = structuredClone(childSource.pendingOfficialRangedPrecisionChoice);
      assert.throws(() => branch.runtime.enumerate(invalid), /ATTACK_TARGET_REACTION_PARENT_INVALID/);
      assert.ok(branch.runtime.enumerate(source).parameterDomains.length);
      assert.ok(branch.runtime.enumerate(childSource).parameterDomains.length);
      const ref = await save('premature-child-green.json', { reproducedSourceRef: output + 'premature-child-red.json',
        prematureChildRejected: true, validReactionAccepted: true, validNestedChildAccepted: true,
        nativeActions: 0, modelCalls: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } }, { name: 'successor', openProduct, check: async product => {
    const branch = await product.branch('shield');
    try {
      const walk = fixedWalk(branch.runtime, branch.authority.state, 'shield', true);
      assert.equal(walk.event.stages.hit.hits, 1);
      assert.equal(walk.event.stages.armour.dice, 0);
      assert.deepEqual(walk.state.officialReactionHistory || [], []);
      assert.equal(walk.state.pendingOfficialRangedPrecisionChoice, undefined);
      assert.equal(walk.state.pendingOfficialAttackTargetReaction, undefined);
      const ref = await save('no-armour-demand.json', { counterfactualOnly: true, nativeReceiptsCreated: false,
        allHitRollsFailedThenPrecisionConvertedOne: true, armourBypassedBySurge: true,
        unnecessaryShieldReactionSkipped: true, bothParentsClosed: true, ...walk });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } }] });
  console.log(JSON.stringify({ handoffIntegrity: integrity.status, passed: Object.keys(integrity.passed), failures: integrity.failures }));
  if (integrity.status !== 'passed') process.exitCode = 1;
}
