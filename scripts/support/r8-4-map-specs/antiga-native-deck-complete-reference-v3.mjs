import { ART_INVENTORY as previous } from "./antiga-native-deck-inventory-v2.mjs";

// Same shared bidirectional review as Andromeda. Only the completeness scope
// changes: the nine previously reviewed native tops are a complete high-top
// inventory, not a complete map or an independent source-blind annotation.
export const ART_INVENTORY = Object.freeze({ ...previous,
  annotationRevision: 3,
  completeSemanticClasses: ["standable_high_ground"],
  classInventoryInterpretation: "Nine complete industrial paving tops, including contiguous pendant and dark grating. Reference outlines stay V2. Props, void, exact access artwork and full-map acceptance remain open; sourceBlind remains false.",
  annotationRevisionEvidence: { ...previous.annotationRevisionEvidence,
    referenceOutlinesUnchanged: true,
    firstCompleteClassBidirectionalReview: true,
    sourceSelectionUnchangedByReferenceReview: true,
  },
});
