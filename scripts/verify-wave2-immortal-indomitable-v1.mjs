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
import { deriveOfficialEngagementGraphV2 } from '../packages/rule-atoms/official-engagement-graph-v2.mjs';
import { OFFICIAL_INDOMITABLE_RANGED_POLICY_V1 } from '../packages/rule-atoms/official-indomitable-ranged-policy-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1, commitWave3RangedBatchV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const prior = parent + 'immortal-ranged-passives/';
const output = parent + 'immortal-indomitable/';
const directory = path.join(root, output);
const definitionId = 'unit:immortal/indomitable-assault-phase@1';
const weaponIds = ['unit:immortal/left-photon-disruptor-assault-phase@1', 'unit:immortal/right-photon-disruptor-assault-phase@1'];
const specs = [
  { id: 'outgoing', activeSideKey: 'player2', attackerId: 'immortal', targetId: 'marines',
    weapons: ['Left Photon Disruptor', 'Right Photon Disruptor'], expectedEvade: true },
  { id: 'incoming', activeSideKey: 'player1', attackerId: 'marines', targetId: 'immortal',
    weapons: ['C-14 rifle'], expectedEvade: false },
];
const releaseId = id => 'wave3-u83-c84-r50-immortal-indomitable-' + id + '-v1';
const roomId = id => 'wave2-immortal-indomitable-' + id;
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
  try { return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-immortal-ranged-passives-same-marker-v1', purpose: 'ability_component' }); }
  finally { product.close(); }
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state, definitionIds: [definitionId],
    includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true, weaponDefinitionIds: weaponIds });
}
async function createScene(context, spec) {
  const original = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state;
  const base = (await read(parent + 'immortal-phase-weapons/authority.json')).state;
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Skirmish', mineralBudget: 500, factionRecordKey: 'tactical_cards:terran_armed_forces',
      tacticalCardRecordKeys: [], units: [
        { unitInstanceId: 'blockers', recordKey: 'army_units:marauder', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'marines', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] },
      ] },
    player2: { sideKey: 'player2', scaleId: 'Skirmish', mineralBudget: 500, factionRecordKey: 'tactical_cards:khalai',
      tacticalCardRecordKeys: [], units: [
        { unitInstanceId: 'immortal', recordKey: 'army_units:immortal', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'zealots', recordKey: 'army_units:zealot', compositionKind: 'small', upgrades: [] },
      ] },
  };
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: original.officialRosterDisclosureDataBundle, characteristicDefinitionIds: [definitionId] });
  const state = { ...roster.state, round: 1, phase: 'assault', activeSideKey: spec.activeSideKey, firstPlayerSideKey: 'player1',
    engagementScale: 'Skirmish', armyBuildingEngagementScale: 'Skirmish', board: structuredClone(base.board), log: [],
    officialModelGapTransitPolicy: structuredClone(base.officialModelGapTransitPolicy),
    officialStatusStayInPlayDataBundle: structuredClone(base.officialStatusStayInPlayDataBundle),
    officialMissionRuntimeDescriptor: structuredClone(base.officialMissionRuntimeDescriptor),
    supplyLossLedger: createOfficialSupplyLossLedgerV1({ round: 1, rulesRuntimeHash: base.officialMissionRuntimeDescriptor.runtimeHash }),
    phaseFirstActorByRound: { '1:assault': { round: 1, phase: 'assault', chosenFirstActorSideKey: spec.activeSideKey } } };
  const immortal = state.pieces.find(row => row.id === 'immortal');
  const blockers = state.pieces.find(row => row.id === 'blockers');
  const blockerX = 16 - immortal.models[0].baseWidthInches / 2 - blockers.models[0].baseWidthInches / 2 - 0.5;
  for (const piece of state.pieces) {
    piece.isOnField = true;
    piece.isInReserves = false;
    piece.deploymentStatus = 'declared_engineering_placement';
    piece.models.forEach((model, index) => {
      let x; let y;
      if (piece.id === 'immortal') { x = 16; y = 12; }
      else if (piece.id === 'blockers') { x = blockerX; y = 12 + index * (model.baseDepthInches + 0.1); }
      else if (piece.id === 'zealots') { x = 25 + index * (model.baseWidthInches + 0.1); y = 29; }
      else if (spec.id === 'incoming') { x = index < 3 ? 29 : 32.8; y = 12 + index % 3 * (model.baseDepthInches + 0.1); }
      else { x = 23 + index % 2 * (model.baseWidthInches + 0.1); y = 12 + Math.floor(index / 2) * (model.baseDepthInches + 0.1); }
      Object.assign(model, { isOnField: true, xInches: x, yInches: y });
    });
  }
  return { state, candidatesBySide };
}
function shotQuery(runtime, state, spec, weaponName = spec.weapons[0]) {
  return runtime.query(state, { queryKind: 'ranged_attack_preview', pieceId: spec.attackerId,
    weaponName, parameters: { targetUnitId: spec.targetId } });
}
function rawAttack(query) { return query.result.action.sourceAction.attackAction || query.result.action.sourceAction; }
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec) {
    const context = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'ability_component' });
    const authority = await read(output + spec.id + '/authority.json');
    const runtime = runtimeFor(context, authority.state);
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, spec.id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, close: () => native.close() };
  } };
}

await fs.mkdir(directory, { recursive: true });
if (process.argv.includes('--capture-red')) {
  const context = await sourceProduct();
  const cases = [];
  for (const spec of specs) {
    const scene = await createScene(context, spec);
    const runtime = runtimeFor(context, scene.state);
    assert.equal(scene.state.armyCompositionUpgradeAuditsBySide.player1.armyResourceBudgetResult.mineralSpent, 330);
    assert.equal(scene.state.armyCompositionUpgradeAuditsBySide.player2.armyResourceBudgetResult.mineralSpent, 450);
    let actualError;
    try { shotQuery(runtime, scene.state, spec); } catch (error) { actualError = error.message; }
    assert.ok(actualError, 'old runtime should reproduce the missing cross-engagement permission');
    await save(spec.id + '/red-scene.json', scene);
    cases.push({ id: spec.id, actualError, sourceCompiles: true, crossEngagementAllowedBySource: true,
      expectedEvade: spec.expectedEvade });
  }
  await save('red.json', { cases, modelCalls: 0, nativeActionsAdded: 0 });
  console.log(JSON.stringify({ status: 'red_captured', cases }));
  process.exit(0);
}

const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'red.json',
  contractVersion: 'T28-W3-07-source-indomitable-two-way-native-targeting-and-evade-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const source = context.dataset.recordsByKey['army_units:immortal'].payload.upgrades.find(row => row.name === 'Indomitable');
    assert.equal(source.costS, 0); assert.equal(source.costL, 0);
    assert.match(source.description, /While Engaged.+target and be targeted by Unengaged Enemy Units/);
    const rule = context.dataset.recordsByKey['rules_sections:u3zNStKpd5XegMjmJfMS'];
    assert.ok(JSON.stringify(rule.payload).includes('An ability that explicitly grants an <b>Evade Roll</b> does not override this.'));
    const evidenceRef = await save('read.json', { source, nullEvadeRule: { recordKey: 'rules_sections:u3zNStKpd5XegMjmJfMS',
      sourceRecordHash: rule.sourceRecordHash, payloadHash: rule.payloadHash },
      red: await read(output + 'red.json'), policy: OFFICIAL_INDOMITABLE_RANGED_POLICY_V1,
      scale: 500, fullMatch: false, modelCalls: 0, initialPlacementAndPhaseDeclared: true });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', openProduct: sourceProduct, check: async context => {
    const cases = [];
    for (const spec of specs) {
      const { state, candidatesBySide } = await createScene(context, spec);
      const runtime = runtimeFor(context, state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.9.0');
      assert.equal(runtime.descriptor.currentProductAbilityExactCount, 3);
      assert.ok(runtime.descriptor.executableRuleAtomIds.includes(OFFICIAL_INDOMITABLE_RANGED_POLICY_V1.ruleAtomId));
      assert.equal(runtime.catalogue.definitions.find(row => row.definitionId === definitionId).execution.status, 'executable_exact');
      const before = JSON.stringify(state);
      const query = shotQuery(runtime, state, spec);
      assert.equal(JSON.stringify(state), before);
      const action = rawAttack(query);
      assert.ok(action.ruleAtomIds.includes(OFFICIAL_INDOMITABLE_RANGED_POLICY_V1.ruleAtomId));
      assert.equal(action.rangedPlan.indomitableCrossEngagement.sourceDefinitionId, definitionId);
      assert.equal(action.rangedPlan.indomitableCrossEngagement.sourcePieceId, 'immortal');
      assert.equal(action.rangedPlan.attackerEngaged, spec.id === 'outgoing');
      assert.equal(action.rangedPlan.targetEngaged, spec.id === 'incoming');
      assert.equal(action.rangedPlan.evadeEligible, spec.expectedEvade);
      const inspected = runtime.ranged.inspectContext(state, action);
      const layout = inspected.mechanicalPlan.chance.layout;
      assert.equal(layout.evade > 0, spec.expectedEvade);
      if (spec.id === 'incoming') assert.equal(action.rangedPlan.eligibleAttackerModelIds.length, 3);
      const rolls = [...Array(layout.hit).fill(6), ...Array(layout.surge).fill(1),
        ...Array(layout.armour).fill(1), ...Array(layout.evade).fill(6)];
      const fixed = runtime.ranged.resolveChance(state, action, { chanceReveals: rolls });
      assert.equal(fixed.resolution.stages.evade.eligible, spec.expectedEvade);
      assert.equal(fixed.resolution.stages.evade.saves > 0, spec.expectedEvade);
      if (spec.expectedEvade) assert.equal(fixed.resolution.stages.damage.totalDamage, 0);
      else assert.equal(fixed.resolution.stages.evade.dice, 0);
      const wrong = structuredClone(state);
      wrong.officialIndomitableRangedPolicy.nullEvadeRemainsProhibited = false;
      assert.throws(() => runtimeFor(context, wrong), /INDOMITABLE_RANGED_POLICY_INVALID/);
      const noPolicy = structuredClone(state);
      delete noPolicy.officialIndomitableRangedPolicy;
      assert.throws(() => runtimeFor(context, noPolicy), /INDOMITABLE_SOURCE_POLICY_MISMATCH/);
      const noSource = structuredClone(state);
      delete noSource.officialCharacteristicStatusFamilySourceBundle;
      assert.throws(() => runtimeFor(context, noSource), /INDOMITABLE_RANGED_SOURCE_REQUIRED/);
      if (spec.id === 'outgoing') {
        const bothEngaged = structuredClone(state);
        const marines = bothEngaged.pieces.find(row => row.id === 'marines');
        const zealots = bothEngaged.pieces.find(row => row.id === 'zealots');
        const edgeX = Math.max(...marines.models.map(row => row.xInches)) + marines.models[0].baseWidthInches / 2;
        zealots.models.forEach((model, index) => { model.xInches = edgeX + model.baseWidthInches / 2 + 0.5;
          model.yInches = 14.72 + index * (model.baseDepthInches + 0.1); });
        const graph = deriveOfficialEngagementGraphV2(bothEngaged);
        assert.ok(graph.engagedUnitIds.includes('immortal')); assert.ok(graph.engagedUnitIds.includes('marines'));
        assert.throws(() => shotQuery(runtime, bothEngaged, spec), /TARGET_PARAMETER_INVALID|DOMAIN_UNAVAILABLE/);
        const unengaged = structuredClone(state);
        unengaged.pieces.find(row => row.id === 'blockers').models.forEach((model, index) => {
          model.xInches = 8 + index * (model.baseWidthInches + 0.1); model.yInches = 29;
        });
        const normal = rawAttack(shotQuery(runtime, unengaged, spec));
        assert.equal(normal.rangedPlan.indomitableCrossEngagement, undefined);
        assert.equal(normal.rangedPlan.evadeEligible, false);
        const mutual = rawAttack(runtime.query(state, { queryKind: 'ranged_attack_preview', pieceId: 'immortal',
          weaponName: spec.weapons[0], parameters: { targetUnitId: 'blockers' } }));
        assert.equal(mutual.rangedPlan.indomitableCrossEngagement, undefined);
        assert.equal(mutual.rangedPlan.evadeEligible, true);
      }
      const descriptorRef = await save(spec.id + '/runtime.json', runtime.descriptor);
      const m = context.manifest;
      const manifest = createOfficialReleaseManifestV2({ releaseId: releaseId(spec.id), dataset: context.dataset, snapshot: context.snapshot,
        sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef, snapshotRef: m.source.snapshotRef,
        sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references, sourcePolicy: m.source.policy,
        components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: '3.9.0',
          integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
      const product = registry();
      try {
        product.resolver.register(manifest);
        const resolved = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'ability_component' });
        await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
          scenario: { scale: 500, fullMatch: false, initialPlacementAndPhaseDeclared: true, direction: spec.id } }));
      } finally { product.close(); }
      cases.push({ id: spec.id, candidatesBySide, audits: state.armyCompositionUpgradeAuditsBySide,
        preview: query, evadeEligible: spec.expectedEvade, fixedRollCounterfactual: { rolls, resolution: fixed.resolution,
          nativeReceiptCreated: false } });
    }
    const evidenceRef = await save('compile.json', { cases, bothEngagedNonMutualRejected: true, unengagedSourceDoesNotGrantEvade: true,
      mutualEngagementKeepsOrdinaryRule: true, policyAndSourceTamperRejected: true });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'consume', openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const completed = await saved(spec.id + '/native.json');
      if (completed) { cases.push(completed); continue; }
      const branch = await product.branch(spec);
      try {
        const { native, runtime } = branch;
        const credentials = await native.create(roomId(spec.id), branch.authority);
        const shots = [];
        for (const [index, weaponName] of spec.weapons.entries()) {
          const operationKey = 'weapon-' + index;
          const prior = await saved(spec.id + '/' + operationKey + '-result.json');
          if (prior) { shots.push(prior); continue; }
          const shot = await commitWave3RangedBatchV1({ directory: path.join(directory, spec.id), native, runtime,
            roomId: roomId(spec.id), credentials, attackerSideKey: spec.activeSideKey, attackerPieceId: spec.attackerId,
            targetPieceId: spec.targetId, weaponName, operationKey });
          assert.equal(shot.event.stages.evade.eligible, spec.expectedEvade);
          assert.equal(shot.event.indomitableCrossEngagement.sourceDefinitionId, definitionId);
          assert.equal(shot.event.indomitableCrossEngagement.sourcePieceId, 'immortal');
          if (spec.id === 'incoming') assert.equal(shot.event.stages.evade.dice, 0);
          const value = { weaponName, revision: shot.after.stateRevision, event: shot.event,
            queryEqualsNative: true, idempotentReplayVerified: shot.committed.idempotentReplayVerified };
          await save(spec.id + '/' + operationKey + '-result.json', value); shots.push(value);
        }
        const value = { id: spec.id, shots, actualDiceChanged: false };
        await save(spec.id + '/native.json', value); cases.push(value);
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
        const { native } = branch;
        const credentials = await native.create(roomId(spec.id), branch.authority);
        await native.commit({ roomId: roomId(spec.id), credential: credentials[spec.activeSideKey], operationKey: 'finish-activation',
          select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
        const current = await native.store.loadRoom(roomId(spec.id));
        const nextSide = spec.activeSideKey === 'player1' ? 'player2' : 'player1';
        assert.equal(current.envelope.state.activeSideKey, nextSide);
        const menu = await native.room.legalSpace({ roomId: roomId(spec.id), seatToken: credentials[nextSide].seatToken });
        assert.equal(menu.ok, true, JSON.stringify(menu));
        assert.ok(menu.legalSpace.parameterDomains.length || menu.legalSpace.finiteActions.length);
        await save(spec.id + '/checkpoint.json', { envelope: current.envelope });
        const value = { id: spec.id, revision: current.stateRevision, nextSide, nextMenuAvailable: true,
          units: current.envelope.state.pieces.map(row => ({ id: row.id, models: row.currentModels, supply: row.currentSupply,
            damageMarker: row.damageMarker })) };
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
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope,
            journal: receipts.slice(0, checkpoint.envelope.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, checkpoint.envelope);
        }
        assert.deepEqual((await native.store.loadRoom(roomId(spec.id))).envelope, (await read(output + spec.id + '/checkpoint.json')).envelope);
        cases.push({ id: spec.id, receipts: receipts.length, checkpoints, fullReplayExact: true });
      } finally { branch.close(); }
    }
    const previous = registry(path.join(root, prior));
    const legacy = [];
    try {
      for (const id of ['same-marker', 'far']) {
        const context = await previous.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-immortal-ranged-passives-' + id + '-v1', purpose: 'ability_component' });
        const authority = await read(prior + id + '/authority.json');
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state,
          definitionIds: ['unit:immortal/fury-unyielding-assault-phase@1', 'unit:immortal/for-the-ancients-assault-phase@1'],
          includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true, weaponDefinitionIds: weaponIds });
        assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
        const native = openWave3EngineeringRoomV1({ directory: path.join(root, prior, id + '-sample-1'), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const oldId = 'wave2-immortal-ranged-passives-' + id + '-sample-1';
          const before = await native.store.loadRoom(oldId);
          await native.restoreDependencies(oldId, authority);
          const bundle = await native.store.loadReplayBundle(oldId);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, before.envelope);
          assert.deepEqual(await native.store.loadRoom(oldId), before);
          legacy.push({ id, receipts: receipts.length, originalRoomUnchanged: true, fullReplayExact: true });
        } finally { native.close(); }
      }
    } finally { previous.close(); }
    const evidenceRef = await save('cold-recovery.json', { cases, legacy });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;
