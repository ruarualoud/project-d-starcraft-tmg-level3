// Ticket 24 / Slice 254-R8-16 — isolated art-rim endpoint candidate.
// v5 width-only evidence stays immutable. This candidate extends only the
// authored north-plateau connector's high end to the visible dirt-tongue rim.
import { LOST_TEMPLE_SEMANTIC_GEOMETRY_V5 } from
  "./lost-temple-semantic-geometry-candidate-v5.mjs";

const binding = structuredClone(LOST_TEMPLE_SEMANTIC_GEOMETRY_V5);
binding.version = "6.0.0";
const ramp = binding.regions.find((region) => (
  region.regionId === "north_plateau_ramp"));
if (ramp?.geometry?.kind !== "connector"
    || JSON.stringify(ramp.geometry.path) !== "[[480,732],[483,788]]") {
  throw new Error("Lost Temple v5 north-plateau ramp path changed");
}
ramp.geometry.path[1] = [480, 810];
ramp.reviewNote += " v6 candidate: extend only high endpoint to visible dirt-tongue rim near (480,810); no plateau, art or task mutation.";
binding.review.authoredAt = "2026-10-01";
binding.review.method = "art-rim-ramp-endpoint-candidate";
binding.review.ambiguities.push(
  "v6 candidate: source endpoint now reaches the art rim; base clearance and official acceptance remain unproved.");

export const LOST_TEMPLE_SEMANTIC_GEOMETRY_V6 = Object.freeze(binding);
