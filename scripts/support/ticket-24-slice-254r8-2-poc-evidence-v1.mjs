// Ticket 24 / Slice 254-R8-2 — PoC evidence builder (offline).
//
// Consumes the committed R8-2 PoC content bindings
// (content/competitive-map-semantic-geometry/r8-poc/) and produces:
//   - rules query evidence per map (movement / LOS / elevation / point
//     queries, each with a negative control) over the compiled cell geometry;
//   - the five-current-base reachability chassis matrix per binding
//     (Lost Temple art-true AND tabletop-adjusted), with cut witnesses for
//     failing bases;
//   - overlay PNGs: Layer A outlines, Layer B class colouring, and the Lost
//     Temple art-true vs tabletop-adjusted diff;
//   - self-contained review viewer HTML per map (art + SVG overlay + legend +
//     region detail), used by the slice gate's desktop/390px screenshots;
//   - build/ticket-24-slice-254r8-2-poc-v1/r8-2-evidence-report.json.
//
// No Provider calls, no credentials, no Room state, no runtime pixel
// inference: the only geometry source is the reviewed static binding.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import {
  createOfficialCompetitiveMapSemanticGeometryBindingV1,
  createSemanticGeometryAlignmentReceiptV1,
} from "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import {
  certifyOfficialCompetitiveMapSemanticTerrainV1,
  compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  evaluateSemanticMapLineOfSightV1,
  evaluateSemanticMapMovementLegalityV1,
  querySemanticMapTerrainEffectV1,
  snapSemanticMapPreviewCoordinateV1,
} from "../../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { auditOfficialCompetitiveMapSpatialReachabilityV1 } from
  "../../packages/product-composition/official-competitive-map-spatial-reachability-v1.mjs";
import { evaluateBaseAwareTopology } from
  "./ticket-24-slice-254r8-2-base-topology-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";

import { LOST_TEMPLE_SEMANTIC_GEOMETRY_V2 } from
  "../../content/competitive-map-semantic-geometry/r8-poc/lost-temple-semantic-geometry-v2.mjs";
import { LOST_TEMPLE_SEMANTIC_GEOMETRY_V2_TABLETOP_ADJUSTED } from
  "../../content/competitive-map-semantic-geometry/r8-poc/lost-temple-semantic-geometry-v2-tabletop-adjusted.mjs";
import { BLUE_STORM_SEMANTIC_GEOMETRY_V2 } from
  "../../content/competitive-map-semantic-geometry/r8-poc/blue-storm-semantic-geometry-v2.mjs";
import { ABYSSAL_REEF_SEMANTIC_GEOMETRY_V2 } from
  "../../content/competitive-map-semantic-geometry/r8-poc/abyssal-reef-semantic-geometry-v2.mjs";
import { LOST_TEMPLE_ART_PARTITION_V2 } from
  "../../content/competitive-map-semantic-geometry/r8-poc/lost-temple-art-partition-v2.mjs";
import { BLUE_STORM_ART_PARTITION_V1 } from
  "../../content/competitive-map-semantic-geometry/r8-poc/blue-storm-art-partition-v1.mjs";
import { ABYSSAL_REEF_ART_PARTITION_V1 } from
  "../../content/competitive-map-semantic-geometry/r8-poc/abyssal-reef-art-partition-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT_ROOT = path.join(ROOT, "build/ticket-24-slice-254r8-2-poc-v1");
const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const fixed = (value) => Number(Number(value).toFixed(3));

const BASE_PROFILES = [
  { baseId: "round_32mm", shape: "round", widthMm: 32, depthMm: 32 },
  { baseId: "round_40mm", shape: "round", widthMm: 40, depthMm: 40 },
  { baseId: "round_50mm", shape: "round", widthMm: 50, depthMm: 50 },
  { baseId: "round_80mm", shape: "round", widthMm: 80, depthMm: 80 },
  { baseId: "rectangle_40x100mm", shape: "rectangle", widthMm: 40, depthMm: 100 },
];

const CLASS_COLOURS = {
  impassable_water: [52, 110, 235],
  impassable_void: [170, 80, 230],
  impassable_structure: [210, 210, 220],
  standable_high_ground: [235, 190, 70],
  cliff_edge: [255, 120, 40],
  ramp_access: [60, 230, 200],
  grass_sight: [70, 190, 80],
  ordinary_cover: [190, 150, 90],
};

const MAPS = [
  { slug: "lost-temple", raw: LOST_TEMPLE_SEMANTIC_GEOMETRY_V2,
    layerA: LOST_TEMPLE_ART_PARTITION_V2,
    adjustedRaw: LOST_TEMPLE_SEMANTIC_GEOMETRY_V2_TABLETOP_ADJUSTED },
  { slug: "blue-storm", raw: BLUE_STORM_SEMANTIC_GEOMETRY_V2,
    layerA: BLUE_STORM_ART_PARTITION_V1 },
  { slug: "abyssal-reef", raw: ABYSSAL_REEF_SEMANTIC_GEOMETRY_V2,
    layerA: ABYSSAL_REEF_ART_PARTITION_V1 },
];

// ── Query helpers (inches) ────────────────────────────────────────────────

function cellsBlockedForStanding(geometry) {
  return geometry.regions.filter((region) => (
    region.rulesClassification.terrainKind === "impassable"
      || region.rulesClassification.standableHorizontalSurface))
    .flatMap((region) => region.footprintCells);
}
function isOpenGround(geometry, x, y) {
  const mx = Math.round(x * 1000); const my = Math.round(y * 1000);
  return !cellsBlockedForStanding(geometry).some((cell) => (
    mx >= cell.minXMilliInches && mx <= cell.maxXMilliInches
      && my >= cell.minYMilliInches && my <= cell.maxYMilliInches));
}
function openGroundNear(geometry, x, y) {
  for (let step = 0; step < 40; step += 1) {
    for (const [dx, dy] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5],
      [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5]]) {
      const cx = x + dx * step; const cy = y + dy * step;
      if (cx >= 0.5 && cy >= 0.5
        && cx <= geometry.battlefield.widthInches - 0.5
        && cy <= geometry.battlefield.heightInches - 0.5
        && isOpenGround(geometry, cx, cy)) {
        return { x: fixed(cx), y: fixed(cy) };
      }
    }
  }
  throw new Error(`no open ground near ${x},${y}`);
}
function regionCellCenterInches(geometry, regionId) {
  const region = geometry.regions.find((entry) => entry.regionId === regionId);
  if (!region) throw new Error(`region missing: ${regionId}`);
  const cell = region.footprintCells[0];
  return { x: fixed((cell.minXMilliInches + cell.maxXMilliInches) / 2000),
    y: fixed((cell.minYMilliInches + cell.maxYMilliInches) / 2000) };
}

// ── Cut witness: min-distance pair between the two sides' reachable sets ──

function cutWitness(geometry, profile, anchors) {
  const STEP = 0.5;
  const radius = profile.clearanceRadiusInches;
  const width = geometry.battlefield.widthInches;
  const height = geometry.battlefield.heightInches;
  const xs = []; const ys = [];
  for (let v = radius; v <= width - radius + 0.001; v += STEP) xs.push(fixed(v));
  for (let v = radius; v <= height - radius + 0.001; v += STEP) ys.push(fixed(v));
  const blockers = cellsBlockedForStanding(geometry).map((cell) => ({
    xMin: cell.minXMilliInches / 1000 - radius,
    xMax: cell.maxXMilliInches / 1000 + radius,
    yMin: cell.minYMilliInches / 1000 - radius,
    yMax: cell.maxYMilliInches / 1000 + radius }));
  const valid = new Set();
  for (let iy = 0; iy < ys.length; iy += 1) {
    for (let ix = 0; ix < xs.length; ix += 1) {
      const x = xs[ix]; const y = ys[iy];
      if (!blockers.some((r) => x >= r.xMin && x <= r.xMax
        && y >= r.yMin && y <= r.yMax)) valid.add(`${ix}:${iy}`);
    }
  }
  const seedsNear = (centre) => [...valid].filter((key) => {
    const [ix, iy] = key.split(":").map(Number);
    return Math.hypot(xs[ix] - centre.x, ys[iy] - centre.y) <= 3.001;
  });
  const traverse = (seeds) => {
    const seen = new Set(seeds);
    const queue = [...seen];
    for (let i = 0; i < queue.length; i += 1) {
      const [ix, iy] = queue[i].split(":").map(Number);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const key = `${ix + dx}:${iy + dy}`;
        if (valid.has(key) && !seen.has(key)) { seen.add(key); queue.push(key); }
      }
    }
    return seen;
  };
  const sideIds = Object.keys(anchors).sort();
  const south = traverse(seedsNear(anchors[sideIds[0]]));
  const north = traverse(seedsNear(anchors[sideIds[1]]));
  let best = null;
  for (const ks of south) {
    if (north.has(ks)) return { connected: true };
    const [xsi, ysi] = ks.split(":").map(Number);
    for (const kn of north) {
      const [xni, yni] = kn.split(":").map(Number);
      const d = Math.hypot(xs[xsi] - xs[xni], ys[ysi] - ys[yni]);
      if (!best || d < best.distanceInches) {
        best = { distanceInches: fixed(d),
          sideA: { x: xs[xsi], y: ys[ysi] }, sideB: { x: xs[xni], y: ys[yni] } };
      }
    }
  }
  return { connected: false, ...best };
}

// ── Rules query evidence ──────────────────────────────────────────────────

function queryEvidenceForMap(slug, binding, geometry) {
  const evidence = [];
  const water = geometry.regions.find((region) => (
    region.semanticClass === "impassable_water"))
    || geometry.regions.find((region) => (
      region.semanticClass === "impassable_void"));
  const structure = geometry.regions.find((region) => (
    region.semanticClass === "impassable_structure"));
  const standable = geometry.regions.find((region) => (
    region.semanticClass === "standable_high_ground"));
  const grass = geometry.regions.find((region) => (
    region.semanticClass === "grass_sight"));

  if (water) {
    const inside = regionCellCenterInches(geometry, water.regionId);
    const outside = openGroundNear(geometry, inside.x, inside.y);
    const effect = querySemanticMapTerrainEffectV1(geometry, inside);
    const blocked = evaluateSemanticMapMovementLegalityV1(geometry,
      { path: [outside, inside] });
    const legalControl = evaluateSemanticMapMovementLegalityV1(geometry,
      { path: [outside, openGroundNear(geometry, outside.x + 3, outside.y)] });
    evidence.push({ kind: "movement_blocked_by_impassable",
      regionId: water.regionId, semanticClass: water.semanticClass,
      point: inside, movementBlockedAtPoint: effect.movementBlocked,
      pathLegal: blocked.legal, violationCodes: blocked.violations.map((v) => v.code),
      negativeControlLegal: legalControl.legal });
    // LOS across water/void must stay open (negative control for structure).
    if (structure) {
      const acrossWater = evaluateSemanticMapLineOfSightV1(geometry, {
        attacker: outside, target: openGroundNear(geometry,
          inside.x + (inside.x < geometry.battlefield.widthInches / 2 ? 4 : -4),
          inside.y) });
      evidence.push({ kind: "los_open_across_water_or_void",
        regionId: water.regionId, visible: acrossWater.visible,
        assessments: acrossWater.assessments.filter((a) => (
          a.regionId === water.regionId)) });
    }
  }
  if (structure) {
    const centre = regionCellCenterInches(geometry, structure.regionId);
    const a = openGroundNear(geometry, centre.x - 4, centre.y);
    const b = openGroundNear(geometry, centre.x + 4, centre.y);
    const los = evaluateSemanticMapLineOfSightV1(geometry, { attacker: a, target: b });
    const control = evaluateSemanticMapLineOfSightV1(geometry, {
      attacker: a, target: openGroundNear(geometry, a.x, a.y + 3) });
    evidence.push({ kind: "structure_blocks_los", regionId: structure.regionId,
      attacker: a, target: b, visible: los.visible,
      blockingRegionIds: los.blockingRegionIds,
      negativeControlVisible: control.visible });
    const move = evaluateSemanticMapMovementLegalityV1(geometry,
      { path: [a, b] });
    evidence.push({ kind: "movement_blocked_by_structure",
      regionId: structure.regionId, pathLegal: move.legal,
      violationCodes: move.violations.map((v) => v.code) });
  }
  if (standable) {
    const top = regionCellCenterInches(geometry, standable.regionId);
    const below = openGroundNear(geometry, top.x, top.y - 6);
    const direct = evaluateSemanticMapMovementLegalityV1(geometry,
      { path: [below, top] });
    const access = (standable.accessPoints || [])[0];
    let rampLegal = null;
    if (access) {
      const rampPoint = { x: fixed((access.footprint.minXMilliInches
          + access.footprint.maxXMilliInches) / 2000),
        y: fixed((access.footprint.minYMilliInches
          + access.footprint.maxYMilliInches) / 2000) };
      const through = evaluateSemanticMapMovementLegalityV1(geometry,
        { path: [below, rampPoint, top] });
      rampLegal = { accessPointId: access.accessPointId, legal: through.legal,
        endpointElevation: through.endpointElevation,
        violations: through.violations.map((v) => v.code) };
    }
    const effectTop = querySemanticMapTerrainEffectV1(geometry, top);
    evidence.push({ kind: "elevation_crossing_requires_declared_ramp",
      regionId: standable.regionId, directLegal: direct.legal,
      directViolationCodes: direct.violations.map((v) => v.code),
      throughRamp: rampLegal, pointElevation: effectTop.elevation,
      standableSurface: effectTop.standableSurface });
  }
  if (grass) {
    const centre = regionCellCenterInches(geometry, grass.regionId);
    const a = openGroundNear(geometry, centre.x - 5, centre.y);
    const b = openGroundNear(geometry, centre.x + 5, centre.y);
    const across = evaluateSemanticMapLineOfSightV1(geometry, { attacker: a, target: b });
    const within = evaluateSemanticMapLineOfSightV1(geometry, {
      attacker: { ...centre, supportedRegionId: null }, target: b });
    const move = evaluateSemanticMapMovementLegalityV1(geometry,
      { path: [a, b] });
    evidence.push({ kind: "grass_breaks_sight_never_blocks_movement",
      regionId: grass.regionId, acrossVisible: across.visible,
      acrossAssessments: across.assessments.filter((entry) => (
        entry.regionId === grass.regionId)),
      attackerInsideVisible: within.visible, movementLegal: move.legal,
      violations: move.violations.map((v) => ({
        code: v.code, regionId: v.regionId, semanticClass: v.semanticClass })),
      grassAttributableViolations: move.violations.filter((v) => (
        v.regionId === grass.regionId)).length,
      note: "grass never appears as a blocking region; violations, when the probe path also crosses real impassable terrain, name those regions instead" });
  }
  return evidence;
}

// ── Reachability (five current bases, preview authority) ──────────────────

function reachabilityForBinding(binding, geometry, adapter) {
  const deploymentZones = adapter.zones.filter((entry) => entry.role === "deployment");
  const probeAdjustments = [];
  const snapProbe = (zoneId, centre, openRadiusInches = 0) => {
    const snapped = snapSemanticMapPreviewCoordinateV1(geometry, centre,
      { openRadiusInches });
    if (snapped.adjusted) {
      probeAdjustments.push({ zoneId, requested: centre,
        coordinate: snapped.coordinate,
        adjustmentInches: snapped.adjustmentInches, openRadiusInches });
    }
    return snapped.coordinate;
  };
  const areaTargets = adapter.zones.filter((entry) => (
    ["control", "contest"].includes(entry.role))).map((entry) => ({
    targetId: `topology-zone-${entry.zoneId}`,
    targetKind: `topology_${entry.role}`,
    coordinate: snapProbe(entry.zoneId, entry.centre),
    accessDistanceInches: 3 }));
  const entryAnchorsBySide = Object.fromEntries(deploymentZones.map((entry) => [
    entry.zoneId, snapProbe(entry.zoneId, entry.centre, 1)]));
  // Per-base matrix always comes from the raw audit (recorded even when the
  // preview certificate fails closed); the certificate hash is recorded when
  // the lenient preview policy happens to pass.
  const blockerRows = geometry.regions.flatMap((region) => {
    const classification = region.rulesClassification;
    return region.footprintCells.map((cell, index) => ({
      terrainPieceId: `${region.regionId}:cell-${index + 1}`,
      size: classification.size,
      terrainKind: classification.terrainKind,
      footprint: { xMin: cell.minXMilliInches / 1000,
        xMax: cell.maxXMilliInches / 1000,
        yMin: cell.minYMilliInches / 1000,
        yMax: cell.maxYMilliInches / 1000 },
      standableHorizontalSurface: classification.standableHorizontalSurface,
      accessPoints: (region.accessPoints || []).map((accessPoint) => ({
        accessPointId: accessPoint.accessPointId,
        role: accessPoint.role,
        footprint: { xMin: accessPoint.footprint.minXMilliInches / 1000,
          xMax: accessPoint.footprint.maxXMilliInches / 1000,
          yMin: accessPoint.footprint.minYMilliInches / 1000,
          yMax: accessPoint.footprint.maxYMilliInches / 1000 },
        connects: [...accessPoint.connects],
        groundApproachPath: accessPoint.groundApproachPath.map((point) => ({
          x: point.x, y: point.y })),
      })),
    }));
  });
  const audit = auditOfficialCompetitiveMapSpatialReachabilityV1({
    seedId: binding.seedId, auditAuthority: "map_topology_preview",
    battlefield: { ...binding.battlefield }, terrainPieces: blockerRows,
    baseProfiles: BASE_PROFILES, entryAnchorsBySide, areaTargets });
  let certificate = null;
  let certificateError = null;
  try {
    ({ certificate } = certifyOfficialCompetitiveMapSemanticTerrainV1({
      binding, semanticRulesGeometry: geometry,
      auditAuthority: "map_topology_preview",
      baseProfiles: BASE_PROFILES, entryAnchorsBySide, areaTargets }));
  } catch (error) {
    certificateError = String(error?.message || error);
  }
  const chassisMatrix = audit.baseProfileAudits.map((entry) => ({
    baseId: entry.baseId,
    clearanceRadiusInches: entry.clearanceRadiusInches,
    turningDiameterInches: entry.turningDiameterInches,
    allSidesCanEnter: entry.allSidesCanEnter,
    opposingSidesConnected: entry.opposingSidesConnected,
    allRequiredTargetsReachable: entry.allRequiredTargetsReachable,
    reachable: entry.reachable,
    sideAudits: entry.sideAudits.map((side) => ({ sideId: side.sideId,
      legalEntryWitnessCount: side.legalEntryWitnessCount,
      opponentEntryReachable: side.opponentEntryReachable,
      allRequiredTargetsReachable: side.allRequiredTargetsReachable,
      reachableGridPointCount: side.reachableGridPointCount,
      targetFailures: side.targetAudits.filter((t) => !t.reachable)
        .map((t) => `${t.targetId}:${t.failureCode}`) })),
  }));
  const cuts = {};
  for (const profile of BASE_PROFILES) {
    const radius = (profile.shape === "round"
      ? Math.max(profile.widthMm, profile.depthMm)
      : Math.hypot(profile.widthMm, profile.depthMm)) / 25.4 / 2;
    cuts[profile.baseId] = cutWitness(geometry,
      { clearanceRadiusInches: radius }, entryAnchorsBySide);
  }
  return { certificateHash: certificate?.certificateHash || null,
    certificateError, chassisMatrix, cuts, probeAdjustments,
    spatialReachabilityAuditHash: audit.auditHash,
    everyEntrySegmentUsable: audit.everyEntrySegmentUsable,
    opposingSidesConnectedForEveryCurrentBase:
      audit.opposingSidesConnectedForEveryCurrentBase,
    everyRequiredTargetReachableForEveryCurrentBase:
      audit.everyRequiredTargetReachableForEveryCurrentBase,
    everyRequiredTargetReachableByAtLeastOneCurrentBase:
      audit.everyRequiredTargetReachableByAtLeastOneCurrentBase,
    strictUniversalAllFiveBases: audit.baseProfileAudits.every((entry) => (
      entry.allSidesCanEnter && entry.opposingSidesConnected
      && entry.allRequiredTargetsReachable)),
    entryAnchorsBySide, areaTargets };
}

// ── Base-aware topology (2026-09-24 revision) + route overlays ───────────

function topologyForBinding(binding, geometry, adapter, variantLabel) {
  const snap = (centre, openRadiusInches = 0) =>
    snapSemanticMapPreviewCoordinateV1(geometry, centre,
      { openRadiusInches }).coordinate;
  const deploymentZones = adapter.zones.filter((entry) => entry.role === "deployment");
  const anchors = Object.fromEntries(deploymentZones.map((entry) => [
    entry.zoneId, snap(entry.centre, 1)]));
  const zoneTargets = adapter.zones.filter((entry) => (
    ["control", "contest"].includes(entry.role))).map((entry) => ({
    targetId: `topology-zone-${entry.zoneId}`,
    coordinate: snap(entry.centre), accessDistanceInches: 3 }));
  const quarterTargets = [["south_west", 0.25, 0.25], ["south_east", 0.75, 0.25],
    ["north_west", 0.25, 0.75], ["north_east", 0.75, 0.75]].map(([q, fx, fy]) => ({
    targetId: `mission-quarter-${q}`,
    coordinate: snap({ x: binding.battlefield.widthInches * fx,
      y: binding.battlefield.heightInches * fy }, 1),
    accessDistanceInches: 3 }));
  const pairs = [
    { pairId: "topology-zones", targets: zoneTargets },
    { pairId: "mission-quarters", targets: quarterTargets },
  ];
  return {
    variantLabel,
    auditAuthorityNote: binding.battlefield.widthInches === 72
      ? "scale_exact_preview_not_official_task_geometry (Grand Offensive has no official card geometry in the current dataset)"
      : "map_topology_preview (topology-record zones/quarters as documented preview probes; official card geometry integration stays with Codex)",
    pairs: pairs.map(({ pairId, targets }) => ({
      pairId, targets,
      topology: evaluateBaseAwareTopology(geometry, { anchors, targets }),
    })),
  };
}

function renderRoutesOverlay(art, binding, topologyEntry, outPath) {
  const { width, height, data } = art;
  const out = Buffer.from(data);
  // Faint region outlines first (white), then the routes.
  for (const region of binding.regions) {
    const geom = region.geometry;
    const paths = geom.kind === "polygon" ? geom.rings : [geom.path];
    for (const ring of paths) {
      const pxRing = ring.map((p) => normToPx(p, width, height));
      const last = geom.kind === "polygon" ? pxRing.length : pxRing.length - 1;
      for (let i = 0; i < last; i += 1) {
        const [x0, y0] = pxRing[i];
        const [x1, y1] = pxRing[(i + 1) % pxRing.length];
        drawLine(out, width, height, x0, y0, x1, y1, [120, 130, 145], 1);
      }
    }
  }
  const SIDE_COLOURS = [[80, 160, 255], [255, 110, 80]];
  const inchToPx = (point) => [
    point.x * width / binding.battlefield.widthInches,
    height - point.y * height / binding.battlefield.heightInches];
  const drawPath = (path, colour, dashed) => {
    for (let i = 0; i + 1 < path.length; i += 1) {
      if (dashed && i % 2 === 1) continue;
      const [x0, y0] = inchToPx(path[i]);
      const [x1, y1] = inchToPx(path[i + 1]);
      drawLine(out, width, height, x0, y0, x1, y1, colour, 2);
    }
  };
  const pair = topologyEntry.pairs[0];
  for (const target of pair.targets) {
    const [tx, ty] = inchToPx(target.coordinate);
    for (const [dx, dy] of [[-6, 0], [6, 0], [0, -6], [0, 6]]) {
      drawLine(out, width, height, tx, ty, tx + dx, ty + dy, [255, 230, 60], 2);
    }
  }
  pair.topology.sideIds.forEach((sideId, sideIndex) => {
    const side = pair.topology.sides[sideId];
    const colour = SIDE_COLOURS[sideIndex % SIDE_COLOURS.length];
    const [ax, ay] = inchToPx(side.anchor);
    drawLine(out, width, height, ax - 6, ay - 6, ax + 6, ay + 6, colour, 2);
    drawLine(out, width, height, ax - 6, ay + 6, ax + 6, ay - 6, colour, 2);
    for (const target of pair.targets) {
      const route = side.routes[target.targetId];
      for (const [profileId, result, dashed] of [
        ["ground_size2", route?.ground_size2, false],
        ["ground_size3plus", route?.ground_size3plus, true],
      ]) {
        if (!result?.reachable || !result.path) continue;
        drawPath(result.path, colour, dashed);
        if (result.alternatePath) drawPath(result.alternatePath,
          colour.map((c) => Math.round(c * 0.65)), dashed);
      }
    }
  });
  const png = new PNG({ width, height });
  out.copy(png.data);
  writeFileSync(outPath, PNG.sync.write(png));
  return sha256(readFileSync(outPath));
}


function drawLine(px, width, height, x0, y0, x1, y1, [r, g, b], thick = 1) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i += 1) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    for (let dy = -thick; dy <= thick; dy += 1) {
      for (let dx = -thick; dx <= thick; dx += 1) {
        const xx = x + dx; const yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
        const idx = (yy * width + xx) * 4;
        px[idx] = r; px[idx + 1] = g; px[idx + 2] = b; px[idx + 3] = 255;
      }
    }
  }
}
function fillPolygon(px, width, height, ringPx, [r, g, b], alpha) {
  const xs = ringPx.map((p) => p[0]); const ys = ringPx.map((p) => p[1]);
  const minY = Math.max(0, Math.floor(Math.min(...ys)));
  const maxY = Math.min(height - 1, Math.ceil(Math.max(...ys)));
  for (let y = minY; y <= maxY; y += 1) {
    const hits = [];
    for (let i = 0; i < ringPx.length; i += 1) {
      const [ax, ay] = ringPx[i]; const [bx, by] = ringPx[(i + 1) % ringPx.length];
      if ((ay > y) !== (by > y)) {
        hits.push(ax + ((bx - ax) * (y - ay)) / (by - ay));
      }
    }
    hits.sort((p, q) => p - q);
    for (let k = 0; k + 1 < hits.length; k += 2) {
      const x0 = Math.max(0, Math.ceil(hits[k]));
      const x1 = Math.min(width - 1, Math.floor(hits[k + 1]));
      for (let x = x0; x <= x1; x += 1) {
        const idx = (y * width + x) * 4;
        px[idx] = Math.round(px[idx] * (1 - alpha) + r * alpha);
        px[idx + 1] = Math.round(px[idx + 1] * (1 - alpha) + g * alpha);
        px[idx + 2] = Math.round(px[idx + 2] * (1 - alpha) + b * alpha);
      }
    }
  }
}
function normToPx(point, artW, artH) {
  const px = Array.isArray(point) ? point[0] : point.x;
  const py = Array.isArray(point) ? point[1] : point.y;
  return [px * artW / 1000, (1000 - py) * artH / 1000];
}

function renderOverlay(art, regions, mode, outPath) {
  const { width, height, data } = art;
  const out = Buffer.from(data);
  for (const region of regions) {
    const colour = mode === "layerA"
      ? CLASS_COLOURS[region.semanticClass] || [255, 255, 255]
      : CLASS_COLOURS[region.semanticClass] || [255, 255, 255];
    if (region.geometry.kind === "polygon") {
      const rings = region.geometry.rings;
      if (mode === "layerB") {
        // fill outer minus holes, scanline against outer ring then knock out holes
        fillPolygon(out, width, height, rings[0].map((p) => normToPx(p, width, height)),
          colour, 0.32);
        for (const hole of rings.slice(1)) {
          fillPolygon(out, width, height, hole.map((p) => normToPx(p, width, height)),
            [0, 0, 0], 0.55);
        }
      }
      for (const ring of rings) {
        const pxRing = ring.map((p) => normToPx(p, width, height));
        for (let i = 0; i < pxRing.length; i += 1) {
          const [x0, y0] = pxRing[i]; const [x1, y1] = pxRing[(i + 1) % pxRing.length];
          drawLine(out, width, height, x0, y0, x1, y1, colour, 1);
        }
      }
    } else {
      const pathPx = region.geometry.path.map((p) => normToPx(p, width, height));
      for (let i = 0; i + 1 < pathPx.length; i += 1) {
        drawLine(out, width, height, pathPx[i][0], pathPx[i][1],
          pathPx[i + 1][0], pathPx[i + 1][1], colour, 3);
      }
    }
  }
  const png = new PNG({ width, height });
  out.copy(png.data);
  writeFileSync(outPath, PNG.sync.write(png));
  return sha256(readFileSync(outPath));
}

function renderDiffOverlay(art, artTrueRaw, adjustedRaw, adjustments, outPath) {
  const { width, height, data } = art;
  const out = Buffer.from(data);
  const adjustedById = new Map(adjustedRaw.regions.map((r) => [r.regionId, r]));
  const movedRegionIds = new Set(adjustments.map((a) => a.regionId));
  for (const regionId of movedRegionIds) {
    const before = artTrueRaw.regions.find((r) => r.regionId === regionId);
    const after = adjustedById.get(regionId);
    if (!before || !after) continue;
    // Draw only the edges whose endpoints actually moved (plus one edge of
    // context on each side), so unchanged perimeter stays clean art.
    const moved = new Set();
    if (before.geometry.kind === "polygon") {
      const ra = before.geometry.rings[0]; const rb = after.geometry.rings[0];
      for (let i = 0; i < Math.min(ra.length, rb.length); i += 1) {
        if (ra[i][0] !== rb[i][0] || ra[i][1] !== rb[i][1]) {
          moved.add(i); moved.add((i + 1) % ra.length);
          moved.add((i + ra.length - 1) % ra.length);
        }
      }
    }
    const drawRegion = (region, colour) => {
      const geom = region.geometry;
      if (geom.kind !== "polygon") return;
      const ring = geom.rings[0];
      const pxRing = ring.map((p) => normToPx(p, width, height));
      for (let i = 0; i < pxRing.length; i += 1) {
        if (moved.size && !moved.has(i) && !moved.has((i + 1) % pxRing.length)) continue;
        const [x0, y0] = pxRing[i];
        const [x1, y1] = pxRing[(i + 1) % pxRing.length];
        drawLine(out, width, height, x0, y0, x1, y1, colour, 2);
      }
    };
    drawRegion(before, [80, 230, 90]); // art-true: green
    drawRegion(after, [235, 60, 60]); // adjusted: red
    // displacement ticks between corresponding vertices (polygon outer ring)
    if (before.geometry.kind === "polygon") {
      const ra = before.geometry.rings[0]; const rb = after.geometry.rings[0];
      for (let i = 0; i < Math.min(ra.length, rb.length); i += 1) {
        if (ra[i][0] === rb[i][0] && ra[i][1] === rb[i][1]) continue;
        const [x0, y0] = normToPx(ra[i], width, height);
        const [x1, y1] = normToPx(rb[i], width, height);
        drawLine(out, width, height, x0, y0, x1, y1, [255, 220, 60], 1);
      }
    }
  }
  const png = new PNG({ width, height });
  out.copy(png.data);
  writeFileSync(outPath, PNG.sync.write(png));
  return sha256(readFileSync(outPath));
}

// ── Viewer HTML ───────────────────────────────────────────────────────────

function viewerHtml(slug, binding, layerA, artBase64, adjustedRaw) {
  const w = binding.art.pixelSize.width; const h = binding.art.pixelSize.height;
  const svgFor = (regions, mode) => regions.map((region) => {
    const colour = `rgb(${CLASS_COLOURS[region.semanticClass]?.join(",") || "255,255,255"})`;
    const project = (point) => {
      const x = Array.isArray(point) ? point[0] : point.x;
      const y = Array.isArray(point) ? point[1] : point.y;
      return `${(x * w / 1000).toFixed(1)},${((1000 - y) * h / 1000).toFixed(1)}`;
    };
    if (region.geometry.kind === "polygon") {
      const d = region.geometry.rings.map((ring, i) => {
        const pts = ring.map(project).join(" ");
        return `<polygon points="${pts}" fill="${mode === "fill" ? colour : "none"}" fill-opacity="0.3" fill-rule="evenodd" stroke="${colour}" stroke-width="2" data-region="${region.regionId}"/>`;
      }).join("");
      return `<g data-testid="region-${region.regionId}" data-class="${region.semanticClass}">${d}</g>`;
    }
    const pts = region.geometry.path.map(project).join(" ");
    return `<g data-testid="region-${region.regionId}" data-class="${region.semanticClass}"><polyline points="${pts}" fill="none" stroke="${colour}" stroke-width="5" stroke-linecap="round"/></g>`;
  }).join("\n");
  const layerBRegions = binding.regions.map((region) => ({
    regionId: region.regionId, label: region.label,
    semanticClass: region.semanticClass, reviewNote: region.reviewNote,
    artEvidence: region.artEvidence }));
  const legend = Object.entries(CLASS_COLOURS).map(([klass, rgb]) => (
    `<span class="chip" style="background:rgb(${rgb.join(",")})"></span><span class="cap">${klass}</span>`
  )).join(" ");
  return `<!doctype html>
<html lang="zh"><head><meta charset="utf-8"><title>R8-2 ${slug} 审校视图</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
:root { color-scheme: dark; }
body { margin: 0; background: #10131a; color: #d8dee9; font: 13px/1.5 system-ui, sans-serif; }
.layout { display: flex; gap: 12px; padding: 12px; }
.board { flex: 1 1 auto; min-width: 0; }
svg { width: 100%; height: auto; display: block; background: #000; }
aside { flex: 0 0 340px; max-height: 96vh; overflow: auto; }
.toolbar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
button { background: #1f2633; color: #d8dee9; border: 1px solid #394156; border-radius: 6px; padding: 6px 10px; font-size: 13px; }
button.active { background: #2f4262; }
.chip { display: inline-block; width: 12px; height: 12px; border-radius: 3px; vertical-align: -2px; }
.cap { margin-right: 8px; color: #aab3c0; }
.region { border-top: 1px solid #262d3a; padding: 6px 4px; cursor: pointer; }
.region:hover { background: #1a2130; }
.region .id { color: #8fd3ff; }
.region .klass { color: #e5c07b; }
.note { color: #97a3b4; font-size: 12px; }
h1 { font-size: 16px; margin: 4px 12px 0; }
.meta { color: #8b96a5; padding: 0 12px 8px; }
@media (max-width: 480px) {
  .layout { flex-direction: column; padding: 8px; }
  aside { flex: 1 1 auto; max-height: none; }
}
</style></head><body>
<h1 data-testid="title">${binding.displayName} — R8-2 人工审校叠加</h1>
<div class="meta">${slug} · binding ${binding.bindingHash.slice(0, 12)} · ${binding.regions.length} 区域 · 桌面/触屏双布局</div>
<div class="layout">
<div class="board">
  <div class="toolbar">
    <button data-testid="toggle-rules" class="active" id="btnRules">规则层(Layer B)</button>
    <button data-testid="toggle-art" id="btnArt">美术分区层(Layer A)</button>
    <button data-testid="toggle-off" id="btnOff">关闭叠加</button>
  </div>
  <svg data-testid="board" viewBox="0 0 ${w} ${h}" role="img">
    <image href="data:image/png;base64,${artBase64}" width="${w}" height="${h}"/>
    <g id="layerRules">${svgFor(binding.regions, "fill")}</g>
    <g id="layerArt" style="display:none">${svgFor(binding.regions, "outline")}</g>
  </svg>
</div>
<aside>
  <div class="toolbar">${legend}</div>
  <div data-testid="detail" class="note">点击区域查看审校说明。</div>
  <div data-testid="region-list">
  ${layerBRegions.map((r) => `<div class="region" data-testid="row-${r.regionId}" data-region="${r.regionId}"><span class="id">${r.regionId}</span> · <span class="klass">${r.semanticClass}</span><div class="note">${r.reviewNote || r.artEvidence || ""}</div></div>`).join("\n  ")}
  </div>
</aside>
</div>
<script>
const rows = ${JSON.stringify(layerBRegions)};
const byId = Object.fromEntries(rows.map((r) => [r.regionId, r]));
const detail = document.querySelector('[data-testid="detail"]');
document.querySelectorAll(".region").forEach((row) => {
  row.addEventListener("click", () => {
    const r = byId[row.dataset.region];
    detail.textContent = r.regionId + " · " + r.semanticClass + " — " + (r.reviewNote || r.artEvidence || "");
  });
});
const layerRules = document.getElementById("layerRules");
const layerArt = document.getElementById("layerArt");
const buttons = { rules: document.getElementById("btnRules"), art: document.getElementById("btnArt"), off: document.getElementById("btnOff") };
function setMode(mode) {
  layerRules.style.display = mode === "rules" ? "" : "none";
  layerArt.style.display = mode === "art" ? "" : "none";
  for (const [key, button] of Object.entries(buttons)) button.classList.toggle("active", key === mode);
}
buttons.rules.addEventListener("click", () => setMode("rules"));
buttons.art.addEventListener("click", () => setMode("art"));
buttons.off.addEventListener("click", () => setMode("off"));
window.__r82Viewer = { regionCount: rows.length, setMode };
</script>
</body></html>`;
}

// ── Main ──────────────────────────────────────────────────────────────────

async function main() {
  mkdirSync(OUT_ROOT, { recursive: true });
  const tabletopCatalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1();
  const report = { schema: "starcraft_tmg_r8_2_poc_evidence_report_v1",
    version: R8_2_VERSION, maps: {}, generatedBy:
      "scripts/support/ticket-24-slice-254r8-2-poc-evidence-v1.mjs",
    runtimePixelInferenceUsed: false, providerCalls: 0, trainingTruth: false };

  for (const map of MAPS) {
    const dir = path.join(OUT_ROOT, map.slug);
    mkdirSync(dir, { recursive: true });
    const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(map.raw);
    const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
    const adapter = tabletopCatalogue.adapters.find((entry) => (
      entry.seedId === binding.seedId));
    const alignmentReceipt = createSemanticGeometryAlignmentReceiptV1(binding);
    const queries = queryEvidenceForMap(map.slug, binding, geometry);
    const reachability = reachabilityForBinding(binding, geometry, adapter);
    const topologyArtTrue = topologyForBinding(binding, geometry, adapter,
      "art_true_v2");

    const art = PNG.sync.read(readFileSync(path.join(ROOT,
      map.raw.art.assetPath.replace(/^\//, ""))));
    const overlayA = renderOverlay(art, binding.regions, "layerA",
      path.join(dir, "overlay-layer-a-art-partition.png"));
    const overlayB = renderOverlay(art, binding.regions, "layerB",
      path.join(dir, "overlay-layer-b-rules.png"));
    const overlayRoutes = renderRoutesOverlay(art, binding, topologyArtTrue,
      path.join(dir, "overlay-routes-base-aware.png"));
    writeFileSync(path.join(dir, "review-viewer.html"),
      viewerHtml(map.slug, binding, map.layerA,
        readFileSync(path.join(ROOT,
          map.raw.art.assetPath.replace(/^\//, ""))).toString("base64"),
        map.adjustedRaw || null));

    const entry = { seedId: binding.seedId,
      bindingHash: binding.bindingHash,
      geometryHash: binding.geometryHash,
      artPartitionHash: map.layerA.artPartitionHash,
      regionCount: binding.regions.length,
      alignment: { receiptHash: alignmentReceipt.receiptHash,
        sampleCount: alignmentReceipt.sampleCount,
        maxRoundtripErrorNormalized: alignmentReceipt.maxRoundtripErrorNormalized,
        allSamplePixelsInsideArt: alignmentReceipt.allSamplePixelsInsideArt },
      queries, reachability,
      baseAwareTopology: topologyArtTrue,
      overlays: { layerA: overlayA, layerB: overlayB, routes: overlayRoutes } };

    if (map.adjustedRaw) {
      const adjustedBinding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
        map.adjustedRaw);
      const adjustedGeometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1(
        { binding: adjustedBinding });
      const adjustedReachability = reachabilityForBinding(adjustedBinding,
        adjustedGeometry, adapter);
      const adjustedTopology = topologyForBinding(adjustedBinding,
        adjustedGeometry, adapter, "tabletop_adjusted_proposal");
      const adjustments = JSON.parse(readFileSync(path.join(OUT_ROOT,
        "lost-temple/tabletop-adjustments.json"), "utf8"));
      const diff = renderDiffOverlay(art, map.raw, map.adjustedRaw,
        adjustments.adjustments,
        path.join(dir, "overlay-tabletop-adjusted-diff.png"));
      const adjustedRoutes = renderRoutesOverlay(art, adjustedBinding,
        adjustedTopology,
        path.join(dir, "overlay-routes-tabletop-adjusted-proposal.png"));
      entry.tabletopAdjusted = {
        proposalStatus: "proposal_pending_user_review: not accepted until the user sees art/rules/diff plus path overlays (2026-09-24 revision §2)",
        bindingHash: adjustedBinding.bindingHash,
        adjustments: adjustments.adjustments,
        reachability: adjustedReachability,
        baseAwareTopology: adjustedTopology,
        diffOverlaySha256: diff, routesOverlaySha256: adjustedRoutes };
    }
    report.maps[map.slug] = entry;
  }

  writeFileSync(path.join(OUT_ROOT, "r8-2-evidence-report.json"),
    JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ok: true,
    reportHash: sha256(readFileSync(path.join(OUT_ROOT, "r8-2-evidence-report.json"))),
    maps: Object.keys(report.maps) }, null, 2));
}

const R8_2_VERSION = "ticket-24-slice-254r8-2-poc-evidence-v1.0.0";

if (process.argv[1]
  && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((error) => {
    console.error(String(error?.stack || error));
    process.exitCode = 1;
  });
}
