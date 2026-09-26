// Ticket 24 / Slice 254-R8 — Destination tabletop adjustment ledger.
// Each entry records region, edge window, move and reason, signed by the
// reviewer. Any geometric widening not listed here is forbidden
// (no silent lane-widening). The art-true v2 binding stays the display
// default; the adjusted variant is proposal_pending_user_review.

export const DESTINATION_TABLETOP_ADJUSTMENTS_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_adjustment_ledger_v1",
  version: "1.0.0",
  seedId: "sc1_destination_1_1_v1",
  policy: "display default stays art-true; proposal pending user review",
  adjustments: [
    {
      adjustmentId: "adj-channel-a-north-chasm-rims-west",
      regionId: "chasm_north_center_edge",
      edge: "east rim facing the north deck channel",
      xRangeNormalized: [570, 620],
      yRangeNormalized: [840, 890],
      moveNormalized: [-12, 0],
      moveInches: [-0.43, 0],
      reason: "p2 北侧部署口袋南出口 A(norm x 611-667 / y 850-890)实测自由宽 ~2.9in,低于官方 4.6 Size≥3 的 3in 下限;将西裂谷东缘该段西移 12 归一化单位,通道加宽至约 3.3in。依据:修正量具下解析自由宽度剖面 + 原图裁片(art 600-1254,60-480 桥面段实测约 2.3in)。",
      signature: "kimi-project-d-ui-lead",
    },
    {
      adjustmentId: "adj-channel-a-north-chasm-rims-east",
      regionId: "chasm_center_east",
      edge: "west rim facing the north deck channel",
      xRangeNormalized: [685, 745],
      yRangeNormalized: [815, 890],
      moveNormalized: [12, 0],
      moveInches: [0.43, 0],
      reason: "与上一项配对:东裂谷西缘该段东移 12 归一化单位,两缘合计加宽 0.86in,通道达 ~3.7in,含栅格量化余量。其余几何不动;美术不改。",
      signature: "kimi-project-d-ui-lead",
    },
  ],
  trainingTruth: false,
});
export default DESTINATION_TABLETOP_ADJUSTMENTS_V1;
