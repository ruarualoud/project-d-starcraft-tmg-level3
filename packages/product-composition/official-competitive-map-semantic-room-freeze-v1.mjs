#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-11 — semantic competitive-map room freeze.
 *
 * The Room-factory wiring for registered semantic maps (user-authorized
 * 2026-09-26). The existing two-layer room freeze certifies a GENERIC
 * premade balanced-terrain layout (alternating placement, quadrant
 * distribution, centre-significant piece, fire lanes) — those invariants
 * are category-specific to rectangular premade arrangements and fail for
 * real map art terrain (R8-10 matrix: 5 Standard maps). This module
 * certifies the SAME-version semantic map terrain instead, with its own
 * named invariants, all produced by official factories/kernels:
 *
 *   - board terrain contract: impassable/grass/cover cells, cliff-rim bands
 *     and ramp gates from the committed semantic binding (the overlay
 *     builder moved here from scripts/support; the support module re-exports
 *     it for the R8-9 gate);
 *   - official special-terrain agreement (setup-time, denominator-complete);
 *   - official height-tier ledger with marker-seam packing: ledger rows are
 *     deterministically re-segmented so every mission marker coordinate has
 *     exactly ONE support row (repairs the recorded Python centre-marker
 *     seam ambiguity without editing the kernel);
 *   - official mission marker placement (fail-closed on impassable);
 *   - the SAME official spatial reachability audit as the two-layer freeze
 *     (official_task_geometry authority, full base profiles, entry edges,
 *     mission markers + quarter areas) over a per-region terrain view:
 *     impassable regions are blockers, each standable high-ground region is
 *     ONE standable piece carrying all its ramp access points — the model
 *     the audit was designed for;
 *   - the semantic terrain certificate (class separation + access topology).
 *
 * The freeze records the superseded two-layer failure code when known by the
 * caller (never hidden). Balanced-layout-only invariants are explicitly
 * recorded notApplicableWithReason, not silently skipped.
 *
 * No Rules-atom/source-data edits; pixels never become gameplay truth.
 */

import { hashStarcraftTmgContract } from
  "../authoritative-engine/referee-crypto-v1.mjs";
import { createOfficialTerrainPieceV1 } from
  "../rule-atoms/official-terrain-los-rules-kernel-v1.mjs";
import { createOfficialSpecialTerrainAgreementV1 } from
  "../rule-atoms/official-special-terrain-rules-kernel-v1.mjs";
import { createOfficialTerrainHeightTierLedgerV1,
  finalizeOfficialMissionMarkerPlacementV1,
  verifyOfficialDeploymentGeometryBindingV1 } from
  "../rule-atoms/official-deployment-geometry-rules-kernel-v1.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1,
  verifyOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "./official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  certifyOfficialCompetitiveMapSemanticTerrainV1,
  createOfficialSemanticHeightTierLedgerRowsV1,
  snapSemanticMapPreviewCoordinateV1,
  verifyOfficialCompetitiveMapSemanticTerrainCertificateV1 } from
  "./official-competitive-map-semantic-rules-adapter-v1.mjs";
import { getOfficialCompetitiveMapTabletopAdapterV1 } from
  "./official-competitive-map-tabletop-adapter-v1.mjs";
import { SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES } from
  "./official-competitive-map-semantic-rules-adapter-v1.mjs";

export const OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ROOM_FREEZE_V1_SCHEMA =
  "starcraft_tmg_competitive_map_semantic_room_freeze_v1";
export const OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ROOM_FREEZE_V1_VERSION = "1.0.0";
export const SEMANTIC_ROOM_OVERLAY_V1_SCHEMA =
  "starcraft_tmg_ticket_24_r8_9_semantic_room_overlay_receipt_v1";
export const SEMANTIC_ROOM_OVERLAY_V1_VERSION = "1.0.0";

const CELL = SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES; // 250 milli-inch
const GATE_MARGIN_MILLI = 1000; // 1in safety margin around the ramp capsule

function fail(code, detail = "") {
  throw new Error(detail ? `${code}:${detail}` : code);
}
function object(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function clone(value) { return structuredClone(value); }
function without(value, keys) {
  return Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));
}
function fixed(value) { return Number(Number(value).toFixed(3)); }
function freezeDeep(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) freezeDeep(child);
  return Object.freeze(value);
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
function inflate(rect, byMilli) {
  return milliRect(rect.minXMilliInches - byMilli, rect.maxXMilliInches + byMilli,
    rect.minYMilliInches - byMilli, rect.maxYMilliInches + byMilli);
}
function rectsIntersect(a, b) {
  return a.minXMilliInches < b.maxXMilliInches && a.maxXMilliInches > b.minXMilliInches
    && a.minYMilliInches < b.maxYMilliInches && a.maxYMilliInches > b.minYMilliInches;
}
function rectBounds(rects) {
  return milliRect(Math.min(...rects.map((entry) => entry.minXMilliInches)),
    Math.max(...rects.map((entry) => entry.maxXMilliInches)),
    Math.min(...rects.map((entry) => entry.minYMilliInches)),
    Math.max(...rects.map((entry) => entry.maxYMilliInches)));
}

// Expand a region's merged cell rectangles back to the 0.25in grid.
function regionGridCells(region) {
  const cells = [];
  for (const rect of region.footprintCells) {
    for (let column = rect.minXMilliInches / CELL;
      column < rect.maxXMilliInches / CELL; column += 1) {
      for (let row = rect.minYMilliInches / CELL;
        row < rect.maxYMilliInches / CELL; row += 1) {
        cells.push({ column, row, rect: milliRect(column * CELL, (column + 1) * CELL,
          row * CELL, (row + 1) * CELL) });
      }
    }
  }
  return cells;
}

// Rim = grid cells with at least one 4-neighbour outside the region.
function rimCellsOf(cells) {
  const keys = new Set(cells.map((entry) => `${entry.column}:${entry.row}`));
  return cells.filter((entry) => (
    [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (
      !keys.has(`${entry.column + dx}:${entry.row + dy}`)))));
}

// Merge remaining rim cells into row-run rectangles (fewer pieces).
function rowRunMerge(cells) {
  const byRow = new Map();
  for (const cell of cells) {
    const row = byRow.get(cell.row) || [];
    row.push(cell.column);
    byRow.set(cell.row, row);
  }
  const rects = [];
  for (const [row, columns] of [...byRow.entries()].sort((a, b) => a[0] - b[0])) {
    const sorted = [...columns].sort((a, b) => a - b);
    let start = sorted[0];
    let previous = sorted[0];
    for (const column of sorted.slice(1)) {
      if (column !== previous + 1) {
        rects.push(milliRect(start * CELL, (previous + 1) * CELL, row * CELL,
          (row + 1) * CELL));
        start = column;
      }
      previous = column;
    }
    rects.push(milliRect(start * CELL, (previous + 1) * CELL, row * CELL,
      (row + 1) * CELL));
  }
  return rects;
}

function boardRow(piece, extra) {
  return {
    ...clone(piece),
    id: piece.id, terrainId: piece.id,
    terrainKind: piece.terrainKind, size: piece.size,
    footprint: clone(piece.footprint), originalFootprint: clone(piece.footprint),
    elevation: extra.heightTier, heightTier: extra.heightTier,
    standableHorizontalSurface: piece.standableHorizontalSurface,
    elevationSurface: piece.standableHorizontalSurface,
    impassable: piece.terrainKind === "impassable",
    blocksPlacement: extra.blocksPlacement,
    openings: [],
    accessPoints: clone(extra.accessPoints || []),
    adjacentElevationPairs: clone(extra.adjacentElevationPairs || []),
    semanticRegionId: extra.semanticRegionId,
    semanticClass: extra.semanticClass,
    overlayRole: extra.overlayRole,
    isRemoved: false,
    rulesTruth: piece.rulesTruth,
    trainingTruth: false,
  };
}

export function buildOfficialSemanticRoomTerrainOverlayV1(input = {}) {
  const binding = input.binding;
  const geometry = input.geometry;
  if (!binding || !geometry
    || geometry.schema
      !== "starcraft_tmg_official_competitive_map_semantic_rules_geometry_v1"
    || geometry.bindingHash !== binding.bindingHash) {
    fail("SEMANTIC_ROOM_OVERLAY_INPUT_INVALID");
  }
  const rows = [];
  const agreementEntries = [];
  const ledgerRows = [];
  const gateIndex = [];
  const pushPiece = (id, { terrainKind, size, heightTier, standable, footprint,
    blocksPlacement, accessPoints = [], adjacentElevationPairs = [],
    semanticRegionId, semanticClass, overlayRole }) => {
    const piece = createOfficialTerrainPieceV1({ id, terrainKind, size,
      footprint, standableHorizontalSurface: standable, openings: [] });
    rows.push(boardRow(piece, { heightTier, blocksPlacement, accessPoints,
      adjacentElevationPairs, semanticRegionId, semanticClass, overlayRole }));
    agreementEntries.push({ terrainId: id, terrainKind,
      adjacentElevationPairs,
      accessPoints: accessPoints.map((entry) => ({
        accessPointId: entry.accessPointId, role: entry.role,
        footprint: entry.footprint, connects: [...entry.connects] })) });
  };

  for (const region of geometry.regions) {
    const classification = region.rulesClassification;
    const kind = classification.terrainKind;
    if (kind === "impassable") {
      region.footprintCells.forEach((cell, index) => {
        pushPiece(`${region.regionId}:blk-${index + 1}`, {
          terrainKind: "impassable", size: Math.max(2, classification.size),
          heightTier: "ground_level", standable: false, footprint: cell,
          blocksPlacement: true,
          // Kernel contract: impassable is DERIVED from an adjacent-elevation
          // pair without access points (core-11 encoding).
          adjacentElevationPairs: [["ground", "high"]],
          semanticRegionId: region.regionId, semanticClass: region.semanticClass,
          overlayRole: "impassable_cell" });
        ledgerRows.push({ terrainPieceId: `${region.regionId}:cell-${index + 1}`,
          heightTier: "ground_level", footprint: inchesRect(cell),
          impassable: true });
      });
      continue;
    }
    if (kind === "grass") {
      region.footprintCells.forEach((cell, index) => {
        pushPiece(`${region.regionId}:grass-${index + 1}`, {
          terrainKind: "grass", size: 2, heightTier: "ground_level",
          standable: false, footprint: cell, blocksPlacement: false,
          semanticRegionId: region.regionId, semanticClass: region.semanticClass,
          overlayRole: "grass_cell" });
      });
      continue;
    }
    if (region.semanticClass === "ordinary_cover") {
      region.footprintCells.forEach((cell, index) => {
        pushPiece(`${region.regionId}:cover-${index + 1}`, {
          terrainKind: "ordinary", size: 1, heightTier: "ground_level",
          standable: false, footprint: cell, blocksPlacement: false,
          semanticRegionId: region.regionId, semanticClass: region.semanticClass,
          overlayRole: "cover_cell" });
      });
      continue;
    }
    if (region.semanticClass === "standable_high_ground") {
      const cells = regionGridCells(region);
      const rim = rimCellsOf(cells);
      const accessPoints = region.accessPoints || [];
      if (accessPoints.length === 0) {
        fail("SEMANTIC_ROOM_OVERLAY_HIGH_GROUND_ACCESS_MISSING", region.regionId);
      }
      // Deterministic rim-cell → gate assignment. Compiled access-point
      // footprints can be large enough that their inflated capsules overlap
      // (Lost Temple central mound: all four ramp capsules cover the whole
      // rim), so a greedy first-come assignment starves later gates. Instead:
      //   pass 1 — rim cells reachable by exactly ONE capsule go to that gate;
      //   pass 2 — every gate reserves its nearest unassigned candidate cell
      //     that intersects its OWN access-point footprint (the kernel
      //     requires piece/access-point overlap), stealing the nearest cell
      //     from a donor gate only when the donor keeps an intersecting cell;
      //   pass 3 — remaining candidate cells join their nearest gate;
      //   pass 4 — rim cells outside every capsule become plain rim pieces.
      const capsules = accessPoints.map((accessPoint) => inflate(
        accessPoint.footprint, GATE_MARGIN_MILLI));
      const candidatesOf = rim.map((cell) => accessPoints
        .map((accessPoint, ordinal) => (rectsIntersect(cell.rect, capsules[ordinal])
          ? ordinal : -1))
        .filter((ordinal) => ordinal >= 0));
      const assignedGate = new Array(rim.length).fill(-1);
      rim.forEach((cell, index) => {
        if (candidatesOf[index].length === 1) {
          assignedGate[index] = candidatesOf[index][0];
        }
      });
      const gateMembers = (ordinal) => rim.map((cell, index) => index)
        .filter((index) => assignedGate[index] === ordinal);
      const centerDistanceTo = (cell, footprint) => {
        const x = cell.column * CELL + CELL / 2;
        const y = cell.row * CELL + CELL / 2;
        return Math.hypot(
          Math.max(footprint.minXMilliInches - x, 0, x - footprint.maxXMilliInches),
          Math.max(footprint.minYMilliInches - y, 0, y - footprint.maxYMilliInches));
      };
      accessPoints.forEach((accessPoint, ordinal) => {
        const candidateIndexes = rim.map((cell, index) => index)
          .filter((index) => candidatesOf[index].includes(ordinal));
        if (candidateIndexes.length === 0) {
          fail("SEMANTIC_ROOM_OVERLAY_GATE_UNREACHABLE",
            `${region.regionId}:${accessPoint.accessPointId}`);
        }
        const intersectsOwn = (index) => rectsIntersect(
          rim[index].rect, accessPoint.footprint);
        if (gateMembers(ordinal).some(intersectsOwn)) return;
        const ranked = candidateIndexes.slice().sort((left, right) => (
          centerDistanceTo(rim[left], accessPoint.footprint)
            - centerDistanceTo(rim[right], accessPoint.footprint)
          || rim[left].column - rim[right].column
          || rim[left].row - rim[right].row));
        let chosen = ranked.find((index) => assignedGate[index] === -1
          && intersectsOwn(index));
        if (chosen === undefined) {
          // Steal the nearest intersecting cell from a donor gate that keeps
          // at least one cell intersecting its own access-point footprint.
          chosen = ranked.find((index) => {
            if (!intersectsOwn(index)) return false;
            const donor = assignedGate[index];
            if (donor === -1 || donor === ordinal) return false;
            return gateMembers(donor).some((other) => other !== index
              && rectsIntersect(rim[other].rect, accessPoints[donor].footprint));
          });
        }
        if (chosen === undefined) {
          fail("SEMANTIC_ROOM_OVERLAY_GATE_UNREACHABLE",
            `${region.regionId}:${accessPoint.accessPointId}`);
        }
        assignedGate[chosen] = ordinal;
      });
      rim.forEach((cell, index) => {
        if (assignedGate[index] !== -1 || candidatesOf[index].length === 0) return;
        const nearest = candidatesOf[index].slice().sort((left, right) => (
          centerDistanceTo(cell, accessPoints[left].footprint)
            - centerDistanceTo(cell, accessPoints[right].footprint)
          || left - right))[0];
        assignedGate[index] = nearest;
      });
      accessPoints.forEach((accessPoint, gateOrdinal) => {
        const cellsForGate = gateMembers(gateOrdinal)
          .map((index) => rim[index])
          .sort((left, right) => left.row - right.row || left.column - right.column);
        if (cellsForGate.length === 0) {
          fail("SEMANTIC_ROOM_OVERLAY_GATE_UNREACHABLE",
            `${region.regionId}:${accessPoint.accessPointId}`);
        }
        const gateFootprint = rectBounds(cellsForGate.map((cell) => cell.rect));
        const gateId = `${region.regionId}:gate-${gateOrdinal + 1}`;
        pushPiece(gateId, {
          terrainKind: "ordinary", size: Math.max(3, classification.size),
          heightTier: "high_ground", standable: true, footprint: gateFootprint,
          blocksPlacement: false,
          accessPoints: [{ accessPointId: accessPoint.accessPointId,
            role: "ramp", footprint: clone(accessPoint.footprint),
            connects: [...accessPoint.connects],
            groundApproachPath: clone(accessPoint.groundApproachPath),
            groundApproachPathMilli: clone(accessPoint.groundApproachPathMilli),
            sourceRampRegionId: accessPoint.sourceRampRegionId,
            gateWidthMilliInches: accessPoint.gateWidthMilliInches }],
          adjacentElevationPairs: [["ground", "high"]],
          semanticRegionId: region.regionId, semanticClass: region.semanticClass,
          overlayRole: "ramp_gate" });
        gateIndex.push({ gatePieceId: gateId, regionId: region.regionId,
          accessPointId: accessPoint.accessPointId,
          sourceRampRegionId: accessPoint.sourceRampRegionId,
          gateFootprint: inchesRect(gateFootprint),
          accessPointFootprint: inchesRect(accessPoint.footprint),
          groundApproachPath: clone(accessPoint.groundApproachPath) });
      });
      const remaining = rim.filter((cell, index) => assignedGate[index] === -1);
      rowRunMerge(remaining).forEach((rect, index) => {
        pushPiece(`${region.regionId}:rim-${index + 1}`, {
          terrainKind: "impassable", size: 2, heightTier: "high_ground",
          standable: false, footprint: rect, blocksPlacement: true,
          adjacentElevationPairs: [["ground", "high"]],
          semanticRegionId: region.regionId, semanticClass: region.semanticClass,
          overlayRole: "cliff_rim" });
      });
      // The standable interior is not a board piece (kernels forbid endpoints
      // overlapping non-grass/ramp pieces); the ledger carries the surface.
      region.footprintCells.forEach((cell, index) => {
        ledgerRows.push({ terrainPieceId: `${region.regionId}:cell-${index + 1}`,
          heightTier: "high_ground", footprint: inchesRect(cell),
          impassable: false });
      });
      continue;
    }
    fail("SEMANTIC_ROOM_OVERLAY_CLASS_UNSUPPORTED", region.semanticClass);
  }

  const agreement = createOfficialSpecialTerrainAgreementV1({
    terrainEntries: agreementEntries });
  const pieceCounts = rows.reduce((acc, row) => {
    acc[row.overlayRole] = (acc[row.overlayRole] || 0) + 1;
    return acc;
  }, {});
  const receiptBody = {
    schema: SEMANTIC_ROOM_OVERLAY_V1_SCHEMA,
    version: SEMANTIC_ROOM_OVERLAY_V1_VERSION,
    seedId: binding.seedId,
    bindingHash: binding.bindingHash,
    bindingGeometryHash: binding.geometryHash,
    semanticRulesGeometryHash: geometry.semanticRulesGeometryHash,
    artAssetPath: binding.art?.assetPath || null,
    cellResolutionMilliInches: CELL,
    gateMarginMilliInches: GATE_MARGIN_MILLI,
    pieceCounts, boardTerrainPieceCount: rows.length,
    accessPointCount: gateIndex.length,
    gateIndex,
    specialTerrainAgreementHash: agreement.agreementHash,
    roomStateFieldsReplaced: ["board.terrain", "board.specialTerrainAgreement",
      "board.accessPoints"],
    roomStateFieldsStaleAfterOverlay: [
      "officialBalancedTerrainSetupCertificate (old two-layer rectangular terrain)",
      "officialTerrainHeightTierLedger (unless marker layer recomputed)",
      "officialMissionMarkerPlacement (unless marker layer recomputed)",
      "board.battlefieldMapManifest.mapCompilationHash/mapRoomFreezeHash (old two-layer freeze)"],
    highGroundInteriorRepresentation:
      "height_tier_ledger_plus_model_elevation_not_board_pieces",
    impassableDerivationEncoding:
      "kernel_contract_adjacent_elevation_pair_without_access_point",
    integrationCandidateNotProductAcceptance: true,
    runtimePixelInferenceUsed: false,
    rulesTruth: "semantic_map_room_overlay_integration_candidate",
    trainingTruth: false,
  };
  const receipt = Object.freeze({ ...receiptBody,
    overlayHash: hashStarcraftTmgContract(receiptBody) });
  return { rows, agreement, ledgerRows, gateIndex, receipt };
}

// Deterministic marker-seam packing: re-segment ledger rows so every mission
// marker coordinate has exactly ONE containing support row. Only the row(s)
// beyond the lexicographically-first containing row are split around the
// marker point (x-direction; 0.001in strip excluded). Coverage elsewhere is
// unchanged; the excluded strip is recorded.
export function packSemanticMarkerSupportsV1(ledgerRows, markerTargets) {
  const rows = ledgerRows.map((row) => ({ ...row, footprint: { ...row.footprint } }));
  const packs = [];
  for (const marker of markerTargets || []) {
    const px = Number(marker.coordinate.x);
    const py = Number(marker.coordinate.y);
    const contains = (row) => px >= row.footprint.xMin && px <= row.footprint.xMax
      && py >= row.footprint.yMin && py <= row.footprint.yMax;
    const hits = rows.filter(contains)
      .sort((left, right) => left.terrainPieceId.localeCompare(right.terrainPieceId));
    if (hits.length <= 1) continue;
    const keepId = hits[0].terrainPieceId;
    for (const hit of hits.slice(1)) {
      const index = rows.indexOf(hit);
      const f = hit.footprint;
      const parts = [];
      if (px - 0.001 > f.xMin) {
        parts.push({ ...hit, terrainPieceId: `${hit.terrainPieceId}:pk-l`,
          footprint: { ...f, xMax: fixed(px - 0.001) } });
      }
      if (px + 0.001 < f.xMax) {
        parts.push({ ...hit, terrainPieceId: `${hit.terrainPieceId}:pk-r`,
          footprint: { ...f, xMin: fixed(px + 0.001) } });
      }
      rows.splice(index, 1, ...parts);
      packs.push({ markerNumber: marker.number, keptSupportTerrainPieceId: keepId,
        splitTerrainPieceId: hit.terrainPieceId,
        excludedStripWidthInches: parts.length === 2 ? 0.002
          : fixed(Math.min(0.001, px - f.xMin) + Math.min(0.001, f.xMax - px)) });
    }
  }
  return { rows, packs };
}

// Terrain view for the official spatial reachability audit embedded in the
// semantic terrain certificate (via the adapter's opt-in override):
//   - impassable regions: per-cell blockers (cell-accurate, never bounds);
//   - standable high ground: cells merged into maximal exact rectangles
//     (row runs merged vertically on identical x-spans — union equals the
//     cell set exactly, so blocking never over/under-covers), each carrying
//     the region's access points. A plateau marker's support is therefore a
//     real surface piece, not a 0.25in sliver;
//   - marker-seam merge: mission marker coordinates are integers in inches,
//     so they sit on 0.25in raster corners; when several standable pieces of
//     the SAME region contain the marker point, they are merged into one
//     (the plateau is one physical surface; the seam is a raster artifact).
//     A marker claimed by pieces of DIFFERENT regions fails loud;
//   - grass / size-1 cover are not movement blockers (audit contract).
function mergeCellsMaximalRects(cells) {
  // cells: milli rects on the 0.25in grid. Greedy exact 2D merge:
  // row-runs, then vertically merge runs with identical x-span.
  const rows = new Map();
  for (const cell of cells) {
    const key = `${cell.minYMilliInches}:${cell.maxYMilliInches}`;
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(cell);
  }
  const runs = [];
  for (const [rowKey, rowCells] of [...rows.entries()].sort((a, b) => (
    Number(a[0].split(":")[0]) - Number(b[0].split(":")[0])))) {
    const sorted = rowCells.sort((a, b) => a.minXMilliInches - b.minXMilliInches);
    let start = sorted[0]; let previous = sorted[0];
    for (const cell of sorted.slice(1)) {
      if (cell.minXMilliInches !== previous.maxXMilliInches) {
        runs.push(milliRect(start.minXMilliInches, previous.maxXMilliInches,
          start.minYMilliInches, start.maxYMilliInches));
        start = cell;
      }
      previous = cell;
    }
    runs.push(milliRect(start.minXMilliInches, previous.maxXMilliInches,
      start.minYMilliInches, start.maxYMilliInches));
  }
  const merged = [];
  let current = runs[0] ? { ...runs[0] } : null;
  for (const run of runs.slice(1)) {
    if (current && run.minXMilliInches === current.minXMilliInches
      && run.maxXMilliInches === current.maxXMilliInches
      && run.minYMilliInches === current.maxYMilliInches) {
      current = { ...current, maxYMilliInches: run.maxYMilliInches };
    } else {
      merged.push(current); current = { ...run };
    }
  }
  if (current) merged.push(current);
  return merged;
}

export function semanticReachabilityTerrainViewV1(geometry, markers = [],
  maxTurningDiameterInches = 4.25) {
  const pieces = [];
  for (const region of geometry.regions) {
    const classification = region.rulesClassification;
    if (classification.terrainKind === "impassable") {
      region.footprintCells.forEach((cell, index) => {
        pieces.push({ terrainPieceId: `${region.regionId}:blk-${index + 1}`,
          size: Math.max(2, classification.size), terrainKind: "impassable",
          footprint: inchesRect(cell), standableHorizontalSurface: false,
          accessPoints: [] });
      });
      continue;
    }
    if (region.semanticClass === "standable_high_ground") {
      const accessPoints = (region.accessPoints || []).map((accessPoint) => ({
        accessPointId: accessPoint.accessPointId,
        footprint: inchesRect(accessPoint.footprint),
        connects: [...accessPoint.connects],
        groundApproachPath: clone(accessPoint.groundApproachPath) }));
      mergeCellsMaximalRects(region.footprintCells).forEach((rect, index) => {
        pieces.push({ terrainPieceId: `${region.regionId}:hg-${index + 1}`,
          size: Math.max(3, classification.size), terrainKind: "ordinary",
          footprint: inchesRect(rect), standableHorizontalSurface: true,
          accessPoints: clone(accessPoints) });
      });
    }
    // grass / ordinary cover never block traversal (size < 2 or grass).
  }
  const TOL = 0.001;
  const containsPoint = (piece, x, y) => {
    const f = piece.footprint;
    const cx = Math.max(f.xMin, Math.min(x, f.xMax));
    const cy = Math.max(f.yMin, Math.min(y, f.yMax));
    return Math.hypot(x - cx, y - cy) <= TOL;
  };
  const minDim = (piece) => Math.min(piece.footprint.xMax - piece.footprint.xMin,
    piece.footprint.yMax - piece.footprint.yMin);
  const boundsOf = (group) => ({
    xMin: Math.min(...group.map((piece) => piece.footprint.xMin)),
    xMax: Math.max(...group.map((piece) => piece.footprint.xMax)),
    yMin: Math.min(...group.map((piece) => piece.footprint.yMin)),
    yMax: Math.max(...group.map((piece) => piece.footprint.yMax)),
  });
  const adjacent = (a, b) => a.footprint.xMin <= b.footprint.xMax + TOL
    && a.footprint.xMax >= b.footprint.xMin - TOL
    && a.footprint.yMin <= b.footprint.yMax + TOL
    && a.footprint.yMax >= b.footprint.yMin - TOL;
  const merges = [];
  for (const marker of markers) {
    const x = Number(marker.coordinate.x);
    const y = Number(marker.coordinate.y);
    const hits = pieces.filter((piece) => piece.standableHorizontalSurface
      && containsPoint(piece, x, y));
    if (hits.length === 0) continue;
    const regionIds = [...new Set(hits.map((piece) => (
      piece.terrainPieceId.split(":")[0])))];
    if (regionIds.length !== 1) {
      fail("SEMANTIC_ROOM_FREEZE_MARKER_SUPPORT_REGION_AMBIGUOUS",
        `${geometry.seedId}:marker-${marker.number}:${regionIds.join(",")}`);
    }
    // A single support already fat enough for the largest current base needs
    // no merge at all.
    if (hits.length === 1
      && minDim(hits[0]) >= maxTurningDiameterInches - TOL) continue;
    // The plateau is one physical surface: merge the marker's containing
    // piece(s) and BFS-fatten over adjacent same-region pieces until the
    // merged support fits the largest current base's turning diameter (the
    // audit skips standable supports thinner than that), or the region is
    // exhausted. The merged footprint is the exact group bounds; the merge is
    // recorded in the receipt.
    const regionPieces = pieces.filter((piece) => (
      piece.standableHorizontalSurface
      && piece.terrainPieceId.split(":")[0] === regionIds[0]));
    const group = [...hits];
    while (true) {
      const bounds = boundsOf(group);
      if (group.length > 1
        && Math.min(bounds.xMax - bounds.xMin, bounds.yMax - bounds.yMin)
          >= maxTurningDiameterInches - TOL) break;
      const next = regionPieces.find((piece) => !group.includes(piece)
        && group.some((member) => adjacent(member, piece)));
      if (!next) break;
      group.push(next);
    }
    const mergedId = `${regionIds[0]}:marker-support-${marker.number}`;
    const bounds = boundsOf(group);
    group.forEach((piece) => pieces.splice(pieces.indexOf(piece), 1));
    pieces.push({ terrainPieceId: mergedId, size: group[0].size,
      terrainKind: group[0].terrainKind, footprint: bounds,
      standableHorizontalSurface: true,
      accessPoints: clone(group[0].accessPoints) });
    merges.push({ markerNumber: marker.number, regionId: regionIds[0],
      mergedPieceIds: group.map((piece) => piece.terrainPieceId).sort(),
      mergedFootprint: bounds,
      mergedMinDimensionInches: fixed(Math.min(bounds.xMax - bounds.xMin,
        bounds.yMax - bounds.yMin)) });
  }
  return { pieces, markerSupportMerges: merges };
}

function missionQuarterTargets(battlefield) {
  return [["south_west", 0.25, 0.25], ["south_east", 0.75, 0.25],
    ["north_west", 0.25, 0.75], ["north_east", 0.75, 0.75]]
    .map(([quarter, x, y]) => ({ targetId: `mission-quarter-${quarter}`,
      targetKind: "mission_quarter", coordinate: {
        x: battlefield.widthInches * x, y: battlefield.heightInches * y },
      accessDistanceInches: 3 }));
}

export function certifyAndFreezeOfficialCompetitiveMapSemanticRoomV1(input = {}) {
  const compilation = input.compilation;
  const adapterCatalogue = input.adapterCatalogue;
  if (!object(compilation) || !adapterCatalogue) {
    fail("SEMANTIC_ROOM_FREEZE_INPUT_INVALID");
  }
  const roomId = String(input.roomId || "").trim();
  if (!roomId) fail("SEMANTIC_ROOM_FREEZE_ROOM_ID_REQUIRED");
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
    input.semanticTerrain?.binding);
  verifyOfficialCompetitiveMapSemanticGeometryBindingV1(binding);
  if (binding.seedId !== compilation.seedId) {
    fail("SEMANTIC_ROOM_FREEZE_BINDING_SEED_MISMATCH", binding.seedId);
  }
  const pinnedHash = String(input.semanticTerrain?.bindingHash || "");
  if (pinnedHash && pinnedHash !== binding.bindingHash) {
    fail("SEMANTIC_ROOM_FREEZE_BINDING_HASH_MISMATCH", binding.seedId);
  }
  const geometryBinding = input.deploymentGeometryBinding;
  verifyOfficialDeploymentGeometryBindingV1(geometryBinding,
    input.deploymentGeometryDataBundle);
  if (geometryBinding.battlefield.widthInches !== binding.battlefield.widthInches
    || geometryBinding.battlefield.heightInches !== binding.battlefield.heightInches) {
    fail("COMPETITIVE_MAP_ROOM_SCALE_MISMATCH");
  }
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding, geometry });
  const adapter = getOfficialCompetitiveMapTabletopAdapterV1(adapterCatalogue,
    compilation.seedId);

  // Marker layer: adapter cell-level ledger rows + deterministic seam
  // packing (every marker exactly one support) + official fail-closed
  // placement.
  const markers = geometryBinding.markerTargets || [];
  const packed = packSemanticMarkerSupportsV1(
    createOfficialSemanticHeightTierLedgerRowsV1(geometry), markers);
  const terrainHeightTierLedger = createOfficialTerrainHeightTierLedgerV1({
    deploymentGeometryBinding: geometryBinding, terrainPieces: packed.rows });
  const missionMarkerPlacement = finalizeOfficialMissionMarkerPlacementV1({
    deploymentGeometryBinding: geometryBinding,
    terrainHeightTierLedger });

  // Official spatial reachability + class separation + access topology via
  // the semantic terrain certificate (adapter, official_task_geometry
  // authority). Mission markers and entry edges are official and strict;
  // generic quarter probes are certification-harness targets snapped to the
  // nearest open ground (recorded, bounded by the 3in control distance —
  // beyond that the quarter is genuinely unreachable and we fail closed).
  // Ticket 24 / Slice 254-R8-12 (additive opt-in, default byte-identical):
  // small-board maps whose nominal quarter point legitimately lands inside a
  // large authored impassable feature (e.g. Blue Storm's space void) may pin
  // a bounded `quarterProbeSnapLimitInches` (hard ceiling 6). The snap is
  // still recorded in `quarterProbeAdjustments`; official marker/entry audits
  // are unaffected.
  const quarterProbeSnapLimit = input.quarterProbeSnapLimitInches === undefined
    ? null
    : Number(input.quarterProbeSnapLimitInches);
  if (quarterProbeSnapLimit !== null
    && (!Number.isFinite(quarterProbeSnapLimit) || quarterProbeSnapLimit > 6)) {
    fail("SEMANTIC_ROOM_FREEZE_QUARTER_PROBE_SNAP_LIMIT_INVALID",
      String(input.quarterProbeSnapLimitInches));
  }
  const quarterProbes = missionQuarterTargets(geometryBinding.battlefield)
    .map((target) => {
      const snapped = snapSemanticMapPreviewCoordinateV1(geometry,
        target.coordinate, { openRadiusInches: 0 }).coordinate;
      const snapDistanceInches = fixed(Math.hypot(
        snapped.x - target.coordinate.x, snapped.y - target.coordinate.y));
      const snapLimit = quarterProbeSnapLimit ?? target.accessDistanceInches;
      if (snapDistanceInches > snapLimit) {
        fail("SEMANTIC_ROOM_FREEZE_QUARTER_PROBE_UNREACHABLE",
          `${compilation.seedId}:${target.targetId}:${snapDistanceInches}`);
      }
      return { targetId: target.targetId, targetKind: target.targetKind,
        coordinate: snapped, accessDistanceInches: target.accessDistanceInches,
        originalCoordinate: clone(target.coordinate),
        snappedToNearestOpenGroundByInches: snapDistanceInches };
    });
  const terrainView = semanticReachabilityTerrainViewV1(geometry, markers,
    Math.max(...adapter.baseProfiles.map((profile) => {
      const widthMm = Number(profile.widthMm);
      const depthMm = Number(profile.depthMm ?? profile.widthMm);
      return (profile.shape === "round" ? Math.max(widthMm, depthMm)
        : Math.hypot(widthMm, depthMm)) / 25.4;
    })));
  // Elevation portals from the compiled ramp gates: ground end = the
  // certified ground approach start; high end = the gate piece centre (the
  // standable rim band the kernel proved traversable). Width from the gate.
  const elevationPortals = overlay.gateIndex.map((gate) => ({
    portalId: gate.accessPointId,
    regionId: gate.regionId,
    groundCoordinate: clone(gate.groundApproachPath[0]),
    highCoordinate: {
      x: fixed((gate.gateFootprint.xMin + gate.gateFootprint.xMax) / 2),
      y: fixed((gate.gateFootprint.yMin + gate.gateFootprint.yMax) / 2) },
    widthInches: fixed(Math.min(
      gate.gateFootprint.xMax - gate.gateFootprint.xMin,
      gate.gateFootprint.yMax - gate.gateFootprint.yMin)) }));
  const semanticTerrainCertificate = certifyOfficialCompetitiveMapSemanticTerrainV1({
    binding, semanticRulesGeometry: geometry,
    auditAuthority: "official_task_geometry",
    baseProfiles: adapter.baseProfiles,
    entryEdgesBySide: geometryBinding.entryEdgesByPlayer,
    missionMarkers: markers,
    areaTargets: quarterProbes.map(({ targetId, targetKind, coordinate,
      accessDistanceInches }) => ({ targetId, targetKind, coordinate,
      accessDistanceInches })),
    reachabilityTerrainPieces: terrainView.pieces,
    elevationPortals,
    reachabilityDiagnosticSink: input.reachabilityDiagnosticSink,
  }).certificate;
  verifyOfficialCompetitiveMapSemanticTerrainCertificateV1(
    semanticTerrainCertificate);
  const spatialReachabilityAudit =
    semanticTerrainCertificate.spatialReachabilityAudit;
  const previewPolicy = semanticTerrainCertificate.previewCertificationPolicy;

  // Room setup plan + terrainArtifacts in the exact shapes the factory
  // consumes (terrainBoardRows + board layers + evidence).
  const setupPlan = {
    schema: "starcraft_tmg_competitive_map_semantic_room_setup_plan_v1",
    planId: `semantic-room-terrain-${compilation.seedId}`,
    placementMethod: "premade_map_semantic_authoring",
    premadeMapId: compilation.seedId,
    physicalLayoutConfirmedByPlayerIds: clone(input.participantIds || []),
    placementHistory: [],
    terrainPieces: overlay.rows.map((row) => ({
      terrainPieceId: row.id, size: row.size, terrainKind: row.terrainKind,
      originalFootprint: clone(row.footprint), footprint: clone(row.footprint),
      heightTier: row.heightTier,
      standableHorizontalSurface: row.standableHorizontalSurface,
      openings: [],
      accessPoints: clone(row.accessPoints.map((entry) => ({
        accessPointId: entry.accessPointId, role: entry.role,
        footprint: clone(entry.footprint), connects: [...entry.connects],
        groundApproachPath: clone(entry.groundApproachPath) }))) })),
    size3PlusAvailable: overlay.rows.some((row) => row.size >= 3),
    quadrantManoeuvreLanes: [],
    fireLanes: [],
    balancedLayoutInvariants:
      "not_applicable_authored_map_terrain_see_semantic_certificate",
    rulesTruth: "official_semantic_map_room_setup_plan",
    trainingTruth: false,
  };
  const certificate = Object.freeze((() => {
    const body = {
      schema: "starcraft_tmg_competitive_map_semantic_room_terrain_certificate_v1",
      version: "1.0.0",
      deploymentGeometryBindingHash: geometryBinding.bindingHash,
      semanticBindingHash: binding.bindingHash,
      semanticRulesGeometryHash: geometry.semanticRulesGeometryHash,
      overlayHash: overlay.receipt.overlayHash,
      placementMethod: "premade_map_semantic_authoring",
      terrainPieces: overlay.rows.map((row) => ({
        terrainPieceId: row.id, size: row.size, terrainKind: row.terrainKind,
        originalFootprint: clone(row.footprint), footprint: clone(row.footprint),
        heightTier: row.heightTier,
        standableHorizontalSurface: row.standableHorizontalSurface,
        accessPointIds: row.accessPoints.map((entry) => entry.accessPointId) })),
      terrainPieceHashes: overlay.rows.map((row) => row.terrainHash),
      specialTerrainAgreementHash: overlay.agreement.agreementHash,
      semanticTerrainCertificateHash: semanticTerrainCertificate.certificateHash,
      terrainHeightTierLedgerHash: terrainHeightTierLedger.ledgerHash,
      missionMarkerPlacementHash: missionMarkerPlacement.placementHash,
      markerSupportPacks: packed.packs,
      markerSupportMerges: clone(terrainView.markerSupportMerges),
      balancedLayoutInvariantsNotApplicable:
        "alternating_placement_quadrant_distribution_centre_significant_fire_lanes"
        + "_apply_to_generic_premade_layouts_not_authored_map_terrain",
      completeTerrainDenominator: true,
      semanticTerrainCertified: true,
      clientSuppliedBalanceVerdictAccepted: false,
      sourceRefreshPerformed: false, repositoryFallbackUsed: false,
      rulesTruth: "official_semantic_map_room_terrain_certified",
      trainingTruth: false,
    };
    return { ...body, certificateHash: hashStarcraftTmgContract(body) };
  })());

  const terrainArtifacts = {
    certificate,
    terrainPieces: overlay.rows.map((row) => createOfficialTerrainPieceV1({
      id: row.id, terrainKind: row.terrainKind, size: row.size,
      footprint: row.footprint,
      standableHorizontalSurface: row.standableHorizontalSurface,
      openings: [] })),
    specialTerrainAgreement: overlay.agreement,
    terrainHeightTierLedger,
    missionMarkerPlacement,
  };

  const freezeBody = {
    schema: OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ROOM_FREEZE_V1_SCHEMA,
    version: OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ROOM_FREEZE_V1_VERSION,
    roomId, seedId: compilation.seedId,
    engagementScale: compilation.engagementScale,
    compilationHash: compilation.compilationHash,
    adapterHash: compilation.adapterHash,
    deploymentGeometryBindingHash: geometryBinding.bindingHash,
    semanticBindingHash: binding.bindingHash,
    semanticRulesGeometryHash: geometry.semanticRulesGeometryHash,
    overlayReceipt: overlay.receipt,
    setupPlan, setupPlanHash: hashStarcraftTmgContract(setupPlan),
    semanticTerrainCertificate,
    semanticTerrainCertificateHash: semanticTerrainCertificate.certificateHash,
    missionSpatialReachabilityAudit: spatialReachabilityAudit,
    missionSpatialReachabilityAuditHash: spatialReachabilityAudit.auditHash,
    terrainHeightTierLedgerHash: terrainHeightTierLedger.ledgerHash,
    missionMarkerPlacementHash: missionMarkerPlacement.placementHash,
    // Certification policy (documented semantic-map contract, same as the
    // adapter certificate; v2 user ruling 2026-09-26): the five-chassis
    // entry matrix (`everyEntrySegmentUsable`) is a per-chassis DIAGNOSTIC,
    // honestly reported and never forced — physically narrower passages
    // stay false in the chassis matrix instead of being widened. The hard
    // legs are: every side enterable by at least one current base, every
    // marker and quarter reachable by at least one current base, and at
    // least one current base connecting opposing sides.
    everyEntrySegmentUsable: previewPolicy.everyBaseEntersBothSides,
    everySideEnterableByAtLeastOneCurrentBase:
      previewPolicy.everySideEnterableByAtLeastOneCurrentBase,
    everyMarkerAndQuarterReachableByAtLeastOneCurrentBase:
      previewPolicy.everyRequiredTargetReachableByAtLeastOneCurrentBase,
    opposingSidesConnectedByAtLeastOneCurrentBase:
      previewPolicy.opposingSidesConnectedByAtLeastOneCurrentBase,
    strictUniversalConnectivityForEveryCurrentBase:
      previewPolicy.strictUniversalConnectivityForEveryCurrentBase,
    strictAuditSpatialReachabilityCertified:
      spatialReachabilityAudit.spatialReachabilityCertified,
    chassisMatrix: clone(semanticTerrainCertificate.chassisMatrix),
    elevationPortalCount: elevationPortals.length,
    markerSupportMergesInAuditView: clone(terrainView.markerSupportMerges),
    quarterProbeAdjustments: quarterProbes
      .filter((probe) => probe.snappedToNearestOpenGroundByInches > 0)
      .map((probe) => ({ targetId: probe.targetId,
        originalCoordinate: probe.originalCoordinate,
        snappedCoordinate: probe.coordinate,
        snappedToNearestOpenGroundByInches:
          probe.snappedToNearestOpenGroundByInches })),
    supersededTwoLayerFreezeCode:
      String(input.supersededTwoLayerFreezeCode || "") || null,
    artLayerVisibilityFrozen: true, rulesLayerFrozen: true,
    backgroundRulesAuthority: false, authoritativeTerrainLayer: true,
    mutationAfterRoomCreationAllowed: false,
    sourceRefreshPerformed: false,
    rulesTruth: "room_bound_semantic_map_terrain_certified",
    trainingTruth: false,
  };
  const freeze = freezeDeep({ ...freezeBody,
    roomFreezeHash: hashStarcraftTmgContract(freezeBody) });
  return { freeze, terrainArtifacts, setupPlan, overlay };
}

export function verifyOfficialCompetitiveMapSemanticRoomFreezeV1(freeze,
  input = {}) {
  if (!object(freeze)
    || freeze.schema !== OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ROOM_FREEZE_V1_SCHEMA
    || freeze.version !== OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ROOM_FREEZE_V1_VERSION
    || freeze.roomFreezeHash !== hashStarcraftTmgContract(without(freeze,
      ["roomFreezeHash"]))
    || freeze.setupPlanHash !== hashStarcraftTmgContract(freeze.setupPlan)
    || freeze.backgroundRulesAuthority !== false
    || freeze.authoritativeTerrainLayer !== true
    || freeze.mutationAfterRoomCreationAllowed !== false
    || freeze.sourceRefreshPerformed !== false
    || freeze.trainingTruth !== false
    || freeze.missionSpatialReachabilityAuditHash
      !== freeze.missionSpatialReachabilityAudit?.auditHash
    // Semantic-map certification policy (v2, user ruling 2026-09-26):
    // legacy freezes carry everyEntrySegmentUsable === true (the old hard
    // leg); new freezes record it as the five-chassis diagnostic and prove
    // the corrected hard leg everySideEnterableByAtLeastOneCurrentBase.
    // Strict universal connectivity stays a reported field, never a
    // requirement.
    || !(freeze.everyEntrySegmentUsable === true
      || (typeof freeze.everyEntrySegmentUsable === "boolean"
        && freeze.everySideEnterableByAtLeastOneCurrentBase === true))
    || freeze.everyMarkerAndQuarterReachableByAtLeastOneCurrentBase !== true
    || freeze.opposingSidesConnectedByAtLeastOneCurrentBase !== true
    || freeze.strictAuditSpatialReachabilityCertified
      !== freeze.missionSpatialReachabilityAudit?.spatialReachabilityCertified
    || !Array.isArray(freeze.chassisMatrix)
    || freeze.chassisMatrix.length === 0
    || !Array.isArray(freeze.quarterProbeAdjustments)
    || freeze.semanticTerrainCertificateHash
      !== freeze.semanticTerrainCertificate?.certificateHash
    || freeze.overlayReceipt?.overlayHash !== hashStarcraftTmgContract(
      without(freeze.overlayReceipt || {}, ["overlayHash"]))) {
    fail("SEMANTIC_ROOM_FREEZE_INVALID", String(freeze?.seedId || ""));
  }
  verifyOfficialCompetitiveMapSemanticTerrainCertificateV1(
    freeze.semanticTerrainCertificate);
  if (input.deploymentGeometryBinding) {
    verifyOfficialDeploymentGeometryBindingV1(input.deploymentGeometryBinding,
      input.deploymentGeometryDataBundle);
    if (freeze.deploymentGeometryBindingHash
      !== input.deploymentGeometryBinding.bindingHash) {
      fail("SEMANTIC_ROOM_FREEZE_BINDING_MISMATCH", freeze.seedId);
    }
  }
  return true;
}
