// Ticket 24 / Slice 254-R8-16 — isolated art-first source correction.
// v4 is frozen historical candidate evidence. The Daybreak art has eight
// clearly tiled elevated platforms; the four regions below instead trace
// coarse central rock/ground, putting authored ramps and official markers on
// a false high layer. Remove only those regions and their dependent cliff/
// ramp records. Do not invent a new crossing or move any official target.
import { DAYBREAK_SEMANTIC_GEOMETRY_V4 } from
  "./daybreak-semantic-geometry-candidate-v4.mjs";

const binding = structuredClone(DAYBREAK_SEMANTIC_GEOMETRY_V4);
binding.version = "5.0.0";
const falseHigh = new Set(["pad_center_west", "pad_center_east",
  "pad_north_center", "pad_south_center_2"]);
const removed = binding.regions.filter((region) => (
  falseHigh.has(region.regionId) || falseHigh.has(region.linkedRegionId)));
for (const regionId of falseHigh) {
  if (!removed.some((region) => region.regionId === regionId
    && region.semanticClass === "standable_high_ground")) {
    throw new Error(`Daybreak v4 false-high source changed: ${regionId}`);
  }
}
binding.regions = binding.regions.filter((region) => !removed.includes(region));
binding.review.authoredAt = "2026-10-01";
binding.review.author = "codex-project-d-map-integration";
binding.review.method = "art-first-false-high-removal-candidate";
binding.review.ambiguities = [
  ...binding.review.ambiguities,
  "v5 candidate: four central-rock regions classified as high ground by the prior grey/low-texture predicate were removed with their dependent cliff and ramp records. The original art and official mission/deployment geometry are unchanged. This is not formal Room acceptance; remaining eight tiled pads and their access points require Rules/Web proof.",
];

export const DAYBREAK_SEMANTIC_GEOMETRY_V5 = Object.freeze(binding);
