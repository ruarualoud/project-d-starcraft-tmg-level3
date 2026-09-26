// R8-4 map spec: Python (BW night jungle, Standard 54x36).
//
// Reviewed 2026-09-24. Palette is dark and compressed; sampled: navy water
// h 190-235 s>=0.28; dark jungle h 105-165 s>=0.13 v<0.22; grey rock
// s<0.13 v>=0.20. Structure review (crop orig(1050-1470,100-430)): rimmed
// green masses have a grey cobble apron and a white rocky cliff band with
// shadow — they are elevated jungle plateaus; the central jungle mass is
// open ground with a cobble ridge network inside.
export const SPEC = {
  seedId: "sc1_python_1_3_v1",
  displayName: "Python",
  gameEra: "brood_war",
  art: {
    assetPath: "/assets/client/battlefield/maps/brood-war/python-display-v2.png",
    pixelSize: { width: 1536, height: 1024 },
    origin: "top_left", generatedOriginal: true,
    sha256: "393cb777e75e0bf30578f193709ac9c496d8a0bba1acb4d3cc031d239411251c",
  },
  battlefield: { widthInches: 54, heightInches: 36, origin: "bottom_left" },
  measures: {
    water: {
      text: "h in [190,235] and s >= 0.28 and v < 0.42 (navy water)",
      fn: ({ h, s, v }) => h >= 190 && h <= 235 && s >= 0.28 && v < 0.42,
      pick: [0, 1, 2, 3, 4, 5],
      names: ["water_northeast", "water_southwest", "water_south_center",
        "water_northwest", "water_east_mid", "water_west_mid"] },
    jungle: {
      text: "h in [105,165] and s >= 0.13 and v < 0.22 (dark jungle)",
      fn: ({ h, s, v }) => h >= 105 && h <= 165 && s >= 0.13 && v < 0.22,
      pick: [0, 1, 2, 3, 4, 5, 6],
      names: ["central_jungle", "plateau_northwest_jungle", "plateau_southeast_jungle",
        "plateau_east_jungle", "plateau_west_jungle", "plateau_north_jungle",
        "plateau_south_jungle"] },
    rock: {
      text: "s < 0.13 and v >= 0.20 (grey cobble ridges)",
      fn: ({ s, v }) => s < 0.13 && v >= 0.20,
      pick: [0],
      names: ["central_ridge_network"] },
  },
  regions: [
    { kind: "measured", measureKey: "water", semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      reviewNote: "六处海军蓝水体,含已测岛屿孔洞。" },
    // Rimmed jungle masses = elevated plateaus (their own measured jungle
    // ring is the standable top; cliffs run the rim minus ramp gaps).
    { kind: "measured", measureKey: "jungle", namePrefix: "",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      names: null,
      only: ["plateau_northwest_jungle", "plateau_southeast_jungle",
        "plateau_east_jungle", "plateau_west_jungle", "plateau_north_jungle",
        "plateau_south_jungle"],
      reviewNote: "岩缘丛林台地=可站高台;灰裙边与白岩缘为崖,缺口为坡道。" },
    { kind: "measured", measureKey: "jungle", semanticClass: "grass_sight",
      rulesSemantics: "breaks_sight_does_not_block_movement",
      only: ["central_jungle"],
      reviewNote: "中央开放丛林:断视线不挡移动;孔洞为实测空窗(含中央开阔心)。" },
    { kind: "measured", measureKey: "rock", semanticClass: "ordinary_cover",
      rulesSemantics: "passable_light_cover",
      reviewNote: "中央卵石带按可通行岩石地面处理(其走向为穿越性碎石带而非连续岩壁,叠加图复核);若复核认定为岩壁,需按孔洞包含升级为 impassable_structure——备择已记录。" },
  ],
  carveHolesInto: [
    // Marker-5 (centre 27,18in) sits on the cobble band, not on vegetation
    // (crop orig (680-900,420-620)): carve the exact marker cell out of the
    // central jungle so its support is unambiguous (ridge band only).
    { regionId: "central_jungle",
      holes: [[[490, 490], [510, 490], [510, 510], [490, 510]]] },
  ],
  ramps: [
    { regionId: "ramp_plateau_nw", label: "NW jungle plateau ramp",
      linked: "plateau_northwest_jungle", measureKey: "jungle",
      centre: [190, 760], widthNormalized: 55,
      artEvidence: "rim gap on the plateau's southeast face (cobble apron), reviewed from the full view" },
    { regionId: "ramp_plateau_se", label: "SE jungle plateau ramp",
      linked: "plateau_southeast_jungle", measureKey: "jungle",
      centre: [790, 140], widthNormalized: 55,
      artEvidence: "rim gap on the west face" },
    { regionId: "ramp_plateau_e", label: "E jungle plateau ramp",
      linked: "plateau_east_jungle", measureKey: "jungle",
      centre: [790, 650], widthNormalized: 55,
      artEvidence: "rim gap on the west face" },
    { regionId: "ramp_plateau_w", label: "W jungle plateau ramp",
      linked: "plateau_west_jungle", measureKey: "jungle",
      centre: [210, 340], widthNormalized: 55,
      artEvidence: "rim gap on the east face" },
    { regionId: "ramp_plateau_n", label: "N jungle plateau ramp",
      linked: "plateau_north_jungle", measureKey: "jungle",
      centre: [570, 820], widthNormalized: 55,
      artEvidence: "rim gap on the south face" },
    { regionId: "ramp_plateau_s", label: "S jungle plateau ramp",
      linked: "plateau_south_jungle", measureKey: "jungle",
      centre: [400, 150], widthNormalized: 55,
      artEvidence: "rim gap on the north face" },
  ],
  rampClearanceNorm: 50,
  ambiguities: [
    "岩缘丛林台地的高程判读依据:灰裙边+白岩缘+阴影(crop orig(1050-1470,100-430));若实为平丛林装饰,六台应整体降级为 grass_sight——已按可站高台建模并记录备择。",
    "中央卵石带的语义判定:无连续岩壁阴影(走向为穿越性碎石带),按 ordinary_cover;若复核改判岩壁,需升级结构并处理与丛林环的包含关系(实测:其 55 顶点中 34 已在丛林实测大孔洞内)。",
    "暗夜色板压缩:水域色相(h190-235)与暗岩区分度有限,水边界容差 ±16;矿蓝点不在谓词内。",
  ],
};
export default SPEC;
