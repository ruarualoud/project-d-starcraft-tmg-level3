// Ticket 24 / Slice 254-R8-14 — Match Point central-rim correction.
// The central dark ring is a flat floor decal, not a boulder or wall. v2
// classified the entire decorative mark as an impassable structure, thereby
// blocking official centre markers and paths. Keep the art and mission
// coordinates; remove only that false rules region. v2 is immutable history.

import { MATCH_POINT_SEMANTIC_GEOMETRY_V2 } from
  "./match-point-semantic-geometry-v2.mjs";

export const MATCH_POINT_SEMANTIC_GEOMETRY_V3 = Object.freeze({
  ...MATCH_POINT_SEMANTIC_GEOMETRY_V2,
  version: "3.0.0",
  regions: Object.freeze(MATCH_POINT_SEMANTIC_GEOMETRY_V2.regions.filter(
    (region) => region.regionId !== "centre_boulder_ring")),
  review: Object.freeze({ ...MATCH_POINT_SEMANTIC_GEOMETRY_V2.review,
    authoredAt: "2026-09-27", author: "codex-project-d",
    method: "visual_floor_decal_semantics_correction",
    ambiguities: Object.freeze([
      ...MATCH_POINT_SEMANTIC_GEOMETRY_V2.review.ambiguities,
      "中心黑色环是高台地板上的平面装饰，非不可通行碎石；v3 不把装饰编译成障碍。",
    ]),
  }),
});
