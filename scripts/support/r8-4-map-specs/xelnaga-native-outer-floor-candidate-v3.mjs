// Isolated family replacement, not a registry update or a new Room.
import { SPEC as previous } from "./xelnaga-caverns.mjs";
import { ART_INVENTORY } from "./xelnaga-native-outer-floor-inventory-v1.mjs";
import { authorNativeArtTerrainFamilyV1 } from "../native-art-terrain-family-authoring-v1.mjs";

const family = authorNativeArtTerrainFamilyV1({ art: previous.art,
  seedId: previous.seedId, inventory: ART_INVENTORY });
const oldOuterIds = new Set(["plateau_northwest", "plateau_west_mid",
  "plateau_northeast", "plateau_east_mid", "plateau_southeast"]);
export const SPEC = {
  ...previous, bindingVersion: "3.0.0",
  regions: [...previous.regions.filter(region => !oldOuterIds.has(region.regionId)
    && !oldOuterIds.has(region.linkedRegionId)), ...family.regions],
  ramps: [...previous.ramps.filter(ramp => !oldOuterIds.has(ramp.linked)), ...family.ramps],
  review: { authoredAt: "2026-10-05", author: "codex-project-d",
    method: "native_whole_connected_terrain_family_candidate_v1",
    impassableCellOwnershipPolicy: "exclusive_inscribed_high_structure_water_v1",
    coveringCellIntersectionPolicy: "positive_area_polygon_cell_v1" },
  ambiguities: [
    "Whole native outer-top family replaces five misplaced fragments. Six visible lobes form four connected surfaces: west-upper NW/WM and east-lower EM/SE joins are retained inside polygons; SW omission is repaired. New binding identity does not migrate or invalidate old Rooms.",
    "Old outer IDs/accesses cannot describe corrected connectivity: west-upper replaces NW/WM; east-lower replaces EM/SE; northeast retains its ID with new contour; southwest is new. Explicit candidate only; no runtime ID alias or silent compatibility.",
    "Native access positions are visual proposals, not certified ramps. Do not claim physical access, official mission reachability, legal deployment or Web approval from this source/compile check.",
    "All legacy water contours remain unchanged, including their old omitted small pools. Central isolated slabs/rock mounds/cliff feet, complete water and ordinary ground still require full ART-family review; no full-map acceptance.",
  ],
};
export default SPEC;
