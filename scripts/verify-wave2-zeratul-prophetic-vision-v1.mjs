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
import { projectOfficialCharacteristicStatusFamilyModifiersV1 }
  from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { openOfficialSelectedRosterSpecialAbilityWindowV1 } from '../packages/product-composition/official-selected-roster-ability-runtime-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'zeratul-prophetic-vision/';
const directory = path.join(root, output);
const passiveId = 'unit:zeratul/one-with-the-shadows-any-phase@1';
const visionId = 'unit:zeratul/prophetic-vision-any-phase@1';
const bladeId = 'unit:zeratul/master-warp-blade-combat-phase@1';
const ids = ['source', 'ranged-use-hidden-consumers', 'ranged-pass-hidden-consumers', 'melee-use-hidden-consumers', 'melee-instant-hidden-consumers'];
const sceneKind = id => id.replace(/-hidden-consumers$/u, '');
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-zeratul-vision-' + id;
const releaseId = id => 'wave3-zeratul-vision-' + id + '-v1';
const actor = (state, id = 'zeratul2') => state.pieces.find(piece => piece.id === id);
const hidden = piece => piece.statuses.some(status => (status.statusName || status) === 'hidden');
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
  definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeRanged: true, includeMelee: true,
  includeTargetReactions: true, includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true });
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n'); return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'nerazim-darkness-cleanup'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-nerazim-darkness-cleanup-darkness-clear-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
async function makeScene(context, id, nativeSource = null) {
  const sourceRef = parent + 'zeratul-sentenced-to-death/source/checkpoint-r0.json';
  const prior = (await read(sourceRef)).envelope.state;
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
      tacticalCardRecordKeys: [], units: [
        { unitInstanceId: 'watchers1', recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'watchers3', recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'zeratul1', recordKey: 'army_units:zeratul', compositionKind: 'small', upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
      tacticalCardRecordKeys: ['tactical_cards:robotics_facility','tactical_cards:gateway'], units: [
        { unitInstanceId: 'zeratul2', recordKey: 'army_units:zeratul', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'stalker2', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] },
  };
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [passiveId], meleeWeaponDefinitionIds: [bladeId,'unit:nerazim_watchers__adept_/strike-combat-phase@1'],
    reactionDefinitionIds: [visionId], canonicalResourceTypes: true, includeMelee: true, includeCharacteristicConsumers: true, includeHiddenRangedAndEvade: id !== 'source' });
  const frameFields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry',
    'officialStatusStayInPlayDataBundle'];
  const phase = id === 'source' ? 'movement' : id.startsWith('ranged') ? 'assault' : 'combat';
  const first = id === 'source' ? 'player2' : 'player1';
  let state = { ...Object.fromEntries(frameFields.filter(key => prior[key] !== undefined).map(key => [key, structuredClone(prior[key])])),
    ...setup.state, phase, round: 1, activeSideKey: first, firstPlayerSideKey: first, log: [],
    phaseFirstActorByRound: { ['1:' + phase]: { round: 1, phase, chosenFirstActorSideKey: first } } };
  state.board.tokens = [];state.board.effectMarkers = nativeSource ? structuredClone(nativeSource.board.effectMarkers) : [];
  const positions = {
    zeratul2: [[id === 'source' ? 32 : 34,12]], stalker2: [[43,26]], zeratul1: [[48,26]],
    watchers1: [[38,12],[40.2,10.8],[42,11.4],[42,13.4]],
    watchers3: [[34,8],[32.8,5.8],[33.4,4],[35.4,4]],
  };
  if (id.startsWith('melee')) {
    positions.zeratul2 = [[32,12]];positions.watchers3 = [[14,26],[15.675,26],[14,27.675],[12.325,26]];
    positions.watchers1 = sceneKind(id) === 'melee-use' ? [[33.993,12.805],[33.993,11.195],[32.874,13.964],[32.874,10.036]]
      : [[8,26],[9.675,26],[8,27.675],[6.325,26]];
    if (sceneKind(id) === 'melee-instant') positions.zeratul1 = [[34.5,12]];
  }
  for (const piece of state.pieces) {
    piece.isOnField = true;piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: positions[piece.id][index][0], yInches: positions[piece.id][index][1] }));
    if (nativeSource) {
      const source = nativeSource.pieces.find(row => row.id === piece.id);
      piece.statuses = structuredClone(source.statuses);
      if (source.officialAbilityEffects) piece.officialAbilityEffects = structuredClone(source.officialAbilityEffects);
    }
  }
  if (nativeSource) {
    state.cardResources = structuredClone(nativeSource.cardResources);
    state.characteristicAfterActionPassiveHistory = structuredClone(nativeSource.characteristicAfterActionPassiveHistory);
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, sourceRef, candidatesBySide, nativeEffectSourceRef: nativeSource ? output + 'source/checkpoint-r2.json' : null };
}
async function registerScene(context, id, scene) {
  const runtime = runtimeFor(context, scene.state);
  const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const manifest = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef, snapshotRef: manifest.source.snapshotRef,
      sourceRevisionRef: manifest.source.sourceRevisionRef, referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    const { state, ...scope } = scene;
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
      scenario: { ...scope, budget: 2000, fullRosterSpend: false, fullMatch: false,
        phaseAndPositionsDeclared: true, frozenBoardPreserved: true, modelCalls: 0 } }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const authority = await read(output + id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, structuredClone(authority.state));
    assert.deepEqual(runtime.descriptor, await read(output + id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { id, context, authority, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });return current;
}
async function invoke(branch, credentials, key, select, parameters, kind = 'parameterized', actingSideKey = null) {
  const current = await checkpoint(branch);
  const side = actingSideKey || current.envelope.state.activeSideKey;
  const result = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[side], operationKey: key,
    select, parameters, kind });
  await checkpoint(branch); return result;
}
async function settleAttack(branch, credentials, prefix, use) {
  for (let step = 0; step < 32; step++) {
    const current = await checkpoint(branch);const state = current.envelope.state;
    const pending = state.pendingOfficialAttackTargetReaction || state.pendingOfficialMeleePoolChoice
      || state.pendingOfficialRangedPrecisionChoice || state.pendingAction || state.pendingCurrentProductRangedCasualtyChoice;
    if (!pending) return current;
    const menu = branch.runtime.enumerate(state);
    if (state.pendingOfficialReactionWindow) {
      const enabled = use && state.activeSideKey === 'player2' && state.pendingOfficialReactionWindow.triggerKind === 'attack_target_selected';
      const domain = menu.parameterDomains.find(row => enabled
        ? row.actionType === 'resolve_reaction_family_ability' && row.sourceDomain.abilityName === 'Prophetic Vision'
        : row.actionType === 'pass_reaction_family_window');
      assert.ok(domain);
      const parameters = enabled ? { paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.const } : {};
      await invoke(branch, credentials, prefix + '-r' + current.stateRevision, row => row.domainId === domain.domainId, () => parameters);
    } else if (menu.parameterDomains.length) {
      const domain = menu.parameterDomains[0];const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
      const field = schema.required[0], spec = schema[field] || schema.properties?.[field];
      const value = spec.items ? [] : spec.enum[0];
      await invoke(branch, credentials, prefix + '-r' + current.stateRevision, row => row.domainId === domain.domainId, () => ({ [field]: value }));
    } else {
      assert.equal(menu.candidates.length, 1);
      await invoke(branch, credentials, prefix + '-r' + current.stateRevision, () => true, null, 'finite');
    }
  }
  assert.fail('bounded attack continuation did not settle');
}
async function replay(branch) {
  await branch.native.restoreDependencies(roomId(branch.id), branch.authority);
  const before = await branch.native.store.loadRoom(roomId(branch.id));
  const bundle = await branch.native.store.loadReplayBundle(roomId(branch.id));
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  for (let revision = 0; revision <= before.stateRevision; revision++) {
    const expected = (await read(output + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
    const result = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
    assert.equal(result.ok, true, JSON.stringify(result));assert.deepEqual(result.envelope, expected);
  }
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
  return { id: branch.id, receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true };
}


await fs.mkdir(directory, { recursive: true });
if (process.argv.includes('--qualify-hidden-policy')) {
  const prepared = await runProductBoundaryCheck({ directory: path.join(directory, 'policy-composition'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'source/checkpoint-r2.json',
    contractVersion: 'T28-W3-07-current-hidden-model-targeting-and-evade-policy-v1',
  }, steps: [{ name: 'compile', repairRef, openProduct, check: async product => {
    const source = await product.branch('source');
    try {
      const current = await source.native.store.loadRoom(roomId('source'));
      assert.equal(current.stateRevision, 2);assert.equal(hidden(actor(current.envelope.state)), true);
      const compiled = [];
      for (const id of ids.filter(id => id !== 'source')) {
        const scene = await makeScene(source.context, id, current.envelope.state);
        const runtime = runtimeFor(source.context, scene.state);
        assert.equal(runtime.descriptor.runtimeVersion, '3.49.0');
        assert.equal(scene.state.officialCharacteristicConsumerPolicy.version, '1.2.0');
        assert.equal(runtime.query(scene.state, { queryKind: 'characteristic_status_projection', pieceId: 'zeratul2' })
          .result.eligibleEvadeAgainstAllAttacks, true);
        await registerScene(source.context, id, scene);compiled.push({ id, runtimeVersion: '3.49.0', policyVersion: '1.2.0' });
      }
      assert.deepEqual(await source.native.store.loadRoom(roomId('source')), current);
      const saved = await save('policy-composition.json', { compiled, originalNativeSourceRetained: true,
        excludedDiagnostic: 'ranged-use', diagnosticReason: 'old3.48 omitted HIDDEN per-model range and Evade eligibility',
        originalVerificationCountersRetained: true, addedNativeTransitions: 0, modelCalls: 0 });
      return { evidenceRef: saved, checkpointRef: saved };
    } finally { source.close(); }
  } }] });
  console.log(JSON.stringify({ gate: 'policy-composition', status: prepared.status, failures: prepared.failures.length }));
  if (prepared.status !== 'passed') throw Error('HIDDEN_POLICY_QUALIFICATION_FAILED');
}
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'zeratul-sentenced-to-death/source/authority.json',
  contractVersion: 'T28-W3-07-prophetic-vision-locked-evade-target-reaction-v1',
}, steps: [
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const scene = await makeScene(context, 'source');const runtime = runtimeFor(context, scene.state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.48.0');
    const route = scene.state.officialReactionFamilySourceBundle.routes.find(row => row.definitionId === visionId);
    assert.equal(route.evadeThreshold, 4);assert.equal(route.evadeUnmodifiable, true);
    assert.throws(() => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: scene.state,
      definitionIds: scene.state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeRanged: true, includeMelee: true,
      includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true }), /FIXED_EVADE_TARGET_REACTION_CONSUMER_REQUIRED/);
    await registerScene(context, 'source', scene);
    const ref = await save('compile.json', { source: route, budget: 2000, modelCalls: 0, fullRosterSpend: false, phaseAndSceneDeclared: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const branch = await product.branch('source');
    try {
      const credentials = await branch.native.create(roomId('source'), branch.authority);
      await invoke(branch, credentials, 'move', row => row.actionType === 'move' && row.pieceId === 'zeratul2',
        () => ({ leadingModelId: 'zeratul2-model-1', path: [{ xMilliInches: 34000, yMilliInches: 12000 }], placements: [] }), 'parameterized','player2');
      await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation' && row.pieceId === 'zeratul2', () => ({}), 'parameterized','player2');
      const final = await checkpoint(branch);assert.equal(hidden(actor(final.envelope.state)), true);assert.equal(final.stateRevision, 2);
      for (const id of ids.filter(id => id !== 'source')) await registerScene(branch.context, id, await makeScene(branch.context, id, final.envelope.state));
      const ref = await save('consume.json', { nativeHiddenSourceRef: output + 'source/checkpoint-r2.json', declaredLaterPhases: true, modelCalls: 0 });
      return { evidenceRef: ref, checkpointRef: ref };
    } finally { branch.close(); }
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids.filter(id => id !== 'source')) {
      const prior = await read(output + id + '/result.json').catch(error => { if (error.code === 'ENOENT') return null;throw error; });
      if (prior) { cases.push(prior);continue; }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        await checkpoint(branch);
        const initial = (await read(output + id + '/checkpoint-r0.json')).envelope.state;
        const attacker = sceneKind(id) === 'melee-instant' ? 'zeratul1' : 'watchers1';
        const weapon = id.startsWith('ranged') ? 'Glaive Cannon' : sceneKind(id) === 'melee-instant' ? 'Master Warp Blade' : 'Strike';
        const domain = branch.runtime.enumerate(initial).parameterDomains.find(row => row.pieceId === attacker && row.weaponName === weapon);
        assert.ok(domain);
        const parameters = id.startsWith('ranged') ? { targetUnitId: 'zeratul2' } : { closeRanksMode: 'decline',
          allocations: [{ targetUnitId: 'zeratul2', dice: 4 }], ...(sceneKind(id) === 'melee-instant' ? { surgeTargetUnitId: 'zeratul2' } : {}) };
        await invoke(branch, credentials, 'attack', row => row.domainId === domain.domainId, () => parameters, 'parameterized','player1');
        await settleAttack(branch, credentials, 'attack', sceneKind(id) !== 'ranged-pass' && sceneKind(id) !== 'melee-instant');
        await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation' && row.pieceId === attacker, () => ({}), 'parameterized','player1');
        if (sceneKind(id) === 'ranged-use') {
          const opponentState = (await checkpoint(branch)).envelope.state;
          const opponentShot = branch.runtime.enumerate(opponentState).parameterDomains.find(row => row.pieceId === 'stalker2' && row.weaponName === 'Particle Disruptors');
          assert.ok(opponentShot, 'actual legal opponent activation required between attacks');
          await invoke(branch, credentials, 'opponent-attack', row => row.domainId === opponentShot.domainId,
            () => ({ targetUnitId: 'zeratul1' }), 'parameterized','player2');
          await settleAttack(branch, credentials, 'opponent-attack', false);
          await invoke(branch, credentials, 'opponent-finish', row => row.actionType === 'finish_activation' && row.pieceId === 'stalker2', () => ({}), 'parameterized','player2');
          const second = (await checkpoint(branch)).envelope.state;
          const shot = branch.runtime.enumerate(second).parameterDomains.find(row => row.pieceId === 'watchers3' && row.weaponName === 'Glaive Cannon');
          assert.ok(shot);
          await invoke(branch, credentials, 'second-attack', row => row.domainId === shot.domainId, () => ({ targetUnitId: 'zeratul2' }), 'parameterized','player1');
          await settleAttack(branch, credentials, 'second-attack', true);
          await invoke(branch, credentials, 'second-finish', row => row.actionType === 'finish_activation' && row.pieceId === 'watchers3', () => ({}), 'parameterized','player1');
        }
        const final = await checkpoint(branch);const state = final.envelope.state;
        assert.equal(state.pendingOfficialAttackTargetReaction, undefined);
        const allAttackEvents = state.log.flatMap(row => row.events || []).filter(row => ['ranged_attack','close_combat_attack'].includes(row.type));
        const events = allAttackEvents.filter(row => row.targetId === 'zeratul2');
        const expectedUses = sceneKind(id) === 'ranged-use' ? 2 : sceneKind(id) === 'melee-use' ? 1 : 0;
        const resolutions = (state.officialReactionResolutionHistory || []).filter(row => row.effects.some(effect => effect.definitionId === visionId));
        assert.equal(resolutions.length, expectedUses);assert.ok(resolutions.every(row => row.consumedByHost === true));
        assert.equal(events.length, sceneKind(id) === 'ranged-use' ? 2 : 1);
        for (const event of events) {
          const threshold = event.type === 'ranged_attack' ? event.stages.evade.effectiveThreshold : event.stages.evadeThreshold;
          assert.equal(threshold, sceneKind(id) === 'ranged-pass' ? 6 : sceneKind(id) === 'melee-instant' ? 5 : 4);
          assert.equal(event.type === 'ranged_attack' ? event.stages.evade.eligible : event.stages.evadeEligible, true);
          if (event.type === 'ranged_attack') {
            assert.equal(event.stages.hit.dice, 3, 'only the physical model Within4 contributes against HIDDEN');
            assert.equal(event.stages.effects.antiEvadeApplied, sceneKind(id) === 'ranged-pass');
          }
        }
        const saved = { id, revision: final.stateRevision, expectedUses, observedResolutions: resolutions, events, allAttackEvents,
          originalActorFinished: true, modelCalls: 0, sourceHiddenRef: output + 'source/checkpoint-r2.json' };
        await save(id + '/result.json', saved);cases.push(saved);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', cases);return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) { const branch = await product.branch(id);try { cases.push(await replay(branch)); } finally { branch.close(); } }
    const ref = await save('cold-recovery.json', cases);return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ gate: 'verification', status: result.status,
  failures: result.failures.map(row => ({ step: row.step, kind: row.kind, message: row.message.slice(0,1500) })) }));
if (result.status !== 'passed') process.exitCode = 1;


if (process.exitCode !== 1 && process.argv.includes('--facts-and-legacy')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'facts-and-legacy'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'successor.json',
    contractVersion: 'T28-W3-07-hidden-model-targeting-fixed-evade-facts-and-prior-target-effects-v1',
  }, steps: [
    { name: 'consume', repairRef, openProduct, check: async product => {
      const branch = await product.branch('ranged-use-hidden-consumers');
      try {
        const aggregate = await branch.native.store.loadRoom(roomId(branch.id));
        const initial = (await read(output + branch.id + '/checkpoint-r0.json')).envelope.state;
        const far = structuredClone(initial);
        for (const model of actor(far,'watchers1').models) model.xInches += 3;
        assert.throws(() => branch.runtime.query(far, { queryKind: 'ranged_attack_preview', pieceId: 'watchers1',
          weaponName: 'Glaive Cannon', parameters: { targetUnitId: 'zeratul2' } }), /CHARACTERISTIC_PRECISION_QUERY_DOMAIN_UNAVAILABLE/);
        assert.equal(branch.runtime.enumerate(far).parameterDomains.some(row => row.pieceId === 'watchers1' && row.weaponName === 'Glaive Cannon'), false);
        const visible = structuredClone(far);
        const removed = new Set(actor(visible).statuses.filter(row => row.statusName === 'hidden').map(row => row.statusEffectHash));
        actor(visible).statuses = actor(visible).statuses.filter(row => row.statusName !== 'hidden');
        visible.board.effectMarkers = visible.board.effectMarkers.filter(row => !removed.has(row.statusEffectHash));
        const ordinary = branch.runtime.query(visible, { queryKind: 'ranged_attack_preview', pieceId: 'watchers1',
          weaponName: 'Glaive Cannon', parameters: { targetUnitId: 'zeratul2' } });
        assert.ok(ordinary.result.action);
        const pending = (await read(output + branch.id + '/checkpoint-r2.json')).envelope.state;
        const reaction = branch.runtime.enumerate(pending).parameterDomains.find(row => row.actionType === 'resolve_reaction_family_ability');
        assert.ok(reaction);
        const payment = reaction.sourceDomain.parameterSchema.paymentCardInstanceIds.const;
        const clean = branch.runtime.instantiate(pending, reaction, { paymentCardInstanceIds: payment });
        const extraFact = branch.runtime.instantiate(pending, reaction, { paymentCardInstanceIds: payment, evadeThreshold: 2 });
        assert.deepEqual(extraFact, clean, 'caller facts cannot change the source-compiled reaction');
        const final = await read(output + branch.id + '/result.json');
        assert.equal(final.observedResolutions.length, 2);
        assert.notEqual(final.observedResolutions[0].activationId, final.observedResolutions[1].activationId);
        assert.ok(final.observedResolutions.every(row => row.effects.every(effect => effect.targetPieceId === 'zeratul2'
          && effect.evadeThreshold === 4 && effect.evadeUnmodifiable === true)));
        assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), aggregate);
        const saved = await save('facts-control.json', { hiddenAllModelsBeyondFourRejected: true, ordinaryFarTargetRetained: true,
          modelCannotSetFixedThreshold: true, repeatableAcrossDistinctActivationsNative: true,
          originalRoomUnchanged: true, addedNativeTransitions: 0, modelCalls: 0 });
        return { evidenceRef: saved, checkpointRef: saved };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', repairRef, openProduct: async () => ({ close() {} }), check: async () => {
      const cases = await read(output + 'legacy-progress.json').catch(error => { if (error.code === 'ENOENT') return [];throw error; });
      for (const target of [
        { folder: 'immortal-reaction-composition', id: 'barrier', room: 'wave2-immortal-reaction-composition-barrier',
          release: 'wave3-u83-c84-r50-immortal-reaction-composition-barrier-v1', options: { includeRanged: true,
            includeTargetReactions: true, includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true } },
        { folder: 'template-target-reaction', id: 'main-first', room: 'wave3-template-target-reaction-main-first',
          release: 'wave3-u83-c84-r50-template-target-reaction-main-first-v1', options: { includeRanged: true, includeTemplateAttacks: true,
            includeTemplateBatchOrder: true, includeTargetReactions: true, includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true } },
        { folder: 'melee-target-reaction', id: 'first', room: 'wave3-melee-target-reaction-first',
          release: 'wave3-u83-c84-r50-melee-target-reaction-first-v1', options: { includeMelee: true, includeArmourReactions: true, includeTargetReactions: true } },
      ]) {
        if (cases.some(row => row.roomId === target.room)) continue;
        const product = registry(path.join(root,parent,target.folder));
        try {
          const context = await product.resolver.resolve({ releaseId: target.release, purpose: 'ability_component' });
          const base = parent + target.folder + '/' + target.id + '/';
          const authority = await read(base + 'authority.json');
          const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: structuredClone(authority.state),
            definitionIds: authority.state.officialCharacteristicStatusFamilySourceBundle?.definitionIds || [], ...target.options });
          assert.deepEqual(runtime.descriptor, await read(base + 'runtime.json'));
          const native = openWave3EngineeringRoomV1({ directory: path.join(root,base), filename: 'room.sqlite',
            rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context,runtime }) });
          try {
            await native.restoreDependencies(target.room,authority);
            const aggregate = await native.store.loadRoom(target.room);const bundle = await native.store.loadReplayBundle(target.room);
            const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
            const files = (await fs.readdir(path.join(root,base))).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
            assert.ok(files.length);
            for (const file of files) {
              const expected = (await read(base+file)).envelope;
              const actual = native.engine.replay({ initialEnvelope: bundle.initialEnvelope,journal: receipts.slice(0,expected.stateRevision) });
              assert.equal(actual.ok,true,JSON.stringify(actual));assert.deepEqual(actual.envelope,expected);
            }
            assert.deepEqual(await native.store.loadRoom(target.room),aggregate);
            cases.push({ roomId: target.room,version: runtime.descriptor.runtimeVersion,receipts: receipts.length,
              checkpoints: files.length,allEnvelopesExact: true,originalRoomUnchanged: true });
            await save('legacy-progress.json',cases);
          } finally { native.close(); }
        } finally { product.close(); }
      }
      const saved = await save('legacy-control.json',cases);return { evidenceRef: saved,checkpointRef: saved };
    } },
  ] });
  console.log(JSON.stringify({ gate: 'facts-and-legacy',status: control.status,
    failures: control.failures.map(row=>({step:row.step,kind:row.kind,message:row.message.slice(0,1500)})) }));
  if (control.status !== 'passed') process.exitCode=1;
}
