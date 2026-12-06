// Candidate-only, whole native floor families; preserve all old water source.
// V3 native envelopes included shore water. Remeasure each complete surface,
// excluding observed native water and the retained source's shoreline band.
// Nothing here changes live Rules, arbitrary model clearance or old Rooms.
import { SPEC as previous } from "./xelnaga-native-outer-floor-candidate-v3.mjs";
import { ART_INVENTORY } from "./xelnaga-native-outer-floor-inventory-v1.mjs";
import { XELNAGA_CAVERNS_SEMANTIC_GEOMETRY_V2 as frozenSource } from
  "../../../content/competitive-map-semantic-geometry/r8-maps/xelnaga-caverns-semantic-geometry-v2.mjs";
import { createNativePairedBoundaryProposalPredicateV1 } from
  "../native-art-paired-boundary-proposal-v1.mjs";

const negativeNormalizedPolygons = frozenSource.regions.filter(r =>
  r.semanticClass === "impassable_water").map(r => r.geometry.rings);
const measures = { ...previous.measures };
const highIds = new Set(ART_INVENTORY.regions.map(r => r.sourceRegionId));
const measuredSteps = ART_INVENTORY.regions.map(reference => {
  const measureKey = reference.sourceRegionId;
  measures[measureKey] = {
    text: "whole native tiled-body envelope minus asset-specific observed water and retained reviewed shoreline; never a global colour-template",
    fn: createNativePairedBoundaryProposalPredicateV1({
      pixelRings: [reference.pixelRing], pixelSize: ART_INVENTORY.pixelSize,
      negativeNormalizedPolygons,
      // 3norm is author measurement/simplification allowance, not base
      // clearance. Public ART16 tolerance and all Rules radii stay unchanged.
      negativeBoundaryPaddingNormalized: 3,
      negativePixelCue: ({ h, s }) => h >= 195 && h <= 215 && s >= 0.55,
    }),
    cleanPasses: 0, epsilon: 1, minCells: 100,
    pick: [0], names: [reference.sourceRegionId],
  };
  return { kind: "measured", measureKey, semanticClass: "standable_high_ground",
    rulesSemantics: "standable_high_ground_surface",
    reviewNote: "Native whole-body proposal, not a colour-core selection. Coasts are conservative candidate measurements; any disconnected components and whole ART boundaries still need review. No map/task/Room promotion.",
  };
});
export const SPEC = {
  ...previous, bindingVersion: "4.0.0", measures,
  regions: [...previous.regions.filter(r => !highIds.has(r.regionId)
    && !highIds.has(r.linkedRegionId)), ...measuredSteps],
  review: { ...previous.review, method: "native_paired_boundary_whole_body_candidate_v1" },
  ambiguities: [...previous.ambiguities,
    "V3 outer-floor envelopes crossed native blue water. V4 remeasures entire native connected bodies with explicit shoreline negatives, without moving/deleting the seven retained water polygons. This candidate does not prove that all old water pixels, retaining walls or access proposals are correct.",
    "Largest-component selection must be inspected for lost connected lobes: measured components are retained in evidence, not silently treated as complete. The initial ART reference envelopes contain true water and therefore are not unchanged positive terrain truth.",
  ],
};
export default SPEC;
