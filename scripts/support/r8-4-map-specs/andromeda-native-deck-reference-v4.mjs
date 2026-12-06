import { ART_INVENTORY as previous } from "./andromeda-native-deck-inventory-v3.mjs";

// Whole native inner-rim review, separate from the V3 source selection. The old
// runs included exterior masonry/void, not missing standable paving. Changes
// follow the native 10px-grid crops; no source-negative polygon is subtracted
// from this reference and no tolerance, compiler or Rules contract changes.
const nativeInnerRims = {
  native_deck_southwest: {
    "137,823": [147,817], "105,811": [115,797],
    "88,808": [101,791], "78,796": [89,783],
    "56,796": [72,781], "39,783": [57,782],
    "27,777": [57,775], "43,764": [82,760],
    "54,750": [102,748], "79,738": [116,731],
    "86,719": [110,710], "84,698": [118,696],
  },
  native_deck_southeast: {
    "1434,705": [1421,711], "1443,724": [1431,730],
    "1450,738": [1429,743], "1473,751": [1442,757],
    "1485,766": [1460,774], "1497,768": [1477,781],
    "1504,783": [1486,787], "1491,794": [1472,798],
  },
  native_deck_east_pod: {
    "1421,438": [1405,442], "1430,458": [1410,456],
    "1447,470": [1416,473], "1452,486": [1422,486],
    "1450,505": [1418,499], "1465,515": [1423,510],
    "1459,530": [1418,526], "1444,543": [1408,540],
    "1418,549": [1401,547],
  },
};

export const ART_INVENTORY = Object.freeze({ ...previous,
  annotationRevision: 4,
  regions: previous.regions.map(region => nativeInnerRims[region.sourceRegionId]
    ? { ...region, pixelRing: region.pixelRing.map(point =>
      nativeInnerRims[region.sourceRegionId][point.join(",")] ?? point) }
    : region),
  completeSemanticClasses: ["standable_high_ground"],
  classInventoryInterpretation: "Seven complete native paving tops including four connected corner lobes. Inner usable rim excludes exterior masonry/void. This completeness claim covers high surfaces only; void, stone props, access artwork and full map remain separately unaccepted.",
  annotationRevisionEvidence: { ...previous.annotationRevisionEvidence,
    nativeWallTopReviewDirectory:
      "build/ticket-24-industrial-native-wall-top-review-v1",
    correctedWholeNativeRimRuns: Object.keys(nativeInnerRims),
    sourceSelectionUnchangedByReferenceReview: true,
    sourceNegativePolygonsNotUsedToDefineReference: true,
    referenceChangesRequireIndependentBidirectionalClassReview: true,
  },
});
