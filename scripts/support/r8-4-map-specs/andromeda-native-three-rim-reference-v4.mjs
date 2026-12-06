import { ART_INVENTORY as complete } from "./andromeda-native-deck-reference-v4.mjs";

// Changed positive annotations only; four unchanged positive rows and three
// unchanged negatives retain their saved V3 results. This is not a complete
// class inventory for the bidirectional review; use the full V4 module there.
const changed = new Set(complete.annotationRevisionEvidence.correctedWholeNativeRimRuns);
export const ART_INVENTORY = Object.freeze({ ...complete,
  regions: complete.regions.filter(region => changed.has(region.sourceRegionId)),
  exclusions: [], completeSemanticClasses: [],
});
