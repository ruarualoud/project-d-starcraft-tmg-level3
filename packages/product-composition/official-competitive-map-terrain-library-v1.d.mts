// Ticket 24 / Slice 254-R4 — terrain library declarations.

export const OFFICIAL_COMPETITIVE_MAP_TERRAIN_LIBRARY_V1_SCHEMA:
  "starcraft_tmg_official_competitive_map_terrain_library_v1";
export const OFFICIAL_COMPETITIVE_MAP_TERRAIN_LAYOUT_V1_SCHEMA:
  "starcraft_tmg_official_competitive_map_terrain_layout_v1";
export const OFFICIAL_COMPETITIVE_MAP_TERRAIN_LAYOUT_AUDIT_V1_SCHEMA:
  "starcraft_tmg_official_competitive_map_terrain_layout_audit_v1";

export interface TerrainLibraryPieceTypeV1 {
  readonly typeId: string;
  readonly terrainKind: "ordinary" | "grass" | "impassable";
  readonly size: number;
  readonly heightTier: string;
  readonly standableHorizontalSurface: boolean;
  readonly defaultFootprintInches: Readonly<{ width: number; height: number }>;
  readonly blocksPlacement: boolean;
  readonly rulesSemantics: string;
}

export interface TerrainLibraryScaleV1 {
  readonly engagementScale: string;
  readonly mineralBand: string;
  readonly battlefield: Readonly<{ widthInches: number; heightInches: number }>;
  readonly currentMissionDeploymentGeometryCoverage: string;
  readonly referenceSeedId: string;
  readonly targetCounts: Readonly<{
    total: number; size1: number; size2: number; size3Plus: number; grass: number;
  }>;
}

export interface TerrainLibraryThemeV1 {
  readonly label: string;
  readonly gameEra: string;
  readonly classTokens: Readonly<Record<string, Readonly<{
    fill: string; stroke: string;
  }>>>;
  readonly pieceStyles: Readonly<Record<string, readonly string[]>>;
}

export interface TerrainLibraryV1 {
  readonly schema: typeof OFFICIAL_COMPETITIVE_MAP_TERRAIN_LIBRARY_V1_SCHEMA;
  readonly contract: Readonly<{
    engagementScales: readonly TerrainLibraryScaleV1[];
    pieceTypes: readonly TerrainLibraryPieceTypeV1[];
    baseProfiles: readonly Readonly<Record<string, unknown>>[];
    clearanceByClassInches: Readonly<Record<string, number>>;
    spacing: Readonly<{
      majorStructureMinimumSeparationInches: number; derivation: string;
    }>;
    rotationStepDegrees: number;
    editorPreview: Readonly<{
      gridStepInches: number;
      controlDistanceInches: number;
      quarterTargetRatios: readonly number[];
      authority: "editor_preview_only_not_rules_certification";
    }>;
    themes: Readonly<Record<string, TerrainLibraryThemeV1>>;
    themeBySeedId: Readonly<Record<string, string>>;
    derivedFrom: Readonly<Record<string, unknown>>;
  }>;
  readonly contractHash: string;
  readonly themesArePresentationOnly: true;
  readonly geometryAndSemanticsThemeInvariant: true;
  readonly layoutsAreEditorPreviewNotRulesAuthority: true;
  readonly certificationPreviewOnly: true;
  readonly trainingTruth: false;
  readonly libraryHash: string;
}

export interface TerrainLayoutPieceV1 {
  readonly pieceId: string;
  readonly typeId: string;
  readonly terrainKind: string;
  readonly size: number;
  readonly heightTier: string;
  readonly standableHorizontalSurface: boolean;
  readonly blocksPlacement: boolean;
  readonly centreInches: Readonly<{ x: number; y: number }>;
  readonly rotationDegrees: number;
  readonly footprintInches: Readonly<{
    xMin: number; xMax: number; yMin: number; yMax: number;
  }>;
  readonly styleId: string | null;
  readonly disabled: boolean;
  readonly provenance: "seeded_generator" | "manual_editor";
}

export interface TerrainLayoutV1 {
  readonly schema: typeof OFFICIAL_COMPETITIVE_MAP_TERRAIN_LAYOUT_V1_SCHEMA;
  readonly layoutId: string;
  readonly engagementScale: string;
  readonly battlefield: Readonly<{ widthInches: number; heightInches: number }>;
  readonly seedText: string;
  readonly semanticBindingSeedId: string | null;
  readonly pieces: readonly TerrainLayoutPieceV1[];
  readonly operationLog: readonly Readonly<Record<string, unknown>>[];
  readonly editorPreviewOnly: true;
  readonly rulesAuthority: false;
  readonly trainingTruth: false;
  readonly layoutHash: string;
}

export type TerrainEditorOperationV1 =
  | Readonly<{ kind: "add"; typeId: string; pieceId?: string;
      centreInches?: { x: number; y: number }; rotationDegrees?: number;
      styleId?: string }>
  | Readonly<{ kind: "move"; pieceId: string;
      centreInches: { x: number; y: number } }>
  | Readonly<{ kind: "translate"; pieceId: string;
      dxInches?: number; dyInches?: number }>
  | Readonly<{ kind: "rotate"; pieceId: string; deltaDegrees?: number }>
  | Readonly<{ kind: "changeType"; pieceId: string; typeId: string }>
  | Readonly<{ kind: "changeStyle"; pieceId: string; styleId: string;
      themeId?: string }>
  | Readonly<{ kind: "disable" | "enable"; pieceId: string }>
  | Readonly<{ kind: "remove"; pieceId: string }>;

export interface TerrainLayoutAuditV1 {
  readonly schema: typeof OFFICIAL_COMPETITIVE_MAP_TERRAIN_LAYOUT_AUDIT_V1_SCHEMA;
  readonly layoutHash: string;
  readonly counts: Readonly<Record<string, number>>;
  readonly countChecks: Readonly<Record<string, Readonly<{
    target: number; actual: number; ok: boolean;
  }>>>;
  readonly spacing: Readonly<{
    minimumMajorSeparationInches: number | null;
    requiredMajorSeparationInches: number;
    violations: readonly string[];
  }>;
  readonly overlapViolations: readonly string[];
  readonly boundsViolations: readonly string[];
  readonly semanticViolations: readonly string[];
  readonly completeBaseTransit: Readonly<{
    everyCurrentBaseProfileTransits: boolean;
    profiles: readonly Readonly<{ baseId: string; transits: boolean }>[];
  }>;
  readonly missionReachability: Readonly<{
    targets: readonly Readonly<{
      targetId: string;
      reachableByAtLeastOneCurrentBaseFromBothSides: boolean;
      perSide: readonly boolean[];
      coordinate?: Readonly<{ x: number; y: number }>;
      adjustedFromQuarterInches?: number;
    }>[];
    everyTargetReachableByAtLeastOneCurrentBaseFromBothSides: boolean;
  }>;
  readonly certificationPreview: Readonly<{
    status: "passing_preview" | "failing_preview";
    failures: readonly string[];
    authority: "editor_preview_only_not_rules_certification";
    rulesAuthority: false;
  }>;
  readonly trainingTruth: false;
  readonly auditHash: string;
}

export function createOfficialCompetitiveMapTerrainLibraryV1(input?: {
  contract?: unknown;
}): TerrainLibraryV1;
export function verifyOfficialCompetitiveMapTerrainLibraryV1(
  library: TerrainLibraryV1,
): true;
export function terrainLibraryScaleV1(
  library: TerrainLibraryV1, engagementScale: string,
): TerrainLibraryScaleV1;
export function terrainLibraryPieceTypeV1(
  library: TerrainLibraryV1, typeId: string,
): TerrainLibraryPieceTypeV1;
export function terrainThemeTokensV1(
  library: TerrainLibraryV1, themeId: string,
): TerrainLibraryThemeV1;
export function terrainThemeForSeedV1(
  library: TerrainLibraryV1, seedId: string,
): string | null;

export function generateSeededTerrainLayoutV1(library: TerrainLibraryV1, input: {
  engagementScale: string;
  seedText: string;
  semanticBinding?: unknown;
}): TerrainLayoutV1;

export function applyOfficialCompetitiveMapTerrainEditorOperationV1(
  library: TerrainLibraryV1,
  layout: TerrainLayoutV1,
  operation: TerrainEditorOperationV1,
): TerrainLayoutV1;

export function auditOfficialCompetitiveMapTerrainLayoutV1(
  library: TerrainLibraryV1,
  layout: TerrainLayoutV1,
  input?: { semanticBinding?: unknown },
): TerrainLayoutAuditV1;
