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
import { createOfficialPsionicDisplacementPolicyV1 }
  from '../packages/product-composition/official-psionic-displacement-runtime-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1, completeWave3MeleePoolsV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'nerazim-close-ranks-reactions/';
const directory = path.join(root, output);
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const mightId = 'card:nerazim/might-of-the-nerazim-any@1';
const ids = ['use', 'pass', 'multi', 'displace'];
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const roomId = id => 'wave2-nerazim-close-ranks-' + id;
const releaseId = id => 'wave3-nerazim-close-ranks-' + id + '-v1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const actor = (state, id) => state.pieces.find(piece => piece.id === id);
const hidden = piece => piece.statuses.some(status => (status.statusName || status) === 'hidden');
const card = (state, side, key) => state.cardResources[side].find(row => row.officialCardRecordKey === 'tactical_cards:' + key);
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
  const product = registry(path.join(root, parent, 'nerazim-reaction-composition'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-nerazim-reaction-composition-round-source-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
async function registerScene(context, id, state, scope) {
  const runtime = runtimeFor(context, state);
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
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
      scenario: { ...scope, budget: 2000, fullRosterSpend: false, fullMatch: false, frozenBoardPreserved: true, modelCalls: 0 } }));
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
    return { id, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function invoke(branch, credentials, side, key, select, parameters, kind = 'parameterized') {
  const result = await branch.native.commit({ roomId: roomId(branch.id), credential: credentials[side], operationKey: key,
    select, parameters, kind });
  await checkpoint(branch);
  return result;
}
async function replay(branch) {
  await branch.native.restoreDependencies(roomId(branch.id), branch.authority);
  const before = await branch.native.store.loadRoom(roomId(branch.id));
  const bundle = await branch.native.store.loadReplayBundle(roomId(branch.id));
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  for (let revision = 0; revision <= before.stateRevision; revision++) {
    const expected = (await read(output + branch.id + '/checkpoint-r' + revision + '.json')).envelope;
    const actual = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
    assert.equal(actual.ok, true, JSON.stringify(actual)); assert.deepEqual(actual.envelope, expected);
  }
  assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
  return { id: branch.id, receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true };
}
async function productionScene(context) {
  const seed = (await read(parent + 'displacement-queries-multiple/multiple/checkpoint-r0.json')).envelope.state;
  const candidatesBySide = Object.fromEntries(['player1', 'player2'].map((sideKey, index) => [sideKey, {
    sideKey, scaleId: 'Standard', mineralBudget: 2000, factionRecordKey: 'tactical_cards:nerazim',
    tacticalCardRecordKeys: (index ? ['robotics_facility'] : ['robotics_facility', 'gateway']).map(key => 'tactical_cards:' + key),
    units: [{ unitInstanceId: 'watchers' + (index + 1), recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
      { unitInstanceId: 'stalker' + (index + 1), recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }],
  }]));
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [pathId], canonicalResourceTypes: true, includeMelee: true,
    reactionDefinitionIds: [mightId], includeActionPerformedStatusLifecycle: true, includeCharacteristicConsumers: true,
    includePsionicTransfer: true, includePsionicDisplacement: true, includePsionicCloseRanksDisplacement: true,
    includePsionicDisplacementMovementQueries: true, includePsionicCloseRanksReactions: true });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle', 'engagementScale',
    'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger', 'officialModelGapTransitPolicy',
    'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry'];
  let state = { ...Object.fromEntries(fields.map(key => [key, structuredClone(seed[key])])), ...setup.state,
    round: 1, phase: 'movement', activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  state.board.tokens = [];
  const positions = { watchers1: [[39,18],[40.675,18],[39,19.675],[37.325,18]],
    watchers2: [[22,18],[20.325,18],[22,19.675],[22,16.325]], stalker1: [[45,26]], stalker2: [[8,26]] };
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, i) => Object.assign(model, { isOnField: true, xInches: positions[piece.id][i][0], yInches: positions[piece.id][i][1] }));
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide };
}
async function produce(branch) {
  const credentials = await branch.native.create(roomId(branch.id), branch.authority);
  await checkpoint(branch);
  if (branch.id === 'source-token') {
    const state = (await checkpoint(branch)).envelope.state;
    await invoke(branch, credentials, 'player1', 'own-shade', row => row.sourceRuntimeKind === 'psionic_transfer' && row.pieceId === 'watchers1',
      () => ({ coordinate: { xMilliInches: 30350, yMilliInches: 19400 }, paymentCardInstanceIds: [card(state, 'player1', 'gateway').cardInstanceId] }));
  }
  const state = (await checkpoint(branch)).envelope.state;
  await invoke(branch, credentials, 'player1', 'path', row => row.definitionId === pathId && row.pieceId === 'watchers1',
    domain => ({ activeUnitId: domain.sourceDomain.parameterSchema.activeUnitId.const,
      paymentCardInstanceIds: [card(state, 'player1', 'robotics_facility').cardInstanceId] }));
  await invoke(branch, credentials, 'player1', 'hold-p1', row => row.actionType === 'finish_activation' && row.pieceId === 'watchers1', () => ({}));
  const other = (await checkpoint(branch)).envelope.state;
  await invoke(branch, credentials, 'player2', 'enemy-shade', row => row.sourceRuntimeKind === 'psionic_transfer' && row.pieceId === 'watchers2',
    () => ({ coordinate: { xMilliInches: 24000, yMilliInches: 18000 }, paymentCardInstanceIds: [card(other, 'player2', 'robotics_facility').cardInstanceId] }));
  await invoke(branch, credentials, 'player2', 'hold-p2', row => row.actionType === 'finish_activation' && row.pieceId === 'watchers2', () => ({}));
  const final = await checkpoint(branch);
  assert.equal(hidden(actor(final.envelope.state, 'watchers1')), true);
  assert.equal(card(final.envelope.state, 'player1', 'nerazim').readiness, 'ready');
  return final;
}
async function combatScene(context, id) {
  const sourceId = id === 'displace' ? 'source-token' : 'source';
  const revision = sourceId === 'source-token' ? 5 : 4;
  let state = structuredClone((await read(output + sourceId + '/checkpoint-r' + revision + '.json')).envelope.state);
  state.phase = 'combat'; state.activeSideKey = 'player1';
  delete state.selectedRosterActivationWindow;
  state.phaseFirstActorByRound['1:combat'] = { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player1' };
  const positions = { watchers1: [[31.8,18],[32,19.775],[33.675,18],[32,16.325]],
    watchers2: [[32,21.35],[30.325,21.35],[32,23.025],[33.675,23.025]],
    stalker2: [id === 'multi' ? [34.6,20.5] : [8,26]], stalker1: [[45,26]] };
  for (const piece of state.pieces) piece.models.forEach((model, i) => Object.assign(model,
    { xInches: positions[piece.id][i][0], yInches: positions[piece.id][i][1] }));
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, sourceRef: output + sourceId + '/checkpoint-r' + revision + '.json', positionsDeclared: true, declaredPhase: 'combat' };
}
function selection(runtime, state, id) {
  const domain = runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'fight' && row.pieceId === 'watchers1');
  assert.ok(domain);
  const piece = actor(state, 'watchers1');
  const count = id === 'multi' ? 4 : 3;
  const rate = domain.sourceDomain.constraints.declineCloseRanksEffectiveRateOfAttack;
  const parameters = { closeRanksMode: 'move', leadingModelId: piece.models[0].id,
    path: [{ xMilliInches: 30350, yMilliInches: 18000 }, { xMilliInches: 30350, yMilliInches: 19400 }],
    placements: [[32000,19775],[32500,18250],[30350,17825]].map((point, i) =>
      ({ modelId: piece.models[i + 1].id, xMilliInches: point[0], yMilliInches: point[1] })),
    allocations: id === 'multi' ? [{ targetUnitId: 'watchers2', dice: 2 * rate }, { targetUnitId: 'stalker2', dice: 2 * rate }]
      : [{ targetUnitId: 'watchers2', dice: count * rate }] };
  if (id === 'displace') parameters.tokenDisplacements = [{ tokenId: state.board.tokens.find(token => token.createdByPieceId === 'watchers1').tokenId,
    coordinate: { xMilliInches: 28775, yMilliInches: 19400 } }];
  return { domain, parameters };
}

await fs.mkdir(directory, { recursive: true });
const produced = await runProductBoundaryCheck({ directory: path.join(directory, 'source-production'), identity: {
  factoryModule: 'packages/product-composition/official-release-roster-state-v2.mjs', factoryExport: 'createOfficialReleaseRosterStateV2',
  sourceRef: parent + 'nerazim-reaction-composition/source-production/boundary.json', contractVersion: 'T28-W3-07-close-ranks-source-production-v1',
}, steps: [
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const scene = await productionScene(context);
    for (const id of ['source', 'source-token']) await registerScene(context, id, scene.state,
      { candidatesBySide: scene.candidatesBySide, initialPositionsDeclared: true, originalFrozenBoard: true });
    const ref = await save('source-compile.json', { version: runtimeFor(context, scene.state).descriptor.runtimeVersion,
      audits: scene.audits, sourceFromActualRoster: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    for (const id of ['source', 'source-token']) { const branch = await product.branch(id); try { await produce(branch); } finally { branch.close(); } }
    const ref = await save('source-consume.json', { actualPathAndShade: true, hiddenRetainedBeforeCombat: true });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const id of ['source', 'source-token']) { const branch = await product.branch(id); try { cases.push(await replay(branch)); } finally { branch.close(); } }
    const ref = await save('source-cold-recovery.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ gate: 'source-production', status: produced.status, failures: produced.failures.map(r => ({ step: r.step, kind: r.kind, message: r.message.slice(0,1400) })) }));
if (produced.status !== 'passed') process.exitCode = 1;
if (produced.status === 'passed') {
  const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs', factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
    sourceRef: output + 'source-cold-recovery.json', contractVersion: 'T28-W3-07-close-ranks-farsight-reaction-original-fight-v1',
  }, steps: [
    { name: 'read', repairRef, openProduct: sourceProduct, check: async context => {
      const scene = await combatScene(context, 'use');
      const old = structuredClone(scene.state);
      old.officialPsionicDisplacementPolicy = createOfficialPsionicDisplacementPolicyV1({ context,
        source: old.officialPsionicTransferSourceBundle, includeCloseRanks: true, includeMovementQueries: true });
      const runtime = runtimeFor(context, old);
      const chosen = selection(runtime, old, 'use');
      const prior = runtime.instantiate(old, chosen.domain, chosen.parameters);
      assert.ok(prior.action.chance?.count > 0);
      assert.notEqual(prior.action.sourceRuntimeKind, 'psionic_displacement');
      const ref = await save('read.json', { oldMovementAndAttackCombined: true, actualOldCandidate: prior, badCandidateNeverApplied: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
      for (const id of ids) {
        const scene = await combatScene(context, id);
        const runtime = runtimeFor(context, scene.state);
        const chosen = selection(runtime, scene.state, id);
        const move = runtime.instantiate(scene.state, chosen.domain, chosen.parameters);
        assert.equal(runtime.descriptor.runtimeVersion, '3.44.0');
        assert.equal(move.action.sourceAction.executionStage, 'close_ranks_movement');
        assert.equal(move.action.chance, undefined);
        await registerScene(context, id, scene.state, { sourceRef: scene.sourceRef, declaredPhase: 'combat', positionsDeclared: true });
        await save(id + '/selection.json', chosen);
      }
      const ref = await save('compile.json', { allCloseRanksStaged: true, noAttackRollInMove: true, branchIds: ids });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'consume', repairRef, openProduct, check: async product => {
      for (const id of ids) {
        const branch = await product.branch(id);
        try {
          const credentials = await branch.native.create(roomId(id), branch.authority);
          await checkpoint(branch);
          const initial = (await read(output + id + '/checkpoint-r0.json')).envelope.state;
          const chosen = await read(output + id + '/selection.json');
          const query = branch.runtime.query(initial, { queryKind: 'psionic_displacement_preview', actionType: 'fight', pieceId: 'watchers1', parameters: chosen.parameters });
          const move = await invoke(branch, credentials, 'player1', 'close-ranks', row => row.actionType === 'fight' && row.pieceId === 'watchers1', () => chosen.parameters);
          assert.deepEqual(move.preview.core.action, query.result.action);
          assert.equal(move.preview.core.chanceTicket, null);
          const state = (await read(output + id + '/checkpoint-r1.json')).envelope.state;
          assert.equal(hidden(actor(state, 'watchers1')), false);
          assert.equal(state.pendingOfficialReactionWindow.triggerKind, 'hidden_lost');
          assert.equal(state.pendingOfficialHiddenLossReaction.closeRanksParentHash, state.pendingOfficialDisplacedCloseRanksFight.parentHash);
          assert.equal(branch.runtime.enumerate(state).candidates.some(row => row.actionType === 'fight'), false);
          assert.deepEqual(actor(state, 'watchers2'), actor(initial, 'watchers2'));
          for (const kind of ['missing', 'body', 'position']) {
            const invalid = structuredClone(state);
            if (kind === 'missing') delete invalid.pendingOfficialDisplacedCloseRanksFight;
            if (kind === 'body') invalid.pendingOfficialDisplacedCloseRanksFight.originalActionHash = 'invented';
            if (kind === 'position') actor(invalid, 'watchers1').models[0].xInches += 1;
            assert.throws(() => branch.runtime.enumerate(invalid), /PARENT_INVALID/);
            assert.throws(() => branch.runtime.query(invalid, { queryKind: 'psionic_transfer_projection' }), /PARENT_INVALID/);
          }
        } finally { branch.close(); }
      }
      const ref = await save('consume.json', { farsightBeforeAttack: true, noDamageBeforeReaction: true, parentsVerifiedDuringChildOwnership: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'successor', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ids) {
        const branch = await product.branch(id);
        try {
          const credentials = await branch.native.create(roomId(id), branch.authority);
          for (let i = 0; i < 4; i++) {
            const current = await checkpoint(branch);
            const state = current.envelope.state;
            if (!state.pendingOfficialReactionWindow) break;
            const use = id !== 'pass' && state.activeSideKey === 'player1';
            await invoke(branch, credentials, state.activeSideKey, 'reaction-r' + current.stateRevision,
              row => row.actionType === (use ? 'resolve_reaction_family_ability' : 'pass_reaction_family_window'),
              () => use ? { paymentCardInstanceIds: [] } : {});
          }
          let current = await checkpoint(branch);
          assert.equal(current.envelope.state.pendingOfficialHiddenLossReaction, undefined);
          assert.equal(current.envelope.state.activeSideKey, 'player1');
          const menu = branch.runtime.enumerate(current.envelope.state);
          let attack;
          if (id === 'multi') {
            const domain = menu.parameterDomains[0];
            assert.deepEqual(domain.sourceDomain.parameterSchema.required, ['criticalTargetUnitId']);
            assert.deepEqual(domain.sourceDomain.parameterSchema.criticalTargetUnitId.enum, ['stalker2', 'watchers2']);
            assert.throws(() => branch.runtime.instantiate(current.envelope.state, domain, { criticalTargetUnitId: 'stalker1' }), /CHOICES_INVALID/);
            attack = await invoke(branch, credentials, 'player1', 'original-fight', row => row.sourceRuntimeKind === 'psionic_displacement',
              () => ({ criticalTargetUnitId: 'stalker2' }));
          } else {
            assert.equal(menu.parameterDomains.length, 0);
            assert.equal(menu.candidates.length, 1);
            attack = await invoke(branch, credentials, 'player1', 'original-fight', () => true, null, 'finite');
          }
          assert.ok(attack.preview.core.chanceTicket);
          const prepared = attack.preview.core.action.sourceAction.preparedAction.sourceAction;
          const resumed = prepared.attackAction || prepared;
          assert.deepEqual(resumed.meleePlan.allocations, (await read(output + id + '/selection.json')).parameters.allocations
            .toSorted((a, b) => a.targetUnitId.localeCompare(b.targetUnitId)));
          await completeWave3MeleePoolsV1({ directory: path.join(directory, id), native: branch.native, runtime: branch.runtime,
            roomId: roomId(id), credentials, operationPrefix: 'fight-pools',
            selectPoolParameters: domain => ({ [domain.parameterSchema.required[0]]: [] }) });
          for (const name of (await fs.readdir(path.join(directory, id))).filter(name => /^fight-pools-\d+-checkpoint\.json$/.test(name))) {
            const saved = await read(output + id + '/' + name);
            await save(id + '/checkpoint-r' + saved.envelope.stateRevision + '.json', saved);
          }
          current = await checkpoint(branch);
          assert.equal(current.envelope.state.pendingOfficialDisplacedCloseRanksFight, undefined);
          assert.equal(current.envelope.state.displacedCloseRanksFightHistory.length, 1);
          assert.equal(current.envelope.state.officialHiddenLossReactionHistory.length, 1);
          await invoke(branch, credentials, 'player1', 'finish', row => row.actionType === 'finish_activation' && row.pieceId === 'watchers1', () => ({}));
          const final = await checkpoint(branch);
          assert.equal(final.envelope.state.activeSideKey, 'player2');
          const events = final.envelope.state.log.flatMap(row => row.events || []);
          assert.equal(events.filter(event => event.type === 'close_ranks_movement_committed').length, 1);
          cases.push({ id, finalRevision: final.stateRevision, targetChoice: id === 'multi' ? 'stalker2' : null,
            originalAllocations: (await read(output + id + '/selection.json')).parameters.allocations, resumedFight: resumed.meleePlan,
            damageEvents: events.filter(event => /attack|damage|casualty/.test(event.type)) });
        } finally { branch.close(); }
      }
      const ref = await save('successor.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const id of ids) { const branch = await product.branch(id); try { cases.push(await replay(branch)); } finally { branch.close(); } }
      const ref = await save('cold-recovery.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ gate: 'verification', status: result.status, failures: result.failures.map(r => ({ step: r.step, kind: r.kind, message: r.message.slice(0,1500) })) }));
  if (result.status !== 'passed') process.exitCode = 1;
}

if (process.exitCode !== 1 && process.argv.includes('--legacy-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'close-ranks-displacement/cold-recovery.json',
    contractVersion: 'T28-W3-07-close-ranks-reactions-preserve-prior-consumers-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct: async () => ({ close() {} }), check: async () => {
    const cases = [];
    for (const target of [
      { folder: 'close-ranks-displacement', local: '', room: 'wave2-close-ranks-displacement', release: 'wave3-close-ranks-displacement-v1' },
      { folder: 'nerazim-reaction-composition', local: 'heal-first/', room: 'wave2-nerazim-reaction-composition-heal-first', release: 'wave3-nerazim-reaction-composition-heal-first-v1' },
    ]) {
      const product = registry(path.join(root, parent, target.folder));
      try {
        const context = await product.resolver.resolve({ releaseId: target.release, purpose: 'area_ability_component' });
        const base = parent + target.folder + '/' + target.local;
        const authority = await read(base + 'authority.json');
        const runtime = runtimeFor(context, structuredClone(authority.state));
        assert.deepEqual(runtime.descriptor, await read(base + 'runtime.json'));
        const native = openWave3EngineeringRoomV1({ directory: path.join(root, base), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          await native.restoreDependencies(target.room, authority);
          const before = await native.store.loadRoom(target.room);
          const bundle = await native.store.loadReplayBundle(target.room);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          for (let revision = 0; revision <= before.stateRevision; revision++) {
            const expected = (await read(base + 'checkpoint-r' + revision + '.json')).envelope;
            const actual = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
            assert.equal(actual.ok, true, JSON.stringify(actual)); assert.deepEqual(actual.envelope, expected);
          }
          assert.deepEqual(await native.store.loadRoom(target.room), before);
          cases.push({ roomId: target.room, version: runtime.descriptor.runtimeVersion, receipts: receipts.length,
            checkpoints: before.stateRevision + 1, allEnvelopesExact: true, originalRoomUnchanged: true });
        } finally { native.close(); }
      } finally { product.close(); }
    }
    const ref = await save('legacy-control.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ gate: 'legacy-control', status: control.status, failures: control.failures.length }));
}

if (process.exitCode !== 1 && process.argv.includes('--integrity-control')) {
  const control = await runProductBoundaryCheck({ directory: path.join(directory, 'integrity-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'cold-recovery.json',
    contractVersion: 'T28-W3-07-close-ranks-reaction-no-bypass-no-stale-submission-v1',
  }, steps: [{ name: 'coldRecovery', repairRef, openProduct, check: async product => {
    for (const id of ['use', 'multi']) {
      const branch = await product.branch(id);
      try {
        const aggregate = await branch.native.store.loadRoom(roomId(id));
        const finalState = aggregate.envelope.state;
        const initial = (await read(output + id + '/checkpoint-r0.json')).envelope.state;
        const reacting = (await read(output + id + '/checkpoint-r1.json')).envelope.state;
        const selected = await read(output + id + '/selection.json');
        const oldMove = branch.runtime.query(initial, { queryKind: 'psionic_displacement_preview', actionType: 'fight',
          pieceId: 'watchers1', parameters: selected.parameters }).result.action;
        assert.throws(() => branch.runtime.apply(reacting, oldMove, {}), /HIDDEN_LOSS_REACTION_CONTINUATION_REQUIRED/);
        assert.throws(() => branch.runtime.lifecycle(reacting, { eventKind: 'cleanup_and_refresh' }), /HIDDEN_LOSS_REACTION_CONTINUATION_REQUIRED/);
        let waiting;
        for (let revision = 2; revision < aggregate.stateRevision; revision++) {
          const state = (await read(output + id + '/checkpoint-r' + revision + '.json')).envelope.state;
          if (state.pendingOfficialDisplacedCloseRanksFight && !state.pendingOfficialHiddenLossReaction) { waiting = state; break; }
        }
        assert.ok(waiting);
        assert.throws(() => branch.runtime.lifecycle(waiting, { eventKind: 'cleanup_and_refresh' }), /PSIONIC_DISPLACEMENT_CLOSE_RANKS_CONTINUATION_REQUIRED/);
        const menu = branch.runtime.enumerate(waiting);
        let continuation;
        if (id === 'multi') {
          const domain = menu.parameterDomains[0];
          assert.throws(() => branch.runtime.instantiate(waiting, domain, { criticalTargetUnitId: 'stalker2', stateRef: 'invented' }), /CHOICES_INVALID/);
          continuation = branch.runtime.instantiate(waiting, domain, { criticalTargetUnitId: 'stalker2' }).action;
          assert.throws(() => branch.runtime.instantiate(finalState, domain, { criticalTargetUnitId: 'stalker2' }), /DOMAIN_STALE/);
        } else {
          continuation = Object.fromEntries(Object.entries(menu.candidates[0]).filter(([key]) => !['isEnabled', 'disabledReason'].includes(key)));
        }
        assert.throws(() => branch.runtime.apply(finalState, continuation, {}), /PSIONIC_DISPLACEMENT_ACTION_STALE/);
        const invalid = structuredClone(reacting);
        delete invalid.pendingOfficialDisplacedCloseRanksFight;
        assert.throws(() => branch.runtime.apply(invalid, oldMove, {}), /PARENT_INVALID/);
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), aggregate);
      } finally { branch.close(); }
    }
    const ref = await save('integrity-control.json', { actualSavedStates: true, bypassReactionRejected: true,
      cleanupCannotSkipReactionOrOriginalFight: true, staleActionAndDomainRejected: true, internalIdentityInjectionRejected: true,
      missingParentRejectedBeforeApply: true, originalRoomsUnchanged: true, addedNativeTransitions: 0, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ gate: 'integrity-control', status: control.status, failures: control.failures.length }));
}
