// Native display-v5 coordinate crops, independent of source polygons/cells.
// Three southern rock centres and the west basal rock accept a real 32mm
// model in V16. The northwest projected wall already has a working high rim;
// its shadow is deliberately not copied into another blocking polygon.
import { ART_INVENTORY as previous } from "./ohana-art-coastal-rock-inventory-v8.mjs";

const rock = (id, pixelRing, note) => ({
  regionId: "art_lowland_rock_" + id,
  expectedSemanticClass: "impassable_structure", pixelRing, note,
});
export const LOWLAND_ROCK_ART_REGIONS = Object.freeze([
  rock("west_paved_basal_core", [[152,520],[170,515],[185,521],
    [202,522],[216,538],[209,551],[194,561],[179,566],[160,552],[153,535]],
    "Native west-platform-foot crop: grey basal boulder below the horizontal tiled rim; no stair and no horizontal standable top. V16 actual full-base endpoint at (180,548)px wrongly passes. Upper cliff projection and surrounding palm/hedge crowns are excluded."),
  rock("southwest_inner_upper", [[287,1016],[305,1014],[320,1024],
    [327,1039],[320,1053],[304,1061],[283,1053],[276,1040],[280,1025]],
    "Native southwest-inner-shore crop: large grey rock body below the west-mid top, not its higher floor or a foliage canopy. V16 actual endpoint (298,1038)px wrongly passes."),
  rock("southwest_inner_middle", [[357,1047],[374,1045],[389,1055],
    [396,1071],[388,1085],[369,1092],[350,1085],[342,1073],[346,1058]],
    "Native southwest-inner-shore crop: mossed grey boulder core on dry lowland. Grey body, not the green tree crown above it; V16 actual endpoint (363,1065)px wrongly passes."),
  rock("southwest_inner_lower", [[290,1149],[304,1147],[317,1157],
    [320,1171],[311,1184],[297,1190],[284,1182],[280,1168],[283,1158]],
    "Native southwest-inner-shore crop: separate grey boulder on the beach. Clear sand surrounds its north/east; V16 actual endpoint (300,1169)px wrongly passes."),
  rock("southwest_inner_tidal_west", [[258,1193],[267,1182],[278,1184],
    [287,1198],[281,1211],[269,1218],[259,1210],[252,1201]],
    "Native south shoreline: compact grey tidal rock west of the lower dry boulder; rock body only, not turquoise shallows or the connecting sand."),
  rock("southwest_inner_tidal_east", [[348,1180],[360,1181],[370,1193],
    [372,1207],[363,1218],[349,1215],[338,1203],[338,1191]],
    "Native south shoreline: larger grey body east of the lower boulder, distinct from sand and sea; its green accent is surface moss, not a separate standable meadow."),
]);

export const ART_INVENTORY = Object.freeze({
  ...previous,
  // Focus only on new source inputs; old ten rocks are already green.
  regions: [...previous.regions.filter(r =>
    r.expectedSemanticClass !== "impassable_structure"), ...LOWLAND_ROCK_ART_REGIONS],
  exclusions: [...previous.exclusions.map(r => ({ ...r,
    forbiddenSemanticClasses: r.forbiddenSemanticClasses.filter(c =>
      c !== "impassable_structure"),
  })).filter(r => r.forbiddenSemanticClasses.length), {
    regionId: "art_southwest_inner_clear_sand", pixelRing:
      [[369,1102],[387,1100],[394,1114],[383,1124],[368,1117]],
    forbiddenSemanticClasses: ["impassable_structure"],
    note: "Native crop and actual V16 probe: clear lowland lane between the rocks; ordinary ground, not the (previously guessed) solid at (378,1110)px.",
  }, {
    regionId: "art_west_paved_southern_clear_floor", pixelRing:
      [[239,581],[258,578],[269,590],[261,601],[241,600]],
    forbiddenSemanticClasses: ["impassable_structure"],
    note: "Native west-paved crop: exposed sand below/east of the grey basal core; no wall, palm root or dense hedge body.",
  }],
  completeSemanticClasses: [], fullMapInventoryComplete: false,
  remainingFamilies: ["complete_ocean_shore_rock_inventory",
    "remaining_cliff_basal_solids_and_coastal_vegetation_vs_decoration",
    "all_open_low_land", "cliff_faces_and_ramp_boundaries"],
  annotationRevisionEvidence: {
    previousInventory: "ohana-art-coastal-rock-inventory-v8.mjs",
    rawAssetUnchanged: true, sourceAndCompiledGeometryUnchanged: true,
    reason: "Native coordinate crops plus six production physical-base probes distinguish an already-blocked northwest cliff, missing accessible grey solids and valid sand. New outlines remain visual interpretations, not independent final ART approval.",
  },
});
