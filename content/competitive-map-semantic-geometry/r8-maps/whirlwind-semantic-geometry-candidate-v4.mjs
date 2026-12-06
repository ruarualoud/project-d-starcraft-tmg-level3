// Ticket 24 / Slice 254-R8-16 — isolated art-rim endpoint candidate.
// v3 width-only evidence stays immutable. This candidate extends only the
// authored BR northwest connector's high end to the visible platform gap.
import { WHIRLWIND_SEMANTIC_GEOMETRY_V3 } from
  "./whirlwind-semantic-geometry-candidate-v3.mjs";

const binding = structuredClone(WHIRLWIND_SEMANTIC_GEOMETRY_V3);
binding.version = "4.0.0";
const ramp = binding.regions.find((region) => (
  region.regionId === "ramp_pbr_northwest"));
if (ramp?.geometry?.kind !== "connector"
    || JSON.stringify(ramp.geometry.path) !== "[[805,365],[835,345]]") {
  throw new Error("Whirlwind v3 BR northwest ramp path changed");
}
ramp.geometry.path[1] = [845, 292];
ramp.reviewNote += " v4 candidate: extend only high endpoint to visible BR plateau rim near (845,292); no platform, art or task mutation.";
binding.review.authoredAt = "2026-10-01";
binding.review.method = "art-rim-ramp-endpoint-candidate";
binding.review.ambiguities.push(
  "v4 candidate: source endpoint now reaches the art rim; base clearance and official acceptance remain unproved.");

export const WHIRLWIND_SEMANTIC_GEOMETRY_V4 = Object.freeze(binding);
