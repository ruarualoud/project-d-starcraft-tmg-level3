import { ART_INVENTORY as previous } from "./andromeda-native-deck-reference-v4.mjs";

// The first complete-class boundary review found the northeast run still
// followed a protruding wall/void tip. The native grid witness locates it in
// empty space. Follow the visible inner top around the whole recess instead.
const northeastInnerRim = {
  "1436,240": [1424,245], "1463,261": [1444,267],
  "1452,280": [1428,281], "1458,291": [1432,295],
  "1474,299": [1439,301], "1460,311": [1426,314],
  "1468,325": [1440,327], "1439,337": [1428,338],
  "1410,343": [1400,345], "1386,359": [1378,351],
};
export const ART_INVENTORY = Object.freeze({ ...previous,
  annotationRevision: 5,
  regions: previous.regions.map(region => region.sourceRegionId === "native_deck_northeast"
    ? { ...region, pixelRing: region.pixelRing.map(point =>
      northeastInnerRim[point.join(",")] ?? point) } : region),
  annotationRevisionEvidence: { ...previous.annotationRevisionEvidence,
    correctedWholeNativeRimRuns: [
      ...previous.annotationRevisionEvidence.correctedWholeNativeRimRuns,
      "native_deck_northeast",
    ],
    northeastNativeWitness:
      "build/ticket-24-industrial-native-wall-top-review-v1/northeast-native-boundary-witness-5x.png",
    sourceCorrectionRequiredByCompleteClassReview: ["native_deck_east_pod"],
  },
});
