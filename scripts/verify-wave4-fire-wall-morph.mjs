import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWave4FirebatInputs } from './compile-wave4-firebat.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { createWave4FirebatScene } from './support/wave4-firebat-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../packages/source-data/official-firebat-source-v1.mjs';
import { OFFICIAL_COCOON_MORPH_DEFINITION_ID } from '../packages/source-data/official-respawn-morph-data-bundle-v1.mjs';
import { resolveOfficialCurrentSupplyValueV1 } from '../packages/rule-atoms/official-unit-card-supply-rules-kernel-v1.mjs';
import { hasOfficialPhaseActivationAvailableV1 } from '../packages/rule-atoms/official-phase-activation-availability-v1.mjs';
import { WAVE4_PHASE_PASS_ABILITY_SCOPE, wave4PhasePassHandoffBinding } from './support/wave4-pvp-scoped-table-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4FirebatInputs(root);
const output = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-morph-'));
const definitionId = OFFICIAL_COCOON_MORPH_DEFINITION_ID;
const exhaustedOpponent = process.argv.includes('--exhausted-opponent');
const lastSourceModel = exhaustedOpponent || process.argv.includes('--last-source-model');
const cases = ['wall', 'clear'];
console.log(JSON.stringify({ directoryRef: path.relative(root, output), cases }));
const results = [];

for (const id of cases) {
  const withWall = id === 'wall';
  const roomId = 'wave4-fire-wall-morph-' + id + '-' + path.basename(output);
  const directory = path.join(output, id);
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true,
    opponentRecordKey: 'roach', opponentFaction: 'zerg_swarm', opponentCards: ['accelerating_creep', 'cocoon', 'hatchery'],
    ...(lastSourceModel && !exhaustedOpponent ? { alliedRecordKey: 'goliath' } : {}),
    upgrades: [{ upgradeName: 'Incinerator Gauntlets' }], unitLifecycleDefinitionIds: [definitionId] });
  Object.assign(scene.runtimeOptions, { includeFireWallPlacementOnly: false, includeFireWallMovement: true,
    includeFireWallMorphSet: true, includeHits: true });
  Object.assign(scene.scenario, { kind: 'wave4_fire_wall_morph', caseId: id, fireWallPlacementOnly: false });
  const actorId = 'enemy';
  const source = scene.state.pieces.find(row => row.id === actorId);
  const [sourceModel] = source.models;
  assert.equal(source.models.length, 3);
  if (lastSourceModel) {
    Object.assign(scene.state, wave4PhasePassHandoffBinding(WAVE4_PHASE_PASS_ABILITY_SCOPE));
    const { hitPoints } = scene.state.officialCombatProfileBundle.profiles.find(row => row.recordKey === source.officialUnitRecordKey);
    for (const model of source.models.slice(1)) Object.assign(model, { isDestroyed: true, isOnField: false,
      xInches: null, yInches: null, damage: hitPoints, remainingWounds: 0 });
    source.destroyedModelIds = source.models.slice(1).map(model => model.id);
    source.currentModels = 1;
    source.currentSupply = resolveOfficialCurrentSupplyValueV1({
      unitCardSupplyDataBundle: scene.state.officialUnitCardSupplyDataBundle, recordKey: source.officialUnitRecordKey,
      currentModels: source.currentModels, isDestroyed: false, rulesOwnedCurrentModelCountRequested: true,
    }).currentSupplyValue;
    declareWave3EngineeringCoherencyV1(scene.state, { planIdPrefix: 'wave4-fire-wall-last-source-morph' });
    scene.scenario.declaredPriorCasualties = [...source.destroyedModelIds];
  }
  const ravager = scene.state.officialModelBaseGeometryDataBundle.profiles.find(row => row.recordKey === 'army_units:ravager');
  const distance = Math.round((sourceModel.baseWidthInches * 1000 + ravager.baseWidthMilliInches) / 2);
  const origin = { xMilliInches: Math.round(sourceModel.xInches * 1000), yMilliInches: Math.round(sourceModel.yInches * 1000) };
  const destination = { xMilliInches: withWall ? origin.xMilliInches - distance : origin.xMilliInches,
    yMilliInches: withWall ? origin.yMilliInches : origin.yMilliInches - distance };
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
  const native = bound.open();
  let final, childId, morphRevision, handoffRevision;
  try {
    const seats = await native.create(roomId, bound.authority);
    const head = () => native.store.loadRoom(roomId);
    const menu = (h, sideKey = h.envelope.state.activeSideKey) => bound.runtime.enumerate(h.envelope.state,
      { sideKey, matchBinding: h.envelope.matchBinding });
    const apply = async (domain, parameters) => native.commit({ roomId, credential: seats[domain.sideKey],
      operationKey: 'intent-' + (await head()).stateRevision, select: row => row.domainId === domain.domainId,
      parameters: () => parameters });
    const finite = async type => {
      const h = await head(), state = h.envelope.state;
      return native.commit({ roomId, credential: seats[state.activeSideKey || state.firstPlayerSideKey],
        operationKey: 'finite-' + h.stateRevision, kind: 'finite', select: row => row.action.actionType === type
          && (type !== 'choose_first_actor' || row.action.sourceAction.chosenFirstActorSideKey === 'player1') });
    };
    await finite('resolve_mission_start_of_round');
    await finite('choose_first_actor');
    const wall = menu(await head()).parameterDomains.find(row => row.definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID);
    assert.ok(wall);
    await apply(wall, { activeUnitId: 'firebat',
      paymentCardInstanceIds: wall.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1),
      positions: [{ xMilliInches: 17800, yMilliInches: 12000, rotationDegrees: 0 }] });
    const finish = menu(await head()).parameterDomains.find(row => row.actionType === 'finish_activation');
    await apply(finish, {});
    const before = await head();
    const morph = menu(before).parameterDomains.find(row => row.definitionId === definitionId && row.pieceId === actorId);
    assert.ok(morph, 'COCOON_MORPH_DOMAIN_REQUIRED');
    const parameters = { activeUnitId: actorId,
      paymentCardInstanceIds: morph.parameterSchema.paymentCardInstanceIds.enum[0],
      sourceModelId: sourceModel.id, coordinate: destination };
    const proposal = bound.runtime.instantiate(before.envelope.state, morph, parameters).action;
    let nativeAction = proposal;
    let threat;
    while (nativeAction.sourceAction) {
      threat ??= nativeAction.fireWallThreat;
      nativeAction = nativeAction.sourceAction;
    }
    childId = nativeAction.unitLifecyclePlan.canonicalParameters.createdPieceId;
    assert.equal(Boolean(threat), withWall, JSON.stringify({ destination, childId,
      walls: before.envelope.state.board.tokens.map(row => [row.tokenId, row.coordinate]) }));
    await apply(morph, parameters);
    const held = await head();
    morphRevision = held.stateRevision;
    if (withWall) {
      const state = held.envelope.state;
      const child = state.pieces.find(row => row.id === childId);
      assert.equal(state.pendingOfficialFireWallMovement.stage, 'damage');
      assert.deepEqual(state.pendingOfficialAutomaticHits.automaticHits.targetUnitIds, [childId]);
      assert.deepEqual(state.pieces.find(row => row.id === actorId).models, before.envelope.state.pieces.find(row => row.id === actorId).models);
      assert.equal(child.isOnField, false);
      assert.equal(child.isInReserves, false);
      assert.equal(child.models[0].xInches, undefined);
      assert.deepEqual(state.officialRoundSupplyState.onTableSupplyBySide, before.envelope.state.officialRoundSupplyState.onTableSupplyBySide);
      for (let step = 0; step < 8; step++) {
        const h = await head();
        if (!h.envelope.state.pendingOfficialFireWallMovement) break;
        const legal = menu(h);
        assert.equal(legal.candidates.length + legal.parameterDomains.length, 1);
        const domain = legal.parameterDomains[0];
        if (domain) await apply(domain, timingParameters(domain));
        else await finite(legal.candidates[0].actionType);
      }
    }
    final = await head();
    const state = final.envelope.state;
    const placed = state.pieces.find(row => row.id === childId);
    const remaining = state.pieces.find(row => row.id === actorId);
    assert.equal(placed.officialUnitRecordKey, 'army_units:ravager');
    assert.ok(placed.isMorphed && placed.isOnField);
    assert.equal(placed.isInReserves, false);
    assert.equal(placed.officialMorphPendingPlacementBinding, undefined);
    assert.equal(placed.officialMorphActivationLock.round, state.round);
    assert.deepEqual(placed.activatedPhases, { movement: true, assault: true, combat: true });
    assert.deepEqual([placed.models[0].xInches, placed.models[0].yInches],
      [destination.xMilliInches / 1000, destination.yMilliInches / 1000]);
    assert.equal(remaining.currentModels, lastSourceModel ? 0 : 2);
    assert.deepEqual(remaining.morphedModelIds, [sourceModel.id]);
    assert.deepEqual(remaining.models.filter(row => row.id !== sourceModel.id), source.models.slice(1));
    assert.equal(state.pendingOfficialFireWallMovement, undefined);
    assert.equal(state.pendingOfficialAutomaticHits, undefined);
    assert.equal(state.unitLifecycleUseHistory.filter(row => row.definitionId === definitionId).length, 1);
    assert.ok(!menu(final).parameterDomains.some(row => row.definitionId === definitionId));
    if (lastSourceModel) {
      assert.equal(remaining.isDestroyed, true);
      assert.equal(remaining.isOnField, false);
      assert.equal(remaining.currentSupply, 0);
      assert.deepEqual(remaining.destroyedModelIds, source.destroyedModelIds);
      assert.equal(state.selectedRosterActivationWindow, undefined);
      assert.ok(remaining.activatedPhases.movement);
      assert.equal(state.activeSideKey, 'player1');
      if (exhaustedOpponent) {
        handoffRevision = final.stateRevision;
        for (const side of ['player1', 'player2']) {
          const waiting = await head();
          assert.equal(waiting.envelope.state.phase, 'movement');
          assert.equal(waiting.envelope.state.activeSideKey, side);
          assert.equal(hasOfficialPhaseActivationAvailableV1(waiting.envelope.state, side), false);
          assert.ok(menu(waiting).candidates.some(row => row.actionType === 'pass' && row.sideKey === side));
          await finite('pass');
        }
        final = await head();
        assert.equal(final.envelope.state.phase, 'assault');
        assert.equal(final.envelope.state.firstPassSideByPhase.movement, 'player1');
      } else {
        const next = menu(final);
        assert.ok(next.parameterDomains.some(row => row.actionType === 'move' && row.pieceId === 'ally'));
      }
    }
  } finally { native.close(); }

  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const bundle = await cold.store.loadReplayBundle(roomId);
    const journal = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const events = journal.flatMap(row => row.events);
    const trigger = events.findIndex(event => event.type === 'fire_wall_triggered_before_movement');
    const damage = events.findIndex(event => event.type === 'automatic_hits_damage');
    const morphed = events.filter(event => event.type === 'model_morphed');
    assert.equal(morphed.length, 1);
    assert.equal(morphed[0].enemyKillCredit, 0);
    assert.equal(morphed[0].sourceModelId, sourceModel.id);
    if (withWall) {
      assert.ok(trigger >= 0 && damage > trigger && events.indexOf(morphed[0]) > damage);
      assert.equal(events[trigger].morphDefinitionId, definitionId);
      assert.equal(events[damage].targetId, childId);
      const child = final.envelope.state.pieces.find(row => row.id === childId);
      assert.equal(child.damageMarker, events[damage].postDamageMarker);
      assert.equal(child.models[0].remainingWounds, 9 - events[damage].stages.totalDamage);
    } else assert.equal(trigger, -1);
    assert.equal(journal[morphRevision - 1].applyingSeatKey, 'player2');
    let lastModelWitness;
    if (lastSourceModel) {
      const afterMorph = events.filter(event => event.type === 'unit_activation_finished'
        && event.pieceId === actorId);
      assert.equal(afterMorph.length, 1);
      assert.equal(afterMorph[0].reason, 'source_fully_morphed');
      assert.ok(events.indexOf(afterMorph[0]) > events.indexOf(morphed[0]));
      assert.ok(!events.some(event => event.type === 'supply_loss_recorded' && event.unitId === actorId));
      assert.equal(morphed[0].sourceSupplyBefore, source.currentSupply);
      assert.equal(morphed[0].sourceSupplyAfter, 0);
      lastModelWitness = { priorCasualtyModelIds: source.destroyedModelIds, sourceSupplyBefore: source.currentSupply,
        sourceSupplyAfter: 0, sourceActivationFinishedOnce: true, nextSideKey: 'player1',
        nextLegalSpaceVerified: true, noSupplyLossCredited: true };
      if (exhaustedOpponent) {
        const passReceipts = journal.slice(handoffRevision);
        assert.ok(passReceipts.every(row => row.action.actionType === 'pass'));
        const passes = passReceipts.map(row => {
          const pass = row.events.find(event => event.type === 'pass');
          return [row.applyingSeatKey, pass.sideKey, pass.passKind, pass.firstPass];
        });
        assert.deepEqual(passes, [['player1', 'player1', 'mandatory', true], ['player2', 'player2', 'mandatory', false]]);
        Object.assign(lastModelWitness, { handoffRevision, passSeats: ['player1', 'player2'], nextPhase: 'assault' });
      }
    }
    assert.ok(journal.every(row => row.refereeSignature));
    assert.ok(journal.filter(row => row.action.actionType !== 'finish_activation').every(row => row.confirmationProofHash));
    const replay = cold.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal });
    assert.equal(replay.ok, true);
    assert.deepEqual(replay.envelope, final.envelope);
    results.push({ id, roomId, directoryRef: path.relative(root, directory), childId, morphRevision,
      signedActions: journal.length, damage: damage >= 0 ? events[damage].stages.totalDamage : 0,
      damageBeforePlacementAndSourceRemoval: withWall, sourceModelId: sourceModel.id, survivingSourceModels: lastSourceModel ? 0 : 2,
      ...(lastModelWitness ? { lastModelWitness } : {}),
      noEnemyCreditForSourceRemoval: true, coldReplay: true, stateHash: final.envelope.stateHash });
    console.log(JSON.stringify(results.at(-1)));
  } finally { cold.close(); }
}
const reportName = exhaustedOpponent ? 'fire-wall-morph-explicit-pass-native.public.json'
  : lastSourceModel ? 'fire-wall-morph-last-source-native.public.json' : 'fire-wall-morph-native.public.json';
await atomicWrite(path.join(root, 'docs/development/wave4/evidence', reportName), JSON.stringify({
  schema: 'starcraft_tmg_wave4_fire_wall_morph_v1', status: 'passed_scoped', definitionId, results,
  sourceHeldDefinitions: 39, newGameAtoms: 0, fullAtomAdmission: false, fullMatchAdmission: false, modelCalls: 0,
}, null, 2) + '\n');
