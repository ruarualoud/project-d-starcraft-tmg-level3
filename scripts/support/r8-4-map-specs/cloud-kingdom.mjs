// R8-4 map spec: Cloud Kingdom (SC2 sky islands, Standard 54x36).
//
// Reviewed 2026-09-24 (transect + region statistics + full-resolution crops).
// The whole map is floating islands over cloud basins: there is NO walkable
// low ground, so this map is authored FLAT — island tops and the
// orange-rimmed bridge decks are one open-ground surface (unmarked), the
// lavender clouds are impassable void (block movement, not sight), and the
// dark navy crystal clusters plus the two framed temple monuments are
// impassable structures (block movement and sight).
// Cloud predicate: lavender (h 222-252, s >= 0.24, b-r >= 18) plus a bright
// clause (b-r >= 40, v >= 0.5) for white-lavender billows; grey stone sits
// at b-r ~ 7-14 / s ~ 0.1. Crystal predicate: dark navy (v <= 0.34,
// s >= 0.14) minus flat dark bridge decks (v >= 0.28 and s <= 0.20) minus
// cloud pixels — deck vs cluster samples verified.
// The two temples' glowing slatted interiors leak into the cloud mask
// (bright blue glow between slats): cloud comps #5/#9/#11/#18 touch the
// temple footprints, so they are excluded and the exterior mist is
// re-authored by hand rings that avoid the temple bodies; crystal comps
// #10/#11 sit on the temple frames and are covered by the hand temples.
export const SPEC = {
  seedId: "sc2_cloud_kingdom_v1",
  displayName: "Cloud Kingdom",
  gameEra: "starcraft_2",
  art: {
    assetPath: "/assets/client/battlefield/maps/starcraft-2/cloud-kingdom-display-v1.png",
    pixelSize: { width: 1536, height: 1024 },
    origin: "top_left", generatedOriginal: true,
    sha256: "7e34f5c07b93ba70ac9aa1953c56a7da942726a0b8c71c1d470d010b0e8c0581",
  },
  battlefield: { widthInches: 54, heightInches: 36, origin: "bottom_left" },
  measures: {
    clouds: {
      text: "(h in [222,252] and s >= 0.24 and b-r >= 18) or (b-r >= 40 and v >= 0.5) (lavender cloud incl. bright billows)",
      fn: ({ h, s, v }, r, g, b) => (h >= 222 && h <= 252 && s >= 0.24 && b - r >= 18)
        || (b - r >= 40 && v >= 0.5),
      pick: [0, 1, 2, 3, 4, 6, 7, 8, 10, 13, 14],
      names: ["cloud_east_system", "cloud_west_system", "cloud_south_center",
        "cloud_north_center", "cloud_northwest_corner", "cloud_centre_west_inlet",
        "cloud_centre_south_inlet", "cloud_temple_east_inlet",
        "cloud_mid_west_inlet", "cloud_mid_east_inlet",
        "cloud_east_inlet"] },
    crystals: {
      text: "v <= 0.34 and h in [215,260] and s >= 0.14 and not (v >= 0.28 and s <= 0.20) and not cloud (dark navy crystal, bridge decks excluded)",
      fn: ({ h, s, v }, r, g, b) => v <= 0.34 && h >= 215 && h <= 260 && s >= 0.14
        && !(v >= 0.28 && s <= 0.20)
        && !((h >= 222 && h <= 252 && s >= 0.24 && b - r >= 18) || (b - r >= 40 && v >= 0.5)),
      pick: [0, 2, 3, 4, 5, 6, 7, 8, 12, 13, 14, 19],
      names: ["crystal_bl_rim", "crystal_centre_west",
        "crystal_east_south_gate", "crystal_ne_platform_rim",
        "crystal_centre_west_2", "crystal_south_gate", "crystal_south_gate_2",
        "crystal_northeast_gate", "crystal_north_mid", "crystal_east_gate_2",
        "crystal_north_inlet", "crystal_centre_2"] },
  },
  regions: [
    { kind: "measured", measureKey: "clouds", semanticClass: "impassable_void",
      rulesSemantics: "blocks_movement_and_placement",
      reviewNote: "云盆=不可通行空域;挡移动不挡视线。" },
    { kind: "measured", measureKey: "crystals",
      only: ["crystal_bl_rim", "crystal_centre_west"],
      semanticClass: "impassable_structure",
      rulesSemantics: "blocks_movement_and_placement",
      dilateNorm: 8,
      reviewNote: "深蓝晶岩簇=结构障碍;dilation 按离线复刻栅格化逐簇选定(见 spec 注)。" },
    { kind: "measured", measureKey: "crystals",
      only: ["crystal_east_south_gate", "crystal_ne_platform_rim",
        "crystal_centre_west_2", "crystal_south_gate_2",
        "crystal_north_inlet", "crystal_centre_2"],
      semanticClass: "impassable_structure",
      rulesSemantics: "blocks_movement_and_placement",
      dilateNorm: 6,
      reviewNote: "深蓝晶岩簇=结构障碍;dilation 按离线复刻栅格化逐簇选定。" },
    { kind: "measured", measureKey: "crystals",
      only: ["crystal_northeast_gate", "crystal_north_mid"],
      semanticClass: "impassable_structure",
      rulesSemantics: "blocks_movement_and_placement",
      dilateNorm: 10,
      reviewNote: "深蓝晶岩簇=结构障碍;dilation 按离线复刻栅格化逐簇选定。" },
    { kind: "measured", measureKey: "crystals",
      only: ["crystal_south_gate", "crystal_east_gate_2"],
      semanticClass: "impassable_structure",
      rulesSemantics: "blocks_movement_and_placement",
      dilateNorm: 12,
      reviewNote: "深蓝晶岩簇=结构障碍;细长簇需 d12 才落入覆盖区间,模拟确认不触云环。" },
    { kind: "hand", regionId: "temple_southwest", label: "southwest framed temple",
      semanticClass: "impassable_structure",
      rulesSemantics: "blocks_movement_and_placement",
      rings: [[[312, 307], [404, 316], [412, 268], [398, 211], [320, 203],
        [306, 259]]],
      artEvidence: "dark framed temple platform with glowing slatted interior; frame corners read on full-resolution crop orig (420-680,670-870)",
      reviewNote: "实心庙台=结构;六边形沿旋转框架走向,避开基座雾。" },
    { kind: "hand", regionId: "temple_northeast", label: "northeast framed temple",
      semanticClass: "impassable_structure",
      rulesSemantics: "blocks_movement_and_placement",
      rings: [[[568, 669], [651, 669], [651, 777], [568, 777]]],
      artEvidence: "dark framed temple platform on the centre-north island; full-resolution crops orig (860-1030,220-360) and (920-1120,290-420) — the eastern bridge passes clear of the temple body",
      reviewNote: "实心庙台=结构;东缘收至桥西侧,不切桥面。" },
    { kind: "hand", regionId: "temple_sw_base_mist",
      label: "temple southwest base mist",
      semanticClass: "impassable_void",
      rulesSemantics: "blocks_movement_and_placement",
      rings: [[[277, 162], [433, 162], [433, 232], [412, 232], [412, 200],
        [277, 200]]],
      artEvidence: "exterior luminous mist at the SW temple base (cloud comps #9/#18 exterior portion), full-resolution crop orig (420-680,670-870)",
      reviewNote: "庙台基座外侧雾=L 形手绘;庙体内部漏判辉光归入庙台结构。" },
    { kind: "hand", regionId: "temple_nw_mist",
      label: "temple northwest mist pocket",
      semanticClass: "impassable_void",
      rulesSemantics: "blocks_movement_and_placement",
      rings: [[[280, 311], [326, 311], [326, 333], [280, 333]]],
      artEvidence: "mist pocket above the SW temple's NW corner (cloud comp #11 exterior portion)",
      reviewNote: "庙台西北角外侧雾。" },
    { kind: "hand", regionId: "temple_ne_base_mist",
      label: "temple northeast base mist",
      semanticClass: "impassable_void",
      rulesSemantics: "blocks_movement_and_placement",
      rings: [[[505, 624], [661, 624], [661, 666], [568, 666], [568, 761],
        [505, 761]]],
      artEvidence: "exterior luminous mist west and south of the NE temple (cloud comp #5 exterior portion), full-resolution crops orig (860-1120,220-420)",
      reviewNote: "NE 庙台西/南侧雾=L 形手绘。" },
  ],
  ramps: [],
  ambiguities: [
    "全图无可行走低地,按单层地面建模:岛面+桥面同为开阔地面,云为不可通行空域;若官方裁定岛间桥属高台连接,仅类别与坡道语义变化。",
    "庙台辉光内部与外部雾在云谓词下连体(comp #5/#9/#11/#18 排除),外侧雾手绘回收,交界 ±16 容差;若庙台实为可通行门廊,应改 ground——全分辨率复核判为实心。",
    "云盆高亮白色浪尖(低饱和 b-r≈10)与灰色台面像素不可分,低于阈值未标;桥端少量亚格白囊与细薄边条(cloud comp #12/#15-#23,覆盖栅格超 1.75 下限)显式排除;除西侧缘 0.9in 边条外均被空域或图缘包围,记录在案。",
    "云层中深色浮塔(饱和蓝紫)被云谓词吞并为 void;图缘装饰件,视线语义差异记录在案;crystal comp #17/#18(边缘塔碎片)同因排除。",
    "大平台缘灰色岩墙(低饱和)与台面同色不可分,按视觉缘处理不挡视线;晶岩簇实体部分已标为结构;crystal comp #1/#9/#15(东侧/东南缘晶簇)实测环与云环在 DP 简化下交错,任何 dilation 均越界,显式排除——其落点紧贴云缘,移动阻断语义已由空域承担,仅视线差记录在案;comp #16(中心细条,13 格)满足覆盖需 d14 胶囊、超视觉体量,同因排除。",
  ],
};
export default SPEC;
