// Ticket 24 / Slice 254-R8 — Fighting Spirit tabletop adjustment ledger.
// Each entry records region, edge window, move and reason, signed by the
// reviewer. Any geometric widening not listed here is forbidden
// (no silent lane-widening). The art-true v2 binding stays the display
// default; the adjusted variant is proposal_pending_user_review.

export const FIGHTING_SPIRIT_TABLETOP_ADJUSTMENTS_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_adjustment_ledger_v1",
  version: "1.0.0",
  seedId: "sc1_fighting_spirit_1_4_v1",
  policy: "display default stays art-true; proposal pending user review",
  adjustments: [
    {
      adjustmentId: "adj-sw-river-junction-east-shift",
      regionId: "river_southwest_3",
      edge: "whole piece (the SW river-to-edge junction)",
      xRangeNormalized: [160, 240],
      yRangeNormalized: [20, 65],
      moveNormalized: [90, 0],
      moveInches: [3.24, 0],
      reason: "p1 西南部署地面条带被该河湾接缘段(in x 9-12.8, y 0.8-2.3)与主台夹死,东出口实测 1.8-2.1in < 3in(官方 4.6);河湾接缘段整体东移 90 归一化单位(3.24in),底部条带(高 3.8in,台南缘 y 3.8in 至图缘)向东贯通至南侧开阔地面(x≥13in 实测 5-9in 宽)。河湾形态不变,仅移位;主台/坡道不动。",
      signature: "kimi-project-d-ui-lead",
    },
    {
      adjustmentId: "adj-sw-plateau-se-rim-northwest",
      regionId: "plateau_southwest",
      edge: "SE rim bulge facing the strip corridor",
      xRangeNormalized: [190, 250],
      yRangeNormalized: [100, 170],
      moveNormalized: [-20, 40],
      moveInches: [-1.08, 1.44],
      reason: "配套上一项:主台东南缘凸角(河道走廊北侧)西北移,条带-走廊段高由 ~1.7in 升至 ~3.3in。坡道豁口(norm x 237, y 188-232)不动,崖线破口保持。",
      signature: "kimi-project-d-ui-lead",
    },
  ],
  trainingTruth: false,
});
export default FIGHTING_SPIRIT_TABLETOP_ADJUSTMENTS_V1;
