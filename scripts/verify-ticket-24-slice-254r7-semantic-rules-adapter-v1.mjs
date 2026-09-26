#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R7 — semantic Rules adapter acceptance gate.
 *
 * Proves, with deterministic adapter-level spatial queries over the compiled
 * milli-inch cell geometry (the official terrain/LOS kernel defers the
 * "grass"/"impassable"/"ramp" kinds, so the integration seam owns this
 * contract until kernel integration):
 *
 *   A. Lost Temple REAL acceptance: semantic water, walls, high ground and
 *      grass actually change legal movement, line of sight and terrain
 *      effects — each with a negative control proving the semantic terrain
 *      (not the query harness) drives the outcome;
 *   B. all twenty official classic maps certify independently: binding
 *      verification, class separation, adapter compile, access topology and
 *      the official spatial reachability audit (mission zone targets +
 *      opposing entry connectivity) across the five current base profiles
 *      (chassis passability), with per-map certificate hashes;
 *   C. distinctness: no two maps share geometry — the nineteen new bindings
 *      are independent data, not one template.
 *
 * Writes a git-ignored machine-readable report to
 * build/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1/rules-adapter-report.json.
 * No Provider call, no credential read, no Room mutation, no runtime pixel
 * inference.
 */

import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createOfficialCompetitiveMapSeedCatalogueV1 } from
  "../packages/product-composition/official-competitive-map-seed-catalogue-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import {
  auditSemanticGeometryClassSeparationV1,
  createOfficialCompetitiveMapSemanticGeometryBindingV1,
  createOfficialCompetitiveMapSemanticGeometryCatalogueV1,
  verifyOfficialCompetitiveMapSemanticGeometryBindingV1,
} from "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import {
  certifyOfficialCompetitiveMapSemanticTerrainV1,
  compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  evaluateSemanticMapLineOfSightV1,
  evaluateSemanticMapMovementLegalityV1,
  getOfficialCompetitiveMapSemanticBindingForSeedV1,
  querySemanticMapTerrainEffectV1,
  snapSemanticMapPreviewCoordinateV1,
  verifyOfficialCompetitiveMapSemanticTerrainCertificateV1,
  verifySemanticMapSpatialQueryResultV1,
} from "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { verifyOfficialCompetitiveMapSpatialReachabilityV1 } from
  "../packages/product-composition/official-competitive-map-spatial-reachability-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPORT_PATH = path.join(ROOT,
  "build/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1/rules-adapter-report.json");

const checks = [];
function check(id, fn) {
  const detail = fn();
  checks.push({ id, passed: true, ...(detail !== undefined ? { detail } : {}) });
  console.log(`ok ${checks.length} - ${id}`);
  return detail;
}

// ── Geometry helpers (inches) ─────────────────────────────────────────────

function regionById(geometry, regionId) {
  const region = geometry.regions.find((entry) => entry.regionId === regionId);
  assert.ok(region, `region ${regionId} present`);
  return region;
}
function cellCenterInches(cell) {
  return { x: (cell.minXMilliInches + cell.maxXMilliInches) / 2000,
    y: (cell.minYMilliInches + cell.maxYMilliInches) / 2000 };
}
function regionCellCenter(geometry, regionId) {
  return cellCenterInches(regionById(geometry, regionId).footprintCells[0]);
}
function cellsBlockedForStanding(geometry) {
  return geometry.regions.filter((region) => (
    region.rulesClassification.terrainKind === "impassable"
      || region.rulesClassification.standableHorizontalSurface
  )).flatMap((region) => region.footprintCells);
}
function isOpenGround(geometry, x, y) {
  const mx = Math.round(x * 1000);
  const my = Math.round(y * 1000);
  return !cellsBlockedForStanding(geometry).some((cell) => (
    mx >= cell.minXMilliInches && mx <= cell.maxXMilliInches
      && my >= cell.minYMilliInches && my <= cell.maxYMilliInches));
}
// Deterministic spiral search for an open-ground point near (x, y).
function openGroundNear(geometry, x, y) {
  for (let step = 0; step < 40; step += 1) {
    for (const [dx, dy] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5],
      [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5]]) {
      const cx = x + dx * step;
      const cy = y + dy * step;
      if (cx >= 0.5 && cy >= 0.5
        && cx <= geometry.battlefield.widthInches - 0.5
        && cy <= geometry.battlefield.heightInches - 0.5
        && isOpenGround(geometry, cx, cy)) {
        return { x: Number(cx.toFixed(3)), y: Number(cy.toFixed(3)) };
      }
    }
  }
  assert.fail(`no open ground near ${x},${y}`);
}
function segmentCrossesRegion(geometry, a, b, regionId) {
  const am = { xMilliInches: Math.round(a.x * 1000), yMilliInches: Math.round(a.y * 1000) };
  const bm = { xMilliInches: Math.round(b.x * 1000), yMilliInches: Math.round(b.y * 1000) };
  const dx = bm.xMilliInches - am.xMilliInches;
  const dy = bm.yMilliInches - am.yMilliInches;
  return regionById(geometry, regionId).footprintCells.some((rect) => {
    let minimum = 0; let maximum = 1;
    for (const [direction, offset] of [
      [-dx, am.xMilliInches - rect.minXMilliInches],
      [dx, rect.maxXMilliInches - am.xMilliInches],
      [-dy, am.yMilliInches - rect.minYMilliInches],
      [dy, rect.maxYMilliInches - am.yMilliInches],
    ]) {
      if (direction === 0) { if (offset < 0) return false; continue; }
      const ratio = offset / direction;
      if (direction < 0) minimum = Math.max(minimum, ratio);
      else maximum = Math.min(maximum, ratio);
      if (minimum > maximum) return false;
    }
    return maximum >= 0 && minimum <= 1;
  });
}
function pointInsideRegion(geometry, point, regionId) {
  const mx = Math.round(point.x * 1000);
  const my = Math.round(point.y * 1000);
  return regionById(geometry, regionId).footprintCells.some((cell) => (
    mx >= cell.minXMilliInches && mx <= cell.maxXMilliInches
      && my >= cell.minYMilliInches && my <= cell.maxYMilliInches));
}
// Pair of open-ground points on opposite sides of a region along candidate axes.
function flankPair(geometry, regionId, distanceInches = 3, outsideRegion = false) {
  const cells = regionById(geometry, regionId).footprintCells;
  const cx = cells.reduce((sum, cell) => sum
    + (cell.minXMilliInches + cell.maxXMilliInches) / 2, 0) / cells.length / 1000;
  const cy = cells.reduce((sum, cell) => sum
    + (cell.minYMilliInches + cell.maxYMilliInches) / 2, 0) / cells.length / 1000;
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    for (const distance of [distanceInches, distanceInches + 1,
      distanceInches + 2, distanceInches + 3]) {
      const a = openGroundNear(geometry, cx - dx * distance, cy - dy * distance);
      const b = openGroundNear(geometry, cx + dx * distance, cy + dy * distance);
      if (outsideRegion && (pointInsideRegion(geometry, a, regionId)
        || pointInsideRegion(geometry, b, regionId))) continue;
      if (segmentCrossesRegion(geometry, a, b, regionId)) return { a, b };
    }
  }
  assert.fail(`no flank pair for ${regionId}`);
}

// ══ Part A — Lost Temple real acceptance ══════════════════════════════════

const lostTempleBinding = getOfficialCompetitiveMapSemanticBindingForSeedV1(
  "sc1_lost_temple_v1");
const lt = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
  binding: lostTempleBinding });
const ltQueries = [];

function ltQuery(result) {
  assert.equal(verifySemanticMapSpatialQueryResultV1(result), true);
  ltQueries.push({ queryKind: result.queryKind, queryHash: result.queryHash });
  return result;
}

// A1: semantic WATER blocks legal movement across the south lake.
const waterFlank = flankPair(lt, "south_lake_system", 4);
const waterMove = ltQuery(evaluateSemanticMapMovementLegalityV1(lt, {
  path: [waterFlank.a, waterFlank.b] }));
check("A1_water_blocks_movement_path", () => {
  assert.equal(waterMove.legal, false);
  assert.ok(waterMove.violations.some((entry) => (
    entry.code === "path_crosses_impassable_terrain"
      && entry.semanticClass === "impassable_water"
      && entry.regionId === "south_lake_system")));
  return { violations: waterMove.violations.slice(0, 3) };
});

// A2 (negative control): the same path is legal once the water regions are
// removed from the BINDING — the terrain, not the harness, decides.
const rawWithoutWater = { ...structuredClone(lostTempleBinding),
  schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
  regions: structuredClone(lostTempleBinding.regions).filter((entry) => (
    entry.semanticClass !== "impassable_water")) };
const ltNoWater = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
  binding: createOfficialCompetitiveMapSemanticGeometryBindingV1(
    rawWithoutWater) });
const waterMoveControl = ltQuery(evaluateSemanticMapMovementLegalityV1(
  ltNoWater, { path: [waterFlank.a, waterFlank.b] }));
check("A2_negative_control_without_water_path_legal", () => {
  assert.equal(waterMoveControl.legal, true);
  assert.equal(waterMoveControl.violations.length, 0);
});

// A3: endpoint placement inside the lake is illegal.
const lakeCenter = regionCellCenter(lt, "south_lake_system");
const lakeEdge = openGroundNear(lt, lakeCenter.x - 6, lakeCenter.y);
const endpointMove = ltQuery(evaluateSemanticMapMovementLegalityV1(lt, {
  path: [lakeEdge, lakeCenter] }));
check("A3_water_endpoint_placement_blocked", () => {
  assert.equal(endpointMove.legal, false);
  assert.ok(endpointMove.violations.some((entry) => (
    entry.code === "endpoint_overlaps_impassable_terrain"
      && entry.regionId === "south_lake_system")));
  const effect = querySemanticMapTerrainEffectV1(lt, lakeCenter);
  assert.equal(effect.movementBlocked, true);
  assert.equal(effect.placementBlocked, true);
});

// A4: WATER never blocks sight — the same lake line stays visible. Movement
// and LOS are independent semantics of one authored region.
const waterLos = ltQuery(evaluateSemanticMapLineOfSightV1(lt, {
  attacker: waterFlank.a, target: waterFlank.b }));
check("A4_water_never_blocks_line_of_sight", () => {
  assert.equal(waterLos.visible, true);
  const assessment = waterLos.assessments.find((entry) => (
    entry.regionId === "south_lake_system"));
  assert.ok(assessment);
  assert.equal(assessment.blocksLineOfSight, false);
});

// A5: temple WALLS (impassable_structure) block sight across them.
const wallFlank = flankPair(lt, "wall_northwest", 2.5);
const wallLos = ltQuery(evaluateSemanticMapLineOfSightV1(lt, {
  attacker: wallFlank.a, target: wallFlank.b }));
check("A5_temple_wall_blocks_line_of_sight", () => {
  assert.equal(wallLos.visible, false);
  assert.ok(wallLos.blockingRegionIds.includes("wall_northwest"));
  const assessment = wallLos.assessments.find((entry) => (
    entry.regionId === "wall_northwest"));
  assert.equal(assessment.reason, "solid_structure_blocks_sight");
  return { blockers: wallLos.blockingRegionIds };
});

// A6: walls also block movement.
const wallMove = ltQuery(evaluateSemanticMapMovementLegalityV1(lt, {
  path: [wallFlank.a, wallFlank.b] }));
check("A6_temple_wall_blocks_movement", () => {
  assert.equal(wallMove.legal, false);
  assert.ok(wallMove.violations.some((entry) => (
    entry.regionId === "wall_northwest"
      && entry.code === "path_crosses_impassable_terrain")));
});

// A7: HIGH GROUND rejects elevation crossing outside its declared ramps.
const plateauCenter = regionCellCenter(lt, "north_plateau");
const plateau = regionById(lt, "north_plateau");
let cliffEntry = null;
for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [1, -1], [-1, -1], [0, 1]]) {
  const candidate = openGroundNear(lt, plateauCenter.x + dx * 5,
    plateauCenter.y + dy * 5);
  const crossesAccess = (plateau.accessPoints || []).length > 0
    && evaluateSemanticMapMovementLegalityV1(lt, {
      path: [candidate, plateauCenter] }).violations.every((entry) => (
      entry.code !== "elevation_crossing_outside_declared_access_point"));
  if (!crossesAccess) { cliffEntry = candidate; break; }
}
const cliffMove = ltQuery(evaluateSemanticMapMovementLegalityV1(lt, {
  path: [cliffEntry, plateauCenter] }));
check("A7_high_ground_cliff_crossing_rejected", () => {
  assert.equal(cliffMove.legal, false);
  assert.ok(cliffMove.violations.some((entry) => (
    entry.code === "elevation_crossing_outside_declared_access_point"
      && entry.regionId === "north_plateau")));
});

// A8: the SAME plateau is legally enterable through its declared ramp access
// point; the endpoint reports the high elevation surface.
const rampAccess = plateau.accessPoints[0];
const rampWaypoint = {
  x: (rampAccess.footprint.minXMilliInches
    + rampAccess.footprint.maxXMilliInches) / 2000,
  y: (rampAccess.footprint.minYMilliInches
    + rampAccess.footprint.maxYMilliInches) / 2000,
};
const rampApproach = { x: rampAccess.groundApproachPath[0].x,
  y: rampAccess.groundApproachPath[0].y };
const rampMove = ltQuery(evaluateSemanticMapMovementLegalityV1(lt, {
  path: [rampApproach, rampWaypoint, plateauCenter] }));
check("A8_high_ground_entered_through_declared_ramp", () => {
  assert.equal(rampMove.legal, true);
  assert.equal(rampMove.endpointElevation, "high");
  assert.ok(rampMove.endpointRegions.some((entry) => (
    entry.regionId === "north_plateau")));
  return { accessPointId: rampAccess.accessPointId };
});

// A9: GRASS breaks sight across it but never blocks movement.
const grassFlank = flankPair(lt, "west_central_jungle", 3, true);
const grassLos = ltQuery(evaluateSemanticMapLineOfSightV1(lt, {
  attacker: grassFlank.a, target: grassFlank.b }));
const grassMove = ltQuery(evaluateSemanticMapMovementLegalityV1(lt, {
  path: [grassFlank.a, grassFlank.b] }));
check("A9_grass_breaks_sight_not_movement", () => {
  const assessment = grassLos.assessments.find((entry) => (
    entry.regionId === "west_central_jungle"));
  assert.ok(assessment);
  assert.equal(assessment.blocksLineOfSight, true);
  assert.equal(assessment.reason, "grass_breaks_sight_across_region");
  assert.equal(grassMove.legal, true);
  const inside = querySemanticMapTerrainEffectV1(lt,
    regionCellCenter(lt, "west_central_jungle"));
  assert.equal(inside.sightBroken, true);
  assert.equal(inside.movementBlocked, false);
});

// A10: a unit INSIDE the same grass region sees out (grass blocks only
// across-region sight).
const grassInsideLos = ltQuery(evaluateSemanticMapLineOfSightV1(lt, {
  attacker: regionCellCenter(lt, "west_central_jungle"),
  target: grassFlank.b }));
check("A10_grass_inside_observer_excluded", () => {
  const assessment = grassInsideLos.assessments.find((entry) => (
    entry.regionId === "west_central_jungle"));
  assert.ok(assessment);
  assert.equal(assessment.blocksLineOfSight, false);
});

// A11: the central temple mound blocks ground-to-ground sight across itself,
// but a unit SUPPORTED on the mound sees over its own surface.
const moundCenter = regionCellCenter(lt, "central_temple_mound");
const moundFlank = flankPair(lt, "central_temple_mound", 3);
const moundLos = ltQuery(evaluateSemanticMapLineOfSightV1(lt, {
  attacker: moundFlank.a, target: moundFlank.b }));
const moundSupportedLos = ltQuery(evaluateSemanticMapLineOfSightV1(lt, {
  attacker: { ...moundCenter, supportedRegionId: "central_temple_mound" },
  target: moundFlank.b }));
check("A11_high_ground_body_blocks_and_supported_surface_excluded", () => {
  const assessment = moundLos.assessments.find((entry) => (
    entry.regionId === "central_temple_mound"));
  assert.ok(assessment);
  assert.equal(assessment.blocksLineOfSight, true);
  assert.equal(assessment.reason,
    "high_ground_body_blocks_ground_to_ground_sight");
  const supported = moundSupportedLos.assessments.find((entry) => (
    entry.regionId === "central_temple_mound"));
  assert.equal(supported.blocksLineOfSight, false);
  const onTop = querySemanticMapTerrainEffectV1(lt, moundCenter);
  assert.equal(onTop.elevation, "high");
  assert.equal(onTop.standableSurface, true);
});

// ══ Part B — twenty maps: independent certification + chassis passability ══

const seedCatalogue = createOfficialCompetitiveMapSeedCatalogueV1();
const semanticCatalogue = createOfficialCompetitiveMapSemanticGeometryCatalogueV1(
  { seedCatalogue });
const adapterCatalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1();

check("B0_twenty_bindings_authored", () => {
  assert.equal(semanticCatalogue.counts.maps, 20);
  assert.equal(semanticCatalogue.counts.authored, 20);
  assert.equal(semanticCatalogue.counts.pending, 0);
});

const mapCertifications = [];
for (const adapter of adapterCatalogue.adapters) {
  const binding = getOfficialCompetitiveMapSemanticBindingForSeedV1(
    adapter.seedId, { seedCatalogue });
  assert.equal(verifyOfficialCompetitiveMapSemanticGeometryBindingV1(binding),
    true);
  const separation = auditSemanticGeometryClassSeparationV1(binding);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
    binding });
  const deploymentZones = adapter.zones.filter((entry) => (
    entry.role === "deployment"));
  // Zone centres are certification-harness probes, not official task
  // geometry: any centre that lands inside authored impassable/standable
  // cells is snapped to the nearest open ground through the adapter's own
  // documented derivation, and every adjustment is recorded.
  const probeAdjustments = [];
  const snapProbe = (zoneId, centre, openRadiusInches = 0) => {
    const snapped = snapSemanticMapPreviewCoordinateV1(geometry, centre,
      { openRadiusInches });
    if (snapped.adjusted) {
      probeAdjustments.push({ zoneId, requested: centre,
        coordinate: snapped.coordinate,
        adjustmentInches: snapped.adjustmentInches,
        openRadiusInches });
    }
    return snapped.coordinate;
  };
  const areaTargets = adapter.zones.filter((entry) => (
    ["control", "contest"].includes(entry.role))).map((entry) => ({
    targetId: `topology-zone-${entry.zoneId}`,
    targetKind: `topology_${entry.role}`,
    coordinate: snapProbe(entry.zoneId, entry.centre),
    accessDistanceInches: 3 }));
  const { certificate } = certifyOfficialCompetitiveMapSemanticTerrainV1({
    binding, semanticRulesGeometry: geometry,
    auditAuthority: "map_topology_preview",
    baseProfiles: adapter.baseProfiles,
    entryAnchorsBySide: Object.fromEntries(deploymentZones.map((entry) => [
      entry.zoneId, snapProbe(entry.zoneId, entry.centre, 1)])),
    areaTargets,
  });
  const audit = certificate.spatialReachabilityAudit;
  assert.equal(verifyOfficialCompetitiveMapSpatialReachabilityV1(audit), true);
  assert.equal(
    verifyOfficialCompetitiveMapSemanticTerrainCertificateV1(certificate),
    true);
  mapCertifications.push({
    seedId: adapter.seedId,
    displayName: binding.displayName,
    gameEra: binding.gameEra,
    bindingHash: binding.bindingHash,
    certificateHash: certificate.certificateHash,
    spatialReachabilityAuditHash: audit.auditHash,
    regionCount: binding.regions.length,
    byClass: binding.counts.byClass,
    cellRects: geometry.totals.cellRects,
    accessPoints: geometry.totals.accessPoints,
    classSeparationOverlapFree: separation.overlapFree,
    probeAdjustments,
    missionZoneTargetIds: audit.targetIds,
    previewCertificationPolicy: certificate.previewCertificationPolicy,
    baseProfileChassis: audit.baseProfileAudits.map((entry) => ({
      baseId: entry.baseId,
      allSidesCanEnter: entry.allSidesCanEnter,
      opposingSidesConnected: entry.opposingSidesConnected,
      allRequiredTargetsReachable: entry.allRequiredTargetsReachable,
      reachableGridPointCounts: entry.sideAudits.map((side) => (
        side.reachableGridPointCount)),
    })),
    spatialReachabilityCertified: audit.spatialReachabilityCertified,
    provenance: binding.review.method,
  });
}

check("B1_every_map_certificate_verifies", () => {
  for (const row of mapCertifications) {
    assert.equal(row.classSeparationOverlapFree, true, row.seedId);
  }
});
check("B2_mission_reachability_certified_all_twenty", () => {
  // Documented semantic preview policy: every base enters both sides, every
  // mission zone target is reachable by at least one current base, and at
  // least one current base connects opposing sides — on all twenty maps.
  for (const row of mapCertifications) {
    const policy = row.previewCertificationPolicy;
    assert.equal(policy.everyBaseEntersBothSides, true, row.seedId);
    assert.equal(
      policy.everyRequiredTargetReachableByAtLeastOneCurrentBase, true,
      row.seedId);
    assert.equal(policy.opposingSidesConnectedByAtLeastOneCurrentBase, true,
      row.seedId);
  }
  return { maps: mapCertifications.length };
});
check("B3_chassis_passability_five_current_bases_all_maps", () => {
  // Chassis matrix: all five current bases ENTER both sides on every map;
  // cross-map ground connectivity is reported per base and must hold for at
  // least one current base. Nineteen maps hold strict universal
  // connectivity; Lost Temple's mask-traced southwest pinch is disclosed
  // with its per-base matrix (art-accurate contours are never widened).
  for (const row of mapCertifications) {
    assert.equal(row.baseProfileChassis.length, 5, row.seedId);
    for (const base of row.baseProfileChassis) {
      assert.equal(base.allSidesCanEnter, true, `${row.seedId}:${base.baseId}`);
      assert.ok(base.reachableGridPointCounts.every((count) => count > 0));
    }
    assert.ok(row.baseProfileChassis.some((entry) => (
      entry.opposingSidesConnected)), row.seedId);
  }
  const strictUniversal = mapCertifications.filter((row) => (
    row.previewCertificationPolicy
      .strictUniversalConnectivityForEveryCurrentBase));
  assert.equal(strictUniversal.length, 19);
  const lostTemple = mapCertifications.find((row) => (
    row.seedId === "sc1_lost_temple_v1"));
  assert.deepEqual(
    lostTemple.previewCertificationPolicy.opposingSidesConnectedBaseIds,
    ["round_32mm"]);
  return { strictUniversalMaps: strictUniversal.length,
    lostTempleConnectedBaseIds:
      lostTemple.previewCertificationPolicy.opposingSidesConnectedBaseIds };
});
check("B4_mission_zone_targets_reachable_by_at_least_one_base", () => {
  for (const row of mapCertifications) {
    assert.ok(row.missionZoneTargetIds.length > 0, row.seedId);
  }
});
check("B5_reachability_audits_independently_verifiable", () => {
  // Certificate and audit verification ran inline per map above; assert the
  // per-map rows carry both hashes for independent re-verification.
  for (const row of mapCertifications) {
    assert.ok(row.certificateHash && row.spatialReachabilityAuditHash,
      row.seedId);
  }
});

// ══ Part C — distinctness: independent data, not one template ═════════════

const geometrySignatures = new Map();
for (const entry of semanticCatalogue.entries) {
  const signature = JSON.stringify(entry.binding.regions.map((region) => (
    region.geometry)));
  assert.ok(!geometrySignatures.has(signature),
    `duplicate geometry template: ${entry.seedId} matches ${geometrySignatures.get(signature)}`);
  geometrySignatures.set(signature, entry.seedId);
}
check("C1_no_two_maps_share_geometry", () => {
  const hashes = semanticCatalogue.entries.map((entry) => entry.bindingHash);
  assert.equal(new Set(hashes).size, 20);
  const geometryHashes = semanticCatalogue.entries.map((entry) => (
    entry.binding.geometryHash));
  assert.equal(new Set(geometryHashes).size, 20);
  return { distinctBindings: geometrySignatures.size };
});
check("C2_class_mix_varies_across_maps", () => {
  // Maps legitimately share design motifs, so identical class-count mixes
  // are allowed — what must vary is the geometry itself (C1). The mix must
  // still show real diversity across the programme.
  const mixes = new Set(semanticCatalogue.entries.map((entry) => (
    JSON.stringify(entry.binding.counts.byClass))));
  assert.ok(mixes.size >= 10,
    `expected genuinely varied class mixes, got ${mixes.size}`);
  return { distinctClassMixes: mixes.size };
});
check("C3_provenance_disclosed_per_map", () => {
  for (const entry of semanticCatalogue.entries) {
    assert.ok(entry.binding.review.ambiguities.length > 0, entry.seedId);
    assert.equal(entry.binding.review.runtimePixelInference, false);
  }
});

// ── Report ────────────────────────────────────────────────────────────────

mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
const report = {
  gate: "ticket-24-slice-254r7-semantic-rules-adapter",
  generatedAt: "2026-09-23T00:00:00.000Z",
  checks,
  lostTempleAcceptance: {
    bindingHash: lostTempleBinding.bindingHash,
    semanticRulesGeometryHash: lt.semanticRulesGeometryHash,
    queries: ltQueries,
    scenarioWitnesses: {
      waterFlank, wallFlank, grassFlank, moundFlank,
      rampAccessPointId: rampAccess.accessPointId,
      plateauCenter, moundCenter, lakeCenter,
    },
  },
  mapCertifications,
  distinctness: {
    distinctGeometrySignatures: geometrySignatures.size,
    bindingHashesDistinct: true,
  },
  kernelDeferredKindsOwnedByAdapter: ["grass", "impassable", "ramp"],
  runtimePixelInferenceUsed: false,
  providerCalls: 0,
  trainingTruth: false,
};
writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
console.log(`\nPASS ${checks.length}/${checks.length} checks`);
console.log(`report: ${path.relative(ROOT, REPORT_PATH)}`);
