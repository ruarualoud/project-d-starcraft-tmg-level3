import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../packages/source-data/official-firebat-source-v1.mjs';
import { OFFICIAL_TERRAN_CHARGE_ID } from '../packages/source-data/official-terran-charge-source-v1.mjs';
import { createOfficialTerrainPieceV1 } from '../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs';
import { loadWave4FirebatInputs } from './compile-wave4-firebat.mjs';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { createWave4FirebatScene } from './support/wave4-firebat-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const terranComparison = process.argv.includes('--terran');
const inputs = terranComparison ? await compileWave4PvpDataCandidate(root, { includeBattlefieldAssets: true })
  : await loadWave4FirebatInputs(root);
const directory = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-charge-'));
const only = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const terranCases = ['terran-control', 'terran-follower', 'terran-leader'];
const cases = (terranComparison ? only ? [...terranCases, 'terran-replan'] : terranCases
  : ['control', 'survivor', 'destroyed']).filter(id => !only || only === id);
assert.ok(cases.length);
console.log(JSON.stringify({ directoryRef: path.relative(root, directory), cases }));
const point = (xMilliInches, yMilliInches) => ({ xMilliInches, yMilliInches, elevation: 'ground', supportTerrainIds: [] });
const results = [];

for (const id of cases) {
  const withWall = !['control', 'terran-control'].includes(id);
  const replan = id === 'terran-replan';
  const terran = replan || terranCases.includes(id);
  const cancelled = id === 'destroyed' || id === 'terran-leader';
  const roomId = 'wave4-fire-wall-charge-' + id + '-' + path.basename(directory);
  const caseDirectory = path.join(directory, id);
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true,
    ...(terran ? { opponentRecordKey: 'marauder', opponentCompositionKind: 'large',
      opponentCards: ['barracks__reactor_'], reactionDefinitionIds: [OFFICIAL_TERRAN_CHARGE_ID],
      includeImpactAllocation: true, includeBeforeCasualtyBatch: false } : { opponentRecordKey: 'goliath',
      meleeModifierDefinitionIds: ['unit:goliath/devastating-charge-assault-phase@1'] }),
    upgrades: [{ upgradeName: 'Incinerator Gauntlets' }] });
  const charger = scene.state.pieces.find(piece => piece.id === 'enemy');
  assert.equal(charger.models.length, terran ? 4 : 1);
  const [lead] = charger.models;
  const firebat = scene.state.pieces.find(piece => piece.id === 'firebat');
  const target = firebat.models[1];
  const x = Math.round(target.xInches * 1000) + Math.round((target.baseWidthInches + lead.baseWidthInches) * 500);
  const y = Math.round(target.yInches * 1000);
  const spacing = Math.round(Math.max(lead.baseWidthInches, lead.baseDepthInches) * 1000) + 60;
  if (replan) {
    // The far follower links around the obstacle through the nearer follower.
    const crossY = y - Math.floor(spacing / 2);
    const wall = createOfficialTerrainPieceV1({ id: 'charge-coherency-obstacle', terrainKind: 'impassable', size: 2,
      footprint: { shape: 'axis_aligned_rectangle',
        minXMilliInches: x + Math.floor(spacing * 0.43), maxXMilliInches: x + spacing + 100,
        minYMilliInches: crossY - 10, maxYMilliInches: crossY + 10 } });
    scene.state.board.terrain.push({ ...wall, elevationSurface: false });
  }
  if (id === 'destroyed' || terran && withWall) {
    lead.damage = lead.remainingWounds - 1;
    lead.remainingWounds = 1;
    charger.damageMarker = lead.damage;
  }
  if (terran) declareWave3EngineeringCoherencyV1(scene.state, { planIdPrefix: roomId });
  Object.assign(scene.runtimeOptions, {
    includeFireWallPlacementOnly: false, includeFireWallMovement: true, includeFireWallCharge: true, includeHits: true,
  });
  delete scene.scenario.fireWallPlacementOnly;
  Object.assign(scene.scenario, { kind: 'wave4_fire_wall_charge', witness: id });
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory: caseDirectory });
  const native = bound.open();
  let final, boundaryRevision, replanRevision;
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
        positions: [{ xMilliInches: replan ? 19000 : 17300, yMilliInches: 12000, rotationDegrees: 90 }] });
      const finish = menu(await load(), 'player1').parameterDomains.find(row => row.actionType === 'finish_activation');
      await apply(finish, 'finish-firebat', {});
    }
    await finite('pass');
    await finite('pass');
    await finite('choose_first_actor', 'player2');
    const charge = menu(await load(), 'player2').parameterDomains.find(row => row.actionType === 'charge');
    assert.equal(charge.pieceId, 'enemy');
    await apply(charge, 'declare-charge', { leadingModelId: lead.id, targets: [{ unitId: firebat.id, modelId: target.id }] });
    const rolled = await load();
    const resolve = menu(rolled, 'player2').parameterDomains.find(row => row.actionType === 'resolve_charge');
    let parameters, quote;
    const errors = [];
    for (const offset of [0, 1, -1, 2]) {
      const end = x + offset;
      const placements = charger.models.slice(1).map((model, index) => {
        const [dx, dy] = [[0, -1], [1, 0], [1, -1]][index];
        return { modelId: model.id, ...point(end + dx * spacing, y + dy * spacing), rotationDegrees: 0 };
      });
      const proposal = { outcome: 'success', path: [point(end, y)], placements };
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
        const choices = menu(head, 'player2');
        const domain = choices.parameterDomains[0];
        if (replan && state.pendingOfficialFireWallMovement.stage === 'replan') {
          assert.equal(choices.candidates.length + choices.parameterDomains.length, 1);
          assert.equal(domain.actionType, 'resolve_charge');
          const [, removed, peg, isolated] = charger.models;
          const survivors = state.pieces.find(piece => piece.id === charger.id).models.filter(row => !row.isDestroyed);
          for (const survivor of survivors) {
            const original = charger.models.find(row => row.id === survivor.id);
            assert.deepEqual([survivor.xInches, survivor.yInches], [original.xInches, original.yInches]);
          }
          const pinned = domain.sourceDomain?.constraints || domain.constraints;
          assert.equal(pinned.leadingModelId, lead.id);
          assert.equal(pinned.chargeRoll, rolled.envelope.state.pendingAction.chargeRoll);
          const disconnected = { ...parameters, placements: parameters.placements.filter(row => row.modelId !== removed.id) };
          assert.throws(() => bound.runtime.instantiate(state, domain, disconnected),
            /MODEL_BASE_GEOMETRY_COHERENCY_LINK_INVALID/);
          const formerPosition = parameters.placements.find(row => row.modelId === removed.id);
          parameters = { ...parameters, placements: [parameters.placements.find(row => row.modelId === peg.id),
            { ...formerPosition, modelId: isolated.id }] };
          await apply(domain, 'replan-charge-survivors', parameters);
          replanRevision = head.stateRevision + 1;
          break;
        }
        assert.equal(state.pendingOfficialFireWallMovement.stage, 'damage');
        if (terran && domain?.actionType === 'choose_automatic_hits_casualties') {
          const preferred = id === 'terran-leader' ? lead.id : charger.models[1].id;
          const choice = state.pendingOfficialAutomaticHits.casualtyDomain.legalSelections
            .find(row => row.casualtyModelIds.length === 1 && row.casualtyModelIds[0] === preferred);
          assert.ok(choice, 'TERRAN_CHARGE_EXACT_CASUALTY_SELECTION_REQUIRED:' + preferred);
          await apply(domain, 'defence-choice-' + step, { casualtySelectionHash: choice.selectionHash });
        } else if (domain) await apply(domain, 'defence-choice-' + step, timingParameters(domain.sourceDomain || domain));
        else {
          assert.equal(choices.candidates.length, 1);
          await finite(choices.candidates[0].actionType);
        }
      }
    } else if (terran) {
      assert.equal(held.pendingOfficialTerranChargeImpact.stage, 'reaction');
      assert.ok(menu(boundary, 'player2').parameterDomains.some(row => row.definitionId === OFFICIAL_TERRAN_CHARGE_ID));
    } else {
      assert.equal(held.pendingAction.stage, 'resolve_mandatory_impact');
      assert.ok(menu(boundary, 'player2').parameterDomains.some(row => row.actionType === 'resolve_impact'));
    }
    final = await load();
    const settled = final.envelope.state;
    const model = settled.pieces.find(piece => piece.id === 'enemy').models[0];
    assert.equal(model.isDestroyed === true, cancelled);
    assert.equal(model.xInches, cancelled ? lead.xInches : parameters.path[0].xMilliInches / 1000);
    if (withWall) {
      assert.equal(settled.pendingAction, undefined);
      assert.equal(settled.pendingOfficialFireWallMovement, undefined);
      assert.equal(settled.pendingOfficialAutomaticHits, undefined);
      if (terran) {
        assert.equal(settled.pendingOfficialTerranChargeImpact, undefined);
        assert.equal(settled.cardResources.player2.find(row => row.officialCardRecordKey === 'tactical_cards:barracks__reactor_').readiness, 'ready');
        const live = settled.pieces.find(piece => piece.id === 'enemy').models.filter(candidate => !candidate.isDestroyed);
        assert.equal(live.length, 3);
        for (const survivor of live) {
          const expected = cancelled ? charger.models.find(row => row.id === survivor.id)
            : survivor.id === lead.id ? parameters.path[0] : parameters.placements.find(row => row.modelId === survivor.id);
          assert.deepEqual([survivor.xInches, survivor.yInches], cancelled ? [expected.xInches, expected.yInches]
            : [expected.xMilliInches / 1000, expected.yMilliInches / 1000]);
        }
      }
      for (const side of ['player1', 'player2']) {
        assert.ok(!menu(final, side).parameterDomains.some(row => row.actionType === 'resolve_impact'
          || terran && row.definitionId === OFFICIAL_TERRAN_CHARGE_ID));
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
      if (!cancelled) {
        assert.ok(chargeIndex > damageIndex);
        assert.equal(events[chargeIndex].chargeRoll, roll.chargeRoll);
        assert.equal(suppression.chargeResolutionPlanHash, events[chargeIndex].chargeResolutionPlanHash);
        const wallParent = events.find(event => event.type === (replan
          ? 'fire_wall_movement_replan_required' : 'fire_wall_triggered_before_movement'));
        assert.equal(suppression.movementHash, wallParent.movementHash);
      } else {
        assert.equal(chargeIndex, -1);
        assert.ok(events.some(event => event.reason === (terran
          ? 'fire_wall_declared_charge_leader_destroyed' : 'fire_wall_mover_destroyed')));
        assert.equal(suppression, undefined);
      }
      if (terran) assert.deepEqual(events[damageIndex].casualtyModelIds, [cancelled ? lead.id : charger.models[1].id]);
      if (replan) {
        assert.ok(events.some(event => event.type === 'fire_wall_movement_replan_required'));
        const signedReplan = journal.find(row => row.postStateRevision === replanRevision);
        assert.equal(signedReplan.applyingSeatKey, 'player2');
        assert.ok(signedReplan.confirmationProofHash && signedReplan.refereeSignature);
      }
    }
    const replay = cold.engine.replay({ initialEnvelope: saved.initialEnvelope, journal });
    assert.ok(replay.ok);
    assert.deepEqual(replay.envelope, final.envelope);
    results.push({ id, roomId, directoryRef: path.relative(root, caseDirectory), boundaryRevision,
      signedActions: journal.length, chargeRoll: roll.chargeRoll, damage: events[damageIndex]?.stages.totalDamage ?? 0,
      pathResumed: !!suppression, impactAvailable: !withWall, impactSuppressed: !!suppression,
      ...(terran ? { terranChargeOffered: !withWall, cancelledAfterLeaderCasualty: id === 'terran-leader',
        casualtyModelIds: events[damageIndex]?.casualtyModelIds ?? [], survivorFormationVerified: withWall } : {}),
      ...(replan ? { replanRevision, disconnectedFormationRejected: true, preservedDeclaredLeader: true } : {}),
      chargerDestroyed: id === 'destroyed', coldReplay: true, stateHash: final.envelope.stateHash });
    console.log(JSON.stringify(results.at(-1)));
  } finally { cold.close(); }
}

const report = { schema: 'starcraft_tmg_wave4_fire_wall_charge_v1', status: 'passed_scoped',
  definitionId: OFFICIAL_INCINERATOR_GAUNTLETS_ID, results, sourceHeldDefinitions: 39,
  fullAtomAdmission: false, fullMatchAdmission: false, modelCalls: 0 };
await atomicWrite(only === 'terran-replan'
  ? path.join(root, 'docs/development/wave4/evidence/fire-wall-charge-terran-replan-native.public.json')
  : only ? path.join(directory, 'result.public.json') : terranComparison
  ? path.join(root, 'docs/development/wave4/evidence/fire-wall-charge-terran-native.public.json')
  : path.join(root, 'docs/development/wave4/evidence/fire-wall-charge.public.json'), JSON.stringify(report, null, 2) + '\n');
