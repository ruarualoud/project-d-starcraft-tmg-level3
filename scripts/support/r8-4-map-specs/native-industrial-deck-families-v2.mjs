import { ANTIGA_NATIVE_DECK_FAMILY_V1, ANDROMEDA_NATIVE_DECK_FAMILY_V1 }
  from "./native-industrial-deck-families-v1.mjs";

// Asset input revision, not a map-specific algorithm. The native intersection
// masks/crops show these common edges occupy exterior machinery, wall faces or
// void. Preserve the reviewed negative objects and use the existing whole-body
// paired-boundary author. Never infer negatives from source-check failures alone.
const revise = (previous, pairs) => Object.freeze({ ...previous,
  annotationRevision: 2, pairedBoundaryPaddingNormalized: 3,
  regions: previous.regions.map(region => pairs[region.sourceRegionId]
    ? { ...region, pairedNegativeSourceRegionIds: pairs[region.sourceRegionId] }
    : region),
  annotationRevisionEvidence: { ...previous.annotationRevisionEvidence,
    nativeCommonEdgeReviewDirectory:
      "build/ticket-24-industrial-common-boundary-diagnostic-v1",
    negativeSourceObjectsRetained: true,
    commonEdgeInterpretation: "Reviewed exterior wall/void intersections only; retain the old negative outlines. Three-normalized-unit common-edge clearance uses the existing unsmoothed/unsimplified trace, not a relaxed verifier or independent full-ART approval.",
    accessSource: "Explicit ground-to-top proposals reviewed against the complete native bodies, including revised Antiga endpoints. No approach is independent artwork-ramp approval; physical and Rules checks remain required.",
  },
});

export const ANTIGA_NATIVE_DECK_FAMILY_V2 = revise(ANTIGA_NATIVE_DECK_FAMILY_V1, {
  native_deck_north_middle: ["space_north_centre_gap"],
});

export const ANDROMEDA_NATIVE_DECK_FAMILY_V2 = revise(ANDROMEDA_NATIVE_DECK_FAMILY_V1, {
  native_deck_northwest: ["void_west_band"],
  native_deck_northeast: ["void_east_band", "void_south_pocket"],
  native_deck_southwest: ["void_west_band"],
  native_deck_southeast: ["void_east_band"],
  native_deck_west_pod: ["void_west_band"],
  native_deck_east_pod: ["void_east_band"],
  native_deck_south_pod: ["void_north_pocket"],
});
