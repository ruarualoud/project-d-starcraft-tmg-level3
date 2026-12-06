// Preserve initial V2 native proposal; coordinate-grid review corrected two
// outlines before source authoring. Full-base probe centres remain unchanged.
import { ART_INVENTORY as previous } from "./xelnaga-native-brown-rock-family-v2.mjs";
const corrected = {
  rock_mound_middle: [[580,369],[590,365],[601,371],[605,380],
    [616,383],[624,392],[629,403],[636,409],[637,420],[627,425],
    [619,433],[605,434],[598,428],[588,436],[577,430],[572,419],
    [566,411],[562,403],[564,391],[573,382],[580,384]],
  rock_mound_southeast: [[701,979],[712,976],[722,981],[728,982],
    [735,980],[742,988],[739,998],[742,1007],[739,1021],
    [731,1027],[725,1035],[713,1037],[701,1031],[691,1026],
    [686,1017],[681,1010],[681,1002],[685,992],[694,986]],
};
export const ART_INVENTORY = Object.freeze({
  ...previous, annotationRevision: 3,
  regions: previous.regions.map(region => corrected[region.sourceRegionId]
    ? { ...region, pixelRing: corrected[region.sourceRegionId],
      note: `${region.note} Native coordinate-grid review replaces the initial misplaced outline; the earlier proposal and old full-base result stay preserved.` }
    : region),
  annotationRevisionEvidence: {
    previousInventory: "xelnaga-native-brown-rock-family-v2.mjs",
    nativeCoordinateCrops: "build/ticket-24-xelnaga-native-solid-family-survey-v1",
    sourceAndCompiledGeometryUnchangedDuringReview: true,
    note: "Initial middle outline included north open floor; initial southeast outline was offset west and omitted the right rock bodies. Trace native stone, not the convenient full-base centre or its shadow. No repeated Rules call or image change.",
  },
});
