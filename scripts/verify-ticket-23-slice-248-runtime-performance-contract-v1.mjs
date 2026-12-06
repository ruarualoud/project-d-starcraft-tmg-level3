#!/usr/bin/env node

import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import {
  projectStarcraftTmgStageQueryReceiptsV1,
  runStarcraftTmgBoundedReadOnlyQueriesV1,
} from "../packages/online-agent-session/live-flash-decision-port-v1.mjs";
import { createStarcraftTmgPrivatePayloadCodec } from
  "../packages/room-store/room-store-v1.mjs";
import { createTicket20HumanAgentDemoFixtureV1 } from
  "./support/ticket20-human-agent-demo-fixture-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const runArgument = process.argv.find((entry) =>
  entry.startsWith("--run-directory="));
assert(runArgument, "--run-directory is required");
const runDirectory = path.resolve(ROOT,
  runArgument.slice("--run-directory=".length));
const runId = path.basename(runDirectory);

const privateState = JSON.parse(await readFile(
  path.join(runDirectory, "runner-private.json"), "utf8"));
const codec = createStarcraftTmgPrivatePayloadCodec({
  key: privateState.storeEncryptionKeyBase64,
  keyId: `ticket23-slice248-room-store-${runId}`,
  trustLevel: "development_persistent",
});
const roomDatabase = new DatabaseSync(path.join(runDirectory, "room.sqlite"),
  { readOnly: true });
const decisionDatabase = new DatabaseSync(path.join(runDirectory,
  "seats/player2/provider/live-decisions.sqlite"), { readOnly: true });

try {
  const aggregateRow = roomDatabase.prepare(
    "SELECT aggregate_cipher FROM sc_rooms WHERE room_id = ?",
  ).get(privateState.roomId);
  const aggregate = codec.decode(aggregateRow.aggregate_cipher,
    `room:${privateState.roomId}:aggregate`);
  const fixture = await createTicket20HumanAgentDemoFixtureV1({
    root: ROOT,
    roomId: `slice248-performance-contract-${Date.now()}`,
    roomProfile: "standard_2000_live",
    autoDrive: false,
    attachBot: false,
    issueHumanRecovery: false,
  });
  const state = structuredClone(aggregate.envelope.state);
  assert.equal(state.phase, "assault", "captured product state must be Assault");
  // r29 is the exact post-Run state and correctly exposes only the
  // after-action window. Close that test-only window to inspect the next
  // ordinary Assault choice without fabricating board geometry or Supply.
  delete state.selectedRosterActivationWindow;
  const legal = fixture.rulesRuntime.enumerate(state, {
    sideKey: state.activeSideKey,
    includeDisabled: false,
  });
  const holds = legal.candidates.filter((entry) =>
    entry.actionType === "hold" && entry.sourceRuntimeKind === "assault_hold");
  assert(holds.length > 0,
    "current Product LegalSpace must expose Assault Hold independently");
  const applied = fixture.rulesRuntime.apply(state, holds[0], {
    postRevision: Number(aggregate.stateRevision || 0) + 1,
  });
  assert.equal(applied.ok, true);
  assert.equal(applied.state.pieces.find((entry) =>
    entry.id === holds[0].pieceId)?.activatedPhases?.assault, true);
  assert(applied.events.some((entry) => entry.type === "hold"
    && entry.phase === "assault"));

  const decisionRows = decisionDatabase.prepare(
    "SELECT record_json FROM sc_live_decision_records",
  ).all();
  const decision = decisionRows.flatMap((row) => Object.values(
    JSON.parse(row.record_json).decisions || {},
  )).find((entry) => Number(entry.authority?.stateRevision) === 28);
  assert(decision, "revision-28 decision trace is required");
  const formationIndex = decision.queryReceipts.findIndex((entry) =>
    entry.queryKind === "space.solve_formation");
  assert(formationIndex > 0, "planner and formation receipts are required");
  const plannerHashes = decision.queryReceipts.slice(0, formationIndex)
    .map((entry) => entry.queryReceiptHash);
  const projected = projectStarcraftTmgStageQueryReceiptsV1({
    stage: "action",
    queryReceipts: decision.queryReceipts,
    plannerReceiptHashes: plannerHashes,
    continuedReceiptHashes: [],
  });
  assert(projected.promptReceipts.every((entry) =>
    !plannerHashes.includes(entry.queryReceiptHash)));
  assert.equal(projected.plannerEvidenceReferences.length,
    plannerHashes.length);
  assert(projected.promptReceipts.some((entry) =>
    entry.queryKind === "space.solve_formation"),
  "post-planner formation options must remain visible to Action");

  const parallelStarted = performance.now();
  const parallel = await runStarcraftTmgBoundedReadOnlyQueriesV1({
    requests: ["left", "right"],
    maximum: 2,
    execute: async (request) => {
      await new Promise((resolve) => setTimeout(resolve, 80));
      return request;
    },
  });
  const parallelElapsedMs = Math.round(performance.now() - parallelStarted);
  assert.deepEqual(parallel, ["left", "right"]);
  assert(parallelElapsedMs < 140,
    `read-only queries serialized unexpectedly:${parallelElapsedMs}`);

  const fullReceiptBytes = Buffer.byteLength(JSON.stringify(
    decision.queryReceipts));
  const actionReceiptBytes = Buffer.byteLength(JSON.stringify(
    projected.promptReceipts));
  const report = {
    schema: "ticket23_slice248_runtime_performance_contract_v1",
    ok: true,
    runId,
    stateRevision: aggregate.stateRevision,
    holdCandidateCount: holds.length,
    holdAppliedPieceId: holds[0].pieceId,
    plannerReceiptReferenceCount:
      projected.plannerEvidenceReferences.length,
    actionPromptReceiptCount: projected.promptReceipts.length,
    fullReceiptBytes,
    actionReceiptBytes,
    receiptByteReduction: fullReceiptBytes - actionReceiptBytes,
    parallelElapsedMs,
    providerCalls: 0,
    roomMutations: 0,
    trainingTruth: false,
  };
  const output = path.join(ROOT,
    "build/ticket-23-slice-248-runtime-performance-contract-v1/report.json");
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} finally {
  roomDatabase.close();
  decisionDatabase.close();
}
