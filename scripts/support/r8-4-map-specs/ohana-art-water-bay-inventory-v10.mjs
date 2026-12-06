// Native display-v5 visual references, not a mask copied from Rules cells.
// Focus only on the two stale-box bays and neighbouring non-water bodies.
import { ART_INVENTORY as previous } from "./ohana-art-lowland-rock-inventory-v9.mjs";

export const ART_INVENTORY = Object.freeze({
  ...previous,
  regions: [
    {
      regionId: "art_northwest_shadow_water_core",
      expectedSemanticClass: "impassable_water",
      pixelRing: [[68,267],[76,270],[81,279],[76,287],[66,286],[62,278]],
      note: "Native zoom: shaded turquoise water between the northern retaining wall and two grey rocks/palms. The old51–94/245–298px glyph box wrongly excluded this water; not a horizontal plateau floor.",
    },
    {
      regionId: "art_west_mid_shadow_water_core",
      expectedSemanticClass: "impassable_water",
      pixelRing: [[148,750],[155,749],[160,755],[159,767],[151,776],[147,768]],
      note: "Native zoom: continuous blue-green water east of the isolated mossed rock and west of the paved cliff. The old133–171/735–783px glyph box is stale. Full-base rejection by the nearby rock alone does not classify this water centre.",
    },
  ],
  exclusions: [
    {
      regionId: "art_northwest_bay_neighbour_palm",
      pixelRing: [[91,299],[98,298],[99,305],[91,306]],
      forbiddenSemanticClasses: ["impassable_water"],
      note: "Native foliage adjacent to the shaded bay is not water. Restoring a colour predicate does not fill the whole old exclusion box.",
    },
    {
      regionId: "art_west_mid_bay_neighbour_rock",
      pixelRing: [[120,746],[131,746],[135,757],[128,766],[118,759]],
      forbiddenSemanticClasses: ["impassable_water"],
      note: "Native grey/mossed body west of the small bay retains solid ownership, not water.",
    },
  ],
  completeSemanticClasses: [],
  fullMapInventoryComplete: false,
  annotationRevisionEvidence: {
    previousInventory: "ohana-art-lowland-rock-inventory-v9.mjs",
    rawAssetUnchanged: true,
    reason: "Two native-coordinate zooms and the saved actual V17 endpoint query distinguish stale glyph exclusions from water/rock/foliage. These core references do not claim full shore boundary or map approval.",
  },
});
