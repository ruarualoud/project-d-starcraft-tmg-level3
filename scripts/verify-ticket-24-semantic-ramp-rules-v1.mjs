#!/usr/bin/env node

// Ticket 24 / Slice 254-R8-16: follow a saved diagnostic route into the
// official Special Terrain kernel AND executor. This checks terrain transit
// only, not a real Unit's printed Speed, signed Room action, art, or mission.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { certifyOfficialSpecialTerrainPlanV1 } from
  "../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs";
import { openOfficialSpecialTerrainRulesPendingV1,
  enumerateOfficialSpecialTerrainRulesV1,
  instantiateOfficialSpecialTerrainRulesV1,
  applyOfficialSpecialTerrainRulesV1 } from
  "../packages/rule-atoms/official-special-terrain-rules-executor-v1.mjs";
import { createOfficialTerrainLosDataBundleV1 } from
  "../packages/source-data/official-terrain-los-data-bundle-v1.mjs";
import { getOfficialCurrentProductRecord } from
  "../packages/source-data/official-command-center-adapter-v1.mjs";
import { createOfficialMarineChargeFixtureV2 } from
  "./support/official-marine-charge-fixture-v2.mjs";
import { loadSavedSemanticMapInputV1 } from
  "./support/saved-semantic-map-input-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const reportArg = process.argv.find((arg) => arg.startsWith("--clearance-report="))
  ?.slice("--clearance-report=".length);
const sourceRoot = process.argv.find((arg) => arg.startsWith("--source-root="))
  ?.slice("--source-root=".length) || ROOT;
const focus = process.argv.find((arg) => arg.startsWith("--map="))
  ?.slice("--map=".length) || null;
const printedMarineSpeed = process.argv.includes("--printed-marine-speed");
const outputArg = process.argv.find((arg) => arg.startsWith("--output-dir="))
  ?.slice("--output-dir=".length)
  || "build/ticket-24-semantic-ramp-rules-v1";
const priorArg = process.argv.find((arg) => arg.startsWith("--retry-rejected-from="))
  ?.slice("--retry-rejected-from=".length) || null;
if (!reportArg) throw new Error("--clearance-report is required");
const reportFile = path.resolve(ROOT, reportArg);
const outputDir = path.resolve(ROOT, outputArg);
const priorFile = priorArg ? path.resolve(ROOT, priorArg) : null;
for (const value of [reportFile, outputDir, priorFile].filter(Boolean)) {
  if (!value.startsWith(`${ROOT}${path.sep}`)) {
    throw new Error("ramp evidence path must stay inside this worktree");
  }
}
const clearance = JSON.parse(await readFile(reportFile, "utf8"));
assert.equal(clearance.schema, "ticket24_semantic_ramp_clearance_audit_v1");
const prior = priorFile ? JSON.parse(await readFile(priorFile, "utf8")) : null;
if (prior) {
  assert.equal(prior.schema, "ticket24_semantic_ramp_rules_witness_v1");
  assert.equal(prior.clearanceReportHash, clearance.reportHash,
    "retry must use the identical frozen candidate-route report");
  assert.equal(prior.focus, null, "retry source must be the full-map report");
}
const fixture = await createOfficialMarineChargeFixtureV2({ root: sourceRoot,
  runtimeHash: "0".repeat(64) });
const terrainBundle = createOfficialTerrainLosDataBundleV1({
  dataset: fixture.dataset });
const printedMarineSpeedMatch = printedMarineSpeed
  ? /^(\d+)\/(\d+)$/u.exec(getOfficialCurrentProductRecord(
    fixture.dataset, "army_units:marine").payload.stats.speed)
  : null;
if (printedMarineSpeed && !printedMarineSpeedMatch) {
  throw new Error("official Marine printed Speed is unavailable");
}
const printedMoveBudgetMilliInches = printedMarineSpeed
  ? Number(printedMarineSpeedMatch[1]) * 1000 : null;

function planFor(actor, route, accessPointId) {
  const path = route.proposedPath;
  let length = 0;
  for (let index = 1; index < path.length; index += 1) {
    length += Math.hypot(
      path[index].xMilliInches - path[index - 1].xMilliInches,
      path[index].yMilliInches - path[index - 1].yMilliInches);
  }
  return { planId: `clearance-${accessPointId.replaceAll(":", "-")}`,
    movementType: "move", leadingModelId: actor.models[0].id,
    maxDistanceMilliInches: printedMoveBudgetMilliInches
      ?? Math.ceil(length) + 10,
    placements: [{ modelId: actor.models[0].id,
      xMilliInches: path.at(-1).xMilliInches,
      yMilliInches: path.at(-1).yMilliInches,
      elevation: "high", supportTerrainIds: [] }],
    path, elevationTransitions: [{ segmentIndex: route.transitionIndex,
      accessPointId }], gapMouths: [], coherencyGapMouths: [] };
}

function stateFor(overlay, route, binding) {
  const start = route.proposedPath[0];
  const state = fixture.battleState({ activeSideKey: "player1", pieces: [
    { id: "p1-climber", sideKey: "player1", positions: [{
      xInches: start.xMilliInches / 1000,
      yInches: start.yMilliInches / 1000 }] }] });
  state.phase = "movement";
  state.rulesProcedureMode = true;
  state.pieces[0].models[0].elevation = "ground";
  state.pieces[0].models[0].supportTerrainIds = [];
  state.officialTerrainLosDataBundle = terrainBundle;
  // The Marine fixture is intentionally a 54x36 shell; map geometry is not.
  // Use the frozen source's actual board dimensions for physical containment.
  state.board.widthInches = binding.battlefield.widthInches;
  state.board.heightInches = binding.battlefield.heightInches;
  state.board.terrain = structuredClone(overlay.rows);
  state.board.specialTerrainAgreement = overlay.agreement;
  state.board.accessPoints = overlay.agreement.terrainEntries.flatMap(
    (entry) => entry.accessPoints.map((point) => ({
      accessPointId: point.accessPointId, role: point.role,
      footprint: structuredClone(point.footprint),
      connects: [...point.connects], terrainId: entry.terrainId,
      trainingTruth: false })));
  return state;
}

const retriedKeys = new Set((prior?.rows || [])
  .filter((row) => row.status === "rules_rejected_grid_witness")
  .map((row) => `${row.slug}/${row.accessPointId}/${row.baseRadiusMilliInches}`));
const rows = prior ? prior.rows.filter((row) => (
  row.status !== "rules_rejected_grid_witness")) : [];
let recomputedRowsCount = 0;
for (const map of clearance.maps) {
  if (focus && map.slug !== focus) continue;
  if (prior && !map.ramps?.some((ramp) => retriedKeys.has(
    `${map.slug}/${ramp.accessPointId}/${ramp.baseRadiusMilliInches}`))) continue;
  if (!map.overlayHash) {
    rows.push({ slug: map.slug, status: "overlay_unavailable",
      reason: map.overlayFailure || map.sourceFailure || "no_overlay" });
    continue;
  }
  let binding, geometry;
  if (map.sourceBindingFile || map.sourceGeometryFile) {
    ({ binding, geometry } = await loadSavedSemanticMapInputV1({ root: ROOT,
      bindingFile: map.sourceBindingFile, geometryFile: map.sourceGeometryFile,
      expectedSeedId: map.seedId }));
  } else {
    const module_ = await import(pathToFileURL(path.join(ROOT, map.sourceModule)).href);
    const exportName = Object.keys(module_).find((name) => (
      /_SEMANTIC_GEOMETRY_V\d+$/u.test(name)));
    binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(module_[exportName]);
    geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  }
  assert.equal(binding.bindingHash, map.bindingHash,
    `${map.slug}: clearance source drift`);
  const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding,
    geometry, overlayCompilerVersion:
      SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 });
  assert.equal(overlay.receipt.overlayHash, map.overlayHash,
    `${map.slug}: clearance overlay drift`);
  for (const ramp of map.ramps) {
    if (prior && !retriedKeys.has(
      `${map.slug}/${ramp.accessPointId}/${ramp.baseRadiusMilliInches}`)) continue;
    recomputedRowsCount += 1;
    const base = { slug: map.slug, accessPointId: ramp.accessPointId,
      baseRadiusMilliInches: ramp.baseRadiusMilliInches,
      bindingHash: binding.bindingHash,
      overlayHash: overlay.receipt.overlayHash };
    const route = ramp.route;
    if (!route?.rulesPlanPointDenominatorSupported) {
      rows.push({ ...base, status: "no_rules_ready_grid_witness",
        gridStatus: ramp.routeStatus,
        reachableGateNodeCount: ramp.reachableGateNodeCount,
        reachableHighLandingNodeCount: ramp.reachableHighLandingNodeCount });
      continue;
    }
    const state = stateFor(overlay, route, binding);
    const actor = state.pieces[0];
    const plan = planFor(actor, route, ramp.accessPointId);
    try {
      const certified = certifyOfficialSpecialTerrainPlanV1({ state, actor,
        procedureKind: "special_terrain_movement_check", plan,
        dataBundle: terrainBundle });
      assert.ok(certified.result.accessPointUses.some((use) => (
        use.accessPointId === ramp.accessPointId)));
      const opened = openOfficialSpecialTerrainRulesPendingV1(state, {
        procedureKind: "special_terrain_movement_check",
        sideKey: "player1", actorUnitId: actor.id,
        candidatePlansComplete: true, rulesDenominatorComplete: true,
        candidatePlans: [plan] });
      const { parameterDomains } = enumerateOfficialSpecialTerrainRulesV1(
        opened.state, {});
      assert.equal(parameterDomains.length, 1);
      const { action } = instantiateOfficialSpecialTerrainRulesV1(
        opened.state, parameterDomains[0],
        { choiceId: parameterDomains[0].constraints.choices[0].choiceId });
      const applied = applyOfficialSpecialTerrainRulesV1(opened.state, action);
      assert.equal(applied.ok, true);
      const model = applied.state.pieces[0].models[0];
      assert.equal(model.elevation, "high");
      rows.push({ ...base, status: "official_terrain_rules_applied",
        routePointCount: route.proposedPath.length,
        ...(printedMarineSpeed ? {
          printedMoveBudgetMilliInches,
          routeLengthMilliInches: Math.ceil(route.proposedPath.slice(1)
            .reduce((sum, point, index) => sum + Math.hypot(
              point.xMilliInches
                - route.proposedPath[index].xMilliInches,
              point.yMilliInches
                - route.proposedPath[index].yMilliInches), 0)) } : {}),
        planHash: opened.pending.choices[0].planHash,
        accessPointUses: certified.result.accessPointUses,
        endpoint: { xInches: model.xInches, yInches: model.yInches,
          elevation: model.elevation } });
    } catch (error) {
      rows.push({ ...base, status: "rules_rejected_grid_witness",
        routePointCount: route.proposedPath.length,
        error: String(error?.message || error) });
    }
  }
}
const report = { schema: "ticket24_semantic_ramp_rules_witness_v1",
  clearanceReportHash: clearance.reportHash, focus,
  ...(prior ? { priorReportHash: prior.reportHash,
    retainedRowsCount: prior.rows.length - retriedKeys.size,
    recomputedRowsCount } : {}),
  mapCount: new Set(rows.map((row) => row.slug)).size,
  candidateRouteCount: rows.filter((row) => (
    ["official_terrain_rules_applied", "rules_rejected_grid_witness"]
      .includes(row.status))).length,
  rulesAppliedCount: rows.filter((row) => (
    row.status === "official_terrain_rules_applied")).length,
  rulesRejectedCount: rows.filter((row) => (
    row.status === "rules_rejected_grid_witness")).length,
  noGridWitnessCount: rows.filter((row) => (
    row.status === "no_rules_ready_grid_witness")).length,
  overlayUnavailableMapCount: rows.filter((row) => (
    row.status === "overlay_unavailable")).length,
  rows, providerCalls: 0, signedRoomActions: 0,
  printedUnitSpeedCertified: false,
  ...(printedMarineSpeed ? {
    printedMarineMoveBudgetMilliInches: printedMoveBudgetMilliInches,
    printedMoveSpeedBoundUsedInTerrainPlan: true } : {}),
  trainingTruth: false,
  caveat: printedMarineSpeed
    ? "Official Marine printed Move Speed bounds this terrain-only kernel/executor plan. It is not yet an authoritative movement activation with other movement costs, signed Room replay, or Web acceptance."
    : "Rules terrain plan uses a geometry-only maximum path length. It is not a legal game activation, mission/fairness proof, Room replay, or Web acceptance." };
report.reportHash = createHash("sha256")
  .update(JSON.stringify(report)).digest("hex");
await mkdir(outputDir, { recursive: true });
const outputFile = path.join(outputDir, "rules-witness-report.json");
await writeFile(outputFile, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ outputFile: path.relative(ROOT, outputFile),
  mapCount: report.mapCount, candidateRouteCount: report.candidateRouteCount,
  rulesAppliedCount: report.rulesAppliedCount,
  rulesRejectedCount: report.rulesRejectedCount,
  noGridWitnessCount: report.noGridWitnessCount,
  overlayUnavailableMapCount: report.overlayUnavailableMapCount,
  reportHash: report.reportHash, providerCalls: 0, trainingTruth: false }));
