# Ticket 27 / Slice 272 / P3–P4 写表与 Plan 的路线证据工程验收

本次延续 R1-DS 隔离草案 r2。版本为冻结的 U71／C69／R48，场景为 Standard D6-1，任务 Hold Position，部署 Gauntlet。军表为两支小编制 Marine、一支小编制 Marauder、一支小编制 Medic，680 矿、0 气。缺口是第二支 Marine 的争点备选是否有具体地图证据。

## 最小验收

| 步骤 | 本次实际证据 |
| --- | --- |
| 选对象和条件 | Codex 代实验规划角色提交一条工作单。从同图原生任务标记中选择离棋盘中心最近的任务点 5（27，18），限定为 r2 的第二支 Marine。 |
| 执行和保存 | 产品工作流调用一次原生 `map_route`。玩家一侧的 32 mm 圆底盘有一条同高地面进路，网格近似长度 13.75 英寸。回执保存为当前证据。 |
| 回交作者 | 正式作者请求携带单位、任务点和原生路线结果，于发送边界截停。 |
| 冷读核对 | 路线原件、r2 和 Plan v2 的身份一致，原隔离草案未改变。 |

作者输入的实际问题是「当前备选 Marine 到中央任务点的证据支持什么？几何见证不可写成合法进场、完整编队到达、控制或得分。」若按此输入代答，我会保留当前争点方案的条件，并记录任务点 5 存在单底盘地面进路。另一条独立路线、六个模型的完整队形、合法行动序列、到达回合和占点/计分均待查。这是人工验收判据，未向产品提交新的作者回复或修改 Plan。

一次原生查询、一次作者请求编译，零付费、零开房。采用旧冻结数据意味着本证据只覆盖工作流和证据交接。Wave3 增量需要在 release 注入接通后，用含新版变化的案例走同一产品入口，再分别验收编表、Plan 和对局规则。

- [验收结果](../build/slice272-p6-current-egress-C0rKJH/verification.json)
- [一次路线工作单](../build/slice272-p6-current-egress-C0rKJH/codex-offline-experiment-order.json)
- [原生路线回执](../build/slice272-p6-current-egress-C0rKJH/route-receipt.json)
- [上一步 Teach 与联合提交](ticket-27-slice-272-p4-current-teach-builder-joint-revision-2026-11-22.md)
