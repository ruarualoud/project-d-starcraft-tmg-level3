#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-11 focused repair gate — the two retained ramp
 * probe failures from the 9-map acceptance run (11/11 report kept as
 * evidence, NOT rerun):
 *
 *   - antiga-shipyard  semantic:ramp_bl_pod   first-run probe clipped
 *     pipe_pad_west (naive straight line to the farthest interior point)
 *   - fighting-spirit  semantic:ramp_nw_south first-run probe clipped
 *     river_west_north (same naive-path class)
 *
 * This gate asks the real Rules question only: does a LEGAL ground->high
 * climb through that exact access point exist on the real overlay board, and
 * does the real executor (openPending -> enumerate -> instantiate -> apply)
 * apply it? Probe states are the fixture shell whose board layers are the
 * map's ACTUAL overlay rows/agreement (the kernels read only state.board +
 * pieces; the agreement hash equals the booted room's, proven by the
 * retained 11/11 report). No factory reboot — the room-level evidence is
 * already retained.
 *
 * Landing search: candidates fan out from the access-point centre toward the
 * region centroid (depth 0.75-4.5in, lateral offsets 0/±25°/±50°), first
 * kernel-certified plan wins; the executor then applies it. If no candidate
 * certifies, the map records a REAL defect (failed, with attempts) — never
 * softened. 0 Provider, no network, trainingTruth false.
 */

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { certifyOfficialSpecialTerrainPlanV1 } from
  "../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs";
import { openOfficialSpecialTerrainRulesPendingV1,
  enumerateOfficialSpecialTerrainRulesV1,
  instantiateOfficialSpecialTerrainRulesV1,
  applyOfficialSpecialTerrainRulesV1 } from
  "../packages/rule-atoms/official-special-terrain-rules-executor-v1.mjs";
import { createOfficialMarineChargeFixtureV2 } from
  "./support/official-marine-charge-fixture-v2.mjs";
import { diagnoseSemanticRampClearanceV1 } from
  "./support/semantic-ramp-clearance-diagnostic-v1.mjs";
import { createOfficialTerrainLosDataBundleV1 } from
  "../packages/source-data/official-terrain-los-data-bundle-v1.mjs";
import { R8_MAP_ACCEPTANCE_STATUS_V1 } from
  "../content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DAYBREAK_ONLY = process.argv.includes("--daybreak-only");
const DAYBREAK_V4_CANDIDATE = process.argv.includes("--daybreak-v4-candidate");
const DAYBREAK_V5_CANDIDATE = process.argv.includes("--daybreak-v5-candidate");
const DAYBREAK_V6_CANDIDATE = process.argv.includes("--daybreak-v6-candidate");
const DAYBREAK_V7_CANDIDATE = process.argv.includes("--daybreak-v7-candidate");
const DAYBREAK_CANDIDATE_VERSION = DAYBREAK_V7_CANDIDATE ? 7
  : DAYBREAK_V6_CANDIDATE ? 6
  : DAYBREAK_V5_CANDIDATE ? 5
  : DAYBREAK_V4_CANDIDATE ? 4 : null;
if (DAYBREAK_CANDIDATE_VERSION && !DAYBREAK_ONLY) {
  throw new Error("Daybreak candidate requires --daybreak-only");
}
const FOCUSED_ACCESS_POINT_ID = process.argv.find((argument) => (
  argument.startsWith("--access-point-id=")))?.slice("--access-point-id=".length);
const SOURCE_ROOT = process.argv.find((argument) => (
  argument.startsWith("--source-root=")))?.slice("--source-root=".length)
  || ROOT;
const BUILD_ROOT = path.join(ROOT,
  DAYBREAK_ONLY
    ? DAYBREAK_V7_CANDIDATE
      ? "build/ticket-24-slice-254r8-16-daybreak-v7-local-ramp-v1"
      : DAYBREAK_V6_CANDIDATE
      ? "build/ticket-24-slice-254r8-16-daybreak-v6-local-ramp-v1"
      : DAYBREAK_V5_CANDIDATE
      ? "build/ticket-24-slice-254r8-16-daybreak-v5-exact-ramp-v1"
      : DAYBREAK_V4_CANDIDATE
      ? "build/ticket-24-slice-254r8-16-daybreak-v4-candidate-v1"
      : "build/ticket-24-slice-254r8-16-daybreak-candidate-v1"
    : "build/ticket-24-slice-254r8-11-ramp-probe-repair-v1");
const REPORT_PATH = path.join(BUILD_ROOT,
  DAYBREAK_CANDIDATE_VERSION && FOCUSED_ACCESS_POINT_ID
    ? `ramp-${FOCUSED_ACCESS_POINT_ID.replaceAll(":", "-")}-report.json`
    : "ramp-probe-repair-report.json");

const TARGETS = [
  { slug: "antiga-shipyard", corpus: "r8-4",
    moduleRel: "content/competitive-map-semantic-geometry/r8-maps/antiga-shipyard-semantic-geometry-v2.mjs",
    accessPointId: "semantic:ramp_bl_pod",
    firstRunCode: "SPECIAL_TERRAIN_IMPASSABLE_MOVEMENT_FORBIDDEN:pipe_pad_west" },
  { slug: "fighting-spirit", corpus: "r8-4",
    moduleRel: "content/competitive-map-semantic-geometry/r8-maps/fighting-spirit-semantic-geometry-v3.mjs",
    accessPointId: "semantic:ramp_nw_south",
    firstRunCode: "SPECIAL_TERRAIN_IMPASSABLE_MOVEMENT_FORBIDDEN:river_west_north" },
];
const DAYBREAK_TARGETS = [
  { slug: "daybreak", corpus: "r8-4",
    moduleRel: "content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-v3.mjs",
    accessPointId: "semantic:ramp_pnc_south",
    firstRunCode: "Breach marker 4 had no reachable high-ground ramp" },
  { slug: "daybreak", corpus: "r8-4",
    moduleRel: "content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-v3.mjs",
    accessPointId: "semantic:ramp_pse2_north",
    firstRunCode: "Typhoon marker 3 had no reachable high-ground ramp" },
];

const mm = (inches) => Math.round(Number(inches) * 1000);
const P = (x, y, elevation) => ({ xMilliInches: x, yMilliInches: y, elevation });
const checks = [];
async function check(id, fn) {
  const detail = await fn();
  checks.push({ id, passed: true, ...(detail !== undefined ? { detail } : {}) });
  console.log(`ok ${checks.length} - ${id}`);
  return detail;
}

function movePlan(actor, planId, path, transitions = []) {
  const model = actor.models[0];
  const last = path[path.length - 1];
  let length = 0;
  for (let i = 1; i < path.length; i += 1) {
    length += Math.hypot(path[i].xMilliInches - path[i - 1].xMilliInches,
      path[i].yMilliInches - path[i - 1].yMilliInches);
  }
  return { planId, movementType: "move", leadingModelId: model.id,
    maxDistanceMilliInches: Math.ceil(length) + 10,
    placements: [{ modelId: model.id, xMilliInches: last.xMilliInches,
      yMilliInches: last.yMilliInches, elevation: last.elevation,
      supportTerrainIds: [] }],
    path, elevationTransitions: transitions, gapMouths: [], coherencyGapMouths: [] };
}

async function main() {
  await mkdir(BUILD_ROOT, { recursive: true });
  const fixture = await createOfficialMarineChargeFixtureV2({ root: SOURCE_ROOT,
    runtimeHash: "0".repeat(64) });
  const terrainBundle = createOfficialTerrainLosDataBundleV1({
    dataset: fixture.dataset });
  const results = [];
  for (const target of (DAYBREAK_ONLY ? DAYBREAK_TARGETS : TARGETS)
    .filter((entry) => !FOCUSED_ACCESS_POINT_ID
      || entry.accessPointId === FOCUSED_ACCESS_POINT_ID)) {
    const registryEntry = R8_MAP_ACCEPTANCE_STATUS_V1[target.slug];
    const moduleRel = DAYBREAK_CANDIDATE_VERSION
      ? target.moduleRel.replace("daybreak-semantic-geometry-v3.mjs",
        `daybreak-semantic-geometry-candidate-v${DAYBREAK_CANDIDATE_VERSION}.mjs`)
      : target.moduleRel;
    const module_ = await import(path.join(ROOT, moduleRel));
    const constName = Object.keys(module_).find((key) => (
      /_SEMANTIC_GEOMETRY_V\d+$/u.test(key)));
    const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
      module_[constName]);
    if (DAYBREAK_CANDIDATE_VERSION) {
      assert.equal(module_[constName].version,
        `${DAYBREAK_CANDIDATE_VERSION}.0.0`);
      assert.equal(binding.version, "1.0.0",
        "the compiled binding retains its v1 contract version");
      assert.notEqual(binding.bindingHash, registryEntry.bindingHash,
        "candidate must not masquerade as registered v3");
    } else {
      assert.equal(binding.bindingHash, registryEntry.bindingHash,
        `${target.slug}: binding pinned to registry`);
    }
    const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
      binding });
    const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding,
      geometry, ...((DAYBREAK_V5_CANDIDATE || DAYBREAK_V6_CANDIDATE
        || DAYBREAK_V7_CANDIDATE) ? {
      overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3
      } : {}) });
    const gate = overlay.gateIndex.find((entry) => (
      entry.accessPointId === target.accessPointId));
    assert.ok(gate, `${target.slug}: gate ${target.accessPointId} present`);

    const region = geometry.regions.find((entry) => (
      entry.regionId === gate.regionId));
    const centroid = {
      x: region.footprintCells.reduce((total, cell) => total
        + (cell.minXMilliInches + cell.maxXMilliInches) / 2, 0)
        / region.footprintCells.length,
      y: region.footprintCells.reduce((total, cell) => total
        + (cell.minYMilliInches + cell.maxYMilliInches) / 2, 0)
        / region.footprintCells.length };
    // accessPointFootprint is in INCHES; convert to milli exactly once.
    const apFoot = gate.accessPointFootprint;
    const apCenter = { x: mm((apFoot.xMin + apFoot.xMax) / 2),
      y: mm((apFoot.yMin + apFoot.yMax) / 2) };
    const base = { x: centroid.x - apCenter.x, y: centroid.y - apCenter.y };
    const baseLen = Math.hypot(base.x, base.y) || 1;
    const approach = gate.groundApproachPath.map((point) => ({
      x: mm(point.x), y: mm(point.y) }));
    // The extrapolated approach origin can land on a different high platform
    // on Daybreak. For its two reviewed ramps, use the authored connector's
    // ground-side endpoint and search outward from that physical mouth.
    const authoredRamp = DAYBREAK_ONLY ? binding.regions.find((entry) => (
      entry.regionId === gate.sourceRampRegionId)) : null;
    const [highEnd, groundEnd] = authoredRamp?.geometry.path || [];
    const groundMouth = DAYBREAK_ONLY ? {
      x: mm(groundEnd.x / binding.normalizedSpace.width
        * binding.battlefield.widthInches),
      y: mm(groundEnd.y / binding.normalizedSpace.height
        * binding.battlefield.heightInches) } : null;
    const outward = DAYBREAK_ONLY ? {
      x: groundEnd.x - highEnd.x, y: groundEnd.y - highEnd.y } : null;
    const outwardLength = DAYBREAK_ONLY
      ? Math.hypot(outward.x, outward.y) : 0;

    const state = fixture.battleState({ activeSideKey: "player1", pieces: [
      { id: "p1-climber", sideKey: "player1", positions: [{
        xInches: approach[0].x / 1000, yInches: approach[0].y / 1000 }] }] });
    const climber = state.pieces[0];
    climber.models[0].elevation = "ground";
    climber.models[0].supportTerrainIds = [];
    state.phase = "movement";
    state.rulesProcedureMode = true;
    state.officialTerrainLosDataBundle = terrainBundle;
    state.board.terrain = structuredClone(overlay.rows);
    state.board.specialTerrainAgreement = overlay.agreement;
    state.board.accessPoints = overlay.agreement.terrainEntries.flatMap(
      (entry) => entry.accessPoints.map((accessPoint) => ({
        accessPointId: accessPoint.accessPointId, role: accessPoint.role,
        footprint: structuredClone(accessPoint.footprint),
        connects: [...accessPoint.connects], terrainId: entry.terrainId,
        trainingTruth: false })));

    // Start-point search: the compiled approach ORIGIN can sit inside a
    // neighbouring structure's base-sweep radius (Antiga pipe_pad_west is
    // 0.18in from it) — a player simply starts the climb from clear ground
    // nearby. Search offsets around the approach origin (clearance first),
    // then landing candidates (angle x depth). apCenter is already milli.
    const nonGrassRects = overlay.rows.filter((row) => (
      row.terrainKind !== "grass")).map((row) => row.footprint);
    const startClearance = (x, y) => {
      let best = Infinity;
      for (const rect of nonGrassRects) {
        const cx = Math.max(rect.minXMilliInches, Math.min(x, rect.maxXMilliInches));
        const cy = Math.max(rect.minYMilliInches, Math.min(y, rect.maxYMilliInches));
        best = Math.min(best, Math.hypot(cx - x, cy - y));
      }
      return best;
    };
    const startCandidates = [];
    const startOrigins = DAYBREAK_ONLY
      ? [0, 500, 1000, 1500, 2000].map((distance) => ({
        x: Math.round(groundMouth.x + outward.x / outwardLength * distance),
        y: Math.round(groundMouth.y + outward.y / outwardLength * distance) }))
      : [approach[0]];
    for (const origin of startOrigins) {
      for (const dy of [0, 500, -500, 1000, -1000]) {
      for (const dx of [0, 500, -500, 1000, -1000]) {
        const candidate = { x: origin.x + dx, y: origin.y + dy };
        const clearance = startClearance(candidate.x, candidate.y);
        if (clearance >= 700 && candidate.x >= 1000
          && candidate.x <= 53000 && candidate.y >= 1000
          && candidate.y <= 35000) {
          startCandidates.push({ ...candidate, clearance });
        }
      }
      }
    }
    startCandidates.sort((left, right) => DAYBREAK_ONLY
      ? Math.hypot(left.x - groundMouth.x, left.y - groundMouth.y)
        - Math.hypot(right.x - groundMouth.x, right.y - groundMouth.y)
        || right.clearance - left.clearance || left.x - right.x || left.y - right.y
      : right.clearance - left.clearance || left.x - right.x || left.y - right.y);
    const selectedStarts = DAYBREAK_ONLY
      ? [...new Map(startCandidates.map((candidate) => [
        `${candidate.x},${candidate.y}`, candidate])).values()].slice(0, 6)
      : startCandidates;
    const attempts = [];
    let appliedResult = null;
    const approachLast = DAYBREAK_ONLY
      ? groundMouth : approach[approach.length - 1];
    if (DAYBREAK_V6_CANDIDATE || DAYBREAK_V7_CANDIDATE) {
      const diagnostic = diagnoseSemanticRampClearanceV1({ binding,
        geometry, overlay, gate,
        baseRadiusMilliInches: Math.round(climber.models[0].baseWidthInches * 500) });
      attempts.push({ diagnosticRouteStatus: diagnostic.routeStatus,
        groundSeedCount: diagnostic.groundSeedCount,
        reachableGateNodeCount: diagnostic.reachableGateNodeCount,
        highLandingNodeCount: diagnostic.highLandingNodeCount,
        reachableHighLandingNodeCount: diagnostic.reachableHighLandingNodeCount });
      const route = diagnostic.route;
      if (route?.rulesPlanPointDenominatorSupported) {
        const climberState = structuredClone(state);
        const start = route.proposedPath[0];
        climberState.pieces[0].models[0].xInches = start.xMilliInches / 1000;
        climberState.pieces[0].models[0].yInches = start.yMilliInches / 1000;
        const plan = movePlan(climberState.pieces[0],
          `${target.slug}-ramp-grid-witness`, route.proposedPath,
          [{ segmentIndex: route.transitionIndex,
            accessPointId: gate.accessPointId }]);
        try {
          const certified = certifyOfficialSpecialTerrainPlanV1({
            state: climberState, actor: climberState.pieces[0],
            procedureKind: "special_terrain_movement_check", plan,
            dataBundle: terrainBundle });
          const opened = openOfficialSpecialTerrainRulesPendingV1(climberState, {
            procedureKind: "special_terrain_movement_check", sideKey: "player1",
            actorUnitId: "p1-climber", candidatePlansComplete: true,
            rulesDenominatorComplete: true, candidatePlans: [plan] });
          const { parameterDomains } = enumerateOfficialSpecialTerrainRulesV1(
            opened.state, {});
          const { action } = instantiateOfficialSpecialTerrainRulesV1(
            opened.state, parameterDomains[0],
            { choiceId: parameterDomains[0].constraints.choices[0].choiceId });
          const applied = applyOfficialSpecialTerrainRulesV1(opened.state, action);
          assert.equal(applied.ok, true);
          const model = applied.state.pieces[0].models[0];
          assert.equal(model.elevation, "high");
          appliedResult = { start: { x: start.xMilliInches,
            y: start.yMilliInches },
          routeSource: "shared_base_clearance_diagnostic_then_official_rules",
          routePointCount: route.proposedPath.length,
          gatePoint: route.gatePoint, landing: route.landingPoint,
          planHash: opened.pending.choices[0].planHash,
          accessPointUses: certified.result.accessPointUses,
          appliedTo: { xInches: model.xInches, yInches: model.yInches,
            elevation: model.elevation } };
        } catch (error) {
          attempts.push({ routeSource: "shared_base_clearance_diagnostic",
            fullError: String(error?.message || error) });
        }
      }
    }
    for (const start of appliedResult ? [] : selectedStarts) {
      const climberState = structuredClone(state);
      const climberModel = climberState.pieces[0].models[0];
      climberModel.xInches = start.x / 1000;
      climberModel.yInches = start.y / 1000;
      for (const angleDeg of DAYBREAK_ONLY
        ? [0, 25, -25] : [0, 25, -25, 50, -50, 75, -75]) {
      const rad = angleDeg * Math.PI / 180;
      const unit = { x: (base.x * Math.cos(rad) - base.y * Math.sin(rad))
          / baseLen,
        y: (base.x * Math.sin(rad) + base.y * Math.cos(rad)) / baseLen };
      for (const depthMilli of DAYBREAK_ONLY
        ? [6000, 5500, 5000, 4500, 3000]
        : [750, 1000, 1500, 2000, 3000, 4500]) {
        const landing = { x: Math.round(apCenter.x + unit.x * depthMilli),
          y: Math.round(apCenter.y + unit.y * depthMilli) };
        const climbPath = [P(start.x, start.y, "ground"),
          P(approachLast.x, approachLast.y, "ground"),
          P(apCenter.x, apCenter.y, "high"),
          P(landing.x, landing.y, "high")];
        const plan = movePlan(climber, `${target.slug}-ramp-repair`,
          climbPath, [{ segmentIndex: climbPath.length - 3,
            accessPointId: gate.accessPointId }]);
        let certified = null;
        try {
          certified = certifyOfficialSpecialTerrainPlanV1({ state: climberState,
            actor: climberState.pieces[0],
            procedureKind: "special_terrain_movement_check",
            plan, dataBundle: terrainBundle });
        } catch (error) {
          attempts.push({ start: { x: start.x, y: start.y }, angleDeg,
            depthMilliInches: depthMilli,
            code: String(error?.message || error).split(":").slice(0, 2)
              .join(":"),
            ...((DAYBREAK_V5_CANDIDATE || DAYBREAK_V6_CANDIDATE
              || DAYBREAK_V7_CANDIDATE)
              ? { fullError: String(error?.message || error) } : {}) });
          continue;
        }
        assert.ok(certified.result.accessPointUses.some((entry) => (
          entry.accessPointId === gate.accessPointId)),
          "climb uses the target access point");
        // Real executor closed loop on the same state.
        const opened = openOfficialSpecialTerrainRulesPendingV1(climberState, {
          procedureKind: "special_terrain_movement_check", sideKey: "player1",
          actorUnitId: "p1-climber", candidatePlansComplete: true,
          rulesDenominatorComplete: true, candidatePlans: [plan] });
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
        appliedResult = { start: { x: start.x, y: start.y }, angleDeg,
          depthMilliInches: depthMilli,
          planHash: opened.pending.choices[0].planHash,
          accessPointUses: certified.result.accessPointUses,
          appliedTo: { xInches: model.xInches, yInches: model.yInches,
            elevation: model.elevation } };
        break;
      }
      }
      if (appliedResult) break;
    }
    const result = { slug: target.slug, accessPointId: target.accessPointId,
      firstRunCode: target.firstRunCode,
      bindingHash: binding.bindingHash,
      overlayHash: overlay.receipt.overlayHash,
      status: appliedResult ? "applied" : "failed",
      attempts: appliedResult ? attempts : attempts,
      ...(appliedResult || {}) };
    results.push(result);
    if (!appliedResult) {
      console.log(`FAIL-DETAIL ${target.slug}`, JSON.stringify(attempts, null, 1));
      if (DAYBREAK_ONLY) {
        await writeFile(path.join(BUILD_ROOT,
          `${target.slug}-${target.accessPointId.replaceAll(":", "-")}-bounded-failure.json`),
        JSON.stringify({ target, selectedStarts, attempts,
          conclusion: "bounded witness set failed; no global impossibility inferred" },
        null, 2));
      }
    }
    assert.ok(appliedResult, DAYBREAK_ONLY
      ? `${target.slug}: bounded ramp witness set failed; global legality unknown`
      : `${target.slug}: no legal ramp climb found — genuine rules/map defect, see attempts`);
    await check(`ramp-${target.slug}-ground-to-high-applied`, async () => ({
      planHash: appliedResult.planHash.slice(0, 16),
      landing: appliedResult.appliedTo,
      angleDeg: appliedResult.angleDeg,
      depthMilliInches: appliedResult.depthMilliInches,
      failedAttemptsBeforeSuccess: attempts.length,
    }));
  }

  const report = {
    gate: DAYBREAK_V7_CANDIDATE
      ? "ticket-24-slice-254r8-16-daybreak-v7-local-ramp-apply"
      : DAYBREAK_V6_CANDIDATE
      ? "ticket-24-slice-254r8-16-daybreak-v6-local-ramp-apply"
      : DAYBREAK_V5_CANDIDATE
      ? "ticket-24-slice-254r8-16-daybreak-v5-exact-ramp-apply"
      : DAYBREAK_V4_CANDIDATE
      ? "ticket-24-slice-254r8-16-daybreak-v4-candidate-ramp-apply"
      : DAYBREAK_ONLY ? "ticket-24-slice-254r8-16-daybreak-ramp-apply"
      : "ticket-24-slice-254r8-11-ramp-probe-repair",
    generatedAt: DAYBREAK_V7_CANDIDATE || DAYBREAK_V6_CANDIDATE
      || DAYBREAK_V5_CANDIDATE ? "2026-10-01"
      : DAYBREAK_ONLY ? "2026-09-28" : "2026-09-26",
    note: DAYBREAK_V7_CANDIDATE
      ? "Unregistered Daybreak v7 art-bound clearance apron, local-corridor overlay; bounded Rules kernel and executor witness only, not complete map or Room acceptance."
      : DAYBREAK_V6_CANDIDATE
      ? "Unregistered Daybreak v6 art-aligned ramp mouth, local-corridor overlay; bounded Rules kernel and executor witness only, not complete map or Room acceptance."
      : DAYBREAK_V5_CANDIDATE
      ? "Unregistered Daybreak v5, exact-cell gate overlay; bounded Rules kernel and executor witnesses only, not complete map or Room ramp acceptance."
      : DAYBREAK_V4_CANDIDATE
      ? "Unregistered Daybreak v4 candidate; exact southeast-ramp Rules Apply only. No map promotion or historical Room mutation."
      : DAYBREAK_ONLY
      ? "Two registered Daybreak v3 ramps, real terrain kernel and executor Apply on the exact semantic overlay board; Standard Room freeze verified separately."
      : "Focused repair for the two retained ramp-probe failures of the "
        + "9-map run; real kernels + real executor Apply on the actual overlay "
        + "board layers; no factory reboot (room-level evidence retained from "
        + "the 11/11 acceptance report).",
    checks, checkCount: checks.length, results,
    providerCalls: 0, trainingTruth: false,
  };
  report.reportHash = createHash("sha256")
    .update(JSON.stringify({ ...report, reportHash: undefined })).digest("hex");
  await writeFile(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`\nPASS ${checks.length}/${checks.length}`);
  console.log(`report: ${path.relative(ROOT, REPORT_PATH)}`);
  console.log(`reportHash ${report.reportHash}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
