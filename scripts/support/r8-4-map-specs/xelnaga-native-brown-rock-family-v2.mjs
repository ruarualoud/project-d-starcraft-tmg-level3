// Native coordinate crops, independent of existing source/cell contours.
// Four freestanding brown lowland bodies only, not their cast shadows.
// The two closed grey slabs and lowland ridge walls remain separate review.
const rock = (id, pixelRing, nativeProbe) => ({
  regionId: `art_brown_rock_${id}`, sourceRegionId: `rock_mound_${id}`,
  expectedSemanticClass: "impassable_structure",
  rulesSemantics: "blocks_movement_and_placement",
  rasterResolutionMilliInches: 125, pixelRing, nativeProbe,
  note: "Native freestanding upright rock cluster with no walkable top or ramp; trace stone bodies, not cast shadow or the surrounding cavern floor. Geometry follows the same existing solid-rock classification as Ohana, not a new Rules atom.",
});
export const ART_INVENTORY = Object.freeze({
  schema: "ticket24_art_region_review_inventory_v1",
  seedId: "sc2_xelnaga_caverns_v1",
  artSha256: "5345d0a9ca604ca2b3f224050c6fc1719359b4a492c353c1a04478ef8ae8f158",
  pixelSize: { width: 1254, height: 1254 }, pixelOrigin: "top_left",
  familyId: "freestanding_brown_lowland_rock_clusters",
  completeSemanticClasses: [], fullMapInventoryComplete: false,
  regions: [
    rock("north", [[551,177],[555,169],[566,169],[572,166],
      [582,169],[594,168],[602,176],[604,187],[613,193],[610,205],
      [604,216],[594,220],[583,230],[572,226],[565,220],[554,216],
      [549,205],[549,193],[546,185]], [582,198]),
    rock("middle", [[577,350],[589,349],[594,356],[595,366],
      [606,364],[615,376],[623,388],[628,403],[620,415],[611,422],
      [595,424],[584,418],[575,414],[572,404],[573,392],[568,382],
      [571,368]], [597,395]),
    rock("south", [[669,765],[678,754],[688,753],[699,759],
      [711,765],[716,777],[713,785],[717,793],[706,806],[695,813],
      [681,808],[675,800],[665,794],[663,783],[668,775]], [691,785]),
    rock("southeast", [[662,986],[671,977],[681,976],[690,980],
      [699,979],[707,988],[710,1001],[706,1012],[702,1025],
      [692,1030],[681,1026],[671,1020],[663,1013],[656,1001],
      [657,991]], [684,1003]),
  ],
  exclusions: [
    { regionId: "art_north_rock_east_clear_floor", pixelRing:
      [[631,170],[644,170],[645,185],[631,185]],
      forbiddenSemanticClasses: ["impassable_structure"] },
    { regionId: "art_middle_rock_west_clear_floor", pixelRing:
      [[536,386],[550,386],[551,400],[536,400]],
      forbiddenSemanticClasses: ["impassable_structure"] },
    { regionId: "art_south_rock_east_clear_floor", pixelRing:
      [[738,765],[750,765],[750,780],[738,780]],
      forbiddenSemanticClasses: ["impassable_structure"] },
    { regionId: "art_southeast_rock_west_clear_floor", pixelRing:
      [[615,1021],[629,1021],[629,1035],[615,1035]],
      forbiddenSemanticClasses: ["impassable_structure"] },
  ],
  remainingFamilies: ["closed_grey_slab_surface_and_rim_semantics",
    "lowland_ridge_wall_height_and_connections", "whole_water_small_pool_inventory",
    "complete_native_access_and_open_ground_inventory"],
  rulesAuthority: false, trainingTruth: false,
});
