// Ticket 24 / Slice 254-R8-2 — Lost Temple tabletop adjustment ledger.
// Each entry records region, edge, move and reason, signed by the
// reviewer. Any geometric widening not listed here is forbidden
// (no silent lane-widening).

export const LOST_TEMPLE_TABLETOP_ADJUSTMENTS_V1 = Object.freeze({
  "schema": "starcraft_tmg_tabletop_adjustment_ledger_v1",
  "version": "1.0.0",
  "seedId": "sc1_lost_temple_v1",
  "artTrueBindingHash": "4d8c48cf6afd0a259b12301dde228d819883ba74659af784956e8bab349d17a6",
  "adjustedBindingHash": "a59d1dfacfddee44ca82f20a29c2a86886aecfa2a3ad0c5cb303964489e08194",
  "policy": "display default stays art-true; rules certification runs on the adjusted variant (plan section 6)",
  "adjustments": [
    {
      "adjustmentId": "adj-nw-corridor-water",
      "regionId": "northwest_water_system",
      "edge": "east arm east edge, norm y873-988",
      "moveNormalized": -25,
      "moveInches": -1.35,
      "reason": "西北走廊实测可用宽度约 1.1-1.5in(编译后更窄),小于 round_40mm(需 1.57in)与 round_50mm(需 1.97in)的通行圆;将该段水域东缘西移 25 归一化单位,使走廊编译后 ≥2.1in。依据:底盘通过性表 + 254-R7 收口披露。",
      "signature": "kimi-project-d-ui-lead"
    },
    {
      "adjustmentId": "adj-nw-corridor-plateau",
      "regionId": "north_plateau",
      "edge": "west face, norm y873-988",
      "moveNormalized": 12,
      "moveInches": 0.65,
      "reason": "与 adj-nw-corridor-water 配对:高地西缘东移 12 单位(台面顶部收缩,坡道保持不变),使 80mm(需 3.15in)在西北走廊的编译宽度达标。",
      "signature": "kimi-project-d-ui-lead"
    },
    {
      "adjustmentId": "adj-south-lake-bulge",
      "regionId": "south_lake_system",
      "edge": "north bulge west edge, norm y380-440",
      "moveNormalized": 35,
      "moveInches": 1.89,
      "reason": "神庙东南墙(保持美术实位)与南湖北凸之间的收口编译后约 2.1in;南湖凸出部西缘东移 35 单位,收口编译后 ≥3.4in,50mm/80mm 通过。墙体不动:其包络即 R6 实测弧核。",
      "signature": "kimi-project-d-ui-lead"
    },
    {
      "adjustmentId": "adj-spur-lake-arm",
      "regionId": "south_lake_system",
      "edge": "west arm north edge, norm y238-280 x528-713",
      "moveNormalized": -20,
      "moveInches": -0.72,
      "reason": "南中走廊(西南高台马刺与南湖西臂之间,美术实测约 1.35in)西臂北缘南移 20 单位,与凸出部东移配套使 40/50mm 的中路-东南路走廊编译后达标。80mm 与 rectangle_40x100mm 仍受阻:南湖'西臂+岛屿+主体'在 norm y238-458 形成连续水障,唯一 80mm 级通道(神庙东南收口)美术实测仅约 2.4in;把该水障拓宽到转弯直径 3.15/4.24in 需要改写南湖岛屿系统、超出'保持地图身份'的底线——如实记录为调整范围内的精确阻塞,移交 R8-3 认证策略 v2(走廊直行通过性语义)裁决。",
      "signature": "kimi-project-d-ui-lead"
    }
  ],
  "trainingTruth": false
});
