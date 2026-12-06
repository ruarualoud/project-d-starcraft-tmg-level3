// Independent annotations retained from the pre-repair art review. Added
// negative height samples come from pixels/crops, never mission coordinates.
import { ART_INVENTORY as previous } from "./ohana-art-inventory-v1.mjs";
export const ART_INVENTORY = Object.freeze({
  ...previous,
  exclusions: [
    { regionId: "art_north_bridge_inner_vegetated_pocket",
      forbiddenSemanticClasses: ["standable_high_ground"],
      pixelRing: [[361,91],[378,94],[388,114],[389,142],[379,154],[363,148]],
      note: "Vegetated pocket north of the bridge, outside both visible horizontal tops; connecting the tops must not fill this notch." },
    { regionId: "art_east_lower_to_br_vegetated_gap",
      forbiddenSemanticClasses: ["standable_high_ground"],
      pixelRing: [[1004,899],[1039,901],[1077,911],[1075,924],[1040,922],[1004,915]],
      note: "The old BR north contour swept into the foliage/rock gap below the east-lower cliff. No high surface or paved north gate is drawn here." },
    { regionId: "art_small_bc_to_south_east_vertical_gap",
      forbiddenSemanticClasses: ["standable_high_ground"],
      pixelRing: [[633,1096],[638,1107],[638,1135],[631,1149],[630,1129]],
      note: "Narrow vertical cliff/vegetation gap between separate BC and south-east horizontal tops; not a fictional bridge." },
  ],
  fullMapInventoryComplete: false,
});
