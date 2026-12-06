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
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1, commitWave3RangedBatchV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'watchers-active-ranged/';
const directory = path.join(root, output);
const pathId = 'unit:nerazim_watchers__adept_/path-of-shadows-any-phase@1';
const weaponId = 'unit:nerazim_watchers__adept_/glaive-cannon-assault-phase@1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const roomId = id => 'wave2-watchers-' + id;
const releaseId = id => 'wave3-watchers-' + id + '-v1';
const isHidden = (state, id = 'actor') => state.pieces.find(piece => piece.id === id).statuses
  .some(status => (status.statusName || status) === 'hidden');
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: state, definitionIds: [pathId], includeRanged: true,
  includePrecisionChoices: true, includeArmourChoices: true, weaponDefinitionIds: [weaponId] });

async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'corrosive-bile-producer'));
  try {
    return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-corrosive-bile-producer-large-v1', purpose: 'ability_component' });
  } finally { product.close(); }
}
async function makeState(context, phase, currentPolicy = false) {
  const seed = (await read(parent + 'corrosive-bile-producer/large/authority.json')).state;
  const environment = Object.fromEntries(['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry']
    .map(key => [key, structuredClone(seed[key])]));
  const legacyDisclosurePolicy = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json'))
    .state.officialRosterDisclosureDataBundle;
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:raynor_s_raiders', tacticalCardRecordKeys: [],
      units: [{ unitInstanceId: 'marines', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'blockers', recordKey: 'army_units:marauder', compositionKind: 'small', upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: [],
      units: [{ unitInstanceId: 'actor', recordKey: 'army_units:nerazim_watchers__adept_', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'stalker', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] },
  };
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide, legacyDisclosurePolicy,
    characteristicDefinitionIds: [pathId], canonicalResourceTypes: true, includeActionPerformedStatusLifecycle: currentPolicy });
  const state = { ...environment, ...roster.state, log: [], phase, round: 1,
    activeSideKey: 'player2', firstPlayerSideKey: 'player2',
    phaseFirstActorByRound: { ['1:' + phase]: { round: 1, phase, chosenFirstActorSideKey: 'player2' } } };
  delete state.selectedRosterActivationWindow;
  for (const piece of state.pieces) {
    piece.isOnField = true;
    piece.isInReserves = false;
    piece.models.forEach((model, index) => {
      const positions = {
        actor: { x: 12 - index % 2 * 1.675, y: 10 + Math.floor(index / 2) * 1.675 },
        stalker: { x: 16.3, y: 12 },
        marines: { x: 18.8 + index % 2 * 1.36, y: 12 + Math.floor(index / 2) * 1.36 },
        blockers: { x: 8 + index * 2.069, y: 28 },
      };
      Object.assign(model, { isOnField: true, xInches: positions[piece.id].x, yInches: positions[piece.id].y });
    });
  }
  return refreshOfficialReleaseRosterDerivedStateV2({ context, state });
}
function ability(runtime, state) {
  const domain = runtime.enumerate(state).parameterDomains.find(row => row.definitionId === pathId);
  assert.ok(domain, 'actual Path of Shadows domain required');
  const schema = domain.sourceDomain.parameterSchema;
  return { domain, parameters: { activeUnitId: schema.activeUnitId.const,
    paymentCardInstanceIds: schema.paymentCardInstanceIds.enum[0] } };
}
function move(runtime, state) {
  const domain = runtime.enumerate(state).parameterDomains.find(row => row.actionType === 'move' && row.pieceId === 'actor');
  assert.ok(domain, 'actual Watchers Move domain required');
  const actor = state.pieces.find(piece => piece.id === 'actor');
  const coordinate = model => ({ modelId: model.id, xMilliInches: Math.round((model.xInches - 1) * 1000),
    yMilliInches: Math.round(model.yInches * 1000), elevation: 'ground', supportTerrainIds: [] });
  const leading = coordinate(actor.models[0]);
  const { modelId, ...point } = leading;
  return { domain, parameters: { leadingModelId: modelId, path: [point], placements: actor.models.slice(1).map(coordinate) } };
}
async function registerScene(context, state, id) {
  const runtime = runtimeFor(context, state);
  const descriptorRef = await save(id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const manifest = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id), dataset: context.dataset,
      snapshot: context.snapshot, sourceRevision: await read(manifest.source.sourceRevisionRef),
      datasetRef: manifest.source.datasetRef, snapshotRef: manifest.source.snapshotRef,
      sourceRevisionRef: manifest.source.sourceRevisionRef, referenceSources: manifest.source.references,
      sourcePolicy: manifest.source.policy, components: { ...manifest.components, rulesRuntime: {
        ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'ability_component' });
    await save(id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
      scenario: { budget: 2000, fullRosterSpend: false, fullMatch: false, declaredRound: 1,
        declaredPhase: state.phase, declaredInitialPositions: true, fullFrozenBoardPreserved: true,
        opponentEngagementDeclared: true, enabledFactionHiddenLossReaction: false } }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id) {
    const authority = await read(output + id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(id), purpose: 'ability_component' });
    const runtime = runtimeFor(context, structuredClone(authority.state));
    assert.deepEqual(runtime.descriptor, await read(output + id + '/runtime.json'));
    const folder = path.join(directory, id);
    const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { id, context, authority, runtime, folder, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  await save(branch.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
async function commitChoice(branch, credentials, operationKey, selected) {
  const current = await branch.native.store.loadRoom(roomId(branch.id));
  const committed = await branch.native.commit({ roomId: roomId(branch.id),
    credential: credentials[current.envelope.state.activeSideKey], operationKey,
    select: row => row.domainId === selected.domain.domainId, parameters: () => selected.parameters });
  return { committed, after: await checkpoint(branch) };
}
function finish(runtime, state) {
  const domain = runtime.enumerate(state).parameterDomains.find(row =>
    ['finish_activation', 'finish_ranged_attack_sequence'].includes(row.actionType));
  assert.ok(domain, 'actual activation successor required');
  return { domain, parameters: {} };
}
function rangedSource(action) {
  let source = action;
  while (source && !source.rangedPlan) source = source.attackAction || source.sourceAction;
  assert.ok(source?.rangedPlan);
  return source;
}

await fs.mkdir(directory, { recursive: true });
if (process.argv.includes('--inspect-gap')) {
  const context = await sourceProduct();
  const state = await makeState(context, 'movement');
  const runtime = runtimeFor(context, state);
  console.log(JSON.stringify({ routes: runtime.bundle.routes, cards: state.cardResources.player2,
    sourceMenu: runtime.adapter.legalSpace(state, { includeDisabled: true }) }));
  process.exit(0);
}
if (process.argv.includes('--inspect-ranged')) {
  const context = await sourceProduct();
  const state = await makeState(context, 'assault', true);
  const runtime = runtimeFor(context, state);
  const query = runtime.query(state, { queryKind: 'ranged_attack_preview', pieceId: 'actor',
    weaponName: 'Glaive Cannon', parameters: { targetUnitId: 'marines' } });
  let source = query.result.action;
  while (source && !source.rangedPlan) source = source.attackAction || source.sourceAction;
  const plan = source.rangedPlan;
  console.log(JSON.stringify({ keys: Object.keys(plan), profile: plan.profile, evade: plan.evade,
    targeting: plan.targeting, layout: plan.layout, chance: query.result.action.chance }));
  process.exit(0);
}
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: 'build/ticket-28-wave3-source-candidate-20261112-v1/compiled/dataset.json',
  contractVersion: 'T28-W3-07-watchers-hidden-and-glaive-v1',
}, steps: [
  { name: 'read', repairRef: output + 'canonical-payment-source-repair.json', openProduct: sourceProduct, check: async context => {
    const state = await makeState(context, 'movement');
    const runtime = runtimeFor(context, state);
    const selected = ability(runtime, state);
    const hidden = runtime.apply(state, runtime.instantiate(state, selected.domain, selected.parameters).action, {}).state;
    assert.equal(isHidden(hidden), true);
    const movement = move(runtime, hidden);
    const after = runtime.apply(hidden, runtime.instantiate(hidden, movement.domain, movement.parameters).action, {}).state;
    assert.equal(isHidden(after), true, 'capture existing missing action_performed notification');
    const ref = await save('gap.json', { observedMissingNotification: true, sourceState: state,
      hiddenState: hidden, afterMovement: after, actualFactory: true, actualNativeReceipts: false });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  ...(process.argv.includes('--capture-gap') ? [] : [
    { name: 'compile', repairRef: output + 'chance-layout-fixture-repair.json', openProduct: sourceProduct, check: async context => {
      const state = await makeState(context, 'movement', true);
      const runtime = runtimeFor(context, state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.33.0');
      const selected = ability(runtime, state);
      assert.equal(selected.domain.sourceDomain.constraints.resourceType, 'PE');
      const hidden = runtime.apply(state, runtime.instantiate(state, selected.domain, selected.parameters).action, {}).state;
      assert.equal(isHidden(hidden), true);
      const movement = move(runtime, hidden);
      const afterMove = runtime.apply(hidden, runtime.instantiate(hidden, movement.domain, movement.parameters).action, {}).state;
      assert.equal(isHidden(afterMove), false);
      assert.equal(afterMove.actionPerformedStatusHistory.length, 1);
      assert.equal(afterMove.actionPerformedStatusHistory[0].pieceId, 'actor');
      const hold = finish(runtime, hidden);
      const afterHold = runtime.apply(hidden, runtime.instantiate(hidden, hold.domain, hold.parameters).action, {}).state;
      assert.equal(isHidden(afterHold), true);
      assert.equal(afterHold.actionPerformedStatusHistory, undefined);
      const malformed = structuredClone(state);
      malformed.officialActionStatusLifecyclePolicy.currentActorOnly = false;
      assert.throws(() => runtimeFor(context, malformed), /ACTION_STATUS_LIFECYCLE_POLICY_INVALID/);
      const rangedState = await makeState(context, 'assault', true);
      const rangedRuntime = runtimeFor(context, rangedState);
      const query = rangedRuntime.query(rangedState, { queryKind: 'ranged_attack_preview', pieceId: 'actor',
        weaponName: 'Glaive Cannon', parameters: { targetUnitId: 'marines' } });
      const action = rangedSource(query.result.action);
      const facts = rangedRuntime.ranged.inspectContext(rangedState, action);
      assert.equal(action.rangedPlan.chance.layout.hit, 12);
      assert.equal(action.rangedPlan.attackerEngaged, false);
      assert.equal(action.rangedPlan.targetEngaged, true);
      assert.equal(facts.profileForBatch.pinpoint, true);
      assert.equal(facts.profileForBatch.antiEvade, 1);
      const rolls = Array(action.rangedPlan.chance.count).fill(1);
      rolls.fill(3, 0, 12);
      rolls[12] = 6;
      const fixed = rangedRuntime.ranged.resolveChance(rangedState, action, { chanceReveals: rolls });
      assert.ok(fixed.resolution.stages.hit.thresholdByDieIndex.every(value => value === 3));
      await save('fixed-ranged.json', { query, profileForBatch: facts.profileForBatch,
        resolution: fixed.resolution, actualNativeDice: false });
      for (const id of ['before', 'after', 'hold']) await registerScene(context, state, id);
      await registerScene(context, rangedState, 'ranged');
      const ref = await save('compile.json', { runtimeVersion: '3.33.0', hiddenExpiresAfterOwnMove: true,
        implicitHoldPreservesHidden: true, malformedPolicyRejected: true,
        queryHitDice: 12, pinpointAgainstEngagedTarget: true, antiEvade: 1,
        audits: state.armyCompositionUpgradeAuditsBySide });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'consume', openProduct, check: async product => {
      const cases = [];
      for (const id of ['before', 'after', 'hold', 'ranged']) {
        const branch = await product.branch(id);
        try {
          const credentials = await branch.native.create(roomId(id), branch.authority);
          let current = await checkpoint(branch);
          if (id === 'after') {
            current = (await commitChoice(branch, credentials, 'move', move(branch.runtime, current.envelope.state))).after;
          }
          current = (await commitChoice(branch, credentials, 'hidden', ability(branch.runtime, current.envelope.state))).after;
          assert.equal(isHidden(current.envelope.state), true);
          if (id === 'before') {
            current = (await commitChoice(branch, credentials, 'move', move(branch.runtime, current.envelope.state))).after;
            assert.equal(isHidden(current.envelope.state), false);
          }
          let attack;
          if (id === 'ranged') {
            attack = await commitWave3RangedBatchV1({ directory: branch.folder, native: branch.native, runtime: branch.runtime,
              roomId: roomId(id), credentials, attackerSideKey: 'player2', attackerPieceId: 'actor',
              targetPieceId: 'marines', weaponName: 'Glaive Cannon', operationKey: 'glaive',
              selectPoolParameters: domain => {
                const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
                const parameters = {};
                for (const field of schema.required) {
                  const spec = schema[field];
                  parameters[field] = Object.hasOwn(spec, 'const') ? spec.const
                    : spec.items ? spec.items.enum.slice(0, spec.maxItems) : spec.enum[0];
                }
                return parameters;
              } });
            current = await checkpoint(branch);
            assert.equal(isHidden(current.envelope.state), false);
            assert.equal(rangedSource(attack.query.result.action).rangedPlan.targetEngaged, true);
            assert.equal(attack.event.eligibleAttackerModelIds.length, 4);
            assert.equal(attack.event.stages.hit.rolls.length, 12);
            assert.equal(attack.event.stages.effects.antiEvadeModifier, 1);
          }
          current = (await commitChoice(branch, credentials, 'finish', finish(branch.runtime, current.envelope.state))).after;
          assert.equal(isHidden(current.envelope.state), id === 'after' || id === 'hold');
          assert.equal(current.envelope.state.activeSideKey, 'player1');
          const payments = current.envelope.state.log.flatMap(row => row.events || []).filter(event => event.type === 'ability_resource_paid');
          assert.equal(payments.length, 1);
          assert.equal(payments[0].resourceType, 'PE');
          assert.equal(payments[0].resourceCost, 1);
          const value = { id, revision: current.stateRevision, hidden: isHidden(current.envelope.state),
            payment: payments[0], statusHistory: current.envelope.state.actionPerformedStatusHistory || [],
            ...(attack ? { attack: attack.event } : {}) };
          await save(id + '/consume.json', value);
          cases.push(value);
        } finally { branch.close(); }
      }
      const ref = await save('consume.json', { cases });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'successor', openProduct, check: async product => {
      const branch = await product.branch('after');
      try {
        const credentials = await branch.native.create(roomId(branch.id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(branch.id));
        const blockers = before.envelope.state.pieces.find(piece => piece.id === 'blockers');
        const domain = branch.runtime.enumerate(before.envelope.state).parameterDomains.find(row => row.actionType === 'move' && row.pieceId === blockers.id);
        assert.ok(domain);
        const placements = blockers.models.map(model => ({ modelId: model.id,
          xMilliInches: Math.round((model.xInches + 1) * 1000), yMilliInches: Math.round(model.yInches * 1000),
          elevation: 'ground', supportTerrainIds: [] }));
        const { modelId, ...point } = placements[0];
        const current = (await commitChoice(branch, credentials, 'opponent-move', { domain,
          parameters: { leadingModelId: modelId, path: [point], placements: placements.slice(1) } })).after;
        assert.equal(isHidden(current.envelope.state), true);
        const ref = await save('successor.json', { otherUnitMovePreservesHidden: true,
          nextUnit: 'blockers', revision: current.stateRevision });
        return { evidenceRef: ref, checkpointRef: output + 'after/checkpoint-r' + current.stateRevision + '.json' };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', openProduct, check: async product => {
      const cases = [];
      for (const id of ['before', 'after', 'hold', 'ranged']) {
        const branch = await product.branch(id);
        try {
          await branch.native.restoreDependencies(roomId(id), branch.authority);
          const before = await branch.native.store.loadRoom(roomId(id));
          const bundle = await branch.native.store.loadReplayBundle(roomId(id));
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const files = (await fs.readdir(branch.folder)).filter(name => /^checkpoint-r\d+\.json$|-checkpoint\.json$|-before\.json$/u.test(name));
          const revisions = new Set();
          for (const file of files) {
            const expected = (await read(output + id + '/' + file)).envelope;
            if (!expected || revisions.has(expected.stateRevision)) continue;
            const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
            assert.equal(replay.ok, true, JSON.stringify(replay));
            assert.deepEqual(replay.envelope, expected);
            revisions.add(expected.stateRevision);
          }
          assert.deepEqual(await branch.native.store.loadRoom(roomId(id)), before);
          cases.push({ id, receipts: receipts.length, checkpoints: revisions.size, replayExact: true });
        } finally { branch.close(); }
      }
      const ref = await save('cold-recovery.json', { cases });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
  ]),
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;

if (result.status === 'passed' && process.argv.includes('--hold-correction')) {
  const corrected = await runProductBoundaryCheck({ directory: path.join(directory, 'hold-correction'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'hold-source-repair.json',
    contractVersion: 'T28-W3-07-watchers-current-hold-policy-v1',
  }, steps: [
    { name: 'compile', openProduct: sourceProduct, check: async context => {
      const state = await makeState(context, 'movement', true);
      const runtime = runtimeFor(context, state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.33.0');
      const selected = ability(runtime, state);
      const hidden = runtime.apply(state, runtime.instantiate(state, selected.domain, selected.parameters).action, {}).state;
      const movement = move(runtime, hidden);
      const afterMove = runtime.apply(hidden, runtime.instantiate(hidden, movement.domain, movement.parameters).action, {}).state;
      assert.equal(isHidden(afterMove), false);
      const noAction = structuredClone(hidden);
      openOfficialSelectedRosterAfterActionWindowV1(noAction, 'player2', 'actor', 'movement', { actionPerformed: false });
      assert.equal(isHidden(noAction), true);
      await registerScene(context, state, 'hold-corrected');
      const ref = await save('hold-correction/compile.json', { currentRosterFactoryDefault: true,
        policyVersion: state.officialActionStatusLifecyclePolicy.version,
        ordinaryMoveStillExpires: true, noActionSequenceFinishPreserves: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'consume', openProduct, check: async product => {
      const branch = await product.branch('hold-corrected');
      try {
        const credentials = await branch.native.create(roomId(branch.id), branch.authority);
        let current = await checkpoint(branch);
        current = (await commitChoice(branch, credentials, 'hidden', ability(branch.runtime, current.envelope.state))).after;
        assert.equal(isHidden(current.envelope.state), true);
        current = (await commitChoice(branch, credentials, 'hold', finish(branch.runtime, current.envelope.state))).after;
        assert.equal(isHidden(current.envelope.state), true);
        assert.equal(current.envelope.state.activeSideKey, 'player1');
        assert.equal(current.envelope.state.actionPerformedStatusHistory, undefined);
        const ref = await save('hold-correction/consume.json', { revision: current.stateRevision,
          hiddenPreserved: true, nextSide: 'player1', markerRetained: true, actualNativeHold: true });
        return { evidenceRef: ref, checkpointRef: output + 'hold-corrected/checkpoint-r2.json' };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', openProduct, check: async product => {
      const branch = await product.branch('hold-corrected');
      try {
        await branch.native.restoreDependencies(roomId(branch.id), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(branch.id));
        const bundle = await branch.native.store.loadReplayBundle(roomId(branch.id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (let revision = 0; revision <= before.stateRevision; revision++) {
          const expected = (await read(output + 'hold-corrected/checkpoint-r' + revision + '.json')).envelope;
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, expected);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(branch.id)), before);
        const ref = await save('hold-correction/cold-recovery.json', { receipts: receipts.length,
          checkpoints: before.stateRevision + 1, replayExact: true });
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { branch.close(); }
    } },
  ] });
  console.log(JSON.stringify({ holdCorrectionStatus: corrected.status, failures: corrected.failures }));
  if (corrected.status !== 'passed') process.exitCode = 1;
}

if (result.status === 'passed' && process.argv.includes('--legacy-control')) {
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'compile.json',
    contractVersion: 'T28-W3-07-watchers-action-lifecycle-legacy-v1',
  }, steps: [{ name: 'coldRecovery', repairRef: output + 'legacy-purpose-fixture-repair.json', openProduct: async () => ({}), check: async () => {
    const cases = [];
    for (const spec of [
      { source: 'corrosive-bile-upgrades/end', registry: 'corrosive-bile-upgrades', roomId: 'wave2-bile-upgrades-end', purpose: 'area_ability_component',
        options: { definitionIds: ['unit:ravager/squadron-any-phase@1'], includeHits: true } },
      { source: 'ravager-movement-ranged/small-light', registry: 'ravager-movement-ranged', roomId: 'wave2-ravager-small-light',
        options: { definitionIds: ['unit:ravager/squadron-any-phase@1'],
          weaponDefinitionIds: ['unit:ravager/plasma-discharge-assault-phase@1'],
          includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true } },
    ]) {
      const folder = path.join(root, parent, spec.source);
      await fs.access(path.join(folder, 'room.sqlite'));
      const product = registry(path.join(root, parent, spec.registry));
      let native;
      try {
        const authority = await read(parent + spec.source + '/authority.json');
        const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: spec.purpose || 'ability_component' });
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
          spatialState: structuredClone(authority.state), ...spec.options });
        assert.deepEqual(runtime.descriptor, await read(parent + spec.source + '/runtime.json'));
        native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        await native.restoreDependencies(spec.roomId, authority);
        const before = await native.store.loadRoom(spec.roomId);
        const bundle = await native.store.loadReplayBundle(spec.roomId);
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const files = (await fs.readdir(folder)).filter(name => /^checkpoint-r\d+\.json$|-checkpoint\.json$|-before\.json$/u.test(name));
        const revisions = new Set();
        for (const file of files) {
          const expected = (await read(parent + spec.source + '/' + file)).envelope;
          if (!expected || revisions.has(expected.stateRevision)) continue;
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, expected);
          revisions.add(expected.stateRevision);
        }
        assert.deepEqual(await native.store.loadRoom(spec.roomId), before);
        cases.push({ source: spec.source, receipts: receipts.length, checkpoints: revisions.size,
          descriptorExact: true, replayExact: true });
      } finally { native?.close(); product.close(); }
    }
    const ref = await save('legacy-control.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ legacyStatus: legacy.status, failures: legacy.failures }));
  if (legacy.status !== 'passed') process.exitCode = 1;
}
