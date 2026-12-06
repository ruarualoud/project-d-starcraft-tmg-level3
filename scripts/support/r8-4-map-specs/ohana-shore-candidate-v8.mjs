// Source-only correction of the captured V7 self-crossing. No new image,
// mission carve-out, runtime repair or replacement of a frozen Room binding.
import { SPEC as previous } from "./ohana-shore-candidate-v7.mjs";

export const SPEC = {
  ...previous, bindingVersion: "8.1.0",
  regions: previous.regions.flatMap(region => region.regionId === "plateau_tr"
    ? { ...region,
      // The old northeast excursion retraced over itself and ran onto the
      // visible low rocky apron. Trace only the raised tiled body's inner rim.
      rings: [[[594, 968], [638, 973], [677, 954], [710, 928], [713, 878],
        [710, 858], [682, 858], [634, 845], [596, 866], [583, 906], [580, 942]]],
      artEvidence: "Same display-v4 image: raised TR tiled-body inner rim; exclude the old folded northeast rocky-apron excursion, which is not a standable raised tile surface.",
      reviewNote: "Captured edges4/11 properly crossed. New simple rim preserves the western ramp, north LOW road and fixed official targets; compile/admission/art review remain separate." }
    : region.regionId === "bush_south_centre_west"
      ? [
        { ...region,
          // This inherited contour repeats (327,200): two components meet
          // at one point. Represent its exact lobes as two simple polygons,
          // not an invalid exterior or an enlarged enclosing footprint.
          rings: [[[327, 200], [367.5, 215.5], [373, 209.5], [378, 180.5],
            [366.5, 158], [315, 157], [314.5, 162.5], [314, 167.5],
            [350, 162], [362.5, 179.5]]],
          reviewNote: "Split the captured repeated-vertex foliage into exact simple lobes; this east lobe retains the historical region ID, no enclosing convex hull." },
        { ...region, regionId: "bush_south_centre_west_lobe_west",
          rings: [[[327, 200], [312, 185], [318, 211.5], [303, 226.5],
            [309.5, 243], [332, 238.5]]],
          reviewNote: "West lobe of the same captured point-touching foliage; exact original edges and grass/sight semantics, no new blockage." },
      ]
      : region.regionId === "bush_north_centre"
        ? { ...region,
          rings: [[[450.5, 861], [479.5, 841], [506.5, 822], [500, 794.5],
            [467, 793.5], [473, 813.5], [465, 819.5], [458.5, 827.5], [455, 845.5]]],
          artEvidence: "Same display-v4 north-central foliage between the plateau and low road; re-order the visible exterior trace around its southwest notch, excluding the captured folding across itself.",
          reviewNote: "The saved contour crosses three nonadjacent edge pairs. Reviewed exterior retrace, not automatic hull/geometry fixing or an impassable relabel." }
        : region),
  review: { ...previous.review, authoredAt: "2026-10-04",
    method: "offline_simple_ring_preflight_and_visible_plateau_body_retrace_v1" },
  ambiguities: [...previous.ambiguities,
    "V8 changes only TR source rim on the already saved display-v4 art. A simple-ring source audit is necessary but does not prove raster containment, task/fairness or signed Room behavior. V7 failed compilation and old V5 Room stay unchanged.",
    "The first full-source preflight additionally caught two inherited foliage exteriors. V8.1 preserves both southwest lobes exactly as separate polygons and re-traces the north folded foliage exterior. Grass remains passable sight terrain; these are source corrections on the same art, not template terrain or widened gates.",
  ],
};
export default SPEC;
