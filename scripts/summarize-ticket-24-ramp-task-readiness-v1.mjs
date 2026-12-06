#!/usr/bin/env node

// Cross-reference existing, frozen official task geometry with the current
// ramp repair queue. This is a version/provenance inventory, not a new map
// certification: the older task report used a different overlay compiler.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { hashStarcraftTmgContract } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function fileArgument(name) {
  const value = process.argv.find((entry) => entry.startsWith(`--${name}=`))
    ?.slice(name.length + 3);
  if (!value) throw new Error(`--${name} is required`);
  const resolved = path.resolve(ROOT, value);
  if (!resolved.startsWith(`${ROOT}${path.sep}`)) {
    throw new Error(`${name} must stay inside this worktree`);
  }
  return resolved;
}
function shaBody(report) {
  const { reportHash, ...body } = report;
  return createHash("sha256").update(JSON.stringify(body)).digest("hex")
    === reportHash;
}

const task = JSON.parse(await readFile(fileArgument("task-report"), "utf8"));
const ramp = JSON.parse(await readFile(fileArgument("ramp-queue"), "utf8"));
const outputDir = fileArgument("output-dir");
assert.equal(task.schema, "ticket24_slice254r8_14_semantic_task_coverage_v1");
assert.equal(ramp.schema, "ticket24_semantic_ramp_repair_queue_v1");
const { reportHash: taskHash, ...taskBody } = task;
assert.equal(taskHash, hashStarcraftTmgContract(taskBody));
assert.ok(shaBody(ramp), "ramp queue report hash invalid");
assert.equal(task.maps.length, 20);
assert.equal(ramp.maps.length, 20);
assert.equal(task.deploymentRows.length, 75);
assert.equal(task.missionRows.length, 375);
assert.equal(ramp.sourceRampCount, 141);

const rampBySlug = new Map(ramp.maps.map((entry) => [entry.slug, entry]));
const maps = task.maps.map((oldMap) => {
  const current = rampBySlug.get(oldMap.slug);
  assert.ok(current, `missing ramp map ${oldMap.slug}`);
  assert.equal(current.seedId, oldMap.seedId);
  const sameBinding = current.bindingHash === oldMap.semanticBindingHash;
  const deployments = task.deploymentRows.filter((row) => (
    row.slug === oldMap.slug));
  assert.equal(deployments.length, oldMap.deploymentCount);
  const missionRows = task.missionRows.filter((row) => (
    row.slug === oldMap.slug));
  assert.equal(missionRows.length, deployments.length * 5);
  const rows = deployments.map((row) => {
    assert.equal(row.semanticBindingHash, oldMap.semanticBindingHash);
    const rejection = row.status === "semantic_geometry_rejected"
      ? String(row.error || "unknown") : null;
    const priorFailureClass = rejection?.startsWith(
      "DEPLOYMENT_GEOMETRY_MISSION_MARKER_IMPASSABLE_OVERLAP")
      ? "mission_marker_impassable_overlap"
      : rejection?.startsWith("SEMANTIC_RULES_REACHABILITY_FAILED")
        ? "legacy_spatial_reachability_rejected"
        : rejection ? "other_prior_geometry_rejection" : null;
    return {
      deploymentRecordKey: row.deploymentRecordKey,
      deploymentName: row.deploymentName,
      priorStatus: row.status,
      priorFailureClass,
      priorError: rejection,
      priorEvidenceHash: row.roomFreezeHash || null,
      taskBindingMatchesCurrentSource: sameBinding,
      // Even an unchanged source has a changed V3 overlay and route policy.
      currentV3TaskGeometryStatus: "not_run",
      currentV3RoomStatus: "not_run",
      missionCards: missionRows.filter((mission) => (
        mission.deploymentRecordKey === row.deploymentRecordKey)).map(
        (mission) => ({ missionRecordKey: mission.missionRecordKey,
          missionName: mission.missionName,
          priorPlayableRoomStatus: mission.playableRoomStatus,
          currentV3RoomStatus: "not_run" })),
    };
  });
  return {
    slug: oldMap.slug, seedId: oldMap.seedId, scale: oldMap.scale,
    priorBindingHash: oldMap.semanticBindingHash,
    currentCandidateBindingHash: current.bindingHash,
    taskBindingMatchesCurrentSource: sameBinding,
    currentV3OverlayCompiled: current.overlayCompiled,
    overlayFailure: current.overlayFailure || null,
    rampStageCounts: current.stageCounts,
    priorTaskGeometryPassed: rows.filter((row) => (
      row.priorStatus === "semantic_geometry_certified")).length,
    priorTaskGeometryRejected: rows.filter((row) => (
      row.priorStatus === "semantic_geometry_rejected")).length,
    currentV3TaskGeometryCertified: 0,
    noFrozenOfficialTaskCards: oldMap.deploymentCount === 0,
    deployments: rows,
  };
});
const deploymentRows = maps.flatMap((map) => map.deployments);
const missionCards = deploymentRows.flatMap((row) => row.missionCards);
const report = {
  schema: "ticket24_ramp_task_readiness_inventory_v1",
  priorTaskReportHash: task.reportHash,
  currentRampQueueReportHash: ramp.reportHash,
  frozenOfficialTaskSourceHashes: task.sourceHashes,
  counts: {
    maps: maps.length,
    mapsWithFrozenOfficialTaskCards: maps.filter((map) => (
      !map.noFrozenOfficialTaskCards)).length,
    mapsWithoutFrozenOfficialTaskCards: maps.filter((map) => (
      map.noFrozenOfficialTaskCards)).length,
    currentCandidateBindingDiffersFromPrior: maps.filter((map) => (
      !map.taskBindingMatchesCurrentSource)).length,
    currentV3OverlayUnavailable: maps.filter((map) => (
      !map.currentV3OverlayCompiled)).length,
    frozenDeploymentRows: deploymentRows.length,
    priorGeometryPassed: deploymentRows.filter((row) => (
      row.priorStatus === "semantic_geometry_certified")).length,
    priorGeometryRejected: deploymentRows.filter((row) => (
      row.priorStatus === "semantic_geometry_rejected")).length,
    priorMarkerOverlap: deploymentRows.filter((row) => (
      row.priorFailureClass === "mission_marker_impassable_overlap")).length,
    priorReachabilityRejected: deploymentRows.filter((row) => (
      row.priorFailureClass === "legacy_spatial_reachability_rejected")).length,
    frozenMissionDeploymentRows: missionCards.length,
    currentV3TaskGeometryCertified: 0,
    currentV3MissionRoomsAccepted: 0,
  },
  maps, providerCalls: 0, trainingTruth: false,
  caveat: "This joins prior official-task geometry receipts to a newer source/overlay repair queue. Prior 53/75 does not certify the V3 terrain, and ramp stages do not determine whether a particular task route requires that ramp. No current V3 task or mission Room is certified by this inventory.",
};
report.reportHash = createHash("sha256")
  .update(JSON.stringify(report)).digest("hex");
await mkdir(outputDir, { recursive: true });
const outputFile = path.join(outputDir, "ramp-task-readiness.json");
await writeFile(outputFile, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ outputFile: path.relative(ROOT, outputFile),
  counts: report.counts, reportHash: report.reportHash,
  providerCalls: 0, trainingTruth: false }));
