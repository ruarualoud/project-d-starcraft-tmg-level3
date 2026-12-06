// Same frozen 36x36 Skirmish cards; a connected coastal tabletop adaptation.
// This is isolated authoring INPUT, not a runtime pixel classifier or promotion.
import { OHANA_SEMANTIC_GEOMETRY_V5 as parent } from
  "../../../content/competitive-map-semantic-geometry/r8-maps/ohana-semantic-geometry-candidate-v5.mjs";
import { SPEC as originalSpec } from "./ohana.mjs";

const normalized = points => points.map(([x, y]) => [
  Number((x / 1254 * 1000).toFixed(3)),
  Number(((1 - y / 1254) * 1000).toFixed(3)),
]);
// The source/art review found actual water under three historical rim traces.
// Move only the relevant inner-rim vertices back onto the drawn plateau;
// do not relabel water or carve a control-disc hole to preserve an old trace.
const coastReviewedRing = region => region.geometry.rings.map(ring => ring.map(([x, y]) => {
  if (region.regionId === "plateau_tl" && y > 960) {
    return [x, x < 130 ? 955 : 965];
  }
  if (region.regionId === "plateau_tr" && y > 960) {
    return [Math.min(x, 678), x < 600 ? 955 : x < 660 ? 966 : 951];
  }
  if (region.regionId === "plateau_west_paved" && x < 60) {
    return [x < 40 ? 60 : 65, y];
  }
  if (region.regionId === "plateau_br" && x > 940) {
    return [y < 150 ? 935 : 941, y];
  }
  return [x, y];
}));
const preserved = parent.regions.filter(region => region.semanticClass !== "impassable_water"
  && region.semanticClass !== "ramp_access" && region.regionId !== "plateau_bc")
  .map(region => ({ kind: "hand", regionId: region.regionId, label: region.label,
    semanticClass: region.semanticClass, rulesSemantics: region.rulesSemantics,
    rings: coastReviewedRing(region), artEvidence: region.artEvidence,
    reviewNote: region.reviewNote + (["plateau_tl", "plateau_tr",
      "plateau_west_paved", "plateau_br"].includes(region.regionId)
      ? " Candidate v3 inner coast rim re-reviewed; old water-overlapping outer vertices pulled onto visible plateau land. Ramp identity/width unchanged." : ""),
    ...(region.rasterResolutionMilliInches === 125
      ? { rasterResolutionMilliInches: 125 } : {}) }));

export const SPEC = {
  seedId: parent.seedId, displayName: parent.displayName, gameEra: parent.gameEra,
  bindingVersion: "6.1.0",
  art: { ...parent.art,
    assetPath: "/assets/client/battlefield/maps/starcraft-2/ohana-display-v3-candidate.png",
    sha256: "3042d642a4fd7b6b6080e520fe8a119527eaf01e74786fd7708d02b8f8fbc19f" },
  battlefield: parent.battlefield,
  measures: { sea: { text: originalSpec.measures.sea.text,
    fn: originalSpec.measures.sea.fn,
    // Components15/16 lie on cyan plateau cables/glyphs, not sea.
    pick: [...Array.from({ length: 15 }, (_, index) => index), 17],
    names: [...Array.from({ length: 15 }, (_, index) => `sea_candidate_${index}`),
      "sea_candidate_17"],
    minCells: 12, epsilon: 6, cleanPasses: 2 } },
  regions: [
    { kind: "measured", measureKey: "sea", semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      rasterResolutionMilliInches: 125,
      reviewNote: "New candidate's actual turquoise coast, measured offline by the existing Ohana predicate. No mission-disc or route-shaped carve-outs." },
    ...preserved,
    { kind: "hand", regionId: "plateau_bc", label: "bottom-centre coastal plateau",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      rings: [normalized([
        [481, 1122], [500, 1096], [520, 1060], [542, 1043],
        [568, 1068], [597, 1075], [616, 1091], [626, 1120],
        [623, 1154], [611, 1183], [584, 1210], [548, 1225],
        [514, 1211], [489, 1181], [481, 1152],
      ])],
      artEvidence: "Imagegen candidate v3,1254-square: trace the visible bottom-centre cliff INNER rim after the broad SW coastal approach; this plateau was visibly reduced and cannot retain V5's old footprint.",
      reviewNote: "Candidate only. All original plateau/gate identities retained; inspect the NE gate against its revised parent surface before admitting any Room." },
  ],
  ramps: parent.regions.filter(region => region.semanticClass === "ramp_access")
    .map(region => ({ regionId: region.regionId, label: region.label,
      linked: region.linkedRegionId,
      path: region.regionId === "ramp_pbc_northeast"
        ? normalized([[650, 1080], [607, 1113]]) : region.geometry.path,
      widthNormalized: region.geometry.widthNormalized,
      artEvidence: region.regionId === "ramp_pbc_northeast"
        ? "New candidate's visible northeast descending stone path, adjacent to revised BC cliff; no teleport or unlinked crossing."
        : region.artEvidence })),
  ambiguities: [
    "Source parent is isolated candidate V5/current registered V3, not the obsolete V2-parent candidate V3.",
    "All five frozen Skirmish deployment cards and their union of markers/entry segments were considered together. Two connected lateral beaches plus SW coastal approach replace water; official coordinates stay fixed.",
    "Imagegen re-rendered texture outside the local coastal request. Four coastal plateau inner rims were re-reviewed where old contours extended over sea; remaining contours and foliage/central walls are retained subject to alignment review. No pixel-identity or visual acceptance claim.",
    "The specific sea predicate produces18 candidate components, not the generic clustering's9; components15/16 are cyan plateau decoration and excluded by visual review. Small real sea components use the existing125milli impassable raster, not a lowered coverage threshold.",
    "Bottom-centre high area is visibly smaller and is re-traced; all-base gate/transit/task geometry and real Room proof are still required.",
    "Water predicates omit tiny isolated coastal rock islands, as in the old source; they are not claimed as accessible ground.",
  ],
  review: { authoredAt: "2026-10-03", author: "codex-project-d",
    method: "frozen_five_card_shore_adaptation_imagegen_and_measured_coast_candidate_v1" },
};
export default SPEC;
