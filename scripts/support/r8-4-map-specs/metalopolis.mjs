// R8-4 map spec: Metalopolis (SC2 night city, Grand Offensive 72x36, art 1774x887).
//
// Reviewed 2026-09-24. Raised concrete platforms are smooth low-saturation
// grey (s<0.12, tex<12); the dark blue city floor with blue-lit streets is
// walkable ground (the street-light network is one giant saturated-blue
// component — visual_only decoration, recorded); two dark monuments with
// blue glow at centre/centre-top are structures; on-platform greenery does
// not measure above the floor (excluded, recorded).
export const SPEC = {
  seedId: "sc2_metalopolis_v1",
  displayName: "Metalopolis",
  gameEra: "starcraft_2",
  art: {
    assetPath: "/assets/client/battlefield/maps/starcraft-2/metalopolis-display-v1.png",
    pixelSize: { width: 1774, height: 887 },
    origin: "top_left", generatedOriginal: true,
    sha256: "d97a0d44aa5cb097afaffec88af979ed0310b2e5dc0662c0c389887796f608aa",
  },
  battlefield: { widthInches: 72, heightInches: 36, origin: "bottom_left" },
  measures: {
    platforms: {
      text: "s < 0.12 and texture < 12 and v > 0.18 (smooth grey concrete platforms)",
      fn: ({ s, v }, r, g, b, x, y, t) => s < 0.12 && t < 12 && v > 0.18,
      pick: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      names: ["platform_center_west", "platform_north_east",
        "platform_northwest", "platform_south_east", "platform_south_center",
        "platform_southwest", "platform_center_pod_e",
        "platform_center_pod_w", "platform_north_pod_e",
        "platform_north_pod_w", "platform_south_pod",
        "platform_center_east_pod"] },
    monuments: {
      text: "h in [195,230] and s >= 0.45 (blue-glow monument cores)",
      fn: ({ h, s }) => h >= 195 && h <= 230 && s >= 0.45,
      only: ["monument_center", "monument_north"],
      pick: [5, 8],
      names: ["monument_center", "monument_north"] },
  },
  regions: [
    { kind: "measured", measureKey: "platforms",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      reviewNote: "混凝土高台=高台,白缘为崖,缺口为坡道;暗蓝街面为普通地面。" },
    { kind: "measured", measureKey: "monuments",
      semanticClass: "impassable_structure",
      rulesSemantics: "blocks_movement_and_placement",
      reviewNote: "中央与顶中两座蓝光纪念碑=结构;蓝光本体即碑体范围(±16 容差)。" },
  ],
  ramps: [
    { regionId: "ramp_pcw_east", label: "centre-west platform east ramp",
      linked: "platform_center_west", measureKey: "platforms",
      centre: [880, 470], widthNormalized: 55, artEvidence: "rim gap on the east rim facing the centre street" },
    { regionId: "ramp_pne_west", label: "north-east platform west ramp",
      linked: "platform_north_east", measureKey: "platforms",
      centre: [720, 280], widthNormalized: 55, artEvidence: "rim gap on the west rim" },
    { regionId: "ramp_pnw_se", label: "northwest platform SE ramp",
      linked: "platform_northwest", measureKey: "platforms",
      centre: [260, 300], widthNormalized: 55, artEvidence: "rim gap on the southeast rim" },
    { regionId: "ramp_pse_west", label: "south-east platform west ramp",
      linked: "platform_south_east", measureKey: "platforms",
      centre: [740, 780], widthNormalized: 55, artEvidence: "rim gap on the west rim" },
    { regionId: "ramp_psc_north", label: "south-centre platform north ramp",
      linked: "platform_south_center", measureKey: "platforms",
      centre: [500, 620], widthNormalized: 55, artEvidence: "rim gap on the north rim" },
    { regionId: "ramp_psw_ne", label: "southwest platform NE ramp",
      linked: "platform_southwest", measureKey: "platforms",
      centre: [260, 660], widthNormalized: 55, artEvidence: "rim gap on the northeast rim" },
    { regionId: "ramp_pce_east", label: "centre pod E ramp",
      linked: "platform_center_pod_e", measureKey: "platforms",
      centre: [560, 520], widthNormalized: 45, artEvidence: "rim gap" },
    { regionId: "ramp_pcw_west", label: "centre pod W ramp",
      linked: "platform_center_pod_w", measureKey: "platforms",
      centre: [440, 520], widthNormalized: 45, artEvidence: "rim gap" },
    { regionId: "ramp_pne_east", label: "north pod E ramp",
      linked: "platform_north_pod_e", measureKey: "platforms",
      centre: [560, 280], widthNormalized: 45, artEvidence: "rim gap" },
    { regionId: "ramp_pnw_west", label: "north pod W ramp",
      linked: "platform_north_pod_w", measureKey: "platforms",
      centre: [440, 280], widthNormalized: 45, artEvidence: "rim gap" },
    { regionId: "ramp_ps_north", label: "south pod north ramp",
      linked: "platform_south_pod", measureKey: "platforms",
      centre: [440, 760], widthNormalized: 45, artEvidence: "rim gap" },
    { regionId: "ramp_pcep_west", label: "centre-east pod west ramp",
      linked: "platform_center_east_pod", measureKey: "platforms",
      centre: [670, 590], widthNormalized: 45, artEvidence: "rim gap" },
  ],
  rampClearanceNorm: 50,
  ambiguities: [
    "蓝色街灯网为地面装饰(visual_only):整城地面为一体亮蓝组件,设为规则类会错误覆盖全城;暗蓝街面为普通地面不设区。",
    "两座纪念碑以蓝光本体为碑体范围(±16 容差);碑周深色基座并入碑体。",
    "台上绿植为暗色小块,低于测量下限,显式排除并记录;白缘细窄处容差 ±16。",
  ],
};
export default SPEC;
