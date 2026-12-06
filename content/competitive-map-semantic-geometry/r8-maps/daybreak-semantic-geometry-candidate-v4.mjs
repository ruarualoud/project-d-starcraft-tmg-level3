// Ticket 24 / Slice 254-R8-16 — isolated southeast-ramp clearance candidate.
// Keep v3 and every historical Room frozen. This candidate is not registered
// until actual Rules Apply, official deployments, and visible art all agree.
import { DAYBREAK_SEMANTIC_GEOMETRY_V3 } from
  "./daybreak-semantic-geometry-v3.mjs";

const binding = structuredClone(DAYBREAK_SEMANTIC_GEOMETRY_V3);
binding.version = "4.0.0";

// At y≈10.5in the v3 pad_center_east rim ended at x=39.75in while the
// rock_east_mid wall began at x=41in: a 1.25in throat for a 1.26in base.
// Recede only the five authored vertices of this narrow tongue. The existing
// southeast industrial-ramp overlay covers the edited bank; extend its
// display rectangle to include the upper edge of the new ground mouth.
const centre = binding.regions.find((entry) => (
  entry.regionId === "pad_center_east"));
if (!centre || centre.geometry?.kind !== "polygon") {
  throw new Error("Daybreak v3 centre-pad polygon changed");
}
const shoreline = centre.geometry.rings[0];
const bankEdits = [
  [742.5, 337.5, 732.5],
  [737.5, 332.5, 727.5],
  [737.5, 287.5, 727.5],
  [732.5, 287.5, 722.5],
  [727.5, 287.5, 717.5],
].map(([oldX, oldY, newX]) => {
  const indices = shoreline.flatMap(([x, y], index) => (
    x === oldX && y === oldY ? [index] : []));
  if (indices.length !== 1) {
    throw new Error("Daybreak v3 centre-pad bank vertex changed");
  }
  return [indices[0], newX];
});
for (const [index, newX] of bankEdits) {
  shoreline[index][0] = newX;
}
centre.reviewNote += " v4 candidate: southwest tongue receded under the visible ramp overlay for 32mm clearance; no unseen Rules-only shortcut.";

const ramp = binding.regions.find((entry) => (
  entry.regionId === "ramp_pse2_north"));
if (!ramp || ramp.geometry?.kind !== "connector") {
  throw new Error("Daybreak v3 southeast connector changed");
}
ramp.geometry.path = [[745, 245], [745, 320]];
ramp.artEvidence = "visible southeast industrial-ramp overlay over the widened centre/east ground mouth";
ramp.reviewNote = "Candidate centreline stays between pad_center_east and rock_east_mid before entering pad_southeast_2.";
const sprite = binding.art.overlays.find((entry) => (
  entry.overlayId === "daybreak-southeast-ramp-v1"));
if (!sprite) throw new Error("Daybreak v3 southeast ramp sprite changed");
sprite.rectangleNormalized.yMax = 350;

binding.review.authoredAt = "2026-09-29";
binding.review.author = "codex-project-d-map-integration";
binding.review.method = "candidate_rules-clearance-and-visible-ramp-alignment";
export const DAYBREAK_SEMANTIC_GEOMETRY_V4 = Object.freeze(binding);
