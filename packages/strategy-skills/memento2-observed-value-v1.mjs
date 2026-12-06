import {hash} from '../skill-production/common.mjs';
import {assertPostgameWholeGameEvidenceV1} from './postgame-whole-game-evidence-v1.mjs';

const need = (v, code) => { if (!v) throw Object.assign(new Error(code), {code}); };
const seats = ['player1', 'player2'];
const copy = v => structuredClone(v);
const finite = v => typeof v === 'number' && Number.isFinite(v);
const other = seat => seats.find(s => s !== seat);
const value = (scores, seat) => scores[seat] - scores[other(seat)];

// Retrospective values from saved Native events. This does not execute Rules,
// infer missing routes, grade tactics or attribute a team's result to one action.
export function compileMemento2ObservedValueV1({game, scale = 10, throughRound = null}) {
  assertPostgameWholeGameEvidenceV1(game);
  need(finite(scale) && scale > 0, 'OBSERVED_VALUE_SCALE_REQUIRED');
  need(throughRound === null || Number.isSafeInteger(throughRound) && throughRound > 0,
    'OBSERVED_VALUE_CUTOFF_INVALID');
  const timeline = game.timeline.filter(t => throughRound === null
    || t.observedFacts.context.round <= throughRound);
  need(timeline.length, 'OBSERVED_VALUE_EMPTY_WINDOW');
  const scoreEvents = [], terminalEvents = [], receipts = new Set();
  for (const [index, row] of timeline.entries()) {
    need(row.source.journalHash && !receipts.has(row.source.journalHash),
      'OBSERVED_VALUE_DUPLICATE_RECEIPT');
    receipts.add(row.source.journalHash);
    for (const event of row.observedFacts.events) {
      if (event.type === 'mission_victory_points_scored') {
        need(event.round === row.observedFacts.context.round
          && seats.every(s => finite(event.resultingScores?.[s])
            && finite(event.breakdowns?.[s]?.roundVp)
            && finite(event.breakdowns[s].objectiveVp)
            && finite(event.breakdowns[s].destroyedEnemySupplyVp)),
        'OBSERVED_VALUE_NATIVE_SCORE_MISSING');
        need(!scoreEvents.some(e => e.round === event.round),
          'OBSERVED_VALUE_DUPLICATE_ROUND_SCORING');
        const before = Object.fromEntries(seats.map(s => [s,
          event.resultingScores[s] - event.breakdowns[s].roundVp]));
        if (scoreEvents.length) need(seats.every(s =>
          before[s] === scoreEvents.at(-1).after[s]), 'OBSERVED_VALUE_SCORE_GAP');
        scoreEvents.push({index, round:event.round, handle:row.handle,
          receipt:row.source.journalHash, before, after:copy(event.resultingScores),
          breakdowns:copy(event.breakdowns)});
      }
      if (event.type === 'mission_end_game_checked' && event.terminal === true) {
        need(seats.includes(event.winnerSideKey) || event.result === 'draw',
          'OBSERVED_VALUE_NATIVE_WINNER_MISSING');
        terminalEvents.push({index, round:event.round, handle:row.handle,
          winner:event.result === 'draw' ? 'draw' : event.winnerSideKey});
      }
    }
  }
  need(terminalEvents.length <= 1, 'OBSERVED_VALUE_DUPLICATE_TERMINAL');
  const terminal = terminalEvents[0] || null;
  const issues = game.knownEngineeringIssues || [];
  function affected(startRound, endRound) {
    return issues.filter(i => i.requiresCorrectedCounterfactual === true
      && (!Number.isSafeInteger(i.scope?.round)
        || i.scope.round >= startRound && i.scope.round <= endRound)).map(i => i.id);
  }
  function window(rowIndex, endRound, seat, kind) {
    const startRound = timeline[rowIndex].observedFacts.context.round;
    const end = scoreEvents.find(e => e.round === endRound && e.index >= rowIndex);
    if (!end) return {kind, endRound, status:terminal && endRound > terminal.round
      ? 'not_applicable_after_terminal' : 'not_observed', value:null,
      reason:'No matching future Native scoring receipt in the visible prefix.'};
    const rows = scoreEvents.filter(e => e.index >= rowIndex && e.index <= end.index);
    const first = rows[0], sums = {};
    for (const s of seats) sums[s] = {
      score:rows.reduce((n,e) => n + e.breakdowns[s].roundVp, 0),
      objective:rows.reduce((n,e) => n + e.breakdowns[s].objectiveVp, 0),
      destroyedEnemySupply:rows.reduce((n,e) => n + e.breakdowns[s].destroyedEnemySupplyVp, 0),
    };
    const own = sums[seat], enemy = sums[other(seat)];
    const contaminatedBy = affected(startRound, endRound);
    return {kind, endRound, status:'observed_complete', before:copy(first.before),
      after:copy(end.after), own, opponent:enemy,
      marginBefore:value(first.before, seat), marginAfter:value(end.after, seat),
      marginGain:own.score-enemy.score, normalizedMarginGain:(own.score-enemy.score)/scale,
      oldOwnScoreReward:own.score/scale, objectiveMargin:own.objective-enemy.objective,
      supplyScoreMargin:own.destroyedEnemySupply-enemy.destroyedEnemySupply,
      scoreReceiptHandles:rows.map(e=>e.handle), contaminatedBy,
      eligibleAsObservedEvidence:contaminatedBy.length === 0,
      causalActionCredit:null, interpretation:'Shared observed future, not an action advantage or expected value.'};
  }
  const cases = timeline.map((row,index) => {
    const round = row.observedFacts.context.round;
    const bySeat = Object.fromEntries(seats.map(seat => {
      const windows = {round:window(index,round,seat,'current_round'),
        nextRound:window(index,round+1,seat,'through_next_round'),
        remainder:terminal ? window(index,terminal.round,seat,'observed_remainder')
          : {kind:'observed_remainder',status:'not_observed',value:null}};
      const contaminatedBy = terminal ? affected(round,terminal.round) : [];
      return [seat,{windows, terminal:terminal ? {status:'observed',
        winner:terminal.winner, result:terminal.winner === 'draw' ? 0 : terminal.winner === seat ? 1 : -1,
        sourceHandle:terminal.handle, contaminatedBy, eligibleAsObservedEvidence:!contaminatedBy.length,
        causalActionCredit:null} : {status:'not_observed',result:null}}];
    }));
    return {handle:row.handle, source:copy(row.source), round,
      phase:row.observedFacts.context.phase, decision:copy(row.observedFacts.decision),
      geometry:copy(row.geometry), publicInterpretation:copy(row.interpretation),
      outcomeEvidence:copy(row.observedFacts.events.filter(e =>
        /casualt|supply_loss|destroy|damage/.test(e.type))), bySeat,
      knowledgeStatus:'historical_observation_not_causal_strategy',
      currentMatchHistory:false, rulesAuthority:false, trainingTruth:false};
  });
  const roundValues = scoreEvents.map(e => ({round:e.round, handle:e.handle,
    before:e.before, after:e.after, breakdowns:e.breakdowns,
    bySeat:Object.fromEntries(seats.map(s=>[s,window(e.index,e.round,s,'round_scoring')]))}));
  return {schemaVersion:'memento2_observed_value_study_v1',
    source:{id:game.id,ref:game.source.ref,hash:game.hash,ancestryGroup:game.source.ancestryGroup},
    contract:{version:1, scale, throughRound, discount:1,
      ordering:['native_terminal_result','relative_score_gain'],
      scalarRewardCombined:false, qUpdated:false, hiddenReasoningIncluded:false,
      repeatedFutureValuesMustNotBeSummed:true, promotion:'independent_comparison_required'},
    roundValues, cases, terminal, knownEngineeringIssues:copy(issues),
    trainingTruth:false, canAffectRules:false};
}

// Explicit offline product. The original run and its reward/Q stay untouched.
// Saved study output is the next consumer's asset, not a forged retrieval event.
export function createMemento2ObservedValueStudyV1({store, sourcePort, hooks={}}) {
  const key = id => 'memento2-observed-value:'+id;
  async function run({id, sourceRef, scale=10, throughRound=null}) {
    need(id && sourceRef, 'OBSERVED_VALUE_ID_REQUIRED');
    const identity = hash({sourceRef,scale,throughRound});
    const old = await store.load(key(id));
    if (old) {need(old.identity === identity,'OBSERVED_VALUE_IDENTITY_CHANGED');return old;}
    const game = await sourcePort.readWholeGame(sourceRef);
    const result = compileMemento2ObservedValueV1({game,scale,throughRound});
    const record = {reviewId:key(id),revision:0,status:'complete',identity,sourceRef:copy(sourceRef),
      result,updatedAt:new Date().toISOString(),trainingTruth:false};
    need((await store.commit(record.reviewId,null,record)).ok,'OBSERVED_VALUE_WRITE_CONFLICT');
    await hooks.afterSaved?.(record);
    return record;
  }
  async function readCase({id,handle,seat,windowKind='round'}) {
    need(seats.includes(seat) && ['round','nextRound','remainder'].includes(windowKind),
      'OBSERVED_VALUE_QUERY_INVALID');
    const record = await store.load(key(id));
    const entry = record?.result.cases.find(c=>c.handle === handle);
    need(entry,'OBSERVED_VALUE_CASE_NOT_FOUND');
    return {source:'historical_observed_value',scope:record.result.source,
      condition:{round:entry.round,phase:entry.phase,source:entry.source,geometry:entry.geometry},
      decision:entry.decision,publicInterpretation:entry.publicInterpretation,
      outcomeEvidence:entry.outcomeEvidence,value:entry.bySeat[seat].windows[windowKind],
      terminal:entry.bySeat[seat].terminal, currentMatchHistory:false,rulesAuthority:false,
      trainingTruth:false,causalInterpretation:'Future association only; does not prove this action caused the result.'};
  }
  return {run,readCase,read:id=>store.load(key(id))};
}
