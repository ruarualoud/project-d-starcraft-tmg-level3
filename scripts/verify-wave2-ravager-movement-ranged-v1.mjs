import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialArmyBuilderQueryPortV1 } from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import { createOfficialReleaseRosterStateV2, refreshOfficialReleaseRosterDerivedStateV2 }
  from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 }
  from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { OFFICIAL_SELECTED_ROSTER_RANGED_FINISH_ACTION_TYPE }
  from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1, commitWave3RangedBatchV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'ravager-movement-ranged/';
const directory = path.join(root, output);
const definitionIds = ['unit:ravager/squadron-any-phase@1'];
const weaponDefinitionIds = ['unit:ravager/plasma-discharge-assault-phase@1'];
const specs = [
  { id: 'move-large', composition: 'large', phase: 'movement' },
  { id: 'small-light', composition: 'small', phase: 'assault', target: 'marines', light: true },
  { id: 'large-light', composition: 'large', phase: 'assault', target: 'marines', light: true },
  { id: 'large-armoured', composition: 'large', phase: 'assault', target: 'marauders', light: false },
];
const roomId = spec => 'wave2-ravager-' + spec.id;
const releaseId = spec => 'wave3-u83-c84-r50-ravager-' + spec.id + '-v1';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
async function saved(name) {
  try { return await read(output + name); }
  catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'remaining-devastating-charge'));
  try {
    return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-remaining-devastating-charge-ravager-v1',
      purpose: 'ability_component' });
  } finally { product.close(); }
}
const runtimeFor = (context, state) => createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: state, definitionIds, weaponDefinitionIds,
  includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true,
});
function candidatesFor(composition) {
  return {
    player1: { sideKey: 'player1', scaleId: 'Skirmish', mineralBudget: 500,
      factionRecordKey: 'tactical_cards:zerg_swarm', tacticalCardRecordKeys: ['tactical_cards:accelerating_creep'],
      units: [{ unitInstanceId: 'ravagers', recordKey: 'army_units:ravager', compositionKind: composition, upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Skirmish', mineralBudget: 500,
      factionRecordKey: 'tactical_cards:raynor_s_raiders', tacticalCardRecordKeys: [], units: [
        { unitInstanceId: 'marines', recordKey: 'army_units:marine', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'marauders', recordKey: 'army_units:marauder', compositionKind: 'small', upgrades: [] },
      ] },
  };
}
async function sceneFor(context, spec) {
  const original = (await read(parent + 'remaining-devastating-charge/ravager/authority.json')).state;
  const candidatesBySide = candidatesFor(spec.composition);
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide, characteristicDefinitionIds: definitionIds,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle });
  const fields = ['engagementScale', 'armyBuildingEngagementScale', 'board', 'officialModelGapTransitPolicy',
    'officialStatusStayInPlayDataBundle', 'officialMissionRuntimeDescriptor', 'supplyLossLedger', 'officialFaqReactionPolicy'];
  let state = { ...Object.fromEntries(fields.map(key => [key, structuredClone(original[key])])), ...setup.state,
    round: 1, phase: spec.phase, activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { ['1:' + spec.phase]: { round: 1, phase: spec.phase, chosenFirstActorSideKey: 'player1' } } };
  state.board.terrain = []; state.board.tokens = []; state.board.effectMarkers = [];
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: piece.id === 'ravagers' ? spec.phase === 'movement' ? 10 : 12 : 20 + index % 3 * 1.4,
      yInches: piece.id === 'ravagers' ? 10 + index * 3.5 : piece.id === 'marines' ? 10 + Math.floor(index / 3) * 1.4 : 4,
    }));
  }
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, audits: setup.state.armyCompositionUpgradeAuditsBySide };
}
function moveParameters(state, distance = 3.75) {
  const models = state.pieces.find(piece => piece.id === 'ravagers').models;
  return { leadingModelId: models[0].id,
    path: [{ xMilliInches: 12000, yMilliInches: 10000, elevation: 'ground', supportTerrainIds: [] }],
    placements: [{ modelId: models[1].id, xMilliInches: 12000, yMilliInches: Math.round((10 + distance) * 1000),
      elevation: 'ground', supportTerrainIds: [], rotationDegrees: 0 }] };
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec) {
    const context = await product.resolver.resolve({ releaseId: releaseId(spec), purpose: 'ability_component' });
    const authority = await read(output + spec.id + '/authority.json');
    const runtime = runtimeFor(context, structuredClone(authority.state));
    assert.deepEqual(runtime.descriptor, await read(output + spec.id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, spec.id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(native, spec) {
  const current = await native.store.loadRoom(roomId(spec));
  await save(spec.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
const shotEvent = state => state.log.flatMap(row => row.events || [])
  .find(row => row.type === 'ranged_attack' && row.pieceId === 'ravagers');
function poolParameters(domain) {
  const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
  const field = schema.required[0];
  const value = schema[field];
  return { [field]: value.items ? value.items.enum.slice(0, value.maxItems) : value.enum[0] };
}
function fixedShot(runtime, initial, spec) {
  let state = structuredClone(initial);
  const trace = [];
  for (let step = 0; step < 24; step++) {
    const event = shotEvent(state);
    if (event && !state.pendingOfficialRangedPrecisionChoice && !state.pendingCurrentProductRangedCasualtyChoice) {
      const modelCount = spec.composition === 'large' ? 2 : 1;
      assert.equal(event.stages.hit.dice, modelCount * 4);
      assert.equal(event.stages.effects.surgeMatched, spec.light);
      assert.equal(event.stages.effects.bypassedArmourHits, spec.light ? 4 : 0);
      assert.equal(event.stages.damage.totalDamage, spec.light ? 4 : 0);
      return { event, trace };
    }
    const menu = runtime.enumerate(state);
    const firstWeapon = !state.pendingOfficialRangedPrecisionChoice && !state.pendingCurrentProductRangedCasualtyChoice;
    const domain = firstWeapon
      ? menu.parameterDomains.find(row => row.pieceId === 'ravagers' && row.weaponName === 'Plasma Discharge')
      : menu.parameterDomains[0];
    const parameters = firstWeapon ? { targetUnitId: spec.target }
      : domain ? poolParameters(domain) : null;
    const action = domain ? runtime.instantiate(state, domain, parameters).action
      : Object.fromEntries(Object.entries(menu.candidates[0])
        .filter(([key]) => !['isEnabled', 'disabledReason', 'score', 'details'].includes(key)));
    const rolls = Array(action.chance?.count || 0).fill(6);
    const applied = runtime.apply(state, action, { chanceReveals: rolls });
    state = applied.state;
    trace.push({ actionType: action.actionType, rolls, events: applied.events });
  }
  assert.fail('fixed weapon stages exceeded the declared bound');
}
function assertShot(event, spec) {
  assert.equal(event.weaponName, 'Plasma Discharge');
  assert.equal(event.stages.hit.dice, spec.composition === 'large' ? 8 : 4);
  assert.deepEqual(event.stages.hit.thresholdByDieIndex, Array(event.stages.hit.dice).fill(3));
  assert.equal(event.stages.damage.damagePerDie, 1);
  assert.equal(event.stages.effects.surgeMatched, spec.light);
  const expectedSurge = spec.light ? Math.ceil(event.stages.effects.surgeRolls[0] / 2) + 1 : 0;
  assert.equal(event.stages.effects.bypassedArmourHits, Math.min(event.stages.hit.hits, expectedSurge));
  assert.equal(event.stages.damage.totalDamage,
    event.stages.hit.hits - event.stages.armour.saves - event.stages.evade.saves);
  return { dice: event.stages.hit.dice, hitThreshold: 3,
    surgeMatched: event.stages.effects.surgeMatched, bypassedArmourHits: event.stages.effects.bypassedArmourHits,
    damage: event.stages.damage.totalDamage, casualties: event.casualtyModelIds.length,
    supplyBefore: event.currentSupplyBefore, supplyAfter: event.currentSupplyAfter };
}

await fs.mkdir(directory, { recursive: true });
if (process.argv.includes('--capture-query-gap')) {
  const context = await sourceProduct();
  const scene = await sceneFor(context, specs[0]);
  const runtime = runtimeFor(context, scene.state);
  assert.throws(() => runtime.query(scene.state, { queryKind: 'coherency_after_candidate_placement',
    pieceId: 'ravagers', actionType: 'move', parameters: moveParameters(scene.state) }),
  /CHARACTERISTIC_STATUS_QUERY_KIND_UNSUPPORTED/);
  await save('query-gap-red.json', { actualFactoryInvoked: true, oldRuntimeVersion: runtime.descriptor.runtimeVersion,
    ruleAlreadyInMovementProfile: scene.state.officialActionRouteCatalogue.units.find(row => row.pieceId === 'ravagers'),
    rejectedQueryKind: 'coherency_after_candidate_placement', modelCalls: 0 });
  console.log('actual component semantic movement query gap captured');
} else {
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'query-gap-red.json',
  contractVersion: 'T28-W3-07-ravager-squadron-and-plasma-ir-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const red = await read(output + 'query-gap-red.json');
    assert.equal(red.actualFactoryInvoked, true);
    const record = context.dataset.recordsByKey['army_units:ravager'];
    const squadron = record.payload.upgrades.find(row => row.name === 'Squadron');
    const plasma = record.payload.upgrades.find(row => row.name === 'Plasma Discharge');
    assert.equal(squadron.description, 'This Unit’s Horizontal Coherency is 4".');
    assert.equal(plasma.description, 'RANGE: 12 | TARGET: Ground | RoA: 4 | HIT: 3+ | DMG: 1\nSURGE: Light (D3+1)');
    const port = createOfficialArmyBuilderQueryPortV1({ unitCompositionUpgradeDataBundle: context.resources.armyBuilder,
      releaseContext: context });
    const preflight = [];
    for (const composition of ['small', 'large']) for (const candidate of Object.values(candidatesFor(composition))) {
      const verdict = port.evaluateRosterCandidate(candidate);
      assert.equal(verdict.status, 'legal', JSON.stringify(verdict));
      preflight.push({ composition, sideKey: candidate.sideKey, receiptHash: verdict.receiptHash });
    }
    const ref = await save('read.json', { squadron, plasma, preflight, sourcePayloadHash: record.payloadHash,
      hitPoolRuleRef: 'rules_sections:iuUyObNTQ2M8xK4IUqzC/items/7/subItems/3/content/0/value' });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef: output + 'parameter-contract-fixture-repair.json', openProduct: sourceProduct, check: async context => {
    const cases = [];
    for (const spec of specs) {
      const cached = await saved(spec.id + '/compiled.json');
      if (cached) { cases.push(cached); continue; }
      const scene = await sceneFor(context, spec);
      const runtime = runtimeFor(context, scene.state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.25.0');
      assert.deepEqual(runtime.weaponBundle.definitionIds, weaponDefinitionIds);
      const characteristic = runtime.query(scene.state, { queryKind: 'characteristic_status_projection', pieceId: 'ravagers' });
      assert.equal(characteristic.result.horizontalCoherencyMilliInches, 4000);
      const movementProfile = scene.state.officialActionRouteCatalogue.units.find(row => row.pieceId === 'ravagers').movementProfile;
      assert.equal(movementProfile.currentDeploySpeedInches, spec.composition === 'large' ? 4 : 8);
      assert.equal(movementProfile.horizontalCoherencyInches, 4);
      const profile = scene.state.officialAttackProfileCatalogue.profilesByProfileKey['army_units:ravager::assault::Plasma Discharge'];
      assert.equal(profile.range.normalRangeInches, 12); assert.equal(profile.rateOfAttack, 4);
      assert.equal(profile.hitThreshold, 3); assert.equal(profile.damage, 1);
      assert.deepEqual(profile.surge, { targetTags: ['light'], diceExpression: 'D3+1' });
      if (spec.phase === 'movement') {
        const parameters = moveParameters(scene.state);
        const query = runtime.query(scene.state, { queryKind: 'coherency_after_candidate_placement',
          pieceId: 'ravagers', actionType: 'move', parameters });
        assert.equal(query.result.action.sourceAction.actionType, 'move');
        assert.throws(() => runtime.query(scene.state, { queryKind: 'legal_full_path_movement', pieceId: 'ravagers',
          actionType: 'move', parameters: moveParameters(scene.state, 4.01) }), /MODEL_BASE_GEOMETRY_WHOLLY_WITHIN_REQUIRED/);
        assert.throws(() => runtime.query(scene.state, { queryKind: 'legal_full_path_movement', pieceId: 'ravagers',
          actionType: 'move', parameters: { ...parameters, placements: [] } }), /PLACEMENT|MODEL/);
        assert.throws(() => runtime.query(scene.state, { queryKind: 'legal_full_path_movement', pieceId: 'ravagers',
          actionType: 'move', domainId: 'caller-domain', parameters }), /QUERY_PARAMETERS_INVALID/);
        assert.throws(() => runtime.query(scene.state, { queryKind: 'legal_full_path_movement', pieceId: 'ravagers',
          actionType: 'move', parameters: { ...parameters, placements: [...parameters.placements, ...parameters.placements] } }),
        /SELECTED_SPATIAL_PLACEMENT_DENOMINATOR_INVALID/);
        assert.throws(() => runtime.query(scene.state, { queryKind: 'legal_full_path_movement', pieceId: 'ravagers',
          actionType: 'move', parameters: { ...parameters,
            path: [{ xMilliInches: 14400, yMilliInches: 10000, elevation: 'ground', supportTerrainIds: [] }] } }),
        /SELECTED_SPATIAL_PATH_EXCEEDS_SPEED/);
        await save(spec.id + '/query.json', { characteristic, movement: query });
      } else {
        assert.throws(() => runtime.query(scene.state, { queryKind: 'legal_full_path_movement', pieceId: 'ravagers',
          actionType: 'move', parameters: {} }), /CHARACTERISTIC_SPATIAL_QUERY_DOMAIN_UNAVAILABLE/);
        await save(spec.id + '/fixed.json', fixedShot(runtime, scene.state, spec));
      }
      const descriptorRef = await save(spec.id + '/runtime.json', runtime.descriptor);
      const product = registry();
      try {
        const m = context.manifest;
        product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(spec), dataset: context.dataset,
          snapshot: context.snapshot, sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef,
          snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef, referenceSources: m.source.references,
          sourcePolicy: m.source.policy, components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: '3.25.0',
            integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
        const resolved = await product.resolver.resolve({ releaseId: releaseId(spec), purpose: 'ability_component' });
        await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state: scene.state,
          scenario: { scale: 500, round: 1, phase: spec.phase, placementAndPhaseDeclared: true,
            fullMatch: false, nativeDice: true, candidatesBySide: scene.candidatesBySide, actualBuilderAudits: scene.audits } }));
      } finally { product.close(); }
      const value = { id: spec.id, modelCount: spec.composition === 'large' ? 2 : 1, sourceIRRegistered: true };
      await save(spec.id + '/compiled.json', value); cases.push(value);
    }
    const ref = await save('compile.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const cached = await saved(spec.id + '/consume.json');
      if (cached) { cases.push(cached); continue; }
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec), branch.authority);
        const before = await checkpoint(branch.native, spec);
        let value;
        if (spec.phase === 'movement') {
          const parameters = moveParameters(before.envelope.state);
          const query = branch.runtime.query(before.envelope.state, { queryKind: 'legal_full_path_movement',
            pieceId: 'ravagers', actionType: 'move', parameters });
          assert.deepEqual(await branch.native.store.loadRoom(roomId(spec)), before);
          const applied = await branch.native.commit({ roomId: roomId(spec), credential: credentials.player1, operationKey: 'move',
            select: row => row.actionType === 'move' && row.pieceId === 'ravagers', parameters: () => parameters });
          assert.deepEqual(query.result.action, applied.preview.core.action);
          const current = await checkpoint(branch.native, spec);
          const models = current.envelope.state.pieces.find(piece => piece.id === 'ravagers').models;
          assert.deepEqual(models.map(model => [model.xInches, model.yInches]), [[12, 10], [12, 13.75]]);
          value = { id: spec.id, revision: current.stateRevision, actualModelPositions: models.map(model => ({
            id: model.id, xInches: model.xInches, yInches: model.yInches })), horizontalDistanceInches: 3.75,
            queryEqualsNative: true, ordinaryMoveConsumed: true };
        } else {
          const shot = await commitWave3RangedBatchV1({ directory: path.join(directory, spec.id),
            native: branch.native, runtime: branch.runtime, roomId: roomId(spec), credentials,
            attackerSideKey: 'player1', attackerPieceId: 'ravagers', targetPieceId: spec.target,
            weaponName: 'Plasma Discharge', operationKey: 'plasma', selectPoolParameters: poolParameters });
          await checkpoint(branch.native, spec);
          assert.equal(shot.committed.preview.core.action.sourceDefinitionId, weaponDefinitionIds[0]);
          value = { id: spec.id, revision: shot.after.stateRevision, ...assertShot(shot.event, spec),
            event: shot.event, queryEqualsNative: true };
        }
        await save(spec.id + '/consume.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const cached = await saved(spec.id + '/successor.json');
      if (cached) { cases.push(cached); continue; }
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec), branch.authority);
        const before = await checkpoint(branch.native, spec);
        const menu = branch.runtime.enumerate(before.envelope.state);
        const finish = menu.parameterDomains.find(row => ['finish_activation', OFFICIAL_SELECTED_ROSTER_RANGED_FINISH_ACTION_TYPE].includes(row.actionType));
        assert.ok(finish, 'completed action must have ordinary activation successor');
        await branch.native.commit({ roomId: roomId(spec), credential: credentials.player1, operationKey: 'finish',
          select: row => row.domainId === finish.domainId, parameters: () => ({}) });
        const current = await checkpoint(branch.native, spec);
        assert.equal(current.envelope.state.activeSideKey, 'player2');
        assert.ok(branch.runtime.enumerate(current.envelope.state).parameterDomains.some(row => row.pieceId === 'marines' || row.pieceId === 'marauders'));
        const ref = await save(spec.id + '/successor.json', { id: spec.id, revision: current.stateRevision,
          nextSide: 'player2', nextMenuAvailable: true });
        cases.push({ id: spec.id, ref });
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        await branch.native.restoreDependencies(roomId(spec), branch.authority);
        const before = await branch.native.store.loadRoom(roomId(spec));
        const bundle = await branch.native.store.loadReplayBundle(roomId(spec));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const files = (await fs.readdir(path.join(directory, spec.id)))
          .filter(name => /^checkpoint-r\d+\.json$|-checkpoint\.json$|-before\.json$/u.test(name));
        const revisions = new Set();
        for (const file of files) {
          const expected = (await read(output + spec.id + '/' + file)).envelope;
          assert.ok(expected);
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
          revisions.add(expected.stateRevision);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(spec)), before);
        cases.push({ id: spec.id, receipts: receipts.length, savedCheckpointFiles: files.length,
          uniqueRevisions: revisions.size, replayExact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;

if (result.status === 'passed' && process.argv.includes('--legacy-control')) {
  const legacySpecs = [
    { source: 'place-heal/blink-large-after', roomId: 'wave3-place-heal-blink-large-after', options: { definitionIds: [] } },
    { source: 'rapid-ingress-producer/before', roomId: 'wave3-rapid-ingress-producer-before',
      options: { definitionIds: ['unit:immortal/for-the-ancients-assault-phase@1'],
        weaponDefinitionIds: ['unit:immortal/left-photon-disruptor-assault-phase@1', 'unit:immortal/right-photon-disruptor-assault-phase@1'],
        includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true, includePointDefenseChoices: true } },
    { source: 'immortal-photon-weapons/sample-1', roomId: 'wave2-immortal-photon-sample-1', sharedAuthority: true,
      options: { definitionIds: [], includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true,
        includeArmourReactions: true,
        weaponDefinitionIds: ['unit:immortal/left-photon-disruptor-assault-phase@1', 'unit:immortal/right-photon-disruptor-assault-phase@1'] } },
  ];
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory, 'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'query-gap-red.json',
    contractVersion: 'T28-W3-07-semantic-spatial-query-legacy-v1',
  }, steps: [{ name: 'coldRecovery', openProduct: async () => ({}), check: async () => {
    const cases = [];
    for (const spec of legacySpecs) {
      const sourceDirectory = path.join(root, parent, spec.source);
      await fs.access(path.join(sourceDirectory, 'room.sqlite'));
      const sourceBase = spec.sharedAuthority ? parent + path.dirname(spec.source) : parent + spec.source;
      const authority = await read(sourceBase + '/authority.json');
      const product = registry(path.dirname(sourceDirectory));
      let native;
      try {
        const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: 'ability_component' });
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: structuredClone(authority.state), ...spec.options });
        assert.deepEqual(runtime.descriptor, await read(sourceBase + '/runtime.json'));
        native = openWave3EngineeringRoomV1({ directory: sourceDirectory, filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        await native.restoreDependencies(spec.roomId, authority);
        const before = await native.store.loadRoom(spec.roomId);
        const bundle = await native.store.loadReplayBundle(spec.roomId);
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const files = (await fs.readdir(sourceDirectory)).filter(name => /checkpoint(?:-r\d+)?\.json$/u.test(name));
        const revisions = new Set();
        for (const file of files) {
          const expected = (await read(parent + spec.source + '/' + file)).envelope;
          assert.ok(expected);
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
          assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
          revisions.add(expected.stateRevision);
        }
        assert.deepEqual(await native.store.loadRoom(spec.roomId), before);
        assert.ok(revisions.size > 0);
        cases.push({ source: spec.source, receipts: receipts.length, uniqueRevisions: revisions.size,
          descriptorExact: true, replayExact: true });
      } finally { native?.close(); product.close(); }
    }
    const ref = await save('legacy-control.json', { cases }); return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ legacyStatus: legacy.status }));
}
}
