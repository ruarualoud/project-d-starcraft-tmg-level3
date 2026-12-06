#!/usr/bin/env node

// Concrete saved r67 non-convergence: a confirmed current-round Goliath
// stationary profile was repeatedly described as future-only/LOS-unknown.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { inspectStarcraftTmgFormationThreatClaimsV1 } from
  "../packages/online-agent-session/live-flash-decision-port-v1.mjs";

const argument = process.argv.find((entry) => entry.startsWith("--run-directory="));
assert(argument, "--run-directory is required");
const runDirectory = path.resolve(argument.slice("--run-directory=".length));
const progress = JSON.parse(readFileSync(path.join(runDirectory,
  "progress.json"), "utf8"));
assert.equal(progress.actionCount, 60);
const db = new DatabaseSync(path.join(runDirectory,
  "seats/player2/provider/live-decisions.sqlite"), { readOnly: true });
let match;
try {
  match = JSON.parse(db.prepare(
    "SELECT record_json FROM sc_live_decision_records LIMIT 1",
  ).get().record_json);
} finally { db.close(); }
const choice = Object.values(match.decisions).at(-1);
assert.equal(choice.authority.stateRevision, 67);
const result = inspectStarcraftTmgFormationThreatClaimsV1({
  raw: choice.lastRejectedSubmission.arguments,
  queryReceipts: choice.queryReceipts,
  spatialObservation: { units: [
    { unitId: "player2-omega-worm", unitName: "Omega Worm",
      sideRelation: "own" },
    { unitId: "player2-corpser", unitName: "Corpser",
      sideRelation: "own" },
  ] },
});
const contradiction = result.contradictions.find((entry) => (
  entry.field === "publicPlanSummary.calculations"
    && entry.threatKind === "stationary"
    && entry.threatFacts.some((fact) => fact.targetId
      === "player2-omega-worm" && fact.attackerId
        === "player1-goliath-1")));
assert(contradiction, "the saved safety claim must remain blocked");
assert(contradiction.threatFacts.some((fact) => fact.targetId
  === "player2-omega-worm"
    && fact.currentRoundStationaryProfileConfirmed === true
    && fact.lineOfSightUnknown === false),
"typed correction must distinguish confirmed current-round fire from "
  + "geometric-only or unknown-LOS bands");
console.log(JSON.stringify({ passed: true, stateRevision: 67,
  actualFireClaimStillBlocked: true,
  correctionEvidenceCurrentRoundAndLosExplicit: true,
  providerCalls: 0, roomMutations: 0 }));
