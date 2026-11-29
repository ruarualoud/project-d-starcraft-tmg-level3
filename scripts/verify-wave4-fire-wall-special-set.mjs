import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { atomicWrite } from './lib/development-context.mjs';
import { createWave4FireWallSummonScene, loadWave4FireWallSummonInputs } from './support/wave4-fire-wall-summon-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../packages/source-data/official-firebat-source-v1.mjs';
import { OFFICIAL_PYLON_WARP_IN_DEFINITION_ID, OFFICIAL_RAPID_INGRESS_DEFINITION_ID, OFFICIAL_RAVEN_DEPLOY_AUTO_TURRET_DEFINITION_ID }
  from '../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4FireWallSummonInputs(root);
const output = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-special-set-'));
const selected = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const cases = [
  { key: 'auto_turret', definitionId: OFFICIAL_RAVEN_DEPLOY_AUTO_TURRET_DEFINITION_ID, timed: false },
  { key: 'point_defense_drone', definitionId: OFFICIAL_RAPID_INGRESS_DEFINITION_ID, timed: true },
  { key: 'pylon', definitionId: OFFICIAL_PYLON_WARP_IN_DEFINITION_ID, timed: false },
].flatMap(spec => [true, false].map(withWall => ({ ...spec, withWall, id: spec.key + (withWall ? '-wall' : '-clear') })))
  .filter(spec => !selected || selected === spec.id);
assert.ok(cases.length);
const results = [];
const threatOf = action => action && (action.fireWallThreat ?? threatOf(action.sourceAction));
for (const { id, key, definitionId, timed, withWall } of cases) {
  const roomId = 'wave4-' + id + '-' + path.basename(output);
  const directory = path.join(output, id);
  const scene = createWave4FireWallSummonScene(inputs, { specialSetDefinitionId: definitionId });
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
  const native = bound.open();
  let head, childId, boundaryRevision, destroyed;
  try {
    const seats = await native.create(roomId, bound.authority);
    const load = () => native.store.loadRoom(roomId);
    const menu = ({ envelope: { state, matchBinding } }, sideKey = state.activeSideKey) =>
      bound.runtime.enumerate(state, { sideKey, matchBinding });
    const finite = async actionType => {
      const room = await load(), state = room.envelope.state;
      return native.commit({ roomId, credential: seats[state.activeSideKey || state.firstPlayerSideKey],
        operationKey: 'finite-' + room.stateRevision, kind: 'finite', select: row => row.action.actionType === actionType
        && (actionType !== 'choose_first_actor' || row.action.sourceAction.chosenFirstActorSideKey === 'player1') });
    };
    const apply = async (domain, parameters) => native.commit({ roomId, credential: seats[domain.sideKey],
      operationKey: 'intent-' + (await load()).stateRevision, select: row => row.domainId === domain.domainId, parameters: () => parameters });
    await finite('resolve_mission_start_of_round');
    await finite('choose_first_actor');
    const wall = menu(await load()).parameterDomains.find(row => row.definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID);
    assert.ok(wall);
    await apply(wall, { activeUnitId: 'firebat',
      paymentCardInstanceIds: wall.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1),
      positions: [{ xMilliInches: 17500, yMilliInches: 12000, rotationDegrees: 0 }] });
    if (key === 'pylon') {
      const room = await load();
      const firebat = room.envelope.state.pieces.find(piece => piece.id === 'firebat');
      const move = menu(room).parameterDomains.find(row => row.actionType === 'move' && row.pieceId === firebat.id);
      assert.ok(move);
      const [leader, ...followers] = firebat.models;
      const endpoint = model => ({ xMilliInches: Math.round(model.xInches * 1000) + 4000,
        yMilliInches: Math.round(model.yInches * 1000), elevation: 'ground', supportTerrainIds: [] });
      await apply(move, { leadingModelId: leader.id, path: [endpoint(leader)],
        placements: followers.map(model => ({ modelId: model.id, ...endpoint(model), rotationDegrees: 0 })) });
    }
    const finish = menu(await load()).parameterDomains.find(row => row.actionType === 'finish_activation');
    await apply(finish, {});

    const before = await load(), state = before.envelope.state;
    const setting = menu(before).parameterDomains.find(row => row.definitionId === definitionId && row.pieceId === 'parent');
    assert.ok(setting, 'SPECIAL_SET_DOMAIN_MISSING:' + definitionId);
    const payments = setting.parameterSchema.paymentCardInstanceIds;
    const intent = (x, y) => ({ activeUnitId: 'parent',
      ...(payments ? { paymentCardInstanceIds: payments.enum.find(ids => ids.length === 1) ?? payments.enum[0] } : {}),
      coordinate: { xMilliInches: x, yMilliInches: y } });
    assert.ok(!threatOf(bound.runtime.instantiate(state, setting, intent(14000, 16000)).action));
    const params = withWall ? intent(key === 'pylon' ? 14800 : 17500, 12000) : intent(14000, 16000);
    const threatened = threatOf(bound.runtime.instantiate(state, setting, params).action);
    assert.equal(Boolean(threatened), withWall);
    if (threatened) assert.equal(threatened.leadingPathSegment, null);

    await apply(setting, params);
    const held = await load();
    boundaryRevision = held.stateRevision;
    const waiting = held.envelope.state;
    const childOf = world => world.pieces.find(piece => piece.officialUnitRecordKey === 'army_units:' + key);
    childId = childOf(waiting).id;
    if (withWall) {
      assert.equal(threatened.generatedSetPieceId, childId);
      assert.equal(waiting.pendingOfficialFireWallMovement.generatedSetPieceId, childId);
      assert.deepEqual(waiting.pendingOfficialAutomaticHits.automaticHits.targetUnitIds, [childId]);
      assert.ok(!childOf(waiting).isOnField && !childOf(waiting).isInReserves);
      assert.equal(childOf(waiting).models[0].xInches, undefined);
      assert.equal(waiting.selectedRosterActivationWindow.pieceId, 'parent');
      assert.deepEqual(waiting.officialRoundSupplyState, state.officialRoundSupplyState);
      assert.equal(menu(held, 'player1').parameterDomains.length + menu(held, 'player1').candidates.length, 0);
      for (let step = 0; step < 8; step++) {
        const previous = await load();
        if (!previous.envelope.state.pendingOfficialFireWallMovement) break;
        const next = menu(previous);
        assert.equal(next.parameterDomains.length + next.candidates.length, 1);
        if (next.parameterDomains.length) {
          const domain = next.parameterDomains[0];
          await apply(domain, timingParameters(domain.sourceDomain || domain));
        } else await finite(next.candidates[0].actionType);
      }
    }
    head = await load();
    const final = head.envelope.state;
    const child = childOf(final);
    destroyed = child.isDestroyed;
    assert.equal(final.pendingOfficialFireWallMovement, undefined);
    assert.equal(final.pendingOfficialAutomaticHits, undefined);
    assert.equal(final.selectedRosterActivationWindow.pieceId, 'parent');
    assert.deepEqual(final.pieces.find(piece => piece.id === 'parent').models, state.pieces.find(piece => piece.id === 'parent').models);
    assert.equal(final.unitLifecycleUseHistory.filter(row => row.definitionId === definitionId).length, 1);
    assert.equal(Boolean(child.isOnField), !destroyed);
    if (!destroyed) {
      assert.equal(child.specialDeploymentSourceDefinitionId, definitionId);
      assert.equal(child.removeAtRoundEnd, timed);
      if (key === 'auto_turret') assert.equal(child.specialDeploymentSourcePieceId, 'parent');
      if (key === 'pylon') assert.equal(child.specialAbilitiesSuppressedUntilRoundEnd, true);
      assert.equal(child.models[0].xInches, params.coordinate.xMilliInches / 1000);
      assert.equal(child.models[0].yInches, params.coordinate.yMilliInches / 1000);
    }
  } finally { native.close(); }

  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const saved = await cold.store.loadReplayBundle(roomId);
    const journal = saved.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const events = journal.flatMap(row => row.events);
    const trigger = events.findIndex(row => row.type === 'fire_wall_triggered_before_movement');
    const damage = events.findIndex(row => row.type === 'automatic_hits_damage');
    const placement = events.findIndex(row => row.type === 'special_unit_deployed');
    const destruction = events.findIndex(row => row.type === 'special_unit_destroyed_before_deployment');
    const paymentType = key === 'auto_turret' ? 'ability_resource_paid' : 'tactical_card_exhausted';
    const payments = journal.slice(boundaryRevision - 1).flatMap(row => row.events).filter(row => row.type === paymentType);
    assert.equal(payments.length, 1);
    if (key === 'auto_turret') assert.deepEqual([payments[0].resourceType, payments[0].resourceCost], ['CP', 1]);
    if (withWall) {
      assert.ok(trigger >= 0 && damage > trigger);
      assert.equal(events[trigger].specialSetDefinitionId, definitionId);
      assert.equal(events[damage].targetId, childId);
      assert.equal(events[damage].sideKey, 'player1');
      assert.equal(events[damage].stages.armourRolls.length, 5);
      assert.ok(destroyed ? placement === -1 && destruction > damage : placement > damage && destruction === -1);
      assert.ok(events.indexOf(payments[0]) < trigger);
      if (!destroyed) {
        const child = head.envelope.state.pieces.find(piece => piece.id === childId);
        assert.equal(child.damageMarker, events[damage].postDamageMarker);
      }
    } else assert.ok(trigger === -1 && damage === -1 && placement >= 0);
    const replay = cold.engine.replay({ initialEnvelope: saved.initialEnvelope, journal });
    assert.ok(replay.ok);
    assert.deepEqual(replay.envelope, head.envelope);
    results.push({ id, definitionId, roomId, directoryRef: path.relative(root, directory), boundaryRevision, childId,
      signedActions: journal.length, withWall, destroyedBeforeDeployment: destroyed, placementResumed: !destroyed,
      ...(damage >= 0 ? { actualDamage: events[damage].stages.totalDamage } : {}), paymentType, paidResourceCount: payments.length,
      timedLifePreservedOnSurvival: timed && !destroyed, parentActivationRetained: true,
      coldReplay: true, stateHash: head.envelope.stateHash });
    console.log(JSON.stringify(results.at(-1)));
  } finally { cold.close(); }
}
const report = { schema: 'starcraft_tmg_wave4_fire_wall_special_set_v1', status: 'passed_scoped',
  definitionId: OFFICIAL_INCINERATOR_GAUNTLETS_ID, sourceHeldDefinitions: 39, results,
  fullAtomAdmission: false, fullMatchAdmission: false, modelCalls: 0 };
await atomicWrite(selected ? path.join(output, 'result.public.json')
  : path.join(root, 'docs/development/wave4/evidence/fire-wall-special-set.public.json'), JSON.stringify(report, null, 2) + '\n');
