// Shared boundary proposal inputs after viewing every exact source conflict
// against native ART. V1/V2 and their source/diagnostic evidence stay frozen.
import { DAYBREAK_NATIVE_PLATFORM_FAMILY_V2 as daybreak,
  SHAKURAS_NATIVE_PLATFORM_FAMILY_V2 as shakuras } from
  "./native-raised-tiled-platform-families-v2.mjs";
const reviewedNegatives = {
  daybreak: {
    native_pad_west_middle: ["lava_west_mid"],
    native_pad_northwest: ["rock_southwest", "rock_southwest_2"],
    native_pad_southeast: ["rock_northeast", "rock_east_mid"],
    native_pad_north_middle: ["monument_east"],
  },
  shakuras: {
    native_platform_northeast: ["chasm_northeast_edge"],
    native_platform_northwest: ["chasm_northwest_edge"],
  },
};
function paired(previous, key) {
  return Object.freeze({ ...previous, annotationRevision: 3,
    pairedBoundaryPaddingNormalized: 3,
    regions: previous.regions.map(region => ({ ...region,
      ...(reviewedNegatives[key][region.sourceRegionId] ? {
        pairedNegativeSourceRegionIds: reviewedNegatives[key][region.sourceRegionId],
      } : {}),
    })),
    annotationRevisionEvidence: { ...previous.annotationRevisionEvidence,
      commonBoundaryReviewDirectory: "build/ticket-24-native-tiled-platform-source-conflicts-v1",
      pairedBoundaryInterpretation: "The initial body envelope extends onto genuine lava/props/void at these rims. Keep old negative bodies; measure the corrected whole paving body. Three normalized units are offline measurement padding, never model clearance or a changed ART tolerance.",
    },
  });
}
export const DAYBREAK_NATIVE_PLATFORM_FAMILY_V3 = paired(daybreak, "daybreak");
export const SHAKURAS_NATIVE_PLATFORM_FAMILY_V3 = paired(shakuras, "shakuras");
