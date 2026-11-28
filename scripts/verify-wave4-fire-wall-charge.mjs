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

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4FirebatInputs(root);
const directory = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-charge-'));
const only = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const cases = ['control', 'survivor', 'destroyed'].filter(id => !only || only === id);
assert.ok(cases.length);
const point = (xMilliInches, yMilliInches) => ({ xMilliInches, yMilliInches, elevation: 'ground', supportTerrainIds: [] });
const results = [];

for (const id of cases) {
  const withWall = id !== 'control';
  const roomId = 'wave4-fire-wall-charge-' + id + '-' + path.basename(directory);
  const caseDirectory = path.join(directory, id);
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true, opponentRecordKey: 'goliath',
    meleeModifierDefinitionIds: ['unit:goliath/devastating-charge-assault-phase@1'],
    upgrades: [{ upgradeName: 'Incinerator Gauntlets' }] });
  const charger = scene.state.pieces.find(piece => piece.id === 'enemy');
  assert.equal(charger.models.length, 1);
  const [lead] = charger.models;
  if (id === 'destroyed') {
    lead.damage = lead.remainingWounds - 1;
    lead.remainingWounds = 1;
    charger.damageMarker = lead.damage;
  }
  Object.assign(scene.runtimeOptions, {
    includeFireWallPlacementOnly: false, includeFireWallMovement: true, includeFireWallCharge: true, includeHits: true,
  });
  delete scene.scenario.fireWallPlacementOnly;
  Object.assign(scene.scenario, { kind: 'wave4_fire_wall_charge', witness: id });
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory: caseDirectory });
  const native = bound.open();
  let final, boundaryRevision;
  try {
    const credentials = await native.create(roomId, bound.authority);
    const load = () => native.store.loadRoom(roomId);
    const menu = (head, sideKey) => bound.runtime.enumerate(head.envelope.state, { sideKey, matchBinding: head.envelope.matchBinding });
    async function finite(type, firstActor = 'player1') {
      const { envelope: { state } } = await load();
      return native.commit({ roomId, credential: credentials[state.activeSideKey || state.firstPlayerSideKey],
        operationKey: 'finite-' + type + '-' + state.activeSideKey + '-' + state.phase, kind: 'finite',
        select: row => row.action.actionType === type
          && (type !== 'choose_first_actor' || row.action.sourceAction.chosenFirstActorSideKey === firstActor) });
    }
    const apply = (domain, operationKey, parameters) => native.commit({ roomId, credential: credentials[domain.sideKey],
      operationKey, select: row => row.domainId === domain.domainId, parameters: () => parameters });
    await finite('resolve_mission_start_of_round');
    await finite('choose_first_actor');
    if (withWall) {
      const purchase = menu(await load(), 'player1').parameterDomains.find(row => row.definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID);
      await apply(purchase, 'set-fire-wall', { activeUnitId: 'firebat',
        paymentCardInstanceIds: purchase.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1),
        positions: [{ xMilliInches: 17300, yMilliInches: 12000, rotationDegrees: 90 }] });
      const finish = menu(await load(), 'player1').parameterDomains.find(row => row.actionType === 'finish_activation');
      await apply(finish, 'finish-firebat', {});
    }
    await finite('pass');
    await finite('pass');
    await finite('choose_first_actor', 'player2');
    const charge = menu(await load(), 'player2').parameterDomains.find(row => row.actionType === 'charge');
    assert.equal(charge.pieceId, 'enemy');
    const firebat = scene.state.pieces.find(piece => piece.id === 'firebat');
    const target = firebat.models[1];
    await apply(charge, 'declare-charge', { leadingModelId: lead.id, targets: [{ unitId: firebat.id, modelId: target.id }] });
    const rolled = await load();
    const resolve = menu(rolled, 'player2').parameterDomains.find(row => row.actionType === 'resolve_charge');
    const x = Math.round(target.xInches * 1000) + Math.round((target.baseWidthInches + lead.baseWidthInches) * 500);
    let parameters, quote;
    const errors = [];
    for (const offset of [0, 1, -1, 2]) {
      const proposal = { outcome: 'success', path: [point(x + offset, Math.round(target.yInches * 1000))], placements: [] };
      try {
        quote = bound.runtime.instantiate(rolled.envelope.state, resolve, proposal).action;
        while (quote.sourceAction && !quote.fireWallThreat) quote = quote.sourceAction;
        parameters = proposal;
        break;
      } catch (error) { errors.push(error.message); }
    }
    assert.ok(parameters, errors.join(', '));
    assert.equal(Boolean(quote.fireWallThreat), withWall, JSON.stringify({
      kind: quote.sourceRuntimeKind, tokenCount: rolled.envelope.state.board.tokens.length, endpoint: parameters.path.at(-1),
    }));
    await apply(resolve, 'resolve-charge', parameters);
    const boundary = await load();
    boundaryRevision = boundary.stateRevision;
    const held = boundary.envelope.state;
    if (withWall) {
      assert.equal(held.pendingOfficialFireWallMovement.stage, 'damage');
      assert.equal(held.pendingAction.pendingHash, rolled.envelope.state.pendingAction.pendingHash);
      assert.deepEqual(held.pieces.find(piece => piece.id === 'enemy').models,
        rolled.envelope.state.pieces.find(piece => piece.id === 'enemy').models);
      assert.ok(!held.board.tokens.some(token => token.tokenId === quote.fireWallThreat.tokenId));
      const other = menu(boundary, 'player1');
      assert.equal(other.candidates.length + other.parameterDomains.length, 0);
      for (let step = 0; step < 8; step++) {
        const head = await load(), state = head.envelope.state;
        if (!state.pendingOfficialFireWallMovement) break;
        assert.equal(state.pendingOfficialFireWallMovement.stage, 'damage');
        const choices = menu(head, 'player2');
        const domain = choices.parameterDomains[0];
        if (domain) await apply(domain, 'defence-choice-' + step, timingParameters(domain.sourceDomain || domain));
        else {
          assert.equal(choices.candidates.length, 1);
          await finite(choices.candidates[0].actionType);
        }
      }
    } else {
      assert.equal(held.pendingAction.stage, 'resolve_mandatory_impact');
      assert.ok(menu(boundary, 'player2').parameterDomains.some(row => row.actionType === 'resolve_impact'));
    }
    final = await load();
    const settled = final.envelope.state;
    const model = settled.pieces.find(piece => piece.id === 'enemy').models[0];
    assert.equal(model.isDestroyed === true, id === 'destroyed');
    assert.equal(model.xInches, id === 'destroyed' ? lead.xInches : parameters.path[0].xMilliInches / 1000);
    if (withWall) {
      assert.equal(settled.pendingAction, undefined);
      assert.equal(settled.pendingOfficialFireWallMovement, undefined);
      assert.equal(settled.pendingOfficialAutomaticHits, undefined);
      for (const side of ['player1', 'player2']) {
        assert.ok(!menu(final, side).parameterDomains.some(row => row.actionType === 'resolve_impact'));
      }
    }
  } finally {
    native.close();
  }
  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const saved = await cold.store.loadReplayBundle(roomId);
    const journal = saved.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const events = journal.flatMap(row => row.events);
    assert.equal(events.filter(event => event.type === 'charge_declared_and_rolled').length, 1);
    const roll = events.find(event => event.type === 'charge_declared_and_rolled');
    const damageIndex = events.findIndex(event => event.type === 'automatic_hits_damage');
    const chargeIndex = events.findIndex(event => event.type === 'charge_succeeded');
    const suppression = events.find(event => event.type === 'fire_wall_charge_impact_suppressed');
    if (withWall) {
      assert.ok(damageIndex > events.findIndex(event => event.type === 'fire_wall_triggered_before_movement'));
      assert.equal(events[damageIndex].stages.hits, 5);
      assert.equal(events[damageIndex].sideKey, 'player1');
      if (id === 'survivor') {
        assert.ok(chargeIndex > damageIndex);
        assert.equal(events[chargeIndex].chargeRoll, roll.chargeRoll);
        assert.equal(suppression.chargeResolutionPlanHash, events[chargeIndex].chargeResolutionPlanHash);
        assert.equal(suppression.movementHash, events.find(event => event.type === 'fire_wall_triggered_before_movement').movementHash);
      } else {
        assert.equal(chargeIndex, -1);
        assert.ok(events.some(event => event.reason === 'fire_wall_mover_destroyed'));
        assert.equal(suppression, undefined);
      }
    }
    const replay = cold.engine.replay({ initialEnvelope: saved.initialEnvelope, journal });
    assert.ok(replay.ok);
    assert.deepEqual(replay.envelope, final.envelope);
    results.push({ id, roomId, directoryRef: path.relative(root, caseDirectory), boundaryRevision,
      signedActions: journal.length, chargeRoll: roll.chargeRoll, damage: events[damageIndex]?.stages.totalDamage ?? 0,
      pathResumed: !!suppression, impactAvailable: id === 'control', impactSuppressed: !!suppression,
      chargerDestroyed: id === 'destroyed', coldReplay: true, stateHash: final.envelope.stateHash });
    console.log(JSON.stringify(results.at(-1)));
  } finally { cold.close(); }
}

const report = { schema: 'starcraft_tmg_wave4_fire_wall_charge_v1', status: 'passed_scoped',
  definitionId: OFFICIAL_INCINERATOR_GAUNTLETS_ID, results, sourceHeldDefinitions: 39,
  fullAtomAdmission: false, fullMatchAdmission: false, modelCalls: 0 };
await atomicWrite(only ? path.join(directory, 'result.public.json')
  : path.join(root, 'docs/development/wave4/evidence/fire-wall-charge.public.json'), JSON.stringify(report, null, 2) + '\n');
