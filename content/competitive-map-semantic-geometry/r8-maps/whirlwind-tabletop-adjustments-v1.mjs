// Ticket 24 / Slice 254-R8 — Whirlwind tabletop adjustment ledger.
// Each entry records region, edge window, move and reason, signed by the
// reviewer. Any geometric widening not listed here is forbidden
// (no silent lane-widening). The art-true v2 binding stays the display
// default; the adjusted variant is proposal_pending_user_review.

export const WHIRLWIND_TABLETOP_ADJUSTMENTS_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_adjustment_ledger_v1",
  version: "1.0.0",
  seedId: "sc2_whirlwind_v1",
  policy: "display default stays art-true; proposal pending user review",
  adjustments: [
    {
      adjustmentId: "adj-mr-plateau-north-rim-south",
      regionId: "plat_mr",
      edge: "north rim facing the TR/MR inter-platform gap",
      xRangeNormalized: [830, 970],
      yRangeNormalized: [580, 680],
      moveNormalized: [0, -35],
      moveInches: [0, -1.26],
      reason: "p2 部署区(东北大平台南侧地面)唯一西出口在 TR 与 MR 两平台缘之间实测 1.8-1.9in 且缝中有礁石(裁片 orig (1400-1774,220-380) 证实),低于官方 4.6 Size≥3 的 3in 下限;MR 台北缘该段南移 35 归一化单位,间隙达 ~3.2in。MR 台西坡道在西缘,不受影响。",
      signature: "kimi-project-d-ui-lead",
    },
  ],
  trainingTruth: false,
});
export default WHIRLWIND_TABLETOP_ADJUSTMENTS_V1;
