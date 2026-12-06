// Same saved display-v5, isolated art-boundary correction. The independent
// review inventory is NOT imported. Old Rooms and V11 task results stay frozen.
import { SPEC as previous } from "./ohana-north-bridge-candidate-v11.mjs";

const normalized = points => points.map(([x,y]) => [
  Number((x/1254*1000).toFixed(3)), Number(((1-y/1254)*1000).toFixed(3)),
]);
const retraces = {
  plateau_west_paved: [[93,338],[116,314],[157,305],[202,302],
    [241,303],[276,318],[291,339],[295,370],[288,405],[284,445],
    [286,479],[271,497],[252,508],[231,513],[209,506],[189,496],
    [172,510],[153,514],[137,503],[118,487],[99,479],[85,456],
    [81,425],[83,391],[85,362]],
  plateau_bc: [[487,1099],[507,1087],[531,1082],[557,1081],
    [584,1091],[606,1110],[617,1135],[617,1165],[607,1187],
    [583,1196],[551,1197],[525,1191],[501,1176],[488,1158],[484,1132]],
};
export const SPEC = {
  ...previous,
  bindingVersion: "12.0.0",
  regions: previous.regions.map(region => retraces[region.regionId]
    ? { ...region, rings: [normalized(retraces[region.regionId])],
      artEvidence: region.regionId === "plateau_west_paved"
        ? "Saved display-v5 native crop (65,290,290,340): follow the horizontal paved top, recess around its actual southern retaining cliff; old contour ran to y600 over rocks and ordinary ground."
        : "Saved display-v5 native crop (450,990,195,235): small BC horizontal top starts below the northern earthen approach; the approach is ramp terrain, not an enlarged high surface.",
      reviewNote: "Independent corrected art reference exposed extra high coverage beyond the existing 16-normalized tolerance. Retrace source only; preserve real approaches for separate ramp/whole-base admission. No mission mask, new art, or tolerance increase." }
    : region.regionId === "plateau_east_mid"
      ? { ...region, rasterResolutionMilliInches: 125,
        reviewNote: `${region.reviewNote} Explicit 125-milli inscribed cells address the observed 21 over-tolerance missing pixels; the source contour and bitmap are unchanged. Review actual compiled boundary again, not source area alone.` }
      : region),
  review: { ...previous.review,
    method: "native_art_confirmed_inner_rim_and_scoped_inscribed_cell_correction_v1" },
  ambiguities: [...previous.ambiguities,
    "V12 corrects west-paved/BC high extent without inheriting V11's five-card admission. The old west-paved connector was authored against the oversized surface; its mouth and actual visible descent need independent review before this candidate can be admitted. Do not stretch the high source to preserve that old connector.",
    "All other source regions, sea predicate and connectors remain V11 inputs. Water sample annotation errors are corrected in independent inventory V5, not by covering dry road/rocks with fictional water. Full art family coverage, changed-ramp Rules/task admission and new same-version Room/Web are still required.",
  ],
};
export default SPEC;
