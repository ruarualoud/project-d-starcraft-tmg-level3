// R8-4 map spec: Match Point (BW space platform, Skirmish 36x36, art 1254x1254).
//
// Reviewed 2026-09-24. Light metal decks (v>=0.55) with illuminated rims and
// corner stairs are the raised platforms; the dark floor (v~0.2-0.35) is
// walkable ground, unmarked; the dark inlay crosses and specks on the decks
// are visual decoration (crop orig(400-700,430-650)); a wide railed stair at
// a big pad's corner was measured (orig(350-410,550-600)); the broken boulder
// ring at the centre is a structure. No true-black void was measured.
export const SPEC = {
  seedId: "sc1_match_point_1_4_v1",
  displayName: "Match Point",
  gameEra: "brood_war",
  art: {
    assetPath: "/assets/client/battlefield/maps/brood-war/match-point-display-v2.png",
    pixelSize: { width: 1254, height: 1254 },
    origin: "top_left", generatedOriginal: true,
    sha256: "2a0878c910f6729bd8cbde1598060dd25034751d90555963d4603f54a62b429b",
  },
  battlefield: { widthInches: 36, heightInches: 36, origin: "bottom_left" },
  measures: {
    decks: {
      text: "v >= 0.55 and s < 0.25 (light metal deck platforms)",
      fn: ({ s, v }) => v >= 0.55 && s < 0.25,
      pick: [0, 1, 2, 3, 4, 5],
      names: ["deck_center_north", "deck_center_west", "deck_northwest",
        "deck_southeast", "deck_west_mid", "deck_east_mid"] },
  },
  regions: [
    { kind: "measured", measureKey: "decks",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      reviewNote: "亮金属台=高台,亮边为缘,角部扶梯为坡道;台面暗色镶嵌纹为视觉装饰。" },
    { kind: "hand", regionId: "centre_boulder_ring", label: "centre broken boulder ring",
      semanticClass: "impassable_structure",
      rulesSemantics: "blocks_movement_and_placement",
      rings: [[[455, 555], [520, 562], [558, 528], [562, 470], [522, 438],
        [462, 442], [440, 482]]],
      artEvidence: "broken dark boulder ring on the dark centre floor, full view",
      reviewNote: "中央碎石残环=结构;环内地面保持开放(残环有缺口)。" },
  ],
  ramps: [
    { regionId: "ramp_deck_cn_west", label: "centre-north deck west stair",
      linked: "deck_center_north", measureKey: "decks",
      centre: [610, 270], widthNormalized: 50,
      artEvidence: "railed corner stair on the west corner" },
    { regionId: "ramp_deck_cw_south", label: "centre-west deck south stair",
      linked: "deck_center_west", measureKey: "decks",
      centre: [303, 560], widthNormalized: 50,
      artEvidence: "wide railed stair measured at orig(350-410,550-600)" },
    { regionId: "ramp_deck_nw_se", label: "northwest deck SE stair",
      linked: "deck_northwest", measureKey: "decks",
      centre: [200, 850], widthNormalized: 50,
      artEvidence: "corner stair on the southeast corner" },
    { regionId: "ramp_deck_se_nw", label: "southeast deck NW stair",
      linked: "deck_southeast", measureKey: "decks",
      centre: [810, 140], widthNormalized: 50,
      artEvidence: "corner stair on the northwest corner" },
    { regionId: "ramp_deck_wm_se", label: "west-mid deck SE stair",
      linked: "deck_west_mid", measureKey: "decks",
      centre: [130, 470], widthNormalized: 50,
      artEvidence: "corner stair on the southeast corner" },
    { regionId: "ramp_deck_em_sw", label: "east-mid deck SW stair",
      linked: "deck_east_mid", measureKey: "decks",
      centre: [870, 500], widthNormalized: 50,
      artEvidence: "corner stair on the southwest corner" },
  ],
  rampClearanceNorm: 50,
  ambiguities: [
    "台面上的暗色十字/骨形镶嵌纹与小碎石为地面装饰(visual_only,裁剪复核 orig(400-700,430-650));中央碎石残环设结构。",
    "未测得纯黑太空:暗地板为可通行地面,不设区域。",
    "坡道角梯位置按全图判读(±16 容差),叠加图复核标记 pending review。",
  ],
};
export default SPEC;
