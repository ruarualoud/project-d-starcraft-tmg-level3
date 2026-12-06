// Ticket 24 / Slice 254-R8-16 — isolated source-contact candidate.
// The reviewed north-plateau dirt tongue supports a 4-normalized-unit
// widening of its authored ramp, not a change to the plateau or mission.
// Never register this candidate without Rules, Room, task and Web evidence.
import { LOST_TEMPLE_SEMANTIC_GEOMETRY_V4 } from
  "./lost-temple-semantic-geometry-v4.mjs";

const binding = structuredClone(LOST_TEMPLE_SEMANTIC_GEOMETRY_V4);
binding.version = "5.0.0";
const ramp = binding.regions.find((region) => (
  region.regionId === "north_plateau_ramp"));
if (ramp?.geometry?.kind !== "connector"
    || ramp.geometry.widthNormalized !== 30) {
  throw new Error("Lost Temple north-plateau ramp source changed");
}
ramp.geometry.widthNormalized = 34;
ramp.reviewNote += " v5 candidate: widen the same visible dirt-tongue connector from 1.62in to 1.836in; no plateau, art or task mutation.";
binding.review.authoredAt = "2026-10-01";
binding.review.method = "art-contact-32mm-ramp-width-candidate";
binding.review.ambiguities.push(
  "v5 candidate: reviewed art crop permits a narrow source-contact trial, but grid clearance and official acceptance are unproved.");

export const LOST_TEMPLE_SEMANTIC_GEOMETRY_V5 = Object.freeze(binding);
