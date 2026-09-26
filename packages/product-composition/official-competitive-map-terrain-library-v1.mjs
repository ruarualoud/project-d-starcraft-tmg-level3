// Ticket 24 / Slice 254-R4 — official-guideline tabletop terrain library and
// deterministic terrain-layout editor engine.
//
// Category/count/size choices come from the derived contract snapshot
// (content/competitive-map-semantic-geometry/terrain-library-contract-v1.mjs),
// which the 254-R4 gate re-derives from the live official adapter/compiler
// contracts. This module is browser-safe (no node builtins): layouts are
// generated from a deterministic sha256 counter stream, and the live
// spacing / complete-base-transit / mission-reachability / certification
// status is an honest EDITOR PREVIEW — never Rules authority. Room-bound
// certification stays with the official kernels, which this slice never calls.

import { hashStarcraftTmgClientContract } from
  "../client-domain/portable-contract-hash-v1.mjs";
import { OFFICIAL_COMPETITIVE_MAP_TERRAIN_LIBRARY_CONTRACT_V1 } from
  "../../content/competitive-map-semantic-geometry/terrain-library-contract-v1.mjs";

export const OFFICIAL_COMPETITIVE_MAP_TERRAIN_LIBRARY_V1_SCHEMA =
  "starcraft_tmg_official_competitive_map_terrain_library_v1";
export const OFFICIAL_COMPETITIVE_MAP_TERRAIN_LAYOUT_V1_SCHEMA =
  "starcraft_tmg_official_competitive_map_terrain_layout_v1";
export const OFFICIAL_COMPETITIVE_MAP_TERRAIN_LAYOUT_AUDIT_V1_SCHEMA =
  "starcraft_tmg_official_competitive_map_terrain_layout_audit_v1";

const TOLERANCE = 0.001;
const MAX_GENERATION_ATTEMPTS = 96;
const MAX_PLACEMENT_TRIES = 400;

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
  return Object.fromEntries(Object.entries(value).filter(
    ([key]) => !keys.includes(key)));
}

// ── Deterministic seeded stream (sha256 counter; browser-safe) ────────────

function createSeededStream(seedText) {
  let counter = 0;
  return () => {
    counter += 1;
    const hex = hashStarcraftTmgClientContract(`${seedText}:${counter}`);
    // 13 hex digits < 2^53: exact integer division gives a uniform [0,1).
    return Number.parseInt(hex.slice(0, 13), 16) / 0x10000000000000;
  };
}

// ── Geometry helpers (inches) ─────────────────────────────────────────────

function rotatedEnvelope(width, height, rotationDegrees) {
  const radians = Math.abs(rotationDegrees % 180) * Math.PI / 180;
  return { width: Math.abs(width * Math.cos(radians))
      + Math.abs(height * Math.sin(radians)),
    height: Math.abs(width * Math.sin(radians))
      + Math.abs(height * Math.cos(radians)) };
}

function footprintFor(type, centreInches, rotationDegrees, battlefield) {
  const envelope = rotatedEnvelope(type.defaultFootprintInches.width,
    type.defaultFootprintInches.height, rotationDegrees);
  const halfWidth = envelope.width / 2;
  const halfHeight = envelope.height / 2;
  const x = Math.max(halfWidth, Math.min(battlefield.widthInches - halfWidth,
    centreInches.x));
  const y = Math.max(halfHeight, Math.min(battlefield.heightInches - halfHeight,
    centreInches.y));
  return { xMin: fixed(x - halfWidth), xMax: fixed(x + halfWidth),
    yMin: fixed(y - halfHeight), yMax: fixed(y + halfHeight) };
}

function rectanglesOverlap(left, right) {
  return left.xMin < right.xMax - TOLERANCE && left.xMax > right.xMin + TOLERANCE
    && left.yMin < right.yMax - TOLERANCE && left.yMax > right.yMin + TOLERANCE;
}

function rectangleDistance(left, right) {
  const dx = Math.max(0, left.xMin - right.xMax, right.xMin - left.xMax);
  const dy = Math.max(0, left.yMin - right.yMax, right.yMin - left.yMax);
  return Math.hypot(dx, dy);
}

function pointRectangleDistance(point, rect) {
  const x = Math.max(rect.xMin, Math.min(point.x, rect.xMax));
  const y = Math.max(rect.yMin, Math.min(point.y, rect.yMax));
  return Math.hypot(point.x - x, point.y - y);
}

function pointSegmentDistance(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (dx === 0 && dy === 0) return Math.hypot(point.x - start.x, point.y - start.y);
  const ratio = Math.max(0, Math.min(1, ((point.x - start.x) * dx
    + (point.y - start.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(point.x - (start.x + ratio * dx),
    point.y - (start.y + ratio * dy));
}

function segmentIntersectsRectangle(start, end, rect) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  let minimum = 0;
  let maximum = 1;
  for (const [direction, offset] of [
    [-dx, start.x - rect.xMin], [dx, rect.xMax - start.x],
    [-dy, start.y - rect.yMin], [dy, rect.yMax - start.y],
  ]) {
    if (direction === 0) { if (offset < 0) return false; continue; }
    const ratio = offset / direction;
    if (direction < 0) minimum = Math.max(minimum, ratio);
    else maximum = Math.min(maximum, ratio);
    if (minimum > maximum) return false;
  }
  return maximum >= 0 && minimum <= 1;
}

function segmentRectangleDistance(start, end, rect) {
  if (segmentIntersectsRectangle(start, end, rect)) return 0;
  const corners = [{ x: rect.xMin, y: rect.yMin },
    { x: rect.xMax, y: rect.yMin }, { x: rect.xMax, y: rect.yMax },
    { x: rect.xMin, y: rect.yMax }];
  return Math.min(pointRectangleDistance(start, rect),
    pointRectangleDistance(end, rect),
    ...corners.map((corner) => pointSegmentDistance(corner, start, end)));
}

function pointInRing(point, ring) {
  let inside = false;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a, a += 1) {
    const pa = ring[a];
    const pb = ring[b];
    if ((pa.y > point.y) !== (pb.y > point.y)
      && point.x < (pb.x - pa.x) * (point.y - pa.y) / (pb.y - pa.y) + pa.x) {
      inside = !inside;
    }
  }
  return inside;
}

function pointRingDistance(point, ring) {
  let best = Number.MAX_SAFE_INTEGER;
  for (let index = 0; index < ring.length; index += 1) {
    best = Math.min(best, pointSegmentDistance(point, ring[index],
      ring[(index + 1) % ring.length]));
  }
  return best;
}

// ── Library factory / verifier ────────────────────────────────────────────

function normalizeContract(raw) {
  if (!object(raw)
    || raw.schema !== "starcraft_tmg_competitive_map_terrain_library_contract_v1"
    || raw.rulesAuthority !== false || raw.trainingTruth !== false
    || raw.sourceRefreshPerformed !== false) {
    fail("TERRAIN_LIBRARY_CONTRACT_INVALID");
  }
  const engagementScales = (raw.engagementScales || []).map((scale) => {
    const targets = scale?.targetCounts;
    if (!scale?.engagementScale || !(scale.battlefield?.widthInches > 0)
      || !(scale.battlefield?.heightInches > 0) || !object(targets)
      || !(targets.total > 0) || !(targets.size2 >= targets.grass)
      || targets.size1 + targets.size2 + targets.size3Plus !== targets.total) {
      fail("TERRAIN_LIBRARY_SCALE_INVALID", String(scale?.engagementScale || ""));
    }
    return { engagementScale: scale.engagementScale,
      mineralBand: String(scale.mineralBand || ""),
      battlefield: { widthInches: scale.battlefield.widthInches,
        heightInches: scale.battlefield.heightInches },
      currentMissionDeploymentGeometryCoverage:
        String(scale.currentMissionDeploymentGeometryCoverage || ""),
      referenceSeedId: String(scale.referenceSeedId || ""),
      targetCounts: { total: targets.total, size1: targets.size1,
        size2: targets.size2, size3Plus: targets.size3Plus,
        grass: targets.grass } };
  });
  const pieceTypes = (raw.pieceTypes || []).map((type) => {
    if (!type?.typeId || !["ordinary", "grass", "impassable"].includes(type.terrainKind)
      || !Number.isSafeInteger(type.size) || type.size < 1
      || !(type.defaultFootprintInches?.width > 0)
      || !(type.defaultFootprintInches?.height > 0)) {
      fail("TERRAIN_LIBRARY_PIECE_TYPE_INVALID", String(type?.typeId || ""));
    }
    return { typeId: type.typeId, terrainKind: type.terrainKind,
      size: type.size, heightTier: String(type.heightTier || "ground_level"),
      standableHorizontalSurface: type.standableHorizontalSurface === true,
      defaultFootprintInches: { width: type.defaultFootprintInches.width,
        height: type.defaultFootprintInches.height },
      blocksPlacement: type.blocksPlacement === true,
      rulesSemantics: String(type.rulesSemantics || "") };
  });
  const baseProfiles = (raw.baseProfiles || []).map((profile) => {
    if (!profile?.baseId || !(profile.inPlaceTurnInches > 0)
      || !(profile.broadsideTransitInches > 0)) {
      fail("TERRAIN_LIBRARY_BASE_PROFILE_INVALID", String(profile?.baseId || ""));
    }
    return { ...clone(profile),
      clearanceRadiusInches: fixed(profile.inPlaceTurnInches / 2),
      broadRadiusInches: fixed(profile.broadsideTransitInches / 2) };
  });
  if (engagementScales.length < 3 || pieceTypes.length < 4
    || baseProfiles.length < 1) {
    fail("TERRAIN_LIBRARY_CONTRACT_DENOMINATOR_INVALID");
  }
  const themes = clone(raw.themes || {});
  const themeIds = Object.keys(themes);
  if (themeIds.length < 5) fail("TERRAIN_LIBRARY_THEMES_INVALID");
  for (const [seedId, themeId] of Object.entries(raw.themeBySeedId || {})) {
    if (!themeIds.includes(themeId)) {
      fail("TERRAIN_LIBRARY_THEME_UNKNOWN", `${seedId}:${themeId}`);
    }
  }
  if (!(raw.spacing?.majorStructureMinimumSeparationInches > 0)
    || !(raw.rotationStepDegrees > 0)
    || raw.editorPreview?.authority !== "editor_preview_only_not_rules_certification") {
    fail("TERRAIN_LIBRARY_CONTRACT_INVALID");
  }
  return { engagementScales, pieceTypes, baseProfiles, themes,
    themeBySeedId: clone(raw.themeBySeedId || {}),
    clearanceByClassInches: clone(raw.clearanceByClassInches || {}),
    spacing: { majorStructureMinimumSeparationInches:
      raw.spacing.majorStructureMinimumSeparationInches,
      derivation: String(raw.spacing.derivation || "") },
    rotationStepDegrees: raw.rotationStepDegrees,
    editorPreview: { gridStepInches: raw.editorPreview.gridStepInches,
      controlDistanceInches: raw.editorPreview.controlDistanceInches,
      entrySides: clone(raw.editorPreview.entrySides),
      quarterTargetRatios: [...raw.editorPreview.quarterTargetRatios],
      authority: raw.editorPreview.authority },
    derivedFrom: clone(raw.derivedFrom || {}) };
}

export function createOfficialCompetitiveMapTerrainLibraryV1(input = {}) {
  const contract = normalizeContract(clone(
    input.contract || OFFICIAL_COMPETITIVE_MAP_TERRAIN_LIBRARY_CONTRACT_V1));
  const body = {
    schema: OFFICIAL_COMPETITIVE_MAP_TERRAIN_LIBRARY_V1_SCHEMA,
    version: "1.0.0",
    contract,
    contractHash: hashStarcraftTmgClientContract(contract),
    themesArePresentationOnly: true,
    geometryAndSemanticsThemeInvariant: true,
    layoutsAreEditorPreviewNotRulesAuthority: true,
    certificationPreviewOnly: true,
    rulesTruth: "editor_preview_derived_from_official_guideline_contracts",
    trainingTruth: false,
  };
  return deepFreeze({ ...body, libraryHash: hashStarcraftTmgClientContract(body) });
}

export function verifyOfficialCompetitiveMapTerrainLibraryV1(library) {
  if (!object(library)
    || library.schema !== OFFICIAL_COMPETITIVE_MAP_TERRAIN_LIBRARY_V1_SCHEMA
    || library.themesArePresentationOnly !== true
    || library.geometryAndSemanticsThemeInvariant !== true
    || library.layoutsAreEditorPreviewNotRulesAuthority !== true
    || library.certificationPreviewOnly !== true
    || library.trainingTruth !== false) {
    fail("TERRAIN_LIBRARY_INVALID");
  }
  const { libraryHash, ...body } = library;
  if (libraryHash !== hashStarcraftTmgClientContract(body)
    || library.contractHash !== hashStarcraftTmgClientContract(
      library.contract)) {
    fail("TERRAIN_LIBRARY_HASH_INVALID");
  }
  return true;
}

export function terrainLibraryScaleV1(library, engagementScale) {
  const scale = library.contract.engagementScales.find((entry) => (
    entry.engagementScale === engagementScale));
  if (!scale) fail("TERRAIN_LIBRARY_SCALE_UNKNOWN", String(engagementScale || ""));
  return scale;
}

export function terrainLibraryPieceTypeV1(library, typeId) {
  const type = library.contract.pieceTypes.find((entry) => (
    entry.typeId === typeId));
  if (!type) fail("TERRAIN_LIBRARY_PIECE_TYPE_UNKNOWN", String(typeId || ""));
  return type;
}

export function terrainThemeTokensV1(library, themeId) {
  const theme = library.contract.themes[themeId];
  if (!theme) fail("TERRAIN_LIBRARY_THEME_UNKNOWN", String(themeId || ""));
  return theme;
}

export function terrainThemeForSeedV1(library, seedId) {
  return library.contract.themeBySeedId[seedId] || null;
}

// ── Layouts ───────────────────────────────────────────────────────────────

function makePiece(library, battlefield, typeId, centreInches, rotationDegrees,
  pieceId, provenance, styleId) {
  const type = terrainLibraryPieceTypeV1(library, typeId);
  const centre = { x: fixed(centreInches.x), y: fixed(centreInches.y) };
  const rotation = ((Math.round(rotationDegrees
    / library.contract.rotationStepDegrees) * library.contract.rotationStepDegrees)
    % 360 + 360) % 360;
  return { pieceId, typeId, terrainKind: type.terrainKind, size: type.size,
    heightTier: type.heightTier,
    standableHorizontalSurface: type.standableHorizontalSurface,
    blocksPlacement: type.blocksPlacement,
    centreInches: centre, rotationDegrees: rotation,
    footprintInches: footprintFor(type, centre, rotation, battlefield),
    styleId: styleId || null, disabled: false, provenance };
}

function sealLayout(layout) {
  const body = { schema: OFFICIAL_COMPETITIVE_MAP_TERRAIN_LAYOUT_V1_SCHEMA,
    version: "1.0.0", layoutId: layout.layoutId,
    engagementScale: layout.engagementScale,
    battlefield: layout.battlefield, seedText: layout.seedText,
    semanticBindingSeedId: layout.semanticBindingSeedId || null,
    pieces: layout.pieces, operationLog: layout.operationLog || [],
    editorPreviewOnly: true, rulesAuthority: false, trainingTruth: false };
  return deepFreeze({ ...body, layoutHash: hashStarcraftTmgClientContract(body) });
}

function impassableRings(binding, battlefield) {
  if (!binding) return [];
  const scaleX = battlefield.widthInches / binding.normalizedSpace.width;
  const scaleY = battlefield.heightInches / binding.normalizedSpace.height;
  return binding.regions.filter((entry) => (
    entry.semanticClass === "impassable_water"
      || entry.semanticClass === "impassable_void"
      || entry.semanticClass === "impassable_structure")).map((entry) => (
      entry.geometry.rings[0].map((point) => ({
        x: point.x * scaleX, y: point.y * scaleY }))));
}

function footprintAvoidsRings(footprint, rings) {
  const corners = [
    { x: footprint.xMin, y: footprint.yMin },
    { x: footprint.xMax, y: footprint.yMin },
    { x: footprint.xMax, y: footprint.yMax },
    { x: footprint.xMin, y: footprint.yMax },
  ];
  const centre = { x: (footprint.xMin + footprint.xMax) / 2,
    y: (footprint.yMin + footprint.yMax) / 2 };
  return rings.every((ring) => (
    !pointInRing(centre, ring) && corners.every((corner) => (
      !pointInRing(corner, ring)))
      && corners.every((corner, index) => (
        pointRingSegmentClear(corner, corners[(index + 1) % 4], ring)))));
}

function pointRingSegmentClear(start, end, ring) {
  // True when the segment does not cross the ring boundary.
  for (let index = 0; index < ring.length; index += 1) {
    if (segmentsCross(start, end, ring[index], ring[(index + 1) % ring.length])) {
      return false;
    }
  }
  return true;
}

function segmentsCross(p1, p2, p3, p4) {
  const direction = (a, b, c) => (b.x - a.x) * (c.y - a.y)
    - (b.y - a.y) * (c.x - a.x);
  const d1 = direction(p3, p4, p1);
  const d2 = direction(p3, p4, p2);
  const d3 = direction(p1, p2, p3);
  const d4 = direction(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0))
    && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

function quarterTargets(library, battlefield) {
  const [low, high] = library.contract.editorPreview.quarterTargetRatios;
  const targets = [];
  for (const [quarter, xRatio, yRatio] of [
    ["south_west", low, low], ["south_east", high, low],
    ["north_west", low, high], ["north_east", high, high],
  ]) {
    targets.push({ targetId: `mission-quarter-${quarter}`,
      targetKind: "mission_quarter",
      coordinate: { x: fixed(battlefield.widthInches * xRatio),
        y: fixed(battlefield.heightInches * yRatio) },
      accessDistanceInches: library.contract.editorPreview.controlDistanceInches });
  }
  return targets;
}

// When a semantic binding pins impassable water/void onto the board, a blind
// quarter point can land inside a lake — or in a pocket sealed off by water.
// The editor preview honestly snaps such targets to the nearest open-ground
// grid point that the smallest current base can actually reach from BOTH entry
// edges, and records the adjustment instead of inventing reachability.
function adjustTargetsToOpenGround(targets, rings, battlefield, step,
  blockers = []) {
  if (rings.length === 0) {
    return targets.map((target) => ({ ...target,
      adjustedFromQuarterInches: 0 }));
  }
  const margin = 1;
  const radius = 32 / 25.4 / 2; // smallest current base (round_32mm) clearance
  const grid = transitGrid(battlefield, blockers, rings, radius, step);
  const south = traverseFrom(grid, edgeSeeds(grid, "bottom", radius,
    battlefield, step));
  const north = traverseFrom(grid, edgeSeeds(grid, "top", radius, battlefield,
    step));
  const open = (point) => rings.every((ring) => !pointInRing(point, ring)
    && pointRingDistance(point, ring) > margin)
    && blockers.every((rect) => pointRectangleDistance(point, rect)
      > radius + TOLERANCE);
  const keyOf = (point) => {
    const xi = grid.xs.findIndex((value) => Math.abs(value - point.x) < TOLERANCE);
    const yi = grid.ys.findIndex((value) => Math.abs(value - point.y) < TOLERANCE);
    return xi >= 0 && yi >= 0 ? `${xi}:${yi}` : null;
  };
  return targets.map((target) => {
    const directKey = keyOf(target.coordinate);
    if (open(target.coordinate) && directKey && south.has(directKey)
      && north.has(directKey)) {
      return { ...target, adjustedFromQuarterInches: 0 };
    }
    let best = null;
    for (let y = 0; y < grid.ys.length; y += 1) {
      for (let x = 0; x < grid.xs.length; x += 1) {
        const key = `${x}:${y}`;
        if (!grid.valid.has(key) || !south.has(key) || !north.has(key)) continue;
        const point = { x: grid.xs[x], y: grid.ys[y] };
        if (!open(point)) continue;
        const distance = Math.hypot(point.x - target.coordinate.x,
          point.y - target.coordinate.y);
        if (!best || distance < best.distance) best = { point, distance };
      }
    }
    if (!best) fail("TERRAIN_LAYOUT_TARGET_OPEN_GROUND_UNAVAILABLE",
      target.targetId);
    return { ...target, coordinate: best.point,
      adjustedFromQuarterInches: fixed(best.distance) };
  });
}

function placementIsClear(library, piece, placed, battlefield, rings, targets) {
  const footprint = piece.footprintInches;
  if (footprint.xMin < 1 - TOLERANCE || footprint.yMin < 1 - TOLERANCE
    || footprint.xMax > battlefield.widthInches - 1 + TOLERANCE
    || footprint.yMax > battlefield.heightInches - 1 + TOLERANCE) return false;
  if (!footprintAvoidsRings(footprint, rings)) return false;
  const major = piece.size >= 2 && piece.terrainKind !== "grass";
  for (const other of placed) {
    if (rectanglesOverlap(footprint, other.footprintInches)) return false;
    const otherMajor = other.size >= 2 && other.terrainKind !== "grass";
    if (major && otherMajor && rectangleDistance(footprint,
      other.footprintInches) < library.contract.spacing
        .majorStructureMinimumSeparationInches - TOLERANCE) return false;
  }
  return targets.every((target) => pointRectangleDistance(target.coordinate,
    footprint) > library.contract.editorPreview.controlDistanceInches
    + library.contract.editorPreview.gridStepInches + TOLERANCE);
}

export function generateSeededTerrainLayoutV1(library, input = {}) {
  verifyOfficialCompetitiveMapTerrainLibraryV1(library);
  const scale = terrainLibraryScaleV1(library, String(input.engagementScale || ""));
  const seedText = String(input.seedText || "").trim();
  if (!seedText) fail("TERRAIN_LAYOUT_SEED_REQUIRED");
  const battlefield = scale.battlefield;
  const binding = input.semanticBinding || null;
  const rings = impassableRings(binding, battlefield);
  const targets = adjustTargetsToOpenGround(quarterTargets(library, battlefield),
    rings, battlefield, library.contract.editorPreview.gridStepInches);
  const stream = createSeededStream(`${library.libraryHash}:${seedText}`);
  const order = [
    ...Array.from({ length: scale.targetCounts.size3Plus },
      () => "standable_high_s3"),
    ...Array.from({ length: scale.targetCounts.size2 - scale.targetCounts.grass },
      () => "impassable_s2"),
    ...Array.from({ length: scale.targetCounts.grass }, () => "grass_s2"),
    ...Array.from({ length: scale.targetCounts.size1 },
      () => "ordinary_cover_s1"),
  ];
  const diagnostics = [];
  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt += 1) {
    const placed = [];
    let failed = false;
    for (let ordinal = 0; ordinal < order.length && !failed; ordinal += 1) {
      const typeId = order[ordinal];
      const type = terrainLibraryPieceTypeV1(library, typeId);
      let piece = null;
      for (let tries = 0; tries < MAX_PLACEMENT_TRIES && !piece; tries += 1) {
        const centre = {
          x: fixed(1 + type.defaultFootprintInches.width / 2 + stream()
            * (battlefield.widthInches - type.defaultFootprintInches.width - 2)),
          y: fixed(1 + type.defaultFootprintInches.height / 2 + stream()
            * (battlefield.heightInches
              - type.defaultFootprintInches.height - 2)),
        };
        const rotation = Math.floor(stream()
          * (360 / library.contract.rotationStepDegrees))
          * library.contract.rotationStepDegrees;
        const candidate = makePiece(library, battlefield, typeId, centre,
          rotation, `${typeId}-${ordinal + 1}`, "seeded_generator", null);
        if (placementIsClear(library, candidate, placed, battlefield, rings,
          targets)) piece = candidate;
      }
      if (!piece) {
        failed = true;
        if (diagnostics.length < 4) diagnostics.push({ attempt,
          reason: `placement_exhausted:${typeId}-${ordinal + 1}` });
      } else placed.push(piece);
    }
    if (failed) continue;
    const layout = sealLayout({ layoutId: `layout:${seedText}`,
      engagementScale: scale.engagementScale, battlefield, seedText,
      semanticBindingSeedId: binding?.seedId || null, pieces: placed,
      operationLog: [] });
    const audit = auditOfficialCompetitiveMapTerrainLayoutV1(library, layout,
      { semanticBinding: binding });
    if (audit.certificationPreview.status === "passing_preview") {
      return layout;
    }
    if (diagnostics.length < 4) diagnostics.push({ attempt,
      reason: audit.certificationPreview.failures.slice(0, 4).join(",") });
  }
  fail("TERRAIN_LAYOUT_GENERATION_EXHAUSTED",
    `${seedText} :: ${JSON.stringify(diagnostics)}`);
}

// ── Editor operations ─────────────────────────────────────────────────────

export function applyOfficialCompetitiveMapTerrainEditorOperationV1(library,
  layout, operation) {
  verifyOfficialCompetitiveMapTerrainLibraryV1(library);
  if (layout?.schema !== OFFICIAL_COMPETITIVE_MAP_TERRAIN_LAYOUT_V1_SCHEMA) {
    fail("TERRAIN_LAYOUT_INVALID");
  }
  const kind = String(operation?.kind || "");
  const scale = terrainLibraryScaleV1(library, layout.engagementScale);
  const battlefield = scale.battlefield;
  const pieces = layout.pieces.map((entry) => clone(entry));
  const indexOf = (pieceId) => {
    const index = pieces.findIndex((entry) => entry.pieceId === pieceId);
    if (index < 0) fail("TERRAIN_EDITOR_PIECE_UNKNOWN", String(pieceId || ""));
    return index;
  };
  const refit = (index, overrides = {}) => {
    const current = { ...pieces[index], ...overrides };
    pieces[index] = makePiece(library, battlefield, current.typeId,
      current.centreInches, current.rotationDegrees, current.pieceId,
      current.provenance, current.styleId);
    pieces[index] = { ...pieces[index], disabled: current.disabled === true };
  };
  let logEntry = null;
  if (kind === "add") {
    const ordinal = pieces.length + 1;
    const pieceId = String(operation.pieceId || `manual-${ordinal}`);
    if (pieces.some((entry) => entry.pieceId === pieceId)) {
      fail("TERRAIN_EDITOR_PIECE_DUPLICATE", pieceId);
    }
    const centre = operation.centreInches || {
      x: fixed(battlefield.widthInches / 2), y: fixed(battlefield.heightInches / 2) };
    pieces.push(makePiece(library, battlefield,
      String(operation.typeId || ""), centre,
      Number(operation.rotationDegrees || 0), pieceId, "manual_editor",
      operation.styleId ? String(operation.styleId) : null));
    logEntry = { kind, pieceId, typeId: String(operation.typeId || "") };
  } else if (kind === "move") {
    const index = indexOf(operation.pieceId);
    const centre = { x: Number(operation.centreInches?.x),
      y: Number(operation.centreInches?.y) };
    if (!Number.isFinite(centre.x) || !Number.isFinite(centre.y)) {
      fail("TERRAIN_EDITOR_MOVE_INVALID", operation.pieceId);
    }
    refit(index, { centreInches: centre });
    logEntry = { kind, pieceId: operation.pieceId, centreInches: centre };
  } else if (kind === "translate") {
    const index = indexOf(operation.pieceId);
    const centre = { x: fixed(pieces[index].centreInches.x
      + Number(operation.dxInches || 0)),
      y: fixed(pieces[index].centreInches.y + Number(operation.dyInches || 0)) };
    refit(index, { centreInches: centre });
    logEntry = { kind, pieceId: operation.pieceId,
      dxInches: Number(operation.dxInches || 0),
      dyInches: Number(operation.dyInches || 0) };
  } else if (kind === "rotate") {
    const index = indexOf(operation.pieceId);
    refit(index, { rotationDegrees: pieces[index].rotationDegrees
      + Number(operation.deltaDegrees || 0) });
    logEntry = { kind, pieceId: operation.pieceId,
      rotationDegrees: pieces[index].rotationDegrees };
  } else if (kind === "changeType") {
    const index = indexOf(operation.pieceId);
    terrainLibraryPieceTypeV1(library, String(operation.typeId || ""));
    refit(index, { typeId: String(operation.typeId) });
    logEntry = { kind, pieceId: operation.pieceId,
      typeId: String(operation.typeId) };
  } else if (kind === "changeStyle") {
    const index = indexOf(operation.pieceId);
    const styleId = String(operation.styleId || "");
    const theme = terrainThemeTokensV1(library,
      String(operation.themeId || "") || "brood_war_jungle");
    if (!(theme.pieceStyles[pieces[index].typeId] || []).includes(styleId)) {
      fail("TERRAIN_EDITOR_STYLE_INVALID", `${pieces[index].typeId}:${styleId}`);
    }
    pieces[index] = { ...pieces[index], styleId };
    logEntry = { kind, pieceId: operation.pieceId, styleId };
  } else if (kind === "disable" || kind === "enable") {
    const index = indexOf(operation.pieceId);
    pieces[index] = { ...pieces[index], disabled: kind === "disable" };
    logEntry = { kind, pieceId: operation.pieceId };
  } else if (kind === "remove") {
    const index = indexOf(operation.pieceId);
    logEntry = { kind, pieceId: operation.pieceId };
    pieces.splice(index, 1);
  } else {
    fail("TERRAIN_EDITOR_OPERATION_UNKNOWN", kind);
  }
  return sealLayout({ layoutId: layout.layoutId,
    engagementScale: layout.engagementScale, battlefield,
    seedText: layout.seedText,
    semanticBindingSeedId: layout.semanticBindingSeedId,
    pieces, operationLog: [...layout.operationLog, {
      ordinal: layout.operationLog.length + 1, ...logEntry }] });
}

// ── Live audit: spacing, complete-base transit, mission reachability ──────

function transitGrid(battlefield, blockers, rings, radius, step) {
  const xs = [];
  const ys = [];
  for (let value = radius; value <= battlefield.widthInches - radius + TOLERANCE;
    value += step) xs.push(fixed(value));
  for (let value = radius; value <= battlefield.heightInches - radius + TOLERANCE;
    value += step) ys.push(fixed(value));
  const inflated = blockers.map((entry) => ({
    xMin: entry.xMin - radius, xMax: entry.xMax + radius,
    yMin: entry.yMin - radius, yMax: entry.yMax + radius }));
  const valid = new Set();
  for (let y = 0; y < ys.length; y += 1) {
    for (let x = 0; x < xs.length; x += 1) {
      const point = { x: xs[x], y: ys[y] };
      if (inflated.some((entry) => pointRectangleDistance(point, entry)
        <= TOLERANCE)) continue;
      if (rings.some((ring) => pointInRing(point, ring)
        || pointRingDistance(point, ring) <= radius + TOLERANCE)) continue;
      valid.add(`${x}:${y}`);
    }
  }
  return { xs, ys, valid };
}

function traverseFrom(grid, seeds) {
  const seen = new Map();
  const queue = [];
  for (const key of seeds) {
    if (grid.valid.has(key) && !seen.has(key)) { seen.set(key, 0); queue.push(key); }
  }
  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const [x, y] = queue[cursor].split(":").map(Number);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const next = `${x + dx}:${y + dy}`;
      if (grid.valid.has(next) && !seen.has(next)) {
        seen.set(next, 0);
        queue.push(next);
      }
    }
  }
  return seen;
}

function edgeSeeds(grid, side, radius, battlefield, step) {
  const seeds = [];
  for (const key of grid.valid) {
    const [x, y] = key.split(":").map(Number);
    const value = { x: grid.xs[x], y: grid.ys[y] };
    if (side === "bottom" && Math.abs(value.y - radius) < TOLERANCE) seeds.push(key);
    if (side === "top" && Math.abs(value.y
      - (battlefield.heightInches - radius)) < step + TOLERANCE) seeds.push(key);
  }
  return seeds;
}

export function auditOfficialCompetitiveMapTerrainLayoutV1(library, layout,
  input = {}) {
  verifyOfficialCompetitiveMapTerrainLibraryV1(library);
  if (layout?.schema !== OFFICIAL_COMPETITIVE_MAP_TERRAIN_LAYOUT_V1_SCHEMA) {
    fail("TERRAIN_LAYOUT_INVALID");
  }
  const scale = terrainLibraryScaleV1(library, layout.engagementScale);
  const battlefield = scale.battlefield;
  const targets = scale.targetCounts;
  const enabled = layout.pieces.filter((entry) => !entry.disabled);
  const counts = { total: enabled.length,
    size1: enabled.filter((entry) => entry.size === 1).length,
    size2: enabled.filter((entry) => entry.size === 2).length,
    size3Plus: enabled.filter((entry) => entry.size >= 3).length,
    grass: enabled.filter((entry) => entry.terrainKind === "grass").length };
  const countChecks = Object.fromEntries(Object.keys(targets).map((key) => [
    key, { target: targets[key], actual: counts[key],
      ok: counts[key] === targets[key] }]));
  const failures = [];
  for (const [key, check] of Object.entries(countChecks)) {
    if (!check.ok) failures.push(`count:${key}:target_${check.target}:actual_${check.actual}`);
  }
  const boundsViolations = enabled.filter((entry) => (
    entry.footprintInches.xMin < -TOLERANCE || entry.footprintInches.yMin < -TOLERANCE
      || entry.footprintInches.xMax > battlefield.widthInches + TOLERANCE
      || entry.footprintInches.yMax > battlefield.heightInches + TOLERANCE))
    .map((entry) => entry.pieceId);
  for (const pieceId of boundsViolations) failures.push(`bounds:${pieceId}`);
  const overlapViolations = [];
  const spacingViolations = [];
  let minimumMajorSeparationInches = null;
  for (let a = 0; a < enabled.length; a += 1) {
    for (let b = a + 1; b < enabled.length; b += 1) {
      const left = enabled[a];
      const right = enabled[b];
      if (rectanglesOverlap(left.footprintInches, right.footprintInches)) {
        overlapViolations.push(`${left.pieceId} x ${right.pieceId}`);
      }
      const leftMajor = left.size >= 2 && left.terrainKind !== "grass";
      const rightMajor = right.size >= 2 && right.terrainKind !== "grass";
      if (leftMajor && rightMajor) {
        const distance = rectangleDistance(left.footprintInches,
          right.footprintInches);
        minimumMajorSeparationInches = minimumMajorSeparationInches === null
          ? distance : Math.min(minimumMajorSeparationInches, distance);
        if (distance < library.contract.spacing
          .majorStructureMinimumSeparationInches - TOLERANCE) {
          spacingViolations.push(`${left.pieceId} x ${right.pieceId}: ${fixed(distance)}in`);
        }
      }
    }
  }
  for (const violation of overlapViolations) failures.push(`overlap:${violation}`);
  for (const violation of spacingViolations) failures.push(`spacing:${violation}`);
  const rings = impassableRings(input.semanticBinding || null, battlefield);
  const semanticViolations = enabled.filter((entry) => (
    !footprintAvoidsRings(entry.footprintInches, rings)))
    .map((entry) => entry.pieceId);
  for (const pieceId of semanticViolations) {
    failures.push(`semantic_impassable:${pieceId}`);
  }
  const blockers = enabled.filter((entry) => entry.size >= 2
    && entry.terrainKind !== "grass").map((entry) => entry.footprintInches);
  const step = library.contract.editorPreview.gridStepInches;
  const sides = [["editor_south", "bottom"], ["editor_north", "top"]];
  const missionTargets = adjustTargetsToOpenGround(
    quarterTargets(library, battlefield), rings, battlefield, step, blockers);
  const baseTransits = library.contract.baseProfiles.map((profile) => {
    const radius = profile.clearanceRadiusInches;
    const grid = transitGrid(battlefield, blockers, rings, radius, step);
    const traversalBySide = Object.fromEntries(sides.map(([sideId, side]) => [
      sideId, traverseFrom(grid, edgeSeeds(grid, side, radius, battlefield, step))]));
    const south = traversalBySide.editor_south;
    const north = traversalBySide.editor_north;
    const transits = edgeSeeds(grid, "top", radius, battlefield, step).some(
      (key) => south.has(key)) && edgeSeeds(grid, "bottom", radius, battlefield,
      step).some((key) => north.has(key));
    const targetAudits = missionTargets.map((target) => {
      const reachedBy = (traversal) => {
        let best = false;
        for (const key of traversal.keys()) {
          const [x, y] = key.split(":").map(Number);
          const coordinate = { x: grid.xs[x], y: grid.ys[y] };
          if (Math.hypot(coordinate.x - target.coordinate.x,
            coordinate.y - target.coordinate.y) > target.accessDistanceInches
            + profile.broadRadiusInches + TOLERANCE) continue;
          if (blockers.some((rect) => segmentRectangleDistance(coordinate,
            target.coordinate, rect) <= TOLERANCE)) continue;
          if (rings.some((ring) => !pointRingSegmentClear(coordinate,
            target.coordinate, ring))) continue;
          best = true;
          break;
        }
        return best;
      };
      return { targetId: target.targetId,
        reachableFromSouth: reachedBy(south),
        reachableFromNorth: reachedBy(north) };
    });
    return { baseId: profile.baseId, transits,
      everyTargetReachableFromBothSides: targetAudits.every((entry) => (
        entry.reachableFromSouth && entry.reachableFromNorth)),
      targetAudits };
  });
  const completeBaseTransit = baseTransits.every((entry) => entry.transits);
  if (!completeBaseTransit) {
    for (const transit of baseTransits.filter((entry) => !entry.transits)) {
      failures.push(`transit:${transit.baseId}`);
    }
  }
  const missionReachability = {
    targets: missionTargets.map((target) => {
      const perSide = ["reachableFromSouth", "reachableFromNorth"].map((key) => (
        baseTransits.some((base) => base.targetAudits.find((entry) => (
          entry.targetId === target.targetId))?.[key] === true)));
      return { targetId: target.targetId,
        reachableByAtLeastOneCurrentBaseFromBothSides: perSide.every(Boolean),
        perSide };
    }),
    everyTargetReachableByAtLeastOneCurrentBaseFromBothSides: false,
  };
  missionReachability.everyTargetReachableByAtLeastOneCurrentBaseFromBothSides =
    missionReachability.targets.every((entry) => (
      entry.reachableByAtLeastOneCurrentBaseFromBothSides));
  if (!missionReachability.everyTargetReachableByAtLeastOneCurrentBaseFromBothSides) {
    for (const target of missionReachability.targets.filter((entry) => (
      !entry.reachableByAtLeastOneCurrentBaseFromBothSides))) {
      failures.push(`mission_reachability:${target.targetId}`);
    }
  }
  const status = failures.length === 0 ? "passing_preview" : "failing_preview";
  const body = {
    schema: OFFICIAL_COMPETITIVE_MAP_TERRAIN_LAYOUT_AUDIT_V1_SCHEMA,
    version: "1.0.0",
    layoutHash: layout.layoutHash,
    engagementScale: layout.engagementScale,
    enabledPieceCount: enabled.length,
    disabledPieceCount: layout.pieces.length - enabled.length,
    counts, countChecks,
    spacing: { minimumMajorSeparationInches: minimumMajorSeparationInches === null
      ? null : fixed(minimumMajorSeparationInches),
      requiredMajorSeparationInches: library.contract.spacing
        .majorStructureMinimumSeparationInches,
      violations: spacingViolations },
    overlapViolations, boundsViolations, semanticViolations,
    completeBaseTransit: { everyCurrentBaseProfileTransits: completeBaseTransit,
      profiles: baseTransits.map((entry) => ({ baseId: entry.baseId,
        transits: entry.transits })) },
    missionReachability: { ...missionReachability,
      targets: missionReachability.targets.map((entry) => ({
        ...entry,
        coordinate: missionTargets.find((target) => (
          target.targetId === entry.targetId))?.coordinate,
        adjustedFromQuarterInches: missionTargets.find((target) => (
          target.targetId === entry.targetId))?.adjustedFromQuarterInches ?? 0,
      })) },
    certificationPreview: { status, failures,
      authority: "editor_preview_only_not_rules_certification",
      rulesAuthority: false },
    rulesTruth: "editor_preview_audit_not_rules_certification",
    trainingTruth: false,
  };
  return deepFreeze({ ...body, auditHash: hashStarcraftTmgClientContract(body) });
}
