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
import { openOfficialSelectedRosterAfterActionWindowV1 }
  from '../packages/product-composition/official-selected-roster-ability-runtime-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'void-seeker-anakh-hidden/';
const directory = path.join(root, output);
const anakhId = 'card:void_seeker/anakh-su-n-any@1';
const passiveId = 'unit:zeratul/one-with-the-shadows-any-phase@1';
const strikeId = 'unit:zeratul/shadow-strike-combat-phase@1';
const bladeId = 'unit:zeratul/master-warp-blade-combat-phase@1';
const mightId = 'card:nerazim/might-of-the-nerazim-any@1';
const initialIds = ['move-use', 'move-pass', 'seed'];
const allIds = [...initialIds, 'combat-current'];
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-void-seeker-anakh-' + id;
const releaseId = id => 'wave3-void-seeker-anakh-' + id + '-v1';
const actorId = id => id.startsWith('move') ? 'stalker1' : 'zeratul1';
const piece = (state, id) => state.pieces.find(row => row.id === id);
const hidden = row => row.statuses.some(status => status.statusName === 'hidden' || status === 'hidden');
const anakhStatuses = row => row.statuses.filter(status => status.sourceDefinitionId === anakhId);
const sourceSchema = domain => domain.sourceDomain?.parameterSchema || domain.parameterSchema;
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
  definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeMelee: true, includeHits: true });

async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry();
  const manifest = await read('content/source-releases/wave3-20261116-deep-tunnel-geometry-release-v2.json');
  product.resolver.register(manifest);
  return { ...product, context: await product.resolver.resolve({ releaseId: manifest.releaseId, purpose: 'area_ability_component' }) };
}
async function makeScene(context, id) {
  const prior = (await read(parent + 'zeratul-after-action-hidden/move/checkpoint-r0.json')).envelope.state;
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
      tacticalCardRecordKeys: ['tactical_cards:void_seeker', 'tactical_cards:robotics_facility', 'tactical_cards:gateway'],
      units: [{ unitInstanceId: 'zeratul1', recordKey: 'army_units:zeratul', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'stalker1', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
      tacticalCardRecordKeys: ['tactical_cards:robotics_facility'],
      units: [{ unitInstanceId: 'watchers2', recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'stalker2', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] },
  };
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide, canonicalResourceTypes: true,
    characteristicDefinitionIds: [anakhId, passiveId, strikeId], meleeWeaponDefinitionIds: [bladeId],
    reactionDefinitionIds: [mightId], includeMelee: true, includeCharacteristicConsumers: true,
    includeActionPerformedStatusLifecycle: true,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialStatusStayInPlayDataBundle'];
  const state = { ...Object.fromEntries(fields.map(key => [key, structuredClone(prior[key])])), ...roster.state,
    round: 1, phase: 'movement', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  const positions = { [actorId(id)]: [43, 12], stalker2: [8, 26] };
  for (const unit of state.pieces) {
    unit.isOnField = Object.hasOwn(positions, unit.id); unit.isInReserves = !unit.isOnField;
    if (!unit.isOnField) continue;
    assert.equal(unit.models.length, 1, 'single-model position fixture required');
    Object.assign(unit.models[0], { isOnField: true, xInches: positions[unit.id][0], yInches: positions[unit.id][1] });
  }
  return refreshOfficialReleaseRosterDerivedStateV2({ context, state });
}
async function registerScene(context, id, state, ancestry = null) {
  const runtime = runtimeFor(context, state);
  const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const manifest = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset,
      snapshot: context.snapshot, sourceRevision: await read(manifest.source.sourceRevisionRef),
      datasetRef: manifest.source.datasetRef, snapshotRef: manifest.source.snapshotRef, sourceRevisionRef: manifest.source.sourceRevisionRef,
      referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const current = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: current, state, scenario: {
      budget: 2000, fullRosterSpend: false, fullMatch: false, phaseAndPositionsDeclared: true,
      nativePhaseTransitions: 0, realNativeStatusAncestry: ancestry, modelCalls: 0 } }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const authority = await read(output + id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, structuredClone(authority.state));
    assert.deepEqual(runtime.descriptor, await read(output + id + '/runtime.json'));
    const folder = path.join(directory, id);
    const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { id, folder, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current.envelope;
}
async function invoke(branch, credentials, key, select, choose, kind = 'parameterized') {
  const beforeRef = branch.id + '/' + key + '-before.json';
  let envelope;
  try { envelope = (await read(output + beforeRef)).envelope; }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    envelope = await checkpoint(branch);
    await save(beforeRef, { envelope });
  }
  const menu = branch.runtime.enumerate(envelope.state);
  const domain = (kind === 'finite' ? menu.candidates : menu.parameterDomains).find(select);
  assert(domain, 'actual semantic choice missing for ' + key);
  const parameters = kind === 'finite' ? null : choose(domain, envelope.state);
  const prior = await branch.native.store.loadRoom(roomId(branch.id));
  const prepared = kind === 'finite' ? domain : branch.runtime.instantiate(envelope.state, domain, parameters).action;
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), prior);
  const result = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[envelope.state.activeSideKey],
    operationKey: key, select, parameters: () => parameters, kind });
  if (kind !== 'finite') assert.deepEqual(result.preview.core.action, prepared);
  const current = await checkpoint(branch);
  const revision = result.preview.core.expectedStateRevision + 1;
  return current.stateRevision === revision ? current : (await read(output + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
}
function poolParameters(domain) {
  const contract = sourceSchema(domain);
  return Object.fromEntries(contract.required.map(field => {
    const spec = contract[field] || contract.properties?.[field];
    if (spec.enum) return [field, spec.enum[0]];
    if (spec.items) return [field, []];
    throw Error('UNSUPPORTED_POOL_SEMANTIC:' + field);
  }));
}
async function settle(branch, credentials, kind) {
  for (let step = 0; step < 48; step++) {
    const current = await checkpoint(branch);
    const state = current.state;
    const pending = kind === 'hits' ? state.pendingOfficialAutomaticHits || state.pendingOfficialHitsPoolChoice
      : branch.runtime.meleeChoices.hasPending(state) || state.pendingAction;
    if (!pending) return current;
    const menu = branch.runtime.enumerate(state);
    const domain = menu.parameterDomains[0];
    if (domain) {
      await invoke(branch, credentials, kind + '-r' + current.stateRevision,
        row => row.domainId === domain.domainId, poolParameters);
    } else {
      assert.equal(menu.candidates.length, 1, 'unique finite attack continuation required');
      await invoke(branch, credentials, kind + '-r' + current.stateRevision, () => true, null, 'finite');
    }
  }
  assert.fail('finite saved attack pools did not settle');
}
async function resolveMight(branch, credentials, use) {
  let current;
  try { current = (await read(output + branch.id + '/might-before.json')).envelope; }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    current = await checkpoint(branch);
  }
  assert.equal(current.state.pendingOfficialReactionWindow?.triggerKind, 'hidden_lost');
  await invoke(branch, credentials, 'might', row => row.actionType === (use
    ? 'resolve_reaction_family_ability' : 'pass_reaction_family_window'), () => ({}));
  for (let step = 0; step < 2; step++) {
    const after = await checkpoint(branch);
    if (!after.state.pendingOfficialReactionWindow) {
      const projection = branch.runtime.query(after.state, { queryKind: 'characteristic_status_projection',
        pieceId: actorId(branch.id), context: { weaponKind: 'close_combat' } });
      assert.equal(projection.result.speedModifier, use ? 2 : 0);
      assert.equal(projection.result.criticalHit, use ? 2 : 0);
      return after;
    }
    assert.equal(after.state.pendingOfficialReactionWindow.triggerHash,
      current.state.pendingOfficialReactionWindow.triggerHash);
    await invoke(branch, credentials, 'might-other-priority-r' + after.stateRevision,
      row => row.actionType === 'pass_reaction_family_window', () => ({}));
  }
  const after = await checkpoint(branch);
  assert.equal(after.state.pendingOfficialReactionWindow, undefined);
  return after;
}
async function makeCombat(product) {
  try { await read(output + 'combat/authority.json'); return; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const seed = await product.branch('seed');
  try {
    const source = await checkpoint(seed);
    assert.equal(source.state.activeSideKey, 'player2');
    assert.equal(anakhStatuses(piece(source.state, 'zeratul1')).length, 1);
    const state = structuredClone(source.state);
    state.phase = 'combat'; state.activeSideKey = 'player1';
    state.phaseFirstActorByRound['1:combat'] = { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player1' };
    const positions = { zeratul1: [[32, 12]], stalker1: [[45, 26]], stalker2: [[29.9, 12]],
      watchers2: [[33.993, 12.805], [33.993, 11.195], [32.874, 13.964], [32.874, 10.036]] };
    for (const unit of state.pieces) {
      unit.isOnField = true; unit.isInReserves = false;
      unit.activatedPhases = { movement: true, assault: true, combat: false };
      unit.models.forEach((model, i) => Object.assign(model, { isOnField: true,
        xInches: positions[unit.id][i][0], yInches: positions[unit.id][i][1] }));
    }
    await registerScene(seed.context, 'combat', refreshOfficialReleaseRosterDerivedStateV2({ context: seed.context, state }),
      output + 'seed/checkpoint-r' + source.stateRevision + '.json');
  } finally { seed.close(); }
}
async function makeCurrentCombat(product) {
  try { await read(output + 'combat-current/authority.json'); return; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const original = await product.branch('combat');
  try {
    const originRef = output + 'combat/checkpoint-r0.json';
    const state = structuredClone((await read(originRef)).envelope.state);
    const roster = await makeScene(original.context, 'seed');
    state.officialActionStatusLifecyclePolicy = structuredClone(roster.officialActionStatusLifecyclePolicy);
    const runtime = runtimeFor(original.context, state);
    assert.equal(runtime.descriptor.runtimeVersion, '3.67.0');
    assert.equal(runtime.hiddenLossReactions.descriptor.runtimeVersion, '1.2.0');
    const priorCounterexample = (await read(output + 'combat/after-fight-before-reaction.json')).envelope.state;
    const permanentHidden = piece(priorCounterexample, 'zeratul1').statuses.find(status => status.sourceDefinitionId === passiveId);
    assert(permanentHidden, 'actual previous passive status required');
    for (const otherHiddenRemains of [false, true]) {
      const before = structuredClone(state);
      if (otherHiddenRemains) piece(before, 'zeratul1').statuses.push(structuredClone(permanentHidden));
      const after = structuredClone(before);
      openOfficialSelectedRosterAfterActionWindowV1(after, 'player1', 'zeratul1', 'combat');
      assert.equal(after.actionPerformedStatusHistory.at(-1).hiddenStatusLost, !otherHiddenRemains);
      const observed = runtime.hiddenLossReactions.afterTransition(before, { state: after, events: [] },
        { actionType: 'fight', sideKey: 'player1', phase: 'combat', pieceId: 'zeratul1' });
      assert.equal(Boolean(observed.state.pendingOfficialReactionWindow), !otherHiddenRemains);
    }
    await save('current-policy-controls.json', { realRosterPolicy: true, runtimeVersion: '3.67.0',
      actualActionCompletionHook: true, expiryThenNewHiddenObserved: true,
      anotherExistingHiddenSourcePreventsFalseLoss: true, nativeTransitionsInHookControls: 0 });
    await registerScene(original.context, 'combat-current', state, originRef);
  } finally { original.close(); }
}
async function replay(branch, { baseRef = output, boundRoomId = roomId(branch.id) } = {}) {
  await branch.native.restoreDependencies(boundRoomId, branch.authority);
  const before = await branch.native.store.loadRoom(boundRoomId);
  const bundle = await branch.native.store.loadReplayBundle(boundRoomId);
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  for (let revision = 0; revision <= before.stateRevision; revision++) {
    const expected = (await read(baseRef + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
    const result = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
    assert.equal(result.ok, true, JSON.stringify(result)); assert.deepEqual(result.envelope, expected);
  }
  assert.deepEqual(await branch.native.store.loadRoom(boundRoomId), before);
  return { id: branch.id, receipts: receipts.length, checkpoints: before.stateRevision + 1, exact: true };
}
async function legacyControl(product) {
  const diagnostic = await product.branch('combat');
  const cases = [];
  try { cases.push({ ...await replay(diagnostic), scope: 'original_3.66_counterexample_preserved' }); }
  finally { diagnostic.close(); }
  const baseRef = parent + 'zeratul-after-action-hidden/';
  const legacy = registry(path.join(root, baseRef));
  try {
    for (const id of ['move', 'combat']) {
      const authority = await read(baseRef + id + '/authority.json');
      const context = await legacy.resolver.resolve({ releaseId: 'wave3-zeratul-after-action-' + id + '-v1',
        purpose: 'area_ability_component' });
      const runtime = runtimeFor(context, structuredClone(authority.state));
      assert.deepEqual(runtime.descriptor, await read(baseRef + id + '/runtime.json'));
      const native = openWave3EngineeringRoomV1({ directory: path.join(root, baseRef, id), filename: 'room.sqlite',
        rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
      try {
        cases.push({ ...await replay({ id, authority, native }, { baseRef,
          boundRoomId: 'wave2-zeratul-after-action-' + id }), scope: 'original_3.46_saved_native' });
      } finally { native.close(); }
    }
  } finally { legacy.close(); }
  return cases;
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: 'content/source-releases/wave3-20261116-deep-tunnel-geometry-release-v2.json',
  contractVersion: 'T28-W3-07-Anakh-action-expiry-and-Shadow-Strike-composition-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async product => {
    for (const id of initialIds) {
      const state = await makeScene(product.context, id);
      const runtime = runtimeFor(product.context, state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.66.0');
      const route = runtime.bundle.routes.find(row => row.definitionId === anakhId);
      assert.equal(route.expiresAt, 'action_performed');
      assert.equal(route.recordKey, 'tactical_cards:void_seeker');
      const missingPolicy = structuredClone(state); delete missingPolicy.officialActionStatusLifecyclePolicy;
      assert.throws(() => runtimeFor(product.context, missingPolicy), /VOID_SEEKER_HIDDEN_ACTION_LIFECYCLE_REQUIRED/);
      const wrongPhase = { ...state, phase: 'assault' };
      assert(!runtime.enumerate(wrongPhase).parameterDomains.some(row => row.abilityName === "Anakh Su'n"));
      await registerScene(product.context, id, state);
    }
    const ref = await save('read.json', { anakhId, sharedExpiry: 'action_performed', originalSource: true,
      missingConsumerRejected: true, wrongPhaseAbsent: true, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct, check: async product => {
    for (const id of initialIds) {
      const branch = await product.branch(id);
      try {
        await branch.native.create(roomId(id), branch.authority);
        const current = await checkpoint(branch);
        assert(branch.runtime.enumerate(current.state).parameterDomains.some(row => row.abilityName === "Anakh Su'n"));
      } finally { branch.close(); }
    }
    const ref = await save('compile.json', { nativeRooms: initialIds, realRosterAndRoom: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of initialIds) {
      try { cases.push(await read(output + id + '/consume-case.json')); continue; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        const afterAnakh = await invoke(branch, credentials, 'anakh', row => row.abilityName === "Anakh Su'n"
          && row.pieceId === actorId(id), () => ({ activeUnitId: actorId(id), paymentCardInstanceIds: [] }));
        assert.equal(anakhStatuses(piece(afterAnakh.state, actorId(id))).length, 1);
        assert.equal(hidden(piece(afterAnakh.state, actorId(id))), true);
        assert.equal(afterAnakh.state.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:void_seeker').readiness, 'exhausted');
        if (id === 'seed') {
          await invoke(branch, credentials, 'seed-finish', row => row.actionType === 'finish_activation'
            && row.pieceId === actorId(id), () => ({}));
          const finished = await checkpoint(branch);
          assert.equal(anakhStatuses(piece(finished.state, 'zeratul1')).length, 1);
          assert.equal(finished.state.characteristicAfterActionPassiveHistory, undefined);
        } else {
          await invoke(branch, credentials, 'move', row => row.actionType === 'move' && row.pieceId === actorId(id),
            (domain, state) => ({ leadingModelId: piece(state, actorId(id)).models[0].id,
              path: [{ xMilliInches: 45000, yMilliInches: 12000 }], placements: [] }));
          const afterMove = await checkpoint(branch);
          assert.equal(hidden(piece(afterMove.state, actorId(id))), false);
          const afterMight = await resolveMight(branch, credentials, id === 'move-use');
          assert.equal((afterMight.state.officialHiddenLossReactionHistory || []).length, 1);
        }
        const verified = { id, revision: (await checkpoint(branch)).stateRevision };
        await save(id + '/consume-case.json', verified);
        cases.push(verified);
      } finally { branch.close(); }
    }
    await makeCombat(product);
    await makeCurrentCombat(product);
    const branch = await product.branch('combat-current');
    try {
      const credentials = await branch.native.create(roomId(branch.id), branch.authority);
      await checkpoint(branch);
      await invoke(branch, credentials, 'shadow-strike', row => row.abilityName === 'Shadow Strike',
        domain => ({ activeUnitId: 'zeratul1', paymentCardInstanceIds: ['player1-tactical-2'],
          targetOrder: [...sourceSchema(domain).targetOrder.items.enum] }));
      let afterHits;
      try { afterHits = (await read(output + branch.id + '/after-hits.json')).envelope; }
      catch (error) {
        if (error.code !== 'ENOENT') throw error;
        afterHits = await settle(branch, credentials, 'hits');
      }
      assert.equal(anakhStatuses(piece(afterHits.state, 'zeratul1')).length, 1);
      assert.equal(afterHits.state.characteristicAfterActionPassiveHistory, undefined);
      const hitTargets = afterHits.state.log.flatMap(row => row.events || [])
        .filter(event => event.type === 'automatic_hits_damage' && event.sourceDefinitionId === strikeId)
        .map(event => event.targetId).sort();
      assert.deepEqual(hitTargets, ['stalker2', 'watchers2']);
      await save(branch.id + '/after-hits.json', { envelope: afterHits });
      await invoke(branch, credentials, 'blade', row => row.actionType === 'fight' && row.pieceId === 'zeratul1', domain => ({
        closeRanksMode: 'decline', allocations: [{ targetUnitId: 'watchers2', dice: 4 }],
        ...(sourceSchema(domain).required.includes('surgeTargetUnitId') ? { surgeTargetUnitId: 'watchers2' } : {}) }));
      let afterFight;
      try { afterFight = (await read(output + branch.id + '/after-fight-before-reaction.json')).envelope; }
      catch (error) {
        if (error.code !== 'ENOENT') throw error;
        afterFight = await settle(branch, credentials, 'melee');
      }
      assert.equal(anakhStatuses(piece(afterFight.state, 'zeratul1')).length, 0);
      assert.equal(afterFight.state.characteristicAfterActionPassiveHistory.length, 1);
      assert.equal(hidden(piece(afterFight.state, 'zeratul1')), true);
      await save(branch.id + '/after-fight-before-reaction.json', { envelope: afterFight });
      const afterMight = await resolveMight(branch, credentials, true);
      assert.equal(afterMight.state.officialHiddenLossReactionHistory.length, 1);
      cases.push({ id: branch.id, revision: afterMight.stateRevision, actualShadowHitsAndBlade: true,
        oldHiddenExpiredNewPassiveHiddenGained: true, actualMightOnObservedLoss: true });
    } finally { branch.close(); }
    const ref = await save('consume.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of allIds) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        if (id !== 'seed') await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation'
          && row.pieceId === actorId(id), () => ({}));
        const current = await checkpoint(branch);
        assert.equal(current.state.activeSideKey, 'player2');
        assert(branch.runtime.enumerate(current.state).parameterDomains.some(row => row.sideKey === 'player2'));
        cases.push({ id, revision: current.stateRevision, nextPlayerEnabled: true });
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of allIds) {
      const branch = await product.branch(id);
      try { cases.push(await replay(branch)); } finally { branch.close(); }
    }
    const legacy = await legacyControl(product);
    const ref = await save('cold-recovery.json', { cases, legacy, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));

// The new policy also changes fresh Roster construction. Verify that producer
// independently, retaining the earlier 3.66 Rooms as saved compatibility data.
const producerIds = ['move-use-current', 'move-pass-current', 'seed-current'];
const producer = await runProductBoundaryCheck({ directory: path.join(directory, 'current-producer-verification'), identity: {
  factoryModule: 'packages/product-composition/official-release-roster-state-v2.mjs',
  factoryExport: 'createOfficialReleaseRosterStateV2', sourceRef: output + 'repair-transient-hidden-loss.json',
  contractVersion: 'T28-W3-07-Anakh-fresh-producer-lifecycle1.2-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async product => {
    for (const id of producerIds) {
      const state = await makeScene(product.context, id);
      assert.equal(state.officialActionStatusLifecyclePolicy.version, '1.2.0');
      assert.equal(runtimeFor(product.context, state).descriptor.runtimeVersion, '3.67.0');
      await registerScene(product.context, id, state);
    }
    const ref = await save('current-producer-read.json', { producerIds, actualRosterLifecycleVersion: '1.2.0', modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct, check: async product => {
    for (const id of producerIds) {
      const branch = await product.branch(id);
      try { await branch.native.create(roomId(id), branch.authority); await checkpoint(branch); }
      finally { branch.close(); }
    }
    const ref = await save('current-producer-compile.json', { nativeRooms: producerIds });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of producerIds) {
      try { cases.push(await read(output + id + '/consume-case.json')); continue; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        const afterAnakh = await invoke(branch, credentials, 'anakh', row => row.abilityName === "Anakh Su'n"
          && row.pieceId === actorId(id), () => ({ activeUnitId: actorId(id), paymentCardInstanceIds: [] }));
        assert.equal(anakhStatuses(piece(afterAnakh.state, actorId(id))).length, 1);
        assert.equal(afterAnakh.state.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:void_seeker').readiness, 'exhausted');
        if (id === 'seed-current') {
          await invoke(branch, credentials, 'seed-finish', row => row.actionType === 'finish_activation'
            && row.pieceId === actorId(id), () => ({}));
          const current = await checkpoint(branch);
          assert.equal(anakhStatuses(piece(current.state, actorId(id))).length, 1);
          assert.equal(current.state.actionPerformedStatusHistory, undefined);
        } else {
          await invoke(branch, credentials, 'move', row => row.actionType === 'move' && row.pieceId === actorId(id),
            (domain, state) => ({ leadingModelId: piece(state, actorId(id)).models[0].id,
              path: [{ xMilliInches: 45000, yMilliInches: 12000 }], placements: [] }));
          const afterMove = await checkpoint(branch);
          assert.equal(hidden(piece(afterMove.state, actorId(id))), false);
          assert.equal(afterMove.state.actionPerformedStatusHistory.at(-1).hiddenStatusLost, true);
          const afterMight = await resolveMight(branch, credentials, id === 'move-use-current');
          assert.equal(afterMight.state.officialHiddenLossReactionHistory.length, 1);
        }
        const verified = { id, revision: (await checkpoint(branch)).stateRevision, actualCurrentProducerConsumed: true };
        await save(id + '/consume-case.json', verified); cases.push(verified);
      } finally { branch.close(); }
    }
    const ref = await save('current-producer-consume.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of producerIds) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        if (id !== 'seed-current') await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation'
          && row.pieceId === actorId(id), () => ({}));
        const current = await checkpoint(branch);
        assert.equal(current.state.activeSideKey, 'player2');
        assert(branch.runtime.enumerate(current.state).parameterDomains.some(row => row.sideKey === 'player2'));
        cases.push({ id, revision: current.stateRevision, nextPlayerEnabled: true });
      } finally { branch.close(); }
    }
    const ref = await save('current-producer-successor.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of producerIds) {
      const branch = await product.branch(id);
      try { cases.push(await replay(branch)); } finally { branch.close(); }
    }
    const ref = await save('current-producer-cold-recovery.json', { cases, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ currentProducer: producer.status, passed: Object.keys(producer.passed), failures: producer.failures }));
