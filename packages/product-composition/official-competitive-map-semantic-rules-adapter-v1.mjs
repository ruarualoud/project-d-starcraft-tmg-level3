// Ticket 24 / Slice 254-R7 — semantic-map geometry → Rules integration seam.
//
// This is the narrow versioned adapter that makes an authored
// SemanticGeometryBindingV1 the geometry the Rules engine sees. It compiles
// every semantic region into bounded axis-aligned milli-inch cell geometry
// (the official bounded geometry authority is axis-aligned rectangles; the
// cells are a deterministic rasterization of the authored contours at a
// declared resolution, never a bounding-box substitute), compiles ramp_access
// connectors into ground↔high access points, and certifies the result with
// deterministic geometry/topology/rules audits: class separation, cell
// coverage receipts, access topology, and the official spatial reachability
// audit (mission markers, reinforcement entry and control-area targets).
//
// Runtime pixel inference remains forbidden: the only geometry source is the
// reviewed build binding. This module never touches art pixels.

import { hashStarcraftTmgContract } from
  "../authoritative-engine/referee-crypto-v1.mjs";
import {
  auditSemanticGeometryClassSeparationV1,
  createOfficialCompetitiveMapSemanticGeometryCatalogueV1,
  getOfficialCompetitiveMapSemanticGeometryV1,
  semanticRegionAreaSquareInchesV1,
  verifyOfficialCompetitiveMapSemanticGeometryBindingV1,
} from "./official-competitive-map-semantic-geometry-v1.mjs";
import { createOfficialTerrainPieceV1 } from
  "../rule-atoms/official-terrain-los-rules-kernel-v1.mjs";
import { createOfficialSpecialTerrainAgreementV1 } from
  "../rule-atoms/official-special-terrain-rules-kernel-v1.mjs";
import {
  createOfficialTerrainHeightTierLedgerV1,
  finalizeOfficialMissionMarkerPlacementV1,
} from "../rule-atoms/official-deployment-geometry-rules-kernel-v1.mjs";
import { auditOfficialCompetitiveMapSpatialReachabilityV1 } from
  "./official-competitive-map-spatial-reachability-v1.mjs";

export const OFFICIAL_COMPETITIVE_MAP_SEMANTIC_RULES_GEOMETRY_V1_SCHEMA =
  "starcraft_tmg_official_competitive_map_semantic_rules_geometry_v1";
export const OFFICIAL_COMPETITIVE_MAP_SEMANTIC_TERRAIN_CERTIFICATE_V1_SCHEMA =
  "starcraft_tmg_official_competitive_map_semantic_terrain_certificate_v1";
export const OFFICIAL_COMPETITIVE_MAP_SEMANTIC_RULES_ADAPTER_VERSION = "1.0.0";

// Declared rasterization resolution of the authored contours into the
// axis-aligned cell geometry the Rules engine consumes. 0.25in is inside the
// binding's declared ±0.86in contour tolerance.
export const SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES = 250;

// Versioned explicit semantic-class → Rules classification. Nothing is
// classified implicitly; cliff edges compile into the elevation-crossing
// contract of their linked standable region, ramps into access points.
export const SEMANTIC_RULES_CLASSIFICATION_V1 = Object.freeze({
  impassable_water: Object.freeze({ terrainKind: "impassable", size: 2,
    heightTier: "ground_level", standableHorizontalSurface: false,
    blocksPlacement: true, cellSampling: "covering",
    rulesSemantics: "blocks_movement_and_placement" }),
  impassable_void: Object.freeze({ terrainKind: "impassable", size: 2,
    heightTier: "ground_level", standableHorizontalSurface: false,
    blocksPlacement: true, cellSampling: "covering",
    rulesSemantics: "blocks_movement_and_placement" }),
  impassable_structure: Object.freeze({ terrainKind: "impassable", size: 2,
    heightTier: "ground_level", standableHorizontalSurface: false,
    blocksPlacement: true, cellSampling: "covering",
    rulesSemantics: "blocks_movement_and_placement" }),
  standable_high_ground: Object.freeze({ terrainKind: "ordinary", size: 3,
    heightTier: "high_ground", standableHorizontalSurface: true,
    blocksPlacement: false, cellSampling: "inscribed",
    rulesSemantics: "standable_high_ground_surface" }),
  grass_sight: Object.freeze({ terrainKind: "grass", size: 2,
    heightTier: "ground_level", standableHorizontalSurface: false,
    blocksPlacement: false, cellSampling: "covering",
    rulesSemantics: "breaks_sight_does_not_block_movement" }),
  ordinary_cover: Object.freeze({ terrainKind: "ordinary", size: 1,
    heightTier: "ground_level", standableHorizontalSurface: false,
    blocksPlacement: false, cellSampling: "covering",
    rulesSemantics: "passable_light_cover" }),
});

const TOLERANCE = 1; // milli-inch
const MAX_CELLS_PER_REGION = 4000;
const COVERAGE_RATIO_BOUNDS = Object.freeze({ covering: [0.6, 1.75],
  inscribed: [0.55, 1.0] });

function fail(code, detail = "") {
  throw new Error(detail ? `${code}:${detail}` : code);
}
function object(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function clone(value) { return structuredClone(value); }
function fixed(value) { return Number(Number(value).toFixed(3)); }
function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) deepFreeze(child);
  return Object.freeze(value);
}
function without(value, keys) {
  return Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));
}
function seal(body, field) {
  return { ...body, [field]: hashStarcraftTmgContract(body) };
}
function milliRect(xMin, xMax, yMin, yMax) {
  return { shape: "axis_aligned_rectangle",
    minXMilliInches: Math.round(xMin), maxXMilliInches: Math.round(xMax),
    minYMilliInches: Math.round(yMin), maxYMilliInches: Math.round(yMax) };
}
function inchesRect(rect) {
  return { xMin: fixed(rect.minXMilliInches / 1000),
    xMax: fixed(rect.maxXMilliInches / 1000),
    yMin: fixed(rect.minYMilliInches / 1000),
    yMax: fixed(rect.maxYMilliInches / 1000) };
}

// ── Normalized polygon point tests (outer ring minus holes) ───────────────

function pointInRing(point, ring) {
  let inside = false;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a, a += 1) {
    const pa = ring[a];
    const pb = ring[b];
    if ((pa.y > point.y) !== (pb.y > point.y)
      && point.x < ((pb.x - pa.x) * (point.y - pa.y)) / (pb.y - pa.y) + pa.x) {
      inside = !inside;
    }
  }
  return inside;
}
function pointInPolygon(point, rings) {
  return pointInRing(point, rings[0])
    && !rings.slice(1).some((hole) => pointInRing(point, hole));
}

// ── Cell rasterization + maximal-run rectangle merge ──────────────────────

function rasterizeRegion(region, binding, sampling) {
  const resolution = SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES;
  const widthMilli = Math.round(binding.battlefield.widthInches * 1000);
  const heightMilli = Math.round(binding.battlefield.heightInches * 1000);
  const scaleX = widthMilli / binding.normalizedSpace.width;
  const scaleY = heightMilli / binding.normalizedSpace.height;
  const rings = region.geometry.rings;
  const xs = rings[0].map((point) => point.x);
  const ys = rings[0].map((point) => point.y);
  const minX = Math.max(0, Math.floor((Math.min(...xs) * scaleX) / resolution));
  const maxX = Math.min(Math.ceil(widthMilli / resolution) - 1,
    Math.ceil((Math.max(...xs) * scaleX) / resolution));
  const minY = Math.max(0, Math.floor((Math.min(...ys) * scaleY) / resolution));
  const maxY = Math.min(Math.ceil(heightMilli / resolution) - 1,
    Math.ceil((Math.max(...ys) * scaleY) / resolution));
  const columns = maxX - minX + 1;
  const rows = maxY - minY + 1;
  if (columns <= 0 || rows <= 0 || columns * rows > 4 * MAX_CELLS_PER_REGION) {
    fail("SEMANTIC_RULES_RASTER_BOUNDS_INVALID", region.regionId);
  }
  const inside = (mx, my) => pointInPolygon(
    { x: mx / scaleX, y: my / scaleY }, rings);
  const filled = [];
  for (let row = 0; row < rows; row += 1) {
    const line = new Array(columns).fill(false);
    for (let column = 0; column < columns; column += 1) {
      const x0 = (minX + column) * resolution;
      const y0 = (minY + row) * resolution;
      const x1 = x0 + resolution;
      const y1 = y0 + resolution;
      const samples = [
        [(x0 + x1) / 2, (y0 + y1) / 2], [x0, y0], [x1, y0], [x0, y1], [x1, y1],
      ];
      const hits = samples.filter(([sx, sy]) => inside(sx, sy)).length;
      line[column] = sampling === "inscribed" ? hits === samples.length : hits > 0;
    }
    filled.push(line);
  }
  // Greedy maximal-rectangle cover of the filled grid: repeatedly emit the
  // largest all-filled axis-aligned rectangle. Non-overlapping by
  // construction; keeps standable surfaces in pieces big enough for current
  // bases instead of row-sliver runs.
  const remaining = filled.map((line) => [...line]);
  const merged = [];
  for (;;) {
    // Maximal rectangle in a binary matrix via histogram stacks.
    const heights = new Array(columns).fill(0);
    let best = null;
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        heights[column] = remaining[row][column] ? heights[column] + 1 : 0;
      }
      const stack = [];
      for (let column = 0; column <= columns; column += 1) {
        const height = column < columns ? heights[column] : 0;
        let start = column;
        while (stack.length > 0 && stack[stack.length - 1].height > height) {
          const top = stack.pop();
          const area = top.height * (column - top.index);
          if (!best || area > best.area) {
            best = { area, rowStart: row - top.height + 1, rowEnd: row,
              columnStart: top.index, columnEnd: column - 1 };
          }
          start = top.index;
        }
        stack.push({ height, index: start });
      }
    }
    if (!best) break;
    for (let row = best.rowStart; row <= best.rowEnd; row += 1) {
      for (let column = best.columnStart; column <= best.columnEnd; column += 1) {
        remaining[row][column] = false;
      }
    }
    merged.push(milliRect(
      (minX + best.columnStart) * resolution,
      (minX + best.columnEnd + 1) * resolution,
      (minY + best.rowStart) * resolution,
      (minY + best.rowEnd + 1) * resolution));
    if (merged.length > MAX_CELLS_PER_REGION) {
      fail("SEMANTIC_RULES_CELL_DENOMINATOR_INVALID", region.regionId);
    }
  }
  merged.sort((left, right) => left.minYMilliInches - right.minYMilliInches
    || left.minXMilliInches - right.minXMilliInches);
  if (merged.length === 0) {
    fail("SEMANTIC_RULES_CELL_DENOMINATOR_INVALID", region.regionId);
  }
  return merged;
}

function rectsBounds(rects) {
  return milliRect(
    Math.min(...rects.map((entry) => entry.minXMilliInches)),
    Math.max(...rects.map((entry) => entry.maxXMilliInches)),
    Math.min(...rects.map((entry) => entry.minYMilliInches)),
    Math.max(...rects.map((entry) => entry.maxYMilliInches)));
}
function rectsAreaSquareInches(rects) {
  return fixed(rects.reduce((sum, entry) => sum
    + ((entry.maxXMilliInches - entry.minXMilliInches)
      * (entry.maxYMilliInches - entry.minYMilliInches)) / 1e6, 0));
}
function pointRectDistanceMilli(point, rect) {
  const x = Math.max(rect.minXMilliInches,
    Math.min(point.xMilliInches, rect.maxXMilliInches));
  const y = Math.max(rect.minYMilliInches,
    Math.min(point.yMilliInches, rect.maxYMilliInches));
  return Math.hypot(point.xMilliInches - x, point.yMilliInches - y);
}
function segmentIntersectsRectMilli(a, b, rect) {
  const dx = b.xMilliInches - a.xMilliInches;
  const dy = b.yMilliInches - a.yMilliInches;
  let minimum = 0; let maximum = 1;
  for (const [direction, offset] of [
    [-dx, a.xMilliInches - rect.minXMilliInches],
    [dx, rect.maxXMilliInches - a.xMilliInches],
    [-dy, a.yMilliInches - rect.minYMilliInches],
    [dy, rect.maxYMilliInches - a.yMilliInches],
  ]) {
    if (direction === 0) { if (offset < 0) return false; continue; }
    const ratio = offset / direction;
    if (direction < 0) minimum = Math.max(minimum, ratio);
    else maximum = Math.min(maximum, ratio);
    if (minimum > maximum) return false;
  }
  return maximum >= 0 && minimum <= 1;
}

// ── Ramp connector → Rules access point ───────────────────────────────────

function compileAccessPoint(ramp, linkedCells, binding, blockingCells = null,
  impassableCells = null) {
  const scaleX = (binding.battlefield.widthInches * 1000)
    / binding.normalizedSpace.width;
  const scaleY = (binding.battlefield.heightInches * 1000)
    / binding.normalizedSpace.height;
  const widthMilli = (ramp.geometry.widthNormalized / 1000)
    * binding.battlefield.widthInches * 1000;
  const ends = ramp.geometry.path.map((point) => ({
    xMilliInches: Math.round(point.x * scaleX),
    yMilliInches: Math.round(point.y * scaleY),
  }));
  const distanceToCells = (end) => Math.min(...linkedCells.map((cell) => (
    pointRectDistanceMilli(end, cell))));
  const highEnd = distanceToCells(ends[0]) <= distanceToCells(ends[1])
    ? ends[0] : ends[1];
  const groundEnd = highEnd === ends[0] ? ends[1] : ends[0];
  const half = widthMilli / 2;
  const widthMilliBoard = Math.round(binding.battlefield.widthInches * 1000);
  const heightMilliBoard = Math.round(binding.battlefield.heightInches * 1000);
  const footprint = milliRect(
    Math.max(0, Math.min(...ends.map((end) => end.xMilliInches)) - half),
    Math.min(widthMilliBoard,
      Math.max(...ends.map((end) => end.xMilliInches)) + half),
    Math.max(0, Math.min(...ends.map((end) => end.yMilliInches)) - half),
    Math.min(heightMilliBoard,
      Math.max(...ends.map((end) => end.yMilliInches)) + half));
  // Linkage is measured from the ramp FOOTPRINT (the connector path expanded
  // by its authored width) to the linked region's cells: the capsule must
  // reach the standable geometry within the declared contour tolerance.
  const reachMilli = Math.min(...linkedCells.map((cell) => {
    const dx = Math.max(0, cell.minXMilliInches - footprint.maxXMilliInches,
      footprint.minXMilliInches - cell.maxXMilliInches);
    const dy = Math.max(0, cell.minYMilliInches - footprint.maxYMilliInches,
      footprint.minYMilliInches - cell.maxYMilliInches);
    return Math.hypot(dx, dy);
  }));
  const linkageBoundMilli = Math.round(
    (binding.review.contourToleranceNormalized / 1000)
      * binding.battlefield.widthInches * 1000) + TOLERANCE;
  if (reachMilli > linkageBoundMilli) {
    fail("SEMANTIC_RULES_RAMP_DISCONNECTED", ramp.regionId);
  }
  let approachOutside = {
    xMilliInches: Math.max(0, Math.min(widthMilliBoard,
      groundEnd.xMilliInches + Math.round((groundEnd.xMilliInches
        - highEnd.xMilliInches) * 2))),
    yMilliInches: Math.max(0, Math.min(heightMilliBoard,
      groundEnd.yMilliInches + Math.round((groundEnd.yMilliInches
        - highEnd.yMilliInches) * 2))),
  };
  // Open-ground snap (2026-09-25, Python review): the blind ×2 extrapolation
  // can land inside an impassable body or make the approach segment cross
  // one when the ramp's ground side faces a narrow dry strip (Python SE ramp:
  // the extrapolated ray goes west into the south-centre water while dry
  // ground continues along the strip, verified on the art). In that case
  // search the eight compass directions around the ramp mouth for a point
  // that is open-standing AND whose segment to the ramp's high end crosses no
  // impassable cell; keep the extrapolated point only when nothing works, so
  // a genuinely waterlocked ramp still fails the audit closed. Previously
  // passing ramps have dry straight approaches and are unaffected.
  if (blockingCells && impassableCells) {
    const openStanding = (p) => !blockingCells.some((cell) => (
      pointInsideCell(p.xMilliInches, p.yMilliInches, cell)));
    const crosses = (a, b) => impassableCells.some((cell) => (
      segmentIntersectsRectMilli(a, b, cell)));
    if (!openStanding(approachOutside) || crosses(approachOutside, highEnd)) {
      const lengthMilli = Math.max(1000, Math.round(Math.hypot(
        groundEnd.xMilliInches - highEnd.xMilliInches,
        groundEnd.yMilliInches - highEnd.yMilliInches) * 2));
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1],
        [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const candidate = {
          xMilliInches: Math.max(0, Math.min(widthMilliBoard,
            groundEnd.xMilliInches + dx * lengthMilli)),
          yMilliInches: Math.max(0, Math.min(heightMilliBoard,
            groundEnd.yMilliInches + dy * lengthMilli)),
        };
        if (openStanding(candidate) && !crosses(candidate, highEnd)) {
          approachOutside = candidate;
          break;
        }
      }
    }
  }
  return {
    accessPointId: `semantic:${ramp.regionId}`,
    role: "ramp",
    sourceRampRegionId: ramp.regionId,
    footprint,
    gateWidthMilliInches: widthMilli,
    connects: ["ground", "high"],
    linkDistanceMilliInches: Math.round(reachMilli),
    groundApproachPath: [
      { x: fixed(approachOutside.xMilliInches / 1000),
        y: fixed(approachOutside.yMilliInches / 1000) },
      { x: fixed(highEnd.xMilliInches / 1000),
        y: fixed(highEnd.yMilliInches / 1000) },
    ],
    groundApproachPathMilli: [approachOutside, highEnd],
  };
}

// ── Compile: binding → versioned Rules geometry ───────────────────────────

export function compileOfficialCompetitiveMapSemanticRulesGeometryV1(input = {}) {
  const binding = input.binding;
  verifyOfficialCompetitiveMapSemanticGeometryBindingV1(binding);
  const regions = [];
  for (const region of binding.regions) {
    if (region.geometry.kind !== "polygon") continue;
    const classification = SEMANTIC_RULES_CLASSIFICATION_V1[region.semanticClass];
    if (!classification) {
      fail("SEMANTIC_RULES_CLASSIFICATION_MISSING", region.semanticClass);
    }
    const cells = rasterizeRegion(region, binding, classification.cellSampling);
    regions.push({
      regionId: region.regionId,
      label: region.label,
      semanticClass: region.semanticClass,
      rulesClassification: clone(classification),
      polygonAreaSquareInches: semanticRegionAreaSquareInchesV1(region, binding),
      cellAreaSquareInches: rectsAreaSquareInches(cells),
      cellRectCount: cells.length,
      footprint: rectsBounds(cells),
      footprintCells: cells,
    });
  }
  const ramps = binding.regions.filter((entry) => (
    entry.semanticClass === "ramp_access"));
  const blockingCells = regions.filter((region) => (
    region.rulesClassification.terrainKind === "impassable"
      || region.rulesClassification.standableHorizontalSurface
  )).flatMap((region) => region.footprintCells);
  const impassableCells = regions.filter((region) => (
    region.rulesClassification.terrainKind === "impassable"
  )).flatMap((region) => region.footprintCells);
  for (const region of regions) {
    if (region.semanticClass !== "standable_high_ground") continue;
    region.accessPoints = ramps.filter((ramp) => (
      ramp.linkedRegionId === region.regionId)).map((ramp) => (
      compileAccessPoint(ramp, region.footprintCells, binding,
        blockingCells, impassableCells)));
    if (region.accessPoints.length === 0) {
      fail("SEMANTIC_RULES_HIGH_GROUND_ACCESS_MISSING", region.regionId);
    }
  }
  for (const region of regions) {
    region.coverageRatio = region.polygonAreaSquareInches > 0
      ? fixed(region.cellAreaSquareInches / region.polygonAreaSquareInches)
      : 1;
    const [minimum, maximum] = COVERAGE_RATIO_BOUNDS[
      region.rulesClassification.cellSampling];
    if (region.coverageRatio < minimum || region.coverageRatio > maximum) {
      fail("SEMANTIC_RULES_CELL_COVERAGE_OUT_OF_BOUNDS",
        `${region.regionId}:${region.coverageRatio}`);
    }
  }
  const body = {
    schema: OFFICIAL_COMPETITIVE_MAP_SEMANTIC_RULES_GEOMETRY_V1_SCHEMA,
    version: OFFICIAL_COMPETITIVE_MAP_SEMANTIC_RULES_ADAPTER_VERSION,
    seedId: binding.seedId,
    bindingHash: binding.bindingHash,
    bindingGeometryHash: binding.geometryHash,
    battlefield: clone(binding.battlefield),
    cellResolutionMilliInches: SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES,
    classificationByClass: clone(SEMANTIC_RULES_CLASSIFICATION_V1),
    cliffEdgeSemantics: "cliff_edge polylines compile into the linked standable region's elevation-crossing contract: ground<->high movement is legal only through a declared access point",
    regions,
    totals: {
      regions: regions.length,
      impassableRegions: regions.filter((entry) => (
        entry.rulesClassification.terrainKind === "impassable")).length,
      standableHighGroundRegions: regions.filter((entry) => (
        entry.semanticClass === "standable_high_ground")).length,
      grassRegions: regions.filter((entry) => (
        entry.semanticClass === "grass_sight")).length,
      coverRegions: regions.filter((entry) => (
        entry.semanticClass === "ordinary_cover")).length,
      accessPoints: regions.reduce((sum, entry) => (
        sum + (entry.accessPoints || []).length), 0),
      cellRects: regions.reduce((sum, entry) => sum + entry.cellRectCount, 0),
    },
    runtimePixelInferenceUsed: false,
    rulesTruth: "semantic_map_geometry_compiled_rules_cells",
    trainingTruth: false,
  };
  return deepFreeze(seal(body, "semanticRulesGeometryHash"));
}

export function verifyOfficialCompetitiveMapSemanticRulesGeometryV1(geometry) {
  if (!object(geometry)
    || geometry.schema !== OFFICIAL_COMPETITIVE_MAP_SEMANTIC_RULES_GEOMETRY_V1_SCHEMA
    || geometry.semanticRulesGeometryHash !== hashStarcraftTmgContract(
      without(geometry, ["semanticRulesGeometryHash"]))
    || geometry.cellResolutionMilliInches
      !== SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES
    || geometry.runtimePixelInferenceUsed !== false
    || geometry.trainingTruth !== false
    || !Array.isArray(geometry.regions) || geometry.regions.length === 0) {
    fail("SEMANTIC_RULES_GEOMETRY_INVALID");
  }
  return true;
}

// ── Room-facing artifacts ─────────────────────────────────────────────────

// Per-region Rules terrain rows (milli-inch) with the cell geometry attached.
// The row's `footprint` stays the cell-union bounding envelope (viewport and
// quadrant bookkeeping); `footprintCells` is the geometry movement, placement
// and terrain-effect legality actually test.
export function createOfficialSemanticTerrainBoardRowsV1(geometry) {
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1(geometry);
  return geometry.regions.map((region) => {
    const classification = region.rulesClassification;
    const losPiece = createOfficialTerrainPieceV1({
      id: region.regionId,
      terrainKind: classification.terrainKind,
      size: classification.size,
      footprint: region.footprint,
      standableHorizontalSurface: classification.standableHorizontalSurface,
      openings: [],
    });
    return {
      ...clone(losPiece),
      id: region.regionId,
      terrainId: region.regionId,
      terrainKind: classification.terrainKind,
      size: classification.size,
      footprint: clone(region.footprint),
      originalFootprint: clone(region.footprint),
      elevation: classification.heightTier,
      heightTier: classification.heightTier,
      standableHorizontalSurface: classification.standableHorizontalSurface,
      elevationSurface: classification.standableHorizontalSurface,
      impassable: classification.terrainKind === "impassable",
      blocksPlacement: classification.blocksPlacement,
      openings: [],
      accessPoints: (region.accessPoints || []).map((accessPoint) => ({
        accessPointId: accessPoint.accessPointId,
        role: accessPoint.role,
        footprint: clone(accessPoint.footprint),
        connects: [...accessPoint.connects],
        groundApproachPath: clone(accessPoint.groundApproachPathMilli),
      })),
      adjacentElevationPairs: classification.standableHorizontalSurface
        ? [["ground", "high"]] : [],
      semanticRegionId: region.regionId,
      semanticClass: region.semanticClass,
      footprintCells: clone(region.footprintCells),
      terrainHash: losPiece.terrainHash,
      isRemoved: false,
      rulesTruth: "official_semantic_map_rules_terrain_piece",
      trainingTruth: false,
    };
  });
}

export function createOfficialSemanticSpecialTerrainAgreementV1(geometry) {
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1(geometry);
  return createOfficialSpecialTerrainAgreementV1({
    terrainEntries: geometry.regions.map((region) => ({
      terrainId: region.regionId,
      terrainKind: region.rulesClassification.terrainKind,
      adjacentElevationPairs: region.rulesClassification
        .standableHorizontalSurface ? [["ground", "high"]] : [],
      accessPoints: (region.accessPoints || []).map((accessPoint) => ({
        accessPointId: accessPoint.accessPointId,
        role: accessPoint.role,
        footprint: accessPoint.footprint,
        connects: accessPoint.connects,
      })),
    })),
  });
}

// Rect-level rows (inches) for the official game-start height-tier ledger and
// the marker placement: the marker coordinate is tested against exact cell
// geometry, never against the bounding envelope.
export function createOfficialSemanticHeightTierLedgerRowsV1(geometry) {
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1(geometry);
  return geometry.regions.flatMap((region) => (
    region.footprintCells.map((cell, index) => ({
      terrainPieceId: `${region.regionId}:cell-${index + 1}`,
      heightTier: region.rulesClassification.heightTier,
      footprint: inchesRect(cell),
      impassable: region.rulesClassification.terrainKind === "impassable",
    }))));
}

// Blocker rows (inches) for the official spatial reachability audit. Grass
// and Size-1 cover are not movement blockers and are excluded by the audit's
// own contract; high-ground rows carry their region's access points.
function reachabilityBlockerRows(geometry) {
  return geometry.regions.flatMap((region) => {
    const classification = region.rulesClassification;
    return region.footprintCells.map((cell, index) => ({
      terrainPieceId: `${region.regionId}:cell-${index + 1}`,
      size: classification.size,
      terrainKind: classification.terrainKind,
      footprint: inchesRect(cell),
      standableHorizontalSurface: classification.standableHorizontalSurface,
      accessPoints: (region.accessPoints || []).map((accessPoint) => ({
        accessPointId: accessPoint.accessPointId,
        role: accessPoint.role,
        footprint: inchesRect(accessPoint.footprint),
        connects: [...accessPoint.connects],
        groundApproachPath: clone(accessPoint.groundApproachPath),
      })),
    }));
  });
}

export function semanticMissionQuarterTargetsV1(battlefield) {
  return [["south_west", 0.25, 0.25], ["south_east", 0.75, 0.25],
    ["north_west", 0.25, 0.75], ["north_east", 0.75, 0.75]]
    .map(([quarter, x, y]) => ({ targetId: `mission-quarter-${quarter}`,
      targetKind: "mission_quarter", coordinate: {
        x: battlefield.widthInches * x, y: battlefield.heightInches * y },
      accessDistanceInches: 3 }));
}

// Deterministic preview-authority derivations. The generic quarter probes and
// edge anchors are certification-harness targets, not official task geometry:
// any probe that falls inside authored impassable or standable cell geometry
// is snapped to the NEAREST open-ground grid point (BFS over the audit's own
// 0.5in grid) and every adjustment is recorded in the certificate. Official
// mission markers and entry edges are never snapped — at
// official_task_geometry authority a conflict fails closed.
function blockingCellsForStanding(geometry) {
  return geometry.regions.filter((region) => (
    region.rulesClassification.terrainKind === "impassable"
      || region.rulesClassification.standableHorizontalSurface
  )).flatMap((region) => region.footprintCells);
}
function pointInsideCell(xMilli, yMilli, cell) {
  return xMilli >= cell.minXMilliInches && xMilli <= cell.maxXMilliInches
    && yMilli >= cell.minYMilliInches && yMilli <= cell.maxYMilliInches;
}
function nearestOpenGroundPoint(coordinate, cells, battlefield,
  openRadiusMilli = 0) {
  const step = 500;
  const widthMilli = Math.round(battlefield.widthInches * 1000);
  const heightMilli = Math.round(battlefield.heightInches * 1000);
  const start = { x: Math.round(coordinate.x * 1000),
    y: Math.round(coordinate.y * 1000) };
  const freePoint = (x, y) => x >= step && x <= widthMilli - step
    && y >= step && y <= heightMilli - step
    && !cells.some((cell) => pointInsideCell(x, y, cell));
  // openRadiusMilli > 0 additionally requires the 1-in neighbourhood to be
  // free, so enclosed pockets (e.g. a reviewed hole inside a plateau) are
  // not mistaken for usable entry ground.
  const free = openRadiusMilli > 0
    ? (x, y) => freePoint(x, y) && [[openRadiusMilli, 0], [-openRadiusMilli, 0],
      [0, openRadiusMilli], [0, -openRadiusMilli]].every(([dx, dy]) => (
      x + dx >= 0 && x + dx <= widthMilli && y + dy >= 0
        && y + dy <= heightMilli && freePoint(x + dx, y + dy)))
    : freePoint;
  if (free(start.x, start.y)) {
    return { coordinate, adjusted: false, adjustmentInches: 0 };
  }
  const visited = new Set();
  const queue = [[Math.round(start.x / step), Math.round(start.y / step), 0]];
  while (queue.length > 0) {
    const [gx, gy, depth] = queue.shift();
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nx = gx + dx;
      const ny = gy + dy;
      const key = `${nx}:${ny}`;
      if (visited.has(key)) continue;
      visited.add(key);
      const x = nx * step;
      const y = ny * step;
      if (x < 0 || x > widthMilli || y < 0 || y > heightMilli) continue;
      if (free(x, y)) {
        return { coordinate: { x: fixed(x / 1000), y: fixed(y / 1000) },
          adjusted: true,
          adjustmentInches: fixed(Math.hypot(x - start.x, y - start.y) / 1000) };
      }
      if (depth < 200) queue.push([nx, ny, depth + 1]);
    }
  }
  fail("SEMANTIC_RULES_PREVIEW_TARGET_UNAVAILABLE",
    `${coordinate.x}:${coordinate.y}`);
}
function edgeAnchor(side, cells, battlefield) {
  const step = 500;
  const widthMilli = Math.round(battlefield.widthInches * 1000);
  const heightMilli = Math.round(battlefield.heightInches * 1000);
  const inward = side === "bottom" ? step : heightMilli - step;
  const stretches = [];
  let current = null;
  for (let x = step; x <= widthMilli - step; x += step) {
    const freePoint = side === "bottom" || side === "top"
      ? !cells.some((cell) => pointInsideCell(x, inward, cell))
      : !cells.some((cell) => pointInsideCell(inward, x, cell));
    if (freePoint) {
      current = current ? { start: current.start, end: x } : { start: x, end: x };
    } else if (current) {
      stretches.push(current);
      current = null;
    }
  }
  if (current) stretches.push(current);
  if (stretches.length === 0) {
    fail("SEMANTIC_RULES_PREVIEW_ANCHOR_UNAVAILABLE", side);
  }
  stretches.sort((left, right) => (right.end - right.start)
    - (left.end - left.start) || left.start - right.start);
  const widest = stretches[0];
  const along = fixed(((widest.start + widest.end) / 2) / 1000);
  return side === "bottom" ? { x: along, y: 0 }
    : { x: along, y: battlefield.heightInches };
}

export function deriveOfficialSemanticPreviewTaskGeometryV1(geometry) {
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1(geometry);
  const cells = blockingCellsForStanding(geometry);
  const battlefield = geometry.battlefield;
  const quarterTargets = semanticMissionQuarterTargetsV1(battlefield);
  const targetDerivations = quarterTargets.map((target) => {
    const derived = nearestOpenGroundPoint(target.coordinate, cells, battlefield);
    return { targetId: target.targetId, targetKind: target.targetKind,
      requestedCoordinate: target.coordinate,
      coordinate: derived.coordinate, adjusted: derived.adjusted,
      adjustmentInches: derived.adjustmentInches,
      accessDistanceInches: target.accessDistanceInches };
  });
  return {
    areaTargets: targetDerivations.map((entry) => ({
      targetId: entry.targetId, targetKind: entry.targetKind,
      coordinate: entry.coordinate,
      accessDistanceInches: entry.accessDistanceInches })),
    entryAnchorsBySide: {
      south: edgeAnchor("bottom", cells, battlefield),
      north: edgeAnchor("top", cells, battlefield),
    },
    derivations: {
      targets: targetDerivations,
      anchorsDerivedFromWidestOpenEdgeStretch: true,
      officialTaskGeometryNeverAdjusted: true,
    },
  };
}

// ── Certify: deterministic geometry/topology/rules audits ─────────────────

export function certifyOfficialCompetitiveMapSemanticTerrainV1(input = {}) {
  const binding = input.binding;
  verifyOfficialCompetitiveMapSemanticGeometryBindingV1(binding);
  const geometry = input.semanticRulesGeometry
    || compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1(geometry);
  if (geometry.bindingHash !== binding.bindingHash) {
    fail("SEMANTIC_RULES_CERTIFICATE_BINDING_MISMATCH", binding.seedId);
  }
  const auditAuthority = String(input.auditAuthority || "map_topology_preview");
  if (!["official_task_geometry", "map_topology_preview"].includes(auditAuthority)) {
    fail("SEMANTIC_RULES_CERTIFICATE_AUTHORITY_INVALID", auditAuthority);
  }
  const classSeparation = auditSemanticGeometryClassSeparationV1(binding);
  if (!classSeparation.overlapFree) {
    fail("SEMANTIC_RULES_CLASS_SEPARATION_FAILED",
      classSeparation.violations.join(","));
  }
  // Access topology: every standable region keeps at least one ramp whose
  // approach path from open ground never crosses an impassable cell.
  const impassableCells = geometry.regions.filter((region) => (
    region.rulesClassification.terrainKind === "impassable"
  )).flatMap((region) => region.footprintCells.map((cell) => ({
    regionId: region.regionId, cell })));
  const accessTopology = geometry.regions.filter((region) => (
    region.semanticClass === "standable_high_ground"
  )).map((region) => {
    const ramps = binding.regions.filter((entry) => (
      entry.semanticClass === "ramp_access"
        && entry.linkedRegionId === region.regionId));
    const audits = (region.accessPoints || []).map((accessPoint) => {
      const ramp = ramps.find((entry) => (
        `semantic:${entry.regionId}` === accessPoint.accessPointId));
      if (!ramp) fail("SEMANTIC_RULES_ACCESS_TOPOLOGY_INVALID", region.regionId);
      const [outside, inside] = accessPoint.groundApproachPathMilli;
      const crossed = impassableCells.filter((entry) => (
        segmentIntersectsRectMilli(outside, inside, entry.cell)));
      if (crossed.length > 0) {
        fail("SEMANTIC_RULES_RAMP_APPROACH_BLOCKED",
          `${accessPoint.accessPointId}:${crossed[0].regionId}`);
      }
      return { accessPointId: accessPoint.accessPointId,
        sourceRampRegionId: accessPoint.sourceRampRegionId,
        linkedRegionId: region.regionId,
        approachClearOfImpassableCells: true };
    });
    return { regionId: region.regionId, accessPointCount: audits.length,
      audits };
  });
  const preview = input.entryEdgesBySide || input.entryAnchorsBySide
    || input.areaTargets || input.missionMarkers
    ? null
    : deriveOfficialSemanticPreviewTaskGeometryV1(geometry);
  const reachabilityAudit = auditOfficialCompetitiveMapSpatialReachabilityV1({
    seedId: binding.seedId,
    auditAuthority,
    battlefield: clone(binding.battlefield),
    // Ticket 24 / Slice 254-R8-11 (opt-in, default byte-identical): the room
    // freeze passes a marker-support-unique terrain view (rectangular
    // plateaus merged to one standable piece so a marker on a cell corner of
    // the 0.25in raster keeps exactly ONE support — the plateau is one
    // physical surface). Default remains the per-cell rows.
    terrainPieces: input.reachabilityTerrainPieces
      || reachabilityBlockerRows(geometry),
    // Opt-in ramp portals (elevation changes only through access points) so
    // platform-dominant maps (e.g. Andromeda decks) audit their true
    // connectivity. Absent = ground-layer-only audit, unchanged.
    elevationPortals: input.elevationPortals,
    diagnosticSink: input.reachabilityDiagnosticSink,
    baseProfiles: input.baseProfiles,
    entryEdgesBySide: input.entryEdgesBySide,
    entryAnchorsBySide: input.entryAnchorsBySide || preview?.entryAnchorsBySide,
    missionMarkers: input.missionMarkers || [],
    areaTargets: input.areaTargets || preview?.areaTargets
      || semanticMissionQuarterTargetsV1(binding.battlefield),
  });
  // Semantic-map preview certification policy v2 (user ruling 2026-09-26,
  // contract correction): the five-chassis circumscribed-circle entry matrix
  // (`everyBaseEntersBothSides`) is a per-chassis DIAGNOSTIC, honestly
  // reported and never forced — universal chassis connectivity is explicitly
  // not required. The certificate fails closed unless every SIDE is
  // enterable by at least one current base, every required target is
  // reachable by at least one current base, and at least one current base
  // connects opposing sides. Roster-level acceptance (the selected army's
  // real bases entering both sides and reaching the mission markers) is
  // verified by the room acceptance gate against this audit's per-chassis
  // matrix. Art-accurate contours never get widened to force universal
  // large-base transit: when a measured passage is physically narrower than
  // a chassis, that base's connectivity is reported false in the chassis
  // matrix instead of invented away (Lost Temple's mask-traced southwest
  // pinch and Xel'naga Caverns' SE lake channel are the concrete exemplars).
  const chassisMatrix = reachabilityAudit.baseProfileAudits.map((entry) => ({
    baseId: entry.baseId,
    clearanceRadiusInches: entry.clearanceRadiusInches,
    turningDiameterInches: entry.turningDiameterInches,
    allSidesCanEnter: entry.allSidesCanEnter,
    opposingSidesConnected: entry.opposingSidesConnected,
    allRequiredTargetsReachable: entry.allRequiredTargetsReachable,
  }));
  const connectedBaseIds = chassisMatrix.filter((entry) => (
    entry.opposingSidesConnected)).map((entry) => entry.baseId);
  const everySideEnterableByAtLeastOneCurrentBase = reachabilityAudit.sideIds
    .every((sideId) => reachabilityAudit.baseProfileAudits.some((base) => (
      base.sideAudits.find((side) => side.sideId === sideId)
        ?.legalEntryWitnessCount > 0)));
  const previewPolicy = {
    policyId: "semantic_map_preview_certification_v2",
    // Diagnostic (Medium): legacy v1 hard leg, now reported only.
    everyBaseEntersBothSides: reachabilityAudit.everyEntrySegmentUsable,
    everySideEnterableByAtLeastOneCurrentBase,
    everyRequiredTargetReachableByAtLeastOneCurrentBase:
      reachabilityAudit.everyRequiredTargetReachableByAtLeastOneCurrentBase,
    opposingSidesConnectedBaseIds: connectedBaseIds,
    opposingSidesConnectedByAtLeastOneCurrentBase: connectedBaseIds.length > 0,
    strictUniversalConnectivityForEveryCurrentBase:
      reachabilityAudit.opposingSidesConnectedForEveryCurrentBase,
    strictAuditSpatialReachabilityCertified:
      reachabilityAudit.spatialReachabilityCertified,
  };
  if (!previewPolicy.everySideEnterableByAtLeastOneCurrentBase
    || !previewPolicy.everyRequiredTargetReachableByAtLeastOneCurrentBase
    || !previewPolicy.opposingSidesConnectedByAtLeastOneCurrentBase) {
    const failedLegs = [
      ...(!previewPolicy.everySideEnterableByAtLeastOneCurrentBase
        ? ["entry_side"] : []),
      ...(!previewPolicy.opposingSidesConnectedByAtLeastOneCurrentBase
        ? ["opposing_sides"] : []),
      ...reachabilityAudit.targetReachabilityBySide.flatMap((side) => (
        side.targets.filter((target) => (
          !target.reachableByAtLeastOneCurrentBase)).map((target) => (
          `target_${side.sideId}_${target.targetId}`)))),
    ];
    const error = new Error(`SEMANTIC_RULES_REACHABILITY_FAILED:${
      binding.seedId}:${failedLegs.join(",")}`);
    // The certificate still rejects exactly the same geometry. Preserve the
    // already-computed per-chassis audit for an offline failure report so an
    // author can repair the contour/portal instead of guessing at a marker.
    Object.defineProperty(error, "reachabilityAudit", {
      value: reachabilityAudit, enumerable: false });
    throw error;
  }
  const boardRows = createOfficialSemanticTerrainBoardRowsV1(geometry);
  const ledgerRows = createOfficialSemanticHeightTierLedgerRowsV1(geometry);
  let terrainHeightTierLedger = null;
  let missionMarkerPlacement = null;
  if (input.deploymentGeometryBinding) {
    terrainHeightTierLedger = createOfficialTerrainHeightTierLedgerV1({
      deploymentGeometryBinding: input.deploymentGeometryBinding,
      terrainPieces: ledgerRows,
    });
    missionMarkerPlacement = finalizeOfficialMissionMarkerPlacementV1({
      deploymentGeometryBinding: input.deploymentGeometryBinding,
      terrainHeightTierLedger,
    });
  }
  const body = {
    schema: OFFICIAL_COMPETITIVE_MAP_SEMANTIC_TERRAIN_CERTIFICATE_V1_SCHEMA,
    version: OFFICIAL_COMPETITIVE_MAP_SEMANTIC_RULES_ADAPTER_VERSION,
    seedId: binding.seedId,
    auditAuthority,
    bindingHash: binding.bindingHash,
    bindingGeometryHash: binding.geometryHash,
    semanticRulesGeometryHash: geometry.semanticRulesGeometryHash,
    battlefield: clone(binding.battlefield),
    cellResolutionMilliInches: SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES,
    classificationByClass: clone(SEMANTIC_RULES_CLASSIFICATION_V1),
    decompositionByRegion: geometry.regions.map((region) => ({
      regionId: region.regionId,
      semanticClass: region.semanticClass,
      rulesClassification: clone(region.rulesClassification),
      polygonAreaSquareInches: region.polygonAreaSquareInches,
      cellAreaSquareInches: region.cellAreaSquareInches,
      coverageRatio: region.coverageRatio,
      cellRectCount: region.cellRectCount,
    })),
    terrainPieces: boardRows,
    heightTierLedgerRows: ledgerRows,
    accessTopology,
    everyStandableHighGroundReachableThroughDeclaredRamp: true,
    classSeparation: { overlapFree: true,
      auditedPairs: "impassable x standable/cover/grass + impassable x impassable" },
    spatialReachabilityAudit: reachabilityAudit,
    spatialReachabilityAuditHash: reachabilityAudit.auditHash,
    previewCertificationPolicy: previewPolicy,
    chassisMatrix,
    previewTaskGeometryDerivations: preview?.derivations || null,
    missionMarkerAndQuarterTargetsReachableByAtLeastOneCurrentBase:
      reachabilityAudit.everyRequiredTargetReachableByAtLeastOneCurrentBase,
    terrainHeightTierLedgerHash: terrainHeightTierLedger?.ledgerHash || null,
    missionMarkerPlacementHash: missionMarkerPlacement?.placementHash || null,
    balancedTerrainSetupCertification: "not_applicable_semantic_map_geometry_v1",
    lineOfSightGeometry: "compiled_cell_geometry_adapter_los_v1",
    runtimePixelInferenceUsed: false,
    rulesTruth: "semantic_map_geometry_rules_terrain_certified",
    trainingTruth: false,
  };
  const certificate = deepFreeze(seal(body, "certificateHash"));
  return {
    certificate,
    terrainPieces: boardRows,
    specialTerrainAgreement: createOfficialSemanticSpecialTerrainAgreementV1(geometry),
    terrainHeightTierLedger,
    missionMarkerPlacement,
  };
}

export function verifyOfficialCompetitiveMapSemanticTerrainCertificateV1(
  certificate) {
  const policy = certificate?.previewCertificationPolicy;
  // v1 (legacy, pre-2026-09-26): every base entering both sides was a hard
  // leg. v2 (user ruling 2026-09-26): that five-chassis matrix is diagnostic;
  // the hard legs are per-side entry by at least one current base, target
  // reachability by at least one current base, and opposing-side connection
  // by at least one current base. Both shapes verify; v1 certificates keep
  // their stricter recorded truth.
  const policyValid = policy?.policyId === "semantic_map_preview_certification_v1"
    ? policy.everyBaseEntersBothSides === true
      && policy.everyRequiredTargetReachableByAtLeastOneCurrentBase === true
      && policy.opposingSidesConnectedByAtLeastOneCurrentBase === true
    : policy?.policyId === "semantic_map_preview_certification_v2"
      ? typeof policy.everyBaseEntersBothSides === "boolean"
        && policy.everySideEnterableByAtLeastOneCurrentBase === true
        && policy.everyRequiredTargetReachableByAtLeastOneCurrentBase === true
        && policy.opposingSidesConnectedByAtLeastOneCurrentBase === true
      : false;
  if (!object(certificate)
    || certificate.schema
      !== OFFICIAL_COMPETITIVE_MAP_SEMANTIC_TERRAIN_CERTIFICATE_V1_SCHEMA
    || certificate.certificateHash !== hashStarcraftTmgContract(
      without(certificate, ["certificateHash"]))
    || certificate.spatialReachabilityAuditHash
      !== certificate.spatialReachabilityAudit?.auditHash
    || !policyValid
    || certificate.previewCertificationPolicy
      .strictAuditSpatialReachabilityCertified
      !== certificate.spatialReachabilityAudit.spatialReachabilityCertified
    || !Array.isArray(certificate.chassisMatrix)
    || certificate.chassisMatrix.length === 0
    || certificate.everyStandableHighGroundReachableThroughDeclaredRamp !== true
    || certificate.classSeparation?.overlapFree !== true
    || certificate.missionMarkerAndQuarterTargetsReachableByAtLeastOneCurrentBase
      !== true
    || !Array.isArray(certificate.terrainPieces)
    || certificate.terrainPieces.length === 0
    || certificate.runtimePixelInferenceUsed !== false
    || certificate.trainingTruth !== false) {
    fail("SEMANTIC_RULES_CERTIFICATE_INVALID");
  }
  return true;
}

// Resolve the authored binding for a seed through the standard catalogue.
export function getOfficialCompetitiveMapSemanticBindingForSeedV1(seedId,
  input = {}) {
  const catalogue = createOfficialCompetitiveMapSemanticGeometryCatalogueV1(input);
  return getOfficialCompetitiveMapSemanticGeometryV1(catalogue, seedId);
}

// Snap a certification-harness probe (deployment anchor or zone target) that
// landed inside authored impassable/standable cell geometry to the nearest
// open-ground point, recording the adjustment. This is the same documented
// preview-authority rule deriveOfficialSemanticPreviewTaskGeometryV1 applies
// to its own probes: harness coordinates may be derived, official task
// geometry never is.
export function snapSemanticMapPreviewCoordinateV1(geometry, coordinate,
  input = {}) {
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1(geometry);
  const openRadiusMilli = Math.round(Number(input.openRadiusInches || 0)
    * 1000);
  const derived = nearestOpenGroundPoint(
    { x: Number(coordinate?.x ?? coordinate?.xInches),
      y: Number(coordinate?.y ?? coordinate?.yInches) },
    blockingCellsForStanding(geometry), geometry.battlefield, openRadiusMilli);
  return { coordinate: derived.coordinate, adjusted: derived.adjusted,
    adjustmentInches: derived.adjustmentInches };
}

// ── Adapter-level spatial queries over compiled cell geometry ─────────────
//
// The official terrain/LOS kernel defers the "grass", "impassable" and "ramp"
// terrain kinds (TERRAIN_LOS_DEFERRED_TERRAIN_KIND, production-quarantined).
// Until the kernels take those kinds over, the integration seam owns a narrow
// deterministic query contract over the compiled milli-inch cell geometry:
//
//   movement: impassable cells block path sweep and endpoint placement;
//     standable high-ground cells may be entered or crossed only through the
//     region's declared access-point footprints (cliff edges block elevation
//     crossing); grass and Size-1 cover never block movement.
//   line of sight: impassable_structure cells are solid and block; water and
//     void are open and never block sight (they block movement only); grass
//     cells break sight across them unless the attacker or the target stands
//     inside the same grass region; a standable high-ground body blocks
//     ground-to-ground sight across itself unless the attacker or the target
//     is supported by that region (its own top surface is excluded).
//
// Every result is machine-readable, names its witnesses, and never claims
// Rules-kernel authority: rulesTruth is adapter_spatial_query_semantic_geometry
// and trainingTruth stays false.

export const SEMANTIC_MAP_SPATIAL_QUERY_V1_SCHEMA =
  "starcraft_tmg_semantic_map_spatial_query_result_v1";

function cellsByClass(geometry, predicate) {
  return geometry.regions.filter((region) => predicate(region))
    .flatMap((region) => region.footprintCells.map((cell) => ({
      regionId: region.regionId, semanticClass: region.semanticClass, cell })));
}
function inchesToMilliPoint(coordinate) {
  const x = Number(coordinate?.x);
  const y = Number(coordinate?.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    fail("SEMANTIC_RULES_QUERY_COORDINATE_INVALID", JSON.stringify(coordinate));
  }
  return { xMilliInches: Math.round(x * 1000), yMilliInches: Math.round(y * 1000) };
}
function segmentsCrossCell(a, b, entry, inflateMilli = 0) {
  return segmentIntersectsRectMilli(a, b, {
    minXMilliInches: entry.cell.minXMilliInches - inflateMilli,
    maxXMilliInches: entry.cell.maxXMilliInches + inflateMilli,
    minYMilliInches: entry.cell.minYMilliInches - inflateMilli,
    maxYMilliInches: entry.cell.maxYMilliInches + inflateMilli,
  });
}
function pointInCellEntry(point, entry) {
  return pointInsideCell(point.xMilliInches, point.yMilliInches, entry.cell);
}

export function querySemanticMapTerrainEffectV1(geometry, coordinate) {
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1(geometry);
  const point = inchesToMilliPoint(coordinate);
  const hits = geometry.regions.map((region) => ({
    regionId: region.regionId, semanticClass: region.semanticClass,
    rulesSemantics: region.rulesClassification.rulesSemantics,
    cells: region.footprintCells.filter((cell) => pointInsideCell(
      point.xMilliInches, point.yMilliInches, cell)).length,
  })).filter((entry) => entry.cells > 0);
  const has = (klass) => hits.some((entry) => entry.semanticClass === klass);
  const impassable = hits.some((entry) => (
    entry.semanticClass === "impassable_water"
      || entry.semanticClass === "impassable_void"
      || entry.semanticClass === "impassable_structure"));
  const standable = has("standable_high_ground");
  const body = {
    schema: SEMANTIC_MAP_SPATIAL_QUERY_V1_SCHEMA,
    queryKind: "terrain_effect_at_point",
    coordinate: { x: fixed(point.xMilliInches / 1000),
      y: fixed(point.yMilliInches / 1000) },
    regions: hits.map(({ cells, ...entry }) => entry),
    elevation: standable ? "high" : "ground",
    movementBlocked: impassable,
    placementBlocked: impassable,
    sightBroken: has("grass_sight"),
    coverGranted: has("ordinary_cover"),
    standableSurface: standable,
    rulesTruth: "adapter_spatial_query_semantic_geometry",
    trainingTruth: false,
  };
  return deepFreeze(seal(body, "queryHash"));
}

export function evaluateSemanticMapMovementLegalityV1(geometry, input = {}) {
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1(geometry);
  const path = (input.path || []).map(inchesToMilliPoint);
  if (path.length < 2 || path.length > 64) {
    fail("SEMANTIC_RULES_QUERY_PATH_INVALID", String(path.length));
  }
  const inflate = Math.round(Number(input.clearanceRadiusInches || 0) * 1000);
  if (!Number.isFinite(inflate) || inflate < 0) {
    fail("SEMANTIC_RULES_QUERY_CLEARANCE_INVALID");
  }
  const impassable = cellsByClass(geometry, (region) => (
    region.rulesClassification.terrainKind === "impassable"));
  const standableRegions = geometry.regions.filter((region) => (
    region.semanticClass === "standable_high_ground"));
  const violations = [];
  for (let index = 0; index < path.length - 1; index += 1) {
    const a = path[index];
    const b = path[index + 1];
    for (const entry of impassable) {
      if (segmentsCrossCell(a, b, entry, inflate)) {
        violations.push({ code: "path_crosses_impassable_terrain",
          segment: index, regionId: entry.regionId,
          semanticClass: entry.semanticClass });
      }
    }
    for (const region of standableRegions) {
      const cells = region.footprintCells.map((cell) => ({
        regionId: region.regionId, cell }));
      const aInside = cells.some((entry) => pointInCellEntry(a, entry));
      const bInside = cells.some((entry) => pointInCellEntry(b, entry));
      const crosses = cells.some((entry) => segmentsCrossCell(a, b, entry, 0));
      if (!crosses) continue;
      // A segment touching the standable body is legal only when it travels
      // through a declared access point or both endpoints already stand on
      // the surface (on-plateau movement).
      if (aInside && bInside) continue;
      const throughAccess = (region.accessPoints || []).some((accessPoint) => (
        segmentIntersectsRectMilli(a, b, accessPoint.footprint)));
      if (!throughAccess) {
        violations.push({ code: "elevation_crossing_outside_declared_access_point",
          segment: index, regionId: region.regionId,
          semanticClass: "standable_high_ground" });
      }
    }
  }
  const endpoint = path.at(-1);
  const endpointHit = impassable.find((entry) => pointInCellEntry(endpoint, entry));
  if (endpointHit) {
    violations.push({ code: "endpoint_overlaps_impassable_terrain",
      segment: path.length - 1, regionId: endpointHit.regionId,
      semanticClass: endpointHit.semanticClass });
  }
  const endpointEffect = querySemanticMapTerrainEffectV1(geometry, {
    x: endpoint.xMilliInches / 1000, y: endpoint.yMilliInches / 1000 });
  const body = {
    schema: SEMANTIC_MAP_SPATIAL_QUERY_V1_SCHEMA,
    queryKind: "movement_legality",
    path: path.map((point) => ({ x: fixed(point.xMilliInches / 1000),
      y: fixed(point.yMilliInches / 1000) })),
    clearanceRadiusInches: fixed(inflate / 1000),
    legal: violations.length === 0,
    violations,
    endpointElevation: endpointEffect.elevation,
    endpointRegions: endpointEffect.regions,
    grassAndCoverNeverBlockMovement: true,
    highGroundCrossingRequiresDeclaredAccessPoint: true,
    rulesTruth: "adapter_spatial_query_semantic_geometry",
    trainingTruth: false,
  };
  return deepFreeze(seal(body, "queryHash"));
}

export function evaluateSemanticMapLineOfSightV1(geometry, input = {}) {
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1(geometry);
  const attacker = {
    point: inchesToMilliPoint(input.attacker),
    supportedRegionId: input.attacker?.supportedRegionId
      ? String(input.attacker.supportedRegionId) : null,
  };
  const target = {
    point: inchesToMilliPoint(input.target),
    supportedRegionId: input.target?.supportedRegionId
      ? String(input.target.supportedRegionId) : null,
  };
  const assessments = [];
  for (const region of geometry.regions) {
    const klass = region.semanticClass;
    if (!["impassable_water", "impassable_void", "impassable_structure",
      "standable_high_ground", "grass_sight"].includes(klass)) continue;
    const cells = region.footprintCells.map((cell) => ({
      regionId: region.regionId, cell }));
    const crosses = cells.some((entry) => segmentsCrossCell(
      attacker.point, target.point, entry, 0));
    if (!crosses) continue;
    const attackerInside = cells.some((entry) => pointInCellEntry(
      attacker.point, entry));
    const targetInside = cells.some((entry) => pointInCellEntry(
      target.point, entry));
    let blocks = false;
    let reason = null;
    if (klass === "impassable_structure") {
      blocks = true;
      reason = "solid_structure_blocks_sight";
    } else if (klass === "grass_sight") {
      blocks = !(attackerInside || targetInside);
      reason = blocks ? "grass_breaks_sight_across_region" : null;
    } else if (klass === "standable_high_ground") {
      const supported = attacker.supportedRegionId === region.regionId
        || target.supportedRegionId === region.regionId;
      blocks = !supported;
      reason = blocks ? "high_ground_body_blocks_ground_to_ground_sight" : null;
    }
    // impassable_water and impassable_void are open: they never block sight.
    assessments.push({ regionId: region.regionId, semanticClass: klass,
      blocksLineOfSight: blocks, reason });
  }
  const blockers = assessments.filter((entry) => entry.blocksLineOfSight);
  const body = {
    schema: SEMANTIC_MAP_SPATIAL_QUERY_V1_SCHEMA,
    queryKind: "line_of_sight",
    attacker: { x: fixed(attacker.point.xMilliInches / 1000),
      y: fixed(attacker.point.yMilliInches / 1000),
      supportedRegionId: attacker.supportedRegionId },
    target: { x: fixed(target.point.xMilliInches / 1000),
      y: fixed(target.point.yMilliInches / 1000),
      supportedRegionId: target.supportedRegionId },
    visible: blockers.length === 0,
    blockingRegionIds: blockers.map((entry) => entry.regionId),
    assessments,
    waterAndVoidNeverBlockSight: true,
    grassBreaksSightAcrossRegion: true,
    supportedHighGroundSurfaceExcluded: true,
    officialKernelDeferredKindsOwnedByAdapter: ["grass", "impassable", "ramp"],
    rulesTruth: "adapter_spatial_query_semantic_geometry",
    trainingTruth: false,
  };
  return deepFreeze(seal(body, "queryHash"));
}

export function verifySemanticMapSpatialQueryResultV1(result) {
  if (!object(result) || result.schema !== SEMANTIC_MAP_SPATIAL_QUERY_V1_SCHEMA
    || result.queryHash !== hashStarcraftTmgContract(without(result, ["queryHash"]))
    || !["terrain_effect_at_point", "movement_legality", "line_of_sight"]
      .includes(result.queryKind)
    || result.rulesTruth !== "adapter_spatial_query_semantic_geometry"
    || result.trainingTruth !== false) {
    fail("SEMANTIC_RULES_QUERY_RESULT_INVALID");
  }
  return true;
}
