#!/usr/bin/env node

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { inspectStarcraftTmgSelectedActionResourceClaimsV1 } from
  "../packages/online-agent-session/live-flash-decision-port-v1.mjs";

const argument = process.argv.find((entry) => entry.startsWith("--run-directory="));
assert(argument, "--run-directory is required");
const runDirectory = path.resolve(argument.slice("--run-directory=".length));
const progress = JSON.parse(readFileSync(path.join(runDirectory,
  "progress.json"), "utf8"));
assert.equal(progress.actionCount, 56, "the r63 saved failure is required");
const db = new DatabaseSync(path.join(runDirectory,
  "seats/player2/provider/live-decisions.sqlite"), { readOnly: true });
let match;
try {
  match = JSON.parse(db.prepare(
    "SELECT record_json FROM sc_live_decision_records LIMIT 1",
  ).get().record_json);
} finally { db.close(); }
const choice = Object.values(match.decisions).at(-1);
assert.equal(choice.authority.stateRevision, 63);
assert(choice.warnings.some((warning) => warning.includes(
  "PLANNER_SELECTED_ACTION_RESOURCE_CONTRADICTED:")));
const selected = choice.lastRejectedSubmission.arguments;
const spatialActionSpace = {
  finiteActions: choice.actionIndex.filter((entry) => entry.kind === "finite")
    .map((entry) => ({ candidateId: entry.id, action: entry.action })),
  parameterDomains: choice.actionIndex
    .filter((entry) => entry.kind === "parameterized")
    .map((entry) => entry.action),
};
const input = { spatialActionSpace,
  candidateId: selected.recommendedCandidateId,
  stage: "planning", value: selected };
const result = inspectStarcraftTmgSelectedActionResourceClaimsV1(input);
assert.equal(result.resourceContract.sourceInstanceId, "faction:player2");
assert.equal(result.resourceContract.sourceCardExhaustedOnCommit, true);
assert.equal(result.status, "consistent",
  "no tactical card exhausted is compatible with an exhausted faction source card");
const wrong = structuredClone(selected);
wrong.assessment.evidenceFor = [
  "Wild Mutation does not exhaust its source card faction:player2.",
];
const wrongResult = inspectStarcraftTmgSelectedActionResourceClaimsV1({
  ...input, value: wrong });
assert.equal(wrongResult.status, "contradicted",
  "an explicit denial about the selected source card must still fail closed");
console.log(JSON.stringify({ passed: true, stateRevision: 63,
  savedFalsePositiveRemoved: true, realSourceCardDenialStillBlocked: true,
  providerCalls: 0, roomMutations: 0, costCny: 0 }));
