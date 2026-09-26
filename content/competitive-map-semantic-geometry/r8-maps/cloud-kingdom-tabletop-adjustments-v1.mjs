// Ticket 24 / Slice 254-R8 — Cloud Kingdom tabletop adjustment ledger.
// Each entry records region, edge, move and reason, signed by the reviewer.
// Any geometric widening not listed here is forbidden (no silent lane-widening).
// The art-true v2 binding stays the display default; the adjusted variant is
// proposal_pending_user_review.

export const CLOUD_KINGDOM_TABLETOP_ADJUSTMENTS_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_adjustment_ledger_v1",
  version: "1.0.0",
  seedId: "sc2_cloud_kingdom_v1",
  policy: "display default stays art-true; proposal pending user review",
  adjustments: [
    {
      adjustmentId: "adj-ne-temple-mist-south-band-west-cut",
      regionId: "temple_ne_base_mist",
      edge: "south band east part (norm x 540-661, y 624-666)",
      moveNormalized: "replaceRing: L 环 [[505,624],[661,624],[661,666],[568,666],[568,761],[505,761]] → 仅余西柱 [[505,624],[568,624],[568,761],[505,761]]",
      moveInches: "mist south edge pulls north ~1.9in beside the west bridge landing",
      reason: "东北大平台西桥西落点走廊被手绘庙台基座雾环南带压到 1.3in(解析 2×0.65in 雾距),低于官方 4.6 Size≥3 的 3in 下限,p2 大底盘出不了平台;雾为手绘模糊辉光包络,南带东段(x 568-661)裁去,仅保留庙基西柱(x 505-568)。裁片 orig (900-1140,330-510) 证实雾缘在桥落点旁为模糊辉光。",
      signature: "kimi-project-d-ui-lead",
    },
  ],
  trainingTruth: false,
});
export default CLOUD_KINGDOM_TABLETOP_ADJUSTMENTS_V1;
