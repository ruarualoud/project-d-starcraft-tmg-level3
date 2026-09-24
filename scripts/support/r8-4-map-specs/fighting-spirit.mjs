// R8-4 map spec: Fighting Spirit (BW jungle, Standard 54x36).
//
// Reviewed 2026-09-24 against the full-resolution art. Palette sampled:
// swamp water h~145-150 s~0.25-0.32 v~0.23-0.29; jungle tree bands
// h 77-80 s>=0.45 v<=0.30; rock rims/mounds h 35-55 v>=0.42; plateau tops
// share the ground grass palette, so the four corner plateaus are
// HAND-AUTHORED along the measured rocky rim's inner edge (crops:
// TL orig(0-460,0-300), TR orig(1076-1536,0-300), BL orig(0-460,724-1024),
// BR orig(1076-1536,724-1024)); central X-arches hand-generated (moss-dark
// stone, pixel-indistinguishable from jungle shadow).

function xRing(cx, cy, halfLength, halfWidth) {
  // X-shaped ruin outline as a SIMPLE 12-gon: in the (u,v) frame rotated
  // 45deg (u along the (1,1) bar, v along the (1,-1) bar) the X union
  // {|u|<=L,|v|<=w} ∪ {|v|<=L,|u|<=w} has the outline below.
  const L = halfLength; const w = halfWidth;
  const r = Math.SQRT1_2;
  const uv = [
    [L, -w], [L, w], [w, w], [w, L], [-w, L], [-w, w],
    [-L, w], [-L, -w], [-w, -w], [-w, -L], [w, -L], [w, -w],
  ];
  return uv.map(([u, v]) => [
    Math.round(cx + (u + v) * r),
    Math.round(cy + (u - v) * r),
  ]);
}

export const SPEC = {
  seedId: "sc1_fighting_spirit_1_4_v1",
  displayName: "Fighting Spirit",
  gameEra: "brood_war",
  art: {
    assetPath: "/assets/client/battlefield/maps/brood-war/fighting-spirit-display-v2.png",
    pixelSize: { width: 1536, height: 1024 },
    origin: "top_left", generatedOriginal: true,
    sha256: "38fd952f2e854c12780f0e065ca383d9c248c3a87854700125a550f4c94fc6b2",
  },
  battlefield: { widthInches: 54, heightInches: 36, origin: "bottom_left" },
  measures: {
    water: {
      text: "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
      fn: ({ h, s, v }) => h >= 130 && h <= 178 && s >= 0.18 && v < 0.42,
      pick: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15],
      names: ["river_north_center", "river_west_mid", "river_east_mid",
        "river_center_east", "river_west_south", "river_center_north",
        "river_south_center", "river_southwest", "river_east_south",
        "river_center_south", "river_west_center",
        "river_west_north", "river_northwest_2", "river_south_center_2",
        "river_southwest_3"] },
    jungle: {
      text: "h in [70,100] and s >= 0.45 and v <= 0.30 (dark jungle tree bands)",
      fn: ({ h, s, v }) => h >= 70 && h <= 100 && s >= 0.45 && v <= 0.30,
      pick: [], names: [] },
    rock: {
      text: "h in [35,55] and s in [0.2,0.5] and v >= 0.42 (rock outcrops)",
      fn: ({ h, s, v }) => h >= 35 && h <= 55 && s >= 0.2 && s <= 0.5 && v >= 0.42,
      pick: [0, 1, 2, 3],
      names: ["outcrop_west_center", "outcrop_west_south",
        "outcrop_west_north", "outcrop_east_center"] },
  },
  regions: [
    { kind: "measured", measureKey: "water", semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      reviewNote: "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。" },

    { kind: "measured", measureKey: "rock", semanticClass: "ordinary_cover",
      rulesSemantics: "passable_light_cover", dilateNorm: 8,
      reviewNote: "高台脚下的碎石原,可通行轻掩体,按 ±16 容差外扩 8 归一化单位至覆盖栅格可靠尺寸;无整块巨石结构(中央石拱门单列)。" },
    // ── Four corner plateaus (hand, along the measured rim's inner edge) ──
    { kind: "hand", regionId: "plateau_northwest", label: "Northwest main plateau",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      rings: [[[0, 1000], [245, 1000], [272, 960], [258, 918], [272, 858],
        [265, 798], [262, 758], [248, 738], [198, 726], [148, 742],
        [98, 738], [48, 733], [0, 728]]],
      artEvidence: "TL corner rim inner edge, crop orig(0-460,0-300); rim rock band visible with south/east shadow; ramp gap at orig(260-340,275-315)",
      reviewNote: "台面与低地草色同簇,按岩缘内沿手绘,容差 ±16 归一化单位。" },
    { kind: "hand", regionId: "plateau_northeast", label: "Northeast main plateau",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      rings: [[[752, 1000], [1000, 1000], [1000, 730], [955, 742], [905, 735],
        [858, 748], [810, 762], [758, 745], [745, 795], [762, 855],
        [740, 920], [762, 965], [745, 1000]]],
      artEvidence: "TR corner rim inner edge, crop orig(1076-1536,0-300); ramp gap on the west face at orig(1106-1156,120-160)",
      reviewNote: "同 NW 台,按岩缘内沿手绘。" },
    { kind: "hand", regionId: "plateau_southwest", label: "Southwest main plateau",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      rings: [[[0, 272], [48, 265], [98, 262], [148, 258], [198, 272],
        [228, 242], [258, 210], [245, 165], [215, 130], [160, 105],
        [95, 92], [40, 80], [0, 68]]],
      artEvidence: "BL corner rim inner edge, crop orig(0-460,724-1024); east-face ramp notch at orig(340-390,784-834)",
      reviewNote: "同 NW 台,按岩缘内沿手绘。" },
    { kind: "hand", regionId: "plateau_southeast", label: "Southeast main plateau",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      rings: [[[762, 255], [812, 268], [852, 255], [905, 262], [955, 258],
        [1000, 268], [1000, 28], [955, 20], [905, 26], [852, 18],
        [812, 30], [788, 58], [765, 102], [748, 152], [762, 202],
        [748, 235]]],
      artEvidence: "BR corner mass, crop orig(1076-1536,724-1024); north-face ramp notch at orig(1306-1356,749-779)",
      reviewNote: "东南角主台;西/北岩缘内沿手绘,东缘贴图边。" },
    // ── Rim cliffs (hand polylines along each plateau's rim) ──
    { kind: "handPolyline", regionId: "plateau_northwest_rim",
      label: "NW plateau rim cliff", linkedRegionId: "plateau_northwest",
      path: [[0, 728], [48, 733], [98, 738], [148, 742], [198, 726],
        [248, 738], [262, 758], [265, 798], [272, 858], [258, 918],
        [272, 960]],
      artEvidence: "rim rock band on the TL plateau's south and east faces; break at the south ramp" },
    { kind: "handPolyline", regionId: "plateau_northeast_rim",
      label: "NE plateau rim cliff", linkedRegionId: "plateau_northeast",
      path: [[745, 795], [758, 745], [810, 762], [858, 748], [905, 735],
        [955, 742], [1000, 730]],
      artEvidence: "TR plateau south/west rim; break at the west-face ramp" },
    { kind: "handPolyline", regionId: "plateau_southwest_rim",
      label: "SW plateau rim cliff", linkedRegionId: "plateau_southwest",
      path: [[0, 272], [48, 265], [98, 262], [148, 258], [198, 272],
        [228, 242], [258, 210]],
      artEvidence: "BL plateau north/east rim; break at the east-face ramp" },
    { kind: "handPolyline", regionId: "plateau_southeast_rim_north",
      label: "SE plateau north rim cliff", linkedRegionId: "plateau_southeast",
      path: [[788, 305], [812, 268], [852, 255], [905, 262], [955, 258],
        [1000, 268]],
      artEvidence: "BR plateau north rim; break at the north-face ramp" },
    { kind: "handPolyline", regionId: "plateau_southeast_rim_west",
      label: "SE plateau west rim cliff", linkedRegionId: "plateau_southeast",
      path: [[762, 255], [748, 235], [762, 202], [748, 152], [765, 102],
        [788, 58], [812, 30]],
      artEvidence: "BR plateau's west rim facing the centre" },
    // ── Central ruins: two X-shaped stone arches + foliage mound ──
    { kind: "hand", regionId: "ruin_x_west", label: "West X-arch ruin",
      semanticClass: "impassable_structure",
      rulesSemantics: "blocks_movement_and_placement",
      rings: [xRing(443, 501, 62, 10)],
      artEvidence: "west X-shaped stone arch, crop orig(560-980,330-690); moss-dark stone, pixel-indistinguishable from jungle shadow",
      reviewNote: "按 X 形外沿生成的 16 点简单环;不遮挡中心土台。" },
    { kind: "hand", regionId: "ruin_x_east", label: "East X-arch ruin",
      semanticClass: "impassable_structure",
      rulesSemantics: "blocks_movement_and_placement",
      rings: [xRing(573, 501, 62, 10)],
      artEvidence: "east X-shaped stone arch, same crop" },
    { kind: "hand", regionId: "central_foliage_mound", label: "Central foliage mound",
      semanticClass: "grass_sight",
      rulesSemantics: "breaks_sight_does_not_block_movement",
      rings: [[[380, 600], [500, 625], [620, 600], [650, 500], [620, 400],
        [500, 375], [380, 400], [355, 500]],
        xRing(443, 501, 68, 14), xRing(573, 501, 68, 14)],
      artEvidence: "dense dark foliage disc with stone statues at the map centre, crop orig(560-980,330-690)",
      reviewNote: "雕像为装饰点,不单列;整盘按草丛断视线处理。" },
  ],
  ramps: [
    { regionId: "ramp_nw_south", label: "NW plateau south ramp",
      linked: "plateau_northwest", path: [[195, 688], [195, 728]],
      widthNormalized: 50,
      artEvidence: "dirt slope break in the south rim band, orig(260-340,275-315)" },
    { regionId: "ramp_ne_west", label: "NE plateau west ramp",
      linked: "plateau_northeast", path: [[714, 863], [758, 863]],
      widthNormalized: 50,
      artEvidence: "rim gap on the west face, orig(1106-1156,120-160)" },
    { regionId: "ramp_sw_east", label: "SW plateau east ramp",
      linked: "plateau_southwest", path: [[237, 188], [237, 232]],
      widthNormalized: 50,
      artEvidence: "east-face ramp notch, orig(340-390,784-834)" },
    { regionId: "ramp_se_north", label: "SE plateau north ramp",
      linked: "plateau_southeast", path: [[866, 232], [866, 276]],
      widthNormalized: 50,
      artEvidence: "north-face ramp notch, orig(1306-1356,749-779)" },
  ],
  ambiguities: [
    "四角高台台面与低地草色同簇,台缘按岩缘内沿手绘(±16 容差);若日后有更高分辨率描边证据,只修轮廓不改接口。",
    "中央 X 形石拱门为苔暗石材,与丛林阴影同像素簇,按 X 形手配包络;其精确臂宽在容差内。",
    "台缘亮蓝点为矿物装饰,不入任何区域;岩原碎石整体为 ordinary_cover,不升格结构。",
    "丛林判定:图边深色树带为边界装饰(visual_only,不入规则层);内测小树簇逐个低于 0.25in 覆盖栅格可靠下限(最大 61 格,覆盖率 >1.75),显式排除并记录——本图 Layer B 的 grass_sight 仅中央丛林土台(含 X 拱门孔洞)。",
    "河网在陆桥处被多数票清理断开的多段,按实测连通域逐段收录;两域间窄陆桥(≥2 格)如实保持可通行。",
    "细河道 comp #11(river_southwest_2, norm x322-427 y27-92,覆盖率 1.85)低于 0.25in 覆盖栅格可靠下限且外扩无效(细长蜿蜒形),显式排除并记录;其水面在美术上宽不足 0.5in,不改变两侧连通。",
  ],
};
export default SPEC;
