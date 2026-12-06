#!/usr/bin/env node

// Concrete regression: opting into the V3 ramp overlay must not silently
// downgrade the official task reachability audit from exact high cells to
// the legacy rectangle/support policy. A rejected map is expected and is
// preserved; this verifies the audit policy used before that rejection.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DAYBREAK_SEMANTIC_GEOMETRY_V5 as raw } from
  "../content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-candidate-v5.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { createOfficialStandardRoomInitialStateAuthorityV1 } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceRoot = process.argv.find((argument) => (
  argument.startsWith("--source-root=")))?.slice("--source-root=".length)
  || ROOT;
const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({
  root: sourceRoot });
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
const report = { schema: "ticket24_v3_exact_task_audit_regression_v1",
  seedId: binding.seedId, bindingHash: binding.bindingHash,
  overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3,
  officialTaskGeometry: "frozen_standard_2000_hold_gauntlet",
  providerCalls: 0, roomCreated: false, trainingTruth: false };
let audit;
try {
  const result = createOfficialStandardRoomInitialStateAuthorityV1({
    dataset: source.dataset, snapshot: source.snapshot,
    serverSeatPlan: ["player1", "player2"].map((seatKey) => ({
      label: `${seatKey}Supervisor`, seatKey, roleMode: "supervisor",
      principalType: "human" })),
    mapConfiguration: { seedId: binding.seedId, semanticTerrain: {
      binding: raw, bindingHash: binding.bindingHash,
      overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 } },
    roomId: "ticket24-daybreak-v5-v3-audit-policy-only" });
  report.factoryStatus = "accepted";
  audit = result.state.officialCompetitiveMapRoomFreeze
    ?.missionSpatialReachabilityAudit;
} catch (error) {
  report.factoryStatus = "rejected";
  report.factoryError = String(error?.message || error);
  audit = error?.reachabilityAudit;
}
report.auditVersion = audit?.version || null;
report.targetAuditPolicy = audit?.targetAuditPolicy || null;
report.auditHash = audit?.auditHash || null;
report.exactPolicyObserved = report.auditVersion === "2.0.0"
  && report.targetAuditPolicy === "reachable_same_elevation_exact_high_cells_v2";
report.candidateIsolated = report.factoryStatus === "rejected"
  && report.factoryError === "SEMANTIC_ROOM_V3_RAMP_CLEARANCE_NOT_CERTIFIED";
report.reportHash = createHash("sha256")
  .update(JSON.stringify(report)).digest("hex");
const outputDir = path.join(ROOT, "build/ticket-24-v3-exact-task-audit-v1");
await mkdir(outputDir, { recursive: true });
await writeFile(path.join(outputDir, "audit-policy-report.json"),
  `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report));
assert.equal(report.exactPolicyObserved, true,
  "V3 must use exact high-ground task reachability, even when rejected");
assert.equal(report.candidateIsolated, true,
  "a coarse task portal must not promote unproven V3 ramps to a Room");
