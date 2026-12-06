// Whole northeastern pool, reviewed against native display-v5 coordinate zoom.
// The old HSV outline represented its saturated core, not all visible water.
// Water identity7 is retained; old two-bay proof remains scoped to V18.
import { SPEC as previous } from "./ohana-water-exclusion-candidate-v18.mjs";

const norm = ring => ring.map(([x, y]) => [
  Number((x / 1254 * 1000).toFixed(3)),
  Number(((1 - y / 1254) * 1000).toFixed(3)),
]);
export const SPEC = {
  ...previous,
  bindingVersion: "19.0.0",
  regions: previous.regions.map(region => (
    region.kind === "measured" && region.semanticClass === "impassable_water"
      ? { ...region, exclude: [...region.exclude, "sea_candidate_7"] }
      : region
  )).concat({
    kind: "hand", regionId: "sea_candidate_7", label: "sea candidate 7",
    semanticClass: "impassable_water",
    rulesSemantics: "blocks_movement_and_placement",
    rasterResolutionMilliInches: 125,
    rings: [norm([
      [1106,203],[1125,203],[1141,219],[1157,221],[1165,234],
      [1178,244],[1165,262],[1160,279],[1168,296],[1185,309],
      [1193,322],[1182,335],[1167,345],[1155,356],[1136,355],
      [1117,361],[1103,370],[1092,367],[1098,355],[1104,343],
      [1107,326],[1114,317],[1100,311],[1100,294],[1090,283],
      [1092,270],[1088,252],[1085,236],[1094,221],[1098,208],
    ])],
    artEvidence: "Native northeast coordinate-grid review, not a queried path or mission carve-out: one connected shallow pool includes the pale teal northern shelf, centre and darker southern basin. Grey bank/cliff and palms remain outside; submerged texture is not dry lowland.",
    reviewNote: "V18 actual32mm endpoint at (1110,211)px was wrongly accepted; colour h138/s0.196 lies outside the historical saturated-sea predicate. Human-reviewed native shoreline replaces that predicate's fragment here only. Complete all-family ART and same-version task/Room evidence still required.",
  }),
  review: {
    ...previous.review,
    authoredAt: "2026-10-04",
    method: "native_whole_northeast_shallow_pool_review_v1",
  },
  ambiguities: [
    ...previous.ambiguities,
    "V19 changes only sea_candidate_7 to the reviewed whole pale-to-deep pool. The entire previous water/solid/high/grass/ramp source must be compared except this ID; painted coast boundaries remain visual interpretations, not signed Room approval.",
  ],
};
export default SPEC;
