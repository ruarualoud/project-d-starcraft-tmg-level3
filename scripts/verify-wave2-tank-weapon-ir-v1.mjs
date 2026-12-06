import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2,
  bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialAbilityEffectIrCatalogueV1 } from '../packages/source-data/official-ability-effect-ir-v1.mjs';
import { createOfficialRangedFamilySourceBundleV2, createOfficialRangedFamilyAdapterV1 }
  from '../packages/product-composition/official-ranged-family-adapter-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { OFFICIAL_SELECTED_ROSTER_RANGED_CASUALTY_PARAMETER_KIND,
  OFFICIAL_SELECTED_ROSTER_RANGED_FINISH_ACTION_TYPE }
  from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { projectStarcraftTmgFiniteActionV1 } from '../packages/authoritative-engine/transition-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const directory = path.join(root, parent, 'tank-weapon-ir');
const weaponDefinitionIds = ['unit:siege_tank/twin-cannon-assault-phase@1', 'unit:siege_tank/shock-cannon-assault-phase@1'];
const cases = [{ id: 'armoured', weapon: 'Twin Cannon', targetId: 'target-goliath' },
  { id: 'blast', weapon: 'Shock Cannon', targetId: 'opponent-marines' }];
const read = async name => JSON.parse(await fs.readFile(path.join(root, name), 'utf8'));
const ref = name => path.relative(root, path.join(directory, name));
const roomId = spec => 'wave2-tank-weapon-ir-' + spec.id;
const releaseId = spec => 'wave3-u83-c84-r50-tank-weapon-ir-' + spec.id + '-v1';
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return ref(name);
}
async function saved(name) {
  try { return await read(ref(name)); } catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
function registry() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
  return { store, resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(root, parent, 'point-defense/releases.sqlite') });
  try {
    return await createOfficialReleaseResolverV2({ store, loadArtifact: read }).resolve({
      releaseId: 'wave3-u83-c84-r50-point-defense-blast-v1', purpose: 'ability_component' });
  } finally { store.close(); }
}
async function runtimeFor(context, state, bound = true) {
  const { definitionIds } = await read(parent + 'tank-spatial/selection.json');
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds, spatialState: state,
    includeRanged: true, includeTemplateAttacks: true, includePrecisionChoices: true, includePointDefenseChoices: true,
    ...(bound ? { weaponDefinitionIds } : {}) });
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec) {
    const context = await product.resolver.resolve({ releaseId: releaseId(spec), purpose: 'ability_component' });
    const authority = await read(ref(spec.id + '/authority.json'));
    const runtime = await runtimeFor(context, authority.state);
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, spec.id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, close: () => native.close() };
  } };
}
function parametersFor(spec) {
  return spec.id === 'blast' ? { primaryTargetUnitId: spec.targetId, primaryTargetModelId: spec.targetId + '-model-1' }
    : { targetUnitId: spec.targetId };
}
function sourceAttack(action) {
  let current = action;
  while (!current.rangedPlan) current = current.attackAction || current.sourceAction;
  return current;
}
async function armouredState(context) {
  const original = (await read(parent + 'point-defense/numeric/authority.json')).state;
  const legacy = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state;
  const candidate = sideKey => ({ sideKey, scaleId: 'Skirmish', mineralBudget: 500,
    factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: [], units: [] });
  const candidatesBySide = { player1: candidate('player1'), player2: candidate('player2') };
  candidatesBySide.player1.tacticalCardRecordKeys = ['tactical_cards:factory__tech_lab_'];
  candidatesBySide.player2.tacticalCardRecordKeys = ['tactical_cards:factory__tech_lab_'];
  candidatesBySide.player1.units = [{ unitInstanceId: 'tank-1', recordKey: 'army_units:siege_tank',
    compositionKind: 'small', upgrades: [{ upgradeName: 'Mode Transformation' }] }];
  candidatesBySide.player2.units = [{ unitInstanceId: 'target-goliath', recordKey: 'army_units:goliath',
    compositionKind: 'small', upgrades: [] }, { unitInstanceId: 'opponent-marines', recordKey: 'army_units:marine',
    compositionKind: 'small', upgrades: [] }];
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: legacy.officialRosterDisclosureDataBundle,
    blastTemplateGeometryAsset: await read('content/source-releases/wave3-20261113-blast-template-v1.json') });
  const state = { ...structuredClone(original), ...setup.state };
  const sourceCatalogue = createOfficialAbilityEffectIrCatalogueV1({ dataset: context.dataset,
    identityCatalogue: context.resources.abilityIdentities });
  state.officialRangedFamilySourceBundle = createOfficialRangedFamilySourceBundleV2({ catalogue: sourceCatalogue,
    definitionIds: original.officialRangedFamilySourceBundle.definitionIds,
    attackProfileCatalogue: state.officialAttackProfileCatalogue });
  for (const piece of state.pieces) {
    piece.isOnField = true;
    piece.isInReserves = false;
    for (const [index, model] of piece.models.entries()) {
      model.isOnField = true;
      model.xInches = piece.id === 'tank-1' ? 10 : 20 + index % 3 * 1.4;
      model.yInches = (piece.id === 'opponent-marines' ? 16 : 10) + Math.floor(index / 3) * 1.4;
    }
  }
  const preliminary = await runtimeFor(context, state);
  state.officialCharacteristicStatusFamilySourceBundle = preliminary.bundle;
  return { state, candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide };
}
async function drainAttack(branch, spec, credentials) {
  for (let index = 0; index < 16; index++) {
    const current = await branch.native.store.loadRoom(roomId(spec));
    const state = current.envelope.state;
    const pointDefense = state.pendingOfficialPointDefenseAttack;
    const precision = state.pendingOfficialRangedPrecisionChoice;
    const template = state.pendingOfficialBlastTemplateAttack;
    const casualties = state.pendingCurrentProductRangedCasualtyChoice;
    if (!pointDefense && !precision && !template && !casualties) return;
    const common = { roomId: roomId(spec), credential: credentials[state.activeSideKey],
      operationKey: 'attack-transition-' + current.stateRevision };
    if (pointDefense?.stage === 'choice') {
      await branch.native.commit({ ...common, select: row => row.actionType === 'choose_point_defense_dice',
        parameters: row => ({ sourcePieceId: row.parameterSchema.sourcePieceId.enum[0],
          removedDieIds: row.parameterSchema.removedDieIds.items.enum.slice(0, 2) }) });
    } else if (precision?.stage === 'choice') {
      await branch.native.commit({ ...common, select: row => row.actionType === 'choose_ranged_precision_hits',
        parameters: row => ({ convertedFailedHitDieIndices: row.parameterSchema.convertedFailedHitDieIndices.items.enum.slice(0, 1) }) });
    } else if (casualties || template?.stage === 'casualty') {
      await branch.native.commit({ ...common, select: row => row.parameterKind === OFFICIAL_SELECTED_ROSTER_RANGED_CASUALTY_PARAMETER_KIND
        || row.actionType === 'choose_blast_template_casualties',
        parameters: row => ({ casualtySelectionHash: row.parameterSchema.casualtySelectionHash.enum[0] }) });
    } else await branch.native.commit({ ...common, kind: 'finite', select: () => true });
  }
  assert.fail('finite declared attack did not complete');
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: parent + 'point-defense/blast/authority.json', contractVersion: 'T28-W3-07-tank-formal-weapon-ir-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const original = await read(parent + 'point-defense/blast/authority.json');
    const previous = await runtimeFor(context, original.state, false);
    assert.deepEqual(previous.descriptor, await read(parent + 'point-defense/blast/runtime.json'));
    const evidenceRef = await save('read.json', { legacy27DescriptorUnchanged: true,
      sourceWeapons: context.dataset.recordsByKey['army_units:siege_tank'].payload.upgrades
        .filter(row => ['Twin Cannon', 'Shock Cannon'].includes(row.name)) });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', repairRef: ref('capability-mode-repair.json'), openProduct: sourceProduct, check: async context => {
    const product = registry();
    const results = [];
    try {
      for (const spec of cases) {
        await fs.mkdir(path.join(directory, spec.id), { recursive: true });
        const scenario = spec.id === 'armoured' ? await armouredState(context)
          : { state: (await read(parent + 'point-defense/blast/authority.json')).state };
        const runtime = await runtimeFor(context, scenario.state);
        assert.equal(runtime.descriptor.runtimeVersion, '2.8.0');
        assert.equal(runtime.descriptor.currentProductAbilityExactCount, 4);
        assert.throws(() => createOfficialRangedFamilyAdapterV1(runtime.weaponBundle), /RANGED_FAMILY_LEGACY_ADAPTER_SOURCE_REQUIRED/);
        for (const id of weaponDefinitionIds) {
          const definition = runtime.catalogue.definitions.find(row => row.definitionId === id);
          assert.equal(definition.execution.status, 'executable_exact');
          assert.equal(definition.execution.adapterId, runtime.weaponAdapter.descriptor.adapterId);
        }
        await save(spec.id + '/runtime.json', runtime.descriptor);
        const manifest = context.manifest;
        const next = createOfficialReleaseManifestV2({ releaseId: releaseId(spec), dataset: context.dataset, snapshot: context.snapshot,
          sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef,
          snapshotRef: manifest.source.snapshotRef, sourceRevisionRef: manifest.source.sourceRevisionRef,
          referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
          components: { ...manifest.components, rulesRuntime: { ref: ref(spec.id + '/runtime.json'), version: '2.8.0',
            integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
        product.resolver.register(next);
        const resolved = await product.resolver.resolve({ releaseId: releaseId(spec), purpose: 'ability_component' });
        await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state: scenario.state,
          scenario: { fullMatch: false, phaseAndPlacementDeclared: true, sourceRef: spec.id === 'blast'
            ? parent + 'point-defense/blast/authority.json' : ref('armoured/roster.json'),
            droneProducerActionExecuted: false, modelCalls: 0 } }));
        if (scenario.candidatesBySide) await save(spec.id + '/roster.json', {
          candidatesBySide: scenario.candidatesBySide, audits: scenario.audits });
        results.push({ id: spec.id, runtimeHash: runtime.descriptor.runtimeHash,
          registeredWeaponDefinitionIds: runtime.descriptor.weaponDefinitionIds });
      }
    } finally { product.close(); }
    const evidenceRef = await save('compile.json', { cases: results });
    return { evidenceRef, checkpointRef: ref('compile.json') };
  } },
  { name: 'consume', repairRef: ref('template-domain-binding-repair.json'), openProduct, check: async product => {
    const results = [];
    for (const spec of cases) {
      const prior = await saved(spec.id + '/consume.json');
      if (prior) { results.push(prior); continue; }
      const branch = await product.branch(spec);
      try {
        const { native, runtime, authority } = branch;
        const credentials = await native.create(roomId(spec), authority);
        const before = await native.store.loadRoom(roomId(spec));
        const state = before.envelope.state;
        const query = runtime.query(state, { queryKind: 'ranged_attack_preview', pieceId: 'tank-1',
          weaponName: spec.weapon, parameters: parametersFor(spec) });
        const source = sourceAttack(query.result.action);
        const ir = runtime.router.dispatch({ operation: 'legal_space', state, options: { sideKey: 'player1' } });
        const domains = ir.executableEnumerations.find(row => row.adapterId === runtime.weaponAdapter.descriptor.adapterId).result.parameterDomains;
        const domain = domains.find(row => row.weaponName === spec.weapon);
        assert.ok(domain);
        const preview = runtime.router.dispatch({ operation: 'preview', adapterId: runtime.weaponAdapter.descriptor.adapterId,
          state, request: { domain, parameters: parametersFor(spec) } });
        assert.deepEqual(preview.action, source);
        assert.equal(query.result.action.sourceDefinitionId,
          spec.id === 'armoured' ? weaponDefinitionIds[0] : weaponDefinitionIds[1]);
        const forged = structuredClone(query.result.action);
        forged.sourceDefinitionId = 'unit:wrong/weapon@1';
        assert.throws(() => runtime.apply(state, forged), /CHARACTERISTIC_COMPONENT_WEAPON_BINDING_INVALID/);
        if (spec.id === 'armoured') {
          const chance = source.rangedPlan.chance;
          assert.equal(chance.layout.hit, 8);
          assert.equal(chance.layout.surge, 1);
          const rolls = (hit, surge, armour) => [...Array(chance.layout.hit).fill(hit), surge,
            ...Array(chance.layout.armour).fill(armour), ...Array(chance.layout.evade).fill(1)];
          const allHits = runtime.ranged.resolveChance(state, source, { chanceReveals: rolls(6, 6, 1) });
          const noHits = runtime.ranged.resolveChance(state, source, { chanceReveals: rolls(1, 6, 1) });
          assert.equal(allHits.resolution.stages.effects.surgeCapacity, 6);
          assert.equal(allHits.resolution.stages.effects.bypassedArmourHits, 6);
          assert.equal(allHits.resolution.stages.armour.dice, 2);
          assert.equal(allHits.resolution.stages.damage.damagePerDie, 2);
          assert.equal(allHits.resolution.stages.damage.totalDamage, 16);
          assert.equal(noHits.resolution.stages.effects.bypassedArmourHits, 0);
          assert.equal(noHits.resolution.stages.damage.totalDamage, 0);
          await save('armoured/counterfactual.json', { counterfactualOnly: true, allHits, noHits });
        }
        assert.deepEqual((await native.store.loadRoom(roomId(spec))).envelope, before.envelope);
        const committed = await native.commit({ roomId: roomId(spec), credential: credentials.player1,
          operationKey: 'weapon-declaration', select: row => row.pieceId === 'tank-1' && row.weaponName === spec.weapon,
          parameters: () => parametersFor(spec) });
        assert.deepEqual(committed.preview.core.action, query.result.action);
        const current = await native.store.loadRoom(roomId(spec));
        await save(spec.id + '/declared-checkpoint.json', { envelope: current.envelope });
        const value = { id: spec.id, revision: current.stateRevision, definitionId: query.result.action.sourceDefinitionId,
          irPreviewEqualsNativeSource: true, fullQueryEqualsNativeAction: true,
          wrongDefinitionRejected: true, queryReadOnly: true };
        await save(spec.id + '/consume.json', value);
        results.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('consume.json', { cases: results });
    return { evidenceRef, checkpointRef: ref('consume.json') };
  } },
  { name: 'successor', repairRef: ref('finite-binding-projection-repair.json'), openProduct, check: async product => {
    const results = [];
    for (const spec of cases) {
      const prior = await saved(spec.id + '/successor.json');
      if (prior) { results.push(prior); continue; }
      const branch = await product.branch(spec);
      try {
        const { native, authority } = branch;
        const credentials = await native.create(roomId(spec), authority);
        await drainAttack(branch, spec, credentials);
        let current = await native.store.loadRoom(roomId(spec));
        const events = current.envelope.state.log.flatMap(row => row.events || []);
        const main = events.find(row => row.type === 'ranged_attack' && row.targetId === spec.targetId);
        assert.ok(main);
        if (spec.id === 'armoured') {
          assert.equal(main.stages.effects.surgeMatched, true);
          assert.equal(main.stages.damage.damagePerDie, 2);
          assert.ok(main.stages.effects.bypassedArmourHits <= main.stages.hit.hits);
        } else {
          assert.equal(main.stages.hit.dice, 8);
          assert.equal(events.filter(row => row.type === 'point_defense_drone_removed').length, 1);
        }
        if (current.envelope.state.pendingCurrentProductRangedSequence) await native.commit({ roomId: roomId(spec),
          credential: credentials.player1, operationKey: 'finish-shooting', kind: 'finite',
          select: row => row.action.actionType === OFFICIAL_SELECTED_ROSTER_RANGED_FINISH_ACTION_TYPE });
        current = await native.store.loadRoom(roomId(spec));
        if (current.envelope.state.activeSideKey === 'player1') await native.commit({ roomId: roomId(spec),
          credential: credentials.player1, operationKey: 'finish-activation', select: row => row.actionType === 'finish_activation',
          parameters: () => ({}) });
        current = await native.store.loadRoom(roomId(spec));
        assert.equal(current.envelope.state.activeSideKey, 'player2');
        const next = await native.room.legalSpace({ roomId: roomId(spec), seatToken: credentials.player2.seatToken });
        assert.equal(next.ok, true, JSON.stringify(next));
        assert.ok(next.legalSpace.parameterDomains.some(row => row.actionType === 'ranged_attack'));
        await save(spec.id + '/checkpoint.json', { envelope: current.envelope });
        const value = { id: spec.id, revision: current.stateRevision, mainAttack: main,
          nextActor: 'player2', rosterAfter: current.envelope.state.pieces.map(row => ({ id: row.id,
            models: row.currentModels, supply: row.currentSupply, damage: row.damageMarker })) };
        await save(spec.id + '/successor.json', value);
        results.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('successor.json', { cases: results });
    return { evidenceRef, checkpointRef: ref('successor.json') };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const results = [];
    const source = await sourceProduct();
    const legacyDirectory = path.join(root, parent, 'point-defense/zero');
    const oldEnvelope = JSON.parse(await fs.readFile(path.join(legacyDirectory, 'ready-checkpoint.json'), 'utf8')).envelope;
    const legacyRuntime = createOfficialCharacteristicStatusComponentRuntimeV2({ context: source,
      definitionIds: ['unit:goliath/ares-class-targeting-system-any-phase@1'],
      spatialState: oldEnvelope.state, includeRanged: true, includePrecisionChoices: true, includePointDefenseChoices: true });
    const candidate = legacyRuntime.enumerate(oldEnvelope.state).candidates[0];
    const projected = projectStarcraftTmgFiniteActionV1(candidate, { matchBindingHash: oldEnvelope.matchBindingHash,
      stateHash: oldEnvelope.stateHash, stateRevision: oldEnvelope.stateRevision, sideKey: 'player1' });
    let original;
    for (const name of (await fs.readdir(legacyDirectory)).filter(name => name.startsWith('operation-'))) {
      const operation = JSON.parse(await fs.readFile(path.join(legacyDirectory, name), 'utf8'));
      if (operation.preview.core.expectedStateRevision === oldEnvelope.stateRevision
        && operation.preview.core.proposal.kind === 'finite') { original = operation.domain; break; }
    }
    assert.ok(original);
    assert.deepEqual(projected, original);
    await save('legacy-finite-projection.json', { exactOriginalFiniteActionAndIdentity: true,
      sourceRef: parent + 'point-defense/zero/ready-checkpoint.json', oldRevision: oldEnvelope.stateRevision });
    for (const spec of cases) {
      const prior = await saved(spec.id + '/cold-recovery.json');
      if (prior) { results.push(prior); continue; }
      const branch = await product.branch(spec);
      try {
        const { native, authority } = branch;
        const credentials = await native.create(roomId(spec), authority);
        const current = await native.store.loadRoom(roomId(spec));
        assert.deepEqual(current.envelope, (await read(ref(spec.id + '/checkpoint.json'))).envelope);
        const bundle = await native.store.loadReplayBundle(roomId(spec));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition')
          .map(row => row.payload.payload.receipt);
        const prefix = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, 1) });
        assert.equal(prefix.ok, true, JSON.stringify(prefix));
        assert.deepEqual(prefix.envelope, (await read(ref(spec.id + '/declared-checkpoint.json'))).envelope);
        const replay = await native.room.replayRoom({ roomId: roomId(spec), seatToken: credentials.player1.seatToken });
        assert.equal(replay.ok, true, JSON.stringify(replay));
        assert.equal(replay.matchesCurrent, true);
        assert.deepEqual((await native.store.loadRoom(roomId(spec))).envelope, current.envelope);
        const value = { id: spec.id, revision: current.stateRevision, receiptCount: receipts.length,
          declarationPrefixExact: true, fullReplayExact: true, currentUnchanged: true };
        await save(spec.id + '/cold-recovery.json', value);
        results.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('cold-recovery.json', { cases: results });
    return { evidenceRef, checkpointRef: ref('cold-recovery.json') };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
