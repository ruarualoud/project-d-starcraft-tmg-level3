// Ticket 24 / Slice 254-R8 — Ohana tabletop adjustment ledger (v2, revised).
// Each entry records region, edge window, move and reason, signed by the
// reviewer. Any geometric widening not listed here is forbidden
// (no silent lane-widening). The art-true v2 binding stays the display
// default; the adjusted variant is proposal_pending_user_review.
//
// v1 (single plateau_br west-rim move, y 100-240) was WITHDRAWN: under the
// final instrument it left the pocket's southern mouth pinched (chokes at
// norm y 28-94, 1.5-1.8in, analytic) and newly exposed tower_e as an
// asymmetric hard fail (2->3). v2 is built from the committed choke
// diagnosis (scripts/support/ticket-24-slice-254r8-5-ohana-choke-diagnosis-v1.mjs,
// build/ticket-24-slice-254r8-5-ohana-choke-diagnosis-v1/diagnosis.json):
// p1's size3plus ground pocket is 17 cells; the only exits are the bc/br gap
// and the west-mid/grove corridor to the centre pocket.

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
      reason: "(v1 保留)p1 部署区在 BC 台东南地面条带,条带在 BC 台东缘与 BR 台西缘之间收窄至 2.3in(实测,官方 4.6 Size≥3 需 3in);BR 台西缘该段东移 25 归一化单位,条带达 ~3.2in。BR 台北/西北坡道距该段 70+ 单位不受影响;BC 台东北门不动。",
      signature: "kimi-project-d-ui-lead",
    },
    {
      adjustmentId: "adj-br-plateau-southwest-rim-east",
      regionId: "plateau_br",
      edge: "southwest rim at the pocket mouth (south of the v1 window)",
      xRangeNormalized: [615, 700],
      yRangeNormalized: [19, 99],
      moveNormalized: [27, 0],
      moveInches: [0.97, 0],
      reason: "(v2 新增)v1 窗口未覆盖口袋南口:阻塞诊断实测南口三处收口 (21.6,3.4)/(20.3,1.1)/(23.3,1.0)in 自由宽 1.5-1.8in( Walls plateau_bc/plateau_br)。BR 台西南缘 (662,43) 东移 27 单位(0.97in),南口环宽 ≥3.7in(含栅格化外扩余量);不触碰任何坡道(最近 ramp_pbr_northwest 在 y≥160)。",
      signature: "kimi-project-d-ui-lead",
    },
    {
      adjustmentId: "adj-west-mid-plateau-east-rim-west",
      regionId: "plateau_west_mid",
      edge: "east rim facing the grove_centre corridor to the centre pocket",
      xRangeNormalized: [330, 360],
      yRangeNormalized: [380, 475],
      moveNormalized: [-30, 0],
      moveInches: [-1.08, 0],
      reason: "(v2 新增)centre/tower_w 任务口袋 (13.5-14.5,18)in 的唯一地面入口是 plateau_west_mid 东缘与 grove_centre 西墙之间的走廊,实测 y 14.6-17in 段自由宽 1.0-2.12in(纵剖面 x=14.5in);grove 为封闭石苑不可改门。WM 台东缘该段西移 30 单位(1.08in),走廊达 ~3.4in;WM 台坡道 (12.4,12.4)in 在 y=347norm < 窗口下界 380,不受影响。",
      signature: "kimi-project-d-ui-lead",
    },
  ],
  trainingTruth: false,
});
export default OHANA_TABLETOP_ADJUSTMENTS_V1;
