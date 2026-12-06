// Native display-v5 coast crops; independent ART hypotheses, not bindings.
// Clear grey/mossed rock bodies are solid candidates. Cliff-connected rock
// faces, canopy roots and other coastal islands remain explicitly unresolved.
import { ART_INVENTORY as previous } from "./ohana-art-vegetation-inventory-v7.mjs";

const rock = (id, pixelRing, note) => ({
  regionId:"art_coastal_rock_"+id, expectedSemanticClass:"impassable_structure",
  pixelRing, note:note || "Native coast crop: visible grey rock body; solid footprint candidate, not turquoise water, beach floor or a standable raised tile.",
});
export const COASTAL_ROCK_ART_REGIONS = Object.freeze([
  rock("northwest_islet",[[14,16],[25,5],[47,3],[61,9],[65,23],
    [61,34],[49,44],[29,47],[13,40],[10,28]]),
  rock("northeast_second_islet",[[1133,52],[1140,47],[1150,47],
    [1163,54],[1169,62],[1165,72],[1153,81],[1142,80],[1135,68]]),
  rock("northeast_outer_islet",[[1200,52],[1212,47],[1223,52],
    [1229,62],[1225,71],[1216,76],[1205,70],[1198,61]]),
  rock("west_mid_small_islet",[[29,726],[42,720],[55,725],
    [61,739],[55,752],[39,760],[29,754],[24,741]]),
  rock("west_mid_large_islet",[[89,744],[103,729],[121,727],
    [136,733],[146,752],[142,770],[127,785],[108,789],[89,777],[84,758]]),
  rock("west_beach_upper",[[54,844],[69,836],[81,842],[87,853],
    [89,867],[78,883],[63,889],[49,882],[45,868],[48,853]]),
  rock("west_beach_middle",[[17,918],[34,910],[48,915],[64,931],
    [69,948],[60,961],[43,972],[27,967],[17,952],[10,939]]),
  rock("west_beach_lower_small",[[148,1023],[160,1015],[170,1022],
    [177,1033],[172,1044],[162,1048],[149,1041],[143,1032]]),
  rock("southwest_upper_islet",[[91,1155],[111,1144],[136,1150],
    [147,1164],[143,1183],[124,1193],[108,1195],[94,1186],[88,1173]]),
  rock("southwest_east_islet",[[160,1150],[176,1145],[195,1154],
    [207,1169],[206,1184],[192,1198],[174,1203],[162,1193],[156,1176]]),
]);

export const ART_INVENTORY = Object.freeze({
  ...previous,
  // The focused solid-class run considers only this new native coast input;
  // four already-reviewed courtyard walls are not repeated.
  regions:[...previous.regions.filter(r=>r.expectedSemanticClass!=="impassable_structure"),
    ...COASTAL_ROCK_ART_REGIONS],
  exclusions:[...previous.exclusions.map(r=>({...r,
    forbiddenSemanticClasses:r.forbiddenSemanticClasses.filter(c=>c!=="impassable_structure")
  })).filter(r=>r.forbiddenSemanticClasses.length),{
    regionId:"art_west_beach_clear_sand",pixelRing:[[78,919],[91,913],
      [100,921],[98,938],[84,942]],
    forbiddenSemanticClasses:["impassable_structure"],
    note:"Native southwest crop: clear sand lane east of the middle boulder, not part of its footprint.",
  },{
    regionId:"art_northeast_clear_sand",pixelRing:[[1101,153],[1122,156],
      [1126,173],[1108,180],[1099,169]],
    forbiddenSemanticClasses:["impassable_structure"],
    note:"Native northeast crop: exposed coastal sand, not the adjacent grey boulder or vegetation.",
  }],
  completeSemanticClasses:[],fullMapInventoryComplete:false,
  remainingFamilies:["complete_ocean_shore_rock_inventory",
    "cliff_and_coastal_vegetation_roots_vs_decoration","all_open_low_land",
    "cliff_faces_and_ramp_boundaries"],
  annotationRevisionEvidence:{previousInventory:"ohana-art-vegetation-inventory-v7.mjs",
    rawAssetUnchanged:true,sourceAndCompiledGeometryUnchanged:true,
    reason:"Native northwest/northeast/southwest grid-labelled crops establish ten obvious rock bodies and clear-beach exclusions. These are new ART hypotheses, not a full coastal or cliff classification."},
});
