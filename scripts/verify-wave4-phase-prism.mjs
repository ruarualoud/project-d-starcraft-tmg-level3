import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { createWave4FirebatScene } from './support/wave4-firebat-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { wave4PhasePassHandoffBinding, WAVE4_PHASE_PRISM_ABILITY_SCOPE } from './support/wave4-pvp-scoped-table-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { OFFICIAL_ARTANIS_PHASE_PRISM_DEFINITION_ID as definitionId, OFFICIAL_PHASE_PRISM_PLACEMENT_POLICY_V1 }
  from '../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';
import { resolveOfficialEffectiveCombatProfileV1, synchronizeOfficialEffectiveHitPointWoundsV1 }
  from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../packages/source-data/official-firebat-source-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await compileWave4PvpDataCandidate(root, { includeBattlefieldAssets: true });
const output = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/phase-prism-'));
const result = [];
for (const spec of [
  { id: 'clear', withWall: false },
  { id: 'wall-survived', withWall: true },
  { id: 'wall-destroyed', withWall: true, wounded: true },
]) {
  const directory = path.join(output, spec.id);
  const roomId = 'wave4-phase-prism-' + path.basename(output) + '-' + spec.id;
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true,
    upgrades: [{ upgradeName: 'Incinerator Gauntlets' }],
    opponentRecordKey: 'artanis', opponentAnchorRecordKey: 'slayer__stalker_',
    opponentFaction: 'tal_darim', opponentCards: ['forge'], opponentStartsInReserves: true,
    unitLifecycleDefinitionIds: [definitionId],
  });
  Object.assign(scene.state, wave4PhasePassHandoffBinding(WAVE4_PHASE_PRISM_ABILITY_SCOPE));
  scene.state.officialPhasePrismPlacementPolicy = OFFICIAL_PHASE_PRISM_PLACEMENT_POLICY_V1;
  Object.assign(scene.runtimeOptions, { includeFireWallPlacementOnly: false, includeFireWallMovement: true,
    includeFireWallPhasePrism: true, includeHits: true });
  Object.assign(scene.scenario, { kind: 'wave4_phase_prism_fire_wall', declaredInitialDamage: Boolean(spec.wounded) });
  const piece = (state, id) => state.pieces.find(row => row.id === id);
  const actor = piece(scene.state, 'enemy'), anchor = piece(scene.state, 'anchor');
  assert.equal(actor.models.length, 1);
  const [anchorModel] = anchor.models;
  const start = { x: 21, y: 12 };
  for (const model of anchor.models) {
    model.xInches += start.x - 4;
    model.yInches += start.y - 19;
  }
  if (spec.wounded) {
    const profile = resolveOfficialEffectiveCombatProfileV1(scene.state, actor);
    assert.ok(actor.firstModelShieldCapacityApplied);
    actor.damageMarker = profile.hitPoints + profile.shield - 1;
    actor.statuses = actor.statuses.filter(row => row !== 'Shielded');
  }
  synchronizeOfficialEffectiveHitPointWoundsV1(scene.state, actor, { includeUnmodifiedProfiles: true });
  if (spec.wounded) assert.equal(actor.models[0].remainingWounds, 1);
  declareWave3EngineeringCoherencyV1(scene.state, { planIdPrefix: 'wave4-phase-prism-' + spec.id });
  const contact = Math.round((anchorModel.baseWidthInches + actor.models[0].baseWidthInches) * 500);
  const parameters = { activeUnitId: actor.id, targetUnitId: anchor.id, targetContactModelId: anchorModel.id,
    paymentCardInstanceIds: [], placementPlan: { leadingModelId: actor.models[0].id, placements: [{
      modelId: actor.models[0].id,
      xMilliInches: spec.withWall ? 21000 - contact : 21000,
      yMilliInches: spec.withWall ? 12000 : 12000 - contact, rotationDegrees: 0,
    }] } };
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
  const native = bound.open();
  let final, prior, prismRevision;
  try {
    const seats = await native.create(roomId, bound.authority);
    const head = () => native.store.loadRoom(roomId);
    const menu = h => bound.runtime.enumerate(h.envelope.state, { matchBinding: h.envelope.matchBinding });
    const apply = async (domain, values) => native.commit({ roomId, credential: seats[domain.sideKey],
      operationKey: 'intent-' + (await head()).stateRevision, select: row => row.domainId === domain.domainId,
      parameters: () => values });
    const finite = async type => {
      const h = await head();
      const state = h.envelope.state;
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
      positions: [{ xMilliInches: 17300, yMilliInches: 12000, rotationDegrees: 0 }] });
    await apply(menu(await head()).parameterDomains.find(row => row.actionType === 'finish_activation'), {});
    prior = await head();
    const prism = menu(prior).parameterDomains.find(row => row.definitionId === definitionId);
    assert.ok(prism);
    await apply(prism, parameters);
    const held = await head();
    prismRevision = held.stateRevision;
    assert.equal(Boolean(held.envelope.state.pendingOfficialFireWallMovement), spec.withWall);
    if (spec.withWall) {
      const state = held.envelope.state;
      assert.deepEqual(state.pendingOfficialAutomaticHits.automaticHits.targetUnitIds, [actor.id]);
      assert.ok(piece(state, actor.id).isInReserves && !piece(state, actor.id).isOnField);
      assert.deepEqual(piece(state, anchor.id), piece(prior.envelope.state, anchor.id));
      for (let step = 0; step < 8; step++) {
        const h = await head();
        if (!h.envelope.state.pendingOfficialFireWallMovement) break;
        const legal = menu(h), domain = legal.parameterDomains[0];
        assert.equal(legal.candidates.length + legal.parameterDomains.length, 1);
        if (domain) await apply(domain, timingParameters(domain));
        else await finite(legal.candidates[0].actionType);
      }
    }
    final = await head();
    const state = final.envelope.state;
    assert.equal(state.pendingOfficialFireWallMovement, undefined);
    assert.equal(state.pendingOfficialAutomaticHits, undefined);
    assert.equal(state.activeSideKey, 'player1');
    assert.equal(state.selectedRosterActivationWindow, undefined);
    assert.ok(piece(state, actor.id).activatedPhases.movement);
    assert.equal(state.unitLifecycleUseHistory.filter(row => row.definitionId === definitionId).length, 1);
    if (spec.wounded) {
      assert.ok(piece(state, actor.id).isDestroyed && !piece(state, actor.id).isOnField);
      assert.deepEqual(piece(state, anchor.id), piece(prior.envelope.state, anchor.id));
    } else {
      const arriving = piece(state, actor.id);
      assert.ok(arriving.isOnField && !arriving.isInReserves);
      assert.ok(piece(state, anchor.id).isInReserves && !piece(state, anchor.id).isOnField);
      const [position] = parameters.placementPlan.placements;
      assert.deepEqual([arriving.models[0].xInches, arriving.models[0].yInches],
        [position.xMilliInches / 1000, position.yMilliInches / 1000]);
    }
  } finally { native.close(); }

  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const bundle = await cold.store.loadReplayBundle(roomId);
    const journal = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const events = journal.flatMap(row => row.events);
    const index = type => events.findIndex(event => event.type === type);
    const trigger = index('fire_wall_triggered_before_movement');
    const damage = events.findIndex(event => event.type === 'automatic_hits_damage' && event.targetId === actor.id);
    const placement = index('special_unit_deployed'), returned = index('unit_returned_to_reserves');
    const completion = events.filter(event => event.type === 'unit_activation_finished'
      && event.pieceId === actor.id && event.reason === 'phase_prism');
    assert.equal(completion.length, 1);
    assert.equal(journal[prismRevision - 1].applyingSeatKey, 'player2');
    assert.ok(journal.every(row => row.refereeSignature));
    if (spec.withWall) {
      assert.ok(trigger >= 0 && damage > trigger);
      assert.equal(events[trigger].phasePrismDefinitionId, definitionId);
    } else assert.deepEqual([trigger, damage], [-1, -1]);
    if (spec.wounded) {
      assert.deepEqual([placement, returned], [-1, -1]);
      assert.ok(index('phase_prism_cancelled_before_placement') > damage);
    } else {
      assert.ok(placement > damage && returned > placement);
      assert.equal(events[returned].pieceId, anchor.id);
      assert.equal(events[placement].pieceId, actor.id);
      assert.ok(events.indexOf(completion[0]) > returned);
      const damageTotal = damage < 0 ? 0 : events[damage].stages.totalDamage;
      const model = piece(final.envelope.state, actor.id).models[0];
      assert.equal(model.remainingWounds, actor.models[0].remainingWounds - damageTotal);
    }
    const replay = cold.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal });
    assert.equal(replay.ok, true);
    assert.deepEqual(replay.envelope, final.envelope);
    result.push({ ...spec, roomId, directoryRef: path.relative(root, directory), prismRevision,
      signedActions: final.stateRevision, stateHash: final.envelope.stateHash, actorId: actor.id, targetPieceId: anchor.id,
      damage: damage < 0 ? 0 : events[damage].stages.totalDamage, targetReturnedAfterHits: spec.withWall && !spec.wounded,
      targetRemainedAfterCancelledPlacement: Boolean(spec.wounded), activationEndedOnce: true, coldReplay: true });
    console.log(JSON.stringify(result.at(-1)));
  } finally { cold.close(); }
}
await atomicWrite(path.join(root, 'docs/development/wave4/evidence/phase-prism-fire-wall-native.public.json'), JSON.stringify({
  schema: 'starcraft_tmg_wave4_phase_prism_fire_wall_v1', status: 'passed_scoped', definitionId, results: result,
  sourceHeldDefinitions: 39, newGameAtoms: 0, fullMatchAdmission: false, modelCalls: 0,
}, null, 2) + '\n');
