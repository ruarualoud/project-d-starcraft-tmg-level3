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
import { certifyOfficialSpecialTerrainPlanV1 } from
  "../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs";
import { openOfficialSpecialTerrainRulesPendingV1,
  enumerateOfficialSpecialTerrainRulesV1,
  instantiateOfficialSpecialTerrainRulesV1,
  applyOfficialSpecialTerrainRulesV1 } from
  "../packages/rule-atoms/official-special-terrain-rules-executor-v1.mjs";
import { createOfficialMarineChargeFixtureV2 } from
  "./support/official-marine-charge-fixture-v2.mjs";
import { createOfficialTerrainLosDataBundleV1 } from
  "../packages/source-data/official-terrain-los-data-bundle-v1.mjs";
import { R8_MAP_ACCEPTANCE_STATUS_V1 } from
  "../content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUILD_ROOT = path.join(ROOT,
  "build/ticket-24-slice-254r8-11-ramp-probe-repair-v1");
const REPORT_PATH = path.join(BUILD_ROOT, "ramp-probe-repair-report.json");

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
  const fixture = await createOfficialMarineChargeFixtureV2({ root: ROOT,
    runtimeHash: "0".repeat(64) });
  const terrainBundle = createOfficialTerrainLosDataBundleV1({
    dataset: fixture.dataset });
  const results = [];
  for (const target of TARGETS) {
    const registryEntry = R8_MAP_ACCEPTANCE_STATUS_V1[target.slug];
    const module_ = await import(path.join(ROOT, target.moduleRel));
    const constName = Object.keys(module_).find((key) => (
      /_SEMANTIC_GEOMETRY_V\d+$/u.test(key)));
    const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
      module_[constName]);
    assert.equal(binding.bindingHash, registryEntry.bindingHash,
      `${target.slug}: binding pinned to registry`);
    const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
      binding });
    const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding,
      geometry });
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
    for (const dy of [0, 500, -500, 1000, -1000]) {
      for (const dx of [0, 500, -500, 1000, -1000]) {
        const candidate = { x: approach[0].x + dx, y: approach[0].y + dy };
        const clearance = startClearance(candidate.x, candidate.y);
        if (clearance >= 700 && candidate.x >= 1000
          && candidate.x <= 53000 && candidate.y >= 1000
          && candidate.y <= 35000) {
          startCandidates.push({ ...candidate, clearance });
        }
      }
    }
    startCandidates.sort((left, right) => right.clearance - left.clearance
      || left.x - right.x || left.y - right.y);
    const attempts = [];
    let appliedResult = null;
    const approachLast = approach[approach.length - 1];
    for (const start of startCandidates) {
      const climberState = structuredClone(state);
      const climberModel = climberState.pieces[0].models[0];
      climberModel.xInches = start.x / 1000;
      climberModel.yInches = start.y / 1000;
      for (const angleDeg of [0, 25, -25, 50, -50, 75, -75]) {
      const rad = angleDeg * Math.PI / 180;
      const unit = { x: (base.x * Math.cos(rad) - base.y * Math.sin(rad))
          / baseLen,
        y: (base.x * Math.sin(rad) + base.y * Math.cos(rad)) / baseLen };
      for (const depthMilli of [750, 1000, 1500, 2000, 3000, 4500]) {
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
              .join(":") });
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
    }
    assert.ok(appliedResult, `${target.slug}: no legal ramp climb found — `
      + "genuine rules/map defect, see attempts");
    await check(`ramp-${target.slug}-ground-to-high-applied`, async () => ({
      planHash: appliedResult.planHash.slice(0, 16),
      landing: appliedResult.appliedTo,
      angleDeg: appliedResult.angleDeg,
      depthMilliInches: appliedResult.depthMilliInches,
      failedAttemptsBeforeSuccess: attempts.length,
    }));
  }

  const report = {
    gate: "ticket-24-slice-254r8-11-ramp-probe-repair",
    generatedAt: "2026-09-26",
    note: "Focused repair for the two retained ramp-probe failures of the "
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
