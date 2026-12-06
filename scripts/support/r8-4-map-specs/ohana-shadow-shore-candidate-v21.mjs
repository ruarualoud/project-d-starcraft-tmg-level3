// Frozen native-coordinate shore review, not colour-core or mission carving.
// Two whole water bodies replace their old source fragments; the southeast
// rock/palm islet owns its dry body rather than becoming implicit ground.
import { SPEC as previous } from "./ohana-covering-intersection-candidate-v20.mjs";
const norm = ring => ring.map(([x, y]) => [
  Number((x / 1254 * 1000).toFixed(3)),
  Number(((1 - y / 1254) * 1000).toFixed(3)),
]);
const southeastIslet = norm([
  [1148,1213],[1156,1209],[1163,1214],[1172,1210],[1178,1203],
  [1182,1198],[1190,1198],[1199,1204],[1207,1209],[1207,1223],
  [1202,1239],[1193,1243],[1184,1242],[1175,1245],[1162,1237],
  [1150,1233],[1142,1229],[1141,1221],
]);
const water = (regionId, rings, artEvidence) => ({
  kind: "hand", regionId, label: regionId.replaceAll("_", " "),
  semanticClass: "impassable_water",
  rulesSemantics: "blocks_movement_and_placement",
  rasterResolutionMilliInches: 125, rings, artEvidence,
  reviewNote: "Native water/solid boundary only; no task-dependent clearance. Full ART and same-version frozen tasks/Room still require acceptance.",
});
const westWater = [
  // Retain the exact old common boundary with the existing large rock.
  [112.728,407.348],
  ...norm([[162,753],[176,752],[183,744],[189,738],[195,739],
    [199,744],[204,744],[208,750],[211,757],[208,760],[204,758],
    [199,756],[193,757],[186,761],[176,762],[170,763],[164,767],
    [157,774],[150,780]]),
  [117.5,377.5],[112.5,377.5],[108.637,381.363],
  [113.238,385.965],[116.427,400.319],
];
const southeastWater = norm([
  // Retain the old outer-ocean top/right anchors; follow the whole cliff foot
  // instead of starting the water at the saturated strip beyond x1200.
  [1213.245,1163.085],[1232.055,1188.165],[1250.865,1188.165],
  [1244.595,1250.865],[1125,1251],[1125,1232],[1136,1225],
  [1138,1215],[1143,1211],[1155,1209],[1167,1204],[1178,1198],
  [1186,1195],[1194,1185],[1199,1171],
]);
export const SPEC = {
  ...previous,
  bindingVersion: "21.2.0",
  regions: previous.regions.flatMap(region => {
    if (region.regionId === "sea_west_mid_shadow_bay") return [water(
      region.regionId, [westWater],
      "Native west coordinate guide: water continues east under the cliff shadow through the bay, above the lower grey body and below the upper cliff. The old V18 source was only its western colour core; existing rock vertices remain unchanged.")];
    if (region.kind === "measured" && region.semanticClass === "impassable_water") {
      return [{ ...region, exclude: [...region.exclude, "sea_candidate_8"] }];
    }
    return [region];
  }).concat([
    water("sea_candidate_8", [southeastWater, southeastIslet],
      "Native southeast coordinate guide: one connected pale-to-deep water body reaches beneath the cliff and around the grey/palm islet. The islet contour is a hole, not water; dry cliff and bank remain outside."),
    {
      kind: "hand", regionId: "coastal_rock_southeast_cliff_foot_islet",
      label: "southeast cliff-foot rock islet", semanticClass: "impassable_structure",
      rulesSemantics: "blocks_movement_and_placement", rasterResolutionMilliInches: 125,
      rings: [southeastIslet],
      artEvidence: "Native grey body/palm on dry rock within the southeast shallow pool; shares the same source boundary as the water hole.",
      reviewNote: "Separate physical rock ownership prevents an explicit water hole silently becoming standable lowland. Candidate-only ART interpretation.",
    },
  ]),
  review: { ...previous.review, authoredAt: "2026-10-05",
    method: "native_whole_shadow_shore_and_islet_review_v1" },
};
export default SPEC;
