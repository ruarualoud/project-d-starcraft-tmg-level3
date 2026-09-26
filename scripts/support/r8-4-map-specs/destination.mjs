// R8-4 map spec: Destination (BW twilight badlands, Skirmish 36x36, art 1254x1254).
//
// Reviewed 2026-09-24. K-means anchors (toolchain v2): true-black void
// cluster v 0.07-0.16 s high; mesa tops v 0.23-0.38 s<=0.36; low dark ground
// v 0.13-0.23; white rims + blue crystal veins at mesa edges. Crops reviewed:
// mesa-rim low channels orig(520-820,830-1030), rim ramp break
// orig(620-940,560-760).
export const SPEC = {
  seedId: "sc1_destination_1_1_v1",
  displayName: "Destination",
  gameEra: "brood_war",
  art: {
    assetPath: "/assets/client/battlefield/maps/brood-war/destination-display-v2.png",
    pixelSize: { width: 1254, height: 1254 },
    origin: "top_left", generatedOriginal: true,
    sha256: "40636a05299d2300aa98be2b325a3ad6ec67e02d21644203eab43e9c9d067ca0",
  },
  battlefield: { widthInches: 36, heightInches: 36, origin: "bottom_left" },
  measures: {
    lowground: {
      text: "v in [0.13,0.23) and s <= 0.40 and not void (low dark ground)",
      fn: ({ s, v }) => v >= 0.13 && v < 0.23 && s <= 0.40
        && !(v < 0.20 && s >= 0.55),
      pick: [0, 1, 2, 3, 4],
      names: ["valley_center", "valley_north_east", "valley_south",
        "valley_north_west", "valley_east"] },
    voids: {
      text: "v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)",
      fn: ({ s, v }) => v < 0.10 || (v < 0.20 && s >= 0.55),
      pick: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      names: ["chasm_southeast_edge", "chasm_northwest_edge",
        "chasm_north_center_edge", "chasm_northeast_edge",
        "chasm_southwest_edge", "chasm_south_west_2",
        "chasm_south_center_2", "chasm_center_east",
        "chasm_east_mid", "chasm_west_mid",
        "chasm_center_west", "chasm_west_north",
        "chasm_west_south", "chasm_center"] },
    mesas: {
      text: "v in [0.23,0.38) and s <= 0.36 and not void (mesa tops)",
      fn: ({ s, v }) => v >= 0.23 && v < 0.38 && s <= 0.36
        && !(v < 0.20 && s >= 0.55),
      pick: [0, 1, 2, 3, 4, 5, 6],
      names: ["mesa_north_center", "mesa_northeast", "mesa_south_center",
        "mesa_southwest", "mesa_northwest", "mesa_east_center",
        "mesa_center"] },
  },
  regions: [
    { kind: "measured", measureKey: "voids", semanticClass: "impassable_void",
      rulesSemantics: "blocks_movement_and_placement",
      reviewNote: "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。" },
    { kind: "measured", measureKey: "mesas",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      reviewNote: "灰蓝台地=高台,白岩缘(含蓝晶脉)为崖,岩缘破口为坡道;低洼暗地面为普通地面不设区。" },
  ],
  ramps: [
    { regionId: "ramp_mesa_nc", label: "north-centre mesa ramp",
      linked: "mesa_north_center", measureKey: "mesas",
      centre: [180, 690], widthNormalized: 55,
      artEvidence: "rim break on the south face toward the measured low channel (valley_north_west)" },
    { regionId: "ramp_mesa_ne", label: "northeast mesa ramp",
      linked: "mesa_northeast", measureKey: "mesas",
      centre: [620, 780], widthNormalized: 55,
      artEvidence: "rim break on the west face" },
    { regionId: "ramp_mesa_sc", label: "south-centre mesa ramp",
      linked: "mesa_south_center", measureKey: "mesas",
      centre: [400, 130], widthNormalized: 55,
      artEvidence: "rim break on the north face" },
    { regionId: "ramp_mesa_sw", label: "southwest mesa ramp",
      linked: "mesa_southwest", measureKey: "mesas",
      centre: [400, 150], widthNormalized: 55,
      artEvidence: "rim break on the north face" },
    { regionId: "ramp_mesa_nw", label: "northwest mesa ramp",
      linked: "mesa_northwest", measureKey: "mesas",
      centre: [300, 470], widthNormalized: 55,
      artEvidence: "rim break on the south face" },
    { regionId: "ramp_mesa_ec", label: "east-centre mesa ramp",
      linked: "mesa_east_center", measureKey: "mesas",
      centre: [600, 420], widthNormalized: 55,
      artEvidence: "rim break on the west face" },
    { regionId: "ramp_mesa_c", label: "centre mesa ramp",
      linked: "mesa_center", measureKey: "mesas",
      centre: [620, 500], widthNormalized: 55,
      artEvidence: "rim break on the south face" },
  ],
  rampClearanceNorm: 50,
  ambiguities: [
    "台地间低洼暗蓝通道实测为平地(v 0.13-0.23,可通行,不设区域);裂谷只含真黑体(v<0.1 或深蓝 s>=0.55)。",
    "白岩缘与蓝晶脉为崖线视觉,不单列区域;蓝晶点全部排除(装饰)。",
    "坡道破口位置按全图判读放置(±16 容差),叠加图复核标记 pending review;台地间岩桥若实测为台面延伸应并入对应台地多边形,当前以坡道连接器表达。",
  ],
};
export default SPEC;
