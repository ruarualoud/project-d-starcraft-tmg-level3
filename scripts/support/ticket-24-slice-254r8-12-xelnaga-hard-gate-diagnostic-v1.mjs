#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-12 — Xel'naga Caverns hard-gate diagnostic under
 * the CORRECTED acceptance contract (user ruling 2026-09-26).
 *
 * Contract correction: the legacy "all five current chassis enter both
 * sides" entry matrix (circumscribed-circle / turn-in-place witnesses) is a
 * per-chassis DIAGNOSTIC, not a map acceptance hard gate. The real hard
 * gates are:
 *   1. Rules Size 4.6 passage for the SELECTED roster's real bases
 *      (Skirmish-500 formal roster: Marine / Zergling / Kerrigan — the
 *      chassis set is read from a real booted roster room, not assumed);
 *   2. those bases' legal entry on BOTH official CHAR PLAINS entry edges
 *      and legal access to every official mission marker (zero coordinate
 *      migration, no impassable overlap);
 *   3. fairness: 0 asymmetric access hard failures.
 * The user explicitly does NOT require universal connectivity for every
 * chassis, and has STOPPED the SE-shoreline water-recession branch after
 * three non-converging rounds: no further map edits for the diagnostic
 * metric. This diagnostic records the five-base matrix honestly (Medium),
 * verifies the real hard gates on the registered art-true v2 binding, and
 * preserves the old contract's fail-closed code as evidence.
 *
 * 0 Provider calls, no network, no credentials, trainingTruth false.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  snapSemanticMapPreviewCoordinateV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import { createOfficialSkirmish500RoomInitialStateAuthorityV1 } from
  "../../packages/product-composition/official-skirmish-500-room-factory-v1.mjs";
import { createOfficialMissionDeploymentDraftDataBundleV1 } from
  "../../packages/source-data/official-mission-deployment-draft-data-bundle-v1.mjs";
import { createOfficialDeploymentGeometryDataBundleV1 } from
  "../../packages/source-data/official-deployment-geometry-data-bundle-v1.mjs";
import { completeOfficialRoomDraftV1 } from
  "../../packages/product-composition/official-standard-room-factory-v1.mjs";
import { createOfficialDeploymentGeometryBindingV1 } from
  "../../packages/rule-atoms/official-deployment-geometry-rules-kernel-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  semanticReachabilityTerrainViewV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { auditOfficialCompetitiveMapSpatialReachabilityV1 } from
  "../../packages/product-composition/official-competitive-map-spatial-reachability-v1.mjs";
import { evaluateBaseAwareTopology } from
  "./ticket-24-slice-254r8-2-base-topology-v1.mjs";
import { repoRoot } from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./official-development-tranche-source-lock-fixture-v1.mjs";
import { R8_MAP_ACCEPTANCE_STATUS_V1 } from
  "../../content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs";

const ROOT = repoRoot();
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slice-254r8-12-xelnaga-hard-gate-diagnostic-v1");
const CONTENT_DIR = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-maps");
const REGISTERED_HASH = R8_MAP_ACCEPTANCE_STATUS_V1["xelnaga-caverns"]
  .bindingHash;

// Map an audit base profile to the roster chassis it covers: exact mm match
// on width (round bases). The roster chassis set is measured from a real
// booted roster room below.
function rosterBaseIds(bootedState) {
  const ids = new Set();
  for (const piece of bootedState.pieces || []) {
    const widthMm = Number(piece.baseWidthMm ?? piece.baseMm ?? 32);
    const depthMm = Number(piece.baseDepthMm ?? piece.baseMm ?? widthMm);
    if (Math.abs(widthMm - depthMm) < 0.01) {
      ids.add(`round_${Math.round(widthMm)}mm`);
    } else {
      ids.add(`rectangle_${Math.round(widthMm)}x${Math.round(depthMm)}mm`);
    }
  }
  return [...ids].sort();
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const report = {
    schema: "starcraft_tmg_ticket_24_r8_12_xelnaga_hard_gate_diagnostic_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0,
    contractCorrection: "user ruling 2026-09-26: the five-chassis "
      + "circumscribed-circle / turn-in-place entry matrix is diagnostic "
      + "(Medium), not a map hard gate; hard gates are Size 4.6 passage for "
      + "the selected roster's real bases, their legal entry + mission "
      + "marker access, and fairness; universal chassis connectivity is "
      + "explicitly not required; SE-shoreline map-edit branch stopped "
      + "after three non-converging rounds",
  };

  const v2Module = await import(path.join(CONTENT_DIR,
    "xelnaga-caverns-semantic-geometry-v2.mjs"));
  const v2 = v2Module.XELNAGA_CAVERNS_SEMANTIC_GEOMETRY_V2;
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(v2);
  if (binding.bindingHash !== REGISTERED_HASH) {
    throw new Error(`v2 binding drifted from registry: ${binding.bindingHash}`);
  }
  report.bindingHashV2 = binding.bindingHash;
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
    binding });
  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1({});
  const adapter = catalogue.adapters.find((entry) => (
    entry.seedId === binding.seedId));
  const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({
    root: ROOT });

  // ── 0. old contract: real factory boot fails closed on the diagnostic ──
  try {
    createOfficialSkirmish500RoomInitialStateAuthorityV1({
      dataset: source.dataset, snapshot: source.snapshot,
      mapConfiguration: { seedId: binding.seedId,
        semanticTerrain: { binding: v2, bindingHash: binding.bindingHash } },
      roomId: "ticket24-r8-12-xelnaga-v2-diagnostic" });
    report.oldContractBoot = { ok: true };
  } catch (error) {
    report.oldContractBoot = { ok: false,
      code: String(error?.message || error).split(":")[0],
      note: "fail-closed on everyBaseEntersBothSides — the legacy "
        + "five-chassis entry matrix the 2026-09-26 contract correction "
        + "downgrades to a diagnostic" };
  }

  // ── 1. room-freeze-equivalent official_task_geometry audit on v2 ───────
  const draftBundle = createOfficialMissionDeploymentDraftDataBundleV1({
    dataset: source.dataset });
  const draft = completeOfficialRoomDraftV1(draftBundle,
    "faction_cards:mission_hold_position__skirmish_",
    "faction_cards:a7Ax3InF4uueg3gZ308P", "Skirmish");
  const geometryBundle = createOfficialDeploymentGeometryDataBundleV1({
    dataset: source.dataset, missionDeploymentDraftDataBundle: draftBundle });
  const geometryBinding = createOfficialDeploymentGeometryBindingV1({
    deploymentGeometryDataBundle: geometryBundle,
    missionDeploymentDraftDataBundle: draftBundle,
    missionDeploymentDraftState: draft });
  const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding,
    geometry });
  const markers = geometryBinding.markerTargets || [];
  const elevationPortals = overlay.gateIndex.map((gate) => ({
    portalId: gate.accessPointId, regionId: gate.regionId,
    groundCoordinate: gate.groundApproachPath[0],
    highCoordinate: {
      x: (gate.gateFootprint.xMin + gate.gateFootprint.xMax) / 2,
      y: (gate.gateFootprint.yMin + gate.gateFootprint.yMax) / 2 },
    widthInches: Math.min(gate.gateFootprint.xMax - gate.gateFootprint.xMin,
      gate.gateFootprint.yMax - gate.gateFootprint.yMin) }));
  const terrainView = semanticReachabilityTerrainViewV1(geometry, markers,
    Math.max(...adapter.baseProfiles.map((profile) => {
      const widthMm = Number(profile.widthMm);
      const depthMm = Number(profile.depthMm ?? profile.widthMm);
      return (profile.shape === "round" ? Math.max(widthMm, depthMm)
        : Math.hypot(widthMm, depthMm)) / 25.4;
    })));
  const quarterProbes = [["south_west", 9, 9], ["south_east", 27, 9],
    ["north_west", 9, 27], ["north_east", 27, 27]].map(([quarter, x, y]) => ({
    targetId: `mission-quarter-${quarter}`, targetKind: "mission_quarter",
    coordinate: snapSemanticMapPreviewCoordinateV1(geometry, { x, y },
      { openRadiusInches: 0 }).coordinate, accessDistanceInches: 3 }));
  const audit = auditOfficialCompetitiveMapSpatialReachabilityV1({
    seedId: binding.seedId, auditAuthority: "official_task_geometry",
    battlefield: geometryBinding.battlefield,
    terrainPieces: terrainView.pieces, elevationPortals,
    baseProfiles: adapter.baseProfiles,
    entryEdgesBySide: geometryBinding.entryEdgesByPlayer,
    missionMarkers: markers, areaTargets: quarterProbes });

  // Full five-chassis matrix (diagnostic, honestly reported, Medium).
  report.chassisMatrixDiagnostic = audit.baseProfileAudits.map((entry) => ({
    baseId: entry.baseId,
    allSidesCanEnter: entry.allSidesCanEnter,
    opposingSidesConnected: entry.opposingSidesConnected,
    allRequiredTargetsReachable: entry.allRequiredTargetsReachable,
    entryWitnessesBySide: Object.fromEntries(entry.sideAudits.map((side) => [
      side.sideId, side.legalEntryWitnessCount])),
    diagnosticLevel: entry.allSidesCanEnter ? "info" : "medium",
  }));

  // ── 2. selected-roster chassis, measured from a real booted room ───────
  const rosterProbe = createOfficialSkirmish500RoomInitialStateAuthorityV1({
    dataset: source.dataset, snapshot: source.snapshot,
    roomId: "ticket24-r8-12-xelnaga-roster-probe" });
  const rosterBases = rosterBaseIds(rosterProbe.state);
  report.selectedRoster = {
    source: "STARCRAFT_TMG_FORMAL_500_ROSTER_RECIPES_V1 booted room pieces",
    chassisBaseIds: rosterBases,
  };
  const unknown = rosterBases.filter((baseId) => (
    !audit.baseProfileAudits.some((entry) => entry.baseId === baseId)));
  if (unknown.length > 0) {
    throw new Error(`roster chassis outside the audit denominator: ${unknown}`);
  }

  // ── 3. corrected hard gates ────────────────────────────────────────────
  const hardGates = [];
  // 3a. Every official mission marker reachable from both sides by every
  // selected-roster chassis (Size 4.6 passage + legal placement access).
  for (const baseId of rosterBases) {
    const base = audit.baseProfileAudits.find((entry) => (
      entry.baseId === baseId));
    const markerTargets = base.sideAudits.map((side) => ({
      sideId: side.sideId,
      legalEntryWitnessCount: side.legalEntryWitnessCount,
      markers: side.targetAudits.filter((target) => (
        target.targetKind === "mission_marker" || String(target.targetId)
          .includes("marker"))).map((target) => ({
        targetId: target.targetId, reachable: target.reachable })),
    }));
    const entryOk = base.allSidesCanEnter;
    const markersOk = base.allRequiredTargetsReachable;
    hardGates.push({ gate: `roster_chassis_${baseId}_entry_and_markers`,
      hard: true, passed: entryOk && markersOk, detail: markerTargets });
  }
  // 3b. Markers sit on legal ground (cell-level: no impassable overlap).
  const impassableCells = geometry.regions.filter((region) => (
    region.rulesClassification.terrainKind === "impassable"
  )).flatMap((region) => region.footprintCells);
  const markerCells = markers.map((marker) => {
    const xMilli = Math.round(marker.coordinate.x * 1000);
    const yMilli = Math.round(marker.coordinate.y * 1000);
    return { targetId: marker.targetId,
      onImpassable: impassableCells.some((cell) => (
        xMilli >= cell.minXMilliInches && xMilli <= cell.maxXMilliInches
          && yMilli >= cell.minYMilliInches
          && yMilli <= cell.maxYMilliInches)) };
  });
  hardGates.push({ gate: "mission_markers_not_on_impassable", hard: true,
    passed: markerCells.every((entry) => !entry.onImpassable),
    detail: markerCells });
  // 3c. Fairness: 0 asymmetric access hard failures (same evaluator the
  // acceptance registry pins; xelnaga v2 registered with hardFails []).
  const snap = (centre, openRadiusInches = 0) =>
    snapSemanticMapPreviewCoordinateV1(geometry, centre,
      { openRadiusInches }).coordinate;
  const anchors = Object.fromEntries(adapter.zones.filter((entry) => (
    entry.role === "deployment")).map((entry) => [entry.zoneId,
    snap(entry.centre, 1)]));
  const targets = adapter.zones.filter((entry) => (
    ["control", "contest"].includes(entry.role))).map((entry) => ({
    targetId: `topology-zone-${entry.zoneId}`,
    coordinate: snap(entry.centre), accessDistanceInches: 3 }));
  const topology = evaluateBaseAwareTopology(geometry, { anchors, targets });
  const fair = topology.fairnessSignature;
  hardGates.push({ gate: "fairness_zero_asymmetric_hard_failures", hard: true,
    passed: fair.asymmetricAccessHardFailures.length === 0,
    detail: { hardFails: fair.asymmetricAccessHardFailures,
      advisoryOut: Object.entries(fair.advisoryEvaluation)
        .filter(([, ok]) => !ok).map(([key]) => key),
      entryCapacityRatio: fair.entryCapacityRatio } });
  // 3d. Symmetric map-level floors kept as hard gates (both corrected
  // contract legs): every required target reachable by at least one current
  // base, and opposing sides connected by at least one current base.
  hardGates.push({ gate: "targets_reachable_by_at_least_one_current_base",
    hard: true,
    passed: audit.everyRequiredTargetReachableByAtLeastOneCurrentBase === true });
  hardGates.push({ gate: "opposing_sides_connected_by_at_least_one_base",
    hard: true,
    passed: audit.baseProfileAudits.some((entry) => (
      entry.opposingSidesConnected)) });
  // 3e. Each side enterable by at least one current base (no sealed side).
  const sideIds = audit.sideIds;
  hardGates.push({ gate: "every_side_enterable_by_at_least_one_base",
    hard: true,
    passed: sideIds.every((sideId) => audit.baseProfileAudits.some((base) => (
      base.sideAudits.find((side) => side.sideId === sideId)
        ?.legalEntryWitnessCount > 0))),
    detail: Object.fromEntries(sideIds.map((sideId) => [sideId,
      audit.baseProfileAudits.filter((base) => (
        base.sideAudits.find((side) => side.sideId === sideId)
          ?.legalEntryWitnessCount > 0)).map((base) => base.baseId)])) });

  report.hardGates = hardGates;
  const failedHard = hardGates.filter((gate) => !gate.passed);
  report.verdict = failedHard.length === 0
    ? "no_real_hard_failure_under_corrected_contract"
    : "REAL_HARD_FAILURE";
  report.failedHardGates = failedHard.map((gate) => gate.gate);
  report.matrixLevel = failedHard.length === 0 ? "medium_diagnostic" : "high";
  writeFileSync(path.join(OUT_DIR, "diagnostic.json"),
    JSON.stringify(report, null, 2));

  console.log("old contract boot:", JSON.stringify(report.oldContractBoot));
  for (const entry of report.chassisMatrixDiagnostic) {
    console.log(`chassis ${entry.baseId}: enter=${entry.allSidesCanEnter} `
      + `connected=${entry.opposingSidesConnected} `
      + `targets=${entry.allRequiredTargetsReachable} `
      + `witnesses=${JSON.stringify(entry.entryWitnessesBySide)}`);
  }
  console.log("roster chassis:", rosterBases.join(","));
  for (const gate of hardGates) {
    console.log(`${gate.passed ? "ok" : "FAIL"} - ${gate.gate}`);
  }
  console.log("verdict:", report.verdict, "| matrix:", report.matrixLevel);
  console.log("evidence:", path.relative(ROOT, OUT_DIR));
  if (failedHard.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
