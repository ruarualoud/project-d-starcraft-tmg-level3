import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID as definitionId } from '../packages/source-data/official-firebat-source-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { loadWave4FirebatInputs } from './compile-wave4-firebat.mjs';
import { createWave4FirebatScene } from './support/wave4-firebat-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-overlap-'));
const inputs = await loadWave4FirebatInputs(root);
const blink = 'unit:stalker/blink-movement-phase@1';
const selected = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const cases = [
  { id: 'friendly-first', sourceId: 'firebat', laterMove: true },
  { id: 'enemy-first', sourceId: 'enemy', laterMove: true },
  { id: 'destroyed', sourceId: 'enemy', destroyed: true },
  { id: 'blink', sourceId: 'ally', set: true },
].filter(test => !selected || test.id === selected);
assert.ok(cases.length);
const unit = (state, id) => state.pieces.find(piece => piece.id === id);
const point = (xMilliInches, yMilliInches) => ({ xMilliInches, yMilliInches, elevation: 'ground', supportTerrainIds: [] });
const threat = action => action && (action.fireWallThreat || threat(action.sourceAction));
const tokens = state => state.board.tokens.filter(token => token.tokenKind === 'fire_wall').map(token => token.tokenId).sort();

function sceneFor(test) {
  const rosters = test.set ? { opponentRecordKey: 'stalker', alliedRecordKey: 'firebat',
    opponentAnchorRecordKey: 'zealot', opponentFaction: 'daelaam', opponentCards: ['forge', 'warp_prism'],
    relocationDefinitionIds: [blink] }
    : { opponentRecordKey: 'firebat', alliedRecordKey: 'goliath', opponentAnchorRecordKey: 'goliath' };
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true, ...rosters,
    upgrades: [{ upgradeName: 'Incinerator Gauntlets' }] });
  const positions = test.set ? { firebat: [17, 5.2], ally: [17, 15], enemy: [12, 10], anchor: [25, 22] }
    : { firebat: [17, 5.2], enemy: [17, 15], ally: [12, 10], anchor: [25, 10] };
  for (const piece of scene.state.pieces) {
    const [x, y] = positions[piece.id];
    const dx = x - piece.models[0].xInches, dy = y - piece.models[0].yInches;
    for (const model of piece.models) {
      model.xInches += dx;
      model.yInches += dy;
    }
  }
  if (test.destroyed) {
    const target = unit(scene.state, 'ally'), [model] = target.models;
    target.damageMarker = model.remainingWounds - 1;
    model.damage = target.damageMarker;
    model.remainingWounds = 1;
  }
  declareWave3EngineeringCoherencyV1(scene.state, { planIdPrefix: 'fire-wall-overlap-' + test.id });
  Object.assign(scene.runtimeOptions, { includeFireWallPlacementOnly: false, includeFireWallMovement: true,
    includeFireWallOverlap: true, includeHits: true, ...(test.set ? { includeFireWallRelocationSet: true } : {}) });
  if (test.set) scene.roundDefinitionIds = scene.sourceDefinitionIds;
  Object.assign(scene.scenario, { kind: 'wave4_fire_wall_overlap', caseId: test.id, fireWallPlacementOnly: false });
  return scene;
}

const results = [];
for (const test of cases) {
  const roomId = 'wave4-fire-wall-overlap-' + test.id + '-' + path.basename(output);
  const directory = path.join(output, test.id);
  const scene = sceneFor(test);
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
  const native = bound.open();
  const chosenId = 'fire-wall:1:' + test.sourceId;
  const secondaryWallOwner = test.set ? 'ally' : 'enemy';
  const retainedId = 'fire-wall:1:' + (test.sourceId === 'firebat' ? secondaryWallOwner : 'firebat');
  const moverId = test.set ? 'enemy' : 'ally';
  const choosingSideKey = test.set ? 'player2' : 'player1';
  const otherSideKey = test.set ? 'player1' : 'player2';
  let final, motionEnd, boundaryRevision, choiceRevision, selectedBefore, placement;
  try {
    const credentials = await native.create(roomId, bound.authority);
    const load = () => native.store.loadRoom(roomId);
    const menu = (room, sideKey = room.envelope.state.activeSideKey) =>
      bound.runtime.enumerate(room.envelope.state, { sideKey, matchBinding: room.envelope.matchBinding });
    const finite = async type => {
      const room = await load(), state = room.envelope.state;
      return native.commit({ roomId, credential: credentials[state.activeSideKey || state.firstPlayerSideKey],
        operationKey: 'finite-' + room.stateRevision, kind: 'finite', select: row => row.action.actionType === type
          && (type !== 'choose_first_actor' || row.action.sourceAction.chosenFirstActorSideKey === 'player1') });
    };
    const apply = async (domain, parameters) => native.commit({ roomId, credential: credentials[domain.sideKey],
      operationKey: 'parameter-' + (await load()).stateRevision, select: row => row.domainId === domain.domainId, parameters: () => parameters });
    const find = async (type, pieceId, definition) => {
      const head = await load();
      const choice = menu(head).parameterDomains.find(row => row.actionType === type
        && (!pieceId || row.pieceId === pieceId) && (!definition || row.definitionId === definition));
      assert.ok(choice, 'NATIVE_REQUIRED_DOMAIN:' + type + ':' + pieceId + ':' + head.envelope.state.activeSideKey);
      return choice;
    };
    const settleHits = async () => {
      for (let i = 0; i < 8; i++) {
        const head = await load();
        if (!head.envelope.state.pendingOfficialAutomaticHits && !head.envelope.state.pendingOfficialHitsPoolChoice) return;
        const next = menu(head);
        assert.equal(next.candidates.length + next.parameterDomains.length, 1);
        if (next.parameterDomains[0]) await apply(next.parameterDomains[0], timingParameters(next.parameterDomains[0].sourceDomain || next.parameterDomains[0]));
        else await finite(next.candidates[0].actionType);
      }
      assert.fail('FIRE_WALL_HITS_DID_NOT_SETTLE');
    };
    await finite('resolve_mission_start_of_round');
    await finite('choose_first_actor');
    const placeWall = async (pieceId, yMilliInches) => {
      const pay = await find('resolve_characteristic_status_ability', pieceId, definitionId);
      await apply(pay, { activeUnitId: pieceId, paymentCardInstanceIds: pay.parameterSchema.paymentCardInstanceIds.enum
        .find(ids => ids.length === 1), positions: [{ xMilliInches: 17000, yMilliInches, rotationDegrees: 0 }] });
      await apply(await find('finish_activation', pieceId), {});
    };
    await placeWall('firebat', 9000);
    if (test.set) {
      const markerUnit = unit((await load()).envelope.state, 'anchor');
      const translate = model => point(Math.round(model.xInches * 1000) + 1000, Math.round(model.yInches * 1000));
      const [lead, ...followers] = markerUnit.models;
      await apply(await find('move', 'anchor'), { leadingModelId: lead.id, path: [translate(lead)],
        placements: followers.map(model => ({ modelId: model.id, ...translate(model), rotationDegrees: 0 })) });
      await apply(await find('finish_activation', 'anchor'), {});
    }
    await placeWall(secondaryWallOwner, 11000);
    const before = await load(), state = before.envelope.state;
    assert.deepEqual(tokens(state), [chosenId, retainedId].sort());
    const mover = unit(state, moverId), [lead] = mover.models;
    const move = test.set ? await find('resolve_relocation_ability', mover.id, blink) : await find('move', mover.id);
    const position = (x, y) => ({ modelId: lead.id, ...point(x, y), rotationDegrees: 0 });
    const destinationX = test.set ? 15700 : 16000;
    placement = test.set ? { leadingModelId: lead.id, placements: [position(destinationX, 10000)],
      paymentCardInstanceIds: move.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1) }
      : { leadingModelId: lead.id, path: [point(16000, 10000)], placements: [] };
    const quote = threat(bound.runtime.instantiate(state, move, placement).action);
    assert.deepEqual(quote?.options.map(row => row.tokenId), [chosenId, retainedId].sort());
    const clear = { ...placement, ...(test.set ? { placements: [position(12000, 13500)] } : { path: [point(12000, 13500)] }) };
    assert.equal(Boolean(threat(bound.runtime.instantiate(state, move, clear).action)), false);
    await apply(move, placement);
    const choosing = await load(), held = choosing.envelope.state;
    boundaryRevision = choosing.stateRevision;
    assert.equal(held.pendingOfficialFireWallMovement.stage, 'choose');
    assert.equal(held.pendingOfficialAutomaticHits, undefined);
    assert.deepEqual(tokens(held), [chosenId, retainedId].sort());
    assert.deepEqual(unit(held, mover.id).models, mover.models);
    assert.equal(menu(choosing, otherSideKey).parameterDomains.length + menu(choosing, otherSideKey).candidates.length, 0);
    const [choice] = menu(choosing, choosingSideKey).parameterDomains;
    assert.equal(menu(choosing, choosingSideKey).parameterDomains.length, 1);
    assert.equal(choice.actionType, 'choose_fire_wall_source');
    assert.deepEqual(choice.parameterSchema.fireWallTokenId.enum, [chosenId, retainedId].sort());
    assert.throws(() => bound.runtime.instantiate(held, choice, { fireWallTokenId: 'forged' }), /FIRE_WALL_SOURCE_CHOICE_INVALID/);
    await apply(choice, { fireWallTokenId: chosenId });
    const chosen = await load(), damage = chosen.envelope.state;
    choiceRevision = chosen.stateRevision;
    selectedBefore = damage.pendingOfficialFireWallMovement.sourceSideKey;
    assert.equal(selectedBefore, unit(state, test.sourceId).sideKey);
    assert.equal(damage.pendingOfficialAutomaticHits.pieceId, test.sourceId);
    assert.deepEqual(damage.pendingOfficialAutomaticHits.automaticHits, { hits: 5, damagePerHit: 1, targetUnitIds: [mover.id] });
    assert.deepEqual(tokens(damage), [retainedId]);
    assert.deepEqual(unit(damage, mover.id).models, mover.models);
    assert.throws(() => bound.runtime.instantiate(damage, choice, { fireWallTokenId: retainedId }), /FIRE_WALL_SOURCE_CHOICE_INVALID/);
    await settleHits();
    motionEnd = await load();
    const moved = motionEnd.envelope.state, after = unit(moved, mover.id);
    assert.equal(moved.pendingOfficialFireWallMovement, undefined);
    assert.equal(after.isDestroyed, Boolean(test.destroyed));
    assert.deepEqual(tokens(moved), [retainedId]);
    if (!test.destroyed) assert.equal(after.models[0].xInches, destinationX / 1000);
    if (test.laterMove) {
      await apply(await find('finish_activation', mover.id), {});
      const run = await find('move', 'anchor');
      const second = { leadingModelId: unit((await load()).envelope.state, 'anchor').models[0].id,
        path: [point(21100, 10000)], placements: [] };
      const next = (await load()).envelope.state;
      assert.equal(threat(bound.runtime.instantiate(next, run, second).action)?.tokenId, retainedId);
      await apply(run, second);
      await settleHits();
    }
    final = await load();
    if (test.laterMove) {
      assert.deepEqual(tokens(final.envelope.state), []);
      assert.equal(unit(final.envelope.state, 'anchor').models[0].xInches, 21.1);
    }
  } finally { native.close(); }

  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const bundle = await cold.store.loadReplayBundle(roomId);
    const journal = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const early = journal.slice(0, motionEnd.stateRevision).flatMap(row => row.events);
    const events = journal.flatMap(row => row.events);
    const chosen = early.find(event => event.type === 'fire_wall_source_chosen');
    const trigger = early.find(event => event.type === 'fire_wall_triggered_before_movement');
    const firstHits = early.filter(event => event.type === 'automatic_hits_damage');
    assert.equal(chosen.chosenTokenId, chosenId);
    assert.equal(chosen.chosenBySideKey, choosingSideKey);
    if (test.set) {
      const cost = early.filter(event => event.type === 'relocation_resource_paid');
      assert.equal(cost.length, 1);
      assert.ok(early.indexOf(cost[0]) < early.indexOf(chosen));
      assert.ok(early.some(event => event.type === 'relocation_ability_resolved' && event.definitionId === blink));
    }
    assert.deepEqual(chosen.retainedTokenIds, [retainedId]);
    assert.equal(trigger.tokenId, chosenId);
    assert.equal(firstHits.length, 1);
    assert.equal(firstHits[0].sideKey, selectedBefore);
    assert.equal(firstHits[0].stages.armourRolls.length, 5);
    if (test.laterMove) {
      assert.equal(events.filter(event => event.type === 'automatic_hits_damage').length, 2);
      assert.ok(events.some(event => event.type === 'fire_wall_triggered_before_movement'
        && event.tokenId === retainedId && event.pieceId === 'anchor'));
    }
    const replay = cold.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal });
    assert.ok(replay.ok);
    assert.deepEqual(replay.envelope, final.envelope);
    const result = { id: test.id, directoryRef: path.relative(root, directory), roomId, boundaryRevision,
      choiceRevision, motionRevision: motionEnd.stateRevision, moverId, sourceSideKey: selectedBefore, choosingSideKey,
      ...(test.set ? { placementDefinitionId: blink, paidWith: 'PE' } : {}),
      chosenTokenId: chosenId, retainedTokenId: retainedId, signedActions: journal.length,
      destroyedBeforeMovement: Boolean(test.destroyed), retainedWallTriggeredLater: Boolean(test.laterMove),
      coldReplay: true, stateHash: final.envelope.stateHash };
    results.push(result);
    console.log(JSON.stringify(result));
  } finally { cold.close(); }
}
const result = { schema: 'starcraft_tmg_wave4_fire_wall_overlap_v1', status: 'passed_scoped', definitionId,
  results, sourceHeldDefinitions: 39, fullAtomAdmission: false, fullMatchAdmission: false, modelCalls: 0 };
await atomicWrite(selected ? path.join(output, 'result.public.json')
  : path.join(root, 'docs/development/wave4/evidence/fire-wall-overlap.public.json'), JSON.stringify(result, null, 2) + '\n');
