// V1 proposal and its red reports remain immutable. Native coordinate-grid
// review fixes whole SW outlines, not the positions of diagnostic witnesses.
import { DAYBREAK_NATIVE_PLATFORM_FAMILY_V1 as daybreak,
  METALOPOLIS_NATIVE_PLATFORM_FAMILY_V1 as metalopolis,
  SHAKURAS_NATIVE_PLATFORM_FAMILY_V1 as shakuras } from
  "./native-raised-tiled-platform-families-v1.mjs";

const corrections = {
  metalopolis: {
    native_platform_southwest: [[117,562],[219,562],[259,523],[276,523],
      [283,488],[344,488],[363,510],[413,510],[450,544],[457,557],
      [478,577],[478,590],[445,623],[427,642],[424,674],
      [424,705],[384,746],[370,741],[354,727],[327,728],
      [291,763],[222,763],[198,741],[181,719],[166,731],
      [135,731],[127,717],[99,714],[88,700],[88,658],
      [107,638],[106,584]],
  },
  shakuras: {
    native_platform_southwest: [[262,547],[289,548],[344,541],
      [369,564],[404,570],[450,611],[450,650],[414,683],
      [401,711],[399,751],[394,784],[370,806],[342,807],
      [312,835],[258,836],[224,808],[198,787],[179,804],
      [150,805],[124,790],[109,775],[109,748],[93,738],
      [72,718],[72,675],[102,647],[108,619],[118,607],
      [153,605],[163,592],[191,587],[216,599],[249,569]],
  },
};
function revise(previous, key) {
  return Object.freeze({ ...previous, annotationRevision: 2,
    sourceClassesReplaced: ["standable_high_ground"],
    regions: previous.regions.map(region => corrections[key]?.[region.sourceRegionId]
      ? { ...region, pixelRing: corrections[key][region.sourceRegionId] } : region),
    annotationRevisionEvidence: {
      ...previous.annotationRevisionEvidence, sourceBlind: false,
      drawnFromNativeArtNotSourceContours: true,
      reason: "Native coordinates define paving rims; legacy source was inspected for diagnosis, so this is not a blinded independent annotator. Source/body equality alone never proves full artwork accuracy.",
      coordinateReviewDirectory: "build/ticket-24-native-tiled-platform-reference-review-v1",
      replacedWholeOutlines: Object.keys(corrections[key] ?? {}),
    },
    remainingFamilies: ["actual_native_accesses_and_tiers", "native_props_and_foliage",
      "complete_shore_or_void_boundaries", "natural_rock_elevation_classification"],
  });
}
export const DAYBREAK_NATIVE_PLATFORM_FAMILY_V2 = revise(daybreak, "daybreak");
export const METALOPOLIS_NATIVE_PLATFORM_FAMILY_V2 = revise(metalopolis, "metalopolis");
export const SHAKURAS_NATIVE_PLATFORM_FAMILY_V2 = revise(shakuras, "shakuras");
