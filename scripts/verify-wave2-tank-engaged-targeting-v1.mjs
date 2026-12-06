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
const output = parent + 'tank-engaged-targeting/';
const directory = path.join(root, output);
const indomitableId = 'unit:siege_tank/indomitable-assault-phase@1';
const pointBlankId = 'unit:siege_tank/point-blank-assault-phase@1';
const modeId = 'unit:siege_tank/mode-transformation-movement-phase@1';
const specs = [
  { id: 'outgoing', attackerId: 'tank-1', targetId: 'far-marines', weaponName: 'Twin Cannon', sideKey: 'player1' },
  { id: 'incoming', attackerId: 'far-marines', targetId: 'tank-1', weaponName: 'C-14 rifle', sideKey: 'player2' },
  { id: 'mutual-normal', attackerId: 'tank-1', targetId: 'near-marines', weaponName: 'Twin Cannon', sideKey: 'player1' },
  { id: 'siege-outgoing', attackerId: 'tank-1', targetId: 'far-marines', weaponName: 'Shock Cannon', sideKey: 'player1', siege: true, template: true },
  { id: 'siege-incoming', attackerId: 'far-marines', targetId: 'tank-1', weaponName: 'C-14 rifle', sideKey: 'player2', siege: true, template: true },
];
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const roomId = id => 'wave2-tank-engaged-targeting-' + id;
const releaseId = id => 'wave3-tank-engaged-targeting-' + id + '-v1';
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n'); return output + name;
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'zeratul-void-prison'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-zeratul-void-prison-source-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
function runtimeFor(context, state) {
  const template = Boolean(state.officialTemplateBatchOrderPolicy);
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
    definitionIds: state.officialCharacteristicStatusFamilySourceBundle.definitionIds, includeRanged: true,
    includeTemplateAttacks: template, includeTemplateBatchOrder: template,
    includePrecisionChoices: true, includeArmourChoices: true });
}
async function sceneFor(context, spec, includePointBlank = true) {
  const base = (await read(parent + 'tank-template-attack/authority.json')).state;
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:factory__tech_lab_'], units: [
        { unitInstanceId: 'tank-1', recordKey: 'army_units:siege_tank', compositionKind: 'small', upgrades: [{ upgradeName: 'Mode Transformation' }] },
        { unitInstanceId: 'friendly-marines', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: [], units: [
        { unitInstanceId: 'near-marines', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'far-marines', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] }] },
  };
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    characteristicDefinitionIds: [modeId, indomitableId, ...(includePointBlank ? [pointBlankId] : [])], canonicalResourceTypes: true,
    includeIndomitableTemplateBatches: includePointBlank,
    ...(spec.template ? { blastTemplateGeometryAsset: base.officialBlastTemplateGeometryAsset,
      includeTemplateBatchOrder: true, templateBatchOrderPolicy: OFFICIAL_TEMPLATE_ADAPTIVE_BATCH_ORDER_POLICY_V13 } : {}) });
  const frameFields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle',
    'engagementScale', 'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger',
    'officialModelGapTransitPolicy', 'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry',
    'officialStatusStayInPlayDataBundle'];
  let state = { ...Object.fromEntries(frameFields.filter(key => base[key] !== undefined)
    .map(key => [key, structuredClone(base[key])])), ...setup.state, round: base.round, phase: 'assault',
    activeSideKey: spec.sideKey, firstPlayerSideKey: spec.sideKey, log: [],
    phaseFirstActorByRound: { [base.round + ':assault']: { round: base.round, phase: 'assault', chosenFirstActorSideKey: spec.sideKey } } };
  state.board.tokens = []; state.board.markers = []; state.board.effectMarkers = [];
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, index) => {
      const x = piece.id === 'tank-1' ? 10 : piece.id === 'near-marines' ? 14.2 : piece.id === 'far-marines' ? 18.5 : 6;
      const y = piece.id === 'friendly-marines' ? 26 : 10;
      Object.assign(model, { isOnField: true, xInches: x + index % 3 * 1.3, yInches: y + Math.floor(index / 3) * 1.3 });
    });
  }
  if (spec.siege) {
    const modeSource = (await read(parent + 'tank-mode/heal-native-r1-checkpoint.json')).envelope.state;
    state.pieces.find(row => row.id === 'tank-1').statuses = structuredClone(modeSource.pieces.find(row => row.id === 'tank-1').statuses);
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, phaseAndPositionsDeclared: true, fullMatch: false, fullRosterSpend: false,
    budget: 2000, modeSourceRef: spec.siege ? parent + 'tank-mode/heal-native-r1-checkpoint.json' : null, modelCalls: 0 };
}
function parametersFor(spec) {
  return spec.weaponName === 'Shock Cannon' ? { primaryTargetUnitId: spec.targetId,
    primaryTargetModelId: spec.targetId + '-model-1', batchOrderUnitIds: ['far-marines', 'near-marines'] }
    : { targetUnitId: spec.targetId };
}
function previewFor(runtime, state, spec) {
  return runtime.query(state, spec.weaponName === 'Shock Cannon'
    ? { queryKind: 'blast_template_attack_preview', pieceId: spec.attackerId, parameters: parametersFor(spec) }
    : { queryKind: 'ranged_attack_preview', pieceId: spec.attackerId, weaponName: spec.weaponName, parameters: parametersFor(spec) });
}
function rawAction(query) { return query.result.action.sourceAction.attackAction || query.result.action.sourceAction; }
function attackContext(runtime, state, spec, preview) {
  return (spec.weaponName === 'Shock Cannon' ? runtime.templateAttack : runtime.ranged).inspectContext(state, rawAction(preview));
}
async function registerScene(context, spec, scene) {
  const runtime = runtimeFor(context, scene.state); const descriptorRef = await save(spec.id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const manifest = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(spec.id), dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef, snapshotRef: manifest.source.snapshotRef,
      sourceRevisionRef: manifest.source.sourceRevisionRef, referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'area_ability_component' });
    const { state, ...scenario } = scene;
    await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state, scenario }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec) {
    const authority = await read(output + spec.id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, authority.state);
    assert.deepEqual(runtime.descriptor, await read(output + spec.id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, spec.id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { spec, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.spec.id));
  await save(branch.spec.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope }); return current;
}
async function invoke(branch, credentials, key, select, parameters, kind = 'parameterized', actorSide = null) {
  const current = await checkpoint(branch);
  const result = await branch.native.commit({ roomId: roomId(branch.spec.id), credential: credentials[actorSide || current.envelope.state.activeSideKey],
    operationKey: key, select, parameters, kind }); await checkpoint(branch); return result;
}
async function settle(branch, credentials) {
  for (let index = 0; index < 40; index++) {
    const current = await checkpoint(branch); const state = current.envelope.state;
    const pending = state.pendingOfficialBlastTemplateAttack || state.pendingOfficialRangedPrecisionChoice
      || state.pendingCurrentProductRangedCasualtyChoice || state.pendingAction;
    if (!pending) return current;
    const menu = branch.runtime.enumerate(state);
    if (menu.parameterDomains.length) {
      const domain = menu.parameterDomains[0]; const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
      const field = schema.required[0]; const spec = schema[field] || schema.properties?.[field];
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, row => row.domainId === domain.domainId,
        () => ({ [field]: spec.items ? (spec.items.enum || []).slice(0, spec.minItems || 0) : spec.enum[0] }));
    } else {
      assert.equal(menu.candidates.length, 1);
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, () => true, null, 'finite');
    }
  }
  assert.fail('bounded attack continuation did not settle');
}

if (process.argv.includes('--capture-red')) {
  const context = await sourceProduct(); const spec = specs.find(row => row.id === 'siege-outgoing');
  const scene = await sceneFor(context, spec, false); const runtime = runtimeFor(context, scene.state);
  const preview = previewFor(runtime, scene.state, spec);
  assert.equal(attackContext(runtime, scene.state, spec, preview).evadeEligible, false);
  const forbidden = runtime.query(scene.state, { queryKind: 'blast_template_coverage', pieceId: 'tank-1', weaponName: 'Shock Cannon',
    primaryTargetUnitId: 'near-marines', primaryTargetModelId: 'near-marines-model-1' });
  assert.equal(forbidden.ok, true);
  await save('red-scene.json', scene);
  console.log(JSON.stringify({ redRef: await save('red.json', { kind: 'product',
    missingTemplateIndomitableEvade: preview, missingPointBlankBindingAllowed: forbidden,
    nativeTransitions: 0, modelCalls: 0 }) }));
} else {
  const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'tank-mode/heal-native-r1-checkpoint.json',
    contractVersion: 'T28-W3-07-Tank-Indomitable-PointBlank-native-targeting-v1',
  }, steps: [
    { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
      const cases = [];
      for (const spec of specs) {
        const scene = await sceneFor(context, spec); const runtime = runtimeFor(context, scene.state);
        assert.equal(runtime.descriptor.runtimeVersion, '3.52.0');
        const preview = previewFor(runtime, scene.state, spec);
        assert.equal(attackContext(runtime, scene.state, spec, preview).evadeEligible, spec.targetId !== 'tank-1');
        if (spec.siege && spec.sideKey === 'player1') {
          assert.throws(() => runtime.query(scene.state, { queryKind: 'blast_template_coverage', pieceId: 'tank-1', weaponName: 'Shock Cannon',
            primaryTargetUnitId: 'near-marines', primaryTargetModelId: 'near-marines-model-3' }), /POINT_BLANK_ENGAGED_TARGET_PROHIBITED/);
        }
        await registerScene(context, spec, scene); cases.push({ id: spec.id, preview });
      }
      const ref = await save('compile.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'consume', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const spec of specs) {
        const branch = await product.branch(spec);
        try {
          const credentials = await branch.native.create(roomId(spec.id), branch.authority);
          await checkpoint(branch);
          const result = await invoke(branch, credentials, 'attack', row => row.pieceId === spec.attackerId && row.weaponName === spec.weaponName,
            () => parametersFor(spec), 'parameterized', spec.sideKey);
          const query = previewFor(branch.runtime, (await read(output + spec.id + '/checkpoint-r0.json')).envelope.state, spec);
          assert.deepEqual(result.preview.core.action, query.result.action);
          cases.push({ id: spec.id, revision: (await checkpoint(branch)).stateRevision });
        } finally { branch.close(); }
      }
      const ref = await save('consume.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'successor', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const spec of specs) {
        const prior = await read(output + spec.id + '/result.json').catch(error => { if (error.code === 'ENOENT') return null; throw error; });
        if (prior) { cases.push(prior); continue; }
        const branch = await product.branch(spec);
        try {
          const credentials = await branch.native.create(roomId(spec.id), branch.authority);
          await settle(branch, credentials);
          await invoke(branch, credentials, 'finish', row => row.pieceId === spec.attackerId && row.actionType === 'finish_activation',
            () => ({}), 'parameterized', spec.sideKey);
          const final = await checkpoint(branch); const state = final.envelope.state;
          const events = state.log.flatMap(row => row.events || []).filter(row => row.type === 'ranged_attack');
          assert.equal(events.length, spec.weaponName === 'Shock Cannon' ? 2 : 1);
          assert.ok(events.every(event => event.stages.evade.eligible === (spec.targetId !== 'tank-1')));
          const saved = { id: spec.id, revision: final.stateRevision, events, fullMatch: false, fullRosterSpend: false, modelCalls: 0 };
          await save(spec.id + '/result.json', saved); cases.push(saved);
        } finally { branch.close(); }
      }
      const ref = await save('successor.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'coldRecovery', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const spec of specs) {
        const branch = await product.branch(spec);
        try {
          await branch.native.restoreDependencies(roomId(spec.id), branch.authority);
          const before = await branch.native.store.loadRoom(roomId(spec.id)); const bundle = await branch.native.store.loadReplayBundle(roomId(spec.id));
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          for (let revision = 0; revision <= before.stateRevision; revision++) {
            const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
            assert.equal(replay.ok, true, JSON.stringify(replay));
            assert.deepEqual(replay.envelope, (await read(output + spec.id + '/checkpoint-r' + revision + '.json')).envelope);
          }
          assert.deepEqual(await branch.native.store.loadRoom(roomId(spec.id)), before);
          cases.push({ id: spec.id, receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true });
        } finally { branch.close(); }
      }
      const ref = await save('cold-recovery.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ gate: 'Tank-engaged-targeting', status: result.status, failures: result.failures.length }));
  if (process.argv.includes('--controls')) {
    const controls = await runProductBoundaryCheck({ directory: path.join(directory, 'controls'), identity: {
      factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
      factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'successor.json',
      contractVersion: 'T28-W3-07-Tank-engagement-boundaries-and-legacy-v1',
    }, steps: [{ name: 'consume', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const spec of specs) {
        const branch = await product.branch(spec);
        try {
          const before = await branch.native.store.loadRoom(roomId(spec.id)); const state = branch.authority.state;
          const preview = previewFor(branch.runtime, state, spec); const raw = rawAction(preview);
          const context = attackContext(branch.runtime, state, spec, preview); const layout = context.mechanicalPlan.chance.layout;
          const rolls = [...Array(layout.hit).fill(6), ...Array(layout.surge).fill(1),
            ...Array(layout.armour).fill(1), ...Array(layout.evade).fill(6)];
          const fixed = (spec.weaponName === 'Shock Cannon' ? branch.runtime.templateAttack : branch.runtime.ranged)
            .resolveChance(state, raw, { chanceReveals: rolls });
          assert.equal(fixed.resolution.stages.evade.eligible, spec.targetId !== 'tank-1');
          assert.equal(fixed.resolution.stages.evade.saves > 0, spec.targetId !== 'tank-1');
          const projection = branch.runtime.query(state, { queryKind: 'characteristic_status_projection', pieceId: 'tank-1' }).result;
          assert.equal(projection.prohibitsRangedTargetingEngagedEnemies, Boolean(spec.siege));
          const noPolicy = structuredClone(state); delete noPolicy.officialModeBoundRangedTargetPolicy;
          assert.throws(() => runtimeFor(branch.context, noPolicy), /MODE_BOUND_RANGED_TARGET_POLICY_SOURCE_MISMATCH/);
          if (spec.id === 'outgoing') {
            const both = structuredClone(state);
            both.pieces.find(row => row.id === 'friendly-marines').models.forEach((model, index) => {
              model.xInches = 18.5 + index % 3 * 1.3; model.yInches = 13 + Math.floor(index / 3) * 1.3;
            });
            assert.throws(() => previewFor(branch.runtime, both, spec), /TARGET_PARAMETER_INVALID|DOMAIN_UNAVAILABLE/);
            const unengaged = structuredClone(state);
            unengaged.pieces.find(row => row.id === 'near-marines').models.forEach((model, index) => {
              model.xInches = 32 + index % 3 * 1.3; model.yInches = 26 + Math.floor(index / 3) * 1.3;
            });
            const ordinary = previewFor(branch.runtime, unengaged, spec);
            assert.equal(attackContext(branch.runtime, unengaged, spec, ordinary).evadeEligible, false);
          }
          let collateral = null;
          if (spec.id === 'siege-outgoing') {
            const alternate = branch.runtime.query(state, { queryKind: 'blast_template_attack_preview', pieceId: 'tank-1',
              parameters: { ...parametersFor(spec), batchOrderUnitIds: ['near-marines', 'far-marines'] } });
            const action = rawAction(alternate);
            assert.equal(action.targetId, 'near-marines');
            const alternativeContext = branch.runtime.templateAttack.inspectContext(state, action);
            const dice = alternativeContext.mechanicalPlan.chance.layout;
            const reveal = [...Array(dice.hit).fill(6), ...Array(dice.surge).fill(1),
              ...Array(dice.armour).fill(1), ...Array(dice.evade).fill(1)];
            collateral = branch.runtime.templateAttack.resolveChance(state, action, { chanceReveals: reveal });
            assert.ok(collateral.resolution.stages.damage.totalDamage > 0);
          }
          assert.deepEqual(await branch.native.store.loadRoom(roomId(spec.id)), before);
          cases.push({ id: spec.id, fixed, collateral, projection, noRoomMutation: true });
        } finally { branch.close(); }
      }
      const ref = await save('controls.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } }, { name: 'coldRecovery', repairRef, openProduct: sourceProduct, check: async () => {
      const cases = [];
      const specs = [
        ...['outgoing', 'incoming'].map(id => ({ folder: 'immortal-indomitable', id,
          room: 'wave2-immortal-indomitable-' + id, release: 'wave3-u83-c84-r50-immortal-indomitable-' + id + '-v1',
          purpose: 'ability_component', options: { includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true,
            weaponDefinitionIds: ['unit:immortal/left-photon-disruptor-assault-phase@1', 'unit:immortal/right-photon-disruptor-assault-phase@1'] } })),
        { folder: 'template-target-reaction', id: 'main-first', room: 'wave3-template-target-reaction-main-first',
          release: 'wave3-u83-c84-r50-template-target-reaction-main-first-v1', purpose: 'ability_component',
          options: { includeRanged: true, includeTemplateAttacks: true, includeTemplateBatchOrder: true, includeTargetReactions: true,
            includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true } },
        { folder: 'zeratul-void-prison', id: 'move', room: 'wave2-zeratul-void-prison-move', release: 'wave3-zeratul-void-prison-move-v1',
          purpose: 'area_ability_component', options: { includeMelee: true } },
      ];
      for (const spec of specs) {
        const prefix = parent + spec.folder + '/' + spec.id + '/'; const authority = await read(prefix + 'authority.json');
        const product = registry(path.join(root, parent, spec.folder)); let native;
        try {
          const context = await product.resolver.resolve({ releaseId: spec.release, purpose: spec.purpose });
          const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state,
            definitionIds: authority.state.officialCharacteristicStatusFamilySourceBundle.definitionIds, ...spec.options });
          const descriptor = context.resources.rulesRuntime;
          assert.equal(runtime.descriptor.runtimeHash, descriptor.runtimeHash);
          native = openWave3EngineeringRoomV1({ directory: path.join(root, prefix), filename: 'room.sqlite',
            rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
          const before = await native.store.loadRoom(spec.room); await native.restoreDependencies(spec.room, authority);
          const bundle = await native.store.loadReplayBundle(spec.room);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const files = (await fs.readdir(path.join(root, prefix))).filter(name => /^checkpoint-r\d+\.json$/.test(name) || name.endsWith('checkpoint.json'));
          const revisions = new Set();
          for (const name of files) {
            const expected = (await read(prefix + name)).envelope;
            if (revisions.has(expected.stateRevision)) continue;
            const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
            assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected); revisions.add(expected.stateRevision);
          }
          assert.deepEqual(await native.store.loadRoom(spec.room), before);
          cases.push({ room: spec.room, version: runtime.descriptor.runtimeVersion, receipts: receipts.length,
            checkpoints: revisions.size, savedRevisions: [...revisions].sort((a, b) => a - b), allEnvelopesExact: true });
        } finally { native?.close(); product.close(); }
      }
      const ref = await save('legacy-control.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } }] });
    console.log(JSON.stringify({ gate: 'controls', status: controls.status, failures: controls.failures.length }));
  }
}
