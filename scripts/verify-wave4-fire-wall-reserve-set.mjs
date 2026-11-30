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
import { inspectOfficialMultiModelCasualtySelectionV1 } from '../packages/rule-atoms/official-multi-model-casualty-resolution-kernel-v1.mjs';
import { projectOfficialDeploymentSupplyV1 } from '../packages/rule-atoms/official-deployment-supply-projection-v1.mjs';
import { OFFICIAL_BEFORE_CASUALTY_FIRE_WALL_POLICY_V1 } from '../packages/rule-atoms/official-before-casualty-batch-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ambush = unit => 'unit:' + unit + '/burrow-ambush-movement-phase@1';
const inputs = await loadWave4FirebatInputs(root);
const output = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-reserve-set-'));
const selected = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const entryVariants = process.argv.includes('--entry-variants');
const detonationControl = process.argv.includes('--detonation-control');
assert.ok(!detonationControl || selected === 'replan' && !entryVariants);
const variants = {
  'friendly-anchor': { unitKey: 'raynor_s_raider__marine_', faction: 'raynor_s_raiders',
    definitionId: 'unit:raynor_s_raider__marine_/rapid-reinforcements-movement-phase@1',
    cards: [], anchor: 'marine' },
  'armed-and-ready': { unitKey: 'marine', faction: 'terran_armed_forces',
    definitionId: 'card:barracks__proxy_/armed-and-ready-any@1', cards: ['barracks__proxy_'], edge: 'bottom' },
  'warp-gate': { unitKey: 'zealot', faction: 'khalai',
    definitionId: 'card:warp_gate/warp-in-any@1', cards: ['warp_gate'], edge: 'bottom', protoss: true },
  'warp-gate-clear': { unitKey: 'zealot', faction: 'khalai',
    definitionId: 'card:warp_gate/warp-in-any@1', cards: ['warp_gate'], edge: 'bottom', protoss: true, clear: true },
  'warp-gate-replan': { unitKey: 'zealot', faction: 'khalai',
    definitionId: 'card:warp_gate/warp-in-any@1', cards: ['warp_gate'], edge: 'bottom', protoss: true, replan: true },
  'timing-push': { unitKey: 'zergling', faction: 'zagara_s_swarm',
    definitionId: 'card:spawning_pool__six_pool_/timing-push-any@1', cards: ['spawning_pool__six_pool_', 'reactive_creep'], edge: 'bottom' },
};
const cases = (entryVariants ? Object.keys(variants) : ['survives', 'destroyed', 'replan']).filter(id => !selected || id === selected);
assert.ok(cases.length);
const actor = state => state.pieces.find(row => row.id === 'enemy');
const firebat = state => state.pieces.find(row => row.id === 'firebat');
const point = (xMilliInches, yMilliInches) => ({ xMilliInches, yMilliInches, elevation: 'ground', supportTerrainIds: [] });
function wallThreat(action) {
  for (let row = action; row; row = row.sourceAction) if (row.fireWallThreat) return row.fireWallThreat;
  return null;
}
function assertInReserves(state, models, otherSupply) {
  const unit = actor(state);
  assert.ok(unit.isInReserves);
  assert.equal(unit.isOnField, false);
  assert.deepEqual(unit.models, models);
  assert.equal(state.reserveManifestBySide.player2[0].deploymentStatus, 'in_reserves_awaiting_legal_deploy');
  assert.equal(state.officialRoundSupplyState.onTableSupplyBySide.player2, otherSupply);
}

const results = [];
for (const id of cases) {
  const destroyed = id === 'destroyed';
  const variant = variants[id], nonEntryEdge = variant?.edge;
  const replan = id === 'replan' || variant?.replan === true;
  const unitKey = variant?.unitKey ?? (replan ? 'infested_trooper' : 'defiler');
  const definitionId = variant?.definitionId ?? ambush(unitKey);
  const mapPoint = (x, y) => nonEntryEdge ? point(y, x) : point(x, y);
  const roomId = 'wave4-fire-wall-reserve-set-' + id + '-' + path.basename(output);
  const directory = path.join(output, id);
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true, opponentRecordKey: unitKey,
    opponentFaction: variant?.faction ?? 'stukov_s_forces',
    opponentCards: variant?.cards ?? ['healing_pathogen', 'defiler_mound'],
    opponentAnchorRecordKey: variant?.anchor, opponentStartsInReserves: id === 'timing-push',
    opponentUpgrades: variant || replan ? [] : [{ upgradeName: 'Burrow Ambush' }],
    ...(detonationControl ? { reactionDefinitionIds: ['unit:infested_trooper/detonation-any-phase@1'],
      beforeCasualtyPolicyVersion: OFFICIAL_BEFORE_CASUALTY_FIRE_WALL_POLICY_V1.version } : {}),
    ...(variant?.protoss ? { protossSupportDefinitionIds: [definitionId] } : { relocationDefinitionIds: [definitionId] }),
    upgrades: [{ upgradeName: 'Incinerator Gauntlets' }] });
  Object.assign(scene.runtimeOptions, { includeFireWallPlacementOnly: false, includeFireWallMovement: true,
    includeFireWallCharge: true, includeFireWallDeployAndDisengage: true, includeFireWallCloseRanks: true,
    includeFireWallRelocationSet: !variant?.protoss, includeHits: true,
    ...(variant?.anchor ? { includeFireWallAnchorForm: true } : {}),
    ...(variant?.protoss ? { includeFireWallWarpGateSet: true, includeReleaseRosterActions: true } : {}) });
  Object.assign(scene.scenario, { kind: 'wave4_fire_wall_reserve_set', caseId: id, fireWallPlacementOnly: false });
  scene.roundDefinitionIds = scene.sourceDefinitionIds;
  for (const model of firebat(scene.state).models) {
    model.xInches -= 0.9;
    if (nonEntryEdge) [model.xInches, model.yInches] = [model.yInches, model.xInches];
  }
  const reserve = actor(scene.state), [leader] = reserve.models;
  if (!variant) assert.equal(reserve.models.length, replan ? 3 : 1);
  const anchor = scene.state.pieces.find(row => row.id === 'anchor');
  const otherSupply = anchor?.currentSupply ?? 0;
  Object.assign(reserve, { isOnField: false, isInReserves: true,
    deploymentStatus: 'in_reserves_awaiting_legal_deploy', xInches: null, yInches: null });
  for (const model of reserve.models) Object.assign(model, { isOnField: false, xInches: null, yInches: null });
  scene.state.reserveManifestBySide = { player1: [], player2: [{ pieceId: reserve.id, deploymentStatus: reserve.deploymentStatus }] };
  if (destroyed || replan) {
    if (variant?.protoss) {
      reserve.statuses = reserve.statuses.filter(status => status !== 'Shielded');
      reserve.firstModelShieldCapacityApplied = false;
    }
    reserve.damageMarker = leader.remainingWounds - 1;
    leader.damage = reserve.damageMarker;
    leader.remainingWounds = 1;
  }
  declareWave3EngineeringCoherencyV1(scene.state, { planIdPrefix: roomId });
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
  const native = bound.open();
  let head, boundaryRevision, tokenId, reserveSupply, replacementLeaderId;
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
      operationKey: 'intent-' + (await load()).stateRevision, select: row => row.domainId === domain.domainId,
      parameters: () => parameters });
    await finite('resolve_mission_start_of_round');
    await finite('choose_first_actor');
    const wall = menu(await load()).parameterDomains.find(row => row.definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID);
    assert.ok(wall);
    await apply(wall, { activeUnitId: 'firebat',
      paymentCardInstanceIds: wall.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1),
      positions: [{ xMilliInches: nonEntryEdge ? 12000 : 4500, yMilliInches: nonEntryEdge ? 4500 : 12000,
        rotationDegrees: nonEntryEdge ? 90 : 0 }] });
    const afterWall = await load();
    const shift = model => point(Math.round(model.xInches * 1000) + (nonEntryEdge ? 0 : 4000),
      Math.round(model.yInches * 1000) + (nonEntryEdge ? 4000 : 0));
    const models = firebat(afterWall.envelope.state).models, lead = models[1];
    const move = menu(afterWall).parameterDomains.find(row => row.actionType === 'move' && row.pieceId === 'firebat');
    assert.ok(move);
    await apply(move, { leadingModelId: lead.id, path: [shift(lead)],
      placements: models.filter(model => model.id !== lead.id).map(model => ({ modelId: model.id, ...shift(model), rotationDegrees: 0 })) });
    const postMove = await load();
    const finish = menu(postMove).parameterDomains.find(row => row.actionType === 'finish_activation');
    if (finish) await apply(finish, {});
    const before = await load(), state = before.envelope.state;
    assertInReserves(state, reserve.models, otherSupply);
    reserveSupply = state.officialRoundSupplyState.reserveSupplyBySide.player2;
    assert.ok(reserveSupply > 0);
    assert.ok(projectOfficialDeploymentSupplyV1(state, 'player2', 'enemy').poolRequirementSatisfied);
    const domain = menu(before, 'player2').parameterDomains.find(row => row.definitionId === definitionId && row.pieceId === 'enemy');
    assert.ok(domain);
    if (anchor) assert.deepEqual(domain.parameterSchema.anchorModelId.enum, anchor.models.map(model => model.id));
    const edge = state.officialDeploymentGeometryBinding.entryEdgesByPlayer.player2.segments.find(row => row.side === 'left');
    const ringOffsets = [[0, 0], [-1320, 0], [1320, 0], [0, -1320], [0, 1320],
      [-1320, -1320], [-1320, 1320], [1320, -1320], [1320, 1320], [0, -2640], [0, 2640], [-1320, -2640]];
    const offsets = variant?.protoss ? [[0, 0], [0, 1650], [0, -1650]] : id === 'timing-push' ? ringOffsets : null;
    const placementsAt = (x, y) => reserve.models.map((model, index) => {
      const [depth, along] = offsets ? offsets[index]
        : [variant ? Math.floor(index / 3) * 1320 : 0, 1320 * (variant ? index % 3 : index)];
      return { modelId: model.id, ...mapPoint(x + depth, y + along) };
    });
    const reference = anchor ? { anchorPieceId: anchor.id, anchorModelId: anchor.models[0].id }
      : nonEntryEdge ? { edgeSide: nonEntryEdge } : { entrySegmentId: edge.segmentId };
    const parameters = { leadingModelId: leader.id, ...reference, placements: placementsAt(2250, variant?.clear ? 24000 : 12000),
      ...(variant?.protoss ? { activeUnitId: reserve.id } : {}) };
    const quote = (x, y, override = {}) => bound.runtime.instantiate(state, domain,
      { ...parameters, placements: placementsAt(x, y), ...override }).action;
    if (anchor) assert.throws(() => quote(2250, 12000, { anchorPieceId: 'firebat' }), /RELOCATION_FRIENDLY_ANCHOR_INVALID/);
    if (nonEntryEdge) assert.throws(() => quote(2250, 12000, { edgeSide: edge.side }), /RELOCATION_NON_ENTRY_EDGE|NON_ENTRY_EDGE_DEPLOY_EDGE_INVALID/);
    const gapError = /RELOCATION_ENEMY_GAP|MODEL_BASE_GEOMETRY_ENEMY_SEPARATION/;
    if (nonEntryEdge) {
      const closerEnemy = structuredClone(state);
      for (const model of firebat(closerEnemy).models) model.yInches -= 4;
      const nearbyDomain = bound.runtime.enumerate(closerEnemy, { sideKey: 'player2' }).parameterDomains
        .find(row => row.definitionId === definitionId && row.pieceId === reserve.id);
      assert.ok(nearbyDomain);
      assert.throws(() => bound.runtime.instantiate(closerEnemy, nearbyDomain,
        { ...parameters, placements: placementsAt(2250, 12000) }), gapError);
    } else assert.throws(() => quote(anchor ? 7500 : 4500, 12000), gapError);
    assert.equal(wallThreat(quote(2250, 24000)), null);
    const threat = wallThreat(quote(2250, 12000));
    assert.ok(threat);
    assert.equal(threat.leadingPathSegment, null);
    assert.ok(threat.endpointModelIds.includes(leader.id));
    tokenId = threat.tokenId;
    await apply(domain, parameters);
    const held = await load(), waiting = held.envelope.state;
    boundaryRevision = held.stateRevision;
    if (variant?.clear) {
      assert.equal(waiting.pendingOfficialFireWallMovement, undefined);
      assert.ok(waiting.board.tokens.some(row => row.tokenId === tokenId));
    } else {
      assert.equal(waiting.pendingOfficialFireWallMovement?.stage, 'damage');
      assertInReserves(waiting, reserve.models, otherSupply);
      assert.ok(!waiting.board.tokens.some(row => row.tokenId === tokenId));
      assert.equal(menu(held, 'player1').parameterDomains.length + menu(held, 'player1').candidates.length, 0);
    }
    for (let step = 0; step < 8; step++) {
      const snapshot = await load(), previous = snapshot.envelope.state;
      const parent = previous.pendingOfficialFireWallMovement;
      if (!parent || parent.stage !== 'damage') break;
      assertInReserves(previous, reserve.models, otherSupply);
      const next = menu(snapshot);
      assert.equal(next.parameterDomains.length + next.candidates.length, 1);
      if (next.parameterDomains[0]?.actionType === 'choose_automatic_hits_casualties' && (replan || variant)) {
        const casualty = previous.pendingOfficialAutomaticHits.casualtyDomain;
        if (casualty.selectionMode === 'explicit_model_ids') {
          const casualtyModelIds = [], selectionContract = casualty.selectionContract;
          while (casualtyModelIds.length < selectionContract.casualtyCount) {
            const guidance = inspectOfficialMultiModelCasualtySelectionV1({ targetPieceId: reserve.id,
              selectionContract, casualtyModelIds, complete: false });
            assert.ok(guidance.valid && guidance.legalNextModelIds.length);
            casualtyModelIds.push(guidance.legalNextModelIds.find(modelId => (modelId === leader.id) === replan)
              ?? guidance.legalNextModelIds[0]);
          }
          await apply(next.parameterDomains[0], { casualtyModelIds });
        } else {
          const chosen = casualty.legalSelections.find(row => row.casualtyModelIds.includes(leader.id) === replan)
            ?? (!replan ? casualty.legalSelections[0] : null);
          assert.ok(chosen);
          await apply(next.parameterDomains[0], { casualtySelectionHash: chosen.selectionHash });
        }
      } else if (next.parameterDomains.length) await apply(next.parameterDomains[0],
        timingParameters(next.parameterDomains[0].sourceDomain || next.parameterDomains[0]));
      else await finite(next.candidates[0].actionType);
    }
    const snapshot = await load(), wounded = snapshot.envelope.state;
    const needsReplan = wounded.pendingOfficialFireWallMovement?.stage === 'set';
    if (replan) assert.equal(needsReplan, true);
    if (needsReplan) {
      const unit = actor(wounded);
      assert.ok(unit.isInReserves && !unit.isOnField);
      if (replan) assert.ok(unit.models.find(model => model.id === leader.id).isDestroyed);
      assert.ok(unit.models.every(model => model.isOnField === false && model.xInches === null && model.yInches === null));
      assert.equal(wounded.officialRoundSupplyState.onTableSupplyBySide.player2, otherSupply);
      const continuation = menu(snapshot);
      assert.equal(continuation.candidates.length, 0);
      assert.equal(continuation.parameterDomains.length, 1);
      const [newSet] = continuation.parameterDomains;
      assert.equal(newSet.definitionId, definitionId);
      assert.equal(newSet.constraints.placementCostCommitted, true);
      assert.ok(!newSet.parameterSchema.required.includes('paymentCardInstanceIds'));
      const surviving = new Set(unit.models.filter(model => !model.isDestroyed).map(model => model.id));
      const survivingPlacements = parameters.placements.filter(row => surviving.has(row.modelId));
      replacementLeaderId = survivingPlacements[0].modelId;
      if (variant && !surviving.has(leader.id)) survivingPlacements[0] = { ...parameters.placements[0], modelId: replacementLeaderId };
      await apply(newSet, { ...parameters, leadingModelId: replacementLeaderId, placements: survivingPlacements });
    }
    head = await load();
    const final = head.envelope.state, unit = actor(final);
    assert.equal(final.pendingOfficialFireWallMovement?.stage, undefined);
    assert.equal(unit.isDestroyed, destroyed);
    assert.equal(unit.isOnField, !destroyed);
    assert.equal(unit.isInReserves, false);
    const placedLeader = unit.models.find(model => model.id === (replacementLeaderId || leader.id));
    assert.equal(nonEntryEdge ? placedLeader.yInches : placedLeader.xInches, destroyed ? null : 2.25);
    assert.equal(unit.deploymentStatus, destroyed ? 'destroyed' : 'deployed');
    assert.equal(final.reserveManifestBySide.player2[0].deploymentStatus, unit.deploymentStatus);
    if (!destroyed) assert.equal(unit.activatedPhases.movement, true);
    assert.equal(final.officialRoundSupplyState.onTableSupplyBySide.player2, otherSupply + (destroyed ? 0 : unit.currentSupply));
    assert.equal(final.officialRoundSupplyState.reserveSupplyBySide.player2, 0);
    if (nonEntryEdge) {
      const cardId = domain.sourceDomain?.sourceInstanceId ?? domain.sourceInstanceId;
      assert.ok(cardId);
      const cards = value => value.cardResources.player2.map(card => [card.cardInstanceId, card.readiness]);
      const beforeCards = cards(state);
      assert.equal(beforeCards.find(([id]) => id === cardId)?.[1], 'ready');
      assert.deepEqual(cards(final), beforeCards.map(([id, status]) => [id, id === cardId ? 'exhausted' : status]));
      const uses = variant?.protoss ? final.protossUniqueUseHistory : final.activeAbilityUseHistory;
      assert.equal(uses.filter(row => (row.definitionId ?? row.routeId) === definitionId).length, 1);
    } else assert.deepEqual(final.cardResources, state.cardResources);
  } finally { native.close(); }
  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const saved = await cold.store.loadReplayBundle(roomId);
    const journal = saved.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const events = journal.flatMap(row => row.events);
    const trigger = events.findIndex(row => row.type === 'fire_wall_triggered_before_movement');
    const damage = events.findIndex(row => row.type === 'automatic_hits_damage');
    const location = events.findIndex(row => row.type === (variant?.protoss
      ? 'non_entry_edge_ground_deployed' : 'relocation_ability_resolved'));
    if (variant?.clear) assert.ok(trigger === -1 && damage === -1 && location >= 0);
    else {
      assert.ok(trigger >= 0 && damage > trigger);
      assert.equal(events[damage].stages.armourRolls.length, 5);
      assert.equal(events[damage].sideKey, 'player1');
      assert.ok(destroyed ? location === -1 : location > damage);
    }
    if (destroyed) assert.ok(events.some(row => row.type === 'unit_activation_finished' && row.pieceId === 'enemy'));
    if (!destroyed) {
      assert.equal(events[location].deploymentResolved, true);
      if (variant?.protoss && !variant.clear) assert.equal(events[trigger].protossDefinitionId, definitionId);
    }
    if (replacementLeaderId) {
      const replanned = events.findIndex(row => row.type === 'fire_wall_set_replan_required');
      assert.ok(replanned > damage && location > replanned);
      if (replan) assert.ok(events[damage].casualtyModelIds.includes(leader.id));
      assert.equal(events[location].leadingModelId, replacementLeaderId);
    }
    if (detonationControl) {
      assert.ok(events[damage].casualtyModelIds.length);
      assert.ok(!events.some(row => row.type === 'before_casualty_batch_interrupted'));
    }
    assert.ok(!events.some(row => row.type === 'relocation_resource_paid'));
    const sourcePayment = variant?.protoss ? 'tactical_card_exhausted' : 'ability_source_card_exhausted';
    const payment = events.findIndex(row => row.type === sourcePayment);
    assert.equal(events.filter(row => row.type === sourcePayment).length, nonEntryEdge ? 1 : 0);
    assert.ok(nonEntryEdge ? payment >= 0 && payment < (variant?.clear ? location : trigger) : payment === -1);
    const replay = cold.engine.replay({ initialEnvelope: saved.initialEnvelope, journal });
    assert.ok(replay.ok);
    assert.deepEqual(replay.envelope, head.envelope);
    const proof = { id, definitionId, roomId, directoryRef: path.relative(root, directory), boundaryRevision, tokenId,
      signedActions: journal.length,
      ...(variant?.clear ? { withWall: false } : { actualDamage: events[damage].stages.totalDamage }), entryFromReserves: true,
      entryManifestVerified: true, occupancyVerified: true, enemyGapGuardVerified: true, noTriggerControlVerified: true,
      ...(replacementLeaderId ? { casualtyModelIds: events[damage].casualtyModelIds, replacementLeaderId } : {}),
      ...(detonationControl ? { reservesDetonationUnavailable: true } : {}),
      ...(anchor ? { anchorPieceId: anchor.id, anchorModelId: anchor.models[0].id } : {}),
      ...(nonEntryEdge ? { nonEntryEdge } : {}), ...(variant?.protoss ? { protossWarpGate: true } : {}), paidWith: nonEntryEdge ? 'source_card' : 'none', placementResumed: !destroyed, destroyedBeforePlacement: destroyed,
      coldReplay: true, stateHash: head.envelope.stateHash };
    results.push(proof);
    console.log(JSON.stringify(proof));
  } finally { cold.close(); }
}
const proof = { schema: 'starcraft_tmg_wave4_fire_wall_set_v1', status: 'passed_scoped',
  definitionId: OFFICIAL_INCINERATOR_GAUNTLETS_ID, results, sourceHeldDefinitions: 39,
  fullAtomAdmission: false, fullMatchAdmission: false, modelCalls: 0 };
await atomicWrite(detonationControl ? path.join(root, 'docs/development/wave4/evidence/fire-wall-reserve-detonation-control.public.json')
  : selected ? path.join(output, 'result.public.json')
  : path.join(root, 'docs/development/wave4/evidence', entryVariants ? 'fire-wall-reserve-entry-variants.public.json' : 'fire-wall-reserve-set.public.json'), JSON.stringify(proof, null, 2) + '\n');
