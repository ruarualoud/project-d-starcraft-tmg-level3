import { ART_INVENTORY as previous } from "./daybreak-native-connected-paving-inventory-v4.mjs";

// V4 and its two native intersection pictures remain frozen. These two
// whole-rim runs follow visible paving below the genuine mechanical faces,
// instead of merging independent tops or deleting the preserved prop.
const revisedRuns = {
  native_pad_east_middle: {
    "1280,278": [1295,290], "1290,272": [1304,282],
    "1310,252": [1325,259], "1330,238": [1342,251],
    "1345,237": [1351,238],
  },
  native_pad_west_southwest: {
    "254,515": [254,520], "278,525": [279,540],
    "295,513": [301,534], "314,523": [315,543],
    "327,532": [331,547], "340,535": [345,556],
    "361,559": [361,574],
  },
};
export const ART_INVENTORY = Object.freeze({ ...previous, annotationRevision: 5,
  regions: previous.regions.map(region => revisedRuns[region.sourceRegionId]
    ? { ...region, pixelRing: region.pixelRing.map(point =>
      revisedRuns[region.sourceRegionId][point.join(",")] ?? point) } : region),
  annotationRevisionEvidence: { ...previous.annotationRevisionEvidence,
    correctedNativeRimRuns: Object.keys(revisedRuns),
    nativeConflictReviewDirectory: "build/ticket-24-daybreak-native-connected-paving-conflicts-v4",
    changesRemoveGenuineWallFacesFromStandablePaving: true,
    negativeSourceObjectsRetained: true,
  },
});
