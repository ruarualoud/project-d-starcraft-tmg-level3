// R8-4 map spec: Tau Cross (BW twilight ice, Standard 54x36).
//
// Reviewed 2026-09-24. Palette is nearly monochrome navy (h 195-240
// everywhere); discriminators are VALUE + TEXTURE: river water is mid-texture
// (t 14-27), raised dark platforms are the SMOOTH dark masses (t < 14),
// ground is dithered (t > 27). Crops reviewed: top bridge orig(720-830,90-180),
// X-centre junction orig(600-960,430-630) (two wooden bridges + centre pool).
// Bridges are wooden and walkable: carved as holes in the water regions.
export const SPEC = {
  seedId: "sc1_tau_cross_1_1_v1",
  displayName: "Tau Cross",
  gameEra: "brood_war",
  art: {
    assetPath: "/assets/client/battlefield/maps/brood-war/tau-cross-display-v2.png",
    pixelSize: { width: 1536, height: 1024 },
    origin: "top_left", generatedOriginal: true,
    sha256: "b217531eb7efca77ffa746b9f20f7dfb96deed21e736950eeeb561c6f413628e",
  },
  battlefield: { widthInches: 54, heightInches: 36, origin: "bottom_left" },
  measures: {
    water: {
      text: "h in [195,240] and s >= 0.2 and v < 0.33 and texture in [14,27) (river water)",
      fn: ({ h, s, v }, r, g, b, x, y, t) => h >= 195 && h <= 240
        && s >= 0.2 && v < 0.33 && t >= 14 && t < 27,
      pick: [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11],
      names: ["river_south_arm", "river_west_south", "river_center_west",
        "river_west_mid", "river_west_north", "river_center_east",
        "river_far_west", "river_center_south", "river_east_mid",
        "river_center_west_2", "river_north_arm"] },
    platforms: {
      text: "h in [195,240] and s >= 0.2 and v < 0.33 and texture < 14 (smooth dark platforms)",
      fn: ({ h, s, v }, r, g, b, x, y, t) => h >= 195 && h <= 240
        && s >= 0.2 && v < 0.33 && t < 14,
      pick: [0, 1, 2, 3, 4],
      names: ["plateau_northeast", "plateau_northwest", "plateau_south_center",
        "plateau_east_center", "plateau_west_center"] },
  },
  regions: [
    { kind: "measured", measureKey: "water", semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      reviewNote: "X 形河系按实测纹理带逐段收录;木桥渡口为可通行。" },
    { kind: "measured", measureKey: "platforms",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      reviewNote: "平滑暗色台地=高台(白岩缘为崖),缺口为坡道。" },
    // Centre junction pool (texture differs from the river band; measured
    // by crop review, hand polygon) with the two centre bridges carved.
    { kind: "hand", regionId: "river_center_pool", label: "X-junction centre pool",
      semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      rings: [[[488, 545], [536, 545], [548, 502], [534, 470], [497, 466],
        [474, 480], [480, 514]]],
      artEvidence: "X-centre junction pool with two wooden bridges, crop orig(600-960,430-630); bridges carved as walkable holes",
      reviewNote: "池体西/东缘即两座木桥的中心线——桥体在池外(可通行,无需孔洞);南缘内收至暗台北界外;中央浮冰为水饰(visual,不单独设区)。" },
  ],
  ramps: [
    { regionId: "ramp_ne_south", label: "NE plateau south ramp",
      linked: "plateau_northeast", measureKey: "platforms",
      centre: [860, 715], widthNormalized: 55,
      artEvidence: "rim gap on the southwest face, reviewed from the full view" },
    { regionId: "ramp_nw_south", label: "NW plateau south ramp",
      linked: "plateau_northwest", measureKey: "platforms",
      centre: [130, 715], widthNormalized: 55,
      artEvidence: "rim gap on the south face" },
    { regionId: "ramp_sc_north", label: "south-centre plateau north ramp",
      linked: "plateau_south_center", measureKey: "platforms",
      centre: [460, 455], widthNormalized: 55,
      artEvidence: "rim gap on the north face" },
    { regionId: "ramp_ec_west", label: "east-centre plateau west ramp",
      linked: "plateau_east_center", measureKey: "platforms",
      centre: [830, 560], widthNormalized: 55,
      artEvidence: "rim gap on the west face" },
    { regionId: "ramp_wc_east", label: "west-centre plateau east ramp",
      linked: "plateau_west_center", measureKey: "platforms",
      centre: [340, 810], widthNormalized: 55,
      artEvidence: "rim gap on the east face" },
  ],
  rampClearanceNorm: 50,
  ambiguities: [
    "近单色夜蓝画板:水域用纹理带(14-27)与平滑暗台(<14)分离,软渐变处容差 ±16;零散平滑暗冰斑(无岩缘)为平冰面,不设区域。",
    "河系北臂顶段与 X 中心纹理偏离主带,北臂按实测段收录,中心交汇池按裁剪复核手绘;桥孔坐标 ±10 容差。",
    "桥下窄连水道宽 10-20px,低于 200 格多数票分辨率,未收录——恰好与木桥渡口重合,功能上渡口保持可通行(实测 comp 边界与裁剪复核 orig(315-455,640-700)/(1095-1235,645-705) 佐证);该分辨率限制如实记录。",
    "中央大浮冰与各处小浮冰均为水饰(visual_only);亮蓝晶点为地面装饰。",
    "远东河片(comp #9, norm x952-997 y597-757)与东中暗台东缘量化叠合且面积小,显式排除并记录;其水面身份由相邻河段承载。",
    "若平滑暗台实为平地装饰,五台应整体降级——按白岩缘+阴影判为高台并记录备择。",
  ],
};
export default SPEC;
