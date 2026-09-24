# Ticket 24 / Slice 254-R8 — 地图验收状态机读登记(fail-closed)

2026-09-25。把分散在各门禁报告里的公平性结论收敛成一份**机器可读**的
逐图验收状态,供 Codex 集成与人类裁决直接消费。

**量具修正(同日,先于本登记生效)**:base-aware 拓扑的自由空间模型原用
纯膨胀栅格,恰 3.0in 的合法间隙(官方 4.6:Size≥3 需 ≥3in)中线在膨胀后
宽度为零、被误读为封死——经 Lost Temple 美术真实几何复核证实(对角通道
解析脊 3.1-3.8in 被判不可达)。修正为:栅格 cell 在膨胀体内时,若不在任何
原始障碍内且该点解析走廊宽度(2×最近障碍距离)≥ clearance,仍判可通过。
单墙开放场景边界与旧模型完全一致,只有双墙间隙中线受影响。判别性证据:
修正后 LT art-true 硬失败清零(合法通道正确读通),Frost 三张目标硬失败
保持(其出口实测 2.04-2.47in,真实缺陷不被掩盖)。各图门禁报告内嵌的
旧量具公平小节由本登记取代;浏览器门不重跑(内容未变)。


## 机制

`scripts/support/ticket-24-slice-254r8-acceptance-status-v1.mjs`:对 20 张
经典图(PoC 3 + R8-4 17)从已提交绑定 + tabletop 适配器部署/任务区确定性
重算 base-aware 拓扑公平签名(纯离线,无浏览器、无 Provider),导出
`content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs`
(`R8_MAP_ACCEPTANCE_STATUS_V1`,冻结,含 bindingHash 回指)。

状态分级(fail-closed):
- `isolated_hard_fail`:存在换席不对称可达硬失败(恰一方可达)→
  **隔离,不得进入正式对局**,等美术/任务裁决。
- `preview_passed_with_advisories`:无硬失败,但 advisory 区间有越界。
- `preview_passed`:无硬失败且 advisory 全在区间内。

## 当前状态(20/20,修正量具)

| 状态 | 图 |
|---|---|
| isolated_hard_fail(6) | cloud-kingdom、destination、fighting-spirit、frost、ohana、whirlwind |
| preview_passed_with_advisories(13) | lost-temple、abyssal-reef、blue-storm、andromeda、antiga-shipyard、circuit-breakers、daybreak、heartbreak-ridge、match-point、metalopolis、shakuras-plateau、tau-cross、xelnaga-caverns |
| preview_passed(1) | python |

量具修正后 LT art-true 硬失败清零(其硬失败为量具缺陷,非地图缺陷);
abyssal-reef、antiga-shipyard、shakuras-plateau 的不对称条目同为量具边界
误读,修正后清除;whirlwind 由对称缺席转为单侧不可达(p1 侧恰 3in 对角
走廊被正确读通、p2 侧东北台下走廊仍 <3in)——真实几何复核中,保持隔离。
Frost 维持隔离(真实缺陷,见 R8-4 进度文档追加分析)。
lost-temple 的 tabletop-adjusted 提案仍 `proposal_pending_user_review`,
art-true 绑定现为 preview_passed_with_advisories(容量 advisory 越界
0.583/0.403 记录)。

**逐图真实几何复核(同日,修正量具下)**:六张隔离图全部经阻塞前沿+
原图全分辨率裁片复核为**真实美术缺陷**,非量具/绑定误读:
- whirlwind:p2 地面部署口袋(平台南下车道)唯一西出口在两台之间实测
  1.8-1.9in 且缝隙中有礁石(裁片 art (1400-1774,220-380) 证实),<3in;
- destination:p2 北侧部署口袋出口实测 1.0-2.2in(峡谷白岩壁裁片
  art (440-840,10-250) 证实);
- fighting-spirit:p1 西南角草地带宽 1.4-2.1in(河岸与图缘夹持,裁片
  art (10-390,844-1024) 证实);
- cloud-kingdom:p2 侧桥面实宽 2-2.5in(前日裁片已证实);
- ohana:p1 部署台唯一门坡 ~1.8in(全分辨率复查无第二门,已排除漏判);
- frost:西南口袋 8 出口 2.04-2.47in(解析,前日)。
六图均保持 `isolated_hard_fail`,等美术重做或任务绑定裁决;不改美术、
不降门槛、不出未经审阅的调整变体。

**Destination 调整提案(同日)**:唯一一条具体调整(裂谷通道 A 双缘各移
12 归一化单位,~2.9in→~3.7in)已按 LT 先例出提案变体,台账+生成器+前后
对照证据齐备,硬失败 3→0(提案几何),art-true 登记不变,提案状态
`proposal_pending_user_review` 待用户审阅。见 R8-4 进度文档图 8/20 追加节。

**Fighting Spirit 调整尝试判不足(同日,证据保留)**:
- 提案组合=p1 锚点上台面 + 两主台坡道声明宽 2.7→3.5in;评估后硬失败
  **仍在**(台面锚点使入场容量探针读 0——官方部署在地面入口边,高台部署
  不符合 9.3 Entry Edge 语义;且口袋地面东出口在河湾与图缘交汇处断头,
  坡道加宽够不到)。
- 结论:西南角为真实封闭口袋,微调不足以解;保持 `isolated_hard_fail`,
  等美术/任务裁决。实验变体已删除不入库,数据见本记录与
  `build/ticket-24-slice-254r8-5-fighting-spirit-adjusted-v1/`(未提交)。

报告:`build/ticket-24-slice-254r8-acceptance-v1/acceptance-status-v1.json`
(修正量具后 reportHash `047996c1…26ca46c1`)。

## 官方布局

9 张官方规则书布局保持独立命名空间,状态 `calibration_blocked_on_contract`:
校准几何+计数匹配+审图证据包+校准公平(0 硬失败)齐备,但正式绑定工厂
要求 art 为在库资产,规则书扫描件不进 assets/——合同放宽或专门校准通道
属 Codex 集成裁决。

## 边界

本登记是预览/校准验收,不是产品准出;Room/Rules/Agent 同版接线的
Room/Agent 侧、部署卡坐标接入、五张隔离图的裁决,均不在本片。
