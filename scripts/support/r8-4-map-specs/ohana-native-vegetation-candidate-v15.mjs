// Candidate only: native-ART vegetation replaces the old colour-picked
// meadow fragments. Other contours, declared accesses and the image stay
// exact V14; frozen Rooms are not changed.
import { SPEC as previous } from "./ohana-art-east-access-candidate-v14.mjs";
import { VEGETATION_ART_REGIONS } from "./ohana-art-vegetation-inventory-v7.mjs";

const normalized = ([x,y]) => [
  Math.round(x / 1254 * 1000 * 1000) / 1000,
  Math.round((1 - y / 1254) * 1000 * 1000) / 1000,
];
export const SPEC = {
  ...previous,bindingVersion:"15.0.0",
  regions:[
    ...previous.regions.filter(region=>region.semanticClass!=="grass_sight"),
    ...VEGETATION_ART_REGIONS.map(annotation=>({
      kind:"hand",regionId:annotation.regionId.replace("art_veg_","grove_"),
      label:annotation.regionId.replace("art_veg_","").replaceAll("_"," "),
      semanticClass:"grass_sight",rulesSemantics:"breaks_sight_does_not_block_movement",
      rings:[annotation.pixelRing.map(normalized)],
      artEvidence:"Native display-v5 quadrant inspection; independently authored pixel reference "+annotation.regionId,
      reviewNote:"Candidate rebuild from the ART annotation, not a reference fitted to old source. No claim that reference/source equality independently certifies native ART or resolves coastal/cliff roots/rocks.",
    })),
  ],
  review:{...previous.review,authoredAt:"2026-10-04",
    method:"native_art_inland_vegetation_candidate_v1"},
  ambiguities:[...previous.ambiguities,
    "V15 changes only grass/sight regions. The old colour predicate selected fine horizontal meadow patches and omitted actual inland dense groves. Native reference22 bodies replaces that inherited class; source/reference equality is by construction, compiler coverage and negative cases are independent checks, full map ART acceptance remains false.",
    "Cliff and coastal vegetation roots, individual palms and grey rock cores still require separate ART interpretation. Do not convert photographic canopy extent into an official root footprint or silently approve these families.",
  ],
};
export default SPEC;
