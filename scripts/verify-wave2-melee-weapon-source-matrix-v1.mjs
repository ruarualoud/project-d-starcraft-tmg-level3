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
import { createOfficialAttackProfileCatalogueV1 } from '../packages/source-data/official-attack-profile-catalogue-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1, completeWave3MeleePoolsV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const prior = parent + 'immortal-stomp/';
const output = parent + 'remaining-melee-weapons/';
const directory = path.join(root, output);
const specs = [
  { id: 'watchers', recordKey: 'army_units:nerazim_watchers__adept_', weaponName: 'Strike',
    definitionId: 'unit:nerazim_watchers__adept_/strike-combat-phase@1', faction: 'tactical_cards:nerazim', cards: [] },
  { id: 'ravager', recordKey: 'army_units:ravager', weaponName: 'Claws',
    definitionId: 'unit:ravager/claws-combat-phase@1', faction: 'tactical_cards:kerrigan_s_swarm', cards: ['tactical_cards:accelerating_creep'] },
  { id: 'tank', recordKey: 'army_units:siege_tank', weaponName: 'Rolling Over',
    definitionId: 'unit:siege_tank/rolling-over-combat-phase@1', faction: 'tactical_cards:terran_armed_forces',
    cards: ['tactical_cards:factory__tech_lab_'] },
  { id: 'zeratul', recordKey: 'army_units:zeratul', weaponName: 'Master Warp Blade',
    definitionId: 'unit:zeratul/master-warp-blade-combat-phase@1', faction: 'tactical_cards:nerazim', cards: [] },
];
const releaseId = id => 'wave3-u83-c84-r50-melee-weapon-matrix-' + id + '-v1';
const roomId = id => 'wave2-melee-weapon-matrix-' + id;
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
  try { return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-immortal-stomp-single-v1', purpose: 'ability_component' }); }
  finally { product.close(); }
}
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: state, definitionIds: [], includeMelee: true });
async function createScene(context, spec) {
  const original = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state;
  const base = (await read(prior + 'single/authority.json')).state;
  const candidatesBySide = structuredClone((await read(prior + 'compile.json')).cases[0].candidatesBySide);
  candidatesBySide.player2.factionRecordKey = spec.faction;
  candidatesBySide.player2.tacticalCardRecordKeys = spec.cards;
  candidatesBySide.player2.units = [{ unitInstanceId: 'actor', recordKey: spec.recordKey, compositionKind: 'small', upgrades: [] }];
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: original.officialRosterDisclosureDataBundle, includeMelee: true,
    meleeWeaponDefinitionIds: [spec.definitionId] });
  const state = { ...roster.state, round: 1, phase: 'combat', activeSideKey: 'player2', firstPlayerSideKey: 'player1',
    engagementScale: 'Skirmish', armyBuildingEngagementScale: 'Skirmish', board: structuredClone(base.board), log: [],
    officialModelGapTransitPolicy: structuredClone(base.officialModelGapTransitPolicy),
    officialStatusStayInPlayDataBundle: structuredClone(base.officialStatusStayInPlayDataBundle),
    officialMissionRuntimeDescriptor: structuredClone(base.officialMissionRuntimeDescriptor),
    supplyLossLedger: createOfficialSupplyLossLedgerV1({ round: 1, rulesRuntimeHash: base.officialMissionRuntimeDescriptor.runtimeHash }),
    phaseFirstActorByRound: { '1:combat': { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player2' } } };
  const actor = state.pieces.find(row => row.id === 'actor');
  const marines = state.pieces.find(row => row.id === 'marines');
  const contactX = 16 + actor.models[0].baseWidthInches / 2 + marines.models[0].baseWidthInches / 2 + 0.5;
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false; piece.deploymentStatus = 'declared_engineering_placement';
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: piece.id === 'actor' ? 16 - index % 2 * (model.baseWidthInches + 0.1)
        : piece.id === 'marines' ? contactX + index % 2 * (model.baseWidthInches + 0.1) : 8 + index * (model.baseWidthInches + 0.1),
      yInches: piece.id === 'blockers' ? 28 : 12 + Math.floor(index / 2) * (model.baseDepthInches + 0.1) }));
  }
  const runtime = runtimeFor(context, state);
  const profile = state.officialAttackProfileCatalogueV2.profilesByProfileKey[spec.recordKey + '::combat::' + spec.weaponName];
  const domain = runtime.enumerate(state).parameterDomains.find(row => row.pieceId === 'actor' && row.weaponName === spec.weaponName);
  assert.ok(domain);
  const parameters = { closeRanksMode: 'decline', allocations: [{ targetUnitId: 'marines', dice: domain.constraints.declineCloseRanksAttackDice }],
    ...(profile.effects.some(row => row.effectAtomId === 'attack-effect:surge-armour-bypass-v1') ? { surgeTargetUnitId: 'marines' } : {}) };
  return { state, candidatesBySide, profile, parameters };
}
function rawAttack(action) {
  let source = action;
  while (source && !source.meleePlan) source = source.attackAction || source.sourceAction;
  assert.ok(source?.meleePlan); return source;
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec) {
    const context = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'ability_component' });
    const authority = await read(output + spec.id + '/authority.json');
    const runtime = runtimeFor(context, authority.state);
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, spec.id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { authority, runtime, native, close: () => native.close() };
  } };
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: prior + 'verification/boundary.json',
  contractVersion: 'T28-W3-07-remaining-four-numeric-melee-weapon-bindings-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    assert.equal((await read(prior + 'verification/boundary.json')).status, 'passed');
    const definitions = specs.map(spec => ({ ...spec, source: context.dataset.recordsByKey[spec.recordKey].payload.upgrades
      .find(row => row.name === spec.weaponName) }));
    for (const row of definitions) { assert.ok(row.source); assert.equal(row.source.phase, 'Combat Phase'); }
    const evidenceRef = await save('read.json', { definitions, modelCalls: 0, scale: 500, fullMatch: false,
      placementAndPhaseDeclared: true, sharedNativeMeleeConsumerRef: prior + 'REPORT.zh-CN.md' });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef: 'packages/source-data/official-attack-profile-catalogue-v1.mjs#current-api-explicit-null-surge', openProduct: sourceProduct, check: async context => {
    const cases = [];
    for (const spec of specs) {
      const previous = await saved(spec.id + '/compile.json');
      if (previous) { cases.push(previous); continue; }
      const scene = await createScene(context, spec);
      const { state, profile, parameters } = scene;
      if (spec.id === 'ravager') {
        assert.equal(profile.surge, null);
        assert.ok(!profile.effects.some(row => row.effectAtomId === 'attack-effect:surge-armour-bypass-v1'));
        assert.throws(() => createOfficialAttackProfileCatalogueV1({ dataset: context.dataset, snapshot: context.snapshot,
          recordKeys: [spec.recordKey] }), /OFFICIAL_ATTACK_SURGE_UNKNOWN/);
      }
      const runtime = runtimeFor(context, state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.10.0');
      assert.equal(runtime.descriptor.currentProductAbilityExactCount, 1);
      const execution = runtime.catalogue.definitions.find(row => row.definitionId === spec.definitionId).execution;
      assert.equal(execution.status, 'executable_exact');
      const query = runtime.query(state, { queryKind: 'melee_action_preview', actionType: 'fight', pieceId: 'actor',
        weaponName: spec.weaponName, parameters });
      assert.equal(query.result.action.sourceDefinitionId, spec.definitionId);
      const action = rawAttack(query.result.action);
      const actor = state.pieces.find(row => row.id === 'actor');
      assert.ok(action.meleePlan.contributingModelIds.length > 0);
      assert.ok(action.meleePlan.contributingModelIds.every(id => actor.models.some(model => model.id === id)));
      assert.equal(action.meleePlan.attackDice, action.meleePlan.contributingModelIds.length * profile.rateOfAttack);
      const inspected = runtime.melee.inspectContext(state, action);
      const rolls = inspected.targets.flatMap(row => [...Array(row.layout.hit).fill(6), ...Array(row.layout.surge || 0).fill(6),
        ...Array(row.layout.armour).fill(1), ...Array(row.layout.evade).fill(1)]);
      const fixed = runtime.melee.resolveChance(state, action, { chanceReveals: rolls });
      assert.equal(fixed.rows[0].resolution.totalDamage, action.meleePlan.attackDice * profile.damage);
      const instant = profile.effects.some(row => row.effectAtomId === 'attack-effect:instant-v1');
      assert.equal(action.meleePlan.fightChancePlan.enemyReactionDeclarationAllowed, !instant);
      const descriptorRef = await save(spec.id + '/runtime.json', runtime.descriptor);
      const m = context.manifest;
      const manifest = createOfficialReleaseManifestV2({ releaseId: releaseId(spec.id), dataset: context.dataset, snapshot: context.snapshot,
        sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
        sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
        components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: '3.10.0',
          integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
      const product = registry();
      try {
        product.resolver.register(manifest);
        const resolved = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'ability_component' });
        await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
          scenario: { scale: 500, fullMatch: false, placementAndPhaseDeclared: true, sourceDefinitionId: spec.definitionId } }));
      } finally { product.close(); }
      const value = { id: spec.id, parameters, profile, currentModels: actor.currentModels,
        contributingModelIds: action.meleePlan.contributingModelIds, candidatesBySide: scene.candidatesBySide,
        audits: state.armyCompositionUpgradeAuditsBySide, query, execution,
        fixedRollCounterfactual: { rolls, result: fixed, nativeReceiptCreated: false } };
      await save(spec.id + '/compile.json', value); cases.push(value);
    }
    const evidenceRef = await save('compile.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'consume', openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const prior = await saved(spec.id + '/consume.json');
      if (prior) { cases.push(prior); continue; }
      const branch = await product.branch(spec);
      try {
        const { native } = branch;
        const credentials = await native.create(roomId(spec.id), branch.authority);
        const prepared = await read(output + spec.id + '/compile.json');
        const applied = await native.commit({ roomId: roomId(spec.id), credential: credentials.player2, operationKey: 'hit-pool',
          select: row => row.actionType === 'fight' && row.pieceId === 'actor' && row.weaponName === spec.weaponName,
          parameters: () => prepared.parameters });
        assert.deepEqual(applied.preview.core.action, prepared.query.result.action);
        const current = await native.store.loadRoom(roomId(spec.id));
        await save(spec.id + '/hit-checkpoint.json', { envelope: current.envelope });
        const value = { id: spec.id, revision: current.stateRevision, queryEqualsNative: true,
          sourceDefinitionId: applied.preview.core.action.sourceDefinitionId, idempotentReplayVerified: applied.idempotentReplayVerified };
        await save(spec.id + '/consume.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('consume.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'successor', openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const previous = await saved(spec.id + '/successor.json');
      if (previous) { cases.push(previous); continue; }
      const branch = await product.branch(spec);
      try {
        const { native, runtime } = branch;
        const credentials = await native.create(roomId(spec.id), branch.authority);
        const compiled = await read(output + spec.id + '/compile.json');
        let current = await completeWave3MeleePoolsV1({ directory: path.join(directory, spec.id), native, runtime,
          roomId: roomId(spec.id), credentials, operationPrefix: 'pool' });
        const event = current.envelope.state.log.flatMap(row => row.events || []).find(row => row.type === 'close_combat_attack'
          && row.pieceId === 'actor' && row.weaponName === spec.weaponName);
        assert.ok(event);
        assert.equal(event.stages.hitRolls.length, compiled.parameters.allocations[0].dice);
        assert.equal(event.stages.hitThreshold, compiled.profile.hitThreshold);
        assert.equal(event.stages.damagePerDie, compiled.profile.damage);
        assert.equal(event.enemyReactionAllowed, !compiled.profile.effects.some(row => row.effectAtomId === 'attack-effect:instant-v1'));
        if (current.envelope.state.activeSideKey === 'player2') await native.commit({ roomId: roomId(spec.id),
          credential: credentials.player2, operationKey: 'finish-activation', select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
        current = await native.store.loadRoom(roomId(spec.id));
        assert.equal(current.envelope.state.activeSideKey, 'player1');
        const menu = await native.room.legalSpace({ roomId: roomId(spec.id), seatToken: credentials.player1.seatToken });
        assert.equal(menu.ok, true, JSON.stringify(menu));
        assert.ok(menu.legalSpace.parameterDomains.length || menu.legalSpace.finiteActions.length);
        await save(spec.id + '/checkpoint.json', { envelope: current.envelope });
        const value = { id: spec.id, revision: current.stateRevision, event, nextSide: 'player1', nextMenuAvailable: true,
          units: current.envelope.state.pieces.map(row => ({ id: row.id, models: row.currentModels,
            supply: row.currentSupply, damageMarker: row.damageMarker })) };
        await save(spec.id + '/successor.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('successor.json', { cases });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        const { native } = branch;
        await native.create(roomId(spec.id), branch.authority);
        const bundle = await native.store.loadReplayBundle(roomId(spec.id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const checkpoints = (await fs.readdir(path.join(directory, spec.id))).filter(name => name.endsWith('checkpoint.json'));
        for (const name of checkpoints) {
          const checkpoint = await read(output + spec.id + '/' + name);
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, checkpoint.envelope.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, checkpoint.envelope);
        }
        assert.deepEqual((await native.store.loadRoom(roomId(spec.id))).envelope, (await read(output + spec.id + '/checkpoint.json')).envelope);
        cases.push({ id: spec.id, receipts: receipts.length, checkpoints, fullReplayExact: true });
      } finally { branch.close(); }
    }
    const evidenceRef = await save('cold-recovery.json', { cases, unchangedCodeCompatibilityRef: prior + 'cold-recovery.json' });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;
