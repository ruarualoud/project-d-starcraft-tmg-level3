// Ticket 24 / Slice 254-R8-16: retain the reviewed v2 art/contours, relocate
// two isolated high-ground accesses, and bind visible industrial ramp sprites
// to those exact Rule entrances. v2 remains immutable for historical rooms.
import { DAYBREAK_SEMANTIC_GEOMETRY_V2 } from
  "./daybreak-semantic-geometry-v2.mjs";

const binding = structuredClone(DAYBREAK_SEMANTIC_GEOMETRY_V2);
binding.version = "3.0.0";
binding.art.overlays = [
  { overlayId: "daybreak-southwest-ramp-v1",
    assetPath: "/assets/client/battlefield/maps/starcraft-2/daybreak-industrial-ramp-sprite-v1.png",
    sha256: "9b590a4e46e26892d1a1d1327b6b7028010c1af3392987b55e0cafa872acd993",
    rectangleNormalized: { xMin: 292.32, xMax: 396.48,
      yMin: 222.66, yMax: 339.84 } },
  { overlayId: "daybreak-southeast-ramp-v1",
    assetPath: "/assets/client/battlefield/maps/starcraft-2/daybreak-industrial-ramp-sprite-v1.png",
    sha256: "9b590a4e46e26892d1a1d1327b6b7028010c1af3392987b55e0cafa872acd993",
    rectangleNormalized: { xMin: 686.20, xMax: 790.36,
      yMin: 212.89, yMax: 330.08 }, flipX: true },
];
for (const region of binding.regions) {
  if (region.regionId === "ramp_pnc_south") {
    region.geometry.path = [[317.5, 255], [367.5, 315]];
    region.artEvidence = "southwest industrial ramp overlay v1 at the east-northeast rim";
    region.reviewNote = "The old south-mouth ended at the board edge; the visible v3 ramp joins the central dry route.";
  }
  if (region.regionId === "ramp_pse2_north") {
    region.geometry.path = [[765, 245], [710, 310]];
    region.artEvidence = "southeast industrial ramp overlay v1 at the northwest rim";
    region.reviewNote = "The old north-mouth resolved onto its own isolated high layer; the visible v3 ramp joins the central route.";
  }
}
binding.review.authoredAt = "2026-09-28";
binding.review.author = "codex-project-d-map-integration";
binding.review.method = "frozen-official-deployment-failure-and-art-overlay-review";
export const DAYBREAK_SEMANTIC_GEOMETRY_V3 = Object.freeze(binding);
