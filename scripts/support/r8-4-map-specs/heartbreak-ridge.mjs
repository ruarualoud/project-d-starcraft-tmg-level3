// R8-4 map spec: Heartbreak Ridge (BW twilight ice, Skirmish 36x36, art 1254x1254).
//
// Reviewed 2026-09-24. The X-shaped cobble ridge system is elevated (cobble
// tops with white rim shadows); corner/edge rim-ring pockets are high ground;
// dark saturated blue-green patches are sight-blocking vegetation; blue
// crystal specks are decoration. Ridge tops measured with v>=0.26 s<0.24;
// trees with h 195-240 s>=0.42 v<0.30.
export const SPEC = {
  seedId: "sc1_heartbreak_ridge_2_2_v1",
  displayName: "Heartbreak Ridge",
  gameEra: "brood_war",
  art: {
    assetPath: "/assets/client/battlefield/maps/brood-war/heartbreak-ridge-display-v2.png",
    pixelSize: { width: 1254, height: 1254 },
    origin: "top_left", generatedOriginal: true,
    sha256: "4f1ef29c3888f1aed429b05e6f51d34fa8941c307986d28a1d7ef4d6bad4472c",
  },
  battlefield: { widthInches: 36, heightInches: 36, origin: "bottom_left" },
  measures: {
    ridges: {
      text: "v >= 0.26 and s < 0.24 (bright cobble ridge tops)",
      fn: ({ s, v }) => v >= 0.26 && s < 0.24,
      pick: [0, 1, 2, 3, 4, 5, 6, 7],
      names: ["ridge_ne_arm", "ridge_sw_arm", "plateau_east_ring",
        "plateau_west_ring_1", "plateau_west_ring_2", "plateau_northwest_ring",
        "plateau_east_ring_2", "plateau_west_ring_3"] },
    trees: {
      text: "h in [195,240] and s >= 0.42 and v < 0.30 (dark vegetation)",
      fn: ({ h, s, v }) => h >= 195 && h <= 240 && s >= 0.42 && v < 0.30,
      pick: [0, 1, 2, 3, 4, 5, 6],
      names: ["trees_south_band", "trees_northwest_band", "trees_east_band",
        "trees_southeast_band", "trees_northeast_band", "trees_north_band",
        "trees_far_northeast"] },
  },
  regions: [
    { kind: "measured", measureKey: "ridges",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      only: ["ridge_ne_arm", "ridge_sw_arm"],
      reviewNote: "X 卵石主脊两臂=可站高台;白岩缘为崖,脊端渐坡为坡道。" },
    { kind: "measured", measureKey: "ridges",
      semanticClass: "impassable_structure",
      rulesSemantics: "blocks_movement_and_placement",
      only: ["plateau_east_ring", "plateau_west_ring_1", "plateau_west_ring_2",
        "plateau_northwest_ring", "plateau_east_ring_2", "plateau_west_ring_3"],
      namePrefix: "rockwall_",
      reviewNote: "角/缘白岩环=巨石墙(不可通行,挡移动挡视线);环内地面保持原状(若有破口可入,如实记录)。" },
    { kind: "measured", measureKey: "trees", semanticClass: "grass_sight",
      rulesSemantics: "breaks_sight_does_not_block_movement",
      reviewNote: "暗蓝绿植被带:断视线不挡移动。" },
  ],
  ramps: [
    { regionId: "ramp_ridge_ne_north", label: "NE ridge arm north end",
      linked: "ridge_ne_arm", measureKey: "ridges",
      centre: [790, 110], widthNormalized: 50,
      artEvidence: "ridge arm tapers to ground at its northeast end" },
    { regionId: "ramp_ridge_ne_south", label: "NE ridge arm south end",
      linked: "ridge_ne_arm", measureKey: "ridges",
      centre: [240, 660], widthNormalized: 50,
      artEvidence: "ridge arm tapers to ground at its southwest end" },
    { regionId: "ramp_ridge_sw_west", label: "SW ridge arm west end",
      linked: "ridge_sw_arm", measureKey: "ridges",
      centre: [230, 470], widthNormalized: 50,
      artEvidence: "ridge arm tapers to ground at its west end" },
    { regionId: "ramp_ridge_sw_south", label: "SW ridge arm south end",
      linked: "ridge_sw_arm", measureKey: "ridges",
      centre: [780, 970], widthNormalized: 50,
      artEvidence: "ridge arm tapers to ground at its south end" },
  ],
  rampClearanceNorm: 45,
  ambiguities: [
    "X 主脊两端读为渐坡(脊端开口),中部 X 交汇为同台系统;若某端实为闭合岩壁,对应坡道应删除并记录不可达——叠加图复核标记 pending review。",
    "角/缘环岩袋判为高台(白岩环+阴影);较小亮灰碎片未收录(低于 24 格下限)。",
    "蓝晶点为装饰全部排除;冰面亮斑为纹理不设区域。",
  ],
};
export default SPEC;
