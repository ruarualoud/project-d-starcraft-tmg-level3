import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { resolveOfficialArmourRollActivationIdV1 } from '../packages/rule-atoms/official-armour-roll-ordinal-v1.mjs';
import { createOfficialTerrainPieceV1 } from '../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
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
import { OFFICIAL_TEMPLATE_ADAPTIVE_BATCH_ORDER_POLICY_V13 }
  from '../packages/rule-atoms/official-template-batch-order-policy-v13.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'tank-declaration-reactions/';
const directory = path.join(root, output);
const roomId = id => 'wave2-tank-declaration-' + id;
const releaseId = id => 'wave3-tank-declaration-' + id + '-v1';
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const specs = [{ id: 'shaped', choice: 'Shaped Blast', dice: 14 }, { id: 'smart', choice: 'Smart Shells', dice: 10 }, { id: 'pass', choice: 'pass', dice: 10 }];
async function save(name, value) { await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n'); return output + name; }
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'tank-coordinated-strike'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-tank-coordinated-strike-source-projection-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
    definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds,
    includeRanged: true, includeTemplateAttacks: true, includeTemplateBatchOrder: true,
    includePrecisionChoices: true, includeArmourChoices: true });
}
async function sceneFor(context, spec) {
  const base = (await read(parent + 'tank-coordinated-strike/source-projection/authority.json')).state;
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:factory__tech_lab_', 'tactical_cards:armory'], units: [
        { unitInstanceId: 'tank-1', recordKey: 'army_units:siege_tank', compositionKind: 'small',
          upgrades: ['Mode Transformation', 'Shaped Blast', 'Smart Shells'].map(upgradeName => ({ upgradeName })) },
        { unitInstanceId: 'goliath-1', recordKey: 'army_units:goliath', compositionKind: 'small', upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: [], units: ['enemy', 'rear-enemy'].map(unitInstanceId =>
        ({ unitInstanceId, recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] })) },
  };
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: ['unit:siege_tank/mode-transformation-movement-phase@1', 'unit:siege_tank/indomitable-assault-phase@1', 'unit:siege_tank/point-blank-assault-phase@1'],
    reactionDefinitionIds: ['unit:siege_tank/shaped-blast-assault-phase@1', 'unit:siege_tank/smart-shells-assault-phase@1'],
    canonicalResourceTypes: true, includeCharacteristicConsumers: true, includeHiddenRangedAndEvade: true, includeIndomitableTemplateBatches: true,
    blastTemplateGeometryAsset: base.officialBlastTemplateGeometryAsset, includeTemplateBatchOrder: true,
    templateBatchOrderPolicy: OFFICIAL_TEMPLATE_ADAPTIVE_BATCH_ORDER_POLICY_V13 });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle', 'engagementScale',
    'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger', 'officialModelGapTransitPolicy',
    'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry'];
  let state = { ...Object.fromEntries(fields.filter(key => base[key] !== undefined).map(key => [key, structuredClone(base[key])])), ...setup.state,
    round: base.round, phase: 'assault', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { [base.round + ':assault']: { round: base.round, phase: 'assault', chosenFirstActorSideKey: 'player1' } } };
  state.board.tokens = []; state.board.markers = []; state.board.effectMarkers = [];
  const positions = { 'tank-1': [10, 10], 'goliath-1': [18.5, spec.id === 'shaped' ? 14 : 26],
    enemy: [spec.id === 'smart' ? 35 : 18.5, 10], 'rear-enemy': [46, 28] };
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: positions[piece.id][0] + index % 3 * 1.3, yInches: positions[piece.id][1] + Math.floor(index / 3) * 1.3 }));
  }
  const mode = (await read(parent + 'tank-coordinated-strike/source/checkpoint-r1.json')).envelope.state.pieces.find(row => row.id === 'tank-1').statuses;
  state.pieces.find(row => row.id === 'tank-1').statuses = structuredClone(mode);
  state.pieces.find(row => row.id === 'enemy').statuses.push('stationary');
  if (spec.id === 'smart') {
    const wall = { ...createOfficialTerrainPieceV1({ id: 'smart-shell-wall', terrainKind: 'impassable', size: 4,
      standableHorizontalSurface: false, footprint: { shape: 'axis_aligned_rectangle', minXMilliInches: 27500,
        maxXMilliInches: 28000, minYMilliInches: 7000, maxYMilliInches: 13000 } }),
      terrainId: 'smart-shell-wall', elevationSurface: false, isRemoved: false, accessPoints: [] };
    state.board.terrain.push(wall);
    state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({ terrainEntries: [
      ...state.board.specialTerrainAgreement.terrainEntries,
      { terrainId: wall.id, terrainKind: wall.terrainKind, adjacentElevationPairs: [], accessPoints: [] }] });
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, phaseAndPositionsDeclared: true, modeSourceRef: parent + 'tank-coordinated-strike/source/checkpoint-r1.json',
    fullRosterSpend: false, fullMatch: false, budget: 2000, modelCalls: 0 };
}
function parametersFor() { return { primaryTargetUnitId: 'enemy', primaryTargetModelId: 'enemy-model-1' }; }
function previewFor(runtime, state) { return runtime.query(state, { queryKind: 'blast_template_attack_preview', pieceId: 'tank-1', parameters: parametersFor() }); }
function rawAction(query) { return query.result.action.sourceAction.attackAction || query.result.action.sourceAction; }
async function registerScene(context, spec, scene) {
  const runtime = runtimeFor(context, scene.state); const descriptorRef = await save(spec.id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const manifest = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(spec.id), dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef, snapshotRef: manifest.source.snapshotRef,
      sourceRevisionRef: manifest.source.sourceRevisionRef, referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'area_ability_component' });
    const { state, ...scenario } = scene;
    await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state, scenario }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec) {
    const authority = await read(output + spec.id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, authority.state);
    assert.deepEqual(runtime.descriptor, await read(output + spec.id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, spec.id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { spec, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.spec.id));
  await save(branch.spec.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope }); return current;
}
async function invoke(branch, credentials, key, select, parameters, kind = 'parameterized', actorSide = null) {
  const current = await checkpoint(branch);
  const result = await branch.native.commit({ roomId: roomId(branch.spec.id), credential: credentials[actorSide || current.envelope.state.activeSideKey],
    operationKey: key, select, parameters, kind }); await checkpoint(branch); return result;
}
async function settle(branch, credentials) {
  for (let index = 0; index < 40; index++) {
    const current = await checkpoint(branch); const state = current.envelope.state;
    const pending = state.pendingOfficialBlastTemplateAttack || state.pendingOfficialRangedPrecisionChoice
      || state.pendingCurrentProductRangedCasualtyChoice || state.pendingAction;
    if (!pending) return current;
    const menu = branch.runtime.enumerate(state);
    if (menu.parameterDomains.length) {
      const domain = menu.parameterDomains[0]; const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
      const field = schema.required[0]; const spec = schema[field] || schema.properties?.[field];
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, row => row.domainId === domain.domainId,
        () => ({ [field]: spec.items ? (spec.items.enum || []).slice(0, spec.minItems || 0) : spec.enum[0] }));
    } else {
      assert.equal(menu.candidates.length, 1);
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, () => true, null, 'finite');
    }
  }
  assert.fail('bounded attack continuation did not settle');
}

const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'tank-coordinated-strike/source/checkpoint-r1.json',
  contractVersion: 'T28-W3-07-Tank-declaration-reactions-v1',
}, steps: [
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const cases = [];
    for (const spec of specs) {
      const scene = await sceneFor(context, spec); const runtime = runtimeFor(context, scene.state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.55.0');
      const before = structuredClone(scene.state);
      const query = runtime.query(scene.state, { queryKind: 'ranged_declaration_options', pieceId: 'tank-1' });
      const choices = query.result[0].parameterSchema.reactionAbilityName.enum;
      assert.ok(choices.includes(spec.choice));
      if (spec.id === 'smart') assert.deepEqual(choices, ['Smart Shells']);
      if (spec.id === 'shaped') assert.deepEqual(choices, ['Shaped Blast']);
      assert.deepEqual(scene.state, before);
      assert.ok(!runtime.enumerate(scene.state).parameterDomains.some(row => row.pieceId === 'tank-1' && row.actionType === 'blast_template_attack'));
      await registerScene(context, spec, scene); cases.push({ id: spec.id, query });
    }
    const ref = await save('compile.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec.id), branch.authority);
        const before = await checkpoint(branch);
        const applied = await invoke(branch, credentials, 'declare', row => row.pieceId === 'tank-1' && row.actionType === 'declare_ranged_attack',
          () => ({ reactionAbilityName: spec.choice }), 'parameterized', 'player1');
        assert.equal(applied.preview.core.chanceTicket, null);
        const after = await checkpoint(branch);
        assert.deepEqual(after.envelope.state.cardResources, before.envelope.state.cardResources);
        assert.equal(after.envelope.state.officialReactionHistory?.length || 0, spec.choice === 'pass' ? 0 : 1);
        assert.equal(after.envelope.state.log.flatMap(row => row.events || []).filter(row => row.type === 'ranged_attack').length, 0);
        assert.ok(after.envelope.state.pendingOfficialRangedAttackDeclaration);
        cases.push({ id: spec.id, revision: after.stateRevision, noAttackDice: true, cost: 0 });
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const prior = await read(output + spec.id + '/result.json').catch(error => { if (error.code === 'ENOENT') return null; throw error; });
      if (prior) { cases.push(prior); continue; }
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec.id), branch.authority);
        const state = (await checkpoint(branch)).envelope.state;
        const query = previewFor(branch.runtime, state); const raw = rawAction(query);
        const context = branch.runtime.templateAttack.inspectContext(state, raw);
        assert.equal(context.mechanicalPlan.chance.layout.hit, spec.dice);
        if (spec.id === 'smart') {
          assert.equal(context.geometry.maximumRangeInches, 24);
          assert.ok(context.profileForBatch.hitDice.every(die => die.hitThreshold === 5));
          assert.equal(context.evadeEligible, true);
          assert.equal(context.authoritativeEvadeReason, 'indirect_fire_without_line_of_sight');
        }
        if (spec.id === 'shaped') {
          assert.equal(context.engagement.targetEngaged, true);
          assert.ok(context.profileForBatch.hitDice.every(die => die.lockedInApplied));
        }
        const applied = await invoke(branch, credentials, 'attack', row => row.pieceId === 'tank-1' && row.weaponName === 'Shock Cannon', () => parametersFor(), 'parameterized', 'player1');
        assert.deepEqual(applied.preview.core.action, query.result.action);
        await settle(branch, credentials);
        const afterAttack = await checkpoint(branch);
        assert.equal(afterAttack.envelope.state.pendingOfficialRangedAttackDeclaration, undefined);
        await invoke(branch, credentials, 'finish', row => row.pieceId === 'tank-1' && row.actionType === 'finish_activation', () => ({}), 'parameterized', 'player1');
        const final = await checkpoint(branch); assert.equal(final.envelope.state.activeSideKey, 'player2');
        const events = final.envelope.state.log.flatMap(row => row.events || []).filter(row => row.type === 'ranged_attack');
        assert.equal(events.length, spec.id === 'shaped' ? 2 : 1);
        if (spec.id === 'shaped') assert.equal(events.find(event => event.targetId === 'goliath-1').stages.hit.dice, 1);
        const saved = { id: spec.id, revision: final.stateRevision, context, events, modelCalls: 0 };
        await save(spec.id + '/result.json', saved); cases.push(saved);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        await branch.native.restoreDependencies(roomId(spec.id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(spec.id)); const bundle = await branch.native.store.loadReplayBundle(roomId(spec.id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (let revision = 0; revision <= before.stateRevision; revision++) {
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, (await read(output + spec.id + '/checkpoint-r' + revision + '.json')).envelope);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(spec.id)), before);
        cases.push({ id: spec.id, receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ gate: 'tank-declaration-reactions', status: result.status, failures: result.failures.length }));

if (process.argv.includes('--controls')) {
  const controls = await runProductBoundaryCheck({ directory: path.join(directory, 'controls'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'successor.json',
    contractVersion: 'T28-W3-07-Tank-declaration-integrity-frequency-legacy-v1',
  }, steps: [
    { name: 'consume', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const spec of specs) {
        const branch = await product.branch(spec);
        try {
          const before = await branch.native.store.loadRoom(roomId(spec.id));
          const declared = (await read(output + spec.id + '/checkpoint-r1.json')).envelope.state;
          const preview = previewFor(branch.runtime, declared); const raw = rawAction(preview);
          const context = branch.runtime.templateAttack.inspectContext(declared, raw); const layout = context.mechanicalPlan.chance.layout;
          const fixed = branch.runtime.templateAttack.resolveChance(declared, raw, { chanceReveals: [
            ...Array(layout.hit).fill(6), ...Array(layout.surge).fill(1), ...Array(layout.armour).fill(1), ...Array(layout.evade).fill(6)] });
          if (spec.id === 'smart') { assert.equal(fixed.resolution.stages.evade.saves, 10); assert.equal(fixed.resolution.stages.damage.totalDamage, 0); }
          if (spec.id === 'shaped') {
            const moving = structuredClone(declared); moving.pieces.find(row => row.id === 'enemy').statuses = [];
            assert.equal(branch.runtime.templateAttack.inspectContext(moving, rawAction(previewFor(branch.runtime, moving))).mechanicalPlan.chance.layout.hit, 10);
          }
          const fake = structuredClone(declared); fake.pendingOfficialRangedAttackDeclaration.resolutionHash = 'invented';
          const { parentHash, ...body } = fake.pendingOfficialRangedAttackDeclaration;
          fake.pendingOfficialRangedAttackDeclaration.parentHash = hash(body);
          assert.throws(() => branch.runtime.query(fake, { queryKind: 'ranged_declaration_options' }), /PARENT_INVALID/);
          const noProof = structuredClone(declared); noProof.officialReactionResolutionHistory = [];
          assert.throws(() => branch.runtime.query(noProof, { queryKind: 'ranged_declaration_options' }), /PARENT_INVALID/);
          const noModeData = structuredClone(declared); delete noModeData.officialSiegeModeDataBundle;
          assert.throws(() => runtimeFor(branch.context, noModeData), /MODE_DATA_REQUIRED/);
          const initial = (await read(output + spec.id + '/checkpoint-r0.json')).envelope.state;
          assert.throws(() => previewFor(branch.runtime, initial), /TEMPLATE_QUERY_DOMAIN_UNAVAILABLE/);
          const domain = branch.runtime.enumerate(initial).parameterDomains.find(row => row.actionType === 'declare_ranged_attack');
          assert.throws(() => branch.runtime.instantiate(initial, domain, { reactionAbilityName: spec.choice, sourceDefinitionId: 'invented' }), /SEMANTIC_CHOICE_REQUIRED/);
          assert.ok(!branch.runtime.enumerate(declared).parameterDomains.some(row => row.actionType === 'finish_activation'));
          const future = structuredClone(before.envelope.state); future.round += 1;
          delete future.selectedRosterActivationWindow;
          const unit = future.pieces.find(row => row.id === 'tank-1'); unit.activatedPhases.assault = false;
          const opened = branch.runtime.reactionAdapter.openReactionWindow(future, { triggerKind: 'ranged_attack_declared',
            phase: 'assault', activeSideKey: 'player1', activationId: resolveOfficialArmourRollActivationIdV1(future, 'tank-1'),
            sourceActionHash: hash({ purpose: 'declared_next_round_frequency_control', round: future.round, pieceId: 'tank-1' }),
            context: { attackerPieceId: 'tank-1', targetPieceId: 'tank-1', weaponProfileKey: 'army_units:siege_tank::assault::Shock Cannon' } });
          const names = branch.runtime.reactionAdapter.legalSpace(opened.state, { sideKey: 'player1' }).parameterDomains.map(row => row.abilityName).filter(Boolean);
          if (spec.choice === 'pass') { assert.ok(names.includes('Shaped Blast')); assert.ok(names.includes('Smart Shells')); }
          else { assert.ok(!names.includes(spec.choice)); assert.ok(names.includes(spec.choice === 'Shaped Blast' ? 'Smart Shells' : 'Shaped Blast')); }
          const sameActivation = branch.runtime.reactionAdapter.openReactionWindow(declared, { triggerKind: 'ranged_attack_declared',
            phase: 'assault', activeSideKey: 'player1', activationId: resolveOfficialArmourRollActivationIdV1(declared, 'tank-1'),
            sourceActionHash: hash({ purpose: 'same_activation_frequency_control', pieceId: 'tank-1' }),
            context: { attackerPieceId: 'tank-1', targetPieceId: 'tank-1', weaponProfileKey: 'army_units:siege_tank::assault::Shock Cannon' } });
          if (spec.choice !== 'pass') assert.ok(branch.runtime.reactionAdapter.legalSpace(sameActivation.state).parameterDomains.every(row => row.actionType === 'pass_reaction_family_window'));
          assert.deepEqual(await branch.native.store.loadRoom(roomId(spec.id)), before);
          cases.push({ id: spec.id, nextRoundAvailableAbilityNames: names, nextRoundScope: 'declared_readonly_frequency_window',
            fixedResolution: fixed.resolution, forgedParentAndMissingResolutionRejected: true, noRoomMutation: true });
        } finally { branch.close(); }
      }
      const ref = await save('controls.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'coldRecovery', repairRef, openProduct: sourceProduct, check: async () => {
      const cases = [];
      for (const spec of [{ folder: 'tank-coordinated-strike', id: 'source-projection', release: 'wave3-tank-coordinated-strike-source-projection-v1', room: 'wave2-tank-coordinated-strike-source-projection' },
        { folder: 'tank-engaged-targeting', id: 'siege-outgoing', release: 'wave3-tank-engaged-targeting-siege-outgoing-v1', room: 'wave2-tank-engaged-targeting-siege-outgoing' }]) {
        const prefix = parent + spec.folder + '/' + spec.id + '/'; const product = registry(path.join(root, parent, spec.folder)); let native;
        try {
          const authority = await read(prefix + 'authority.json'); const context = await product.resolver.resolve({ releaseId: spec.release, purpose: 'area_ability_component' });
          const runtime = runtimeFor(context, authority.state); assert.deepEqual(runtime.descriptor, await read(prefix + 'runtime.json'));
          native = openWave3EngineeringRoomV1({ directory: path.join(root, prefix), filename: 'room.sqlite', rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
          const before = await native.store.loadRoom(spec.room); await native.restoreDependencies(spec.room, authority);
          const bundle = await native.store.loadReplayBundle(spec.room);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          for (let revision = 0; revision <= before.stateRevision; revision++) {
            const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
            assert.equal(replay.ok, true, JSON.stringify(replay));
            assert.deepEqual(replay.envelope, (await read(prefix + 'checkpoint-r' + revision + '.json')).envelope);
          }
          assert.deepEqual(await native.store.loadRoom(spec.room), before);
          cases.push({ room: spec.room, version: runtime.descriptor.runtimeVersion, receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true });
        } finally { native?.close(); product.close(); }
      }
      const ref = await save('legacy-control.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ gate: 'tank-declaration-controls', status: controls.status, failures: controls.failures.length }));
}

if (process.argv.includes('--pinpoint-cross-control')) {
  const cross = await runProductBoundaryCheck({ directory: path.join(directory, 'pinpoint-cross-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'shaped/checkpoint-r1.json',
    contractVersion: 'T28-W3-07-Tank-pinpoint-cross-engagement-v1',
  }, steps: [{ name: 'consume', repairRef, openProduct, check: async product => {
    const branch = await product.branch(specs[0]);
    try {
      const before = await branch.native.store.loadRoom(roomId('shaped'));
      const declared = (await read(output + 'shaped/checkpoint-r1.json')).envelope.state;
      const rear = declared.pieces.find(row => row.id === 'rear-enemy');
      rear.models.forEach((model, index) => Object.assign(model, {
        xInches: 6 - index % 3 * 1.3, yInches: 10 + Math.floor(index / 3) * 1.3 }));
      const preview = previewFor(branch.runtime, declared);
      const context = branch.runtime.templateAttack.inspectContext(declared, rawAction(preview));
      assert.equal(context.engagement.attackerEngaged, true);
      assert.equal(context.engagement.targetEngaged, true);
      assert.equal(context.engagement.mutuallyEngaged, false);
      assert.ok(context.profile.declarationWeaponEffects.effects.some(row => row.effectAtomId === 'attack-effect:pinpoint-v1'));
      assert.deepEqual(await branch.native.store.loadRoom(roomId('shaped')), before);
      const ref = await save('pinpoint-cross-control.json', { preview, engagement: context.engagement,
        scope: 'declared_readonly_cross_engagement_query', noRoomMutation: true, modelCalls: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } }] });
  console.log(JSON.stringify({ gate: 'tank-pinpoint-cross-control', status: cross.status, failures: cross.failures.length }));
}
