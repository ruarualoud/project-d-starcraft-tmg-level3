#!/usr/bin/env node

import assert from "node:assert/strict";

import { createStarcraftTmgAgentAgentExperimentOrchestratorV1 } from
  "../packages/online-agent-session/agent-agent-experiment-orchestrator-v1.mjs";
import { isStarcraftTmgHistoricalResumeFindingV1 } from
  "../packages/online-agent-session/decision-recovery-policy-v1.mjs";

async function observe(retryProviderApproved) {
  const seen = [];
  const calls = { player1: 0, player2: 0 };
  const roomId = "explicit-retry-repro-room";
  const matchBindingHash = "explicit-retry-repro-binding";
  const seat = (seatKey) => ({
    seatKey,
    scope: { roomId, seatKey, matchBindingHash },
    seatToken: `${seatKey}-token`,
    strategySkillSetHash: `${seatKey}-skills`,
    automationConsent: { approved: true },
    runtime: {
      async attach() { return { ok: true }; },
      async drive(input) {
        seen.push({ seatKey, retry: input.retry });
        calls[seatKey] += 1;
        if (seatKey === "player2" && calls.player2 === 1) {
          return { ok: true, outcome: "turn_handoff_observation_window" };
        }
        if (retryProviderApproved && seatKey === "player2"
          && calls.player2 === 2) {
          return { ok: true, outcome: "decision_attempted" };
        }
        return { ok: true, outcome: "waiting_for_other_seat" };
      },
      async read() { return { ok: true, projection: {
        bot: { actionCount: 0, driveStatus: "idle" },
      } }; },
      async close() { return { ok: true }; },
    },
  });
  const orchestrator = createStarcraftTmgAgentAgentExperimentOrchestratorV1({
    roomPort: {
      async readRoom() { return { ok: true, projection: {
        room: { roomId, stateRevision: 1, stateHash: "state-hash" },
        matchBinding: { bindingHash: matchBindingHash },
        state: { round: 1, phase: "movement", activeSideKey: "player1" },
      } }; },
      async replayRoom() { return { ok: true, matchesCurrent: true }; },
    },
    experimentCell: {
      experimentId: "explicit-retry-repro", cellId: "single-cell",
      denominator: { index: 1, total: 1 },
      roomId, matchBindingHash,
      versions: { source: "source", rules: "rules", strategy: "strategy" },
      scenario: { mapId: "map", missionId: "mission",
        rosterIdsBySeat: { player1: "p1", player2: "p2" } },
      rng: { scheme: "fixed", seed: "seed" },
      budgets: { maxAppliedActions: 2, maxRecoverableFailuresPerState: 3 },
      seats: Object.fromEntries(["player1", "player2"].map((seatKey) => [
        seatKey, { agentId: seatKey, factionRecordKey: seatKey,
          providerId: "fake", skillRefs: [
            { id: "general", version: "accepted", hash: "skill-hash" },
          ] },
      ])),
    },
    seats: [seat("player1"), seat("player2")],
  });
  await orchestrator.run({ maxAdditionalActions: 2,
    retryProviderApproved });
  await orchestrator.resume({ maxAdditionalActions: 2 });
  return seen;
}

assert.deepEqual(await observe(false), [
  { seatKey: "player1", retry: false },
  { seatKey: "player2", retry: false },
  { seatKey: "player1", retry: false },
  { seatKey: "player2", retry: false },
  { seatKey: "player1", retry: false },
  { seatKey: "player2", retry: false },
  { seatKey: "player1", retry: false },
  { seatKey: "player2", retry: false },
]);
assert.deepEqual(await observe(true), [
  { seatKey: "player1", retry: true },
  { seatKey: "player2", retry: true },
  { seatKey: "player1", retry: true },
  { seatKey: "player2", retry: true },
  { seatKey: "player1", retry: true },
  { seatKey: "player2", retry: false },
  { seatKey: "player1", retry: true },
  { seatKey: "player2", retry: false },
]);
assert.equal(isStarcraftTmgHistoricalResumeFindingV1({
  code: "LIVE_DECISION_EXPLICIT_RETRY_REQUIRED",
  severity: "High", occurredAt: "2026-09-24T15:00:00.000Z",
}, {
  allowExistingRetryableFinding: true,
  startedAt: "2026-09-24T17:00:00.000Z",
}), true);
assert.equal(isStarcraftTmgHistoricalResumeFindingV1({
  code: "LIVE_DECISION_EXPLICIT_RETRY_REQUIRED",
  severity: "High", occurredAt: "2026-09-24T17:00:01.000Z",
}, {
  allowExistingRetryableFinding: true,
  startedAt: "2026-09-24T17:00:00.000Z",
}), false);
process.stdout.write("EXPLICIT_PROVIDER_RETRY_ONE_SHOT_OK\n");
