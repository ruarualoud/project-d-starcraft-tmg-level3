import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hashStarcraftTmgContract as hash} from './code/packages/authoritative-engine/referee-crypto-v1.mjs';
import {assessReserveComparison} from './code/packages/online-agent-session/reserve-window-comparison-v1.mjs';

const cases = JSON.parse(fs.readFileSync(0, 'utf8'));
for (const {prompt, selected, raw, measuredRef, reference} of cases) {
  const {promptArtifactHash, ...body} = prompt;
  assert.equal(hash(body), reference.promptHash);
  assert.equal(promptArtifactHash, reference.promptHash);
  const nodes = Object.fromEntries(prompt.nodes.map(n => [n.nodeId, n.content]));
  const input = {
    roomProjection: nodes['player-room-projection'],
    spatialObservation: nodes['current-spatial-observation'],
    legalSpace: nodes['current-legal-space'],
    deploymentComparison: nodes['reserve-entry-coverage'],
  };
  assert.equal(input.roomProjection.room.stateRevision, reference.preRevision);
  assert.equal(input.roomProjection.viewer.seatKey, reference.seat);
  let decision, reason = null;
  try {
    decision = assessReserveComparison(input, selected, {...raw, measuredDeploymentRef: measuredRef},
      raw.candidateComparisons, (code, detail) => Object.assign(new Error(detail), {code}));
    assert.ok(decision);
  } catch (error) {
    if (error.code !== 'PLANNER_RESERVE_WINDOW_COMPARISON_INVALID') throw error;
    reason = error.message;
  }
  const status = reason ? 'rejected' : 'accepted';
  assert.equal(status, reference.status);
  assert.equal(selected.action.actionType, reference.candidate);
  if (reason) assert.equal(reason, reference.reason);
  console.log(JSON.stringify({seat:reference.seat, step:reference.preRevision+1, action:selected.action.actionType,
    piece:selected.action.pieceId, status, reason, laterRound:decision?.laterUse?.windowRound, target:decision?.laterUse?.targetId}));
}
