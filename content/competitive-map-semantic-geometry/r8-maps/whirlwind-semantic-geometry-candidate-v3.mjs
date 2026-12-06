// Ticket 24 / Slice 254-R8-16 — isolated source-contact candidate.
// The reviewed northwest gap on the BR platform supports a small authored
// connector-width trial only. Registered art, plateau and missions stay put.
import { WHIRLWIND_SEMANTIC_GEOMETRY_V2 } from
  "./whirlwind-semantic-geometry-v2.mjs";

const binding = structuredClone(WHIRLWIND_SEMANTIC_GEOMETRY_V2);
binding.version = "3.0.0";
const ramp = binding.regions.find((region) => (
  region.regionId === "ramp_pbr_northwest"));
if (ramp?.geometry?.kind !== "connector"
    || ramp.geometry.widthNormalized !== 55) {
  throw new Error("Whirlwind BR northwest ramp source changed");
}
ramp.geometry.widthNormalized = 57;
ramp.reviewNote += " v3 candidate: widen the same visible northwest rim gap from 3.96in to 4.104in; no platform, art or task mutation.";
binding.review.authoredAt = "2026-10-01";
binding.review.method = "art-contact-32mm-ramp-width-candidate";
binding.review.ambiguities.push(
  "v3 candidate: reviewed art crop permits a narrow source-contact trial, but grid clearance and official acceptance are unproved.");

export const WHIRLWIND_SEMANTIC_GEOMETRY_V3 = Object.freeze(binding);
