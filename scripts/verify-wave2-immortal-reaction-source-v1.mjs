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
import { OFFICIAL_FAQ_REACTION_POLICY_V13 } from '../packages/rule-atoms/official-faq-reaction-policy-v13.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'immortal-reaction-source/';
const directory = path.join(root, output);
const definitionId = 'unit:immortal/shield-overcharge-any-phase@1';
const ids = ['use', 'decline'];
const roomId = id => 'wave2-immortal-reaction-source-' + id;
const releaseId = id => 'wave3-u83-c84-r50-immortal-reaction-source-' + id + '-v1';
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
    definitionIds: [], includeRanged: true });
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
function reactionChoices(runtime, state) {
  return runtime.enumerate(state).parameterDomains.filter(row => row.actionType === 'resolve_reaction_family_ability');
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: parent + 'point-defense/read.json',
  contractVersion: 'T28-W3-07-immortal-source-and-declared-window-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const source = context.dataset.recordsByKey['army_units:immortal'].payload.upgrades
      .find(row => row.name === 'Shield Overcharge');
    assert.equal(source.costS, 20);
    assert.equal(source.activation, '<Reaction>\n(1 Psionic Energy)');
    const evidenceRef = await save('read.json', { source, dataVersions: context.dataset.dataVersions,
      scope: 'source_and_declared_before_armour_window', nativeAttackTriggerPending: true,
      parentArmourContinuationPending: true, modelCalls: 0 });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef: 'scripts/verify-wave2-immortal-reaction-source-v1.mjs#scale-from-builder', openProduct: sourceProduct, check: async context => {
    const base = (await read(parent + 'heavy-plating/numeric/authority.json')).state;
    const original = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state;
    const candidatesBySide = {
      player1: { sideKey: 'player1', scaleId: 'Skirmish', mineralBudget: 500,
        factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: [],
        units: [{ unitInstanceId: 'actor', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] }] },
      player2: { sideKey: 'player2', scaleId: 'Skirmish', mineralBudget: 500,
        factionRecordKey: 'tactical_cards:khalai', tacticalCardRecordKeys: [],
        units: [{ unitInstanceId: 'target', recordKey: 'army_units:immortal', compositionKind: 'small',
          upgrades: [{ upgradeName: 'Shield Overcharge' }] }] },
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
    assert.equal(runtime.descriptor.runtimeVersion, '3.6.0');
    assert.equal(runtime.descriptor.currentProductAbilityExactCount, 1);
    const attackDomain = runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'ranged_attack');
    assert.ok(attackDomain);
    const attack = runtime.instantiate(state, attackDomain, { targetUnitId: 'target' }).action;
    const opened = runtime.reactionAdapter.openReactionWindow(state, { triggerKind: 'before_armour_roll',
      phase: 'assault', activeSideKey: 'player1', activationId: 'declared-r1-assault-actor',
      sourceActionHash: hash(attack.sourceAction),
      context: { attackerPieceId: 'actor', targetPieceId: 'target', enemyReactionAllowed: true } });
    const firstPass = runtime.enumerate(opened.state).parameterDomains.find(row => row.actionType === 'pass_reaction_family_window');
    const advanced = runtime.apply(opened.state, runtime.instantiate(opened.state, firstPass, {}).action, {}).state;
    assert.equal(advanced.activeSideKey, 'player2');
    assert.ok(reactionChoices(runtime, advanced).length);
    const noShield = structuredClone(advanced);
    noShield.pieces.find(row => row.id === 'target').statuses = [];
    assert.equal(reactionChoices(runtime, noShield).length, 0);
    const unpurchased = structuredClone(advanced);
    const unpurchasedTarget = unpurchased.pieces.find(row => row.id === 'target');
    unpurchasedTarget.selectedUpgradeNames = [];
    unpurchasedTarget.equipment = [];
    assert.equal(reactionChoices(runtime, unpurchased).length, 0);
    const unpaid = structuredClone(advanced);
    unpaid.cardResources.player2.forEach(card => { card.readiness = 'exhausted'; });
    assert.equal(reactionChoices(runtime, unpaid).length, 0);
    const wrong = structuredClone(state);
    wrong.officialReactionFamilySourceBundle.normalizedDatasetHash = '0'.repeat(64);
    assert.throws(() => runtimeFor(context, wrong), /CHARACTERISTIC_REACTION_SOURCE_MISMATCH/);
    const domain = reactionChoices(runtime, advanced)[0];
    const parameters = { paymentCardInstanceIds: domain.parameterSchema.paymentCardInstanceIds.const };
    const action = runtime.instantiate(advanced, domain, parameters).action;
    assert.deepEqual(action, JSON.parse(JSON.stringify(action)));
    assert.throws(() => runtime.instantiate(advanced, domain, { ...parameters, tough: 99 }), /SEMANTIC_PARAMETERS_REQUIRED/);
    assert.throws(() => runtime.instantiate(advanced, domain, { paymentCardInstanceIds: [] }), /PAYMENT_SELECTION_INVALID/);
    const immortalTurn = structuredClone(state);
    immortalTurn.activeSideKey = 'player2';
    const photon = runtime.enumerate(immortalTurn).parameterDomains.find(row => row.pieceId === 'target'
      && row.weaponName === 'Left Photon Disruptor');
    assert.ok(photon);
    const photonAction = runtime.instantiate(immortalTurn, photon, { targetUnitId: 'actor' }).action.sourceAction;
    const photonContext = runtime.ranged.inspectContext(immortalTurn, photonAction);
    const layout = photonContext.mechanicalPlan.chance.layout;
    const fixedRolls = [...Array(layout.hit).fill(6), ...Array(layout.surge).fill(1),
      ...Array(layout.armour).fill(1), ...Array(layout.evade).fill(1)];
    const concentrated = runtime.ranged.resolveChance(immortalTurn, photonAction, { chanceReveals: fixedRolls });
    assert.equal(concentrated.resolution.stages.damage.totalDamage, 8);
    assert.equal(concentrated.casualtyDomain.casualtyCount, 1);
    assert.equal(concentrated.casualtyDomain.postDamageMarker, 0);
    assert.equal(concentrated.casualtyDomain.discardedOverflowDamage, 6);
    await save('concentrated-fire-fixed-roll.json', { counterfactualOnly: true, nativeReceiptCreated: false,
      profile: photonContext.profile, fixedRolls, resolution: concentrated.resolution, casualtyDomain: concentrated.casualtyDomain });
    for (const id of ids) {
      const registryProduct = registry();
      try {
        const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
        const m = context.manifest;
        const manifest = createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset,
          snapshot: context.snapshot, sourceRevision: await read(m.source.sourceRevisionRef),
          datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef,
          referenceSources: m.source.references, sourcePolicy: m.source.policy,
          components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: '3.6.0',
            integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
        registryProduct.resolver.register(manifest);
        const resolved = await registryProduct.resolver.resolve({ releaseId: releaseId(id), purpose: 'ability_component' });
        await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state: opened.state,
          scenario: { scale: 500, fullMatch: false, placementAndPhaseDeclared: true,
            triggerWindowDeclared: true, nativeAttackTriggerPending: true, parentArmourContinuationPending: true } }));
      } finally { registryProduct.close(); }
    }
    const evidenceRef = await save('compile.json', { candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide,
      sourceBundle: runtime.reactionBundle, originalAttack: attack, semanticInputsOnly: true,
      unshieldedRejected: true, unpurchasedRejected: true, paymentUnavailableRejected: true,
      sourceMismatchRejected: true, nativeJsonExact: true });
    return { evidenceRef, checkpointRef: output + 'use/authority.json' };
  } },
  { name: 'consume', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        const { native, authority, runtime } = branch;
        const credentials = await native.create(roomId(id), authority);
        await native.commit({ roomId: roomId(id), credential: credentials.player1, operationKey: 'first-pass',
          select: row => row.actionType === 'pass_reaction_family_window', parameters: () => ({}) });
        const current = await native.store.loadRoom(roomId(id));
        assert.equal(current.envelope.state.activeSideKey, 'player2');
        const query = runtime.query(current.envelope.state, { queryKind: 'reaction_window' });
        assert.equal(query.result.triggerKind, 'before_armour_roll');
        assert.deepEqual(await native.store.loadRoom(roomId(id)), current);
        await save(id + '/priority-checkpoint.json', { envelope: current.envelope });
        cases.push({ id, queryReadOnly: true, revision: current.stateRevision });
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
        const { native, authority, runtime } = branch;
        const credentials = await native.create(roomId(id), authority);
        const committed = await native.commit({ roomId: roomId(id), credential: credentials.player2, operationKey: 'defender-choice',
          select: row => row.actionType === (id === 'use' ? 'resolve_reaction_family_ability' : 'pass_reaction_family_window'),
          parameters: row => id === 'use' ? { paymentCardInstanceIds: row.parameterSchema.paymentCardInstanceIds.const } : {} });
        assert.equal(committed.preview.core.chanceTicket, null);
        const current = await native.store.loadRoom(roomId(id));
        const state = current.envelope.state;
        assert.equal(state.pendingOfficialReactionWindow, undefined);
        assert.equal(state.activeSideKey, 'player1');
        const triggerHash = authority.state.pendingOfficialReactionWindow.triggerHash;
        const projection = runtime.query(state, { queryKind: 'reaction_resolution', triggerHash });
        assert.equal(projection.result.tough, id === 'use' ? 2 : 0);
        const payments = state.log.flatMap(row => row.events || []).filter(row => row.type === 'reaction_resource_paid');
        assert.equal(payments.length, id === 'use' ? 1 : 0);
        if (payments.length) { assert.equal(payments[0].resourceType, 'PE'); assert.equal(payments[0].resourceCost, 1); }
        const menu = await native.room.legalSpace({ roomId: roomId(id), seatToken: credentials.player1.seatToken });
        assert.equal(menu.ok, true, JSON.stringify(menu));
        assert.ok(menu.legalSpace.parameterDomains.length);
        await save(id + '/checkpoint.json', { envelope: current.envelope });
        const value = { id, revision: current.stateRevision, tough: projection.result.tough,
          payments, reactionClosed: true, originalSideRestored: true, idempotentReplayVerified: committed.idempotentReplayVerified,
          nativeAttackTriggerPending: true, parentArmourContinuationPending: true };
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
        for (const name of ['priority-checkpoint.json', 'checkpoint.json']) {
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
