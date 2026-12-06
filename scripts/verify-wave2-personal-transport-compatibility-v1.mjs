import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { resolveOfficialDevelopmentTrancheFixtureRootV1 } from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import { createOfficialMarineChargeFixtureV2 } from './support/official-marine-charge-fixture-v2.mjs';
import { createOfficialReserveLifecycleDataBundleV1 } from '../packages/source-data/official-reserve-lifecycle-data-bundle-v1.mjs';
import { createOfficialUnitCardSupplyDataBundleV1 } from '../packages/source-data/official-unit-card-supply-data-bundle-v1.mjs';
import { resolveOfficialReturnToReservesV1 } from '../packages/rule-atoms/official-reserve-lifecycle-rules-kernel-v1.mjs';
import { openOfficialReserveLifecycleRulesPendingV1, enumerateOfficialReserveLifecycleRulesV1, instantiateOfficialReserveLifecycleRulesV1, applyOfficialReserveLifecycleRulesV1, applyOfficialReserveLifecyclePieceMutationV1 } from '../packages/rule-atoms/official-reserve-lifecycle-rules-executor-v1.mjs';
import { createOfficialReleaseResolverV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { openOfficialSelectedRosterAfterActionWindowV1 } from '../packages/product-composition/official-selected-roster-ability-runtime-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = 'build/ticket-28-wave2-capabilities-20261113-v1/void-seeker-personal-transport/';
const directory = path.join(root, output);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
async function save(name, value) { await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n'); return output + name; }
async function oldProduct() {
  const priorAuthority = await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json');
  const previous = { runtimeHash: priorAuthority.state.supplyLossLedger.rulesRuntimeHash,
    reserveLifecycleDataBundle: priorAuthority.state.officialReserveLifecycleDataBundle };
  const fixtureRoot = await resolveOfficialDevelopmentTrancheFixtureRootV1({ root });
  return { previous, fixture: await createOfficialMarineChargeFixtureV2({ root: fixtureRoot, runtimeHash: previous.runtimeHash }) };
}
async function currentProduct() {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
  const resolver = createOfficialReleaseResolverV2({ store, loadArtifact: read });
  const authority = await read(output + 'single/authority.json');
  const context = await resolver.resolve({ releaseId: 'wave3-personal-transport-single-v1', purpose: 'area_ability_component' });
  const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: structuredClone(authority.state), definitionIds: authority.state.officialCharacteristicStatusFamilySourceBundle.definitionIds });
  return { authority, runtime, close: () => store.close() };
}
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'compatibility'), identity: {
  factoryModule: 'scripts/support/official-marine-charge-fixture-v2.mjs', factoryExport: 'createOfficialMarineChargeFixtureV2',
  sourceRef: 'content/official-development-tranche-s75-111-source-lock-v1.json', contractVersion: 'T28-W3-07-Personal-Transport-shared-reserve-consumer-v1',
}, steps: [
  { name: 'read', repairRef, openProduct: oldProduct, check: async ({ fixture, previous }) => {
    const bundle = createOfficialReserveLifecycleDataBundleV1({ dataset: fixture.dataset, gameplayDataBundle: fixture.gameplayDataBundle });
    assert.deepEqual(bundle, previous.reserveLifecycleDataBundle);
    const unitBundle = createOfficialUnitCardSupplyDataBundleV1({ dataset: fixture.dataset });
    const points = Array.from({ length: 6 }, (_, i) => ({ xInches: 5 + i % 3 * 1.5, yInches: 5 + Math.floor(i / 3) * 1.5 }));
    const state = fixture.battleState({ round: 2, pieces: [
      { id: 'p1-marine', sideKey: 'player1', positions: points },
      { id: 'p2-marine', sideKey: 'player2', positions: points.map(p => ({ xInches: p.xInches + 25, yInches: p.yInches + 15 })) },
    ] });
    Object.assign(state, { rulesProcedureMode: true, officialReserveLifecycleDataBundle: bundle, officialUnitCardSupplyDataBundle: unitBundle, reserveLifecycleHistory: [] });
    const actor = state.pieces[0];
    Object.assign(actor, { selectedUpgradeNames: ['Stimpack'], damageMarker: 2, statuses: ['buff_speed_1'], combatEffects: [{ id: 'round-effect', expiresAt: 'end_of_round' }] });
    actor.activatedPhases.movement = true;
    state.board.tokens.push({ id: 'left-token', leftOnBattlefieldByPieceId: actor.id, stayInPlay: false }, { id: 'stay-token', leftOnBattlefieldByPieceId: actor.id, stayInPlay: true });
    state.board.effectMarkers.push({ id: 'left-marker', leftOnBattlefieldByPieceId: actor.id, stayInPlay: false }, { id: 'timed-marker', affectedPieceId: actor.id, expiresAt: 'end_of_round' });
    const opened = openOfficialReserveLifecycleRulesPendingV1(state, { procedureKind: 'return_to_reserves', sideKey: 'player1', rulesDenominatorComplete: true,
      pieceId: actor.id, triggerReceiptHash: 'b'.repeat(64), triggerAuthority: 'rule_effect_resolution' });
    const dataHash = hash(fixture.gameplayDataBundle);
    const matchBinding = { bindingHash: 'slice-96-reserve-lifecycle-binding', dataSnapshotHash: dataHash,
      rulesRuntimeBinding: { runtimeHash: previous.runtimeHash }, dependencies: { dataSnapshot: { contentHash: dataHash } } };
    const options = { matchBinding };
    const domain = enumerateOfficialReserveLifecycleRulesV1(opened.state, options).parameterDomains[0];
    const prepared = instantiateOfficialReserveLifecycleRulesV1(opened.state, domain, { choiceId: domain.constraints.choices[0].choiceId }, options);
    const applied = applyOfficialReserveLifecycleRulesV1(opened.state, prepared.action, options);
    const returned = applied.state.pieces[0];
    assert.equal(returned.isInReserves, true); assert.equal(returned.isOnField, false); assert.equal(returned.isDestroyed, false);
    assert.equal(returned.models.every(model => model.isOnField === false && !Object.hasOwn(model, 'xInches')), true);
    assert.equal(returned.damageMarker, 2); assert.deepEqual(returned.selectedUpgradeNames, ['Stimpack']);
    assert.deepEqual(returned.statuses, actor.statuses); assert.deepEqual(returned.combatEffects, actor.combatEffects);
    assert.deepEqual(returned.activatedPhases, actor.activatedPhases);
    assert.deepEqual(applied.state.board.tokens.map(row => row.id), ['stay-token']);
    assert.deepEqual(applied.state.board.effectMarkers.map(row => row.id), ['timed-marker']);
    assert.equal(applied.state.officialRoundSupplyState.onTableSupplyBySide.player1, 0);
    assert.equal(applied.state.officialRoundSupplyState.availableSupplyBySide.player1, state.officialRoundSupplyState.availableSupplyBySide.player1 + 1);
    const ref = await save('legacy-reserve-consumer.json', { sourceBundleExactlyMatchesSavedAuthority: true,
      actualOldExecutorApplied: true, legacyArtifactIdContractRetained: true, damageTimedEffectsActivationRetained: true,
      supplyRecomputed: true, nativeTransitions: 0, modelCalls: 0 }); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct: currentProduct, check: async ({ authority, runtime }) => {
    const current = structuredClone(authority.state);
    const actor = current.pieces.find(row => row.id === 'stalker1');
    current.board.tokens.push({ tokenId: 'owned-stay', createdByPieceId: actor.id, stayInPlay: true },
      { tokenId: 'owned-remove', createdByPieceId: actor.id, stayInPlay: false },
      { tokenId: 'other-source', createdByPieceId: 'zeratul1', stayInPlay: false });
    const bundle = current.officialPersonalTransportSourceBundle.reserveRules;
    const returned = resolveOfficialReturnToReservesV1({ state: current, pieceId: actor.id,
      reserveLifecycleDataBundle: bundle, unitCardSupplyDataBundle: current.officialUnitCardSupplyDataBundle,
      rulesOwnedStateRequested: true, triggerAuthority: 'rule_effect_resolution', triggerReceiptHash: 'a'.repeat(64) });
    assert.deepEqual(returned.removeBoardTokenIds, ['owned-remove']); assert.deepEqual(returned.stayInPlayArtifactIds, ['owned-stay']);
    applyOfficialReserveLifecyclePieceMutationV1(current, returned.mutation, { boardTokenIdField: 'tokenId' });
    assert.deepEqual(current.board.tokens.map(row => row.tokenId), ['owned-stay', 'other-source']);
    const afterAction = structuredClone(authority.state);
    openOfficialSelectedRosterAfterActionWindowV1(afterAction, 'player1', actor.id, 'movement');
    assert(!runtime.personalTransport.enumerate(afterAction).parameterDomains.some(row => row.pieceId === actor.id));
    const before = structuredClone(authority.state);
    const domain = runtime.enumerate(before).parameterDomains.find(row => row.actionType === 'resolve_personal_transport' && row.pieceId === actor.id);
    const radius = Math.round(actor.models[0].baseWidthInches * 1000) / 2;
    const endY = Math.floor(36000 + radius - domain.sourceDomain.deploymentDomain.constraints.maxDistanceMilliInches + 100);
    const valid = { deployment: { leadingModelId: actor.models[0].id, entrySegmentId: 'red-entry-1', entryAlongEdgeMilliInches: 20000,
      path: [{ xMilliInches: 20000, yMilliInches: endY, elevation: 'ground', supportTerrainIds: [] }], placements: [] } };
    for (const mode of ['outside-base', 'beyond-speed', 'wrong-entry', 'extra-fact']) {
      const parameters = structuredClone(valid);
      if (mode === 'outside-base') parameters.deployment.path[0].yMilliInches = 35999;
      if (mode === 'beyond-speed') parameters.deployment.path[0].yMilliInches = 20000;
      if (mode === 'wrong-entry') parameters.deployment.entrySegmentId = 'missing';
      if (mode === 'extra-fact') parameters.sourceInstanceId = 'fake';
      assert.throws(() => runtime.instantiate(before, domain, parameters), /SELECTED_SPATIAL_|DEPLOY_|PERSONAL_TRANSPORT_/);
    }
    assert.deepEqual(before, authority.state);
    const ref = await save('current-return-controls.json', { actualCurrentCoreKernel: true, stayAndOtherSourcePreserved: true,
      afterActionRejected: true, geometryRejections: ['outside-base','beyond-speed','wrong-entry','extra-fact'],
      semanticControlledArtifactsOnly: true, nativeTransitions: 0, modelCalls: 0 }); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
