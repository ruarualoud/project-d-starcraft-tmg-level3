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
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1, completeWave3MeleePoolsV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'close-ranks-displacement/';
const directory = path.join(root, output);
const roomId = 'wave2-close-ranks-displacement';
const releaseId = 'wave3-close-ranks-displacement-v1';
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice('--repair-ref='.length);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context,
  spatialState: state, definitionIds: [pathId], includeMelee: true });
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'displacement-special-movement'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-displacement-special-charge-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
async function sceneFor(context) {
  const seed = (await read(parent + 'displacement-special-movement/charge/checkpoint-r0.json')).envelope.state;
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((sideKey, index) => [sideKey, {
    sideKey, scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: [],
    units: [{ unitInstanceId: 'watchers' + (index + 1), recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
      { unitInstanceId: 'stalker' + (index + 1), recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }],
  }]));
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [pathId], canonicalResourceTypes: true, includeMelee: true,
    includeActionPerformedStatusLifecycle: true, includePsionicTransfer: true,
    includePsionicDisplacement: true, includePsionicCloseRanksDisplacement: true });
  let state = { ...structuredClone(seed), ...setup.state, pieces: structuredClone(seed.pieces), cardResources: structuredClone(seed.cardResources),
    phase: 'combat', activeSideKey: 'player1' };
  delete state.selectedRosterActivationWindow;
  state.phaseFirstActorByRound['1:combat'] = { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player1' };
  const positions = { watchers1: [[14.8, 12.5], [12, 11.575], [13.2, 12.8], [16, 10.8]],
    watchers2: [[12, 10], [10.325, 10], [12, 8.325], [10.325, 8.325]] };
  for (const piece of state.pieces.filter(piece => positions[piece.id])) piece.models.forEach((model, index) =>
    Object.assign(model, { xInches: positions[piece.id][index][0], yInches: positions[piece.id][index][1] }));
  state.pieces.find(piece => piece.id === 'stalker1').models[0].xInches = 19;
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide };
}
function fightSelection(runtime, state, withToken = true) {
  const domain = runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'fight' && row.pieceId === 'watchers1');
  assert.ok(domain);
  const piece = state.pieces.find(piece => piece.id === 'watchers1');
  const schema = domain.sourceDomain.parameterSchema;
  const parameters = { closeRanksMode: 'move', leadingModelId: piece.models[0].id,
    path: [{ xMilliInches: 14000, yMilliInches: 10000, elevation: 'ground', supportTerrainIds: [] }],
    placements: piece.models.slice(1).map(model => ({ modelId: model.id, xMilliInches: Math.round(model.xInches * 1000),
      yMilliInches: Math.round(model.yInches * 1000), elevation: 'ground', supportTerrainIds: [] })),
    allocations: [{ targetUnitId: 'watchers2', dice: 2 * domain.sourceDomain.constraints.declineCloseRanksEffectiveRateOfAttack }],
    ...(schema.required.includes('surgeTargetUnitId') ? { surgeTargetUnitId: 'watchers2' } : {}),
    ...(schema.required.includes('criticalTargetUnitId') ? { criticalTargetUnitId: 'watchers2' } : {}) };
  if (withToken) parameters.tokenDisplacements = [{ tokenId: state.board.tokens.find(token => token.tokenKind === 'shade').tokenId,
    coordinate: { xMilliInches: 15260, yMilliInches: 9055 } }];
  return { domain, parameters };
}
async function openProduct() {
  const product = registry();
  try {
    const authority = await read(output + 'authority.json');
    const context = await product.resolver.resolve({ releaseId, purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, structuredClone(authority.state));
    assert.deepEqual(runtime.descriptor, await read(output + 'runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory, filename: 'room.sqlite', rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { authority, context, runtime, native, close: () => { native.close(); product.close(); } };
  } catch (error) { product.close(); throw error; }
}
async function checkpoint(product) {
  const current = await product.native.store.loadRoom(roomId);
  await save('checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'displacement-special-movement/charge/checkpoint-r0.json',
  contractVersion: 'T28-W3-07-close-ranks-move-token-then-original-fight-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const scene = await sceneFor(context);
    const oldPolicy = (await read(parent + 'displacement-special-movement/charge/checkpoint-r0.json')).envelope.state.officialPsionicDisplacementPolicy;
    const old = structuredClone(scene.state);
    old.officialPsionicDisplacementPolicy = oldPolicy;
    const runtime = runtimeFor(context, old);
    assert.equal(runtime.descriptor.runtimeVersion, '3.37.0');
    const selected = fightSelection(runtime, old, false);
    const prior = runtime.instantiate(old, selected.domain, selected.parameters);
    assert.ok(['melee', 'melee_choice'].includes(prior.action.sourceRuntimeKind));
    const originalFight = prior.action.sourceAction.attackAction || prior.action.sourceAction;
    assert.equal(originalFight.meleePlan.closeRanksGeometry.finalModelPositions
      .find(row => row.modelId === old.pieces.find(piece => piece.id === 'watchers1').models[0].id).xMilliInches, 14000);
    assert.equal(old.board.tokens.find(row => row.tokenKind === 'shade').coordinate.x, 14);
    const ref = await save('read.json', { oldVersionGapCaptured: true, oldCandidate: prior, badCandidateNeverApplied: true,
      condition: 'old Close Ranks candidate ends the leading model at the unchanged Shade centre' });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const scene = await sceneFor(context);
    const runtime = runtimeFor(context, scene.state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.38.0');
    const selected = fightSelection(runtime, scene.state);
    const missing = fightSelection(runtime, scene.state, false);
    assert.throws(() => runtime.instantiate(scene.state, missing.domain, missing.parameters), /PSIONIC_DISPLACEMENT_PLACEMENTS_REQUIRED/);
    const initial = runtime.instantiate(scene.state, selected.domain, selected.parameters);
    assert.equal(initial.action.sourceAction.executionStage, 'close_ranks_movement');
    assert.equal(initial.action.chance, undefined);
    const pinned = structuredClone(selected.parameters);
    pinned.placements[0].yMilliInches += 10;
    assert.throws(() => runtime.instantiate(scene.state, selected.domain, pinned), /SELECTED_MELEE_CLOSE_RANKS_PINNED_MODEL_MOVED/);
    const descriptorRef = await save('runtime.json', runtime.descriptor);
    const product = registry();
    try {
      const manifest = context.manifest;
      product.resolver.register(createOfficialReleaseManifestV2({ releaseId, dataset: context.dataset, snapshot: context.snapshot,
        sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef, snapshotRef: manifest.source.snapshotRef,
        sourceRevisionRef: manifest.source.sourceRevisionRef, referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
        components: { ...manifest.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
          integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
      const resolved = await product.resolver.resolve({ releaseId, purpose: 'area_ability_component' });
      await save('authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state: scene.state,
        scenario: { sourceRef: parent + 'displacement-special-movement/charge/checkpoint-r0.json', actualNativeShadeSource: true,
          budget: 2000, fullRosterSpend: false, mineralsPerSide: 370, fullMatch: false, declaredPhase: 'combat',
          positionsDeclared: true, initialPinnedModelAndExistingEngagement: true, fullFrozenBoardPreserved: true } }));
    } finally { product.close(); }
    const ref = await save('compile.json', { sourceBoundPolicy: '1.1.0', originalFightPreserved: true, missingTokenRejected: true, pinnedModelRejected: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const credentials = await product.native.create(roomId, product.authority);
    let initial;
    try { initial = (await read(output + 'checkpoint-r0.json')).envelope.state; }
    catch (error) { if (error.code !== 'ENOENT') throw error; initial = (await checkpoint(product)).envelope.state; }
    const selected = fightSelection(product.runtime, initial);
    const query = product.runtime.query(initial, { queryKind: 'psionic_displacement_preview', actionType: 'fight', pieceId: 'watchers1', parameters: selected.parameters });
    const move = await product.native.commit({ roomId, credential: credentials.player1, operationKey: 'close-ranks-movement',
      select: row => row.pieceId === 'watchers1' && row.actionType === 'fight', parameters: () => selected.parameters });
    assert.deepEqual(move.preview.core.action, query.result.action);
    assert.equal(move.preview.core.chanceTicket, null);
    const current = await checkpoint(product);
    assert.equal(current.stateRevision, 1);
    const state = current.envelope.state;
    assert.ok(state.pendingOfficialDisplacedCloseRanksFight);
    assert.equal(state.pieces.find(piece => piece.id === 'watchers1').models[0].xInches, 14);
    assert.deepEqual(state.board.tokens.find(token => token.tokenKind === 'shade').coordinate, { x: 15.26, y: 9.055 });
    assert.equal(state.log.at(-1).events.some(event => event.type === 'close_combat_attack'), false);
    assert.equal(state.psionicShadeDisplacementHistory.length, 1);
    assert.deepEqual(state.pieces.find(piece => piece.id === 'watchers2'), initial.pieces.find(piece => piece.id === 'watchers2'));
    const menu = product.runtime.enumerate(state);
    assert.equal(menu.parameterDomains.length, 0);
    assert.equal(menu.candidates.length, 1);
    assert.equal(menu.candidates[0].actionType, 'fight');
    assert.equal(menu.candidates[0].sourceAction.executionStage, 'fight_after_close_ranks');
    for (const type of ['parent', 'position', 'token']) {
      const invalid = structuredClone(state);
      if (type === 'parent') invalid.pendingOfficialDisplacedCloseRanksFight.parentHash = 'invented';
      if (type === 'position') invalid.pieces.find(piece => piece.id === 'watchers1').models[0].xInches += 1;
      if (type === 'token') invalid.board.tokens[0].tokenHash = 'invented';
      assert.throws(() => product.runtime.enumerate(invalid), /PSIONIC_DISPLACEMENT_CLOSE_RANKS_PARENT_INVALID/);
    }
    assert.throws(() => product.runtime.instantiate(state, selected.domain, selected.parameters), /PSIONIC_DISPLACEMENT_CLOSE_RANKS_CONTINUATION_REQUIRED/);
    const ref = await save('consume.json', { revision: 1, sameQueryAndNative: true, movementAndTokenAtomic: true,
      attackDiceRolled: false, noDefenderDamage: true, onlyOriginalAttackContinuationExposed: true, parentPositionAndTokenMutationRejected: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const credentials = await product.native.create(roomId, product.authority);
    const atMovement = (await read(output + 'checkpoint-r1.json')).envelope;
    const bundle = await product.native.store.loadReplayBundle(roomId);
    const prefixReceipt = bundle.privateJournal.find(row => row.payload.type === 'accepted_transition').payload.payload.receipt;
    const restored = product.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: [prefixReceipt] });
    assert.equal(restored.ok, true);
    assert.deepEqual(restored.envelope, atMovement);
    const candidate = product.runtime.enumerate(atMovement.state).candidates[0];
    assert.equal(candidate.actionType, 'fight');
    const legal = await product.native.room.legalSpace({ roomId, seatToken: credentials.player1.seatToken });
    assert.equal(legal.ok, true);
    assert.equal(legal.legalSpace.finiteActions.length, 1);
    const attack = await product.native.commit({ roomId, credential: credentials.player1, operationKey: 'fight-continuation', kind: 'finite',
      select: () => true });
    assert.ok(attack.preview.core.chanceTicket);
    await checkpoint(product);
    const afterAttack = await product.native.store.loadRoom(roomId);
    assert.throws(() => product.runtime.apply(afterAttack.envelope.state,
      Object.fromEntries(Object.entries(candidate).filter(([key]) => !['isEnabled', 'disabledReason'].includes(key))), {}), /PSIONIC_DISPLACEMENT_ACTION_STALE/);
    const complete = await completeWave3MeleePoolsV1({ directory, native: product.native, runtime: product.runtime,
      roomId, credentials, operationPrefix: 'original-fight-pools',
      selectPoolParameters: domain => ({ [domain.parameterSchema.required[0]]: [] }) });
    const savedPoolCheckpoints = (await fs.readdir(directory)).filter(name => /^original-fight-pools-\d+-checkpoint\.json$/.test(name));
    for (const name of savedPoolCheckpoints) {
      const saved = await read(output + name);
      await save('checkpoint-r' + saved.envelope.stateRevision + '.json', saved);
    }
    await save('checkpoint-r' + complete.stateRevision + '.json', { envelope: complete.envelope });
    const state = complete.envelope.state;
    assert.equal(state.pendingOfficialDisplacedCloseRanksFight, undefined);
    assert.equal(state.displacedCloseRanksFightHistory.length, 1);
    assert.equal(state.psionicShadeDisplacementHistory.length, 1);
    assert.ok(state.log.flatMap(row => row.events || []).some(event => event.type === 'close_combat_attack'));
    if (state.activeSideKey === 'player1') {
      await product.native.commit({ roomId, credential: credentials.player1, operationKey: 'finish',
        select: row => row.pieceId === 'watchers1' && row.actionType === 'finish_activation', parameters: () => ({}) });
    }
    const final = await checkpoint(product);
    assert.equal(final.envelope.state.activeSideKey, 'player2');
    const ref = await save('successor.json', { revision: final.stateRevision, movedStateColdReplayExact: true,
      originalFightChance: true, tokenDisplacedOnce: true, pendingConsumedOnce: true, nextSide: 'player2' });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    await product.native.restoreDependencies(roomId, product.authority);
    const before = await product.native.store.loadRoom(roomId);
    const bundle = await product.native.store.loadReplayBundle(roomId);
    const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    for (let revision = 0; revision <= before.stateRevision; revision++) {
      const expected = (await read(output + 'checkpoint-r' + revision + '.json')).envelope;
      const replay = product.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
      assert.equal(replay.ok, true, JSON.stringify(replay));
      assert.deepEqual(replay.envelope, expected);
    }
    assert.deepEqual(await product.native.store.loadRoom(roomId), before);
    const ref = await save('cold-recovery.json', { receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed),
  failures: result.failures.map(row => ({ step: row.step, kind: row.kind, message: row.message.slice(0, 1600) })) }));

if (result.status === 'passed' && process.argv.includes('--legacy-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'displacement-movement/compile.json',
    contractVersion: 'T28-W3-07-close-ranks-preserves-policy1.0-native-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: async () => ({ close() {} }), check: async () => {
    const cases = [];
    for (const group of [
      { folder: 'displacement-movement', ids: ['contact', 'run'], roomPrefix: 'wave2-displacement-movement-', includeMelee: false },
      { folder: 'displacement-special-movement', ids: ['blink', 'charge'], roomPrefix: 'wave2-displacement-special-', includeMelee: true },
    ]) {
      const product = registry(path.join(root, parent, group.folder));
      try {
        for (const id of group.ids) {
          const ref = parent + group.folder + '/' + id;
          const folder = path.join(root, ref);
          const authority = await read(ref + '/authority.json');
          const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: 'area_ability_component' });
          const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: structuredClone(authority.state),
            definitionIds: [pathId], includeMelee: group.includeMelee });
          assert.equal(runtime.descriptor.runtimeVersion, '3.37.0');
          assert.deepEqual(runtime.descriptor, await read(ref + '/runtime.json'));
          const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
            rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
          try {
            const originalRoom = group.roomPrefix + id;
            await native.restoreDependencies(originalRoom, authority);
            const before = await native.store.loadRoom(originalRoom);
            const bundle = await native.store.loadReplayBundle(originalRoom);
            const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
            const files = (await fs.readdir(folder)).filter(name => /^checkpoint-r\d+\.json$/.test(name));
            for (const file of files) {
              const expected = (await read(ref + '/' + file)).envelope;
              const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
              assert.equal(replay.ok, true, JSON.stringify(replay));
              assert.deepEqual(replay.envelope, expected);
            }
            assert.deepEqual(await native.store.loadRoom(originalRoom), before);
            cases.push({ group: group.folder, id, receipts: receipts.length, checkpoints: files.length,
              descriptorExact: true, replayExact: true, originalRoomUnchanged: true });
          } finally { native.close(); }
        }
      } finally { product.close(); }
    }
    const ref = await save('legacy-control.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ legacyStatus: control.status,
    failures: control.failures.map(row => ({ step: row.step, message: row.message.slice(0, 1400) })) }));
}

if (result.status === 'passed' && process.argv.includes('--positive-damage-control')) {
  const positive = await runProductBoundaryCheck({ directory: path.join(directory, 'positive-damage-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'checkpoint-r1.json',
    contractVersion: 'T28-W3-07-close-ranks-saved-move-positive-casualty-v1',
  }, steps: [{ name: 'consume', repairRef, openProduct, check: async product => {
    const beforeRoom = await product.native.store.loadRoom(roomId);
    const initial = (await read(output + 'checkpoint-r1.json')).envelope.state;
    let state = structuredClone(initial);
    const steps = [];
    for (let step = 0; step < 16; step++) {
      if (!state.pendingOfficialDisplacedCloseRanksFight && !product.runtime.meleeChoices?.hasPending(state) && !state.pendingAction) break;
      const menu = product.runtime.enumerate(state);
      const domain = menu.parameterDomains[0];
      let action;
      if (domain) {
        const field = domain.parameterSchema.required[0];
        const value = field === 'casualtySelectionHash' ? domain.parameterSchema[field].enum[0] : [];
        action = product.runtime.instantiate(state, domain, { [field]: value }).action;
      } else {
        assert.equal(menu.candidates.length, 1);
        action = Object.fromEntries(Object.entries(menu.candidates[0]).filter(([key]) => !['isEnabled', 'disabledReason'].includes(key)));
      }
      const hit = step === 0 || action.actionType === 'roll_melee_attack_hit_pool';
      const chanceReveals = Array.from({ length: action.chance?.count || 0 }, () => hit ? 6 : 1);
      const applied = product.runtime.apply(state, action, { chanceReveals, postRevision: step + 2 });
      state = applied.state;
      steps.push({ actionType: action.actionType, chanceReveals, events: applied.events, nativeTransition: false });
    }
    assert.equal(state.pendingOfficialDisplacedCloseRanksFight, undefined);
    assert.equal(state.pendingAction, undefined);
    assert.equal(product.runtime.meleeChoices?.hasPending(state) || false, false);
    const attack = state.log.flatMap(row => row.events || []).find(event => event.type === 'close_combat_attack');
    assert.ok(attack);
    assert.ok(attack.stages.totalDamage > 0);
    const targetBefore = initial.pieces.find(piece => piece.id === 'watchers2');
    const targetAfter = state.pieces.find(piece => piece.id === 'watchers2');
    assert.ok(attack.stages.totalDamage < targetBefore.models.find(model => !model.isDestroyed).remainingWounds);
    assert.equal(attack.casualtyModelIds.length, 0);
    assert.equal(targetAfter.currentModels, targetBefore.currentModels);
    assert.equal(targetAfter.damageMarker, targetBefore.damageMarker + attack.stages.totalDamage);
    assert.equal(state.displacedCloseRanksFightHistory.length, 1);
    assert.equal(state.psionicShadeDisplacementHistory.length, 1);
    assert.deepEqual(await product.native.store.loadRoom(roomId), beforeRoom);
    const ref = await save('positive-damage-control/result.json', { nativeSourceRef: output + 'checkpoint-r1.json',
      fixedProductDiceOnly: true, newNativeTransitions: 0, steps, damage: attack.stages.totalDamage,
      casualtyModelIds: attack.casualtyModelIds, sourceUnitSupplyBefore: attack.currentSupplyBefore,
      sourceUnitSupplyAfter: attack.currentSupplyAfter, sourceRoomUnchanged: true,
      tokenDisplacedOnce: true, parentConsumedOnce: true, finalState: state });
    return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ positiveDamageStatus: positive.status,
    failures: positive.failures.map(row => ({ step: row.step, message: row.message.slice(0, 1600) })) }));
}
