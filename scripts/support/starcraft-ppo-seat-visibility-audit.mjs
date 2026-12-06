import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../../packages/room-runtime/in-memory-room-v1.mjs';
import {PLAYER_ENCODER,RANGED_PLAYER_ENCODER,COMBAT_PLAYER_ENCODER} from '../../packages/ppo/player-knowledge-v2.mjs';

const seats = ['player1', 'player2'];
const fields = (row, keys) => Object.fromEntries(keys.map(key => [key, row[key] ?? null]));

function verifySide(state, knowledge, owner, dataset) {
  const own = owner === knowledge.seat;
  const relation = own ? 'self' : 'opponent';
  const observed = knowledge.observation.sides[relation];
  const disclosure = state.publicRosterDisclosureBySide[owner];
  const roster = own ? state.authoritativeArmyRostersBySide[owner].units : disclosure.units;
  assert.equal(observed.score, state.scores?.[owner] ?? null);
  assert.equal(observed.rosterComplete, own || disclosure.unitEntriesComplete);
  assert.deepEqual(observed.roster.map(row => row.type), roster.map(row => row.recordKey));
  for (const [i, row] of roster.entries()) {
    const upgrades = row.selectedUpgrades?.map(u => fields(u, ['upgradeName', 'replacementTargetName'])) ?? null;
    assert.deepEqual(observed.roster[i].upgrades, upgrades);
  }

  const unitIds = new Set(roster.map(row => row.unitInstanceId));
  let visible = 0;
  for (const piece of state.pieces.filter(row => row.sideKey === owner)) {
    if (!own && !piece.isOnField && !(disclosure.unitEntriesComplete && unitIds.has(piece.id))) {
      assert.equal(knowledge.refs.has(piece.id), false, 'hidden reserve unit reference');
      for (const model of piece.models ?? []) assert.equal(knowledge.refs.has(model.id), false);
      continue;
    }
    const unit = observed.units[visible];
    const ref = relation + '/unit/' + visible++;
    assert.equal(knowledge.refs.get(piece.id), ref);
    assert.equal(unit.type, piece.officialUnitRecordKey);
    assert.equal(unit.currentModels, piece.currentModels ?? null);
    assert.equal(unit.models?.length, piece.models?.length);
    for (const [j, model] of (piece.models ?? []).entries()) {
      assert.equal(knowledge.refs.get(model.id), ref + '/model/' + j);
      const position = unit.models[j].position;
      if (piece.isOnField && !piece.isDestroyed && model.isOnField !== false && !model.isDestroyed) {
        assert.equal(position.xInches, model.xInches ?? null);
        assert.equal(position.yInches, model.yInches ?? null);
        assert.equal(unit.models[j].baseRotationDegrees, model.baseRotationDegrees ?? null);
      } else assert.equal(position, null);
    }
  }
  assert.equal(observed.units.length, visible);

  const resources = state.cardResources?.[owner] ?? [];
  const privateKeys = ['officialCardRecordKey', 'resourceType', 'resource', 'readiness'];
  assert.deepEqual(observed.ownResourceRows, own ? resources.map(row => fields(row, privateKeys)) : null);
  assert.deepEqual(observed.cards.map(row => row.recordKey), disclosure.publicCards.map(row => row.recordKey));
  for (const [i, card] of disclosure.publicCards.entries()) {
    const live = resources.find(row => row.cardInstanceId === card.cardInstanceId
      && row.sideKey === owner && row.officialCardRecordKey === card.recordKey);
    const readiness = ['ready', 'exhausted'].includes(live?.readiness) ? live.readiness : null;
    const printed = dataset.recordsByKey[card.recordKey]?.payload.resource;
    assert.equal(observed.cards[i].readiness, readiness);
    assert.equal(observed.cards[i].payable, readiness === 'exhausted' ? 0
      : readiness === 'ready' && Number.isFinite(printed) ? printed : null);
  }
}

function verifyPublicRangedPool(state, knowledge) {
  const parent=state.pendingOfficialRangedPrecisionChoice, actual=knowledge.observation.rangedAttack;
  const target=parent?.attackAction?.targetId;
  if(parent?.delegateKind!=='ranged' || parent.round!==state.round || parent.phase!==state.phase ||
    ![parent.pieceId,target].every(id=>knowledge.refs.has(id) && state.pieces.some(p=>p.id===id&&p.isOnField&&!p.isDestroyed))) {
    assert.equal(actual,undefined);
    return;
  }
  const log=state.log;
  const hitEntry=log.findLastIndex(row=>row.events?.some(e=>e.type==='ranged_precision_hit_pool_rolled'));
  assert.ok(hitEntry>=0,'missing published ranged hit pool');
  const events=log.slice(hitEntry).flatMap(row=>row.events??[]);
  const hit=events.find(e=>e.type==='ranged_precision_hit_pool_rolled' && e.pieceId===parent.pieceId);
  assert.ok(hit,'public hit pool belongs to a different attack');
  const converted=events.find(e=>e.type==='ranged_precision_choice_committed');
  const expected={stage:parent.stage,attacker:knowledge.refs.get(parent.pieceId),target:knowledge.refs.get(target),
    hitRolls:hit.hitRolls,failedHitDieIndices:hit.failedHitDieIndices,maximumConvertedDice:hit.maximumConvertedDice,
    convertedFailedHitDieIndices:converted?.convertedFailedHitDieIndices??[]};
  if(parent.stage==='reaction' || parent.stage==='evade_reaction') {
    const window=state.pendingOfficialReactionWindow;
    const priority=window.prioritySideKeys[window.priorityIndex];
    expected.reaction={trigger:window.triggerKind,priority:priority===knowledge.seat?'self':'opponent'};
  }
  const armour=events.find(e=>e.type==='ranged_armour_pool_rolled_pending_tough' && e.targetId===target);
  if(armour) {
    const {armour:used,failedDieIndices,maximumConvertedDice}=armour.armourFacts;
    assert.equal(used.rolls.length,used.dice);
    const tough=events.find(e=>e.type==='ranged_tough_choice_committed' && e.targetId===target);
    expected.armour={rolls:used.rolls,threshold:used.threshold,saves:used.saves,failedDieIndices,maximumConvertedDice,
      convertedFailedDieIndices:tough?.convertedFailedArmourDieIndices??[]};
  }
  assert.deepEqual(actual,expected,'ranged observation differs from the published combat window');
}

export function verifyPpoSeatKnowledge(envelope, knowledge, dataset, mode, combatFrame) {
  const {state, stateRevision, stateHash} = envelope;
  const seat = knowledge.seat;
  assert.ok(seats.includes(seat));
  assert.equal(knowledge.revision, stateRevision);
  assert.equal(knowledge.stateHash, stateHash);
  assert.equal(knowledge.datasetHash, dataset.datasetHash);
  const obs = knowledge.observation;
  assert.equal(obs.mode, mode);
  assert.equal(obs.round, state.round);
  assert.equal(obs.phase, state.phase);
  assert.equal(obs.stage, state.stage);
  if([RANGED_PLAYER_ENCODER,COMBAT_PLAYER_ENCODER].includes(knowledge.encoderVersion))verifyPublicRangedPool(state,knowledge);
  if(knowledge.encoderVersion===COMBAT_PLAYER_ENCODER) {
    const {timeline,publicJournalSequence}=combatFrame;
    assert.equal(timeline.roomId,envelope.roomId);
    assert.equal(timeline.stateHash,stateHash);
    assert.equal(timeline.stateRevision,stateRevision);
    assert.equal(knowledge.publicJournalSequence,publicJournalSequence);
    const expected=[];
    for(const entry of timeline.entries.filter(row=>row.attackKind==='melee' && ['hit','armour'].includes(row.kind))) {
      for(const pool of entry.dice.filter(row=>row.pool===entry.kind)) {
        const {threshold,thresholds,successes,verdicts,converted}=pool.evidence;
        expected.push({pool:entry.kind,stepsAgo:stateRevision-entry.revision,attacker:knowledge.refs.get(entry.attackerId)??null,
          target:knowledge.refs.get(entry.targetId)??null,faces:pool.faces,threshold,thresholds,successes,verdicts,converted});
      }
    }
    assert.deepEqual(obs.recentMeleeRolls,expected.length?expected:undefined);
  }
  for (const owner of seats) verifySide(state, knowledge, owner, dataset);
  const opponent = seats.find(s => s !== seat);
  const history = state.officialMissionRuntimeState.scoringHistory;
  assert.deepEqual(obs.mission.pastSettlements, history?.map(row => ({round: row.round,
    self: row.resultingScores?.[seat] ?? null, opponent: row.resultingScores?.[opponent] ?? null})) ?? null);
  assert.equal(obs.board.width, state.board.widthInches);
  assert.equal(obs.board.height, state.board.heightInches);
  assert.equal(obs.board.terrain.length, state.board.terrain.length);
  for (const [i, terrain] of state.board.terrain.entries()) {
    assert.equal(obs.board.terrain[i].terrainKind, terrain.terrainKind ?? null);
    const box = terrain.footprint;
    if (box?.shape === 'axis_aligned_rectangle') {
      for (const axis of ['minXMilliInches', 'minYMilliInches', 'maxXMilliInches', 'maxYMilliInches']) {
        assert.equal(obs.board.terrain[i].footprint[axis], box[axis] ?? null);
      }
    }
  }
}

export function createPpoSeatVisibilityAudit({mode, dataset, candidateVersion, readKnowledge,readCombatFrame,encoderVersion=PLAYER_ENCODER}) {
  assert.ok(['open', 'closed'].includes(mode));
  const report = {mode, positions: 0, firstStateHash: null, lastStateHash: null,
    bySeat: Object.fromEntries(seats.map(seat => [seat, {positions: 0, digest: null}]))};
  return {
    record(envelope, actingKnowledge) {
      const {state, stateRevision, stateHash} = envelope;
      assert.equal(stateRevision, report.positions, 'seat audit skipped or repeated a position');
      const next = {};
      for (const seat of seats) {
        const knowledge = actingKnowledge?.seat === seat ? actingKnowledge : readKnowledge(envelope,
          {state: project(state, seat), room: {stateRevision, stateHash}, viewer: {seatKey: seat}},
          dataset, candidateVersion);
        assert.equal(knowledge.seat, seat);
        assert.equal(knowledge.encoderVersion??PLAYER_ENCODER,encoderVersion,'seat audit observation version differs from policy');
        verifyPpoSeatKnowledge(envelope, knowledge, dataset, mode,readCombatFrame?.(envelope));
        next[seat] = {positions: report.positions + 1, digest: hash({
          previous: report.bySeat[seat].digest, seat, stateRevision, stateHash, observation: knowledge.observation})};
      }
      report.bySeat = next;
      if (report.positions === 0) report.firstStateHash = stateHash;
      report.lastStateHash = stateHash;
      report.positions++;
    },
    result() { return structuredClone(report); },
  };
}

export function hasCompletePpoSeatVisibility(cold, mode) {
  const audit = cold?.checks?.seatVisibility;
  const actions = cold?.checks?.actions;
  return Number.isSafeInteger(actions) && actions > 0 && !!audit
    && ['open', 'closed'].includes(audit.mode) && (mode === undefined || audit.mode === mode)
    && audit.positions === actions + 1 && !!cold.fullMatch?.initialStateHash
    && audit.firstStateHash === cold.fullMatch.initialStateHash
    && !!cold.finalStateHash && audit.lastStateHash === cold.finalStateHash
    && seats.every(seat => audit.bySeat?.[seat]?.positions === audit.positions
      && /^[a-f0-9]{64}$/u.test(audit.bySeat[seat].digest))
    && audit.bySeat.player1.digest !== audit.bySeat.player2.digest;
}
