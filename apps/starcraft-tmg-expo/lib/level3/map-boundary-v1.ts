/**
 * Ticket 24 / Slice 254-R2 — authoritative map-boundary presentation model.
 *
 * This module only normalizes geometry that the backend already compiled and
 * certified: configurator-preview Rules terrain pieces (inch footprints) and
 * certified room `board.terrain` rows (milli-inch footprints with inch
 * opening/access geometry cloned from the frozen plan). It never measures
 * pixels, never infers collision, height, passage or legality from art, and
 * never recomputes Rules. All rendered geometry is the exact authoritative
 * footprint expressed in physical milli-inches; one milli-inch is 1/1000 of a
 * physical inch, so x1000/x1 conversions preserve physical ratios exactly.
 */

export type MapTerrainTreatmentV1 =
  | "impassable"
  | "grass"
  | "cover_size1"
  | "high_ground"
  | "ordinary";

export interface MapBoundaryRectV1 {
  /** Physical milli-inches, y-up world coordinates. */
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface MapBoundaryOpeningV1 {
  openingId: string;
  laneId: string | null;
  rect: MapBoundaryRectV1;
  movementPassableAgreed: boolean | null;
  lineOfSightOpenAgreed: boolean | null;
}

export interface MapBoundaryAccessPointV1 {
  accessPointId: string;
  laneId: string | null;
  role: string;
  rect: MapBoundaryRectV1;
  connects: string[];
  /** Ground approach path in physical milli-inches (y-up). */
  approachPath: Array<{ x: number; y: number }>;
  clearanceInches: number | null;
}

export type MapBoundaryProvenanceOriginV1 =
  | "map_topology_candidate_rules_footprint"
  | "balanced_compensation_placement"
  | "not_disclosed";

export interface MapBoundaryProvenanceV1 {
  origin: MapBoundaryProvenanceOriginV1;
  /**
   * explicit_compiler_field: the compiler preview carried rulesFootprintOrigin.
   * compiler_identity_v1: the certified room row omits the field, so the
   *   origin is disclosed from the compiler's deterministic piece identity
   *   (`<seedId>:neutral-<category>-<ordinal>` is the only neutral
   *   compensation naming compiler v1.3 emits; source-derived pieces carry
   *   their source element id). This is authoritative identity data, not a
   *   pixel or template guess.
   * unavailable: neither source exists (legacy non-competitive rooms).
   */
  disclosure: "explicit_compiler_field" | "compiler_identity_v1" | "unavailable";
}

export interface MapBoundaryPieceV1 {
  pieceId: string;
  label: string;
  treatment: MapTerrainTreatmentV1;
  terrainKind: string;
  size: number | null;
  heightTier: string;
  standable: boolean;
  impassable: boolean;
  rect: MapBoundaryRectV1;
  widthInches: number;
  heightInches: number;
  openings: MapBoundaryOpeningV1[];
  accessPoints: MapBoundaryAccessPointV1[];
  provenance: MapBoundaryProvenanceV1;
  passabilityResolution: string | null;
  geometryAdjustmentSummary: string | null;
}

export interface MapBoundaryTreatmentStyleV1 {
  fill: string;
  fillOpacity: number;
  stroke: string;
  strokeOpacity: number;
  strokeDasharray?: string;
  accentStroke?: string;
  labelEn: string;
  labelZh: string;
}

export const MAP_BOUNDARY_TREATMENT_STYLES_V1: Record<
  MapTerrainTreatmentV1,
  MapBoundaryTreatmentStyleV1
> = {
  impassable: {
    fill: "#475569",
    fillOpacity: 0.52,
    stroke: "#f8fafc",
    strokeOpacity: 0.95,
    accentStroke: "#f87171",
    labelEn: "Impassable",
    labelZh: "不可通行",
  },
  grass: {
    fill: "#15803d",
    fillOpacity: 0.42,
    stroke: "#86efac",
    strokeOpacity: 0.95,
    strokeDasharray: "260 140",
    labelEn: "Grass",
    labelZh: "草丛",
  },
  cover_size1: {
    fill: "#7e22ce",
    fillOpacity: 0.42,
    stroke: "#e9d5ff",
    strokeOpacity: 0.95,
    strokeDasharray: "180 120",
    labelEn: "Size-1 cover",
    labelZh: "1 级掩体",
  },
  high_ground: {
    fill: "#f59e0b",
    fillOpacity: 0.36,
    stroke: "#fde68a",
    strokeOpacity: 0.95,
    labelEn: "Standable high ground",
    labelZh: "可站立高地",
  },
  ordinary: {
    fill: "#0e7490",
    fillOpacity: 0.4,
    stroke: "#67e8f9",
    strokeOpacity: 0.95,
    strokeDasharray: "220 160",
    labelEn: "Ordinary terrain",
    labelZh: "普通地形",
  },
};

export const MAP_BOUNDARY_OPENING_STYLE_V1 = {
  fill: "#07111f",
  fillOpacity: 0.92,
  stroke: "#34d399",
  strokeOpacity: 1,
  strokeDasharray: "200 140",
  labelEn: "Opening (passage agreed)",
  labelZh: "开口（通行已确认）",
} as const;

export const MAP_BOUNDARY_ACCESS_STYLE_V1 = {
  fill: "#fbbf24",
  fillOpacity: 0.78,
  stroke: "#fef3c7",
  strokeOpacity: 1,
  approachStroke: "#fde68a",
  approachDasharray: "180 140",
  labelEn: "Ramp / access point",
  labelZh: "坡道 / 通道点",
} as const;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function finiteNumber(value: unknown): number | null {
  const numeric = typeof value === "number" ? value : Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function inchesRectToMilli(value: any): MapBoundaryRectV1 | null {
  const minX = finiteNumber(value?.xMin ?? value?.minXInches);
  const maxX = finiteNumber(value?.xMax ?? value?.maxXInches);
  const minY = finiteNumber(value?.yMin ?? value?.minYInches);
  const maxY = finiteNumber(value?.yMax ?? value?.maxYInches);
  if (minX === null || maxX === null || minY === null || maxY === null
    || maxX <= minX || maxY <= minY) return null;
  return {
    minX: Math.round(minX * 1000),
    maxX: Math.round(maxX * 1000),
    minY: Math.round(minY * 1000),
    maxY: Math.round(maxY * 1000),
  };
}

function milliRect(value: any): MapBoundaryRectV1 | null {
  const minX = finiteNumber(value?.minXMilliInches);
  const maxX = finiteNumber(value?.maxXMilliInches);
  const minY = finiteNumber(value?.minYMilliInches);
  const maxY = finiteNumber(value?.maxYMilliInches);
  if (minX === null || maxX === null || minY === null || maxY === null
    || maxX <= minX || maxY <= minY) return null;
  return { minX, maxX, minY, maxY };
}

function anyRectToMilli(value: any): MapBoundaryRectV1 | null {
  return milliRect(value) || inchesRectToMilli(value);
}

function inchPointToMilli(value: any): { x: number; y: number } | null {
  const x = finiteNumber(value?.x ?? value?.xInches);
  const y = finiteNumber(value?.y ?? value?.yInches);
  if (x === null || y === null) return null;
  return { x: Math.round(x * 1000), y: Math.round(y * 1000) };
}

export function treatmentForTerrainV1(input: {
  terrainKind?: unknown;
  size?: unknown;
  standableHorizontalSurface?: unknown;
  heightTier?: unknown;
}): MapTerrainTreatmentV1 {
  const kind = text(input.terrainKind).toLowerCase() || "ordinary";
  const size = finiteNumber(input.size);
  const standable = input.standableHorizontalSurface === true;
  const heightTier = text(input.heightTier).toLowerCase();
  if (kind === "impassable") return "impassable";
  if (kind === "grass") return "grass";
  if (standable || heightTier === "high_ground") return "high_ground";
  if (size === 1) return "cover_size1";
  return "ordinary";
}

function openingsFrom(value: any): MapBoundaryOpeningV1[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry: any, index: number) => {
    const rect = anyRectToMilli(entry?.footprint);
    if (!rect) return [];
    return [{
      openingId: text(entry?.openingId) || `opening-${index + 1}`,
      laneId: text(entry?.laneId) || null,
      rect,
      movementPassableAgreed: typeof entry?.movementPassableAgreed === "boolean"
        ? entry.movementPassableAgreed : null,
      lineOfSightOpenAgreed: typeof entry?.lineOfSightOpenAgreed === "boolean"
        ? entry.lineOfSightOpenAgreed : null,
    }];
  });
}

function accessPointsFrom(value: any): MapBoundaryAccessPointV1[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry: any, index: number) => {
    const rect = anyRectToMilli(entry?.footprint);
    if (!rect) return [];
    return [{
      accessPointId: text(entry?.accessPointId) || `access-${index + 1}`,
      laneId: text(entry?.laneId) || null,
      role: text(entry?.role).toLowerCase() || "generic",
      rect,
      connects: Array.isArray(entry?.connects)
        ? entry.connects.map((connect: unknown) => text(connect)).filter(Boolean)
        : [],
      approachPath: (Array.isArray(entry?.groundApproachPath)
        ? entry.groundApproachPath : [])
        .map(inchPointToMilli)
        .filter((point: { x: number; y: number } | null) => Boolean(point)),
      clearanceInches: finiteNumber(entry?.selectedClearanceInches),
    }];
  });
}

function geometryAdjustmentSummary(value: any): string | null {
  const kind = text(value?.kind);
  if (!kind || kind === "none") return null;
  const translation = value?.translationInches || {};
  const x = finiteNumber(translation.x) ?? 0;
  const y = finiteNumber(translation.y) ?? 0;
  const distance = Math.hypot(x, y);
  return `${kind} · ${distance.toFixed(3)}in bounded translation`;
}

/**
 * Neutral-compensation pieces are the only ones the compiler names
 * `<seedId>:neutral-<category>-<ordinal>`; source-derived pieces carry their
 * source element id (`<seedId>:<sourceElementId>`). When the authoritative
 * explicit field is unavailable (certified room rows), disclose the origin
 * from this deterministic compiler identity and say so.
 */
function provenanceFromIdentity(pieceId: string): MapBoundaryProvenanceV1 {
  const marker = ":neutral-";
  const index = pieceId.indexOf(marker);
  if (index > 0) {
    return { origin: "balanced_compensation_placement", disclosure: "compiler_identity_v1" };
  }
  if (pieceId.includes(":")) {
    return { origin: "map_topology_candidate_rules_footprint", disclosure: "compiler_identity_v1" };
  }
  return { origin: "not_disclosed", disclosure: "unavailable" };
}

function provenanceFromExplicit(value: any): MapBoundaryProvenanceV1 {
  const origin = text(value);
  if (origin === "map_topology_candidate_rules_footprint"
    || origin === "balanced_compensation_placement") {
    return { origin, disclosure: "explicit_compiler_field" };
  }
  return { origin: "not_disclosed", disclosure: "unavailable" };
}

function finishPiece(input: {
  pieceId: string;
  label: string;
  terrainKind: unknown;
  size: unknown;
  heightTier: unknown;
  standable: unknown;
  rect: MapBoundaryRectV1;
  openings: MapBoundaryOpeningV1[];
  accessPoints: MapBoundaryAccessPointV1[];
  provenance: MapBoundaryProvenanceV1;
  passabilityResolution?: unknown;
  geometryAdjustment?: unknown;
}): MapBoundaryPieceV1 {
  const terrainKind = text(input.terrainKind).toLowerCase() || "ordinary";
  const size = finiteNumber(input.size);
  const heightTier = text(input.heightTier).toLowerCase() || "ground_level";
  const standable = input.standable === true;
  const treatment = treatmentForTerrainV1({
    terrainKind, size, standableHorizontalSurface: standable, heightTier,
  });
  return {
    pieceId: input.pieceId,
    label: input.label,
    treatment,
    terrainKind,
    size: size === null ? null : Math.round(size),
    heightTier,
    standable,
    impassable: terrainKind === "impassable",
    rect: input.rect,
    widthInches: (input.rect.maxX - input.rect.minX) / 1000,
    heightInches: (input.rect.maxY - input.rect.minY) / 1000,
    openings: input.openings,
    accessPoints: input.accessPoints,
    provenance: input.provenance,
    passabilityResolution: text(input.passabilityResolution) || null,
    geometryAdjustmentSummary: geometryAdjustmentSummary(input.geometryAdjustment),
  };
}

/** Normalize one compiler-v1.3 configurator-preview Rules terrain piece (inches). */
export function mapBoundaryPieceFromCompiledPreviewV1(piece: any): MapBoundaryPieceV1 | null {
  const rect = inchesRectToMilli(piece?.footprint);
  const pieceId = text(piece?.terrainPieceId);
  if (!rect || !pieceId) return null;
  return finishPiece({
    pieceId,
    label: text(piece?.sourceFeature) || text(piece?.sourceElementId) || pieceId,
    terrainKind: piece?.terrainKind,
    size: piece?.size,
    heightTier: piece?.heightTier,
    standable: piece?.standableHorizontalSurface === true,
    rect,
    openings: openingsFrom(piece?.openings),
    accessPoints: accessPointsFrom(piece?.accessPoints),
    provenance: provenanceFromExplicit(piece?.rulesFootprintOrigin),
    passabilityResolution: piece?.passabilityResolution,
    geometryAdjustment: piece?.geometryAdjustment,
  });
}

/**
 * Normalize one certified room `board.terrain` row. The row's own footprint is
 * milli-inch authoritative; openings/access points are the frozen plan clones
 * (inch footprints and approach paths) and are converted exactly (x1000).
 * Provenance is disclosed from the deterministic compiler piece identity
 * because certified room rows do not carry the explicit origin field.
 */
export function mapBoundaryPieceFromRoomBoardRowV1(row: any): MapBoundaryPieceV1 | null {
  const rect = milliRect(row?.footprint) || inchesRectToMilli(row?.footprint);
  const pieceId = text(row?.id) || text(row?.terrainId) || text(row?.terrainPieceId);
  if (!rect || !pieceId) return null;
  const explicit = text(row?.rulesFootprintOrigin);
  return finishPiece({
    pieceId,
    label: pieceId,
    terrainKind: row?.terrainKind,
    size: row?.size,
    heightTier: row?.heightTier ?? row?.elevation,
    standable: row?.standableHorizontalSurface === true
      || row?.elevationSurface === true,
    rect,
    openings: openingsFrom(row?.openings),
    accessPoints: accessPointsFrom(row?.accessPoints),
    provenance: explicit
      ? provenanceFromExplicit(explicit)
      : provenanceFromIdentity(pieceId),
    passabilityResolution: row?.passabilityResolution,
  });
}

/** Smallest-footprint piece whose authoritative rect contains the point. */
export function mapBoundaryPieceAtPointV1(
  pieces: readonly MapBoundaryPieceV1[],
  point: { xMilliInches: number; yMilliInches: number },
): MapBoundaryPieceV1 | null {
  const containing = pieces.filter((piece) => (
    point.xMilliInches >= piece.rect.minX && point.xMilliInches <= piece.rect.maxX
    && point.yMilliInches >= piece.rect.minY && point.yMilliInches <= piece.rect.maxY
  ));
  containing.sort((left, right) => (
    (left.rect.maxX - left.rect.minX) * (left.rect.maxY - left.rect.minY)
    - (right.rect.maxX - right.rect.minX) * (right.rect.maxY - right.rect.minY)
  ));
  return containing[0] || null;
}

export function mapBoundaryTreatmentLabelV1(
  treatment: MapTerrainTreatmentV1,
  zh: boolean,
): string {
  const style = MAP_BOUNDARY_TREATMENT_STYLES_V1[treatment];
  return zh ? style.labelZh : style.labelEn;
}

export function mapBoundaryProvenanceLabelV1(
  provenance: MapBoundaryProvenanceV1,
  zh: boolean,
): string {
  const origin = provenance.origin === "map_topology_candidate_rules_footprint"
    ? (zh ? "源自地图拓扑" : "source-derived")
    : provenance.origin === "balanced_compensation_placement"
      ? (zh ? "中立平衡补偿" : "neutral compensation")
      : (zh ? "来源未披露" : "provenance not disclosed");
  if (provenance.disclosure === "compiler_identity_v1") {
    return zh ? `${origin}（按编译器身份披露）` : `${origin} (via compiler identity)`;
  }
  return origin;
}

function passageSummaryV1(piece: MapBoundaryPieceV1, zh: boolean): string {
  const parts: string[] = [];
  for (const opening of piece.openings) {
    parts.push(zh
      ? `开口 ${opening.laneId || opening.openingId}`
      : `opening ${opening.laneId || opening.openingId}`);
  }
  for (const access of piece.accessPoints) {
    parts.push(zh
      ? `坡道 ${access.laneId || access.accessPointId}`
      : `ramp ${access.laneId || access.accessPointId}`);
  }
  return parts.join(zh ? "；" : "; ");
}

/**
 * Hover/selection detail line: terrain name, type, Size, height, passability
 * and relevant passage. Every value comes from the normalized authoritative
 * piece; unknowns are shown as "unknown", never guessed.
 */
export function mapBoundaryDetailLineV1(piece: MapBoundaryPieceV1, zh: boolean): string {
  const type = mapBoundaryTreatmentLabelV1(piece.treatment, zh);
  const size = piece.size === null
    ? (zh ? "尺寸未知" : "Size unknown")
    : `Size ${piece.size}`;
  const height = piece.heightTier === "high_ground"
    ? (zh ? "高地" : "high ground")
    : (zh ? "地面层" : "ground level");
  const passability = piece.passabilityResolution
    || (piece.impassable
      ? (piece.openings.length > 0
        ? (zh ? "不可通行（编译开口除外）" : "impassable except compiled openings")
        : (zh ? "不可通行" : "impassable"))
      : piece.standable
        ? (zh ? "可经通道点站立" : "standable via access points")
        : (zh ? "可通行" : "passable"));
  const provenance = mapBoundaryProvenanceLabelV1(piece.provenance, zh);
  const passage = passageSummaryV1(piece, zh);
  const dimension = `${piece.widthInches.toFixed(2)}×${piece.heightInches.toFixed(2)}in`;
  return [
    `${piece.label} · ${type}`,
    size,
    height,
    passability,
    dimension,
    provenance,
    passage || null,
  ].filter(Boolean).join(zh ? " · " : " · ");
}
