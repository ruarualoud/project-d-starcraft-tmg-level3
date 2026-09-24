// Ticket 24 / Slice 254-R8 — Ohana tabletop adjustment ledger.
// Each entry records region, edge window, move and reason, signed by the
// reviewer. Any geometric widening not listed here is forbidden
// (no silent lane-widening). The art-true v2 binding stays the display
// default; the adjusted variant is proposal_pending_user_review.

export const OHANA_TABLETOP_ADJUSTMENTS_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_adjustment_ledger_v1",
  version: "1.0.0",
  seedId: "sc2_ohana_v1",
  policy: "display default stays art-true; proposal pending user review",
  adjustments: [
    {
      adjustmentId: "adj-br-plateau-west-rim-east",
      regionId: "plateau_br",
      edge: "west rim facing the south inter-plateau strip",
      xRangeNormalized: [615, 655],
      yRangeNormalized: [100, 240],
      moveNormalized: [25, 0],
      moveInches: [0.9, 0],
      reason: "p1 部署区在 BC 台东南地面条带,条带在 BC 台东缘与 BR 台西缘之间收窄至 2.3in(实测,官方 4.6 Size≥3 需 3in);BR 台西缘该段东移 25 归一化单位,条带达 ~3.2in。BR 台北/西北坡道距该段 70+ 单位不受影响;BC 台东北门不动。",
      signature: "kimi-project-d-ui-lead",
    },
  ],
  trainingTruth: false,
});
export default OHANA_TABLETOP_ADJUSTMENTS_V1;
