import assert from 'node:assert/strict';
import { PLAYER_ENCODER, isPlayerKnowledgeEncoder } from './player-knowledge-v2.mjs';
import { OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_VERSION } from '../product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';

const seats = ['player1', 'player2'];

function startsAtOpening(envelope, scenario) {
  const state = envelope.state;
  return envelope.stateRevision === 0
    && Number.isInteger(state.round) && state.round >= 0 && state.round <= 1
    && !state.terminal && !state.gameOver
    && !scenario?.priorRoundsNotSimulated && !scenario?.initialPositionsDeclared
    && Array.isArray(state.pieces)
    && seats.every(side => state.pieces.some(piece => piece.sideKey === side))
    && state.pieces.every(piece => piece.isOnField !== true && piece.isInReserves === true);
}

function hasContinuousJournal(steps, startHash) {
  return steps.length > 0 && steps[0].stateHash === startHash
    && steps.every((step, index) => step.stateRevision === index
      && (index === 0 || step.stateHash === steps[index - 1].postStateHash));
}

export function assessFullMatchTraining({ initialEnvelope, finalState, rollout, policy, scenario }) {
  const { state } = initialEnvelope;
  const reasons = [];
  if (policy.encoderVersion !== PLAYER_ENCODER) reasons.push(
    isPlayerKnowledgeEncoder(policy.encoderVersion) ? 'observation_version_not_admitted' : 'legacy_observation');
  if (scenario?.rosterPairHash && [policy.freeze, rollout.roomFreeze ?? rollout.freeze].some(
    freeze => freeze?.spatialRuntimeVersion !== OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_VERSION)) {
    reasons.push('spatial_runtime_version_mismatch');
  }
  if (scenario?.fullMatchAdmission !== true || scenario.continuousMovementExcluded === true) {
    reasons.push('full_match_not_admitted');
  }
  if (!startsAtOpening(initialEnvelope, scenario)) reasons.push('not_native_opening');

  const minerals = {};
  for (const side of seats) {
    const budget = state.armyCompositionUpgradeAuditsBySide?.[side]?.armyResourceBudgetResult;
    minerals[side] = budget?.mineralSpent ?? null;
    if (state.engagementScale !== 'Standard' || budget?.mineralBudget !== 2000
        || budget.mineralSpent !== 2000 || budget.mineralUnspent !== 0) {
      reasons.push('exact_2000_required:' + side);
    }
  }
  if (!hasContinuousJournal(rollout.steps, initialEnvelope.stateHash)) reasons.push('incomplete_prefix');
  if (rollout.terminated !== true || rollout.truncated !== false
      || (finalState.terminal !== true && finalState.gameOver !== true)
      || !finalState.terminalReason || rollout.terminal?.reason !== finalState.terminalReason) {
    reasons.push('no_native_terminal');
  }
  return { eligible: reasons.length === 0, reasons, minerals,
    initialStateHash: initialEnvelope.stateHash, rolloutHash: rollout.rolloutHash };
}

export function requireFullMatchTraining(report, rollout) {
  assert.ok(report?.eligible === true && report.reasons.length === 0
    && seats.every(side => report.minerals[side] === 2000)
    && report.rolloutHash === rollout.rolloutHash && report.initialStateHash === rollout.steps[0]?.stateHash,
  'PPO_FULL_MATCH_TRAINING_REQUIRED');
}
