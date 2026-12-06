import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2,
  bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialCombatProfileBundleV1 } from '../packages/source-data/official-combat-profile-bundle-v1.mjs';
import { createOfficialAttackProfileCatalogueV3 } from '../packages/source-data/official-attack-profile-catalogue-v1.mjs';
import { createOfficialAbilityEffectIrCatalogueV1 } from '../packages/source-data/official-ability-effect-ir-v1.mjs';
import { createOfficialRangedFamilySourceBundleV2 } from '../packages/product-composition/official-ranged-family-adapter-v1.mjs';
import { createOfficialSpecialUnitPieceV1 } from '../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';
import { createOfficialStandardActionRouteCatalogueV1 } from '../packages/product-composition/official-standard-action-route-catalogue-v1.mjs';
import { createOfficialSelectedRosterAbilitySourceBundleV1 } from '../packages/product-composition/official-selected-roster-ability-runtime-v1.mjs';
import { createOfficialSupplyLossLedgerV1 } from '../packages/rule-atoms/official-supply-loss-ledger-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const directory = path.join(root, parent, 'heavy-plating');
const heavyId = 'unit:siege_tank/heavy-plating-any-phase@1';
const definitionIds = [heavyId, 'unit:siege_tank/mode-transformation-movement-phase@1',
  'unit:goliath/ares-class-targeting-system-any-phase@1'];
const specs = [{ id: 'numeric', actor: 'goliath-1', weapon: 'Autocannon' },
  { id: 'blast', actor: 'tank-1', weapon: 'Shock Cannon' }];
const read = async name => JSON.parse(await fs.readFile(path.join(root, name), 'utf8'));
const ref = name => path.relative(root, path.join(directory, name));
const releaseId = id => 'wave3-u83-c84-r50-heavy-plating-' + id + '-v1';
const roomId = id => 'wave2-heavy-plating-' + id;
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return ref(name);
}
async function saved(name) {
  try { return await read(ref(name)); } catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
async function sourceProduct() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(root, parent, 'point-defense/releases.sqlite') });
  try {
    return await createOfficialReleaseResolverV2({ store, loadArtifact: read }).resolve({
      releaseId: 'wave3-u83-c84-r50-point-defense-blast-v1', purpose: 'ability_component' });
  } finally { store.close(); }
}
function registry() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
  return { store, resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds,
    spatialState: state, includeRanged: true, includeTemplateAttacks: true, includePrecisionChoices: true,
    includePointDefenseChoices: true, includeArmourChoices: true,
    weaponDefinitionIds: state.pieces.some(row => row.id === 'tank-1')
      ? ['unit:siege_tank/twin-cannon-assault-phase@1', 'unit:siege_tank/shock-cannon-assault-phase@1'] : [] });
}
async function register(context, state, id, scenario) {
  const runtime = runtimeFor(context, state);
  await save(id + '/runtime.json', runtime.descriptor);
  const m = context.manifest;
  const manifest = createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset,
    snapshot: context.snapshot, sourceRevision: await read(m.source.sourceRevisionRef),
    datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef,
    referenceSources: m.source.references, sourcePolicy: m.source.policy,
    components: { ...m.components, rulesRuntime: { ref: ref(id + '/runtime.json'), version: '3.0.0',
      integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
  const product = registry();
  try {
    product.resolver.register(manifest);
    const resolved = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'ability_component' });
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state, scenario }));
  } finally { product.close(); }
  return runtime;
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'ability_component' });
    const authority = await read(ref(id + '/authority.json'));
    const runtime = runtimeFor(context, authority.state);
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, close: () => native.close() };
  } };
}
function withDrone(context, input) {
  const state = structuredClone(input);
  const recordKeys = [...new Set([...state.pieces.map(row => row.officialUnitRecordKey), 'army_units:point_defense_drone'])];
  state.officialCombatProfileBundle = createOfficialCombatProfileBundleV1({ dataset: context.dataset,
    snapshot: context.snapshot, recordKeys });
  state.officialAttackProfileCatalogue = createOfficialAttackProfileCatalogueV3({ context, recordKeys });
  const drone = createOfficialSpecialUnitPieceV1(state, 'player2', 'army_units:point_defense_drone', 'drone-1');
  drone.isOnField = true;
  drone.deploymentStatus = 'declared_engineering_placement';
  Object.assign(drone.models[0], { isOnField: true, xInches: 22, yInches: 12 });
  state.pieces.push(drone);
  const catalogue = createOfficialAbilityEffectIrCatalogueV1({ dataset: context.dataset,
    identityCatalogue: context.resources.abilityIdentities });
  const source = catalogue.definitions.find(row => row.recordKey === 'army_units:point_defense_drone'
    && row.definitionName === 'Point Defense Laser');
  state.officialRangedFamilySourceBundle = createOfficialRangedFamilySourceBundleV2({ catalogue,
    definitionIds: [source.definitionId], attackProfileCatalogue: state.officialAttackProfileCatalogue });
  state.officialActionRouteCatalogue = createOfficialStandardActionRouteCatalogueV1({ dataset: context.dataset, state });
  state.officialSelectedRosterAbilitySourceBundle = createOfficialSelectedRosterAbilitySourceBundleV1({ dataset: context.dataset, state });
  return state;
}
function assaultScene(input) {
  const state = structuredClone(input);
  state.phase = 'assault';
  state.activeSideKey = 'player1';
  state.log = [];
  delete state.selectedRosterActivationWindow;
  delete state.phaseAbilityWindow;
  state.gameClock = { ...state.gameClock, phase: 'assault', transition: 0 };
  state.phaseFirstActorByRound['1:assault'] = { round: 1, phase: 'assault', chosenFirstActorSideKey: 'player1' };
  return state;
}
const parametersFor = spec => spec.id === 'blast'
  ? { primaryTargetUnitId: 'target-tank', primaryTargetModelId: 'target-tank-model-1' }
  : { targetUnitId: 'target-tank' };
function sourceActionFor(action) {
  let current = action;
  while (!current.rangedPlan) current = current.sourceAction || current.attackAction;
  return current;
}
async function advanceToArmour(branch, spec, credentials) {
  const { native } = branch;
  for (let step = 0; step < 10; step++) {
    const current = await native.store.loadRoom(roomId(spec.id));
    const state = current.envelope.state;
    const choice = state.pendingOfficialRangedPrecisionChoice;
    if (choice?.stage === 'armour_choice' || choice?.stage === 'evade') return current;
    const legal = await native.room.legalSpace({ roomId: roomId(spec.id), seatToken: credentials[state.activeSideKey].seatToken });
    assert.equal(legal.ok, true, JSON.stringify(legal));
    const parameter = legal.legalSpace.parameterDomains.find(row => row.actionType === 'choose_point_defense_dice'
      || row.actionType === 'choose_ranged_precision_hits');
    const common = { roomId: roomId(spec.id), credential: credentials[state.activeSideKey], operationKey: 'prefix-' + current.stateRevision };
    if (parameter) await native.commit({ ...common, select: row => row.domainId === parameter.domainId,
      parameters: row => row.actionType === 'choose_point_defense_dice'
        ? { sourcePieceId: 'drone-1', removedDieIds: [] }
        : { convertedFailedHitDieIndices: row.parameterSchema.convertedFailedHitDieIndices.items.enum.slice(0, 1) } });
    else await native.commit({ ...common, kind: 'finite', select: () => true });
  }
  assert.fail('armour boundary did not arrive within its finite stages');
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: parent + 'point-defense/blast/authority.json', contractVersion: 'T28-W3-07-heavy-plating-defender-choice-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const source = await read(parent + 'point-defense/blast/authority.json');
    const previous = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: (await read(parent + 'tank-spatial/selection.json')).definitionIds,
      spatialState: source.state, includeRanged: true, includeTemplateAttacks: true,
      includePrecisionChoices: true, includePointDefenseChoices: true });
    assert.deepEqual(previous.descriptor, await read(parent + 'point-defense/blast/runtime.json'));
    const feature = context.dataset.recordsByKey['army_units:siege_tank'].payload.upgrades.find(row => row.name === 'Heavy Plating');
    assert.match(feature.description, /TOUGH \(1\).+does not currently have the SIEGE MODE/);
    const evidenceRef = await save('read.json', { source: feature, legacy27DescriptorUnchanged: true });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', openProduct: sourceProduct, check: async context => {
    const base = (await read(parent + 'point-defense/blast/authority.json')).state;
    const disclosure = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle;
    const results = [];
    for (const spec of specs) {
      const candidate = sideKey => ({ sideKey, scaleId: 'Skirmish', mineralBudget: 500,
        factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:factory__tech_lab_'], units: [] });
      const candidatesBySide = { player1: candidate('player1'), player2: candidate('player2') };
      candidatesBySide.player1.units = spec.id === 'numeric'
        ? [{ unitInstanceId: 'goliath-1', recordKey: 'army_units:goliath', compositionKind: 'small',
          upgrades: [{ upgradeName: 'Ares-Class Targeting System' }] }]
        : [{ unitInstanceId: 'tank-1', recordKey: 'army_units:siege_tank', compositionKind: 'small',
          upgrades: [{ upgradeName: 'Mode Transformation' }] }];
      candidatesBySide.player2.units = [{ unitInstanceId: 'target-tank', recordKey: 'army_units:siege_tank',
        compositionKind: 'small', upgrades: [] }, { unitInstanceId: 'opponent-marines', recordKey: 'army_units:marine',
        compositionKind: 'small', upgrades: [] }];
      const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
        legacyDisclosurePolicy: disclosure,
        blastTemplateGeometryAsset: await read('content/source-releases/wave3-20261113-blast-template-v1.json') });
      let state = { ...setup.state, round: 1, phase: spec.id === 'numeric' ? 'assault' : 'movement', activeSideKey: 'player1',
        engagementScale: 'Skirmish', armyBuildingEngagementScale: 'Skirmish', log: [],
        board: structuredClone(base.board), officialModelGapTransitPolicy: structuredClone(base.officialModelGapTransitPolicy),
        officialStatusStayInPlayDataBundle: structuredClone(base.officialStatusStayInPlayDataBundle),
        officialMissionRuntimeDescriptor: structuredClone(base.officialMissionRuntimeDescriptor),
        supplyLossLedger: createOfficialSupplyLossLedgerV1({ round: 1,
          rulesRuntimeHash: base.officialMissionRuntimeDescriptor.runtimeHash }), phaseFirstActorByRound: {} };
      state.phaseFirstActorByRound['1:' + state.phase] = { round: 1, phase: state.phase, chosenFirstActorSideKey: 'player1' };
      const positions = [[28, 16], [29.3, 16], [30.6, 16], [28, 17.3], [29.3, 17.3], [30.6, 17.3]];
      for (const piece of state.pieces) {
        piece.isOnField = true;
        piece.isInReserves = false;
        for (const [index, model] of piece.models.entries()) {
          model.isOnField = true;
          [model.xInches, model.yInches] = piece.sideKey === 'player1' ? [10, 10]
            : piece.id === 'target-tank' ? [20, 10] : positions[index];
        }
      }
      state = withDrone(context, state);
      state.officialCharacteristicStatusFamilySourceBundle = runtimeFor(context, state).bundle;
      const id = spec.id === 'numeric' ? 'numeric' : 'mode';
      const runtime = await register(context, state, id, { fullMatch: false, placementAndPhaseDeclared: true,
        scale: 500, droneProducerActionExecuted: false, semanticDefenderChoice: true });
      assert.equal(runtime.descriptor.runtimeVersion, '3.0.0');
      assert.equal(runtime.catalogue.definitions.find(row => row.definitionId === heavyId).execution.status, 'executable_exact');
      assert.throws(() => createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds,
        spatialState: state, includeRanged: true }), /ARMOUR_CHOICE_CONSUMER_REQUIRED/);
      const projection = runtime.query(state, { queryKind: 'characteristic_status_projection', pieceId: 'target-tank' });
      assert.equal(projection.result.tough, 1);
      results.push({ id: spec.id, candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide,
        initialTough: projection.result.tough });
    }
    const evidenceRef = await save('compile.json', { cases: results, missingConsumerRejected: true });
    return { evidenceRef, checkpointRef: ref('numeric/authority.json') };
  } },
  { name: 'consume', openProduct, check: async product => {
    if (!await saved('mode/checkpoint.json')) {
      const branch = await product.branch('mode');
      try {
        const { native, authority, runtime } = branch;
        const credentials = await native.create(roomId('mode'), authority);
        await native.commit({ roomId: roomId('mode'), credential: credentials.player1, operationKey: 'siege-mode',
          select: row => row.abilityName === 'Mode Transformation', parameters: row => ({ activeUnitId: 'tank-1',
            paymentCardInstanceIds: row.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1) }) });
        const current = await native.store.loadRoom(roomId('mode'));
        assert.equal(runtime.query(current.envelope.state, { queryKind: 'characteristic_status_projection', pieceId: 'tank-1' }).result.tough, 0);
        assert.equal(runtime.query(current.envelope.state, { queryKind: 'characteristic_status_projection', pieceId: 'target-tank' }).result.tough, 1);
        await register(branch.context, assaultScene(current.envelope.state), 'blast', {
          fullMatch: false, phaseTransitionDeclared: true, modeExecutedNatively: true,
          sourceCheckpointRef: ref('mode/checkpoint.json'), droneProducerActionExecuted: false });
        await save('mode/checkpoint.json', { envelope: current.envelope });
      } finally { branch.close(); }
    }
    const results = [];
    for (const spec of specs) {
      const prior = await saved(spec.id + '/consume.json');
      if (prior) { results.push(prior); continue; }
      const branch = await product.branch(spec.id);
      try {
        const { native, authority, runtime } = branch;
        const credentials = await native.create(roomId(spec.id), authority);
        const initial = (await native.store.loadReplayBundle(roomId(spec.id))).initialEnvelope;
        const request = { queryKind: 'ranged_attack_preview', pieceId: spec.actor,
          weaponName: spec.weapon, parameters: parametersFor(spec) };
        const query = runtime.query(initial.state, request);
        const raw = sourceActionFor(query.result.action);
        const delegate = spec.id === 'blast' ? runtime.templateAttack : runtime.ranged;
        const context = delegate.inspectContext(initial.state, raw);
        const layout = context.mechanicalPlan.chance.layout;
        const reveals = [...Array(layout.hit).fill(6), ...Array(layout.surge).fill(1),
          ...Array(layout.armour).fill(1), ...Array(layout.evade).fill(1)];
        const decline = delegate.resolveChance(initial.state, raw, { chanceReveals: reveals,
          toughConvertedFailedArmourDieIndices: [] });
        const convert = delegate.resolveChance(initial.state, raw, { chanceReveals: reveals,
          toughConvertedFailedArmourDieIndices: [0] });
        assert.equal(convert.resolution.stages.armour.saves, decline.resolution.stages.armour.saves + 1);
        assert.equal(convert.resolution.stages.damage.totalDamage,
          decline.resolution.stages.damage.totalDamage - decline.resolution.stages.damage.damagePerDie);
        await save(spec.id + '/counterfactual.json', { counterfactualOnly: true, decline, convert });
        assert.deepEqual((await native.store.loadRoom(roomId(spec.id))).envelope, initial);
        await native.commit({ roomId: roomId(spec.id), credential: credentials.player1, operationKey: 'declare-attack',
          select: row => row.pieceId === spec.actor && row.weaponName === spec.weapon,
          parameters: () => parametersFor(spec) });
        const current = await advanceToArmour(branch, spec, credentials);
        const frame = current.envelope.state.pendingOfficialRangedPrecisionChoice;
        assert.equal(frame.stage, 'armour_choice', 'this Native fixture must expose a real failed Armour choice');
        assert.equal(current.envelope.state.activeSideKey, 'player2');
        assert.equal(frame.armourFacts.evadeDiceRolled, false);
        assert.ok(frame.armourFacts.failedDieIndices.length > 0);
        const domain = runtime.enumerate(current.envelope.state).parameterDomains[0];
        const selected = frame.armourFacts.failedDieIndices[0];
        for (const parameters of [{ convertedFailedArmourDieIndices: [selected, selected] },
          { convertedFailedArmourDieIndices: [999] },
          { convertedFailedArmourDieIndices: [selected], toughValue: 99 }]) {
          assert.throws(() => runtime.instantiate(current.envelope.state, domain, parameters), /TOUGH_SELECTION_INVALID/);
        }
        const wrongSide = runtime.enumerate(current.envelope.state, { sideKey: 'player1' });
        assert.equal(wrongSide.parameterDomains.length, 0);
        const changed = structuredClone(current.envelope.state);
        changed.pieces.find(row => row.id === 'target-tank').damageMarker++;
        assert.throws(() => runtime.enumerate(changed), /PARENT_INVALID/);
        assert.deepEqual((await native.store.loadRoom(roomId(spec.id))).envelope, current.envelope);
        await save(spec.id + '/armour-checkpoint.json', { envelope: current.envelope });
        const evidence = { id: spec.id, revision: current.stateRevision,
          defenderOwnsChoice: true, choiceFacts: frame.armourFacts, selected,
          wrongSideAndInvalidChoicesRejected: true, queryReadOnly: true };
        await save(spec.id + '/consume.json', evidence);
        results.push(evidence);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('consume.json', { cases: results });
    return { evidenceRef, checkpointRef: ref('consume.json') };
  } },
  { name: 'successor', openProduct, check: async product => {
    const results = [];
    for (const spec of specs) {
      const prior = await saved(spec.id + '/successor.json');
      if (prior) { results.push(prior); continue; }
      const branch = await product.branch(spec.id);
      try {
        const { native, authority } = branch;
        const credentials = await native.create(roomId(spec.id), authority);
        const evidence = await read(ref(spec.id + '/consume.json'));
        const choice = await native.commit({ roomId: roomId(spec.id), credential: credentials.player2,
          operationKey: 'tough-choice', select: row => row.actionType === 'choose_ranged_tough_armour',
          parameters: () => ({ convertedFailedArmourDieIndices: [evidence.selected] }) });
        assert.equal(choice.preview.core.chanceTicket, null);
        const chosen = await native.store.loadRoom(roomId(spec.id));
        assert.equal(chosen.envelope.state.pendingOfficialRangedPrecisionChoice.stage, 'evade');
        await save(spec.id + '/choice-checkpoint.json', { envelope: chosen.envelope });
        for (let step = 0; step < 14; step++) {
          const current = await native.store.loadRoom(roomId(spec.id));
          const state = current.envelope.state;
          if (!state.pendingOfficialRangedPrecisionChoice && !state.pendingOfficialBlastTemplateAttack
            && !state.pendingCurrentProductRangedCasualtyChoice) break;
          const legal = await native.room.legalSpace({ roomId: roomId(spec.id), seatToken: credentials[state.activeSideKey].seatToken });
          assert.equal(legal.ok, true, JSON.stringify(legal));
          const common = { roomId: roomId(spec.id), credential: credentials[state.activeSideKey], operationKey: 'successor-' + current.stateRevision };
          const casualty = legal.legalSpace.parameterDomains.find(row => row.parameterSchema?.casualtySelectionHash);
          if (casualty) await native.commit({ ...common, select: row => row.domainId === casualty.domainId,
            parameters: row => ({ casualtySelectionHash: row.parameterSchema.casualtySelectionHash.enum[0] }) });
          else await native.commit({ ...common, kind: 'finite', select: () => true });
        }
        let current = await native.store.loadRoom(roomId(spec.id));
        const attack = current.envelope.state.log.flatMap(row => row.events || [])
          .find(row => row.type === 'ranged_attack' && row.targetId === 'target-tank');
        assert.ok(attack);
        assert.deepEqual(attack.stages.armour.convertedFailedDieIndices, [evidence.selected]);
        assert.equal(attack.stages.armour.saves, attack.stages.armour.originalSaves + 1);
        assert.equal(current.envelope.state.pendingOfficialRangedPrecisionChoice, undefined);
        assert.equal(current.envelope.state.pendingOfficialPointDefenseAttack, undefined);
        if (current.envelope.state.pendingCurrentProductRangedSequence) await native.commit({ roomId: roomId(spec.id),
          credential: credentials.player1, operationKey: 'finish-shooting', kind: 'finite',
          select: row => row.action.actionType === 'finish_ranged_attack_sequence' });
        current = await native.store.loadRoom(roomId(spec.id));
        if (current.envelope.state.activeSideKey === 'player1') await native.commit({ roomId: roomId(spec.id),
          credential: credentials.player1, operationKey: 'finish-activation', select: row => row.actionType === 'finish_activation',
          parameters: () => ({}) });
        current = await native.store.loadRoom(roomId(spec.id));
        assert.equal(current.envelope.state.activeSideKey, 'player2');
        const next = await native.room.legalSpace({ roomId: roomId(spec.id), seatToken: credentials.player2.seatToken });
        assert.equal(next.ok, true, JSON.stringify(next));
        assert.ok(next.legalSpace.parameterDomains.some(row => row.actionType === 'ranged_attack'));
        await save(spec.id + '/checkpoint.json', { envelope: current.envelope });
        const value = { id: spec.id, revision: current.stateRevision, attack,
          nextActor: 'player2', noChoiceReroll: true, damageMarker: current.envelope.state.pieces.find(row => row.id === 'target-tank').damageMarker };
        await save(spec.id + '/successor.json', value);
        results.push(value);
      } finally { branch.close(); }
    }
    const evidenceRef = await save('successor.json', { cases: results });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const results = [];
    for (const id of ['mode', 'numeric', 'blast']) {
      const branch = await product.branch(id);
      try {
        const { native, authority } = branch;
        const credentials = await native.create(roomId(id), authority);
        const current = await native.store.loadRoom(roomId(id));
        assert.deepEqual(current.envelope, (await read(ref(id + '/checkpoint.json'))).envelope);
        const replay = await native.room.replayRoom({ roomId: roomId(id), seatToken: credentials.player1.seatToken });
        assert.equal(replay.ok, true, JSON.stringify(replay));
        assert.equal(replay.matchesCurrent, true);
        const bundle = await native.store.loadReplayBundle(roomId(id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        if (id !== 'mode') for (const checkpoint of ['armour-checkpoint.json', 'choice-checkpoint.json']) {
          const expected = (await read(ref(id + '/' + checkpoint))).envelope;
          const prefix = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(prefix.ok, true, JSON.stringify(prefix));
          assert.deepEqual(prefix.envelope, expected);
        }
        assert.deepEqual((await native.store.loadRoom(roomId(id))).envelope, current.envelope);
        results.push({ id, revision: current.stateRevision, fullReplayExact: true,
          armourAndChoicePrefixesExact: id !== 'mode', currentUnchanged: true });
      } finally { branch.close(); }
    }
    const evidenceRef = await save('cold-recovery.json', { cases: results });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));

// The partial Armour parser is private. Reuse saved Native receipts to verify
// the final interface seam and the previous non-Tough numeric/template callers.
const compatibility = await runProductBoundaryCheck({ directory: path.join(directory, 'source-compatibility'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: ref('private-armour-stage.json'), contractVersion: 'T28-W3-07-private-armour-parser-compatibility-v1',
}, steps: [{ name: 'coldRecovery', openProduct, check: async product => {
  const results = [];
  for (const id of ['numeric', 'blast']) {
    const branch = await product.branch(id);
    try {
      const aggregate = await branch.native.store.loadRoom(roomId(id));
      assert.ok(aggregate);
      await branch.native.restoreDependencies(roomId(id), branch.authority);
      const bundle = await branch.native.store.loadReplayBundle(roomId(id));
      const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
      const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
      assert.equal(replay.ok, true, JSON.stringify(replay));
      assert.deepEqual(replay.envelope, aggregate.envelope);
      const checkpoint = (await read(ref(id + '/armour-checkpoint.json'))).envelope;
      const facts = checkpoint.state.pendingOfficialRangedPrecisionChoice.armourFacts;
      assert.equal(facts.evadeDiceRolled, false);
      assert.equal(facts.damage, undefined);
      results.push({ id, sourceVersion: '3.0.0', receipts: receipts.length, exact: true });
    } finally { branch.close(); }
  }
  const oldDirectory = path.join(root, parent, 'tank-weapon-ir');
  const oldStore = createSqliteOfficialReleaseStoreV1({ filename: path.join(oldDirectory, 'releases.sqlite') });
  try {
    const resolver = createOfficialReleaseResolverV2({ store: oldStore, loadArtifact: read });
    for (const id of ['armoured', 'blast']) {
      const oldRoomId = 'wave2-tank-weapon-ir-' + id;
      const context = await resolver.resolve({ releaseId: 'wave3-u83-c84-r50-tank-weapon-ir-' + id + '-v1', purpose: 'ability_component' });
      const authority = await read(parent + 'tank-weapon-ir/' + id + '/authority.json');
      const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
        definitionIds: (await read(parent + 'tank-spatial/selection.json')).definitionIds,
        spatialState: authority.state, includeRanged: true, includeTemplateAttacks: true,
        includePrecisionChoices: true, includePointDefenseChoices: true,
        weaponDefinitionIds: ['unit:siege_tank/twin-cannon-assault-phase@1', 'unit:siege_tank/shock-cannon-assault-phase@1'] });
      assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
      const native = openWave3EngineeringRoomV1({ directory: path.join(oldDirectory, id), filename: 'room.sqlite',
        rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
      try {
        const aggregate = await native.store.loadRoom(oldRoomId);
        assert.ok(aggregate);
        await native.restoreDependencies(oldRoomId, authority);
        const bundle = await native.store.loadReplayBundle(oldRoomId);
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
        assert.equal(replay.ok, true, JSON.stringify(replay));
        assert.deepEqual(replay.envelope, aggregate.envelope);
        assert.deepEqual((await native.store.loadRoom(oldRoomId)).envelope, aggregate.envelope);
        results.push({ id: 'previous-ir-' + id, sourceVersion: '2.8.0', receipts: receipts.length, exact: true });
      } finally { native.close(); }
    }
  } finally { oldStore.close(); }
  const evidenceRef = await save('source-compatibility.json', { savedReceiptsOnly: true, cases: results });
  return { evidenceRef, checkpointRef: evidenceRef };
} }] });
console.log(JSON.stringify({ sourceCompatibility: compatibility.status }));
