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
import { synchronizeOfficialEffectiveHitPointWoundsV1 }
  from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { OFFICIAL_FAQ_REACTION_POLICY_V13 } from '../packages/rule-atoms/official-faq-reaction-policy-v13.mjs';
import { createOfficialSupplyPoolDataBundleV1 } from '../packages/source-data/official-supply-pool-data-bundle-v1.mjs';
import { resolveOfficialRoundOneSupplyPoolV1 } from '../packages/rule-atoms/official-supply-pool-rules-kernel-v1.mjs';
import { projectOfficialDeploymentSupplyV1 } from '../packages/rule-atoms/official-deployment-supply-projection-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'displacement-special-movement/';
const directory = path.join(root, output);
const ids = ['blink', 'charge'];
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const roomId = id => 'wave2-displacement-special-' + id;
const releaseId = id => 'wave3-displacement-special-' + id + '-v1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice('--repair-ref='.length);
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: state, definitionIds: [pathId], includeMelee: true });

async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'displacement-movement'));
  try {
    return await product.resolver.resolve({ releaseId: 'wave3-displacement-movement-enemy-v1', purpose: 'area_ability_component' });
  } finally { product.close(); }
}
async function makeState(context, id) {
  const original = (await read(parent + 'displacement-movement/enemy/checkpoint-r0.json')).envelope.state;
  const unit = (unitInstanceId, recordKey) => ({ unitInstanceId, recordKey, compositionKind: 'small', upgrades: [] });
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((sideKey, index) => [sideKey, {
    sideKey, scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
    tacticalCardRecordKeys: id === 'blink' && sideKey === 'player1'
      ? ['tactical_cards:robotics_facility', 'tactical_cards:twilight_council'] : [],
    units: [unit('watchers' + (index + 1), 'army_units:nerazim_watchers__adept_'), unit('stalker' + (index + 1), 'army_units:stalker')],
  }]));
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [pathId], canonicalResourceTypes: true, includeMelee: true,
    includeActionPerformedStatusLifecycle: true, includePsionicTransfer: true, includePsionicDisplacement: true,
    ...(id === 'blink' ? { relocationDefinitionIds: ['unit:stalker/blink-movement-phase@1'],
      reactionDefinitionIds: ['card:twilight_council/veil-of-shadows-any@1'] } : {}) });
  let state = { ...structuredClone(original), ...setup.state, pieces: structuredClone(original.pieces),
    phase: id === 'charge' ? 'assault' : 'movement', activeSideKey: 'player1' };
  state.cardResources = Object.fromEntries(['player1', 'player2'].map(sideKey => [sideKey,
    setup.state.cardResources[sideKey].map(card => structuredClone(original.cardResources[sideKey]
      .find(prior => prior.cardInstanceId === card.cardInstanceId) || card))]));
  delete state.selectedRosterActivationWindow;
  state.phaseFirstActorByRound['1:' + state.phase] = { round: 1, phase: state.phase, chosenFirstActorSideKey: 'player1' };
  const actor = state.pieces.find(piece => piece.id === 'stalker1');
  if (id === 'blink') {
    state.officialFaqReactionPolicy = structuredClone(OFFICIAL_FAQ_REACTION_POLICY_V13);
    actor.damageMarker = 2;
    synchronizeOfficialEffectiveHitPointWoundsV1(state, actor, { includeUnmodifiedProfiles: true });
  } else {
    actor.models[0].xInches = 16.363;
    for (const model of state.pieces.find(piece => piece.id === 'watchers2').models) model.xInches += 3;
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide };
}
function selectedMove(state, id) {
  const actor = state.pieces.find(piece => piece.id === 'stalker1');
  const targetX = id === 'blink' ? 14000 : 14363;
  const token = state.board.tokens.find(row => row.tokenKind === 'shade');
  const leadingRadius = Math.round(actor.models[0].baseWidthInches * 1000) / 2;
  const tokenRadius = Math.round(token.baseDiameterInches * 1000) / 2;
  const tokenDisplacements = [{ tokenId: token.tokenId, coordinate: {
    xMilliInches: Math.ceil(targetX + leadingRadius + tokenRadius), yMilliInches: 10000 } }];
  const destination = { xMilliInches: targetX, yMilliInches: 10000, rotationDegrees: 0, elevation: 'ground', supportTerrainIds: [] };
  const parameters = id === 'blink' ? {
    leadingModelId: actor.models[0].id,
    paymentCardInstanceIds: [state.cardResources.player1.find(card => card.officialCardRecordKey === 'tactical_cards:robotics_facility').cardInstanceId],
    placements: [{ modelId: actor.models[0].id, ...destination }], tokenDisplacements,
  } : { outcome: 'success', path: [{ xMilliInches: targetX, yMilliInches: 10000,
    elevation: 'ground', supportTerrainIds: [] }], placements: [], tokenDisplacements };
  return { pieceId: actor.id, actionType: id === 'blink' ? 'resolve_relocation_ability' : 'resolve_charge', parameters };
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
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state: scene.state,
      scenario: { sourceRef: scene.sourceRef || parent + 'displacement-movement/enemy/checkpoint-r0.json', actualNativeSourceReused: true,
        budget: 2000, fullRosterSpend: false, fullMatch: false, declaredPhase: scene.state.phase,
        positionsDeclared: true, fullFrozenBoardPreserved: true,
        newTacticalCards: id === 'blink' ? ['Robotics Facility', 'Twilight Council'] : [],
        originalFactionExhaustionPreserved: true, audits: scene.audits } }));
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
    return { id, folder, authority, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function currentOrSaved(branch, revision) {
  try { return (await read(output + branch.id + '/checkpoint-r' + revision + '.json')).envelope.state; }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const current = await checkpoint(branch);
    assert.equal(current.stateRevision, revision);
    return current.envelope.state;
  }
}
async function commit(branch, credentials, operationKey, selected) {
  return branch.native.commit({ roomId: roomId(branch.id), credential: credentials.player1, operationKey,
    select: row => row.pieceId === selected.pieceId && row.actionType === selected.actionType, parameters: () => selected.parameters });
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: parent + 'displacement-movement/enemy/checkpoint-r0.json', contractVersion: 'T28-W3-07-displacement-blink-charge-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
    const original = (await read(parent + 'displacement-movement/enemy/checkpoint-r0.json')).envelope.state;
    assert.equal(original.pendingPsionicTransferEffects.length, 1);
    assert.equal(original.board.tokens.filter(row => row.tokenKind === 'shade').length, 1);
    assert.equal(original.cardResources.player1[0].readiness, 'exhausted');
    assert.ok(context.dataset.recordsByKey['tactical_cards:robotics_facility']);
    const ref = await save('read.json', { actualNativeSourceAndToken: true, originalExhaustionPresent: true, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    for (const id of ids) {
      try { await fs.access(path.join(directory, id, 'authority.json')); continue; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      const scene = await makeState(context, id);
      const runtime = runtimeFor(context, scene.state);
      const actionType = id === 'blink' ? 'resolve_relocation_ability' : 'charge';
      assert.ok(runtime.enumerate(scene.state).parameterDomains.some(row => row.pieceId === 'stalker1' && row.actionType === actionType));
      await registerScene(context, id, scene);
    }
    const ref = await save('compile.json', { factoryRostersAudited: true, originalTokenAndPaidStatePreserved: true, actualMovementDomains: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        const initial = await currentOrSaved(branch, 0);
        let beforeMovement = initial;
        if (id === 'charge') {
          const actor = initial.pieces.find(piece => piece.id === 'stalker1');
          const target = initial.pieces.find(piece => piece.id === 'watchers2');
          await commit(branch, credentials, 'declare-charge', { pieceId: actor.id, actionType: 'charge',
            parameters: { leadingModelId: actor.models[0].id, targets: [{ unitId: target.id, modelId: target.models[0].id }] } });
          beforeMovement = await currentOrSaved(branch, 1);
        }
        const selected = selectedMove(beforeMovement, id);
        const aggregate = await branch.native.store.loadRoom(roomId(id));
        const query = branch.runtime.query(beforeMovement, { queryKind: 'psionic_displacement_preview', ...selected });
        assert.equal(query.result.action.sourceRuntimeKind, 'psionic_displacement');
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), aggregate);
        const domain = branch.runtime.enumerate(beforeMovement).parameterDomains.find(row => row.pieceId === selected.pieceId && row.actionType === selected.actionType);
        const missing = structuredClone(selected.parameters);
        delete missing.tokenDisplacements;
        assert.throws(() => branch.runtime.instantiate(beforeMovement, domain, missing), /PSIONIC_DISPLACEMENT_PLACEMENTS_REQUIRED/);
        const applied = await commit(branch, credentials, 'movement', selected);
        assert.deepEqual(applied.preview.core.action, query.result.action);
        const after = await checkpoint(branch);
        assert.equal(after.stateRevision, id === 'blink' ? 1 : 2);
        const state = after.envelope.state;
        const priorToken = initial.board.tokens.find(row => row.tokenKind === 'shade');
        const token = state.board.tokens.find(row => row.tokenId === priorToken.tokenId);
        assert.equal(token.createdByPieceId, priorToken.createdByPieceId);
        assert.deepEqual(token.coordinate, { x: selected.parameters.tokenDisplacements[0].coordinate.xMilliInches / 1000, y: 10 });
        assert.equal(state.psionicShadeDisplacementHistory.length, 1);
        assert.deepEqual(state.pendingPsionicTransferEffects, initial.pendingPsionicTransferEffects);
        if (id === 'blink') {
          const card = state.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:robotics_facility');
          assert.equal(card.readiness, 'exhausted');
          assert.ok(state.pendingOfficialPostPlaceReaction);
          assert.equal(state.pendingOfficialReactionWindow.triggerKind, 'after_place');
        } else {
          assert.deepEqual(state.cardResources, initial.cardResources);
          assert.ok(state.pieces.find(piece => piece.id === 'stalker1').models[0].xInches < initial.pieces.find(piece => piece.id === 'stalker1').models[0].xInches);
        }
        assert.throws(() => branch.runtime.apply(state, query.result.action, {}), /PSIONIC_DISPLACEMENT_ACTION_STALE/);
        cases.push({ id, revision: after.stateRevision, queryEqualsNative: true, atomicTokenMovement: true,
          actualCoreKind: query.result.action.sourceAction.originalKind, contactGap: query.result.action.sourceAction.evidence[0].gapMilliInches,
          paymentCardExhausted: id === 'blink', nativeChargeDice: id === 'charge', tokenIdentityPreserved: true });
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        if (id === 'blink') {
          const state = await currentOrSaved(branch, 1);
          const reaction = branch.runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'resolve_reaction_family_ability');
          assert.ok(reaction);
          await branch.native.commit({ roomId: roomId(id), credential: credentials[state.activeSideKey], operationKey: 'heal',
            select: row => row.domainId === reaction.domainId, parameters: () => ({ paymentCardInstanceIds: [] }) });
          const afterHeal = await checkpoint(branch);
          assert.equal(afterHeal.envelope.state.pieces.find(piece => piece.id === 'stalker1').damageMarker, 0);
          // Resolve the original reaction owner before the ordinary activation resumes.
          for (let step = 0; step < 4; step++) {
            const current = await checkpoint(branch);
            if (!current.envelope.state.pendingOfficialReactionWindow) break;
            const menu = branch.runtime.enumerate(current.envelope.state);
            const pass = menu.parameterDomains.find(row => row.actionType === 'pass_reaction_family_window');
            assert.ok(pass);
            await branch.native.commit({ roomId: roomId(id), credential: credentials[current.envelope.state.activeSideKey],
              operationKey: 'reaction-pass-' + current.stateRevision, select: row => row.domainId === pass.domainId, parameters: () => ({}) });
          }
          const resumed = await checkpoint(branch);
          assert.equal(resumed.envelope.state.pendingOfficialReactionWindow, undefined);
          assert.equal(resumed.envelope.state.pendingOfficialPostPlaceReaction, undefined);
          assert.equal(resumed.envelope.state.activeSideKey, 'player1');
          const model = resumed.envelope.state.pieces.find(piece => piece.id === 'stalker1').models[0];
          await commit(branch, credentials, 'ordinary-move', { pieceId: 'stalker1', actionType: 'move', parameters: {
            leadingModelId: model.id, path: [{ xMilliInches: 14000, yMilliInches: 10500, elevation: 'ground', supportTerrainIds: [] }], placements: [] } });
          await checkpoint(branch);
        }
        await commit(branch, credentials, 'finish', { pieceId: 'stalker1', actionType: 'finish_activation', parameters: {} });
        const final = await checkpoint(branch);
        assert.equal(final.envelope.state.activeSideKey, 'player2');
        assert.equal(final.envelope.state.psionicShadeDisplacementHistory.length, 1);
        cases.push({ id, revision: final.stateRevision, nextSide: 'player2', originalActivationFinished: true });
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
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
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
        cases.push({ id, receipts: receipts.length, checkpoints: before.stateRevision + 1, exact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed),
  failures: result.failures.map(row => ({ step: row.step, kind: row.kind, message: row.message.slice(0, 1400) })) }));

async function remainingSpatialScene(context, id) {
  if (id === 'disengage') {
    const state = structuredClone((await read(output + 'charge/checkpoint-r3.json')).envelope.state);
    state.phase = 'movement';
    state.activeSideKey = 'player1';
    delete state.selectedRosterActivationWindow;
    state.phaseFirstActorByRound['1:movement'] = { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' };
    return { state: refreshOfficialReleaseRosterDerivedStateV2({ context, state }),
      sourceRef: output + 'charge/checkpoint-r3.json', audits: state.armyCompositionUpgradeAuditsBySide };
  }
  const seed = (await read(parent + 'displacement-movement/enemy/checkpoint-r0.json')).envelope.state;
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((sideKey, index) => [sideKey, {
    sideKey, scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: [],
    units: [{ unitInstanceId: 'watchers' + (index + 1), recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
      { unitInstanceId: 'stalker' + (index + 1), recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }],
  }]));
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [pathId], canonicalResourceTypes: true, includeMelee: true,
    includeActionPerformedStatusLifecycle: true, includePsionicTransfer: true, includePsionicDisplacement: true });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry'];
  let state = { ...Object.fromEntries(fields.map(key => [key, structuredClone(seed[key])])), ...setup.state,
    round: 1, phase: 'movement', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  state.board.tokens = [];
  for (const piece of state.pieces) {
    const reserve = piece.id === 'stalker2';
    piece.isOnField = !reserve;
    piece.isInReserves = reserve;
    for (const model of piece.models) {
      const source = seed.pieces.find(row => row.id === piece.id).models.find(row => row.id === model.id);
      Object.assign(model, { isOnField: !reserve, xInches: source.xInches, yInches: source.yInches });
    }
  }
  const legacy = await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json');
  const legacyDataset = await read('build/ticket-28-wave3-release-context-20261112-v1/legacy-dataset.json');
  const supplyData = createOfficialSupplyPoolDataBundleV1({ dataset: legacyDataset, gameplayDataBundle: legacy.state.officialGameplayDataBundle });
  const supply = resolveOfficialRoundOneSupplyPoolV1({ supplyPoolDataBundle: supplyData,
    unitCardSupplyDataBundle: state.officialUnitCardSupplyDataBundle, round: 1,
    playerSideKeys: ['player1', 'player2'], rulesOwnedSupplyPoolRequested: true });
  for (const sideKey of ['player1', 'player2']) state.players[sideKey].supply = supply.supplyPoolBySide[sideKey];
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, sourceRef: parent + 'displacement-movement/enemy/checkpoint-r0.json',
    audits: setup.state.armyCompositionUpgradeAuditsBySide };
}
function remainingSpatialParameters(state, id) {
  const pieceId = id === 'deploy' ? 'stalker2' : 'stalker1';
  const model = state.pieces.find(piece => piece.id === pieceId).models[0];
  return { pieceId, actionType: id, parameters: { leadingModelId: model.id,
    ...(id === 'deploy' ? { entrySegmentId: state.officialDeploymentGeometryBinding.entryEdgesByPlayer.player2.segments[0].segmentId,
      entryAlongEdgeMilliInches: 24000 } : {}),
    path: [{ xMilliInches: id === 'deploy' ? 24000 : 18363, yMilliInches: id === 'deploy' ? 2500 : 10000,
      elevation: 'ground', supportTerrainIds: [] }], placements: [] } };
}

if (result.status === 'passed' && process.argv.includes('--remaining-spatial')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'remaining-spatial'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'charge/checkpoint-r3.json',
    contractVersion: 'T28-W3-07-displacement-deploy-disengage-v1',
  }, steps: [
    { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
      for (const id of ['deploy', 'disengage']) {
        try { await fs.access(path.join(directory, id, 'authority.json')); continue; }
        catch (error) { if (error.code !== 'ENOENT') throw error; }
        const scene = await remainingSpatialScene(context, id);
        const menu = runtimeFor(context, scene.state).enumerate(scene.state);
        const selected = remainingSpatialParameters(scene.state, id);
        if (id === 'disengage') assert.ok(menu.parameterDomains.some(row => row.actionType === id && row.pieceId === selected.pieceId));
        else assert.equal(projectOfficialDeploymentSupplyV1(scene.state, 'player2', selected.pieceId).poolRequirementSatisfied, true);
        await registerScene(context, id, scene);
      }
      const ref = await save('remaining-spatial/compile.json', { actualFactoryRostersAndRoundOneSupply: true, noExistingTokenRewritten: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'consume', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ['deploy', 'disengage']) {
        const branch = await product.branch(id);
        try {
          const credentials = await branch.native.create(roomId(id), branch.authority);
          const initial = await currentOrSaved(branch, 0);
          let beforeMove = initial;
          if (id === 'deploy') {
            const domain = branch.runtime.enumerate(initial).parameterDomains.find(row => row.pieceId === 'watchers1'
              && row.definitionId === 'unit:nerazim_watchers__adept_/psionic-transfer-movement-phase@1');
            assert.ok(domain);
            await branch.native.commit({ roomId: roomId(id), credential: credentials.player1, operationKey: 'source-shade',
              select: row => row.domainId === domain.domainId, parameters: () => ({
                coordinate: { xMilliInches: 24000, yMilliInches: 2500 },
                paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.choices[0] }) });
            await currentOrSaved(branch, 1);
            await commit(branch, credentials, 'source-finish', { pieceId: 'watchers1', actionType: 'finish_activation', parameters: {} });
            beforeMove = await currentOrSaved(branch, 2);
            assert.equal(beforeMove.activeSideKey, 'player2');
          }
          const selected = remainingSpatialParameters(beforeMove, id);
          const token = beforeMove.board.tokens.find(row => row.tokenKind === 'shade');
          const options = branch.runtime.query(beforeMove, { queryKind: 'psionic_transfer_displacement', ...selected, tokenId: token.tokenId });
          selected.parameters.tokenDisplacements = [{ tokenId: token.tokenId, coordinate: options.solution.bestWitness.coordinate }];
          const query = branch.runtime.query(beforeMove, { queryKind: 'psionic_displacement_preview', ...selected });
          const applied = await branch.native.commit({ roomId: roomId(id), credential: credentials[beforeMove.activeSideKey], operationKey: 'movement',
            select: row => row.pieceId === selected.pieceId && row.actionType === id, parameters: () => selected.parameters });
          assert.deepEqual(applied.preview.core.action, query.result.action);
          const after = await checkpoint(branch);
          const state = after.envelope.state;
          const actor = state.pieces.find(piece => piece.id === selected.pieceId);
          assert.equal(state.psionicShadeDisplacementHistory.length, id === 'deploy' ? 1 : 2);
          assert.equal(query.result.action.sourceAction.evidence[0].gapMilliInches, 0);
          assert.equal(actor.isOnField, true);
          if (id === 'deploy') {
            assert.equal(actor.isInReserves, false);
            const priorSupply = projectOfficialDeploymentSupplyV1(beforeMove, 'player2', selected.pieceId);
            const afterSupply = projectOfficialDeploymentSupplyV1(state, 'player2', selected.pieceId);
            assert.equal(afterSupply.committed - priorSupply.committed, priorSupply.requestedSupply);
          } else assert.equal(query.result.action.sourceAction.originalAction.spatialPlan.postDisengageAssaultRestriction.chargeProhibited, true);
          cases.push({ id, revision: after.stateRevision, atomicMoveAndToken: true, sourceProducerNative: id === 'deploy',
            queryEqualsNative: true, supplyOrDisengageRestrictionVerified: true });
        } finally { branch.close(); }
      }
      const ref = await save('remaining-spatial/consume.json', { cases });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'successor', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ['deploy', 'disengage']) {
        const branch = await product.branch(id);
        try {
          const credentials = await branch.native.create(roomId(id), branch.authority);
          const mover = id === 'deploy' ? 'player2' : 'player1';
          await branch.native.commit({ roomId: roomId(id), credential: credentials[mover], operationKey: 'finish',
            select: row => row.pieceId === (id === 'deploy' ? 'stalker2' : 'stalker1') && row.actionType === 'finish_activation', parameters: () => ({}) });
          const after = await checkpoint(branch);
          assert.notEqual(after.envelope.state.activeSideKey, mover);
          cases.push({ id, revision: after.stateRevision, nextSide: after.envelope.state.activeSideKey });
        } finally { branch.close(); }
      }
      const ref = await save('remaining-spatial/successor.json', { cases });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ['deploy', 'disengage']) {
        const branch = await product.branch(id);
        try {
          await branch.native.restoreDependencies(roomId(id), branch.authority);
          const before = await branch.native.store.loadRoom(roomId(id));
          const bundle = await branch.native.store.loadReplayBundle(roomId(id));
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          for (let revision = 0; revision <= before.stateRevision; revision++) {
            const expected = (await read(output + id + '/checkpoint-r' + revision + '.json')).envelope;
            const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
            assert.equal(replay.ok, true, JSON.stringify(replay));
            assert.deepEqual(replay.envelope, expected);
          }
          assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
          cases.push({ id, receipts: receipts.length, checkpoints: before.stateRevision + 1, exact: true });
        } finally { branch.close(); }
      }
      const ref = await save('remaining-spatial/cold-recovery.json', { cases });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ remainingSpatialStatus: control.status,
    failures: control.failures.map(row => ({ step: row.step, kind: row.kind, message: row.message.slice(0, 1400) })) }));
}
