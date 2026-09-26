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

**量具再修正(同日,Python 试点引出)**:
1. `compileAccessPoint` 坡道接近线盲外延 ×2 会跨水体(Python SE 坡道外延
   落入南中水域,而干地沿窄带延续——裁片证实):修正为八向搜索干地且
   接近线段不跨不可通行格;原干外延的坡道不受影响。
2. portal 此前不校验门宽:修正后 Ohana 的 1.8in 门一度被误判可通过;现按
   官方 4.6 以**声明宽 + 0.35in 创作不确定度**校验(短连接器的足迹最小边
   测的是路径长不是门宽,故门宽随 accessPoint 直传)。
3. 结果:whirlwind 经宽门(3.96in) portal 合法通行,p2 部署口袋硬失败=
   旧验证器湿落点误读,清除;LT 的 PoC 坡道声明宽实测 1.4-1.62in(掩码描边
   复审),全部 <3in——LT art-true 硬失败为**真实几何**(官方 4.6),维持
   isolated_hard_fail;ohana v1 提案在严格门宽下判不足(内线多处 <3in 收口),
   提案文件撤回,保持隔离。
   **ohana v2 提案(同日稍晚,阻塞诊断驱动)**:v1 撤回后做了提交的解析级
   阻塞诊断(`scripts/support/ticket-24-slice-254r8-5-ohana-choke-diagnosis-v1.mjs`
   → `build/ticket-24-slice-254r8-5-ohana-choke-diagnosis-v1/diagnosis.json`):
   p1 size3plus 地面口袋仅 17 格,南口三处收口 1.5-1.8in,任务口袋唯一地面
   走廊(WM 台东缘/grove 西墙)1.0-2.12in,两台门均 1.8in 不符合 4.6。
   v2 台账三条(BR 西缘 y100-240 +25、BR 西南缘 y19-99 +27、WM 东缘
   (351,426) -30)——提案几何硬失败 2→0、对称缺席清零、绑定构造通过,
   容量比 size3plus 0.236→0.458;advisory 四项仍越界(如实记录)。
   证据 `build/ticket-24-slice-254r8-5-ohana-adjusted-v1/`(reportHash
   `609701e7…`)。art-true 登记不变,v2 提案 `proposal_pending_user_review`。

## 当前状态(20/20,最终量具 + r8-7/r8-8 改造)

| 状态 | 图 |
|---|---|
| isolated_hard_fail(0) | — |
| preview_passed(3) | circuit-breakers、cloud-kingdom(v3)、python |
| preview_passed_with_advisories(17) | abyssal-reef、blue-storm、lost-temple(v3)、andromeda、antiga-shipyard、daybreak、destination(v3)、fighting-spirit(v3)、frost(v3)、heartbreak-ridge、match-point、metalopolis、ohana(v3)、shakuras-plateau、tau-cross、whirlwind、xelnaga-caverns |

**r8-7/r8-8 改造登记(同日,用户授权修改原图)**:六张隔离图全部完成
桌面化美术+语义几何同步改造(v3 绑定+新美术资产+逐条台账,聚焦门每图
一次 5/5):r8-7 完成 lost-temple(1→0)与 frost(3→0);r8-8 完成
cloud-kingdom(2→0)、destination(3→0)、fighting-spirit(1→0)、
ohana(2→0)。登记由 v2 切到 v3(v2 留档不可变历史),登记脚本同 slug
取最高版本绑定。**20/20 经典图预览登记再无换席可达硬失败**;advisory
越界逐项公开。详见
`docs/ticket-24-slice-254r8-7-tabletop-redesign-lt-frost-v1-2026-09-25.md`
与 `docs/ticket-24-slice-254r8-8-four-maps-tabletop-redesign-v1-2026-09-25.md`。
**这仍不是全图集产品准出**:Room/Rules/Agent 同版接线与正式 Room 认证
属 Codex,六张 v3 图的旧接线证据已过时,集成时以 v3 重新接线。

报告:`build/ticket-24-slice-254r8-acceptance-v1/acceptance-status-v1.json`
(r8-8 后 reportHash `b4dbddd0…`)。

报告:`build/ticket-24-slice-254r8-acceptance-v1/acceptance-status-v1.json`
(最终量具 reportHash `661f7996…`)。

**逐图真实几何复核(同日,修正量具下)**:六张隔离图全部经阻塞前沿+
原图全分辨率裁片复核为**真实美术缺陷**,非量具/绑定误读:
- whirlwind:初判台间 1.8-1.9in 石缝为真缺陷;后随量具再修正证明:p2 可
  经宽门(3.96in 声明宽)portal 跨越主台进出,硬失败=旧验证器湿落点误读,
  **清除**(现 preview_passed);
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

**Fighting Spirit 调整提案(同日,区域级重绘)**:①河湾接缘段东移 3.24in
+ ②主台东南凸角西北移 1.1/1.4in,两条台账;第三轮成立——提案几何硬失败
1→0、分离清洁、容量比 0.85/0.75、仅 turnDelta advisory 越界。前后对照证据
`build/ticket-24-slice-254r8-5-fighting-spirit-adjusted-v1/`(reportHash
`1c1ae2cf…`)。art-true 登记不变,提案 `proposal_pending_user_review`。
(先前两轮:锚点上台+坡道加宽判不足;仅移河湾仍窄。)

报告:`build/ticket-24-slice-254r8-acceptance-v1/acceptance-status-v1.json`
(修正量具后 reportHash `047996c1…26ca46c1`)。

**提案最终量具复验与 LT 裁决(同日,证据一致性收尾)**:
适配器/拓扑代码在部分提案证据生成后又有修正(坡道八向干地搜索 +
portal 声明门宽校验),故全部存活提案在最终量具下复验一次:
- destination:art-true 3 / 提案 0(reportHash `22b8bdd5…`,不变)——维持待审;
- fighting-spirit:art-true 1 / 提案 0(reportHash `1c1ae2cf…`,不变)——维持待审;
- cloud-kingdom:art-true 2 / 提案 0(reportHash `010e51f9…`,不变)——维持待审;
- whirlwind:art-true 0 / 提案 0(reportHash `6781c9e8…`)——**提案失去对象**
  (art-true 已 preview_passed),建议用户直接驳回归档,无需美术变体;
- ohana:v1 撤回,v2 三条台账硬失败 2→0(reportHash `609701e7…`)——待审;
- **lost-temple 裁决**:LT 调整提案(R8-2 时代,针对 40/50mm 走廊)在最终
  量具下**不覆盖**当前硬失败——art-true 与调整版均为
  `topology-zone-centre:ground_size3plus`(p1 南方可达、p2 北方不可达)。
  诊断:p2 侧地面在神庙丘北 y≥19 止步,目标格最近可通过格在丘南
  (p1 侧),丘体 y17-18 带全封,四条神庙坡道声明宽实测 1.4in(全 <3in),
  东西侧翼被水系合并 inflation 封死。拓宽神庙坡道门(1.4→3in,切实墙
  >1.6in)或改写水系均超出局部调整底线(与 LT 台账自述一致)——
  **不出局部提案**,裁决选项:①神庙坡道美术重做;②任务绑定调整
  (中心区改绑/接受 size3plus 换席不对称);③整图弃用。
  **(同日稍後 r8-7 已按选项①解决:用户授权修改原图,四坡道美术+几
  何同步拓宽至 3.24in,硬失败清零,登记切 v3;v2 与其调整提案留档。)**
- frost 维持:西南角需象限级重做(8 出口 2.04-2.47in),不出局部提案。
  **(同日稍後 r8-7 已解决:西南象限三出口美术+几何同步开到 ≥3.2in,
  硬失败 3→0,登记切 v3。)**

## 官方布局

9 张官方规则书布局保持独立命名空间,状态 `calibration_blocked_on_contract`:
校准几何+计数匹配+审图证据包+校准公平(0 硬失败)齐备,但正式绑定工厂
要求 art 为在库资产,规则书扫描件不进 assets/——合同放宽或专门校准通道
属 Codex 集成裁决。

## 边界

本登记是预览/校准验收,不是产品准出;Room/Rules/Agent 同版接线的
Room/Agent 侧、部署卡坐标接入、五张隔离图的裁决,均不在本片。
