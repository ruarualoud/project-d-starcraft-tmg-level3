import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../packages/source-data/official-firebat-source-v1.mjs';
import { loadWave4FirebatInputs } from './compile-wave4-firebat.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { createWave4FirebatScene } from './support/wave4-firebat-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4FirebatInputs(root);
const output = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-close-ranks-'));
const selected = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const cases = ['survives', 'destroyed'].filter(id => !selected || selected === id);
assert.ok(cases.length);
const actor = state => state.pieces.find(piece => piece.id === 'enemy');
const point = (xMilliInches, yMilliInches) => ({ xMilliInches, yMilliInches, elevation: 'ground', supportTerrainIds: [] });

function unwrap(action, predicate) {
  for (let current = action; current; current = current.sourceAction) {
    if (predicate(current)) return current;
  }
  return null;
}

function fightParameters(domain) {
  const schema = domain.parameterSchema;
  const dice = domain.constraints.declineCloseRanksAttackDice;
  assert.ok(Number.isInteger(dice) && dice > 0);
  return { closeRanksMode: 'decline', allocations: [{ targetUnitId: 'firebat', dice }],
    ...Object.fromEntries(['surgeTargetUnitId', 'criticalTargetUnitId']
      .filter(name => schema.required.includes(name)).map(name => [name, 'firebat'])) };
}

const results = [];
for (const id of cases) {
  const destroyed = id === 'destroyed';
  const roomId = 'wave4-fire-wall-close-ranks-' + id + '-' + path.basename(output);
  const directory = path.join(output, id);
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true,
    opponentRecordKey: 'goliath', upgrades: [{ upgradeName: 'Incinerator Gauntlets' }] });
  Object.assign(scene.runtimeOptions, { includeFireWallPlacementOnly: false, includeFireWallMovement: true,
    includeFireWallCharge: true, includeFireWallDeployAndDisengage: true, includeFireWallCloseRanks: true,
    includeHits: true });
  Object.assign(scene.scenario, { kind: 'wave4_fire_wall_close_ranks', caseId: id, fireWallPlacementOnly: false });
  const [leader] = actor(scene.state).models;
  const target = scene.state.pieces.find(piece => piece.id === 'firebat').models[1];
  leader.xInches = 16.6;
  if (destroyed) {
    actor(scene.state).damageMarker = leader.remainingWounds - 1;
    leader.damage = actor(scene.state).damageMarker;
    leader.remainingWounds = 1;
  }
  declareWave3EngineeringCoherencyV1(scene.state, { planIdPrefix: roomId });
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
  const native = bound.open();
  let head, boundaryRevision, movementRevision, endPoint, wall;
  try {
    const seats = await native.create(roomId, bound.authority);
    const load = () => native.store.loadRoom(roomId);
    const menu = (snapshot, sideKey = snapshot.envelope.state.activeSideKey) =>
      bound.runtime.enumerate(snapshot.envelope.state, { sideKey, matchBinding: snapshot.envelope.matchBinding });
    const finite = async (actionType, first = 'player1') => {
      const snapshot = await load(), state = snapshot.envelope.state;
      return native.commit({ roomId, credential: seats[state.activeSideKey || state.firstPlayerSideKey],
        operationKey: 'finite-' + snapshot.stateRevision, kind: 'finite',
        select: row => row.action.actionType === actionType && (actionType !== 'choose_first_actor'
          || row.action.sourceAction.chosenFirstActorSideKey === first) });
    };
    const apply = async (domain, parameters) => native.commit({ roomId, credential: seats[domain.sideKey],
      operationKey: 'intent-' + (await load()).stateRevision, select: row => row.domainId === domain.domainId,
      parameters: () => parameters });
    await finite('resolve_mission_start_of_round');
    await finite('choose_first_actor');
    const place = menu(await load()).parameterDomains.find(row => row.definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID);
    assert.ok(place);
    await apply(place, { activeUnitId: 'firebat',
      paymentCardInstanceIds: place.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1),
      positions: [{ xMilliInches: 15100, yMilliInches: 7800, rotationDegrees: 0 }] });
    await apply(menu(await load()).parameterDomains.find(row => row.actionType === 'finish_activation'), {});
    await finite('pass');
    await finite('pass');
    await finite('choose_first_actor');
    await finite('pass');
    await finite('pass');
    await finite('choose_first_actor', 'player2');
    const before = await load(), state = before.envelope.state;
    assert.equal(state.phase, 'combat');
    const fight = menu(before).parameterDomains.find(row => row.actionType === 'fight' && row.pieceId === 'enemy');
    assert.ok(fight, JSON.stringify(menu(before).unsupportedDiagnostics));
    const attack = fightParameters(fight);
    assert.equal(unwrap(bound.runtime.instantiate(state, fight, attack).action, entry => entry.fireWallThreat), null);
    const radius = (target.baseWidthInches + leader.baseWidthInches) / 2;
    const errors = [];
    let plan;
    for (const angle of [45, 40, 50, 35, 55]) {
      const radians = angle * Math.PI / 180;
      for (const offset of [0.002, 0.004, 0.008, 0.016]) {
        const x = Math.round((target.xInches + (radius + offset) * Math.cos(radians)) * 1000);
        const y = Math.round((target.yInches - (radius + offset) * Math.sin(radians)) * 1000);
        const intent = { ...attack, closeRanksMode: 'move', leadingModelId: leader.id, path: [point(x, y)], placements: [] };
        try {
          const request = bound.runtime.instantiate(state, fight, intent).action;
          wall = unwrap(request, entry => entry.fireWallThreat)?.fireWallThreat;
          if (wall) {
            assert.equal(request.chance, undefined);
            plan = intent;
            break;
          }
        } catch (error) { errors.push(error.message); }
      }
      if (plan) break;
    }
    assert.ok(plan, [...new Set(errors)].join('\n'));
    endPoint = plan.path.at(-1);
    await apply(fight, plan);
    const held = await load();
    boundaryRevision = held.stateRevision;
    assert.equal(held.envelope.state.pendingOfficialFireWallMovement.stage, 'damage');
    assert.deepEqual(actor(held.envelope.state).models, actor(state).models);
    assert.equal(held.envelope.state.pendingOfficialMeleePoolChoice, undefined);
    assert.ok(!held.envelope.state.board.tokens.some(t => t.tokenId === wall.tokenId));
    assert.equal(menu(held, 'player1').candidates.length + menu(held, 'player1').parameterDomains.length, 0);
    for (let step = 0; step < 8; step++) {
      const snapshot = await load();
      if (snapshot.envelope.state.pendingOfficialFireWallMovement?.stage !== 'damage') break;
      const options = menu(snapshot);
      assert.equal(options.parameterDomains.length + options.candidates.length, 1);
      const domain = options.parameterDomains[0];
      if (domain) await apply(domain, timingParameters(domain.sourceDomain || domain));
      else await finite(options.candidates[0].actionType);
    }
    const settled = await load(), afterDamage = settled.envelope.state;
    assert.equal(actor(afterDamage).isDestroyed, destroyed);
    if (destroyed) {
      assert.equal(afterDamage.pendingOfficialFireWallMovement, undefined);
      assert.equal(afterDamage.pendingOfficialMeleePoolChoice, undefined);
    } else {
      movementRevision = settled.stateRevision;
      assert.equal(afterDamage.pendingOfficialFireWallMovement.stage, 'fight');
      assert.equal(afterDamage.pendingOfficialFireWallMovement.closeRanksCommitted, true);
      assert.equal(Math.round(actor(afterDamage).models[0].xInches * 1000), endPoint.xMilliInches);
      assert.equal(Math.round(actor(afterDamage).models[0].yInches * 1000), endPoint.yMilliInches);
      const next = menu(settled);
      assert.equal(next.candidates.length, 0);
      assert.equal(next.parameterDomains.length, 1);
      const [followup] = next.parameterDomains;
      assert.equal(followup.profileKey, fight.profileKey);
      assert.deepEqual(followup.parameterSchema.properties.closeRanksMode.enum, ['decline']);
      assert.throws(() => bound.runtime.instantiate(afterDamage, followup, plan), /FIRE_WALL_CLOSE_RANKS_ALREADY_COMMITTED/);
      await apply(followup, fightParameters(followup));
      for (let step = 0; step < 14; step++) {
        const snapshot = await load(), world = snapshot.envelope.state;
        if (!world.pendingAction && !world.pendingOfficialMeleePoolChoice && !world.pendingOfficialReactionWindow) break;
        const options = menu(snapshot);
        const domain = options.parameterDomains[0];
        if (domain) await apply(domain, timingParameters(domain.sourceDomain || domain));
        else await finite(options.candidates[0].actionType);
      }
    }
    head = await load();
    assert.equal(head.envelope.state.pendingOfficialFireWallMovement, undefined);
  } finally { native.close(); }
  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const bundle = await cold.store.loadReplayBundle(roomId);
    const journal = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const events = journal.flatMap(receipt => receipt.events);
    const trigger = events.findIndex(event => event.type === 'fire_wall_triggered_before_movement');
    const damage = events.findIndex(event => event.type === 'automatic_hits_damage');
    const moved = events.findIndex(event => event.type === 'close_ranks_movement_committed');
    const hits = events.findIndex(event => event.type === 'melee_hit_pool_rolled' || event.type === 'close_combat_attack');
    assert.ok(trigger >= 0 && damage > trigger);
    assert.equal(events[damage].stages.armourRolls.length, 5);
    assert.equal(events[damage].sideKey, 'player1');
    assert.ok(destroyed ? moved === -1 && hits === -1 : moved > damage && hits > moved);
    assert.equal(events.filter(event => event.type === 'close_combat_attack').length, destroyed ? 0 : 1);
    assert.equal(journal[boundaryRevision - 1].action.chance, undefined);
    const replay = cold.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal });
    assert.equal(replay.ok, true);
    assert.deepEqual(replay.envelope, head.envelope);
    const proof = { id, roomId, directoryRef: path.relative(root, directory), boundaryRevision,
      ...(movementRevision ? { movementRevision, endPoint } : {}), tokenId: wall.tokenId,
      signedActions: journal.length, actualDamage: events[damage].stages.totalDamage,
      destroyedBeforeMovement: destroyed, actualFightResolved: !destroyed, coldReplay: true, stateHash: head.envelope.stateHash };
    results.push(proof);
    console.log(JSON.stringify(proof));
  } finally { cold.close(); }
}
const proof = { schema: 'starcraft_tmg_wave4_fire_wall_close_ranks_v1', status: 'passed_scoped',
  definitionId: OFFICIAL_INCINERATOR_GAUNTLETS_ID, results, sourceHeldDefinitions: 39,
  fullAtomAdmission: false, fullMatchAdmission: false, modelCalls: 0 };
await atomicWrite(selected ? path.join(output, 'result.public.json')
  : path.join(root, 'docs/development/wave4/evidence/fire-wall-close-ranks.public.json'), JSON.stringify(proof, null, 2) + '\n');
