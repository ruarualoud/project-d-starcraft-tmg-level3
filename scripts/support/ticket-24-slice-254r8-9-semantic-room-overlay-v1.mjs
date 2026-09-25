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
 */

import { hashStarcraftTmgContract } from
  "../../packages/authoritative-engine/referee-crypto-v1.mjs";
import { createOfficialTerrainPieceV1 } from
  "../../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs";
import { createOfficialSpecialTerrainAgreementV1 } from
  "../../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs";
import { createOfficialTerrainHeightTierLedgerV1,
  finalizeOfficialMissionMarkerPlacementV1 } from
  "../../packages/rule-atoms/official-deployment-geometry-rules-kernel-v1.mjs";
import { SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES } from
  "../../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";

export const SEMANTIC_ROOM_OVERLAY_V1_SCHEMA =
  "starcraft_tmg_ticket_24_r8_9_semantic_room_overlay_receipt_v1";
export const SEMANTIC_ROOM_OVERLAY_V1_VERSION = "1.0.0";

const CELL = SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES; // 250 milli-inch
const GATE_MARGIN_MILLI = 1000; // 1in safety margin around the ramp capsule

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

export function buildSemanticRoomTerrainOverlayV1(input = {}) {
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
