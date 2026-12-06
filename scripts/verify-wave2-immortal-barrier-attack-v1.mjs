import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialAbilityEffectIrCatalogueV1 } from '../packages/source-data/official-ability-effect-ir-v1.mjs';
import { createOfficialReactionFamilySourceBundleV2, verifyOfficialReactionFamilySourceBundleV1 } from '../packages/product-composition/official-reaction-family-adapter-v1.mjs';
import { OFFICIAL_FAQ_REACTION_POLICY_V13 } from '../packages/rule-atoms/official-faq-reaction-policy-v13.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'immortal-barrier-attack/';
const directory = path.join(root, output);
const definitionId = 'unit:immortal/improved-barrier-any-phase@1';
const ids = ['use', 'decline'];
const roomId = id => 'wave2-immortal-barrier-attack-' + id;
const releaseId = id => 'wave3-u83-c84-r50-immortal-barrier-attack-' + id + '-v1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
async function saved(name) {
  try { return await read(output + name); } catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
async function sourceProduct() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(root, parent, 'point-defense/releases.sqlite') });
  try { return await createOfficialReleaseResolverV2({ store, loadArtifact: read }).resolve({
    releaseId: 'wave3-u83-c84-r50-point-defense-blast-v1', purpose: 'ability_component' });
  } finally { store.close(); }
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
    definitionIds: [], includeRanged: true, includeTargetReactions: true });
}
function registry() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
  return { store, resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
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

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: parent + 'point-defense/read.json',
  contractVersion: 'T28-W3-07-improved-barrier-actual-numeric-attack-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const source = context.dataset.recordsByKey['army_units:immortal'].payload.upgrades
      .find(row => row.name === 'Improved Barrier');
    assert.equal(source.costS, 0);
    assert.equal(source.activation, '<Reaction>\n(0 Psionic Energy)');
    const evidenceRef = await save('read.json', { source, dataVersions: context.dataset.dataVersions,
      scope: 'actual_numeric_target_declaration_damage_cap', nativeAttackTriggerPending: false,
      parentAttackContinuationPending: false, modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef: 'scripts/verify-wave2-immortal-barrier-attack-v1.mjs#current-parameter-rejection', openProduct: sourceProduct, check: async context => {
    const base = (await read(parent + 'heavy-plating/numeric/authority.json')).state;
    const original = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state;
    const candidatesBySide = {
      player1: { sideKey: 'player1', scaleId: 'Skirmish', mineralBudget: 500,
        factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: [],
        units: [{ unitInstanceId: 'actor', recordKey: 'army_units:marauder', compositionKind: 'small', upgrades: [] }] },
      player2: { sideKey: 'player2', scaleId: 'Skirmish', mineralBudget: 500,
        factionRecordKey: 'tactical_cards:khalai', tacticalCardRecordKeys: [],
        units: [{ unitInstanceId: 'target', recordKey: 'army_units:immortal', compositionKind: 'small',
          upgrades: [] }] },
    };
    const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
      legacyDisclosurePolicy: original.officialRosterDisclosureDataBundle, reactionDefinitionIds: [definitionId] });
    const state = { ...setup.state, round: 1, phase: 'assault', activeSideKey: 'player1', firstPlayerSideKey: 'player1',
      engagementScale: candidatesBySide.player1.scaleId, armyBuildingEngagementScale: candidatesBySide.player1.scaleId,
      board: structuredClone(base.board), log: [], officialFaqReactionPolicy: structuredClone(OFFICIAL_FAQ_REACTION_POLICY_V13),
      officialModelGapTransitPolicy: structuredClone(base.officialModelGapTransitPolicy),
      officialStatusStayInPlayDataBundle: structuredClone(base.officialStatusStayInPlayDataBundle),
      officialMissionRuntimeDescriptor: structuredClone(base.officialMissionRuntimeDescriptor),
      supplyLossLedger: structuredClone(base.supplyLossLedger),
      phaseFirstActorByRound: { '1:assault': { round: 1, phase: 'assault', chosenFirstActorSideKey: 'player1' } } };
    for (const piece of state.pieces) {
      piece.isOnField = true; piece.isInReserves = false;
      piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
        xInches: (piece.id === 'actor' ? 10 : 17) + index % 2 * (model.baseWidthInches + 0.1),
        yInches: 12 + Math.floor(index / 2) * (model.baseDepthInches + 0.1) }));
    }
    state.pieces.find(row => row.id === 'target').statuses = ['Shielded'];
    const runtime = runtimeFor(context, state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.12.0');
    assert.equal(runtime.descriptor.currentProductAbilityExactCount, 1);
    const attackDomain = runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'ranged_attack');
    assert.ok(attackDomain);
    const attack = runtime.instantiate(state, attackDomain, { targetUnitId: 'target' }).action;
    assert.equal(attack.actionType, 'declare_ranged_attack_before_target_reaction');
    assert.equal(attack.chance, undefined);
    const query = runtime.query(state, { queryKind: 'ranged_attack_preview', pieceId: 'actor',
      weaponName: 'Quad K12', parameters: { targetUnitId: 'target' } });
    assert.deepEqual(query.result.action, attack);
    const first = runtime.apply(state, attack, {}).state;
    assert.equal(first.pendingOfficialAttackTargetReaction.stage, 'reaction');
    assert.equal(first.pendingOfficialRangedPrecisionChoice, undefined);
    const pass = runtime.enumerate(first).parameterDomains.find(row => row.actionType === 'pass_reaction_family_window');
    const advanced = runtime.apply(first, runtime.instantiate(first, pass, {}).action, {}).state;
    const domain = runtime.enumerate(advanced).parameterDomains.find(row => row.actionType === 'resolve_reaction_family_ability');
    const reacted = runtime.apply(advanced, runtime.instantiate(advanced, domain,
      { paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.const }).action, {}).state;
    const ready = runtime.enumerate(reacted).candidates[0];
    assert.equal(ready.actionType, 'ranged_attack');
    const originalAttack = ready.sourceAction;
    const contextAfter = runtime.ranged.inspectContext(reacted, originalAttack);
    assert.equal(contextAfter.profileForBatch.pierceMatched, true);
    assert.equal(contextAfter.profileForBatch.uncappedDamagePerDie, 2);
    assert.equal(contextAfter.profileForBatch.damagePerDie, 1);
    const layout = contextAfter.mechanicalPlan.chance.layout;
    const fixedRolls = [...Array(layout.hit).fill(6), ...Array(layout.surge).fill(1),
      ...Array(layout.armour).fill(1), ...Array(layout.evade).fill(1)];
    const fixed = runtime.ranged.resolveChance(reacted, originalAttack, { chanceReveals: fixedRolls });
    assert.equal(fixed.resolution.stages.damage.totalDamage, layout.hit);
    const plain = structuredClone(state);
    plain.pieces.find(row => row.id === 'target').statuses = [];
    const plainDomain = runtime.enumerate(plain).parameterDomains.find(row => row.weaponName === 'Quad K12');
    const plainAction = runtime.instantiate(plain, plainDomain, { targetUnitId: 'target' }).action;
    assert.equal(plainAction.actionType, 'ranged_attack');
    const uncapped = runtime.ranged.resolveChance(plain, plainAction.sourceAction, { chanceReveals: fixedRolls });
    assert.equal(uncapped.resolution.stages.damage.totalDamage, 2 * layout.hit);
    await save('fixed-roll-comparison.json', { counterfactualOnly: true, nativeReceiptCreated: false,
      fixedRolls, capped: fixed.resolution, uncapped: uncapped.resolution,
      sameFrozenWeaponAndDice: true, pierceBeforeCap: true });
    const badParent = structuredClone(reacted);
    badParent.pendingOfficialAttackTargetReaction.sourceActionHash = '0'.repeat(64);
    assert.throws(() => runtime.enumerate(badParent), /PARENT_INVALID/);
    const badResolution = structuredClone(reacted);
    badResolution.officialReactionResolutionHistory[0].effects[0].maximumWeaponDamage = 99;
    assert.throws(() => runtime.enumerate(badResolution), /PARENT_INVALID/);
    const extra = { targetUnitId: 'target', maximumWeaponDamage: 1 };
    assert.throws(() => runtime.instantiate(state, attackDomain, extra), /SELECTED_RANGED_PARAMETER_DOMAIN_INVALID/);
    assert.throws(() => runtime.apply(first, ready, {}), /REACTION_WINDOW_REQUIRED/);
    for (const flags of [{ includeTemplateAttacks: true }, { includePrecisionChoices: true },
      { includeMelee: true }, { includeArmourReactions: true }]) {
      assert.throws(() => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
        definitionIds: [], includeRanged: true, includeTargetReactions: true, ...flags }), /TARGET_REACTION_NUMERIC_CONSUMER_REQUIRED/);
    }
    const catalogue = createOfficialAbilityEffectIrCatalogueV1({ dataset: context.dataset,
      identityCatalogue: context.resources.abilityIdentities });
    const shieldOnly = createOfficialReactionFamilySourceBundleV2({ catalogue,
      definitionIds: ['unit:immortal/shield-overcharge-any-phase@1'] });
    assert.deepEqual(shieldOnly, (await read(parent + 'immortal-reaction-source/compile.json')).sourceBundle);
    const both = createOfficialReactionFamilySourceBundleV2({ catalogue,
      definitionIds: [definitionId, 'unit:immortal/shield-overcharge-any-phase@1'] });
    assert.equal(both.routeCount, 2);
    assert.deepEqual(both.triggerKinds, ['attack_target_selected', 'before_armour_roll']);
    const altered = structuredClone(runtime.reactionBundle);
    altered.routes[0].maximumWeaponDamage = 99;
    altered.routes[0].routeHash = hash(Object.fromEntries(Object.entries(altered.routes[0]).filter(([key]) => key !== 'routeHash')));
    altered.bundleHash = hash(Object.fromEntries(Object.entries(altered).filter(([key]) => key !== 'bundleHash')));
    assert.throws(() => verifyOfficialReactionFamilySourceBundleV1(altered), /SOURCE_BUNDLE_INVALID/);
    await save('source-compatibility.json', { shieldBundleHashUnchanged: shieldOnly.bundleHash,
      combinedSourceBundle: both, changedCapRejected: true });
    for (const id of ids) {
      const registryProduct = registry();
      try {
        const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
        const m = context.manifest;
        const manifest = createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset,
          snapshot: context.snapshot, sourceRevision: await read(m.source.sourceRevisionRef),
          datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef,
          referenceSources: m.source.references, sourcePolicy: m.source.policy,
          components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: '3.12.0',
            integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
        registryProduct.resolver.register(manifest);
        const resolved = await registryProduct.resolver.resolve({ releaseId: releaseId(id), purpose: 'ability_component' });
        await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
          scenario: { scale: 500, fullMatch: false, placementAndPhaseDeclared: true,
            triggerWindowDeclared: false, nativeAttackTriggerPending: false, parentAttackContinuationPending: false } }));
      } finally { registryProduct.close(); }
    }
    const evidenceRef = await save('compile.json', { candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide,
      sourceBundle: runtime.reactionBundle, originalAttack: attack, targetChoiceBeforeDice: true,
      unshieldedSkipsReaction: true, corruptedParentRejected: true, corruptedResolutionRejected: true,
      numericOnlyConsumerScopeEnforced: true, typedCapAfterPierce: true });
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
        let current = await native.store.loadRoom(roomId(id));
        const query = runtime.query(current.envelope.state, { queryKind: 'ranged_attack_preview',
          pieceId: 'actor', weaponName: 'Quad K12', parameters: { targetUnitId: 'target' } });
        const declared = await native.commit({ roomId: roomId(id), credential: credentials.player1,
          operationKey: 'declare-attack', select: row => row.pieceId === 'actor' && row.weaponName === 'Quad K12',
          parameters: () => ({ targetUnitId: 'target' }) });
        assert.equal(declared.preview.core.chanceTicket, null);
        assert.deepEqual(declared.preview.core.action, query.result.action);
        current = await native.store.loadRoom(roomId(id));
        assert.equal(current.envelope.state.pendingOfficialAttackTargetReaction.stage, 'reaction');
        await save(id + '/declaration-checkpoint.json', { envelope: current.envelope });
        await native.commit({ roomId: roomId(id), credential: credentials.player1,
          operationKey: 'attacker-pass', select: row => row.actionType === 'pass_reaction_family_window', parameters: () => ({}) });
        current = await native.store.loadRoom(roomId(id));
        assert.equal(current.envelope.state.activeSideKey, 'player2');
        await save(id + '/priority-checkpoint.json', { envelope: current.envelope });
        const chosen = await native.commit({ roomId: roomId(id), credential: credentials.player2,
          operationKey: 'defender-choice',
          select: row => row.actionType === (id === 'use' ? 'resolve_reaction_family_ability' : 'pass_reaction_family_window'),
          parameters: row => id === 'use' ? { paymentCardInstanceIds: row.parameterSchema.paymentCardInstanceIds.const } : {} });
        assert.equal(chosen.preview.core.chanceTicket, null);
        current = await native.store.loadRoom(roomId(id));
        const state = current.envelope.state;
        const parent = state.pendingOfficialAttackTargetReaction;
        assert.equal(parent.stage, 'ready');
        assert.equal(state.activeSideKey, 'player1');
        assert.equal(state.pendingOfficialReactionWindow, undefined);
        assert.deepEqual(state.cardResources, (await read(output + id + '/priority-checkpoint.json')).envelope.state.cardResources);
        const ready = runtime.enumerate(state).candidates[0].sourceAction;
        const readyQuery = runtime.query(state, { queryKind: 'ranged_attack_preview', pieceId: 'actor',
          weaponName: 'Quad K12', parameters: { targetUnitId: 'target' } });
        assert.deepEqual(readyQuery.result.action.sourceAction, ready);
        assert.throws(() => runtime.query(state, { queryKind: 'ranged_attack_preview', pieceId: 'actor',
          weaponName: 'Quad K12', parameters: { targetUnitId: 'actor' } }), /TARGET_QUERY_BINDING_INVALID/);
        const context = runtime.ranged.inspectContext(state, ready);
        assert.equal(context.profileForBatch.damagePerDie, id === 'use' ? 1 : 2);
        assert.equal(context.profileForBatch.pierceMatched, true);
        await save(id + '/reaction-checkpoint.json', { envelope: current.envelope });
        const value = { id, revision: current.stateRevision, actualTriggerBeforeAnyDice: true,
          originalSourceActionHash: parent.sourceActionHash, reactionResolutionHash: parent.resolutionHash,
          damagePerDie: context.profileForBatch.damagePerDie, zeroCostNoCardExhaustion: true,
          idempotentReplayVerified: chosen.idempotentReplayVerified };
        await save(id + '/consume.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('consume.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'successor', repairRef: 'scripts/verify-wave2-immortal-barrier-attack-v1.mjs#finish-real-after-action-window', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const prior = await saved(id + '/successor.json');
      if (prior) { cases.push(prior); continue; }
      const branch = await product.branch(id);
      try {
        const { native, authority, runtime } = branch;
        const credentials = await native.create(roomId(id), authority);
        const committed = await native.commit({ roomId: roomId(id), credential: credentials.player1,
          operationKey: 'original-attack', kind: 'finite',
          select: row => row.action.actionType === 'ranged_attack' });
        const current = await native.store.loadRoom(roomId(id));
        const state = current.envelope.state;
        assert.equal(state.pendingOfficialAttackTargetReaction, undefined);
        assert.equal(state.pendingOfficialReactionWindow, undefined);
        const event = state.log.flatMap(row => row.events || []).find(row => row.type === 'ranged_attack');
        assert.ok(event);
        assert.equal(event.stages.damage.damagePerDie, id === 'use' ? 1 : 2);
        const history = state.officialReactionResolutionHistory.find(row => row.triggerKind === 'attack_target_selected');
        assert.equal(history.consumedByHost, true);
        assert.equal(state.log.flatMap(row => row.events || []).filter(row => row.type === 'attack_target_reaction_consumed').length, 1);
        await save(id + '/attack-checkpoint.json', { envelope: current.envelope });
        assert.equal(state.activeSideKey, 'player1');
        assert.equal(state.selectedRosterActivationWindow.stage, 'after_action');
        await native.commit({ roomId: roomId(id), credential: credentials.player1, operationKey: 'finish-activation',
          select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
        const finished = await native.store.loadRoom(roomId(id));
        assert.equal(finished.envelope.state.activeSideKey, 'player2');
        const nextPhoton = runtime.enumerate(finished.envelope.state).parameterDomains.find(row => row.weaponName === 'Left Photon Disruptor');
        const next = runtime.instantiate(finished.envelope.state, nextPhoton, { targetUnitId: 'actor' }).action.sourceAction;
        assert.equal(runtime.ranged.inspectContext(finished.envelope.state, next).profileForBatch.damagePerDie, 2);
        const menu = await native.room.legalSpace({ roomId: roomId(id), seatToken: credentials.player2.seatToken });
        assert.equal(menu.ok, true, JSON.stringify(menu));
        assert.ok(menu.legalSpace.parameterDomains.length || menu.legalSpace.finiteActions.length);
        await save(id + '/checkpoint.json', { envelope: finished.envelope });
        const value = { id, revision: finished.stateRevision, attackRevision: current.stateRevision, event, nextSide: finished.envelope.state.activeSideKey,
          reactionConsumedExactlyOnce: true, zeroCost: true, nextLegalSpaceAvailable: true,
          idempotentReplayVerified: committed.idempotentReplayVerified };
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
        const { native, authority, context } = branch;
        const mixed = structuredClone(authority.state);
        mixed.officialReactionFamilySourceBundle = (await read(output + 'source-compatibility.json')).combinedSourceBundle;
        assert.throws(() => runtimeFor(context, mixed), /TARGET_REACTION_NUMERIC_CONSUMER_REQUIRED/);
        await native.create(roomId(id), authority);
        const current = await native.store.loadRoom(roomId(id));
        const bundle = await native.store.loadReplayBundle(roomId(id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (const name of ['declaration-checkpoint.json', 'priority-checkpoint.json', 'reaction-checkpoint.json', 'attack-checkpoint.json', 'checkpoint.json']) {
          const expected = (await read(output + id + '/' + name)).envelope;
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(current.envelope, (await read(output + id + '/checkpoint.json')).envelope);
        cases.push({ id, receipts: receipts.length, revision: current.stateRevision, fullReplayExact: true });
      } finally { branch.close(); }
    }
    const evidenceRef = await save('cold-recovery.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;
