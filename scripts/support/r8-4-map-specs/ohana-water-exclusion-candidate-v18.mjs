// Candidate-only repair of two stale glyph masks on the frozen display-v5.
// Native crops show actual water in both historical excluded rectangles.
// No production pixel inference, bitmap edit or migration of old Rooms.
import { SPEC as previous } from "./ohana-lowland-rock-candidate-v17.mjs";
import { SPEC as original } from "./ohana.mjs";

// The saved component-lineage diagnostic proves all sixteen old cell sets
// unchanged. The two restored bodies rank 15/16; old component15 ranks17.
// Explicit offline names preserve every old water identity rather than let
// size-order re-number the old south-edge water as a new northwest bay.
const waterNames = [
  ...Array.from({ length: 15 }, (_, index) => `sea_candidate_${index}`),
  "sea_west_mid_shadow_bay",
  "sea_northwest_shadow_bay",
  "sea_candidate_15",
];

export const SPEC = {
  ...previous,
  bindingVersion: "18.1.0",
  measures: {
    ...previous.measures,
    sea: {
      ...previous.measures.sea,
      text: original.measures.sea.text
        + "; display-v5 native review rejects both stale glyph exclusion boxes;"
        + " restored components have explicit frozen-asset lineage names",
      fn: original.measures.sea.fn,
      pick: waterNames.map((_name, index) => index),
      names: waterNames,
      namePrefix: undefined,
    },
  },
  // The first restored colour contour crossed the adjacent reviewed rock.
  // Follow that SAME rock boundary; do not arbitrate a true source conflict
  // at runtime or carve an artificial sand strip between water and solid.
  // Junctions are normalized intersections, rounded toward the water side
  // at the binding's 0.001 precision; middle vertices are the rock's own.
  regions: previous.regions.map(region => (
    region.kind === "measured" && region.semanticClass === "impassable_water"
      ? { ...region, exclude: [...(region.exclude || []),
        "sea_west_mid_shadow_bay"] }
      : region
  )).concat({
    kind: "hand", regionId: "sea_west_mid_shadow_bay",
    label: "sea west mid shadow bay", semanticClass: "impassable_water",
    rulesSemantics: "blocks_movement_and_placement",
    rasterResolutionMilliInches: 125,
    rings: [[[112.728,407.348],[127.5,397.5],[117.5,377.5],
      [112.5,377.5],[108.637,381.363],[113.238,385.965],
      [116.427,400.319]]],
    artEvidence: "Native second-bay zoom plus colour/rock contour intersections: the blue water excludes the existing large grey/mossed rock. The source conflict in V18.0 is retained as a failed diagnostic, not hidden by cell ownership.",
    reviewNote: "Candidate only. The shared rock vertices are unchanged; 0.001-normalized intersection rounding does not certify a continuous boundary theorem or the rest of the shoreline.",
  }),
  review: {
    ...previous.review,
    authoredAt: "2026-10-04",
    method: "frozen_native_water_bay_stale_glyph_mask_repair_v1",
  },
  ambiguities: [
    ...previous.ambiguities,
    "V18 restores two actual shaded water bodies previously removed by display-v1 glyph-coordinate assumptions. Current native crops, not old decoration labels, define the interpretation. All eighteen measured component identities require the focused source/cell lineage check.",
    "The northwest32mm endpoint was wrongly accepted by the actual V17 terrain kernel; the west-mid centre was unclassified but its full base was already blocked by an adjacent solid. Neither centre queries nor this repair certify complete coast, frozen tasks or legal Room/Web history.",
  ],
};
export default SPEC;
