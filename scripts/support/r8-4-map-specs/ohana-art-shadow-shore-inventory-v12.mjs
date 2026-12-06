// Independent small native reference patches, not copied from compiler cells
// or claimed as complete shoreline annotation.
import { ART_INVENTORY as previous } from "./ohana-art-water-bay-inventory-v10.mjs";
export const ART_INVENTORY = Object.freeze({
  ...previous,
  regions: [
    { regionId: "art_west_shadow_bay_eastern_water",
      expectedSemanticClass: "impassable_water",
      pixelRing: [[186,746],[190,741],[195,744],[201,749],[204,754],[196,754],[190,756],[184,754]],
      note: "Native teal water within the eastern shadow pocket, not the western colour-core patch or black cliff face." },
    { regionId: "art_southeast_cliff_foot_water",
      expectedSemanticClass: "impassable_water",
      pixelRing: [[1164,1209],[1170,1205],[1174,1204],[1171,1208],[1167,1211],[1164,1212]],
      note: "Visible teal channel between cliff shadow and islet. Old actual full32mm at1165/1210 was incorrectly accepted." },
    { regionId: "art_southeast_outer_shallow_water",
      expectedSemanticClass: "impassable_water",
      pixelRing: [[1212,1215],[1226,1217],[1227,1232],[1211,1236]],
      note: "Native clear water east of the dry rock/palm body." },
    { regionId: "art_southeast_dry_rock_islet",
      expectedSemanticClass: "impassable_structure",
      pixelRing: [[1180,1205],[1193,1208],[1200,1218],[1197,1229],[1186,1232],[1178,1224]],
      note: "Native solid grey rock, separately classified from the surrounding water." },
  ],
  exclusions: [
    { regionId: "art_west_shadow_bay_upper_dry_cliff",
      pixelRing: [[175,734],[181,734],[182,740],[175,742]],
      forbiddenSemanticClasses: ["impassable_water"],
      note: "Black/grey upper cliff is dry, not shadowed teal water." },
    { regionId: "art_southeast_islet_not_water",
      pixelRing: [[1180,1205],[1193,1208],[1200,1218],[1197,1229],[1186,1232],[1178,1224]],
      forbiddenSemanticClasses: ["impassable_water"],
      note: "Solid rock/palm body is not filled by the expanded water region." },
  ],
  completeSemanticClasses: [], fullMapInventoryComplete: false,
  annotationRevisionEvidence: { rawAssetUnchanged: true,
    reason: "Two native coordinate guides distinguish whole shadow water, cliff and islet. Local independent reference patches are not a full-map boundary certificate." },
});
