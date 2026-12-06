// Source-blind native-pixel annotation, read from the unchanged 1254px ART.
// Six visible outer lobes form FOUR connected tiled surfaces: the two west
// upper lobes share a neck, as do the two east lower lobes. Do not introduce
// a cliff across either join by fitting six independent rectangle templates.
// Central isolated slabs, rocks, complete water and actual ramp clearance
// remain unapproved. This is not a whole-map high-class reference.
const floor = (regionId, sourceRegionId, pixelRing, visibleLobes) => ({
  regionId, sourceRegionId, expectedSemanticClass: "standable_high_ground",
  rulesSemantics: "standable_high_ground_surface", pixelRing, visibleLobes,
  sourceRimRegionId: `${sourceRegionId}_rim`,
  note: "Whole visible tiled top inside the stone rim, including dark floor texture; not a colour-core patch. Connected necks remain in the same polygon. Native access proposals require separate physical and ART approval.",
});
export const ART_INVENTORY = Object.freeze({
  schema: "ticket24_art_region_review_inventory_v1",
  seedId: "sc2_xelnaga_caverns_v1",
  artSha256: "5345d0a9ca604ca2b3f224050c6fc1719359b4a492c353c1a04478ef8ae8f158",
  pixelSize: { width: 1254, height: 1254 }, pixelOrigin: "top_left",
  familyId: "outer_connected_tiled_surfaces",
  completeSemanticClasses: [], fullMapInventoryComplete: false,
  regions: [
    floor("art_west_upper_connected_floor", "plateau_west_upper", [
      [55,237],[77,211],[78,192],[121,158],[151,158],[176,147],
      [195,151],[207,165],[231,164],[243,171],[211,188],[210,202],
      [226,217],[230,266],[178,319],[153,329],[180,377],[220,385],
      [254,386],[260,421],[295,459],[317,480],[291,499],[265,482],
      [237,459],[225,489],[193,513],[196,538],[165,557],[130,558],
      [113,574],[74,580],[55,595],[47,578],[29,561],[31,530],
      [54,504],[55,491],[30,464],[36,432],[71,404],[81,373],
      [78,350],[95,335],[104,322],[102,278],[74,274],
    ], ["northwest", "west_mid"]),
    floor("art_northeast_connected_floor", "plateau_northeast", [
      [862,180],[895,178],[917,153],[919,125],[941,105],[938,86],
      [941,57],[966,48],[1004,49],[1029,31],[1049,31],[1062,13],
      [1080,13],[1108,40],[1115,52],[1137,74],[1163,81],[1166,102],
      [1191,109],[1221,134],[1189,165],[1188,180],[1209,199],
      [1188,218],[1188,238],[1227,265],[1227,281],[1205,283],
      [1186,304],[1188,322],[1205,341],[1187,351],[1168,351],
      [1161,373],[1148,374],[1131,355],[1116,361],[1094,341],
      [1071,346],[1047,364],[1031,354],[1024,343],[1006,330],
      [969,328],[959,317],[940,317],[916,291],[916,272],
      [885,244],[883,220],
    ], ["northeast"]),
    floor("art_east_lower_connected_floor", "plateau_east_lower", [
      [988,605],[1014,620],[1036,598],[1081,598],[1104,583],
      [1154,587],[1177,568],[1211,598],[1213,635],[1204,650],
      [1186,666],[1184,682],[1217,711],[1214,727],[1191,743],
      [1187,774],[1203,794],[1188,811],[1165,832],[1145,850],
      [1130,866],[1146,891],[1174,903],[1201,930],[1213,947],
      [1189,970],[1189,992],[1170,1014],[1130,1050],[1099,1059],
      [1068,1063],[1043,1077],[1060,1048],[1060,1029],
      [1083,1011],[1068,994],[1045,1001],[1047,948],[1045,907],
      [1061,888],[1084,865],[1092,843],[1080,831],[1050,817],
      [1027,796],[1025,751],[1008,728],[976,704],[956,677],
      [987,697],[995,688],[1009,665],[991,650],[968,634],
    ], ["east_mid", "southeast"]),
    floor("art_southwest_connected_floor", "plateau_southwest", [
      [38,872],[76,849],[83,817],[118,784],[132,797],[157,801],
      [180,822],[199,820],[219,801],[238,817],[258,838],[283,839],
      [293,856],[312,863],[322,892],[325,923],[339,954],[359,974],
      [363,984],[339,983],[327,998],[327,1087],[279,1137],
      [246,1137],[220,1166],[187,1196],[171,1194],[142,1168],
      [120,1159],[106,1134],[91,1109],[69,1092],[77,1071],
      [62,1057],[48,1040],[65,1024],[65,979],[50,964],[39,951],
      [55,937],[65,918],[57,903],[38,887],
    ], ["southwest"]),
  ],
  // Ground->top proposals in native coordinates. No implied ability to use
  // them: compiler contact, whole-base Rules and mission access still judge.
  accesses: [
    { regionId: "ramp_west_upper_north", linkedRegionId: "plateau_west_upper",
      pixelPath: [[262,161],[199,194]], widthPixels: 44 },
    { regionId: "ramp_west_upper_east", linkedRegionId: "plateau_west_upper",
      pixelPath: [[303,515],[222,480]], widthPixels: 60 },
    { regionId: "ramp_northeast_west", linkedRegionId: "plateau_northeast",
      pixelPath: [[828,172],[914,214]], widthPixels: 58 },
    { regionId: "ramp_east_lower_northwest", linkedRegionId: "plateau_east_lower",
      pixelPath: [[942,598],[1061,665]], widthPixels: 60 },
    { regionId: "ramp_southwest_east", linkedRegionId: "plateau_southwest",
      pixelPath: [[403,1020],[297,972]], widthPixels: 62 },
  ],
  exclusions: [
    { regionId: "art_central_blue_pool_not_outer_top",
      pixelRing: [[608,568],[645,571],[662,600],[638,628],[604,615]],
      forbiddenSemanticClasses: ["standable_high_ground"] },
    { regionId: "art_west_inland_low_floor",
      pixelRing: [[274,248],[300,248],[303,272],[275,277]],
      forbiddenSemanticClasses: ["standable_high_ground"] },
    { regionId: "art_east_inland_low_floor",
      pixelRing: [[976,464],[1003,467],[1000,495],[976,492]],
      forbiddenSemanticClasses: ["standable_high_ground"] },
  ],
  remainingFamilies: ["central_isolated_stone_slabs_and_roots",
    "whole_water_shore_and_small_pools", "rock_mounds_and_cliffs",
    "native_ramp_extent_and_actual_clearance", "all_ordinary_low_ground"],
  annotationRevisionEvidence: { sourceBlind: true, assetUnchanged: true,
    reason: "Native full view and coordinate crops show six outer tiled lobes in four connected surfaces. Legacy source has only five small fragments and no SW surface. Dark top texture must not be erased by pixel-colour selection; visible joins must not be split by a template." },
  rulesAuthority: false, trainingTruth: false,
});
