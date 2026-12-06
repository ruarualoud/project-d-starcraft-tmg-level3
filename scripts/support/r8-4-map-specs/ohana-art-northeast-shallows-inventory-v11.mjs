// Independent native core and dry-bank patches; not copied from the new source.
import { ART_INVENTORY as previous } from "./ohana-art-water-bay-inventory-v10.mjs";

export const ART_INVENTORY = Object.freeze({
  ...previous,
  regions: [
    {
      regionId: "art_northeast_pale_upper_water",
      expectedSemanticClass: "impassable_water",
      pixelRing: [[1105,207],[1118,207],[1124,220],[1119,227],
        [1107,224],[1102,217]],
      note: "Native washed pale-teal shelf, visible north of submerged rock texture. Old h155–195/s0.2 sea detector misses green/desaturated water; (1110,211)px admits a full32mm model in V18 despite being water.",
    },
    {
      regionId: "art_northeast_west_shallow_water",
      expectedSemanticClass: "impassable_water",
      pixelRing: [[1096,235],[1108,232],[1113,246],[1107,257],[1097,249]],
      note: "Native blue-grey western water patch alongside the bank; old source lacks its centre although a neighbouring water rectangle may already intersect a full model base.",
    },
  ],
  exclusions: [
    {
      regionId: "art_northeast_dry_upper_bank",
      pixelRing: [[1110,187],[1123,187],[1131,193],[1122,196],[1110,193]],
      forbiddenSemanticClasses: ["impassable_water"],
      note: "Native dry sandy band north of the pale pool; not every desaturated coast pixel is water.",
    },
    {
      regionId: "art_northeast_dry_palm_bank",
      pixelRing: [[1188,254],[1198,253],[1205,261],[1197,270],[1189,267]],
      forbiddenSemanticClasses: ["impassable_water"],
      note: "Native exposed sandy/palm band east of the upper water basin remains non-water.",
    },
  ],
  completeSemanticClasses: [],
  fullMapInventoryComplete: false,
  annotationRevisionEvidence: {
    previousInventory: "ohana-art-water-bay-inventory-v10.mjs",
    rawAssetUnchanged: true,
    reason: "Native coordinate-grid shoreline inspection and saved V18 physical-base query show that the visible pool exceeds its saturated-colour core. Focused independent positives/negatives do not claim all shore or all terrain families complete.",
  },
});
