// Isolated ART/source repair of saved V16 physical-base false acceptance.
// Same bitmap, water, high surfaces, ramps, ownership policy and compiler.
import { SPEC as previous } from "./ohana-coastal-rock-candidate-v16.mjs";
import { LOWLAND_ROCK_ART_REGIONS } from "./ohana-art-lowland-rock-inventory-v9.mjs";

const norm = ring => ring.map(([x, y]) => [
  Number((x / 1254 * 1000).toFixed(3)),
  Number(((1 - y / 1254) * 1000).toFixed(3)),
]);
export const SPEC = {
  ...previous, bindingVersion: "17.0.0",
  regions: [...previous.regions, ...LOWLAND_ROCK_ART_REGIONS.map(r => ({
    kind: "hand", regionId: r.regionId.replace("art_lowland_rock_", "lowland_rock_"),
    label: r.regionId.replace("art_lowland_rock_", "").replaceAll("_", " "),
    semanticClass: "impassable_structure",
    rulesSemantics: "blocks_movement_and_placement",
    rasterResolutionMilliInches: 125, rings: [norm(r.pixelRing)],
    artEvidence: r.note,
    reviewNote: "Native grey basal/shore body only; source/reference equality is by construction. Same-version mission topology and legal Room/Web remain required.",
  }))],
  review: { ...previous.review, authoredAt: "2026-10-04",
    method: "native_lowland_solid_false_acceptance_repair_v1" },
  ambiguities: [...previous.ambiguities,
    "V17 adds six native lowland solid bodies. Existing northwest wall is already blocked by the production high rim, so its 2.5D shadow is not added as another footprint. All earlier source regions/accesses/ART stay unchanged.",
    "The remaining shoreline, cliff roots, vegetation/decoration and implicit ground inventory is still incomplete. V17 is not a registered or signed Room map, and old task greens are not relabelled.",
  ],
};
export default SPEC;
