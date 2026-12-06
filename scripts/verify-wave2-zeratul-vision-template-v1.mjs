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
const output = parent + 'zeratul-vision-template/';
const directory = path.join(root, output);
const ids = ['main-first', 'collateral-first', 'hidden-collateral'];
const visionId = 'unit:zeratul/prophetic-vision-any-phase@1';
const hiddenSourceRef = parent + 'zeratul-prophetic-vision/source/checkpoint-r2.json';
const tankSourceRef = parent + 'tank-mode/heal-native-r1-checkpoint.json';
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-zeratul-vision-template-' + id;
const releaseId = id => 'wave3-zeratul-vision-template-' + id + '-v1';
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'zeratul-prophetic-vision'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-zeratul-vision-source-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
function runtimeFor(context, state) {
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
    definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds,
    includeRanged: true, includeTemplateAttacks: true, includeTemplateBatchOrder: true,
    includeTargetReactions: true, includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true });
}
function parametersFor(id) {
  const collateral = id === 'hidden-collateral';
  return { primaryTargetUnitId: collateral ? 'stalker2' : 'zeratul2',
    primaryTargetModelId: (collateral ? 'stalker2' : 'zeratul2') + '-model-1',
    batchOrderUnitIds: id === 'main-first' ? ['zeratul2', 'stalker2'] : ['stalker2', 'zeratul2'] };
}
async function sceneFor(context, id) {
  const hiddenSource = (await read(hiddenSourceRef)).envelope.state;
  const tankSource = (await read(tankSourceRef)).envelope.state;
  const tankBase = (await read(parent + 'tank-template-attack/authority.json')).state;
  const candidatesBySide = structuredClone((await read(parent + 'tank-spatial/compile.json')).candidatesBySide);
  candidatesBySide.player1.scaleId = 'Standard';
  candidatesBySide.player1.mineralBudget = 2000;
  candidatesBySide.player2 = { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
    factionRecordKey: 'tactical_cards:nerazim',
    tacticalCardRecordKeys: ['tactical_cards:robotics_facility', 'tactical_cards:gateway'], units: [
      { unitInstanceId: 'zeratul2', recordKey: 'army_units:zeratul', compositionKind: 'small', upgrades: [] },
      { unitInstanceId: 'stalker2', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] };
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: ['unit:siege_tank/mode-transformation-movement-phase@1',
      'unit:zeratul/one-with-the-shadows-any-phase@1'], reactionDefinitionIds: [visionId],
    blastTemplateGeometryAsset: tankBase.officialBlastTemplateGeometryAsset,
    includeTemplateBatchOrder: true, templateBatchOrderPolicy: OFFICIAL_TEMPLATE_ADAPTIVE_BATCH_ORDER_POLICY_V13,
    canonicalResourceTypes: true, includeCharacteristicConsumers: true, includeHiddenRangedAndEvade: true });
  const frameFields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry',
    'officialStatusStayInPlayDataBundle'];
  let state = { ...Object.fromEntries(frameFields.filter(key => hiddenSource[key] !== undefined)
    .map(key => [key, structuredClone(hiddenSource[key])])), ...setup.state,
    phase: 'assault', round: 1, activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { '1:assault': { round: 1, phase: 'assault', chosenFirstActorSideKey: 'player1' } } };
  state.cardResources.player1 = structuredClone(tankSource.cardResources.player1);
  state.cardResources.player2 = structuredClone(hiddenSource.cardResources.player2);
  state.characteristicAfterActionPassiveHistory = structuredClone(hiddenSource.characteristicAfterActionPassiveHistory);
  state.board.tokens = [];
  state.board.effectMarkers = structuredClone(hiddenSource.board.effectMarkers);
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    const prior = piece.id === 'tank-1' ? tankSource.pieces.find(row => row.id === piece.id)
      : hiddenSource.pieces.find(row => row.id === piece.id);
    if (prior) piece.statuses = structuredClone(prior.statuses);
    piece.models.forEach((model, index) => {
      const position = piece.id === 'tank-1' ? [10, 10]
        : piece.id === 'zeratul2' ? [id === 'hidden-collateral' ? 21 : 16, 10]
        : piece.id === 'stalker2' ? [id === 'hidden-collateral' ? 18.5 : 19, 10]
        : [32 + index % 3 * 1.3, 25 + Math.floor(index / 3) * 1.3];
      Object.assign(model, { isOnField: true, xInches: position[0], yInches: position[1] });
    });
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, sourceRefs: [hiddenSourceRef, tankSourceRef],
    phaseAndPositionsDeclared: true, fullMatch: false, fullRosterSpend: false, budget: 2000, modelCalls: 0 };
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
    const { state, ...scenario } = scene;
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state, scenario }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const authority = await read(output + id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, authority.state);
    assert.deepEqual(runtime.descriptor, await read(output + id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { id, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function invoke(branch, credentials, key, select, parameters, kind = 'parameterized', actingSideKey = null) {
  const current = await checkpoint(branch);
  const side = actingSideKey || current.envelope.state.activeSideKey;
  await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[side], operationKey: key,
    select, parameters, kind });
  return checkpoint(branch);
}
async function settle(branch, credentials) {
  for (let index = 0; index < 32; index++) {
    const current = await checkpoint(branch); const state = current.envelope.state;
    if (!state.pendingOfficialAttackTargetReaction && !state.pendingOfficialBlastTemplateAttack
      && !state.pendingOfficialRangedPrecisionChoice && !state.pendingAction) return current;
    const menu = branch.runtime.enumerate(state);
    if (state.pendingOfficialReactionWindow) {
      const use = branch.id !== 'hidden-collateral' && state.activeSideKey === 'player2'
        && state.pendingOfficialReactionWindow.triggerKind === 'attack_target_selected';
      const domain = menu.parameterDomains.find(row => use
        ? row.actionType === 'resolve_reaction_family_ability' && row.sourceDomain.abilityName === 'Prophetic Vision'
        : row.actionType === 'pass_reaction_family_window');
      assert.ok(domain, 'expected reaction operation');
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, row => row.domainId === domain.domainId,
        () => use ? { paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.const } : {});
    } else if (menu.parameterDomains.length) {
      const domain = menu.parameterDomains[0]; const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
      const field = schema.required[0]; const spec = schema[field] || schema.properties?.[field];
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, row => row.domainId === domain.domainId,
        () => ({ [field]: spec.items ? [] : spec.enum[0] }));
    } else {
      const nextId = parametersFor(branch.id).batchOrderUnitIds.find(id =>
        !state.pendingOfficialBlastTemplateAttack?.completed.some(row => row.targetId === id));
      const candidate = menu.candidates.find(row => (row.sourceAction.attackAction?.targetId || row.sourceAction.targetId) === nextId) || menu.candidates[0];
      assert.ok(candidate, 'expected actual pending continuation');
      await invoke(branch, credentials, 'settle-r' + current.stateRevision,
        row => row.action.sourceActionHash === candidate.sourceActionHash, null, 'finite');
    }
  }
  assert.fail('bounded template continuation did not settle');
}

const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: hiddenSourceRef,
  contractVersion: 'T28-W3-07-Vision-template-primary-and-collateral-v1',
}, steps: [
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const cases = [];
    for (const id of ids) {
      const scene = await sceneFor(context, id); const runtime = runtimeFor(context, scene.state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.49.0');
      const parameters = parametersFor(id); const { batchOrderUnitIds, ...coverage } = parameters;
      const query = runtime.query(scene.state, { queryKind: 'blast_template_coverage', pieceId: 'tank-1',
        weaponName: 'Shock Cannon', ...coverage });
      assert.deepEqual(query.result.batches.map(row => row.unitId).sort(), ['stalker2', 'zeratul2']);
      if (id === 'hidden-collateral') assert.throws(() => runtime.query(scene.state, {
        queryKind: 'blast_template_coverage', pieceId: 'tank-1', weaponName: 'Shock Cannon',
        primaryTargetUnitId: 'zeratul2', primaryTargetModelId: 'zeratul2-model-1' }), /NO_VISIBLE_TARGET_IN_RANGE/);
      const domain = runtime.enumerate(scene.state).parameterDomains.find(row => row.actionType === 'blast_template_attack');
      assert.ok(domain);
      const action = runtime.instantiate(scene.state, domain, parameters).action;
      cases.push({ id, query, actionType: action.actionType, declaredBatchOrder: batchOrderUnitIds });
      await registerScene(context, id, scene);
    }
    const ref = await save('compile.json', { cases, sourceRefs: [hiddenSourceRef, tankSourceRef], modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        await checkpoint(branch);
        await invoke(branch, credentials, 'declare', row => row.actionType === 'blast_template_attack', () => parametersFor(id), 'parameterized', 'player1');
        const current = await checkpoint(branch);
        const ref = await save(id + '/consume.json', { revision: current.stateRevision,
          targetReaction: current.envelope.state.pendingOfficialAttackTargetReaction || null });
        cases.push(ref);
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const prior = await read(output + id + '/result.json').catch(error => { if (error.code === 'ENOENT') return null; throw error; });
      if (prior) { cases.push(prior); continue; }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        await settle(branch, credentials);
        await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation' && row.pieceId === 'tank-1',
          () => ({}), 'parameterized', 'player1');
        const current = await checkpoint(branch); const state = current.envelope.state;
        const events = state.log.flatMap(row => row.events || []).filter(row => row.type === 'ranged_attack');
        assert.deepEqual(events.map(row => row.targetId), parametersFor(id).batchOrderUnitIds);
        const heroEvent = events.find(row => row.targetId === 'zeratul2');
        const otherEvent = events.find(row => row.targetId === 'stalker2');
        assert.equal(heroEvent.stages.evade.eligible, true);
        assert.equal(heroEvent.stages.evade.effectiveThreshold, id === 'hidden-collateral' ? 5 : 4);
        assert.equal(otherEvent.stages.evade.eligible, false);
        const resolutions = (state.officialReactionResolutionHistory || []).filter(row => row.effects.some(effect => effect.definitionId === visionId));
        assert.equal(resolutions.length, id === 'hidden-collateral' ? 0 : 1);
        assert.ok(resolutions.every(row => row.consumedByHost));
        assert.equal(state.pendingOfficialAttackTargetReaction, undefined);
        assert.equal(state.pendingOfficialBlastTemplateAttack, undefined);
        assert.equal(state.activeSideKey, 'player2');
        const saved = { id, revision: current.stateRevision, events, resolutions, modelCalls: 0,
          fullMatch: false, declaredEngineeringScene: true };
        await save(id + '/result.json', saved); cases.push(saved);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        await branch.native.restoreDependencies(roomId(id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(id));
        const bundle = await branch.native.store.loadReplayBundle(roomId(id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (let revision = 0; revision <= before.stateRevision; revision++) {
          const expected = (await read(output + id + '/checkpoint-r' + revision + '.json')).envelope;
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
        cases.push({ id, receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ gate: 'Vision-template', status: result.status, failures: result.failures.length }));
