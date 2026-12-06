// Isolated correction of V4 source-class overlaps, still based on current V3.
// The broad canopy envelope is NOT a grass footprint over the stone walls.
// Trace only the inner vegetated courtyard; surrounding existing vegetation
// regions are retained. The two connected southern stone segments are one
// solid polygon rather than overlapping independent pieces.
import { OHANA_SEMANTIC_GEOMETRY_V4 as previous } from "./ohana-semantic-geometry-candidate-v4.mjs";
const normalized = ring => ring.map(([x, y]) => [
  Number((x / 1254 * 1000).toFixed(3)),
  Number(((1 - y / 1254) * 1000).toFixed(3)),
]);
const cover = previous.regions.find(region => region.regionId === "grove_centre_cover");
const south = previous.regions.find(region => region.regionId === "grove_wall_south");
export const OHANA_SEMANTIC_GEOMETRY_V5 = Object.freeze({
  ...previous, version: "5.0.0",
  regions: [...previous.regions.filter(region => ![
    "grove_centre_cover", "grove_wall_south", "grove_wall_southeast"
  ].includes(region.regionId)),
  { ...cover, label: "inner vegetated courtyard clear of stone",
    geometry: { kind: "polygon", rings: [normalized([
      [613, 592], [645, 592], [645, 664], [634, 686], [613, 681],
    ])] },
    artEvidence: "Current display-v2: inner vegetated floor pixels x613-645/y592-686, separated from all visible stone walls.",
    reviewNote: "Not the broad canopy envelope; source-class overlaps are forbidden. Remaining ground outside this patch stays traversable without invented cover." },
  { ...south, regionId: "grove_wall_southeast_south",
    label: "continuous southeast and southern stone wall",
    geometry: { kind: "polygon", rings: [normalized([
      [681, 678], [694, 681], [696, 694], [682, 708], [665, 719],
      [657, 729], [629, 733], [614, 728], [613, 711], [626, 716],
      [649, 713], [650, 708], [662, 707], [683, 691],
    ])] },
    artEvidence: "Current display-v2: connected southeast corner and south blue-lit stone footing traced as a single non-overlapping solid.",
    reviewNote: "Union trace follows connected visible stone; no duplicate overlapping structure regions." },
  ],
  review: { ...previous.review,
    method: "registered_v3_courtyard_disjoint_wall_and_interior_cover_candidate_v2" },
});
