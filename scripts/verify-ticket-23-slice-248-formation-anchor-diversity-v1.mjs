#!/usr/bin/env node

// Concrete r34 regression: four exact Goliath Run options were different
// policy labels at one anchor, leaving the Agent no positional choice.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import { createStarcraftTmgRefereeCrypto } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";
import { searchStarcraftTmgLegalFormationOptionsV1 } from
  "../packages/online-agent-session/legal-formation-search-v1.mjs";
import { createStarcraftTmgPrivatePayloadCodec } from
  "../packages/room-store/room-store-v1.mjs";
import { createSqliteStarcraftTmgRoomStore } from
  "../packages/room-store/sqlite-room-store-v1.mjs";
import { createTicket20AgentAgentDemoFixtureV1 } from
  "./support/ticket20-human-agent-demo-fixture-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const runArgument = process.argv.find((value) =>
  value.startsWith("--run-directory="));
assert(runArgument, "--run-directory is required");
const probeArgument = process.argv.find((value) =>
  value.startsWith("--probe-anchor="));
const probeAnchor = probeArgument
  ? probeArgument.slice("--probe-anchor=".length).split(",").map(Number)
  : null;
assert(!probeAnchor || (probeAnchor.length === 2
  && probeAnchor.every(Number.isSafeInteger)),
"--probe-anchor requires integer x,y milli-inches");
const runDirectory = path.resolve(ROOT,
  runArgument.slice("--run-directory=".length));
const targetRevision = 34;
const privateState = JSON.parse(await readFile(path.join(
  runDirectory, "runner-private.json"), "utf8"));
const liveRunId = path.basename(runDirectory);
const codec = createStarcraftTmgPrivatePayloadCodec({
  key: privateState.storeEncryptionKeyBase64,
  keyId: `ticket23-slice248-room-store-${liveRunId}`,
  trustLevel: "development_persistent",
});
const store = createSqliteStarcraftTmgRoomStore({
  filename: path.join(runDirectory, "room.sqlite"),
  privatePayloadCodec: codec,
});
const roomDatabase = new DatabaseSync(path.join(runDirectory, "room.sqlite"),
  { readOnly: true });
const decisionDatabase = new DatabaseSync(path.join(runDirectory,
  "seats/player1/provider/live-decisions.sqlite"), { readOnly: true });

try {
  const decision = decisionDatabase.prepare(
    "SELECT record_json FROM sc_live_decision_records LIMIT 1",
  ).all().flatMap((row) => Object.values(JSON.parse(row.record_json)
    .decisions || {})).find((entry) =>
    Number(entry.authority?.stateRevision) === targetRevision
      && entry.completedDecision?.formationSelection);
  assert(decision, "recorded r34 Goliath decision is required");
  const recorded = decision.queryReceipts.find((entry) =>
    entry.queryKind === "space.solve_formation" && entry.status === "exact");
  assert(recorded, "recorded exact formation receipt is required");
  const baselineAnchors = new Set(recorded.result.formationOptions.map(
    (option) => `${option.anchor.xMilliInches}:${option.anchor.yMilliInches}`));
  assert.equal(baselineAnchors.size, 1,
    "the recorded single-anchor failure must remain reproducible");

  const bundle = await store.loadReplayBundle(privateState.roomId);
  const checkpointRow = roomDatabase.prepare(`
    SELECT state_revision, checkpoint_cipher FROM sc_checkpoints
     WHERE room_id = ? AND state_revision <= ?
     ORDER BY state_revision DESC LIMIT 1
  `).get(privateState.roomId, targetRevision);
  assert(checkpointRow, "replay checkpoint is required");
  const checkpoint = codec.decode(checkpointRow.checkpoint_cipher,
    `room:${privateState.roomId}:checkpoint:${checkpointRow.state_revision}`);
  const crypto = createStarcraftTmgRefereeCrypto({
    privateKey: privateState.refereePrivateKeyPem,
    publicKey: privateState.refereePublicKeyPem,
    hmacSecret: privateState.refereeHmacSecret,
    keyId: `ticket23-slice248-referee-${liveRunId}`,
    trustLevel: "development_persistent",
  });
  const fixture = await createTicket20AgentAgentDemoFixtureV1({
    root: ROOT,
    roomId: privateState.roomId,
    roomProfile: "standard_2000_live",
    mapConfiguration: {
      seedId: "sc1_lost_temple_v1",
      elementSelections: [],
      passageSelections: [],
    },
    autoDrive: false,
    attachBot: false,
    enableSpatialPreexecution: false,
    roomStore: store,
    resumeRoom: true,
    resumeCredentials: privateState.resumeCredentials,
    refereeCrypto: crypto,
    issueHumanRecovery: false,
    assaultChoiceTeachPatch: true,
  });
  const receipts = bundle.privateJournal.filter((entry) =>
    entry.payload?.type === "accepted_transition")
    .map((entry) => entry.payload.payload.receipt)
    .filter((receipt) =>
      Number(receipt.postStateRevision) > checkpoint.stateRevision
        && Number(receipt.postStateRevision) <= targetRevision)
    .sort((left, right) => Number(left.postStateRevision)
      - Number(right.postStateRevision));
  const replay = fixture.authorityEngine.replay({
    initialEnvelope: bundle.initialEnvelope,
    journal: receipts,
    checkpoint,
  });
  assert.equal(replay.ok, true, replay.reason || "authority replay failed");
  assert.equal(replay.envelope.stateRevision, targetRevision);
  assert.equal(replay.envelope.stateHash, decision.authority.stateHash);
  const state = replay.envelope.state;
  const domain = fixture.rulesRuntime.enumerate(state, {
    sideKey: "player1",
    includeDisabled: false,
  }).parameterDomains.find((entry) =>
    entry.domainId === decision.completedDecision.candidateId);
  assert(domain, "original authoritative Run domain is required");
  const request = structuredClone(decision.plannerResult.formationSearchRequest);
  if (probeAnchor) request.preferredAnchor = {
    xMilliInches: probeAnchor[0],
    yMilliInches: probeAnchor[1],
  };
  const result = searchStarcraftTmgLegalFormationOptionsV1({
    state,
    domain,
    request,
    instantiate: (...args) => fixture.rulesRuntime.instantiate(...args),
    instantiateOptions: {
      matchBinding: bundle.currentAggregate.envelope.matchBinding,
    },
  });
  const anchors = new Set(result.formationOptions.map((option) =>
    `${option.anchor.xMilliInches}:${option.anchor.yMilliInches}`));
  const report = {
    schema: "ticket23_slice248_formation_anchor_diversity_v1",
    stateRevision: targetRevision,
    baselineAnchorCount: baselineAnchors.size,
    optionCount: result.optionCount,
    anchorCount: anchors.size,
    anchors: [...anchors],
    ...(probeAnchor ? {
      probeAnchor,
      options: result.formationOptions.map((option) => ({
        anchor: option.anchor,
        policyId: option.solverPolicyId,
        objectiveDistanceMilliInches: option.tacticalMetrics
          ?.objectiveMetrics?.find((entry) =>
            entry.kind === "control_objective")
          ?.minimumTargetBaseEdgeDistanceMilliInches ?? null,
      })),
      failureCounts: result.failureCounts,
    } : {}),
    searchCoverage: result.searchCoverage,
    providerCalls: 0,
    roomMutations: 0,
  };
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!probeAnchor) {
    assert.equal(result.optionCount, 4,
      "four exact options should remain available");
    assert(anchors.size >= 2,
      "distinct legal positional choices must reach the Agent");
  }
} finally {
  decisionDatabase.close();
  roomDatabase.close();
  store.close();
}
