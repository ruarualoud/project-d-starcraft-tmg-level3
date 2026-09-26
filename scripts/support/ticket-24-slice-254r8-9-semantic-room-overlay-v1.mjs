#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-9 — semantic-map → real-Room terrain overlay wiring.
 *
 * Narrow versioned integration seam (additive, no mainline/Rules edits): the
 * committed semantic map binding compiles to cell geometry via the existing
 * official semantic rules adapter; this module converts that SAME geometry
 * into the board-terrain contract the real Rules kernels already consume
 * (rule-atoms special-terrain / terrain-LOS / gap-place kernels):
 *
 *   - impassable water/structure merged cells -> official impassable pieces
 *   - grass_sight merged cells                -> official grass (size 2) pieces
 *   - ordinary_cover merged cells             -> official ordinary (size 1) pieces
 *   - standable_high_ground                   -> cliff-rim band pieces plus one
 *     gate piece per compiled ramp access point. The plateau INTERIOR is not
 *     a piece: the kernels forbid endpoints overlapping non-grass/ramp pieces,
 *     so the standable surface is expressed by the height-tier ledger and by
 *     model elevation; the rim band + gate access points express the official
 *     "elevation changes only through an access point" contract. Gate pieces
 *     cover the rim cells touched by the ramp capsule inflated by 1in so a
 *     base-radius sweep through the gate never clips a plain rim piece.
 *
 * Every artifact is produced by an OFFICIAL factory (terrain piece, special
 * terrain agreement, height-tier ledger, mission marker placement). Nothing
 * here edits Rules kernels, the room factory, source data or action contracts.
 * The overlay receipt is hash-sealed and lists exactly which Room-state fields
 * the overlay replaces; the stale balanced-terrain certificate of the old
 * two-layer compilation is explicitly labelled, never hidden.
 *
 * No Provider calls, no network, no credentials, no Room mutation; the overlay
 * is an integration-candidate layer (trainingTruth: false), not product
 * acceptance.
 *
 * R8-11: the overlay builder moved to
 * packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs
 * (the Room-factory semantic freeze). This module re-exports it under the
 * original name so the R8-9 gate keeps working, and keeps the room-state
 * application / marker-layer / evidence-coordinate helpers.
 */

import { createOfficialTerrainHeightTierLedgerV1,
  finalizeOfficialMissionMarkerPlacementV1 } from
  "../../packages/rule-atoms/official-deployment-geometry-rules-kernel-v1.mjs";
import { SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES } from
  "../../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  SEMANTIC_ROOM_OVERLAY_V1_SCHEMA,
  SEMANTIC_ROOM_OVERLAY_V1_VERSION } from
  "../../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";

export { SEMANTIC_ROOM_OVERLAY_V1_SCHEMA, SEMANTIC_ROOM_OVERLAY_V1_VERSION };

// R8-11: the builder implementation lives in the packages freeze module;
// keep the R8-9 gate's import name.
export const buildSemanticRoomTerrainOverlayV1 =
  buildOfficialSemanticRoomTerrainOverlayV1;

const CELL = SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES; // 250 milli-inch

function fail(code, detail = "") {
  throw new Error(detail ? `${code}:${detail}` : code);
}
function clone(value) { return structuredClone(value); }
function fixed(value) { return Number(Number(value).toFixed(3)); }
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

// Replace the board terrain layers of a real room-factory state with the
// semantic overlay. Returns a cloned state; the input state is not mutated.
export function applySemanticTerrainOverlayToRoomStateV1(stateInput, overlay,
  extras = {}) {
  const state = clone(stateInput);
  state.board.terrain = clone(overlay.rows);
  state.board.specialTerrainAgreement = overlay.agreement;
  state.board.accessPoints = overlay.agreement.terrainEntries.flatMap((entry) => (
    entry.accessPoints.map((accessPoint) => ({
      accessPointId: accessPoint.accessPointId, role: accessPoint.role,
      footprint: clone(accessPoint.footprint), connects: [...accessPoint.connects],
      terrainId: entry.terrainId, trainingTruth: false }))));
  state.board.semanticTerrainOverlayReceipt = overlay.receipt;
  if (extras.markerLayer?.ok === true) {
    state.officialTerrainHeightTierLedger = extras.markerLayer.ledger;
    state.officialMissionMarkerPlacement = extras.markerLayer.placement;
  }
  return state;
}

// Marker layer rebuild through the OFFICIAL ledger/placement factories.
// Fail-closed: a cell-seam double support or impassable overlap is reported
// (mainline kernel decision, documented since R8-6), never silently repaired.
export function tryRebuildSemanticMarkerLayerV1(input = {}) {
  const binding = input.deploymentGeometryBinding;
  const overlay = input.overlay;
  const geometry = input.geometry;
  const markers = binding?.markerTargets || [];
  // Direct 9.3 semantics first: no mission marker sits on impassable cells.
  const impassableCells = geometry.regions.filter((region) => (
    region.rulesClassification.terrainKind === "impassable"
  )).flatMap((region) => region.footprintCells);
  const direct93 = markers.map((marker) => {
    const xMilli = Math.round(marker.coordinate.x * 1000);
    const yMilli = Math.round(marker.coordinate.y * 1000);
    return { number: marker.number, coordinate: clone(marker.coordinate),
      onImpassable: impassableCells.some((cell) => (
        xMilli >= cell.minXMilliInches && xMilli <= cell.maxXMilliInches
          && yMilli >= cell.minYMilliInches && yMilli <= cell.maxYMilliInches)) };
  });
  const onImpassable = direct93.filter((entry) => entry.onImpassable);
  if (onImpassable.length > 0) {
    return { ok: false, code: "SEMANTIC_OVERLAY_MARKER_ON_IMPASSABLE",
      detail: onImpassable.map((entry) => entry.number).join(","), direct93 };
  }
  try {
    const ledger = createOfficialTerrainHeightTierLedgerV1({
      deploymentGeometryBinding: binding, terrainPieces: overlay.ledgerRows });
    const placement = finalizeOfficialMissionMarkerPlacementV1({
      deploymentGeometryBinding: binding, terrainHeightTierLedger: ledger });
    return { ok: true, ledger, placement, direct93,
      ledgerHash: ledger.ledgerHash, placementHash: placement.placementHash,
      markerElevations: placement.missionMarkers.map((marker) => ({
        number: marker.number, elevation: marker.elevation,
        supportTerrainPieceId: marker.supportTerrainPieceId })) };
  } catch (error) {
    return { ok: false, code: String(error?.message || error).split(":")[0],
      detail: String(error?.message || error), direct93 };
  }
}

// ── Shared deterministic evidence-coordinate helpers ──────────────────────

export function overlayCells(geometry, predicate) {
  return geometry.regions.filter(predicate)
    .flatMap((region) => region.footprintCells.map((cell) => ({
      regionId: region.regionId, semanticClass: region.semanticClass, cell })));
}

export function pointInsideAnyCell(xMilli, yMilli, cells) {
  return cells.some((entry) => (
    xMilli >= entry.cell.minXMilliInches && xMilli <= entry.cell.maxXMilliInches
      && yMilli >= entry.cell.minYMilliInches
      && yMilli <= entry.cell.maxYMilliInches));
}

export function segmentCrossesAnyCell(a, b, cells) {
  const intersects = (cell) => {
    const rect = cell.cell;
    const dx = b.x - a.x; const dy = b.y - a.y;
    let minimum = 0; let maximum = 1;
    for (const [direction, offset] of [
      [-dx, a.x - rect.minXMilliInches], [dx, rect.maxXMilliInches - a.x],
      [-dy, a.y - rect.minYMilliInches], [dy, rect.maxYMilliInches - a.y],
    ]) {
      if (direction === 0) { if (offset < 0) return false; continue; }
      const ratio = offset / direction;
      if (direction < 0) minimum = Math.max(minimum, ratio);
      else maximum = Math.min(maximum, ratio);
      if (minimum > maximum) return false;
    }
    return maximum >= 0 && minimum <= 1;
  };
  return cells.filter(intersects).map((entry) => entry.regionId);
}

// Pick the plateau-interior standing point farthest from every overlay piece.
export function farthestInteriorPointV1(geometry, regionId, rows) {
  const region = geometry.regions.find((entry) => entry.regionId === regionId);
  if (!region) fail("SEMANTIC_ROOM_OVERLAY_REGION_UNKNOWN", regionId);
  const cells = regionGridCells(region);
  const rim = new Set(rimCellsOf(cells).map((entry) => `${entry.column}:${entry.row}`));
  const interior = cells.filter((entry) => !rim.has(`${entry.column}:${entry.row}`));
  if (interior.length === 0) {
    fail("SEMANTIC_ROOM_OVERLAY_INTERIOR_UNAVAILABLE", regionId);
  }
  const distanceToRows = (xMilli, yMilli) => Math.min(...rows.map((row) => {
    const rect = row.footprint;
    const x = Math.max(rect.minXMilliInches, Math.min(xMilli, rect.maxXMilliInches));
    const y = Math.max(rect.minYMilliInches, Math.min(yMilli, rect.maxYMilliInches));
    return Math.hypot(x - xMilli, y - yMilli);
  }));
  let best = null;
  for (const cell of interior) {
    const xMilli = cell.column * CELL + CELL / 2;
    const yMilli = cell.row * CELL + CELL / 2;
    const clearance = distanceToRows(xMilli, yMilli);
    if (!best || clearance > best.clearance) {
      best = { xMilli, yMilli, clearance };
    }
  }
  return { xInches: fixed(best.xMilli / 1000), yInches: fixed(best.yMilli / 1000),
    clearanceMilliInches: Math.round(best.clearance) };
}
