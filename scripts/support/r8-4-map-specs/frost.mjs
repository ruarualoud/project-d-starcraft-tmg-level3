// R8-4 map spec: Frost LE (SC2 snow ridges, Grand Offensive 72x36, art 1774x887).
//
// Reviewed 2026-09-25 (samples + full-resolution crops). The map is modelled
// FLAT: lanes of snow/ice/road are ground; dark rock+shrub ridges and the
// rounded border snowbank mounds (continuous rims, no gates — verified on
// full-resolution crops of the TR and BL mounds) are one impassable mass;
// the X-shaped cracked-ice bands with orange glow crossing the centre road,
// plus the two side frozen lakes, are hazard = impassable water. The centre
// road's dark pavement partially matches the ridge predicate, so the ridge
// grid is cut at the road corridor (x 468-540 norm) before closing.
export const SPEC = {
  seedId: "sc2_frost_le_v1",
  displayName: "Frost LE",
  gameEra: "starcraft_2",
  art: {
    assetPath: "/assets/client/battlefield/maps/starcraft-2/frost-display-v1.png",
    pixelSize: { width: 1774, height: 887 },
    origin: "top_left", generatedOriginal: true,
    sha256: "1014c392ae1ee6196bcf987b593918af594f61ca232dd829a93513aed79817e2",
  },
  battlefield: { widthInches: 72, heightInches: 36, origin: "bottom_left" },
  measures: {
    mass: {
      text: "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
      fn: ({ h, s, v }, r, g, b, x, y, t) =>
        ((h >= 60 && h <= 120) || (h >= 180 && h <= 240)) && v <= 0.5 && s <= 0.45 && t >= 15,
      cleanPasses: 1, cutBands: [{ axis: "x", min: 468, max: 540 }],
      closingPasses: 2, minCells: 40,
      pick: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
        18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 31],
      names: ["mass_west_centre", "mass_centre_west_2", "mass_northwest",
        "mass_north_mid_east", "mass_west_south", "mass_west_edge",
        "mass_east_centre", "mass_southeast_mid", "mass_west_centre_2",
        "mass_road_west_mid", "mass_northwest_2", "mass_east_edge_south",
        "mass_northeast_mid", "mass_road_west_south", "mass_east_north",
        "mass_east_centre_2", "mass_southwest_2", "mass_west_south_2",
        "mass_road_east_north", "mass_road_east_mid", "mass_west_edge_mid",
        "mass_northeast_2", "mass_east_centre_3", "mass_east_north_2",
        "mass_road_east_south", "mass_west_south_3", "mass_centre_west_3",
        "mass_southeast_2", "mass_east_north_3", "mass_road_east_south_2"] },
  },
  regions: [
    { kind: "measured", measureKey: "mass", semanticClass: "impassable_structure",
      rulesSemantics: "blocks_movement_and_placement",
      reviewNote: "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。" },
    { kind: "hand", regionId: "ice_road_north", label: "centre road north cracked ice",
      semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      rings: [[[478, 685], [530, 685], [530, 875], [478, 875]]],
      artEvidence: "pale ice with orange cracks spanning the centre road, full view + centre crop orig (745-1025,490-710)",
      reviewNote: "裂纹冰带=危害(同水域:挡移动不挡视线)。" },
    { kind: "hand", regionId: "ice_road_mid_north", label: "centre road mid-north cracked ice",
      semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      rings: [[[472, 435], [528, 435], [528, 565], [472, 565]]],
      artEvidence: "X-shaped cracked ice band across the road",
      reviewNote: "裂纹冰带=危害。" },
    { kind: "hand", regionId: "ice_road_mid_south", label: "centre road mid-south cracked ice",
      semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      rings: [[[472, 155], [528, 155], [528, 265], [472, 265]]],
      artEvidence: "X-shaped cracked ice band across the road",
      reviewNote: "裂纹冰带=危害。" },
    { kind: "hand", regionId: "ice_road_south", label: "centre road south cracked ice",
      semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      rings: [[[478, 60], [530, 60], [530, 120], [478, 120]]],
      artEvidence: "cracked ice band across the road near the south pad",
      reviewNote: "裂纹冰带=危害。" },
  ],
  ramps: [],
  ambiguities: [
    "全图按单层地面建模:连通性复核发现雪丘顶并入岩体会封死西南部署口袋(前沿=0、去冰带仍封死),逐段复核后判定**丘顶为可走缓坡地面、仅深色岩脊+灌木带不可通行**(rim 有缺口);该读法同时消解 p2 部署锚点落丘顶的绑定冲突。",
    "中央路 4 条裂纹冰带按危害(挡移动不挡视线)手绘;若为可通行冰面,中央路连通会显著变化——叠加图复核点。",
    "蓝色晶矿簇/桔色警示灯为装饰,不设区域;小岩件(comp#29/#30/#31/#33,覆盖率 1.79-2.14 超界)显式排除并记录。",
  ],
};
export default SPEC;
