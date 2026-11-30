import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWave4PvpDataCandidate, createWave4PvpRoachlingSkirmishRosters } from './compile-wave4-pvp-data-candidate.mjs';
import { createWave4PvpScopedTableV1, WAVE4_COMBINED_ABILITY_SCOPE } from './support/wave4-pvp-scoped-table-v1.mjs';
import { createWave4DetonationDisengageScene } from './support/wave4-detonation-disengage-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration } from '../packages/product-composition/wave3-human-match-v1.mjs';
import { prepareOfficialSkirmish500EngineeringOpeningV1 } from '../packages/product-composition/official-skirmish-500-room-factory-v1.mjs';
import { createOfficialDarkSwarmPlacementRuntimeV1 } from '../packages/product-composition/official-dark-swarm-placement-v1.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import { createOfficialTerrainElevationAgreementV1 } from '../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { projectOfficialDarkSwarmReactionFactsV1 } from '../packages/product-composition/official-dark-swarm-reaction-facts-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await compileWave4PvpDataCandidate(root, { includeBattlefieldAssets: true, includeReviewedBurrow: true });
const candidates = createWave4PvpRoachlingSkirmishRosters();
const recipes = Object.fromEntries(candidates.map(({ sideKey, factionRecordKey, tacticalCardRecordKeys, units }) =>
  [sideKey, { factionRecordKey, tacticalCardRecordKeys, units: units.map(({ upgrades, ...unit }) =>
    ({ ...unit, upgradeNames: upgrades.map(item => item.upgradeName) })) }]));
const base = (await loadWave3HumanMatchSetupsV1(root)).find(row => row.scale === 'Skirmish');
const missionRecordKey = 'faction_cards:mission_hold_position__skirmish_';
const setup = { ...base, missionRecordKey, mapBinding: { ...base.mapBinding, missionRecordKey } };
const roomId = 'wave4-combined-ability-binding';
const opening = prepareOfficialSkirmish500EngineeringOpeningV1({ releaseContext: inputs.context, dataset: inputs.dataset,
  snapshot: inputs.snapshot, roomId, recipes, mapConfiguration: wave3HumanMapConfiguration(setup),
  deploymentRecordKey: setup.deploymentRecordKey, missionRecordKey: setup.missionRecordKey });
const scene = createWave4PvpScopedTableV1({ inputs, opening, candidates, abilityScope: WAVE4_COMBINED_ABILITY_SCOPE });
const directory = await fs.mkdtemp(path.join(root, 'build/wave4-web/combined-room-'));
const bound = await bindWave4TurretRoom({ inputs, ...scene, directory, humanConfirmed: true, humanParameterConstraints: true });
// Reuse the signed Disengage fixture with the same combined policy as the new player room.
async function verifyRemovalBoundary(version) {
  const scene = createWave4DetonationDisengageScene(inputs, { kind: 'last', unitKey: 'infested_marine', beforeCasualtyPolicyVersion: version });
  const id = 'wave4-combined-disengage';
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory: path.join(directory, 'disengage') });
  const native = bound.open();
  try {
    const seats = await native.create(id, bound.authority);
    let sawIntactCasualty = false;
    const trace = [];
    for (let step = 0; step < 10; step++) {
      const head = await native.store.loadRoom(id), state = head.envelope.state;
      const unit = state.pieces.find(row => row.id === 'actor');
      if (unit.isDestroyed) {
        assert.ok(sawIntactCasualty);
        assert.equal(state.officialBeforeCasualtyContinuations?.length || 0, 0);
        assert.equal(state.log.flatMap(row => row.events || []).filter(row => row.type === 'unit_disengage_resolved').length, 1);
        return { roomId: id, stateHash: head.envelope.stateHash, signedActions: trace, lastModelRemovedOnce: true };
      }
      const menu = bound.runtime.enumerate(state, { matchBinding: head.envelope.matchBinding });
      const casualty = state.officialBeforeCasualtyContinuations?.at(-1);
      if (casualty) {
        assert.equal(casualty.hostData.owner, 'disengage');
        assert.ok(casualty.rows[0].casualty.casualtyModelIds.every(id => unit.models.some(model =>
          model.id === id && model.isOnField && !model.isDestroyed)));
        if (menu.parameterDomains.some(row => row.effectKind === 'before_casualty_detonation')) sawIntactCasualty = true;
      }
      const domain = menu.parameterDomains.find(row => casualty ? row.actionType === 'pass_reaction_family_window'
        : row.actionType === 'disengage' && row.pieceId === unit.id);
      const item = domain || menu.candidates.find(row => row.actionType === 'resolve_mission_start_of_round'
        || row.actionType === 'choose_first_actor' && row.sourceAction.chosenFirstActorSideKey === 'player1');
      assert.ok(item);
      await native.commit({ roomId: id, credential: seats[item.sideKey || state.activeSideKey], operationKey: 'step-' + step,
        ...(domain ? { select: row => row.domainId === item.domainId, parameters: () => casualty ? {} : scene.disengageParameters }
          : { kind: 'finite', select: row => row.action.actionType === item.actionType && (item.actionType !== 'choose_first_actor'
            || row.action.sourceAction.chosenFirstActorSideKey === 'player1') }) });
      trace.push(item.actionType);
    }
    assert.fail('Disengage did not settle');
  } finally { native.close(); }
}
async function verifyInstantFlamerInDarkSwarm() {
  const state = structuredClone(scene.state);
  delete state.officialCompetitiveMapRoomFreeze;
  state.board.terrain = state.board.terrain.filter(row => row.footprint?.minXMilliInches > 25000);
  state.board.accessPoints = [];
  state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({ terrainEntries:
    state.board.specialTerrainAgreement.terrainEntries.filter(row => state.board.terrain.some(terrain => terrain.id === row.terrainId)) });
  state.board.terrainElevationAgreement = createOfficialTerrainElevationAgreementV1({ supportRelations: [] });
  const firebat = state.pieces.find(row => row.id === 'firebat'), defiler = state.pieces.find(row => row.id === 'defiler');
  for (const piece of [firebat, defiler]) {
    Object.assign(piece, { isInReserves: false, deploymentStatus: 'deployed', isOnField: true, leadingModelId: piece.models[0].id });
    piece.models.forEach((m,i) => Object.assign(m,{ isOnField: true, elevation: 'ground_level',
      xInches: (piece === firebat ? 10 : 16) + i % 2 * (m.baseWidthInches + 0.05), yInches: 12 + Math.floor(i/2) * (m.baseDepthInches + 0.05) }));
  }
  Object.assign(state, { phase: 'movement', stage: 'activation_phases', activeSideKey: 'player2' });
  const placement = createOfficialDarkSwarmPlacementRuntimeV1({ context: inputs.context, state, source: state.officialDarkSwarmPlacementSourceBundle });
  const set = placement.legalSpace(state).parameterDomains[0];
  const positioned = placement.apply(state, placement.instantiate(state, set, { coordinate: { xMilliInches: 16000, yMilliInches: 16000 } })).state;
  const target = positioned.pieces.find(piece => piece.id === defiler.id);
  assert.equal(projectOfficialDarkSwarmReactionFactsV1(positioned, target, target).length, 1);
  delete positioned.selectedRosterActivationWindow;
  Object.assign(positioned, { phase: 'assault', activeSideKey: 'player1', firstPlayerSideKey: 'player1',
    phaseFirstActorByRound: { '1:assault': { round: 1, phase: 'assault', chosenFirstActorSideKey: 'player1' } } });
  declareWave3EngineeringCoherencyV1(positioned,{ planIdPrefix: 'swarm-flamer' });
  const bound = await bindWave4TurretRoom({ inputs, ...scene, state: positioned, directory: path.join(directory, 'swarm'), roundControl: false });
  const native = bound.open(), id = 'wave4-flamer-target-swarm';
  try {
    const seats = await native.create(id, bound.authority), trace = [];
    for (let step = 0; step < 4; step++) {
      const head = await native.store.loadRoom(id), state = head.envelope.state;
      assert.ok(!state.pendingOfficialAttackTargetReaction && !state.pendingOfficialReactionWindow);
      if (step && !state.pendingOfficialBlastTemplateAttack) {
        const events = state.log.flatMap(row => row.events || []);
        assert.ok(!(state.officialReactionHistory || []).some(row => row.definitionId === 'unit:defiler/dark-swarm-assault-phase@1'));
        assert.equal(events.filter(row => row.type === 'ranged_attack' || row.type === 'blast_template_batch_skipped').length, 2);
        return { roomId: id, stateHash: head.envelope.stateHash, signedActions: trace, primaryBatches: 2,
          darkSwarmInRange: true, instantSuppressedEnemyReaction: true };
      }
      const menu = bound.runtime.enumerate(state, { matchBinding: head.envelope.matchBinding });
      const domain = menu.parameterDomains.find(row => row.actionType === 'firebat_flamer_attack');
      const batch = menu.candidates.find(row => row.actionType === 'resolve_blast_template_batch');
      const item = step === 0 ? domain : batch;
      assert.ok(item);
      if (batch) {
        assert.deepEqual(batch.sourceAction.rangedPlan.reactionPolicy, { enemyDeclarationAllowed: false, enemyResolutionAllowed: false });
      }
      await native.commit({ roomId: id, credential: seats[item.sideKey], operationKey: 'step-' + step,
        ...(step === 0 ? { select: row => row.domainId === domain.domainId,
          parameters: () => ({ primaryTargetUnitId: defiler.id, shots: [{ attackerModelId: firebat.models[1].id, targetModelId: defiler.models[0].id }] }) }
          : { kind: 'finite', select: row => row.action.actionType === batch.actionType }) });
      trace.push(item.actionType);
    }
    assert.fail('Instant flamer batches did not settle');
  } finally { native.close(); }
}
if (process.argv.includes('--flamer-only')) {
  const report = await verifyInstantFlamerInDarkSwarm();
  await atomicWrite(path.join(root,'docs/development/wave4/evidence/firebat-ranged-dark-swarm.public.json'), JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
} else {
  const native = bound.open();
  try {
    await native.create(roomId, bound.authority);
    const head = await native.store.loadRoom(roomId);
    const state = head.envelope.state;
    const policy = state.officialBeforeCasualtyBatchPolicy;
    assert.equal(policy.version, '1.11.0');
    assert.ok(state.officialConsumePaymentPolicy && state.officialDarkSwarmTokenLifecyclePolicy && state.officialPlagueResolutionPolicy);
    assert.deepEqual(policy.directRemovalOwners, ['disengage','consume']);
    assert.ok(policy.externalHitsOwners.includes('fire_wall'));
    const held = inputs.inventory.definitions.filter(row => row.sourceHolds.length).map(row => row.definitionId);
    assert.equal(held.length, 39);
    assert.ok(scene.sourceDefinitionIds.every(id => !held.includes(id)));
    const menu = bound.runtime.enumerate(state, { matchBinding: head.envelope.matchBinding });
    assert.ok(menu.candidates.length || menu.parameterDomains.length);
    const result = { abilityScope: scene.scenario.abilityScope, roomId, roomRevision: head.stateRevision,
      stateHash: head.envelope.stateHash, directoryRef: path.relative(root, directory), sourceHeldDefinitions: held.length,
      casualtyPolicy: policy, disengage: await verifyRemovalBoundary(policy.version), firebatMillimetres: scene.scenario.firebatTemplateEngineeringMillimetres,
      defilerPayments: state.officialConsumePaymentSourceBundle.abilities.map(row => row.definitionId),
      productionReady: head.envelope.matchBinding.productionReady };
    await atomicWrite(path.join(root,'docs/development/wave4/evidence/combined-ability-room.public.json'), JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify({ abilityScope: result.abilityScope, stateHash: result.stateHash, defilerPayments: result.defilerPayments }));
  } finally { native.close(); }
}
