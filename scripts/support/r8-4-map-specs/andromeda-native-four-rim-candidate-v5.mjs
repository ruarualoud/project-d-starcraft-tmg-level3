import { ART_INVENTORY as complete } from "./andromeda-native-deck-reference-v5.mjs";

// Existing partial-family author only: four reviewed bodies and their four
// explicit approaches replace their V3 parents/linked children. The three
// other surfaces, their approaches, all void and all props stay unchanged.
const replaced = new Set(complete.annotationRevisionEvidence.correctedWholeNativeRimRuns);
export const ART_INVENTORY = Object.freeze({ ...complete,
  sourceRegionIdsReplaced: [...replaced],
  regions: complete.regions.filter(region => replaced.has(region.sourceRegionId)),
  accesses: complete.accesses.filter(access => replaced.has(access.linkedRegionId)),
  exclusions: [], completeSemanticClasses: [],
});
