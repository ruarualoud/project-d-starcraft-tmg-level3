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
const blink = 'unit:stalker/blink-movement-phase@1';
const squadron = 'unit:stalker/squadron-any-phase@1';
const phase = 'card:warp_prism/phase-any@1';
const inputs = await loadWave4FirebatInputs(root);
const output = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-set-'));
const selected = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const cases = selected === 'blink-replan' ? [selected]
  : ['blink-survives', 'blink-destroyed', 'warp-prism'].filter(id => !selected || selected === id);
assert.ok(cases.length);
const actor = state => state.pieces.find(piece => piece.id === 'enemy');
const cards = state => state.cardResources.player2;
const location = (modelId, xMilliInches, yMilliInches = 17350) => ({
  modelId, xMilliInches, yMilliInches, elevation: 'ground', supportTerrainIds: [],
});
function wallThreat(action) {
  for (let row = action; row; row = row.sourceAction) if (row.fireWallThreat) return row.fireWallThreat;
  return null;
}

const results = [];
for (const id of cases) {
  const isBlink = id !== 'warp-prism';
  const definitionId = isBlink ? blink : phase;
  const destroyed = id === 'blink-destroyed';
  const replan = id === 'blink-replan';
  const roomId = 'wave4-fire-wall-' + id + '-' + path.basename(output);
  const directory = path.join(output, id);
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true, opponentRecordKey: 'stalker',
    opponentCompositionKind: replan ? 'large' : 'small',
    ...(replan ? { opponentCharacteristicDefinitionIds: [squadron], opponentCoherencyRangeMilliInches: 4000 } : {}),
    opponentFaction: 'daelaam', opponentCards: ['forge', 'warp_prism'],
    relocationDefinitionIds: [blink, phase], upgrades: [{ upgradeName: 'Incinerator Gauntlets' }] });
  Object.assign(scene.runtimeOptions, { includeFireWallPlacementOnly: false, includeFireWallMovement: true,
    includeFireWallCharge: true, includeFireWallDeployAndDisengage: true, includeFireWallCloseRanks: true,
    includeFireWallRelocationSet: true, includeHits: true });
  Object.assign(scene.scenario, { kind: 'wave4_fire_wall_set', caseId: id, fireWallPlacementOnly: false });
  const [leader, follower] = actor(scene.state).models;
  assert.equal(actor(scene.state).models.length, replan ? 2 : 1);
  Object.assign(leader, { xInches: 20, yInches: 17.35 });
  if (replan) Object.assign(follower, { xInches: 20, yInches: 20.60 });
  if (destroyed || replan) {
    const wounded = actor(scene.state);
    wounded.statuses = wounded.statuses.filter(status => status !== 'Shielded');
    wounded.firstModelShieldCapacityApplied = false;
    wounded.damageMarker = leader.remainingWounds - 1;
    leader.damage = wounded.damageMarker;
    leader.remainingWounds = 1;
  }
  declareWave3EngineeringCoherencyV1(scene.state, { planIdPrefix: roomId,
    coherencyRangeForPiece: piece => replan && piece.id === 'enemy' ? 4000 : undefined });
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
  const native = bound.open();
  let head, boundaryRevision, tokenId, replanRevision;
  try {
    const seats = await native.create(roomId, bound.authority);
    const load = () => native.store.loadRoom(roomId);
    const menu = (room, sideKey = room.envelope.state.activeSideKey) =>
      bound.runtime.enumerate(room.envelope.state, { sideKey, matchBinding: room.envelope.matchBinding });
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
    await apply(wall, { activeUnitId: 'firebat',
      paymentCardInstanceIds: wall.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1),
      positions: [{ xMilliInches: 17550, yMilliInches: 17350, rotationDegrees: 90 }] });
    await apply(menu(await load()).parameterDomains.find(row => row.actionType === 'finish_activation'), {});
    const before = await load(), state = before.envelope.state;
    const domain = menu(before).parameterDomains.find(row => row.definitionId === definitionId && row.pieceId === 'enemy');
    assert.ok(domain, 'FIRE_WALL_SET_SOURCE_REQUIRED:' + JSON.stringify(menu(before).unsupportedDiagnostics));
    const ids = isBlink ? domain.parameterSchema.paymentCardInstanceIds.enum.find(row => row.length === 1) : null;
    const proposal = { leadingModelId: leader.id,
      placements: [location(leader.id, 19350), ...(replan ? [location(follower.id, 19350, 20600)] : [])],
      ...(ids ? { paymentCardInstanceIds: ids } : {}) };
    const threat = wallThreat(bound.runtime.instantiate(state, domain, proposal).action);
    assert.ok(threat);
    assert.equal(threat.leadingPathSegment, null);
    if (replan) assert.ok(threat.endpointModelIds.includes(leader.id));
    else assert.deepEqual(threat.endpointModelIds, [leader.id]);
    tokenId = threat.tokenId;
    if (isBlink && !replan) {
      const beyond = { ...proposal, placements: [location(leader.id, 14100)] };
      assert.equal(wallThreat(bound.runtime.instantiate(state, domain, beyond).action), null);
      const token = state.board.tokens.find(row => row.tokenId === tokenId);
      assert.equal(Math.round(token.coordinate.y * 1000), beyond.placements[0].yMilliInches);
      assert.ok(token.coordinate.x * 1000 > beyond.placements[0].xMilliInches && token.coordinate.x < leader.xInches);
    }
    await apply(domain, proposal);
    const held = await load(), waiting = held.envelope.state;
    boundaryRevision = held.stateRevision;
    assert.equal(waiting.pendingOfficialFireWallMovement.stage, 'damage');
    assert.deepEqual(actor(waiting).models, actor(state).models);
    assert.ok(!waiting.board.tokens.some(row => row.tokenId === tokenId));
    const spent = cards(waiting).filter(row => row.readiness === 'exhausted'
      && cards(state).find(card => card.cardInstanceId === row.cardInstanceId)?.readiness === 'ready');
    assert.equal(spent.length, 1);
    if (isBlink) assert.deepEqual(spent.map(row => row.cardInstanceId), ids);
    else assert.equal(spent[0].officialCardRecordKey, 'tactical_cards:warp_prism');
    assert.equal(menu(held, 'player1').parameterDomains.length + menu(held, 'player1').candidates.length, 0);
    for (let step = 0; step < 8; step++) {
      const snapshot = await load();
      if (!snapshot.envelope.state.pendingOfficialFireWallMovement) break;
      const options = menu(snapshot);
      assert.equal(options.parameterDomains.length + options.candidates.length, 1);
      const stepDomain = options.parameterDomains[0];
      if (replan && snapshot.envelope.state.pendingOfficialFireWallMovement.stage === 'set') {
        const current = actor(snapshot.envelope.state);
        assert.ok(current.isOnField && !current.isInReserves);
        assert.ok(current.models.find(row => row.id === leader.id).isDestroyed);
        assert.ok(stepDomain.constraints.placementCostCommitted);
        assert.deepEqual(current.models.filter(row => !row.isDestroyed).map(row => row.id), [follower.id]);
        assert.deepEqual(cards(snapshot.envelope.state), cards(waiting));
        await apply(stepDomain, { leadingModelId: follower.id, placements: [location(follower.id, 19750, 20600)] });
        replanRevision = snapshot.stateRevision + 1;
        break;
      }
      if (replan && stepDomain?.actionType === 'choose_automatic_hits_casualties') {
        const casualty = snapshot.envelope.state.pendingOfficialAutomaticHits.casualtyDomain;
        const chosen = casualty.legalSelections.find(row => row.casualtyModelIds.includes(leader.id));
        assert.ok(chosen);
        await apply(stepDomain, { casualtySelectionHash: chosen.selectionHash });
      } else if (stepDomain) await apply(stepDomain, timingParameters(stepDomain.sourceDomain || stepDomain));
      else await finite(options.candidates[0].actionType);
    }
    head = await load();
    const final = head.envelope.state;
    assert.equal(final.pendingOfficialFireWallMovement, undefined);
    assert.equal(actor(final).isDestroyed, destroyed);
    if (replan) {
      assert.ok(replanRevision);
      assert.deepEqual(actor(final).models.filter(row => !row.isDestroyed).map(({ id, xInches, yInches }) =>
        [id, xInches, yInches]), [[follower.id, 19.75, 20.60]]);
    } else assert.equal(actor(final).models[0].xInches, destroyed ? leader.xInches : 19.35);
    assert.deepEqual(cards(final), cards(waiting));
    assert.equal(final.activeAbilityUseHistory.filter(row => row.pieceId === 'enemy' && row.routeId === definitionId).length, 1);
    assert.ok(!menu(head).parameterDomains.some(row => row.definitionId === definitionId && row.pieceId === 'enemy'));
  } finally { native.close(); }
  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const saved = await cold.store.loadReplayBundle(roomId);
    const journal = saved.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const events = journal.flatMap(row => row.events);
    const committed = events.findIndex(row => row.type === (isBlink ? 'relocation_resource_paid' : 'ability_source_card_exhausted'));
    const triggered = events.findIndex(row => row.type === 'fire_wall_triggered_before_movement');
    const damage = events.findIndex(row => row.type === 'automatic_hits_damage');
    const relocated = events.findIndex(row => row.type === 'relocation_ability_resolved');
    assert.ok(committed >= 0 && triggered > committed && damage > triggered);
    assert.equal(events[triggered].leadingPathSegment, null);
    assert.equal(events[damage].stages.armourRolls.length, 5);
    assert.equal(events.filter(row => row.type === events[committed].type).length, 1);
    assert.ok(destroyed ? relocated === -1 : relocated > damage);
    if (replan) {
      assert.deepEqual(events[damage].casualtyModelIds, [leader.id]);
      assert.ok(events.some(row => row.type === 'fire_wall_set_replan_required'));
      assert.equal(journal.find(row => row.postStateRevision === replanRevision).applyingSeatKey, 'player2');
    }
    const replay = cold.engine.replay({ initialEnvelope: saved.initialEnvelope, journal });
    assert.ok(replay.ok);
    assert.deepEqual(replay.envelope, head.envelope);
    const proof = { id, definitionId, roomId, directoryRef: path.relative(root, directory),
      boundaryRevision, tokenId, signedActions: journal.length, actualDamage: events[damage].stages.totalDamage,
      paymentCount: 1, paidWith: isBlink ? 'PE' : 'source_card',
      pathIgnored: true, crossesWithoutEndpointControlVerified: isBlink && !replan,
      ...(replan ? { replanRevision, casualtyModelIds: events[damage].casualtyModelIds, replacementLeaderId: follower.id,
        replacementPosition: { xMilliInches: 19750, yMilliInches: 20600 }, onTableReplanVerified: true } : {}),
      placementResumed: !destroyed, destroyedBeforePlacement: destroyed, coldReplay: true, stateHash: head.envelope.stateHash };
    results.push(proof);
    console.log(JSON.stringify(proof));
  } finally { cold.close(); }
}
const proof = { schema: 'starcraft_tmg_wave4_fire_wall_set_v1', status: 'passed_scoped',
  definitionId: OFFICIAL_INCINERATOR_GAUNTLETS_ID, results, sourceHeldDefinitions: 39,
  fullAtomAdmission: false, fullMatchAdmission: false, modelCalls: 0 };
await atomicWrite(selected ? path.join(output, 'result.public.json')
  : path.join(root, 'docs/development/wave4/evidence/fire-wall-set.public.json'), JSON.stringify(proof, null, 2) + '\n');
