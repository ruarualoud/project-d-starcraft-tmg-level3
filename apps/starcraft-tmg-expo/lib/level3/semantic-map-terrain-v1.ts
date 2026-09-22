// Ticket 24 / Slices 254-R3–254-R5 — UI bridge for the semantic map terrain
// surface. Pure re-exports of the browser-safe product-composition modules
// plus presentation helpers shared by the layer and editor components.
// Nothing here computes gameplay truth: all geometry is authored build data
// projected through the binding's shared coordinate transform.

export {
  SEMANTIC_TERRAIN_CLASSES_V1,
  createOfficialCompetitiveMapSemanticGeometryBindingV1,
  createOfficialCompetitiveMapSemanticGeometryCatalogueV1,
  createSemanticGeometryAlignmentReceiptV1,
  getOfficialCompetitiveMapSemanticGeometryV1,
  normalizedToArtPixelV1,
  normalizedToInchesV1,
  projectSemanticGeometryRegionV1,
  semanticRegionAreaSquareInchesV1,
} from "../../../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";

export {
  applyOfficialCompetitiveMapTerrainEditorOperationV1,
  auditOfficialCompetitiveMapTerrainLayoutV1,
  createOfficialCompetitiveMapTerrainLibraryV1,
  generateSeededTerrainLayoutV1,
  terrainLibraryPieceTypeV1,
  terrainLibraryScaleV1,
  terrainThemeForSeedV1,
  terrainThemeTokensV1,
  verifyOfficialCompetitiveMapTerrainLibraryV1,
} from "../../../../packages/product-composition/official-competitive-map-terrain-library-v1.mjs";

import type {
  SemanticGeometryBindingV1,
  SemanticGeometryRegionV1,
  SemanticTerrainClassV1,
} from "../../../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import type { TerrainLibraryV1 } from
  "../../../../packages/product-composition/official-competitive-map-terrain-library-v1.mjs";

export type {
  SemanticGeometryBindingV1,
  SemanticGeometryRegionV1,
  SemanticTerrainClassV1,
  TerrainLibraryV1,
};

export type SemanticLang = "en" | "zh";

/** SVG point strings in the binding's normalized space with the single
 *  bottom-left → top-left flip owned here (viewBox `0 0 1000 1000`). */
export function semanticRingToSvgPoints(
  ring: readonly { readonly x: number; readonly y: number }[],
): string {
  return ring.map((point) => `${point.x},${1000 - point.y}`).join(" ");
}

export function semanticRegionSvgGeometry(region: SemanticGeometryRegionV1): {
  kind: "polygon" | "polyline" | "connector";
  rings?: string[];
  points?: string;
  width?: number;
} {
  if (region.geometry.kind === "polygon") {
    return { kind: "polygon",
      rings: region.geometry.rings.map((ring) => semanticRingToSvgPoints(ring)) };
  }
  if (region.geometry.kind === "connector") {
    return { kind: "connector",
      points: region.geometry.path.map((point) => (
        `${point.x},${1000 - point.y}`)).join(" "),
      width: region.geometry.widthNormalized };
  }
  return { kind: "polyline",
    points: region.geometry.path.map((point) => (
      `${point.x},${1000 - point.y}`)).join(" ") };
}

/** Presentation-only per-class treatment defaults; the map theme supplies the
 *  fill/stroke colours. Dashes and opacities never encode gameplay truth. */
export const SEMANTIC_CLASS_PRESENTATION: Record<SemanticTerrainClassV1, {
  fillOpacity: number;
  strokeWidth: number;
  strokeDasharray?: string;
  legendOrder: number;
}> = {
  impassable_water: { fillOpacity: 0.42, strokeWidth: 3, legendOrder: 1 },
  impassable_void: { fillOpacity: 0.55, strokeWidth: 3, legendOrder: 2 },
  impassable_structure: { fillOpacity: 0.5, strokeWidth: 3.2, legendOrder: 3 },
  standable_high_ground: { fillOpacity: 0.2, strokeWidth: 3.4, legendOrder: 4 },
  cliff_edge: { fillOpacity: 0, strokeWidth: 4.4, strokeDasharray: "14 7",
    legendOrder: 5 },
  ramp_access: { fillOpacity: 0.25, strokeWidth: 3, strokeDasharray: "6 5",
    legendOrder: 6 },
  grass_sight: { fillOpacity: 0.16, strokeWidth: 2.6, strokeDasharray: "10 6",
    legendOrder: 7 },
  ordinary_cover: { fillOpacity: 0.14, strokeWidth: 2.4,
    strokeDasharray: "3 6", legendOrder: 8 },
};

export function semanticClassLabel(
  klass: SemanticTerrainClassV1, lang: SemanticLang,
): string {
  const zh = lang === "zh";
  switch (klass) {
    case "impassable_water": return zh ? "不可通行 · 水域" : "Impassable · water";
    case "impassable_void": return zh ? "不可通行 · 虚空" : "Impassable · void";
    case "impassable_structure":
      return zh ? "不可通行 · 墙体" : "Impassable · structure";
    case "standable_high_ground":
      return zh ? "可站立高地" : "Standable high ground";
    case "cliff_edge": return zh ? "悬崖边界" : "Cliff edge";
    case "ramp_access": return zh ? "坡道 / 通道" : "Ramp / access";
    case "grass_sight": return zh ? "草丛 · 遮蔽视线" : "Grass · sight break";
    case "ordinary_cover": return zh ? "普通掩体" : "Ordinary cover";
    default: return klass;
  }
}

export function semanticClassSemanticsText(
  klass: SemanticTerrainClassV1, lang: SemanticLang,
): string {
  const zh = lang === "zh";
  switch (klass) {
    case "impassable_water":
      return zh ? "阻挡移动与摆放（待 Rules 集成确认）"
        : "Blocks movement and placement (pending Rules integration)";
    case "impassable_void":
      return zh ? "阻挡移动与摆放（待 Rules 集成确认）"
        : "Blocks movement and placement (pending Rules integration)";
    case "impassable_structure":
      return zh ? "阻挡移动与摆放（待 Rules 集成确认）"
        : "Blocks movement and placement (pending Rules integration)";
    case "standable_high_ground":
      return zh ? "顶面可站立的高地（待 Rules 集成确认）"
        : "Standable elevated surface (pending Rules integration)";
    case "cliff_edge":
      return zh ? "海拔边界；除连接坡道外不可跨越（待 Rules 集成确认）"
        : "Elevation boundary; crossing blocked except at linked ramps (pending Rules integration)";
    case "ramp_access":
      return zh ? "地面 ↔ 高地连接通道"
        : "Ground ↔ high-ground connector";
    case "grass_sight":
      return zh ? "遮蔽视线，不阻挡移动"
        : "Breaks sight; does not block movement";
    case "ordinary_cover":
      return zh ? "可通行的轻型掩体"
        : "Passable light cover";
    default: return "";
  }
}

export interface SemanticThemeClassTokens { fill: string; stroke: string }

export function semanticThemeClassTokens(
  library: TerrainLibraryV1, themeId: string,
): Record<string, SemanticThemeClassTokens> {
  const theme = library.contract.themes[themeId];
  return (theme?.classTokens ?? {}) as Record<string, SemanticThemeClassTokens>;
}

export const SEMANTIC_THEME_IDS = [
  "brood_war_jungle",
  "brood_war_badlands",
  "brood_war_platform",
  "starcraft_2_technology",
  "starcraft_2_alien",
] as const;
export type SemanticThemeId = typeof SEMANTIC_THEME_IDS[number];
