import assert from 'node:assert/strict';
import {projectStarcraftTmgStateForViewerV3} from '../../packages/room-runtime/in-memory-room-v1.mjs';

function terminalSummary(state) {
  assert.ok(state.terminal === true || state.gameOver === true, 'expected a terminal board');
  assert.ok(Number.isFinite(state.scores?.player1) && Number.isFinite(state.scores?.player2),
    'both terminal scores must be visible');
  return {winner: state.winner, reason: state.terminalReason, scores: state.scores};
}

export function verifyReplayedTerminalScore(state, rollout, collectionItem, trajectory) {
  const original = terminalSummary(state);
  const checkedSeats = ['player1', 'player2'];
  for (const seat of checkedSeats) {
    const visible = projectStarcraftTmgStateForViewerV3(state, seat);
    assert.deepEqual(terminalSummary(visible), original, seat + ' terminal view differs from replay');
  }
  for (const record of [rollout, collectionItem]) {
    assert.equal(record.terminated, true);
    assert.equal(record.truncated, false);
    assert.deepEqual(record.terminal, original, 'recorded terminal summary differs from replay');
  }
  assert.deepEqual(trajectory.terminal, {
    terminal: true, winnerSeat: String(original.winner || '').trim() || null,
    reason: original.reason || null, scores: original.scores,
  }, 'source trajectory terminal summary differs from replay');
  return {...original, checkedSeats};
}
