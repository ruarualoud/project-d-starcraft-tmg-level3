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
import { wave4SourceDomain } from './support/wave4-pvp-ability-witness-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4FirebatInputs(root);
const only = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const resume = process.argv.find(arg => arg.startsWith('--resume='))?.slice(9);
const outputPrefix = path.join(root, 'build/wave4-web/firebat/fire-wall-deploy-disengage-');
const outputDirectory = resume ? path.resolve(root, resume) : await fs.mkdtemp(outputPrefix);
assert.ok(!resume || only === 'deploy-multimodel' && outputDirectory.startsWith(outputPrefix)
  && /^[a-z0-9]{6}$/iu.test(outputDirectory.slice(outputPrefix.length)));
const cases = only === 'deploy-multimodel' ? [only]
  : ['deploy-survivor', 'deploy-destroyed', 'disengage'].filter(id => !only || id === only);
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
function formationEntry(domain, entryAlongEdgeInches) {
  const raw = wave4SourceDomain(domain);
  const edge = raw.constraints.entrySegments.find(row => row.side === 'left'
    && row.startInches <= entryAlongEdgeInches && entryAlongEdgeInches <= row.endInches);
  assert.ok(edge);
  const [leader, ...followers] = raw.constraints.modelProfiles;
  const spacing = Math.max(leader.baseDepthMilliInches, leader.baseWidthMilliInches) + 150;
  const x = 2300, y = entryAlongEdgeInches * 1000;
  const slots = [[-1, 0], [0, 1], [-1, 1], [0, -1], [-1, -1], [0, 2], [-1, 2], [0, -2]];
  return {
    leadingModelId: leader.modelId, entrySegmentId: edge.segmentId, entryAlongEdgeMilliInches: y, path: [point(x, y)],
    placements: followers.map(({ modelId }, index) => {
      const [column, row] = slots[index];
      return { modelId, ...point(x + spacing * column, y + spacing * row), rotationDegrees: 0 };
    }),
  };
}
function takeDeploymentLeader(domain, leadingId) {
  const raw = wave4SourceDomain(domain);
  const schema = raw.parameterSchema.casualtyModelIds;
  if (schema) {
    assert.ok(schema.items.enum.includes(leadingId) && schema.minItems > 0);
    const others = schema.items.enum.filter(modelId => modelId !== leadingId);
    return { casualtyModelIds: [leadingId, ...others].slice(0, schema.minItems) };
  }
  const selected = raw.constraints?.legalSelections?.find(row => row.casualtyModelIds.includes(leadingId));
  return selected ? { casualtySelectionHash: selected.selectionHash } : timingParameters(raw);
}

for (const id of cases) {
  const deploying = id.startsWith('deploy');
  const formation = id === 'deploy-multimodel';
  const destroyed = id === 'deploy-destroyed';
  const actionType = deploying ? 'deploy' : 'disengage';
  const roomId = 'wave4-fire-wall-' + id + '-' + path.basename(outputDirectory);
  const directory = path.join(outputDirectory, id);
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true, opponentRecordKey: formation ? 'marine' : 'goliath',
    upgrades: [{ upgradeName: 'Incinerator Gauntlets' }] });
  Object.assign(scene.runtimeOptions, { includeFireWallPlacementOnly: false, includeFireWallMovement: true,
    includeFireWallCharge: true, includeFireWallDeployAndDisengage: true, includeHits: true });
  delete scene.scenario.fireWallPlacementOnly;
  scene.scenario.kind = 'wave4_fire_wall_deploy_disengage';
  scene.scenario.caseId = id;
  const actor = findUnit(scene.state), [leader] = actor.models;
  const reserveSupplyBefore = actor.currentSupply;
  if (formation) assert.ok(actor.models.length > 5 && actor.models.length <= 9);
  else assert.equal(actor.models.length, 1);
  if (deploying) {
    const firebat = scene.state.pieces.find(piece => piece.id === 'firebat');
    for (const model of firebat.models) model.xInches -= 6.5;
    Object.assign(actor, { isOnField: false, isInReserves: true, deploymentStatus: 'in_reserves_awaiting_legal_deploy',
      xInches: null, yInches: null });
    for (const model of actor.models) Object.assign(model, { isOnField: false, xInches: null, yInches: null });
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
  let finish, boundaryRevision, verifiedThreat, replan;
  try {
    const seats = await native.create(roomId, bound.authority);
    const head = () => native.store.loadRoom(roomId);
    const menu = (room, sideKey) => bound.runtime.enumerate(room.envelope.state, { sideKey, matchBinding: room.envelope.matchBinding });
    const finite = (side, actionType, operationKey = actionType) => native.commit({ roomId, credential: seats[side],
      operationKey, kind: 'finite', select: entry => entry.action.actionType === actionType
        && (actionType !== 'choose_first_actor' || entry.action.sourceAction.chosenFirstActorSideKey === 'player1') });
    const apply = (domain, operationKey, parameters) => native.commit({ roomId, credential: seats[domain.sideKey],
      operationKey, select: entry => entry.domainId === domain.domainId, parameters: () => parameters });
    if (!resume) {
      await finite('player1', 'resolve_mission_start_of_round');
      await finite('player1', 'choose_first_actor');
      const placement = menu(await head(), 'player1').parameterDomains.find(row => row.definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID);
      assert.ok(placement);
      await apply(placement, 'set-wall', { activeUnitId: 'firebat',
        paymentCardInstanceIds: placement.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1),
        positions: [{ xMilliInches: deploying ? 1450 : 19100, yMilliInches: 12000, rotationDegrees: 90 }] });
      const endFirebat = menu(await head(), 'player1').parameterDomains.find(row => row.actionType === 'finish_activation');
      await apply(endFirebat, 'finish-firebat', {});
    }
    const before = await head();
    if (resume) {
      assert.equal(before.stateRevision, 4);
      assert.equal(before.envelope.state.activeSideKey, 'player2');
      assert.ok(before.envelope.state.board.tokens.some(row => row.tokenKind === 'fire_wall'));
    }
    const motion = menu(before, 'player2').parameterDomains.find(row => row.actionType === actionType && row.pieceId === 'enemy');
    assert.ok(motion, 'FIRE_WALL_HOST_MISSING:' + actionType);
    const raw = wave4SourceDomain(motion);
    const edge = raw.constraints.entrySegments?.find(row => row.side === 'left');
    const parameters = formation ? formationEntry(motion, 12) : { leadingModelId: leader.id, placements: [],
      ...(deploying ? { entrySegmentId: edge.segmentId, entryAlongEdgeMilliInches: 12000 } : {}),
      path: [deploying ? point(2000, 12000) : point(20100, 12000)] };
    const unchanged = bound.runtime.instantiate(before.envelope.state, motion, formation ? formationEntry(motion, 20) : deploying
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
      assert.equal(findUnit(state).isInReserves, deploying);
      assert.equal(findUnit(state).isOnField, !deploying);
      const legal = menu(room, 'player2');
      assert.equal(legal.candidates.length + legal.parameterDomains.length, 1);
      if (formation && state.pendingOfficialFireWallMovement.stage === 'replan') {
        const unit = findUnit(state);
        assert.equal(unit.models.find(model => model.id === parameters.leadingModelId).isDestroyed, true);
        assert.equal(state.officialRoundSupplyState.onTableSupplyBySide.player2, 0);
        const [domain] = legal.parameterDomains;
        assert.equal(domain.actionType, 'deploy');
        assert.equal(domain.pieceId, unit.id);
        const revised = formationEntry(domain, 20);
        const survivors = unit.models.filter(model => !model.isDestroyed).map(model => model.id).sort();
        assert.deepEqual([revised.leadingModelId, ...revised.placements.map(row => row.modelId)].sort(), survivors);
        await apply(domain, 'replan-deploy-survivors', revised);
        replan = { waitingRevision: room.stateRevision, oldLeaderId: parameters.leadingModelId,
          newLeaderId: revised.leadingModelId, survivedModelIds: survivors, intendedPlacements: revised };
        break;
      }
      assert.equal(state.pendingOfficialFireWallMovement.stage, 'damage');
      if (legal.parameterDomains.length) {
        const [domain] = legal.parameterDomains;
        const choice = formation && domain.actionType === 'choose_automatic_hits_casualties'
          ? takeDeploymentLeader(domain, parameters.leadingModelId) : timingParameters(domain.sourceDomain || domain);
        await apply(domain, 'defend-' + index, choice);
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
    if (formation) {
      assert.ok(replan, 'FIRE_WALL_DEPLOY_LEADER_CASUALTY_REPLAN_REQUIRED');
      const placements = [{ modelId: replan.newLeaderId, ...replan.intendedPlacements.path.at(-1) },
        ...replan.intendedPlacements.placements];
      for (const { modelId, xMilliInches, yMilliInches } of placements) {
        const model = unit.models.find(row => row.id === modelId);
        assert.ok(model.isOnField && !model.isDestroyed);
        assert.deepEqual([model.xInches, model.yInches], [xMilliInches / 1000, yMilliInches / 1000]);
      }
      assert.equal(unit.currentModels, replan.survivedModelIds.length);
      assert.equal(unit.models.find(model => model.id === replan.oldLeaderId).isOnField, false);
      assert.equal(world.officialRoundSupplyState.onTableSupplyBySide.player2, unit.currentSupply);
    } else assert.equal(unit.models[0].xInches, destroyed ? null : parameters.path[0].xMilliInches / 1000);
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
    if (formation) {
      assert.ok(damage.casualtyModelIds.includes(replan.oldLeaderId));
      assert.ok(events.some(event => event.type === 'fire_wall_movement_replan_required'));
      const accepted = journal.find(row => row.postStateRevision === replan.waitingRevision + 1);
      assert.equal(accepted.applyingSeatKey, 'player2');
      assert.ok(accepted.refereeSignature);
      assert.ok(events.filter(event => event.type === 'unit_deploy_resolved' && event.pieceId === 'enemy').length === 1);
    }
    const replay = cold.engine.replay({ initialEnvelope: saved.initialEnvelope, journal });
    assert.ok(replay.ok);
    assert.deepEqual(replay.envelope, finish.envelope);
    const proof = { id, actionType, roomId, directoryRef: path.relative(root, directory), boundaryRevision,
      signedActions: journal.length, actualDamage: damage.stages.totalDamage, reservesRetainedDuringDamage: deploying,
      leadingPathCrossing: verifiedThreat.leadingPathSegment !== null, nonTriggerPreviewVerified: true,
      movementResumed: motionIndex >= 0, destroyedBeforeDeployment: destroyed,
      ...(formation ? { replan, casualtyModelIds: damage.casualtyModelIds,
        reserveSupplyBefore, onTableSupplyAfterDeployment: finish.envelope.state.officialRoundSupplyState.onTableSupplyBySide.player2 } : {}),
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
