// Ticket 24 / Slice 254-R3 — semantic-map geometry contract declarations.

export const OFFICIAL_COMPETITIVE_MAP_SEMANTIC_GEOMETRY_V1_SCHEMA:
  "starcraft_tmg_official_competitive_map_semantic_geometry_v1";
export const OFFICIAL_COMPETITIVE_MAP_SEMANTIC_GEOMETRY_CATALOGUE_V1_SCHEMA:
  "starcraft_tmg_official_competitive_map_semantic_geometry_catalogue_v1";
export const OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ALIGNMENT_RECEIPT_V1_SCHEMA:
  "starcraft_tmg_official_competitive_map_semantic_alignment_receipt_v1";

export type SemanticTerrainClassV1 =
  | "impassable_water"
  | "impassable_void"
  | "impassable_structure"
  | "standable_high_ground"
  | "cliff_edge"
  | "ramp_access"
  | "grass_sight"
  | "ordinary_cover";

export const SEMANTIC_TERRAIN_CLASSES_V1: readonly SemanticTerrainClassV1[];
export const SEMANTIC_GEOMETRY_EXCLUSIVE_CELL_OWNERSHIP_POLICY:
  "exclusive_inscribed_high_structure_water_v1";
export const SEMANTIC_GEOMETRY_COVERING_CELL_INTERSECTION_POLICY:
  "positive_area_polygon_cell_v1";

export interface SemanticGeometryPointV1 {
  readonly x: number;
  readonly y: number;
}

export type SemanticGeometryShapeV1 =
  | Readonly<{ kind: "polygon"; rings: readonly (readonly SemanticGeometryPointV1[])[] }>
  | Readonly<{ kind: "polyline"; path: readonly SemanticGeometryPointV1[] }>
  | Readonly<{
      kind: "connector";
      path: readonly SemanticGeometryPointV1[];
      widthNormalized: number;
      connects: readonly ["ground", "high"];
    }>;

export interface SemanticGeometryRegionV1 {
  readonly regionId: string;
  readonly label: string;
  readonly semanticClass: SemanticTerrainClassV1;
  readonly rulesSemantics: string;
  readonly artEvidence: string;
  readonly reviewNote: string;
  readonly linkedRegionId: string | null;
  /** Fine grass/cover requires the explicit positive-area covering policy. */
  readonly rasterResolutionMilliInches?: 125;
  readonly geometry: SemanticGeometryShapeV1;
}

export interface SemanticGeometryBindingV1 {
  readonly schema: typeof OFFICIAL_COMPETITIVE_MAP_SEMANTIC_GEOMETRY_V1_SCHEMA;
  readonly version: string;
  readonly seedId: string;
  readonly displayName: string;
  readonly gameEra: string;
  readonly art: Readonly<{
    assetPath: string;
    pixelSize: Readonly<{ width: number; height: number }>;
    origin: "top_left";
    generatedOriginal: boolean;
    overlays?: readonly Readonly<{
      overlayId: string;
      assetPath: string;
      sha256: string;
      rectangleNormalized: Readonly<{
        xMin: number; xMax: number; yMin: number; yMax: number;
      }>;
      flipX?: true;
    }>[];
  }>;
  readonly normalizedSpace: Readonly<{
    width: 1000; height: 1000; origin: "bottom_left";
  }>;
  readonly battlefield: Readonly<{
    widthInches: number; heightInches: number; origin: "bottom_left";
  }>;
  readonly transform: Readonly<Record<string, unknown>>;
  readonly regions: readonly SemanticGeometryRegionV1[];
  readonly review: Readonly<{
    authoredAt: string;
    author: string;
    method: string;
    runtimePixelInference: false;
    contourToleranceNormalized: number;
    impassableCellOwnershipPolicy?: typeof SEMANTIC_GEOMETRY_EXCLUSIVE_CELL_OWNERSHIP_POLICY;
    coveringCellIntersectionPolicy?: typeof SEMANTIC_GEOMETRY_COVERING_CELL_INTERSECTION_POLICY;
    sourceTopologyAnchors: readonly string[];
    ambiguities: readonly string[];
  }>;
  readonly counts: Readonly<{
    regions: number;
    byClass: Readonly<Record<SemanticTerrainClassV1, number>>;
  }>;
  readonly runtimePixelInferenceAllowed: false;
  readonly rulesAuthorityBeforeIntegration: false;
  readonly rulesTruth: string;
  readonly trainingTruth: false;
  readonly geometryHash: string;
  readonly bindingHash: string;
}

export interface SemanticGeometryCatalogueEntryV1 {
  readonly seedId: string;
  readonly status: "authored_reviewed_pending_rules_integration"
    | "pending_semantic_authoring";
  readonly bindingHash: string | null;
  readonly regionCount: number;
  readonly binding: SemanticGeometryBindingV1 | null;
}

export interface SemanticGeometryCatalogueV1 {
  readonly schema:
    typeof OFFICIAL_COMPETITIVE_MAP_SEMANTIC_GEOMETRY_CATALOGUE_V1_SCHEMA;
  readonly entries: readonly SemanticGeometryCatalogueEntryV1[];
  readonly counts: Readonly<{
    maps: number; authored: number; pending: number; regions: number;
  }>;
  readonly contoursAreAuthoredReviewedBuildAssets: true;
  readonly runtimePixelInferenceAllowed: false;
  readonly artAndRulesProjectionShareCoordinateSystem: true;
  readonly rulesAuthorityBeforeIntegration: false;
  readonly trainingTruth: false;
  readonly catalogueHash: string;
}

export interface SemanticAlignmentReceiptV1 {
  readonly schema:
    typeof OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ALIGNMENT_RECEIPT_V1_SCHEMA;
  readonly seedId: string;
  readonly bindingHash: string;
  readonly geometryHash: string;
  readonly sampleCount: number;
  readonly samples: readonly Readonly<Record<string, unknown>>[];
  readonly regionSummaries: readonly Readonly<Record<string, unknown>>[];
  readonly totalsByClass: Readonly<Record<string, unknown>>;
  readonly maxRoundtripErrorNormalized: number;
  readonly allSamplePixelsInsideArt: boolean;
  readonly demonstratesNormalizedPixelInchMapping: boolean;
  readonly ambiguities: readonly string[];
  readonly runtimePixelInferenceUsed: false;
  readonly rulesAuthority: false;
  readonly trainingTruth: false;
  readonly receiptHash: string;
}

export function semanticGeometryTransformV1(
  binding: SemanticGeometryBindingV1,
): Readonly<Record<string, unknown>>;

export function normalizedToArtPixelV1(
  point: SemanticGeometryPointV1, binding: SemanticGeometryBindingV1,
): SemanticGeometryPointV1;
export function artPixelToNormalizedV1(
  point: SemanticGeometryPointV1, binding: SemanticGeometryBindingV1,
): SemanticGeometryPointV1;
export function normalizedToInchesV1(
  point: SemanticGeometryPointV1, binding: SemanticGeometryBindingV1,
): SemanticGeometryPointV1;
export function inchesToNormalizedV1(
  point: SemanticGeometryPointV1, binding: SemanticGeometryBindingV1,
): SemanticGeometryPointV1;

export function projectSemanticGeometryRegionV1(
  region: SemanticGeometryRegionV1,
  binding: SemanticGeometryBindingV1,
  target?: "inches" | "artPixel" | "normalized",
): Readonly<Record<string, unknown>>;

export function semanticRegionAreaSquareInchesV1(
  region: SemanticGeometryRegionV1, binding: SemanticGeometryBindingV1,
): number;

export function createOfficialCompetitiveMapSemanticGeometryBindingV1(
  raw: unknown,
): SemanticGeometryBindingV1;
export function verifyOfficialCompetitiveMapSemanticGeometryBindingV1(
  binding: SemanticGeometryBindingV1,
): true;
export function auditSemanticGeometryClassSeparationV1(
  binding: SemanticGeometryBindingV1,
): Readonly<{ overlapFree: boolean; violations: readonly string[] }>;

export function createOfficialCompetitiveMapSemanticGeometryCatalogueV1(input?: {
  bindings?: readonly unknown[];
  seedCatalogue?: Readonly<{ seeds: readonly Readonly<{ seedId: string }>[] }>;
}): SemanticGeometryCatalogueV1;
export function verifyOfficialCompetitiveMapSemanticGeometryCatalogueV1(
  catalogue: SemanticGeometryCatalogueV1,
): true;
export function getOfficialCompetitiveMapSemanticGeometryV1(
  catalogue: SemanticGeometryCatalogueV1, seedId: string,
): SemanticGeometryBindingV1;

export function createSemanticGeometryAlignmentReceiptV1(
  binding: SemanticGeometryBindingV1,
  input?: { includeEdgeMidpoints?: boolean },
): SemanticAlignmentReceiptV1;
