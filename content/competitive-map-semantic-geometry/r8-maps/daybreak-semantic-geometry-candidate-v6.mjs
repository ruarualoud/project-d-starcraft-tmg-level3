// Ticket 24 / Slice 254-R8-16 — isolated southeast ramp-mouth alignment.
// The v5 signed Room and Rules evidence remain frozen. The visible southeast
// ramp sprite spans normalized x=686.2..790.36; its high end must meet the
// tiled platform at x≈770, not stop 1.27in short at x=745.
import { DAYBREAK_SEMANTIC_GEOMETRY_V5 } from
  "./daybreak-semantic-geometry-candidate-v5.mjs";

const binding = structuredClone(DAYBREAK_SEMANTIC_GEOMETRY_V5);
binding.version = "6.0.0";
const ramp = binding.regions.find((region) => (
  region.regionId === "ramp_pse2_north"));
if (!ramp || ramp.geometry?.kind !== "connector"
  || JSON.stringify(ramp.geometry.path) !== "[[745,245],[745,320]]") {
  throw new Error("Daybreak v5 southeast ramp source changed");
}
ramp.geometry.path[0][0] = 770;
ramp.reviewNote = "v6 candidate: high-side endpoint joins the visible southeast tiled platform inside the authored ramp sprite; ground-side endpoint and 2.7in width unchanged.";
binding.review.authoredAt = "2026-10-01";
binding.review.method = "art-bound-southeast-ramp-mouth-alignment-candidate";
binding.review.ambiguities = [
  ...binding.review.ambiguities,
  "v6 candidate: southeast ramp high-side endpoint shifted from normalized x=745 to x=770 to meet the tiled platform; full Rules/Room/Web acceptance still required.",
];

export const DAYBREAK_SEMANTIC_GEOMETRY_V6 = Object.freeze(binding);
