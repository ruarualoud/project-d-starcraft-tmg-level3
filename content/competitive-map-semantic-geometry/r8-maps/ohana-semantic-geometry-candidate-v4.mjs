// Correct parent: CURRENT registered V3 / display-v2, not historical V2.
// Reuse only the courtyard pixel trace from the quarantined earlier attempt;
// its unchanged centre-art pixels are checked separately. No older ramp or
// shoreline geometry is imported into this candidate.
import { OHANA_SEMANTIC_GEOMETRY_V3 as current } from "./ohana-semantic-geometry-v3.mjs";
import { OHANA_SEMANTIC_GEOMETRY_V3 as trace } from "./ohana-semantic-geometry-candidate-v3.mjs";
export const OHANA_SEMANTIC_GEOMETRY_V4 = Object.freeze({
  ...current, version: "4.0.0",
  regions: [...current.regions.filter(region => region.regionId !== "grove_centre"),
    ...trace.regions.filter(region => region.regionId === "grove_centre_cover"
      || region.regionId.startsWith("grove_wall_"))],
  review: { ...current.review, authoredAt: "2026-10-03",
    author: "codex-candidate-art-trace",
    method: "registered_v3_parent_original_courtyard_wall_trace_candidate_v1",
    ambiguities: [...current.review.ambiguities,
      "Only courtyard corrected; CHAR PLAINS southwest shore target not repaired.",
      "Pending actual Rules, task matrix and Web review; never registered automatically."],
  },
});
