#!/usr/bin/env node

// Join frozen source, physical-clearance and official terrain-only receipts.
// This is a repair queue, never a map-acceptance or impossibility verdict.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function argument(name) {
  const value = process.argv.find((entry) => entry.startsWith(`--${name}=`))
    ?.slice(name.length + 3);
  if (!value) throw new Error(`--${name} is required`);
  const resolved = path.resolve(ROOT, value);
  if (!resolved.startsWith(`${ROOT}${path.sep}`)) {
    throw new Error(`${name} must stay inside this worktree`);
  }
  return resolved;
}
const source = JSON.parse(await readFile(argument("source-report"), "utf8"));
const clearance = JSON.parse(await readFile(argument("clearance-report"), "utf8"));
const rules = JSON.parse(await readFile(argument("rules-report"), "utf8"));
const outputDir = argument("output-dir");
assert.equal(source.schema, "ticket24_semantic_source_topology_diagnostic_v1");
assert.equal(clearance.schema, "ticket24_semantic_ramp_clearance_audit_v1");
assert.equal(rules.schema, "ticket24_semantic_ramp_rules_witness_v1");
assert.equal(source.candidateDaybreak, 7);
assert.equal(clearance.candidateDaybreakV7, true);
assert.equal(rules.clearanceReportHash, clearance.reportHash);
assert.equal(source.mapCount, 20);
assert.equal(clearance.mapCount, 20);
assert.equal(rules.focus, null);
const reviewByStage = {
  overlay_unavailable: "Check authored high-side mouth versus the source region and local gate compilation; no physical route has been evaluated.",
  no_ground_seed: "Inspect authored ground mouth, neighbouring obstacles and alternate-height approach; do not move the endpoint without art review.",
  no_gate_node: "Inspect unique access-point footprint, gate mask and base clearance; a thin identity rectangle is not a passable ramp.",
  ground_to_gate_blocked: "Inspect the ground-side physical approach and nearby impassable IDs.",
  no_high_landing: "Inspect whether the high platform contains any full-base endpoint off every terrain piece within the local probe bounds.",
  gate_to_high_blocked: "Inspect the exact cliff/ramp boundary between the reachable gate and otherwise clear high-side landing cells.",
  rules_rejected_candidate: "Compare the grid route with the official rejection; only Rules can certify a proposed crossing.",
  rules_terrain_applied: "Terrain-only witness exists; still verify printed Speed, signed Room, task/deployment and visible art.",
};
function stageFor(ramp, ruleRow) {
  if (ramp.groundSeedCount === 0) return "no_ground_seed";
  if (ramp.gateNodeCount === 0) return "no_gate_node";
  if (ramp.reachableGateNodeCount === 0) return "ground_to_gate_blocked";
  if (ramp.highLandingNodeCount === 0) return "no_high_landing";
  if (ramp.reachableHighLandingNodeCount === 0) return "gate_to_high_blocked";
  return ruleRow?.status === "official_terrain_rules_applied"
    ? "rules_terrain_applied" : "rules_rejected_candidate";
}
const maps = [];
for (const sourceMap of source.maps) {
  const map = clearance.maps.find((entry) => entry.slug === sourceMap.slug);
  assert.ok(map, `missing clearance map: ${sourceMap.slug}`);
  assert.equal(map.bindingHash, sourceMap.bindingHash,
    `${sourceMap.slug}: source/clearance binding drift`);
  const sourceRamps = sourceMap.rampPaths || [];
  const ramps = sourceRamps.map((authored) => {
    const apId = `semantic:${authored.regionId}`;
    const physical = map.ramps?.find((entry) => (
      entry.accessPointId === apId && entry.baseRadiusMilliInches === 630));
    const ruleRow = rules.rows.find((entry) => (
      entry.slug === sourceMap.slug && entry.accessPointId === apId
      && entry.baseRadiusMilliInches === 630));
    const stage = map.overlayHash && physical
      ? stageFor(physical, ruleRow) : "overlay_unavailable";
    return { accessPointId: apId,
      sourceRampRegionId: authored.regionId,
      highRegionId: authored.linkedRegionId,
      authoredHighMouthDistanceToSourceInches:
        authored.authoredHighMouthDistanceToSourceInches,
      authoredHighMouthWithinHalfGateWidth:
        authored.authoredHighMouthWithinHalfGateWidth,
      stage, review: reviewByStage[stage],
      ...(physical ? { groundSeedCount: physical.groundSeedCount,
        reachableGateNodeCount: physical.reachableGateNodeCount,
        highLandingNodeCount: physical.highLandingNodeCount,
        reachableHighLandingNodeCount: physical.reachableHighLandingNodeCount,
        nearestHighMouthBlockers: physical.nearestHighMouthBlockers,
        candidateRoutePointCount: physical.route?.proposedPath?.length || 0 }
        : { overlayFailure: map.overlayFailure || map.sourceFailure }),
      ...(ruleRow?.status === "official_terrain_rules_applied"
        ? { terrainRulesPlanHash: ruleRow.planHash } : {}),
      ...(ruleRow?.status === "rules_rejected_grid_witness"
        ? { rulesRejection: ruleRow.error } : {}),
      formalRoomAccepted: false, trainingTruth: false };
  });
  maps.push({ slug: sourceMap.slug, seedId: sourceMap.seedId,
    bindingHash: sourceMap.bindingHash,
    sourceRampCount: sourceRamps.length,
    overlayCompiled: Boolean(map.overlayHash),
    ...(map.overlayFailure ? { overlayFailure: map.overlayFailure } : {}),
    stageCounts: Object.fromEntries(Object.keys(reviewByStage).map((stage) => (
      [stage, ramps.filter((entry) => entry.stage === stage).length]))),
    ramps, formalRoomAccepted: false });
}
const all = maps.flatMap((map) => map.ramps);
assert.equal(all.length, source.maps.reduce((count, map) => (
  count + (map.rampPaths?.length || 0)), 0));
const report = { schema: "ticket24_semantic_ramp_repair_queue_v1",
  sourceReportHash: source.reportHash,
  clearanceReportHash: clearance.reportHash,
  rulesReportHash: rules.reportHash,
  mapCount: maps.length, sourceRampCount: all.length,
  baseProfile: "round_32mm",
  stageCounts: Object.fromEntries(Object.keys(reviewByStage).map((stage) => (
    [stage, all.filter((entry) => entry.stage === stage).length]))),
  sourceMouthOutsideHalfGateWidthCount: all.filter((entry) => (
    !entry.authoredHighMouthWithinHalfGateWidth)).length,
  maps, providerCalls: 0, trainingTruth: false,
  formalMapCombinationsAcceptedByThisReport: 0,
  caveat: "Failure stages are bounded grid diagnostics, not continuous impossibility proofs. Terrain-only Rules witnesses do not certify printed Speed, official task/fairness, signed Room or Web/art alignment." };
report.reportHash = createHash("sha256")
  .update(JSON.stringify(report)).digest("hex");
await mkdir(outputDir, { recursive: true });
const outputFile = path.join(outputDir, "ramp-repair-queue.json");
await writeFile(outputFile, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ outputFile: path.relative(ROOT, outputFile),
  mapCount: report.mapCount, sourceRampCount: report.sourceRampCount,
  stageCounts: report.stageCounts,
  sourceMouthOutsideHalfGateWidthCount:
    report.sourceMouthOutsideHalfGateWidthCount,
  reportHash: report.reportHash, providerCalls: 0, trainingTruth: false }));
