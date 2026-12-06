import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createOfficialReleaseResolverV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 }
  from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialRespawnMorphDataBundleV1, getOfficialRespawnCarrierV1 }
  from '../packages/source-data/official-respawn-morph-data-bundle-v1.mjs';
import { getOfficialModelBaseGeometryProfileV1 }
  from '../packages/source-data/official-model-base-geometry-data-bundle-v1.mjs';
import { resolveOfficialMorphAvailabilityV1, resolveOfficialRespawnModelsV1 }
  from '../packages/rule-atoms/official-respawn-morph-rules-kernel-v1.mjs';
import { resolveOfficialDevelopmentTrancheFixtureRootV1 }
  from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import { createOfficialMarineChargeFixtureV2 } from './support/official-marine-charge-fixture-v2.mjs';
import { openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'cocoon-spawn-larva/';
const directory = path.join(root, output);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
const gate = await read(output + 'verification/boundary.json');
assert.equal(gate.status, 'passed');
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'compatibility'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'cold-recovery.json',
  contractVersion: 'T28-W3-07-Cocoon-legacy-respawn-and-Rapid-v1',
}, steps: [
  { name: 'consume', repairRef, openProduct: async () => {
    const fixtureRoot = await resolveOfficialDevelopmentTrancheFixtureRootV1({ root });
    return createOfficialMarineChargeFixtureV2({ root: fixtureRoot, runtimeHash: '0'.repeat(64) });
  }, check: async fixture => {
    const bundle = createOfficialRespawnMorphDataBundleV1({ dataset: fixture.dataset });
    assert.equal(bundle.schema, 'starcraft_tmg_official_respawn_morph_data_bundle_v1');
    const carrier = getOfficialRespawnCarrierV1(bundle, 'army_units:swarmling__zergling_');
    assert.equal(carrier.baseRespawnValue, 2); assert.equal(carrier.onCreepRespawnValue, 3);
    assert.equal(bundle.currentRespawnCarriers.length, 1); assert.equal(bundle.currentMorphCarriers.length, 0);
    assert.throws(() => getOfficialRespawnCarrierV1(bundle, 'tactical_cards:cocoon'), /CURRENT_CARRIER_REQUIRED/);
    const geometry = getOfficialModelBaseGeometryProfileV1(bundle.modelBaseGeometryDataBundle, carrier.recordKey);
    const source = fixture.dataset.recordsByKey[carrier.recordKey];
    const cases = [];
    for (const onCreep of [false, true]) {
      const alive = onCreep ? 3 : 4;
      const state = fixture.battleState({ round: 2, activeSideKey: 'player1' });
      state.phase = 'movement'; state.board.terrain = [];
      const piece = { id: 'swarm', sideKey: 'player1', officialUnitRecordKey: carrier.recordKey,
        sourceRecordHash: source.sourceRecordHash, officialPayloadHash: source.payloadHash,
        currentModels: alive, maxModels: 18, currentSupply: 0,
        isOnField: true, isInReserves: false, isDestroyed: false, combatTags: ['biological', 'light', 'ground'],
        derivedKeywords: onCreep ? ['on_creep'] : [], destroyedModelIds: [],
        models: Array.from({ length: 18 }, (_, index) => ({ id: 'old-z-' + (index + 1),
          xInches: 10, yInches: 10 + index * 3, baseShape: geometry.baseShape,
          baseWidthInches: geometry.baseWidthMilliInches / 1000, baseDepthInches: geometry.baseDepthMilliInches / 1000,
          baseRotationDegrees: 0, elevation: 'ground', supportTerrainIds: [], adjacentAccessPointIds: [],
          isOnField: index < alive, isDestroyed: index >= alive })) };
      piece.destroyedModelIds = piece.models.filter(row => row.isDestroyed).map(row => row.id);
      state.pieces = [piece]; state.officialRespawnMorphDataBundle = bundle;
      const trigger = { type: 'special_ability_resolved', sideKey: 'player1', pieceId: 'swarm',
        abilityName: carrier.definitionName, abilityDefinitionHash: carrier.definitionHash,
        effectKeyword: 'RESPAWN', baseRespawnValue: 2, onCreepRespawnValue: 3 };
      state.log = [{ type: 'declared_legacy_effect_witness', events: [trigger] }];
      const count = onCreep ? 3 : 2;
      const diameter = geometry.baseWidthMilliInches;
      const points = [[10000 + diameter, 10000], [10000 - diameter, 10000], [10000, 10000 - diameter]];
      const returnedModelIds = piece.destroyedModelIds.slice(0, count);
      const input = { state, respawnMorphDataBundle: bundle, procedureKind: 'respawn_models', pieceId: 'swarm',
        rulesOwnedRespawnRequested: true, triggerEventHash: hash(trigger), placementPlan: { returnedModelIds,
          placements: returnedModelIds.map((modelId, index) => ({ modelId, contactModelId: 'old-z-1',
            xMilliInches: points[index][0], yMilliInches: points[index][1], rotationDegrees: 0 })) } };
      const original = structuredClone(state); const resolved = resolveOfficialRespawnModelsV1(input);
      assert.equal(resolved.respawnLimit, count); assert.equal(resolved.currentModelsAfter, 6);
      assert.equal(resolved.currentSupplyAfter, 0); assert.equal(resolved.currentSupplyBefore, 0);
      assert.deepEqual(resolveOfficialRespawnModelsV1({ ...input, sourceDefinitionId: 'irrelevant-new-id' }), resolved);
      assert.deepEqual(state, original);
      cases.push({ onCreep, limit: count, modelsAfter: 6, supply: 0, resultHash: resolved.resultHash,
        newCarrierSelectionDoesNotChangeLegacy: true });
    }
    const morph = resolveOfficialMorphAvailabilityV1({ respawnMorphDataBundle: bundle,
      procedureKind: 'morph_availability', rulesOwnedAvailabilityRequested: true });
    assert.equal(morph.currentCarrierCount, 0); assert.equal(morph.actionAvailable, false);
    const ref = await save('legacy-respawn-controls.json', { cases, bundleHash: bundle.bundleHash,
      frozenSourceAudit: fixture.sourceLockAudit, noCurrentMorphCarrier: true, directKernelScope: true,
      scenario: 'declared old RESPawn witness and empty terrain; not a new Room/game result', modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct: async () => ({}), check: async () => {
    const folder = parent + 'rapid-ingress-producer/';
    const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(root, folder, 'releases.sqlite') });
    const resolver = createOfficialReleaseResolverV2({ store, loadArtifact: read });
    const cases = [];
    try {
      for (const id of ['before', 'after']) {
        const prefix = folder + id + '/'; const authority = await read(prefix + 'authority.json');
        const context = await resolver.resolve({ releaseId: 'wave3-u83-c84-r50-rapid-ingress-producer-' + id + '-v1', purpose: 'ability_component' });
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state,
          definitionIds: ['unit:immortal/for-the-ancients-assault-phase@1'],
          weaponDefinitionIds: ['unit:immortal/left-photon-disruptor-assault-phase@1', 'unit:immortal/right-photon-disruptor-assault-phase@1'],
          includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true, includePointDefenseChoices: true });
        assert.deepEqual(runtime.descriptor, await read(prefix + 'runtime.json'));
        const native = openWave3EngineeringRoomV1({ directory: path.join(root, prefix), filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
        try {
          const key = 'wave3-rapid-ingress-producer-' + id;
          const before = await native.store.loadRoom(key);
          await native.restoreDependencies(key, authority);
          const replayBundle = await native.store.loadReplayBundle(key);
          const receipts = replayBundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const checkpoints = (await fs.readdir(path.join(root, prefix))).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
          for (const file of checkpoints) {
            const expected = (await read(prefix + file)).envelope;
            const replay = native.engine.replay({ initialEnvelope: replayBundle.initialEnvelope, journal: receipts.slice(0, expected.stateRevision) });
            assert.equal(replay.ok, true, JSON.stringify(replay)); assert.deepEqual(replay.envelope, expected);
          }
          assert.deepEqual(await native.store.loadRoom(key), before);
          cases.push({ id, revision: before.stateRevision, receipts: receipts.length, checkpoints: checkpoints.length,
            envelopesExact: true, originalRoomUnchanged: true });
        } finally { native.close(); }
      }
    } finally { store.close(); }
    const ref = await save('rapid-compatibility.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ gate: 'cocoon-legacy-compatibility', status: result.status, failures: result.failures.length }));

if (process.argv.includes('--cycle-controls')) {
  const cycles = await runProductBoundaryCheck({ directory: path.join(directory, 'cycle-controls'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'after/checkpoint-r3.json',
    contractVersion: 'T28-W3-07-Cocoon-card-and-named-ability-cycle-v1',
  }, steps: [{ name: 'consume', repairRef, openProduct: async () => {
    const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
    const resolver = createOfficialReleaseResolverV2({ store, loadArtifact: read });
    const context = await resolver.resolve({ releaseId: 'wave3-cocoon-spawn-larva-after-v1-current', purpose: 'area_ability_component' });
    const authority = await read(output + 'after/current-factory/authority.json');
    return { context, authority, runtime: createOfficialCharacteristicStatusComponentRuntimeV2({
      context, spatialState: authority.state, definitionIds: [] }), close: () => store.close() };
  }, check: async product => {
    const definitionId = 'card:cocoon/spawn-larva-any@1';
    const produced = (await read(output + 'after/respawned.json')).envelope.state;
    const actual = (await read(output + 'after/checkpoint-r3.json')).envelope.state;
    const hasDomain = state => product.runtime.enumerate(state).parameterDomains.some(row => row.definitionId === definitionId && row.pieceId === 'swarm');
    assert.equal(hasDomain(produced), false);
    const sameRound = structuredClone(produced);
    sameRound.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:cocoon').readiness = 'ready';
    const model = sameRound.pieces.find(row => row.id === 'swarm').models.find(row => !row.isDestroyed);
    const actor = sameRound.pieces.find(row => row.id === 'swarm');
    model.isDestroyed = true; model.isOnField = false; model.remainingWounds = 0; model.damage = 1;
    actor.currentModels -= 1; actor.destroyedModelIds.push(model.id);
    assert.equal(actor.currentModels, 5); assert.equal(actor.currentSupply, 0);
    assert.equal(hasDomain(sameRound), false, 'ready card cannot bypass same-unit named Active once-per-round history');
    const cleaned = product.runtime.lifecycle(actual, { eventKind: 'cleanup_and_refresh' }).state;
    assert.equal(cleaned.cardResources.player1.find(row => row.officialCardRecordKey === 'tactical_cards:cocoon').readiness, 'ready');
    assert.deepEqual(cleaned.unitLifecycleUseHistory, actual.unitLifecycleUseHistory);
    const repeated = product.runtime.lifecycle(cleaned, { eventKind: 'cleanup_and_refresh' }).state;
    const { log: cleanLog, ...cleanFacts } = cleaned;
    const { log: repeatedLog, ...repeatedFacts } = repeated;
    assert.deepEqual(repeatedFacts, cleanFacts);
    const nextRound = structuredClone(sameRound);
    nextRound.round = 2; nextRound.phase = 'movement'; nextRound.activeSideKey = 'player1';
    nextRound.phaseFirstActorByRound['2:movement'] = { round: 2, phase: 'movement', chosenFirstActorSideKey: 'player1' };
    delete nextRound.selectedRosterActivationWindow;
    for (const piece of nextRound.pieces) piece.activatedPhases = { movement: false, assault: false, combat: false };
    assert.equal(hasDomain(nextRound), true, 'prior round use must not become once-per-game');
    const ref = await save('cycle-controls.json', { exhaustedCardUnavailable: true, sameRoundNamedUseStillBlocksWhenCardReady: true,
      refreshReady: true, historyRetained: true, repeatedCleanupGameplayFactsExact: true,
      nextRoundAbilityAvailable: true, declaredAdditionalCasualty: true, declaredNextRoundWindow: true,
      cleanupScope: 'actual Root callback on real Native terminal activation state', cleanupNativeTransitions: 0,
      noRoomWrites: true, modelCalls: 0 });
    return { evidenceRef: ref, checkpointRef: ref };
  } }] });
  console.log(JSON.stringify({ gate: 'cocoon-cycle-controls', status: cycles.status, failures: cycles.failures.length }));
}
