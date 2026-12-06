// Ticket 24 / Slice 254-R8-16 — southeast ramp clearance candidate.
// The 32mm base-clearance search on v6 found a reachable gate but no legal
// high-ground landing: the polygon's west-facing notch narrows below one
// model base. These four vertices lie within the already-authored southeast
// industrial ramp sprite (x=686.2..790.36, y=212.89..350 normalized).
// Widen only that visible ramp apron; no official target/deployment moves.
import { DAYBREAK_SEMANTIC_GEOMETRY_V6 } from
  "./daybreak-semantic-geometry-candidate-v6.mjs";

const binding = structuredClone(DAYBREAK_SEMANTIC_GEOMETRY_V6);
binding.version = "7.0.0";
const pad = binding.regions.find((region) => (
  region.regionId === "pad_southeast_2"));
if (!pad || pad.geometry?.kind !== "polygon") {
  throw new Error("Daybreak v6 southeast platform changed");
}
const ring = pad.geometry.rings[0];
for (const [index, oldX, oldY, newX] of [
  [0, 772.5, 267.5, 747.5],
  [1, 777.5, 267.5, 752.5],
  [2, 782.5, 267.5, 757.5],
  [29, 762.5, 242.5, 737.5],
]) {
  if (ring[index]?.[0] !== oldX || ring[index]?.[1] !== oldY) {
    throw new Error(`Daybreak v6 southeast ramp-apron vertex changed: ${index}`);
  }
  ring[index][0] = newX;
}
pad.reviewNote += " v7 candidate: west-facing southeast ramp apron widened 1.35in within visible sprite for a 32mm base and a legal high-side landing.";
binding.review.authoredAt = "2026-10-01";
binding.review.method = "art-bound-32mm-ramp-apron-clearance-candidate";
binding.review.ambiguities = [
  ...binding.review.ambiguities,
  "v7 candidate: southeast apron polygon widened inside the existing sprite; official Rules/Room/Web acceptance still required.",
];

export const DAYBREAK_SEMANTIC_GEOMETRY_V7 = Object.freeze(binding);
