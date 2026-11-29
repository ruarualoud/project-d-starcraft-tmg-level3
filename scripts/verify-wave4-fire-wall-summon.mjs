import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { atomicWrite } from './lib/development-context.mjs';
import { createWave4FireWallSummonScene, loadWave4FireWallSummonInputs,
  wave4FireWallHoloModes } from './support/wave4-fire-wall-summon-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../packages/source-data/official-firebat-source-v1.mjs';
import { canOfficialUnitBeAbilityTargetV1 } from '../packages/rule-atoms/official-decoy-rules-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4FireWallSummonInputs(root);
const output = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-summon-'));
const selected = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const holo = process.argv.includes('--holo');
const cases = (holo ? wave4FireWallHoloModes.flatMap(mode => [mode + '-wall', mode + '-clear'])
  : ['scarab-wall', 'phasing-scarab-wall', 'solarite-scarab-wall', 'solarite-scarab-clear'])
  .filter(id => !selected || selected === id);
assert.ok(cases.length);
const wallThreat = action => action && (action.fireWallThreat || wallThreat(action.sourceAction));
const lifecyclePlan = action => action && (action.unitLifecyclePlan || lifecyclePlan(action.sourceAction));
const results = [];
for (const id of cases) {
  const withWall = id.endsWith('-wall');
  const variant = id.replace(/-(wall|clear)$/u, '');
  const definitionId = holo ? 'unit:nova_' + variant + '_mode/holo-decoy-movement-phase@1'
    : 'unit:reaver/' + variant + '-movement-phase@1';
  const roomId = 'wave4-' + id + '-' + path.basename(output);
  const directory = path.join(output, id);
  const scene = createWave4FireWallSummonScene(inputs, holo ? { holoMode: variant } : {});
  Object.assign(scene.scenario, { caseId: id });
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
  const native = bound.open();
  let head, childId, boundaryRevision, destroyed, childX;
  try {
    const seats = await native.create(roomId, bound.authority);
    const load = () => native.store.loadRoom(roomId);
    const menu = (room, sideKey = room.envelope.state.activeSideKey) => bound.runtime.enumerate(room.envelope.state,
      { sideKey, matchBinding: room.envelope.matchBinding });
    const finite = async actionType => {
      const room = await load(), state = room.envelope.state;
      return native.commit({ roomId, credential: seats[state.activeSideKey || state.firstPlayerSideKey],
        operationKey: 'finite-' + room.stateRevision, kind: 'finite',
        select: row => row.action.actionType === actionType && (actionType !== 'choose_first_actor'
          || row.action.sourceAction.chosenFirstActorSideKey === 'player1') });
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
    const finish = menu(await load()).parameterDomains.find(row => row.actionType === 'finish_activation');
    await apply(finish, {});
    const before = await load(), state = before.envelope.state;
    const domains = menu(before).parameterDomains;
    const summon = domains.find(row => row.definitionId === definitionId && row.pieceId === 'parent');
    assert.ok(summon, 'SUMMON_DOMAIN_MISSING:' + definitionId);
    const parentBefore = state.pieces.find(piece => piece.id === 'parent');
    let clear, throughWall;
    if (holo) {
      const profile = state.officialModelBaseGeometryDataBundle.profiles.find(row => row.recordKey === 'army_units:holo_decoy');
      const [parentModel] = parentBefore.models;
      const x = Math.round(parentModel.xInches * 1000);
      const y = Math.round(parentModel.yInches * 1000);
      const contact = Math.round((parentModel.baseWidthInches * 1000 + profile.baseWidthMilliInches) / 2);
      const paymentCardInstanceIds = summon.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1);
      assert.ok(paymentCardInstanceIds);
      const intent = xMilliInches => ({ activeUnitId: 'parent', paymentCardInstanceIds, coordinate: { xMilliInches, yMilliInches: y } });
      clear = intent(x - contact);
      throughWall = intent(x + contact);
    } else {
      const offered = summon.constraints.summonPlacement;
      assert.equal(offered.modelIds.length, 1);
      const [modelId] = offered.modelIds;
      const intent = (x, y) => ({ activeUnitId: 'parent', paymentCardInstanceIds: [],
        parentContactModelId: offered.parentContactModelIds[0],
        placementPlan: { leadingModelId: modelId, placements: [{ modelId,
          xMilliInches: x, yMilliInches: y, rotationDegrees: 0 }] } });
      clear = intent(12000, 15938);
      throughWall = intent(15938, 12000);
    }
    const quotedClear = bound.runtime.instantiate(state, summon, clear).action;
    assert.equal(Boolean(wallThreat(quotedClear)), false);
    const params = withWall ? throughWall : clear;
    const quote = bound.runtime.instantiate(state, summon, params).action;
    const threat = wallThreat(quote);
    const placement = lifecyclePlan(quote).canonicalParameters;
    childId = placement.createdPieceId;
    const modelId = placement.placementPlan.leadingModelId;
    assert.equal(Boolean(threat), withWall);
    if (withWall) {
      assert.equal(threat.leadingPathSegment, null);
      assert.equal(threat.summonedPieceId, childId);
      assert.deepEqual(threat.endpointModelIds, [modelId]);
    }
    assert.ok(!state.pieces.some(piece => piece.id === childId));
    await apply(summon, params);
    const held = await load(), waiting = held.envelope.state;
    boundaryRevision = held.stateRevision;
    const child = world => world.pieces.find(piece => piece.id === childId);
    assert.equal(waiting.selectedRosterActivationWindow.pieceId, 'parent');
    if (withWall) {
      assert.equal(waiting.pendingOfficialFireWallMovement.stage, 'damage');
      assert.deepEqual(waiting.pendingOfficialAutomaticHits.automaticHits.targetUnitIds, [childId]);
      assert.ok(child(waiting) && !child(waiting).isOnField && !child(waiting).isInReserves);
      assert.ok(child(waiting).models.every(model => !model.isOnField && model.xInches === undefined && model.yInches === undefined));
      if (holo) assert.equal(canOfficialUnitBeAbilityTargetV1(waiting, child(waiting)), false);
      assert.equal(waiting.pendingOfficialSummonedAction, undefined);
      assert.deepEqual(waiting.officialRoundSupplyState.onTableSupplyBySide, state.officialRoundSupplyState.onTableSupplyBySide);
      assert.deepEqual(waiting.officialRoundSupplyState.reserveSupplyBySide, state.officialRoundSupplyState.reserveSupplyBySide);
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
    const settled = head.envelope.state, unit = child(settled);
    destroyed = unit.isDestroyed;
    assert.equal(settled.pendingOfficialFireWallMovement, undefined);
    assert.equal(settled.pendingOfficialAutomaticHits, undefined);
    assert.deepEqual(settled.pieces.find(piece => piece.id === 'parent').models, parentBefore.models);
    assert.equal(settled.selectedRosterActivationWindow.pieceId, 'parent');
    assert.equal(settled.unitLifecycleUseHistory.filter(row => row.pieceId === 'parent' && row.definitionId === definitionId).length, 1);
    assert.ok(!menu(head).parameterDomains.some(row => row.definitionId === definitionId && row.pieceId === 'parent'));
    if (destroyed) {
      assert.ok(withWall && !unit.isOnField && !unit.isInReserves && !settled.pendingOfficialSummonedAction);
      assert.equal(unit.models[0].xInches, undefined);
      assert.equal(unit.deploymentStatus, 'destroyed');
      assert.ok(menu(head).parameterDomains.some(row => row.actionType === 'finish_activation' && row.pieceId === 'parent'));
    } else {
      assert.ok(unit.isSummoned && unit.isOnField && !unit.isInReserves);
      assert.equal(unit.summonParentPieceId, 'parent');
      if (holo) assert.equal(canOfficialUnitBeAbilityTargetV1(settled, unit), false);
      if (withWall) {
        const damage = settled.log.flatMap(row => row.events || [])
          .findLast(row => row.type === 'automatic_hits_damage' && row.targetId === childId);
        assert.equal(unit.damageMarker, damage.postDamageMarker);
      }
      assert.equal(settled.pendingOfficialSummonedAction.purpose, 'immediate_move');
      const move = menu(head).parameterDomains.find(row => row.actionType === 'move' && row.pieceId === childId);
      assert.ok(move);
      const origin = unit.models[0];
      const step = { xMilliInches: Math.round(origin.xInches * 1000), yMilliInches: Math.round(origin.yInches * 1000) + 1000,
        elevation: 'ground', supportTerrainIds: [] };
      await apply(move, { leadingModelId: modelId, path: [step], placements: [] });
      head = await load();
      assert.ok(!head.envelope.state.pendingOfficialSummonedAction);
      assert.equal(child(head.envelope.state).models[0].yInches, step.yMilliInches / 1000);
      assert.equal(head.envelope.state.selectedRosterActivationWindow.pieceId, 'parent');
      childX = child(head.envelope.state).models[0].xInches;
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
    const deployed = events.findIndex(row => row.type === 'summoned_unit_deployed');
    const offered = events.findIndex(row => row.type === 'summoned_immediate_move_offered');
    assert.equal(events.filter(row => row.type === 'special_ability_resolved' && row.pieceId === 'parent'
      && row.sourceDefinitionId === definitionId).length, 1);
    if (withWall) {
      assert.ok(trigger >= 0 && damage > trigger);
      assert.equal(events[trigger].summonDefinitionId, definitionId);
      assert.equal(events[damage].targetId, childId);
      assert.equal(events[damage].sideKey, 'player1');
      assert.equal(events[damage].stages.armourRolls.length, 5);
      if (!holo) {
        assert.equal(events[damage].stages.evadeEligible, true);
        assert.ok(Number.isInteger(events[damage].stages.evadeThreshold));
      }
      assert.ok(destroyed ? deployed === -1 && offered === -1 : deployed > damage && offered > deployed);
    } else assert.ok(trigger === -1 && damage === -1 && deployed >= 0 && offered > deployed);
    if (holo) {
      const payments = events.filter(row => row.type === 'ability_resource_paid'
        && row.exhaustedCardInstanceIds.includes('faction:player2'));
      assert.equal(payments.length, 1);
      assert.equal(payments[0].resourceType, 'CP');
      assert.equal(payments[0].resourceCost, 1);
      if (withWall) assert.ok(events.indexOf(payments[0]) < trigger);
    }
    if (destroyed) assert.ok(events.some(row => row.type === 'summoned_unit_destroyed_before_deployment' && row.pieceId === childId));
    const replay = cold.engine.replay({ initialEnvelope: saved.initialEnvelope, journal });
    assert.ok(replay.ok);
    assert.deepEqual(replay.envelope, head.envelope);
    const proof = { id, definitionId, roomId, directoryRef: path.relative(root, directory), boundaryRevision, childId,
      signedActions: journal.length, withWall, ...(withWall ? { actualDamage: events[damage].stages.totalDamage } : {}),
      ...(withWall && !holo ? { nimbleEvadeThreshold: events[damage].stages.evadeThreshold, evadeDice: events[damage].stages.evadeRolls.length } : {}),
      ...(holo ? { decoyAbilityTargetRestrictionVerified: true, cpPayments: 1 } : {}),
      destroyedBeforeDeployment: destroyed, placedAndMoved: !destroyed, ...(childX === undefined ? {} : { childX }),
      offBoardOutsideReservesWhileDamaged: withWall, parentActivationRetained: true, coldReplay: true,
      stateHash: head.envelope.stateHash };
    results.push(proof);
    console.log(JSON.stringify(proof));
  } finally { cold.close(); }
}
const proof = { schema: 'starcraft_tmg_wave4_fire_wall_summon_v1', status: 'passed_scoped',
  ...(holo ? { holoDecoy: true } : {}),
  definitionId: OFFICIAL_INCINERATOR_GAUNTLETS_ID, results, sourceHeldDefinitions: 39,
  fullAtomAdmission: false, fullMatchAdmission: false, modelCalls: 0 };
await atomicWrite(selected ? path.join(output, 'result.public.json')
  : path.join(root, 'docs/development/wave4/evidence/fire-wall-' + (holo ? 'holo-decoy' : 'summon') + '.public.json'),
JSON.stringify(proof, null, 2) + '\n');
