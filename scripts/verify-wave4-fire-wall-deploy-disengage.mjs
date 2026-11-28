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
const outputDirectory = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-deploy-disengage-'));
const only = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const cases = ['deploy-survivor', 'deploy-destroyed', 'disengage'].filter(id => !only || id === only);
assert.ok(cases.length);
const point = (xMilliInches, yMilliInches) => ({ xMilliInches, yMilliInches, elevation: 'ground', supportTerrainIds: [] });
const findUnit = state => state.pieces.find(piece => piece.id === 'enemy');
const results = [];
function threat(action) {
  for (let current = action; current; current = current.sourceAction) {
    if (current.fireWallThreat) return current.fireWallThreat;
  }
  return null;
}

for (const id of cases) {
  const deploying = id.startsWith('deploy');
  const destroyed = id === 'deploy-destroyed';
  const actionType = deploying ? 'deploy' : 'disengage';
  const roomId = 'wave4-fire-wall-' + id + '-' + path.basename(outputDirectory);
  const directory = path.join(outputDirectory, id);
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true, opponentRecordKey: 'goliath',
    upgrades: [{ upgradeName: 'Incinerator Gauntlets' }] });
  Object.assign(scene.runtimeOptions, { includeFireWallPlacementOnly: false, includeFireWallMovement: true,
    includeFireWallCharge: true, includeFireWallDeployAndDisengage: true, includeHits: true });
  delete scene.scenario.fireWallPlacementOnly;
  scene.scenario.kind = 'wave4_fire_wall_deploy_disengage';
  scene.scenario.caseId = id;
  const actor = findUnit(scene.state), [leader] = actor.models;
  assert.equal(actor.models.length, 1);
  if (deploying) {
    const firebat = scene.state.pieces.find(piece => piece.id === 'firebat');
    for (const model of firebat.models) model.xInches -= 6.5;
    Object.assign(actor, { isOnField: false, isInReserves: true, deploymentStatus: 'in_reserves_awaiting_legal_deploy',
      xInches: null, yInches: null });
    Object.assign(leader, { isOnField: false, xInches: null, yInches: null });
    scene.state.reserveManifestBySide = { player1: [], player2: [{ pieceId: actor.id, deploymentStatus: actor.deploymentStatus }] };
  } else {
    leader.xInches = 16.6;
  }
  if (destroyed) {
    actor.damageMarker = leader.remainingWounds - 1;
    leader.damage = actor.damageMarker;
    leader.remainingWounds = 1;
  }
  declareWave3EngineeringCoherencyV1(scene.state, { planIdPrefix: roomId });
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
  const native = bound.open();
  let finish, boundaryRevision, verifiedThreat;
  try {
    const seats = await native.create(roomId, bound.authority);
    const head = () => native.store.loadRoom(roomId);
    const menu = (room, sideKey) => bound.runtime.enumerate(room.envelope.state, { sideKey, matchBinding: room.envelope.matchBinding });
    const finite = (side, actionType, operationKey = actionType) => native.commit({ roomId, credential: seats[side],
      operationKey, kind: 'finite', select: entry => entry.action.actionType === actionType
        && (actionType !== 'choose_first_actor' || entry.action.sourceAction.chosenFirstActorSideKey === 'player1') });
    const apply = (domain, operationKey, parameters) => native.commit({ roomId, credential: seats[domain.sideKey],
      operationKey, select: entry => entry.domainId === domain.domainId, parameters: () => parameters });
    await finite('player1', 'resolve_mission_start_of_round');
    await finite('player1', 'choose_first_actor');
    const placement = menu(await head(), 'player1').parameterDomains.find(row => row.definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID);
    assert.ok(placement);
    await apply(placement, 'set-wall', { activeUnitId: 'firebat',
      paymentCardInstanceIds: placement.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1),
      positions: [{ xMilliInches: deploying ? 1450 : 19100, yMilliInches: 12000, rotationDegrees: 90 }] });
    const endFirebat = menu(await head(), 'player1').parameterDomains.find(row => row.actionType === 'finish_activation');
    await apply(endFirebat, 'finish-firebat', {});
    const before = await head();
    const motion = menu(before, 'player2').parameterDomains.find(row => row.actionType === actionType && row.pieceId === 'enemy');
    assert.ok(motion, 'FIRE_WALL_HOST_MISSING:' + actionType);
    let raw = motion;
    while (raw.sourceDomain) raw = raw.sourceDomain;
    const edge = raw.constraints.entrySegments?.find(row => row.side === 'left');
    const parameters = { leadingModelId: leader.id, placements: [],
      ...(deploying ? { entrySegmentId: edge.segmentId, entryAlongEdgeMilliInches: 12000 } : {}),
      path: [deploying ? point(2000, 12000) : point(20100, 12000)] };
    const unchanged = bound.runtime.instantiate(before.envelope.state, motion, deploying
      ? { ...parameters, entryAlongEdgeMilliInches: 20000, path: [point(2000, 20000)] }
      : { ...parameters, path: [point(16600, 15800)] });
    assert.equal(threat(unchanged.action), null);
    verifiedThreat = threat(bound.runtime.instantiate(before.envelope.state, motion, parameters).action);
    assert.ok(verifiedThreat && verifiedThreat.leadingPathSegment !== null);
    await apply(motion, 'start-' + actionType, parameters);
    const held = await head();
    boundaryRevision = held.stateRevision;
    assert.equal(held.envelope.state.pendingOfficialFireWallMovement.stage, 'damage');
    assert.deepEqual(findUnit(held.envelope.state).models, findUnit(before.envelope.state).models);
    assert.equal(findUnit(held.envelope.state).isInReserves, deploying);
    assert.ok(!held.envelope.state.board.tokens.some(row => row.tokenId === verifiedThreat.tokenId));
    const opposingMenu = menu(held, 'player1');
    assert.equal(opposingMenu.candidates.length + opposingMenu.parameterDomains.length, 0);
    for (let index = 0; index < 7; index++) {
      const room = await head(), state = room.envelope.state;
      if (!state.pendingOfficialFireWallMovement) break;
      assert.equal(state.pendingOfficialFireWallMovement.stage, 'damage');
      assert.equal(findUnit(state).isInReserves, deploying);
      assert.equal(findUnit(state).isOnField, !deploying);
      const legal = menu(room, 'player2');
      assert.equal(legal.candidates.length + legal.parameterDomains.length, 1);
      if (legal.parameterDomains.length) {
        const [domain] = legal.parameterDomains;
        await apply(domain, 'defend-' + index, timingParameters(domain.sourceDomain || domain));
      } else {
        await finite('player2', legal.candidates[0].actionType, 'roll-' + index);
      }
    }
    finish = await head();
    const world = finish.envelope.state;
    assert.equal(world.pendingOfficialFireWallMovement, undefined);
    assert.equal(world.pendingOfficialAutomaticHits, undefined);
    const unit = findUnit(world);
    assert.equal(unit.isOnField, !destroyed);
    assert.equal(unit.isInReserves, false);
    assert.equal(unit.isDestroyed, destroyed);
    if (deploying) {
      assert.equal(unit.deploymentStatus, destroyed ? 'destroyed' : 'deployed');
      assert.equal(world.reserveManifestBySide.player2[0].deploymentStatus, unit.deploymentStatus);
    } else {
      assert.ok(unit.disengageAssaultRestriction);
    }
    assert.equal(unit.models[0].xInches, destroyed ? null : parameters.path[0].xMilliInches / 1000);
  } finally { native.close(); }
  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const saved = await cold.store.loadReplayBundle(roomId);
    const journal = saved.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const events = journal.flatMap(receipt => receipt.events);
    const damageIndex = events.findIndex(event => event.type === 'automatic_hits_damage');
    const motionIndex = events.findIndex(event => event.type === 'unit_' + actionType + '_resolved');
    assert.ok(damageIndex > events.findIndex(event => event.type === 'fire_wall_triggered_before_movement'));
    const damage = events[damageIndex];
    assert.equal(damage.stages.hits, 5);
    assert.equal(damage.sideKey, 'player1');
    assert.ok(destroyed ? motionIndex === -1 : motionIndex > damageIndex);
    const replay = cold.engine.replay({ initialEnvelope: saved.initialEnvelope, journal });
    assert.ok(replay.ok);
    assert.deepEqual(replay.envelope, finish.envelope);
    const proof = { id, actionType, roomId, directoryRef: path.relative(root, directory), boundaryRevision,
      signedActions: journal.length, actualDamage: damage.stages.totalDamage, reservesRetainedDuringDamage: deploying,
      leadingPathCrossing: verifiedThreat.leadingPathSegment !== null, nonTriggerPreviewVerified: true,
      movementResumed: motionIndex >= 0, destroyedBeforeDeployment: destroyed,
      disengageRestrictionApplied: !deploying, coldReplay: true, stateHash: finish.envelope.stateHash };
    results.push(proof);
    console.log(JSON.stringify(proof));
  } finally { cold.close(); }
}
const proof = { schema: 'starcraft_tmg_wave4_fire_wall_deploy_disengage_v1', status: 'passed_scoped',
  definitionId: OFFICIAL_INCINERATOR_GAUNTLETS_ID, results, sourceHeldDefinitions: 39,
  fullAtomAdmission: false, fullMatchAdmission: false, modelCalls: 0 };
await atomicWrite(only ? path.join(outputDirectory, 'result.public.json')
  : path.join(root, 'docs/development/wave4/evidence/fire-wall-deploy-disengage.public.json'), JSON.stringify(proof, null, 2) + '\n');
