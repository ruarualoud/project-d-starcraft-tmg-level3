// Native-pixel crop review corrects three V4 annotations. These remain
// independent ART evidence, never input polygons for the Rules compiler.
import { ART_INVENTORY as previous } from "./ohana-art-inventory-v4.mjs";

const corrections = {
  art_west_middle_top: {
    pixelRing: [[96,341],[118,317],[158,308],[202,305],[241,306],
      [273,321],[288,341],[292,370],[285,405],[281,444],[283,478],
      [268,494],[250,505],[231,510],[209,503],[189,493],[171,507],
      [154,511],[139,500],[120,484],[101,476],[88,454],[84,425],
      [86,391],[88,363]],
    note: "Native crop (65,290,290,340): southern dark vertical rock faces and palms are NOT a horizontal top. V4's y542–557 annotation included cliff pixels; it is superseded, not used to force source acceptance. Eastern paved descent remains separate.",
  },
  art_water_east_middle_ocean_core: {
    pixelRing: [[1235,520],[1251,515],[1251,570],[1241,565],[1238,545]],
    note: "Native east-coast crop (1150,500,104,270): the former y611–690 core included the dry coastal road, palms and rocks. This replacement samples actual visible cyan sea north of that road. The former zero coverage was NOT proof of missing water Rules.",
  },
  art_water_southeast_ocean_core: {
    pixelRing: [[1220,1232],[1237,1220],[1251,1222],[1251,1251],[1220,1251]],
    note: "Native southeast crop (1100,1150,154,104): exclude the coastal cliff and separate rock island from the cyan-water core. Complete coastline/rock classification is still pending.",
  },
};
export const ART_INVENTORY = Object.freeze({
  ...previous,
  regions: previous.regions.map(region => corrections[region.regionId]
    ? { ...region, ...corrections[region.regionId] } : region),
  annotationRevisionEvidence: {
    previousInventory: "ohana-art-inventory-v4.mjs",
    rawAssetUnchanged: true,
    sourceAndCompiledGeometryUnchanged: true,
    reason: "Native-pixel art crops disprove three manually proposed review masks; correcting the independent reference is not a Rules tolerance change.",
  },
});
