// Whole lowland solid family, no new Rules/mission coordinates or pixel scan.
import { SPEC as previous } from "./xelnaga-native-access-landing-candidate-v5.mjs";
import { ART_INVENTORY } from "./xelnaga-native-brown-rock-family-v3.mjs";
import { authorNativeArtTerrainFamilyV1 } from "../native-art-terrain-family-authoring-v1.mjs";
const family = authorNativeArtTerrainFamilyV1({ art: previous.art,
  seedId: previous.seedId, inventory: ART_INVENTORY });
export const SPEC = {
  ...previous, bindingVersion: "6.0.0",
  regions: [...previous.regions, ...family.regions],
  ambiguities: [...previous.ambiguities,
    "V5 has no solid-rock source regions despite the old author's claim that brown mounds were hand-authored. Four actual whole1260milli base endpoint queries falsely allow the visible freestanding rock bodies. V6 adds only the corrected complete brown-rock family through the common native-coordinate seam; all V5 water/high/access source data remain frozen.",
    "Closed grey slabs have horizontal tops and separate rim/access ambiguity; they are not folded into the freestanding no-top rock class merely to pass collision checks. Lowland ridge walls, small pools and full native ART inventory remain open.",
  ],
};
export default SPEC;
