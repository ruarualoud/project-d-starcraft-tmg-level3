// Ticket 24 / Slice 254-R8-16 — isolated central-plaza interpretation.
// The official Blizzard Lost Temple images show the four walls and central
// stone plaza but do not establish a raised micro-plateau at the plaza.
// This alternative treats that plaza as ordinary board ground while keeping
// the visible four walls, all other terrain, art, tasks and deployments.
// It must not replace a registered map without design/art/Room acceptance.
import { LOST_TEMPLE_SEMANTIC_GEOMETRY_V6 } from
  "./lost-temple-semantic-geometry-candidate-v6.mjs";

const binding = structuredClone(LOST_TEMPLE_SEMANTIC_GEOMETRY_V6);
binding.version = "7.0.0";
const central = binding.regions.filter((region) => (
  region.regionId === "central_temple_mound"
    || region.linkedRegionId === "central_temple_mound"));
if (central.length !== 9
    || central.filter((region) => (
      region.semanticClass === "standable_high_ground")).length !== 1
    || central.filter((region) => (
      region.semanticClass === "cliff_edge")).length !== 4
    || central.filter((region) => (
      region.semanticClass === "ramp_access")).length !== 4) {
  throw new Error("Lost Temple central terrain interpretation changed");
}
binding.regions = binding.regions.filter((region) => !central.includes(region));
binding.review.authoredAt = "2026-10-01";
binding.review.author = "codex-project-d";
binding.review.method = "official-art-central-plaza-ground-alternative";
binding.review.ambiguities.push(
  "v7 isolated alternative: the central stone plaza is ordinary board ground; its nine prior pseudo-high/ramp/cliff semantic regions are absent, while the four visible wall regions stay. Official images alone do not decode tile elevation; a designer decision, task/fairness and signed Room/Web checks are required before registration.",
  "Official comparison: https://news.blizzard.com/en-gb/article/20930558/map-spotlight-the-lost-temple and https://classic.battle.net/patch/map/old.jpg; prior tabletop high interpretation remains immutable in v4-v6.");

export const LOST_TEMPLE_SEMANTIC_GEOMETRY_V7 = Object.freeze(binding);
