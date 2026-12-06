// Isolated art-traced source correction; never selected by the registry.
// V2 incorrectly enclosed the entire central courtyard as a solid structure.
// Keep the original art, high regions, water and all nine ramp connectors.
import { OHANA_SEMANTIC_GEOMETRY_V2 } from "./ohana-semantic-geometry-v2.mjs";

const previousGrove = OHANA_SEMANTIC_GEOMETRY_V2.regions.find(region =>
  region.regionId === "grove_centre");
const fromArtPixels = ring => ring.map(([x, y]) => [
  Number((x / 1254 * 1000).toFixed(3)),
  Number(((1 - y / 1254) * 1000).toFixed(3)),
]);
// Full-resolution image, top-left pixel origin. These follow the visible
// stonework, not the canopy outline or the old whole-grove polygon.
const walls = [
  ["northwest", [[570, 539], [581, 536], [590, 541], [589, 553],
    [578, 557], [578, 579], [587, 586], [587, 599], [576, 598],
    [565, 589], [565, 552]]],
  ["northeast", [[647, 571], [659, 568], [674, 579], [674, 609],
    [667, 625], [655, 627], [654, 615], [662, 607], [662, 585],
    [648, 581]]],
  ["west", [[579, 622], [591, 624], [591, 649], [601, 662],
    [609, 665], [609, 678], [595, 677], [580, 664], [578, 648]]],
  ["southeast", [[681, 678], [694, 681], [696, 694], [682, 708],
    [665, 719], [650, 719], [650, 708], [662, 707], [683, 691]]],
  ["south", [[613, 711], [626, 716], [649, 713], [658, 719],
    [657, 729], [629, 733], [614, 728]]],
];
export const OHANA_SEMANTIC_GEOMETRY_V3 = Object.freeze({
  ...OHANA_SEMANTIC_GEOMETRY_V2,
  version: "3.0.0",
  regions: [
    ...OHANA_SEMANTIC_GEOMETRY_V2.regions.filter(region =>
      region.regionId !== "grove_centre"),
    { ...previousGrove, regionId: "grove_centre_cover",
      label: "central courtyard vegetation, open ground between stone segments",
      semanticClass: "grass_sight", rulesSemantics: "breaks_sight_does_not_block_movement",
      artEvidence: "Original 1254px art crop (495,465,275,295): interior floor and visibly separated wall segments, not a closed solid mound.",
      reviewNote: "Candidate: canopy is cover; actual stone walls remain separate impassable polygons. No invented ramp/elevation or moved official marker." },
    ...walls.map(([id, ring]) => ({
      regionId: `grove_wall_${id}`, label: `central courtyard ${id} stone wall`,
      semanticClass: "impassable_structure",
      rasterResolutionMilliInches: 125,
      rulesSemantics: "blocks_movement_and_placement", linkedRegionId: null,
      artEvidence: `Original 1254px pixel trace: ${JSON.stringify(ring)}`,
      reviewNote: "Offline candidate traced to visible stone, excludes foliage and floor. Pending task, Rules and Web review.",
      geometry: { kind: "polygon", rings: [fromArtPixels(ring)] },
    })),
  ],
  review: { ...OHANA_SEMANTIC_GEOMETRY_V2.review,
    authoredAt: "2026-10-03", author: "codex-candidate-art-trace",
    method: "original art full-resolution wall-segment tracing; isolated source correction",
    ambiguities: [...OHANA_SEMANTIC_GEOMETRY_V2.review.ambiguities,
      "Not certified: CHAR PLAINS southwest fixed marker remains disconnected in V2; wall correction does not solve that separate shoreline/topology issue.",
      "Stone partly hidden by foliage: these candidate boundaries require visual and official Rules witnesses before promotion."],
  },
});
