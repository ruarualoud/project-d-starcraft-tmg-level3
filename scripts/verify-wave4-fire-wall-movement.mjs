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
import { OFFICIAL_BEFORE_CASUALTY_FIRE_WALL_POLICY_V1 } from '../packages/rule-atoms/official-before-casualty-batch-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4FirebatInputs(root);
const detonation = process.argv.includes('--detonation');
const detonationId = 'unit:infested_marine/detonation-any-phase@1';
const directory = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-movement-'));
const results = [];
const liveModels = piece => piece.models.filter(model => !model.isDestroyed && model.isOnField !== false);
const point = (xMilliInches, yMilliInches) => ({ xMilliInches, yMilliInches, elevation: 'ground', supportTerrainIds: [] });
function threat(action) {
  while (action) {
    if (action.fireWallThreat) return action.fireWallThreat;
    action = action.sourceAction;
  }
  return null;
}
function choosePath(runtime, state, domain, predicate) {
  const actor = state.pieces.find(piece => piece.id === domain.pieceId);
  const models = liveModels(actor);
  const plans = [];
  for (const lead of models) {
    for (const dx of [-1600, -2200, -2800, -3400, -4000, -4600, -5100, 900]) {
      for (const dy of [2300, 1200, 0, 650, -650, -1200, 1700]) {
        const at = model => point(Math.round(model.xInches * 1000) + dx, Math.round(model.yInches * 1000) + dy);
        const parameters = { leadingModelId: lead.id, path: [at(lead)], placements: models
          .filter(model => model.id !== lead.id).map(model => ({ modelId: model.id, ...at(model), rotationDegrees: 0 })) };
        try {
          const action = runtime.instantiate(state, domain, parameters).action;
          const quote = threat(action);
          if (predicate(quote, lead.id)) return { parameters, chosenThreat: quote, leading: lead.id };
        } catch (error) {
          if (!/^(SELECTED_SPATIAL_|MODEL_BASE_GEOMETRY_|SPECIAL_TERRAIN_|FORCE_WALL_)/u.test(error.message)) throw error;
          plans.push(error.message.split(':')[0]);
        }
      }
    }
  }
  throw Error('FIRE_WALL_NATIVE_PATH_NOT_FOUND:' + [...new Set(plans)].join(','));
}

const crosses = quote => quote && quote.leadingPathSegment !== null;
const reachesByFollower = (quote, leader) => quote?.leadingPathSegment === null
  && quote.endpointModelIds.some(id => id !== leader);
for (const [kind, actionType, wall, matchThreat] of detonation
  ? [['detonation', 'move', [17000, 17100, 0], Boolean]] : [
  ['crossing', 'move', [18000, 14600, 90], crosses],
  ['endpoint', 'move', [17000, 16300, 90], reachesByFollower],
  ['endpoint-run', 'run', [17000, 16300, 90], reachesByFollower],
]) {
  const roomId = `wave4-fire-wall-${kind}-${path.basename(directory)}`;
  const caseDirectory = path.join(directory, kind);
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true, upgrades: [{ upgradeName: 'Incinerator Gauntlets' }],
    ...(detonation ? { opponentRecordKey: 'infested_marine', opponentFaction: 'stukov_s_forces',
      opponentCards: ['healing_pathogen'], reactionDefinitionIds: [detonationId],
      beforeCasualtyPolicyVersion: OFFICIAL_BEFORE_CASUALTY_FIRE_WALL_POLICY_V1.version } : {}) });
  if (detonation) {
    const enemy = scene.state.pieces.find(piece => piece.id === 'enemy');
    enemy.models.forEach(model => { model.xInches -= 4; });
    enemy.damageMarker = 1;
    Object.assign(enemy.models[0], { damage: 1, remainingWounds: 1 });
    declareWave3EngineeringCoherencyV1(scene.state, { planIdPrefix: 'wave4-fire-wall-detonation' });
  }
  scene.runtimeOptions.includeFireWallPlacementOnly = false;
  scene.runtimeOptions.includeFireWallMovement = true;
  scene.runtimeOptions.includeHits = true;
  delete scene.scenario.fireWallPlacementOnly;
  Object.assign(scene.scenario, { kind: 'wave4_fire_wall_movement', movementWitness: kind });
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory: caseDirectory });
  const native = bound.open();
  let end, chosenThreat, boundaryRevision, insideAfterHits;
  try {
    const credentials = await native.create(roomId, bound.authority);
    const load = () => native.store.loadRoom(roomId);
    const menu = (head, sideKey) => bound.runtime.enumerate(head.envelope.state, { sideKey, matchBinding: head.envelope.matchBinding });
    const finite = (side, type, firstActor = 'player1') => native.commit({ roomId, credential: credentials[side],
      operationKey: [side, type, firstActor].join('-'), kind: 'finite', select: row => row.action.actionType === type
        && (type !== 'choose_first_actor' || row.action.sourceAction.chosenFirstActorSideKey === firstActor) });
    const apply = (domain, operationKey, parameters) => native.commit({ roomId, credential: credentials[domain.sideKey],
      operationKey, select: row => row.domainId === domain.domainId, parameters: () => parameters });
    await finite('player1', 'resolve_mission_start_of_round');
    await finite('player1', 'choose_first_actor');
    const setup = menu(await load(), 'player1');
    const purchase = setup.parameterDomains.find(row => row.definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID);
    const [xMilliInches, yMilliInches, rotationDegrees] = wall;
    const paymentCardInstanceIds = purchase.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1);
    await apply(purchase, 'set-fire-wall', { activeUnitId: 'firebat', paymentCardInstanceIds,
      positions: [{ xMilliInches, yMilliInches, rotationDegrees }] });
    const finish = menu(await load(), 'player1').parameterDomains.find(row => row.actionType === 'finish_activation');
    await apply(finish, 'finish-firebat', {});
    if (actionType === 'run') {
      await finite('player2', 'pass');
      await finite('player1', 'pass');
      const initiative = (await load()).envelope.state;
      assert.equal(initiative.phase, 'assault');
      await finite(initiative.activeSideKey || initiative.firstPlayerSideKey, 'choose_first_actor', 'player2');
    }
    const before = await load();
    const state = before.envelope.state;
    const move = menu(before, 'player2').parameterDomains.find(row => row.actionType === actionType && row.pieceId === 'enemy');
    assert.ok(move);
    const proposal = choosePath(bound.runtime, state, move, matchThreat);
    choosePath(bound.runtime, state, move, quote => !quote);
    chosenThreat = proposal.chosenThreat;
    assert.deepEqual([chosenThreat.hits, chosenThreat.damagePerHit], [5, 1]);
    await apply(move, 'declare-movement', proposal.parameters);
    const suspended = await load();
    boundaryRevision = suspended.stateRevision;
    const held = suspended.envelope.state;
    assert.equal(held.pendingOfficialFireWallMovement.stage, 'damage');
    assert.equal(held.activeSideKey, 'player2');
    assert.ok(!held.board.tokens.some(token => token.tokenId === chosenThreat.tokenId));
    assert.deepEqual(held.pieces.find(piece => piece.id === 'enemy').models,
      state.pieces.find(piece => piece.id === 'enemy').models);
    const forbidden = menu(suspended, 'player1');
    assert.equal(forbidden.candidates.length + forbidden.parameterDomains.length, 0);
    for (let index = 0; index < (detonation ? 18 : 10); index++) {
      const head = await load();
      const current = head.envelope.state;
      const frame = current.officialBeforeCasualtyContinuations?.at(-1);
      const wallParent = current.pendingOfficialFireWallMovement || frame?.suspendedHostSlots?.pendingOfficialFireWallMovement;
      if (!wallParent) break;
      const side = current.activeSideKey;
      const legal = menu(head, side);
      assert.ok(![...legal.candidates, ...legal.parameterDomains].some(row =>
        ['pass', 'finish_activation', 'choose_first_actor'].includes(row.actionType)));
      if (wallParent.stage === 'replan') {
        assert.ok(legal.parameterDomains.every(row => row.actionType === actionType && row.pieceId === 'enemy'));
        const domain = legal.parameterDomains[0];
        await apply(domain, 'replan-survivors', choosePath(bound.runtime, current, domain, quote => !quote).parameters);
        break;
      }
      const domain = detonation && legal.parameterDomains.find(row => row.definitionId === detonationId) || legal.parameterDomains[0];
      if (domain) {
        const raw = domain.sourceDomain || domain;
        const schema = raw.parameterSchema.casualtyModelIds;
        const takesLeader = kind === 'crossing' || detonation;
        const ordered = schema ? schema.items.enum.filter(id => id !== proposal.leading) : [];
        if (schema && takesLeader && schema.items.enum.includes(proposal.leading)) ordered.unshift(proposal.leading);
        const selection = raw.constraints?.legalSelections?.find(row => row.casualtyModelIds.includes(proposal.leading) === takesLeader);
        const parameters = schema && ordered.length >= schema.minItems ? { casualtyModelIds: ordered.slice(0, schema.minItems) }
          : selection ? { casualtySelectionHash: selection.selectionHash } : timingParameters(raw);
        await apply(domain, 'defence-choice-' + index, parameters);
      } else {
        assert.equal(legal.candidates.length, 1);
        await native.commit({ roomId, credential: credentials[side], operationKey: 'defence-roll-' + index,
          kind: 'finite', select: row => row.action.actionType === legal.candidates[0].actionType });
      }
    }
    end = await load();
    insideAfterHits = end.envelope.state.pieces.find(piece => piece.id === 'enemy').isOnField;
    assert.equal(end.envelope.state.pendingOfficialFireWallMovement, undefined);
    assert.equal(end.envelope.state.pendingOfficialAutomaticHits, undefined);
    assert.ok(!end.envelope.state.officialBeforeCasualtyContinuations?.length);
  } finally {
    native.close();
  }
  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const saved = await cold.store.loadReplayBundle(roomId);
    const journal = saved.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const beforeDamage = journal.find(row => row.postStateRevision === boundaryRevision);
    assert.ok(beforeDamage.events.some(event => event.type === 'fire_wall_triggered_before_movement'));
    const events = journal.flatMap(row => row.events);
    const damageIndex = events.findIndex(event => event.type === 'automatic_hits_damage' && event.sourceDefinitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID);
    const moveIndex = events.findIndex(event => event.type === 'unit_' + actionType + '_resolved' && event.pieceId === 'enemy');
    assert.ok(damageIndex >= 0);
    assert.ok(insideAfterHits ? moveIndex > damageIndex : moveIndex === -1);
    const damage = events[damageIndex];
    assert.equal(damage.stages.hits, 5);
    assert.equal(damage.stages.armourRolls.length, 5);
    assert.equal(damage.sideKey, 'player1');
    assert.equal(damage.targetId, 'enemy');
    if (detonation) {
      const interrupted = events.findIndex(event => event.type === 'before_casualty_batch_interrupted');
      const nested = events.findIndex(event => event.type === 'automatic_hits_damage' && event.sourceDefinitionId === detonationId);
      assert.ok(interrupted >= 0 && nested > interrupted && damageIndex > nested);
      assert.ok(events[interrupted].originalDiceRetained);
      const armour = events.find(event => event.type === 'automatic_hits_armour_pool_rolled' && event.targetId === 'enemy');
      assert.deepEqual(damage.stages.armourRolls, armour.armourFacts.armourRolls);
      assert.deepEqual(damage.casualtyModelIds, events[interrupted].modelIdsToBeDestroyed);
      assert.ok(events.some(event => event.type === 'reaction_ability_resolved' && event.definitionId === detonationId));
      assert.ok(moveIndex > damageIndex);
    }
    const replay = cold.engine.replay({ initialEnvelope: saved.initialEnvelope, journal });
    assert.ok(replay.ok);
    assert.deepEqual(replay.envelope, end.envelope);
    results.push({ id: kind, actionType, roomId, directoryRef: path.relative(root, caseDirectory), signedActions: journal.length,
      boundaryRevision, leadingPathCrossing: chosenThreat.leadingPathSegment !== null, endpointModelIds: chosenThreat.endpointModelIds,
      nonTriggerPreviewVerified: true, actualDamage: damage.stages.totalDamage, movementResumed: moveIndex >= 0,
      originalPathAutoResumed: events.some(event => event.type === 'fire_wall_movement_resumed'),
      ownerReplannedAfterCasualties: events.some(event => event.type === 'fire_wall_movement_replan_required'),
      ...(detonation ? { nestedDetonationCompletedBeforeWallDamage: true, originalWallDiceRetained: true } : {}),
      casualtyModelCount: damage.casualtyModelIds.length, coldReplay: true, stateHash: end.envelope.stateHash });
    console.log(JSON.stringify(results.at(-1)));
  } finally {
    cold.close();
  }
}
const proof = { schema: 'starcraft_tmg_wave4_fire_wall_movement_v1', status: 'passed_scoped', definitionId: OFFICIAL_INCINERATOR_GAUNTLETS_ID,
  sourceHeldDefinitions: 39, fullAtomAdmission: false, fullMatchAdmission: false, results };
await atomicWrite(path.join(root, 'docs/development/wave4/evidence',
  detonation ? 'fire-wall-movement-detonation.public.json' : 'fire-wall-movement.public.json'), JSON.stringify(proof, null, 2) + '\n');
