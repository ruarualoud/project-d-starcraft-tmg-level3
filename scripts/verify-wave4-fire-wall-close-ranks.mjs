import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../packages/source-data/official-firebat-source-v1.mjs';
import { FIREBAT_CREEP_COMPILATION, loadWave4FirebatInputs } from './compile-wave4-firebat.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { createWave4FirebatScene } from './support/wave4-firebat-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { createOfficialBattlefieldDisplacementSourceV1 } from '../packages/product-composition/official-battlefield-displacement-source-v1.mjs';
import { createOfficialBattlefieldDisplacementQueryPolicyV1 } from '../packages/product-composition/official-psionic-displacement-query-v1.mjs';
import { createOfficialBattlefieldDisplacementPolicyV1 } from '../packages/product-composition/official-psionic-displacement-runtime-v1.mjs';
import { getOfficialReleaseBattlefieldAssetComponentProfileV2 } from '../packages/source-data/official-battlefield-asset-component-profile-v1.mjs';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { createWave4PvpScopedTableV1, WAVE4_CREEP_ABILITY_SCOPE } from './support/wave4-pvp-scoped-table-v1.mjs';
import { loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration } from '../packages/product-composition/wave3-human-match-v1.mjs';
import { prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY }
  from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import { refreshOfficialReleaseRosterDerivedStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import { createOfficialTerrainElevationAgreementV1 } from '../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const selected = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const pvpCandidate = process.argv.includes('--pvp-candidate');
assert.ok(!pvpCandidate || selected === 'displacement');
const inputs = pvpCandidate ? await compileWave4PvpDataCandidate(root, { includeBattlefieldAssets: true })
  : await loadWave4FirebatInputs(root, selected === 'displacement' ? FIREBAT_CREEP_COMPILATION : undefined);
const resume = process.argv.find(arg => arg.startsWith('--resume='))?.slice(9);
const directoryPrefix = path.join(root, 'build/wave4-web/firebat/fire-wall-close-ranks-');
const output = resume ? path.resolve(root, resume) : await fs.mkdtemp(directoryPrefix);
assert.ok(!resume || ['replan', 'displacement'].includes(selected) && output.startsWith(directoryPrefix)
  && /^fire-wall-close-ranks-[a-z0-9]{6}$/iu.test(path.basename(output)));
const cases = ['replan', 'displacement'].includes(selected) ? [selected] : ['survives', 'destroyed'].filter(id => !selected || selected === id);
assert.ok(cases.length);
const actor = state => state.pieces.find(piece => piece.id === 'enemy');
const point = (xMilliInches, yMilliInches) => ({ xMilliInches, yMilliInches, elevation: 'ground', supportTerrainIds: [] });
const creepSpread = 'card:hatchery/creep-spread-any@1';

async function createPvpCandidateScene(roomId) {
  const candidates = [
    { sideKey: 'player1', factionRecordKey: 'tactical_cards:terran_armed_forces',
      tacticalCardRecordKeys: ['tactical_cards:armory'], unitInstanceId: 'firebat', recordKey: 'army_units:firebat',
      upgradeNames: ['Incinerator Gauntlets'] },
    { sideKey: 'player2', factionRecordKey: 'tactical_cards:stukov_s_forces',
      tacticalCardRecordKeys: ['tactical_cards:hatchery', 'tactical_cards:healing_pathogen'],
      unitInstanceId: 'enemy', recordKey: 'army_units:goliath', upgradeNames: [] },
  ].map(({ sideKey, factionRecordKey, tacticalCardRecordKeys, unitInstanceId, recordKey, upgradeNames }) => ({
    sideKey, factionRecordKey, tacticalCardRecordKeys, scaleId: 'Standard', mineralBudget: 2000,
    units: [{ unitInstanceId, recordKey, compositionKind: 'small', upgrades: upgradeNames.map(upgradeName => ({ upgradeName })) }],
  }));
  const recipes = Object.fromEntries(candidates.map(({ sideKey, factionRecordKey, tacticalCardRecordKeys, units }) => [
    sideKey, { factionRecordKey, tacticalCardRecordKeys, units: units.map(({ upgrades, ...unit }) =>
      ({ ...unit, upgradeNames: upgrades.map(row => row.upgradeName) })) },
  ]));
  const setup = (await loadWave3HumanMatchSetupsV1(root)).find(row => row.scale === 'Standard');
  const { context, dataset, snapshot } = inputs;
  const opening = prepareOfficialStandardEngineeringOpeningV1({ releaseContext: context, dataset, snapshot, recipes, roomId,
    mapConfiguration: wave3HumanMapConfiguration(setup), deploymentRecordKey: setup.deploymentRecordKey,
    armySpendPolicy: OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY });
  const scope = createWave4PvpScopedTableV1({ inputs, opening, candidates, abilityScope: WAVE4_CREEP_ABILITY_SCOPE });
  const state = structuredClone(scope.state);
  delete state.officialCompetitiveMapRoomFreeze;
  const terrain = state.board.terrain.find(row => row.footprint?.minXMilliInches > 30000);
  assert.ok(terrain);
  state.board.terrain = [terrain];
  state.board.accessPoints = [];
  state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({ terrainEntries:
    state.board.specialTerrainAgreement.terrainEntries.filter(row => row.terrainId === terrain.id) });
  state.board.terrainElevationAgreement = createOfficialTerrainElevationAgreementV1({ supportRelations: [] });
  for (const piece of state.pieces) {
    Object.assign(piece, { isOnField: true, isInReserves: false, deploymentStatus: 'deployed', leadingModelId: piece.models[0].id });
    piece.models.forEach((model, index) => {
      const x = piece.id === 'firebat' ? 12 + index % 2 * (model.baseWidthInches + 0.05) : 16.6;
      const y = 30 - Math.floor(index / 2) * (model.baseDepthInches + 0.05);
      Object.assign(model, { isOnField: true, elevation: 'ground_level', xInches: x, yInches: y });
    });
  }
  assert.equal(state.officialBattlefieldDisplacementSourceBundle.version, '1.1.0');
  assert.ok(scope.sourceDefinitionIds.includes(creepSpread));
  return { ...scope, state: refreshOfficialReleaseRosterDerivedStateV2({ context, state }),
    scenario: { ...scope.scenario, declaredInitialPositions: true, declaredInitialTerrain: true } };
}

function displacedIntent(runtime, state, domain, parameters, tokenId) {
  const proof = runtime.queryBattlefieldTokenDisplacement(state, domain, { parameters, tokenId });
  assert.equal(proof.mutationAuthority, false);
  const witness = proof.solution.bestWitness;
  assert.ok(witness?.baseContact);
  return { ...parameters, tokenDisplacements: [{ tokenId, coordinate: witness.coordinate }] };
}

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

function closeRanksIntent({ runtime, state, domain, leader, target, angles, requireWall, tokenId }) {
  const radius = (target.baseWidthInches + leader.baseWidthInches) / 2;
  const positions = actor(state).models.filter(model => model.id !== leader.id && !model.isDestroyed)
    .map(model => ({ modelId: model.id, ...point(Math.round(model.xInches * 1000), Math.round(model.yInches * 1000)),
      rotationDegrees: model.baseRotationDegrees ?? 0 }));
  const attack = fightParameters(domain);
  const errors = new Set();
  for (const angle of angles) {
    const radians = angle * Math.PI / 180;
    for (const offset of [0.002, 0.004, 0.008, 0.016]) {
      const x = Math.round((target.xInches + (radius + offset) * Math.cos(radians)) * 1000);
      const y = Math.round((target.yInches - (radius + offset) * Math.sin(radians)) * 1000);
      const core = { ...attack, closeRanksMode: 'move', leadingModelId: leader.id, path: [point(x, y)], placements: positions };
      try {
        const intent = tokenId ? displacedIntent(runtime, state, domain, core, tokenId) : core;
        const request = runtime.instantiate(state, domain, intent).action;
        const threat = unwrap(request, entry => entry.fireWallThreat)?.fireWallThreat;
        if (Boolean(threat) === requireWall) return { intent, request };
        errors.add('Expected Fire Wall threat: ' + requireWall);
      } catch (error) {
        if (!/^(SELECTED_MELEE_|SELECTED_SPATIAL_|MODEL_BASE_GEOMETRY_|SPECIAL_TERRAIN_|FORCE_WALL_)/u.test(error.message)) throw error;
        errors.add(error.message);
      }
    }
  }
  assert.fail([...errors].join('\n'));
}

const results = [];
for (const id of cases) {
  const destroyed = id === 'destroyed';
  const replan = id === 'replan';
  const displacement = id === 'displacement';
  const roomId = 'wave4-fire-wall-close-ranks-' + id + '-' + path.basename(output);
  const directory = path.join(output, id);
  const scene = pvpCandidate ? await createPvpCandidateScene(roomId) : createWave4FirebatScene(inputs, { fireWallPlacement: true,
    opponentRecordKey: replan ? 'marauder' : 'goliath', upgrades: [{ upgradeName: 'Incinerator Gauntlets' }],
    ...(displacement ? { opponentFaction: 'stukov_s_forces', opponentCards: ['hatchery', 'healing_pathogen'],
      battlefieldModifierDefinitionIds: [creepSpread, 'card:healing_pathogen/stukov-s-creep-any@1'] } : {}) });
  Object.assign(scene.runtimeOptions, { includeFireWallPlacementOnly: false, includeFireWallMovement: true,
    includeFireWallCharge: true, includeFireWallDeployAndDisengage: true, includeFireWallCloseRanks: true,
    includeHits: true });
  Object.assign(scene.scenario, { kind: 'wave4_fire_wall_close_ranks', caseId: id, fireWallPlacementOnly: false });
  const [leader, follower] = actor(scene.state).models;
  const firebats = scene.state.pieces.find(piece => piece.id === 'firebat').models;
  const firstTarget = firebats[1], secondTarget = firebats[3];
  if (displacement && !pvpCandidate) {
    for (const piece of scene.state.pieces) for (const model of piece.models) model.yInches = 42 - model.yInches;
    const source = createOfficialBattlefieldDisplacementSourceV1({ state: scene.state, includeNativeCreep: true });
    Object.assign(scene.state, { officialBattlefieldAssetComponentProfile: getOfficialReleaseBattlefieldAssetComponentProfileV2(inputs.context),
      officialBattlefieldDisplacementSourceBundle: source,
      officialBattlefieldDisplacementQueryPolicy: createOfficialBattlefieldDisplacementQueryPolicyV1({ context: inputs.context, source }),
      officialBattlefieldDisplacementPolicy: createOfficialBattlefieldDisplacementPolicyV1({ context: inputs.context, source,
        includeMovementQueries: true, includeCloseRanks: true }) });
  }
  if (replan) {
    assert.equal(actor(scene.state).models.length, 2);
    leader.xInches = firstTarget.xInches + (firstTarget.baseWidthInches + leader.baseWidthInches) / 2 + 0.6;
    Object.assign(follower, { xInches: leader.xInches, yInches: secondTarget.yInches + 0.55 });
  } else leader.xInches = 16.6;
  if (destroyed || replan) {
    actor(scene.state).damageMarker = leader.remainingWounds - 1;
    leader.damage = actor(scene.state).damageMarker;
    leader.remainingWounds = 1;
  }
  declareWave3EngineeringCoherencyV1(scene.state, { planIdPrefix: roomId });
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
  let head, boundaryRevision, movementRevision, endPoint, replanRevision, replacement, creepToken;
  const replayOnly = resume && !displacement;
  if (!replayOnly) {
    const native = bound.open();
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
      if (!resume) {
        await finite('resolve_mission_start_of_round');
        await finite('choose_first_actor');
        const place = menu(await load()).parameterDomains.find(row => row.definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID);
        assert.ok(place);
        await apply(place, { activeUnitId: 'firebat',
          paymentCardInstanceIds: place.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1),
          positions: [{ xMilliInches: 15100, yMilliInches: displacement ? 34800 : replan ? 9200 : 7800, rotationDegrees: 0 }] });
        await apply(menu(await load()).parameterDomains.find(row => row.actionType === 'finish_activation'), {});
        if (displacement) {
          const creep = menu(await load()).parameterDomains.find(row => row.definitionId === creepSpread);
          assert.ok(creep);
          await apply(creep, { activeUnitId: 'enemy', paymentCardInstanceIds: [],
            coordinate: { xMilliInches: 14200, yMilliInches: 31900 } });
          const placed = await load();
          const finish = menu(placed).parameterDomains.find(row => row.actionType === 'finish_activation');
          if (finish) await apply(finish, {});
        }
        await finite('pass');
        await finite('pass');
        await finite('choose_first_actor');
        await finite('pass');
        await finite('pass');
        await finite('choose_first_actor', 'player2');
      }
      const before = await load(), state = before.envelope.state;
      assert.equal(state.phase, 'combat');
      assert.equal(state.pendingOfficialFireWallMovement, undefined);
      if (displacement) {
        creepToken = state.board.tokens.find(row => row.tokenKind === 'creep_tumor');
        assert.ok(creepToken && state.board.tokens.some(row => row.tokenKind === 'fire_wall'));
      }
      const fight = menu(before).parameterDomains.find(row => row.actionType === 'fight' && row.pieceId === 'enemy');
      assert.ok(fight, JSON.stringify(menu(before).unsupportedDiagnostics));
      const attack = fightParameters(fight);
      assert.equal(unwrap(bound.runtime.instantiate(state, fight, attack).action, entry => entry.fireWallThreat), null);
      if (replan) assert.deepEqual(fight.constraints.declineCloseRanksFightingModelIds, [leader.id, follower.id]);
      const { intent: plan, request } = closeRanksIntent({ runtime: bound.runtime, state, domain: fight,
        leader, target: firstTarget, angles: displacement ? [-45, -40, -50] : replan ? [20, 25, 30, 35, 40] : [45, 40, 50, 35, 55],
        requireWall: true, tokenId: creepToken?.tokenId });
      assert.equal(request.chance, undefined);
      const wall = unwrap(request, entry => entry.fireWallThreat).fireWallThreat;
      endPoint = plan.path.at(-1);
      await apply(fight, plan);
      const held = await load();
      boundaryRevision = held.stateRevision;
      assert.equal(held.envelope.state.pendingOfficialFireWallMovement.stage, 'damage');
      assert.deepEqual(actor(held.envelope.state).models, actor(state).models);
      assert.equal(held.envelope.state.pendingOfficialMeleePoolChoice, undefined);
      assert.ok(!held.envelope.state.board.tokens.some(t => t.tokenId === wall.tokenId));
      if (displacement) assert.deepEqual(held.envelope.state.board.tokens.find(row => row.tokenId === creepToken.tokenId), creepToken);
      assert.equal(menu(held, 'player1').candidates.length + menu(held, 'player1').parameterDomains.length, 0);
      for (let step = 0; step < 8; step++) {
        const snapshot = await load();
        if (snapshot.envelope.state.pendingOfficialFireWallMovement?.stage !== 'damage') break;
        const options = menu(snapshot);
        assert.equal(options.parameterDomains.length + options.candidates.length, 1);
        const domain = options.parameterDomains[0];
        if (replan && domain?.actionType === 'choose_automatic_hits_casualties') {
          const { legalSelections } = snapshot.envelope.state.pendingOfficialAutomaticHits.casualtyDomain;
          const selected = legalSelections.find(row => row.casualtyModelIds.length === 1 && row.casualtyModelIds[0] === leader.id);
          assert.ok(selected);
          await apply(domain, { casualtySelectionHash: selected.selectionHash });
        } else if (domain) await apply(domain, timingParameters(domain.sourceDomain || domain));
        else await finite(options.candidates[0].actionType);
      }
      const settled = await load(), afterDamage = settled.envelope.state;
      assert.equal(actor(afterDamage).isDestroyed, destroyed);
      if (destroyed) {
        assert.equal(afterDamage.pendingOfficialFireWallMovement, undefined);
        assert.equal(afterDamage.pendingOfficialMeleePoolChoice, undefined);
      } else {
        assert.equal(afterDamage.pendingOfficialFireWallMovement.stage, 'fight');
        const next = menu(settled);
        assert.equal(next.candidates.length, 0);
        assert.equal(next.parameterDomains.length, 1);
        const [followup] = next.parameterDomains;
        assert.equal(followup.profileKey, fight.profileKey);
        if (replan) {
          const models = actor(afterDamage).models;
          assert.ok(models.find(model => model.id === leader.id).isDestroyed);
          const survivor = models.find(model => model.id === follower.id);
          assert.deepEqual([survivor.xInches, survivor.yInches], [follower.xInches, follower.yInches]);
          assert.equal(afterDamage.pendingOfficialFireWallMovement.closeRanksCommitted, false);
          assert.deepEqual(followup.parameterSchema.properties.leadingModelId.enum, [follower.id]);
          assert.ok(followup.parameterSchema.properties.closeRanksMode.enum.includes('move'));
          const revised = closeRanksIntent({ runtime: bound.runtime, state: afterDamage, domain: followup,
            leader: survivor, target: secondTarget, angles: [-20, -25, -30, 0], requireWall: false });
          assert.throws(() => bound.runtime.instantiate(afterDamage, followup,
            { ...revised.intent, leadingModelId: leader.id }), /SELECTED_MELEE_CLOSE_RANKS_LEADER_PINNED/);
          replacement = revised.intent.path[0];
          replanRevision = settled.stateRevision + 1;
          await apply(followup, revised.intent);
        } else if (displacement) {
          assert.equal(afterDamage.pendingOfficialFireWallMovement.closeRanksCommitted, false);
          assert.deepEqual(afterDamage.board.tokens.find(row => row.tokenId === creepToken.tokenId), creepToken);
          assert.deepEqual(menu(settled, 'player1').parameterDomains, []);
          const { tokenDisplacements, ...core } = plan;
          const revised = displacedIntent(bound.runtime, afterDamage, followup,
            { ...core, ...fightParameters(followup), closeRanksMode: 'move' }, creepToken.tokenId);
          await apply(followup, revised);
          const moved = await load();
          movementRevision = moved.stateRevision;
          const movedState = moved.envelope.state;
          assert.ok(movedState.pendingOfficialDisplacedCloseRanksFight);
          assert.equal(movedState.pendingOfficialFireWallMovement, undefined);
          assert.equal(movedState.pendingOfficialMeleePoolChoice, undefined);
          assert.notEqual(movedState.board.tokens.find(row => row.tokenId === creepToken.tokenId).tokenHash, creepToken.tokenHash);
        } else {
          movementRevision = settled.stateRevision;
          assert.equal(afterDamage.pendingOfficialFireWallMovement.closeRanksCommitted, true);
          assert.equal(Math.round(actor(afterDamage).models[0].xInches * 1000), endPoint.xMilliInches);
          assert.equal(Math.round(actor(afterDamage).models[0].yInches * 1000), endPoint.yMilliInches);
          assert.deepEqual(followup.parameterSchema.properties.closeRanksMode.enum, ['decline']);
          assert.throws(() => bound.runtime.instantiate(afterDamage, followup, plan), /FIRE_WALL_CLOSE_RANKS_ALREADY_COMMITTED/);
          await apply(followup, fightParameters(followup));
        }
        for (let step = 0; step < 14; step++) {
          const snapshot = await load(), world = snapshot.envelope.state;
          if (!world.pendingAction && !world.pendingOfficialMeleePoolChoice && !world.pendingOfficialReactionWindow
            && !world.pendingOfficialDisplacedCloseRanksFight) break;
          const options = menu(snapshot);
          const domain = options.parameterDomains[0];
          if (domain) await apply(domain, timingParameters(domain.sourceDomain || domain));
          else await finite(options.candidates[0].actionType);
        }
      }
      head = await load();
      assert.equal(head.envelope.state.pendingOfficialFireWallMovement, undefined);
    } finally { native.close(); }
  }
  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const bundle = await cold.store.loadReplayBundle(roomId);
    const journal = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    if (replayOnly) head = await cold.store.loadRoom(roomId);
    const events = journal.flatMap(receipt => receipt.events);
    const trigger = events.findIndex(event => event.type === 'fire_wall_triggered_before_movement');
    const damage = events.findIndex(event => event.type === 'automatic_hits_damage');
    const moved = events.findIndex(event => event.type === 'close_ranks_movement_committed');
    const hits = events.findIndex(event => event.type === 'melee_hit_pool_rolled' || event.type === 'close_combat_attack');
    assert.ok(trigger >= 0 && damage > trigger);
    assert.equal(events[damage].stages.armourRolls.length, 5);
    assert.equal(events[damage].sideKey, 'player1');
    if (replan) {
      const replanEvent = events.findIndex(event => event.type === 'fire_wall_movement_replan_required');
      assert.ok(replanEvent > damage && hits > replanEvent);
      assert.deepEqual(events[damage].casualtyModelIds, [leader.id]);
      const signedReplan = journal.find(row => unwrap(row.action, action => action.fireWallFightContinuation));
      const { parameters } = unwrap(signedReplan.action, action => action.fireWallFightContinuation).fireWallFightContinuation;
      boundaryRevision ??= journal.find(row => row.events.includes(events[trigger])).postStateRevision;
      replanRevision ??= signedReplan.postStateRevision;
      assert.equal(signedReplan.postStateRevision, replanRevision);
      assert.equal(signedReplan.applyingSeatKey, 'player2');
      assert.ok(signedReplan.refereeSignature);
      assert.equal(parameters.closeRanksMode, 'move');
      assert.equal(parameters.leadingModelId, follower.id);
      assert.deepEqual(parameters.placements, []);
      replacement ??= parameters.path[0];
      assert.deepEqual(parameters.path, [replacement]);
      const final = actor(head.envelope.state);
      const model = final.models.find(row => row.id === follower.id);
      assert.equal(final.lastLeadingModelId, follower.id);
      assert.deepEqual([model.xInches, model.yInches], [replacement.xMilliInches / 1000, replacement.yMilliInches / 1000]);
      assert.equal(head.envelope.state.pendingOfficialFireWallMovement, undefined);
      assert.equal(events.filter(event => event.type === 'fire_wall_triggered_before_movement').length, 1);
      assert.equal(events.filter(event => event.type === 'automatic_hits_damage').length, 1);
    } else if (displacement) {
      const changed = events.findIndex(event => event.type === 'battlefield_token_displaced' && event.tokenId === creepToken.tokenId);
      assert.ok(damage < moved && moved < changed && changed < hits);
      assert.equal(events.filter(event => event.type === 'battlefield_token_displaced').length, 1);
      assert.equal(journal[movementRevision - 1].applyingSeatKey, 'player2');
      assert.equal(journal[movementRevision - 1].action.chance, undefined);
      assert.equal(head.envelope.state.pendingOfficialDisplacedCloseRanksFight, undefined);
    } else assert.ok(destroyed ? moved === -1 && hits === -1 : moved > damage && hits > moved);
    assert.equal(events.filter(event => event.type === 'close_combat_attack').length, destroyed ? 0 : 1);
    assert.equal(journal[boundaryRevision - 1].action.chance, undefined);
    const replay = cold.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal });
    assert.equal(replay.ok, true);
    assert.deepEqual(replay.envelope, head.envelope);
    const proof = { id, roomId, directoryRef: path.relative(root, directory), boundaryRevision,
      ...(pvpCandidate ? { abilityScope: WAVE4_CREEP_ABILITY_SCOPE, releaseId: inputs.context.manifest.releaseId,
        geometryProfileHash: scene.state.officialBattlefieldAssetComponentProfile.profileHash } : {}),
      ...(movementRevision ? { movementRevision, endPoint } : {}), tokenId: events[trigger].tokenId,
      ...(replan ? { replanRevision, originalLeaderId: leader.id, replacementLeaderId: follower.id,
        replacementPosition: replacement } : {}),
      ...(displacement ? { displacedTokenId: creepToken.tokenId, displacedAfterWallBeforeFight: true } : {}),
      signedActions: journal.length, actualDamage: events[damage].stages.totalDamage,
      destroyedBeforeMovement: destroyed, actualFightResolved: !destroyed, coldReplay: true, stateHash: head.envelope.stateHash };
    results.push(proof);
    console.log(JSON.stringify(proof));
  } finally { cold.close(); }
}
const proof = { schema: 'starcraft_tmg_wave4_fire_wall_close_ranks_v1', status: 'passed_scoped',
  definitionId: OFFICIAL_INCINERATOR_GAUNTLETS_ID, results, sourceHeldDefinitions: 39,
  fullAtomAdmission: false, fullMatchAdmission: false, modelCalls: 0 };
await atomicWrite(pvpCandidate ? path.join(root, 'docs/development/wave4/evidence/pvp-fire-wall-close-ranks-displacement-native.public.json')
  : selected ? path.join(output, 'result.public.json')
  : path.join(root, 'docs/development/wave4/evidence/fire-wall-close-ranks.public.json'), JSON.stringify(proof, null, 2) + '\n');
