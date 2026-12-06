# Ticket 24 — 地形统一收口流程（2026-09-30）

## 当前入口（2026-10-05）：共用方法已覆盖20份源，完整ART/任务/Room仍未准出

先读[20图共用修图方法](ticket-24-shared-map-repair-method-v1-2026-10-05.md)，输入与Ohana恢复点由[当前检查点](ticket-24-slice-254r8-16-ohana-simple-ring-and-room-resume-2026-10-04.md)维护。公共覆盖/格归属首轮14/20，统一精度提案修5图，再修草丛/轻掩体细化合同补最后1图；保存索引20/20可编译、禁止实际格重叠0，不是正式地图验收。其它19图不再仅靠Ohana试点推断。接下来以同一批量ART/源差异流程定位整片家族，再最终同版任务/物理与产品准出。下方Daybreak先行及历史53/75为历史阶段记录，不覆盖当前输入/已绿证据，也不触发重跑。

## 目标与当前边界

一张地图只能有一份经审核的语义几何源。规则器的通行、底盘碰撞、高差、遮蔽和任务点判定，以及 Web/App 的可见边界，必须由这份源编译；背景图片不能单独充当规则。先以 Daybreak v4 为试点，证明整条链后再批量重编译其余 19 图。试点通过不能代替逐图准出。

当前 Daybreak 正式 Room 已完成回合开始、先手、单个雷诺部署及 Replay 3/3；图上黄色矩形实际是 `ramp_gate` 的高地规则片，不是任务区。`official-competitive-map-semantic-room-freeze-v1.mjs` 将坡口格子取 `rectBounds`，把不属于坡口的空隙一并包进规则片；marker 高地 support 的 `boundsOf(group)` 也有同类风险。当前 1229 件语义地形与 12 条高差入口是候选数据，不等于所有轮廓和交互已通过。

## 一条流水线，四个交付物

1. **地图语义源**：每图记录原美术坐标变换、地面/不可通行/可站立高地/崖线/坡道/遮蔽区域、坡道两端连接、部署区和任务点。图像分区可辅助提取，但每条边界和入口必须有可审的叠图与版本；不得用几块人造矩形替代原美术轮廓。只允许规则明确的地形效果进入规则层。
2. **精确编译器**：格子或多边形的并集才是占地；不能用整组外接矩形填补凹口或坡道间隙。高地面、崖线、坡口分别建层。一个物理坡道只有一个全局唯一的 access-point 身份；当前规则器不接受把该身份复制给多个地形片。入口以外的崖线须继续封闭，不能把“无 access-point 的坡道表面片”交给普通大型地形判作障碍，也不能直接删除这些片而让侧边偷越。由同一编译结果输出 Rules 几何、空间索引、客户端边界线/填充和可追溯的源区域 ID。版本化的局部入口候选可用于发现净空问题，但其局部外接矩形的越界量仍须单独审核，不能自称完全精确。
3. **统一几何验收**：对每个地图版本一次生成可读叠图和机器报告。检查美术轮廓与规则占地误差、底盘边缘在边界内、不同底盘可通过的宽度、坡道两侧真实连通、遮蔽/高差效果、部署到任务点的双边拓扑和到达代价、任务点可占据与公平性、官方地形建议。删除无意义的封闭死区；只有官方规则要求的可达性才作硬门，不强求每种底盘进入每个区域。记录每项硬门与 advisory，不以综合“通过”掩盖失败项。
4. **产品级准出**：在正式持久 Room 用实际军表完成合法部署、坡道进出、射击/遮蔽/高差/控制判定、Apply 与 Replay；在真实 Web/App 桌面截图核对边界、单位底盘、任务点和图层开关。Daybreak 先通过这套准出；然后固定编译器和验收器，对其余 19 图只替换已审语义源并批量跑矩阵，异常图单独修源。冻结旧地图绑定，不热换在途房间。

## 执行顺序与停止条件

先修 `ramp_gate`/marker-support 的越界矩形并给 Daybreak 输出规则—美术叠图；再做高地/坡道/底盘的正式 Room 证据；然后跑任务/部署矩阵及真实 Web 操作；最后批量编译其余 19 图。当前正式 Standard 地图组合 53/75，余 22 个不因该计划自动算通过；Grand 地图缺同规模冻结官方任务的部分单列，不拿 Standard 任务冒充。

任一图若规则边界明显越过美术地形、坡道不可用、任务区不可合法占据、双方存在未解释的不公平拓扑，或正式 Room Replay 与显示不同步，则该图继续隔离。只有逐图通过才进入地图选择器默认集。性能和对局 A/B 使用同一已准出地图与相同规则快照；不同房间仅改变实验指定的军表/赛前计划，不暗改地形。

## Daybreak 试点的实际结果（2026-10-01）

- 已把坡口格子的外接矩形改为精确矩形并集（仅 v2 候选启用）；12 个入口的 349 个格子均在所属高地源内，没有重复或越界。marker-support 审核视图不再用一块外接矩形扩张高地，8991 个站立格子均与源高地一致。旧版默认路径保持不变。
- 修复了入口切片后宽度丢失：验收器之前把 2.7 英寸的作者坡道误读为一块 0.25 英寸的细条。v2 现在传递原始编译入口宽度；这不会凭空拓宽规则地形。
- 严格同层任务/底盘拓扑门仍拒绝 Daybreak v4：双方连通与多个 marker/quarter 未证明可达。失败门现在自动留存[五底盘完整审计](../build/ticket-24-slice-254r8-16-daybreak-exact-gate-v2-diagnostic-v1/semantic-reachability-failure.json)，不再只报一串目标名。32mm 底盘在 12 个入口中只有 8 个能解析到两侧合法中心；`ramp_pcw_east`、`ramp_pce_west` 高地侧最近合法中心距所选入口片分别约 5.925、4.510 英寸，另两处没有高地侧合法中心。即便可解析的 8 个入口参与图搜索，双方部署区仍不连通。源高地格子连通性检查发现 `pad_center_east` 为 843+35 格、`pad_center_north` 为 774+1+1 格、`pad_south_center_2` 为 75+14 格，其余高地为单连通块。小碎块可能是图像轮廓锯齿或真实孤岛，不能未经美术核对便自动并入/删除。
- 旧版外接矩形下的单模型坡道 Rules Apply/Replay 是历史证据，不能证明新版精确轮廓允许同样的落点。当前候选隔离，正式 53/75 不增加。

下一步按同一算法为全部 20 图输出“语义源连通块、按底盘侵蚀后的有效宽度、坡道两侧最近合法中心、部署—任务最短路/公平差、规则/美术叠图”一份诊断；先对 Daybreak 的碎块和缺口逐处比对美术，仅修改源多边形/入口中心线，重新编译，再用真实 Rules 移动和任务控制动作认证。不要在验收器中扩大半径或用假连接边换取通过。

## Daybreak 源校正与真实坡道诊断（2026-10-01，未准出）

- 20 图离线源扫描可读取全部冻结来源，注册图 hash 不匹配 0、精确覆盖编译失败 0；10/20 图至少一个高地源有碎连通块（不自动等于缺陷）。[全图扫描](../build/ticket-24-semantic-source-topology-v1/source-topology-report.json)仅诊断源，不代替正式 75 项组合认证。
- 对照[原图与轮廓](../build/ticket-24-semantic-source-topology-v5-candidate-v1/daybreak-high-contours-art-review.png)，V5 仅移除四块把中央粗岩地面误识别为高台的源区域及关联坡道。V5 的 8 块瓷砖平台、8 条坡道通过源编译；一个碎区只剩 2 个单格。V5 的官方 Standard 任务/部署来源在隔离 SQLite Room 完成回合开始签名 Apply/Replay 1/1，[收据](../build/ticket-24-daybreak-v5-source-room-v1/source-room-report.json)；这**不是**坡道动作或 Web 准出。已签名 V5 绑定保持冻结。
- V2 精确分片的 90 个旧式直线见证失败，完整错误指向 `pad_northwest_center:gate-1:surface-*`：无 access-point 的大型普通片挡住本应经过的坡口，旧报告只保留 ID 前缀使问题被掩盖。隔离 V3 编译候选改为“靠作者高地端的局部入口 + 其余边缘封闭”，V5 西南坡道经真正 Special Terrain Rules 与 executor Apply **1/1**；[见证](../build/ticket-24-slice-254r8-16-daybreak-v5-exact-ramp-v1/ramp-semantic-ramp_pnc_south-report.json)。这只证明这一条 32mm 坡道的有界通行见证，不证明全图或生产 Room。
- 东南坡道源高地端原离瓷砖平台约 1.27 英寸，V6 将端点移到既有坡道素材内的可见平台；入口片从 0.25 英寸增至约 1.5 英寸。V6 仍被悬崖片阻断。V7 只在该坡道素材内将平台西侧凹口扩出约 1.35 英寸，[美术叠图](../build/ticket-24-slice-254r8-16-daybreak-v7-local-ramp-v1/daybreak-v7-contours-art-review.png)可审，但 32mm 底盘净空网格从地面进入入口后到高台合法落点的路径仍为 **0**；本地范围另有 339 个可容纳底盘的高地网格中心，因此不是“平台没有可站位置”。真实 Rules 有界候选仍撞 `pad_southeast_2:rim-*`。[失败明细](../build/ticket-24-slice-254r8-16-daybreak-v7-local-ramp-v1/daybreak-semantic-ramp_pse2_north-bounded-failure.json)不证明整个连续空间绝对无路，但足以拒绝此候选准出。
- 已到三轮不收敛停止条件，不继续手调顶点或降低碰撞/规则门。V4–V7 均未注册、未热换旧房；正式 **53/75**、剩余 **22**，T24 Slice 254-R8-16 未关闭。
- 已将“作者坡道高地端到所属高地源轮廓的最近距离／是否在标称半宽内”加进统一离线扫描；[20 图 V7 对照报告](../build/ticket-24-semantic-source-topology-v7-candidate-v1/source-topology-report.json)为 20/20 来源可读、0 注册 hash 不符、0 现有精确编译失败，另有 **9 条坡道高地端超出标称半宽**，涉及 Fighting Spirit 2、Lost Temple 1、Ohana 2、Whirlwind 4。Daybreak V7 此项为 0，仍无合法底盘通道，说明源端接触检查只是前置提示，不能替代连续净空证明；这些 9 条也不能仅凭距离标记直接判地图不合格。

### 下一次统一交付（先算法，后修图）

1. 将目前单坡道的底盘净空搜索提炼为独立、确定性的全图准出检查：源端距离这一层已跑完 20 图；下一层以真实编译地形及底盘半径建立图，分别报告唯一 access-point 的可用入口、入口到完整底盘落点的连通性、失败处的精确地形 ID、几何间隙与可视化轮廓；与官方规则器证书分层，搜索仅提候选，权威 Rules 决定合法性。
2. 用同一检查遍历 20 张图和适用底盘、任务/部署组合；美术叠图人工审查与官方地形建议单列，不以任意底盘任意区域全通为硬门。先修实际失败的语义源或在可见坡道美术范围内重画入口，不修改规则器来放行。
3. Daybreak 候选达到来源接触、物理净空、真实 Rules 双向动作、正式 Room Replay、任务/公平矩阵与 Web 可见边界一致后才注册。随后对其余 19 图按同一合同逐张准出；旧 Room 绑定冻结不迁移。

## 20 图共用净空与规则器校准（2026-10-01；只评估 32 mm）

已把单图的坡道搜索提炼为可复用的[底盘净空诊断器](../scripts/support/semantic-ramp-clearance-diagnostic-v1.mjs)，从同一语义源和局部入口候选覆盖层分别计算地面种子、可到入口格、高地完整落点及入口后的连通路径。它以 0.25 英寸网格、实际 32 mm 底盘半径和真实地形占地提出路径，不擅自修改地形；网格找不到路径仍不能证明连续空间绝对无路。原验证器已改接这个共用诊断器，不再保留第二套搜索实现。

[20 图净空原始报告](../build/ticket-24-semantic-ramp-clearance-v7-all20-v1/ramp-clearance-report.json)：20 图源可读；17 图能编译隔离的 V3 局部入口，Lost Temple、Ohana、Whirlwind 的 3 图因高地端附近没有可归属格而停在编译层，其 30 条坡道还没有物理路径评估。余下 111 条坡道中，97 条能到入口，59 条有网格高地落点候选，52 条没有。Daybreak V7 为 8/8 可到入口、7/8 有落点候选；东南坡道局部有 334 个可容纳底盘的高地中心，但从入口可达的为 0。

针对 59 条候选，[权威地形规则器/执行器报告](../build/ticket-24-semantic-ramp-rules-v7-recovered-v1/rules-witness-report.json)为 **59/59 真实 terrain-only Apply**。初次 55 通过、4 报底盘出界；这 4 条都来自 72 英寸宽地图，而验证夹具误留 54 英寸棋盘。只重算这 4 条并继承原先 55 条收据后为 59 通过、0 拒绝；没有重跑已通过的路径。这里的 `maxDistanceMilliInches` 只等于候选路径长度加容差，用于检验地形通行，不证明任何实际单位具有足够 Speed，亦非 Room 签名动作。

[统一修复队列](../build/ticket-24-semantic-ramp-repair-queue-v1/ramp-repair-queue.json)按全部 **141 条来源坡道**给出互斥阶段：

| 阶段 | 条数 | 下一项检查 |
| --- | ---: | --- |
| 局部入口覆盖层未编译 | 30 | 先审高地端/源轮廓接触与唯一入口归属（3 图） |
| 地面入口附近无合法底盘中心 | 7 | 审作者地面端、相邻障碍及可能的不同高差入口 |
| 没有可容纳底盘的入口格 | 5 | 审入口掩膜与实际 32 mm 净宽 |
| 地面端到入口受阻 | 2 | 审地面侧障碍的精确地形 ID |
| 局部高地没有完整底盘落点 | 15 | 审高台尺寸、崖线与落点范围 |
| 入口到已有落点断开 | 23 | 审坡口—崖线的底盘净空；Daybreak 东南在此组 |
| terrain-only Rules Apply 通过 | 59 | 再验实际 Speed、任务/部署、正式 Room Replay、美术/UI |

此处的“失败”是有界诊断阶段，不能直接把地图判为官方规则不可用；“通过”也只证明测试路径的地形语义。9 条高地端超出标称半宽的来源预警与以上阶段可重叠。**正式地图仍 53/75，T24 Slice 254-R8-16 未关闭，未注册 V4–V7。** 下一实现顺序是：同一合同扩至适用底盘与官方任务/部署公平性；对失败口按原图/坡道素材作可审的最小源修正；逐图执行真实单位速度下的权威 Room+Replay 与 Web 边界截图，最后才提升图集。

本轮 harness 记录：`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`（无 Agent 决策）；`harnessToolsCalled=[semantic source compiler, physical-clearance diagnostic, official Special Terrain kernel/executor]`；`uiTraceEvidence=null`、`agentDecisionEvidence=null`、`memoryTraceEvidence=null`、`trainingTraceCandidates=[]`。回退条件是任何候选源/覆盖层与美术、规则器、任务或 Room 不一致；所有诊断 `trainingTruth=false`，0 Provider 调用。

## 任务/部署同源对账与 V3 准入门（2026-10-01）

[20 图任务—坡道对账](../build/ticket-24-ramp-task-readiness-v1/ramp-task-readiness.json)把原有冻结官方任务审计与本轮 141 条坡道队列按地图来源版本关联。15 图有同规模官方任务/部署卡，形成 75 组部署、375 组任务×部署；历史旧编译口径为 **53/75 几何通过、22/75 拒绝**，其中 18 组报告官方任务标记与不可通行地形重叠，4 组报告旧空间可达性失败。其余 5 张 Grand 图没有当前冻结的同规模任务/部署卡，不能借 Standard 卡判合格。Daybreak 当前 V7 候选源 hash 与历史任务审计不同；即使其他 19 图源 hash 相同，V3 坡道编译/入口净空也与旧审计不同。因此此对账报告的当前 V3 正式任务几何认证是 **0（尚未执行/准出）**，不是把历史 53 改判失败，更不能把 59 条地形专用见证加到 53/75 上。

发现一个真实版本降级缺口：指定 V3 `local_ramp_corridor_v3` 时，正式冻结入口仅给 V2 启用精确高地任务可达性，V3 静默落回 `auditVersion=1.0.0`。Daybreak V5 冻结官方 Hold Position/GAUNTLET 的定点回归先红，房间工厂甚至显示接受；修正后同一请求得到精确高地 `auditVersion=2.0.0`。但精确任务网格依旧只吸附坡口节点，不能证明每条可见坡道的完整底盘净空：V5/V7 东南坡道已有独立反例。因此 V3 在任务审计之后额外**失败关闭**为 `SEMANTIC_ROOM_V3_RAMP_CLEARANCE_NOT_CERTIFIED`；[聚焦报告](../build/ticket-24-v3-exact-task-audit-v1/audit-policy-report.json)证明精确审核已执行、工厂未建正式 Room。V3 离线编译、净空诊断和 Rules 候选仍可做；要解除隔离，先把适用底盘/坡道的 Rules 见证、官方任务路线、签名 Room Replay 和美术边界纳入逐图准出。旧 Room 及已注册地图路径不改变。

下一步按对账表先修 **3 图 V3 入口编译**及 **18 组任务标记冲突**的源/美术归属；4 组旧可达性拒绝要用新精确拓扑复核，不照单改源。任务通过不要求每种底盘抵达每块高地，但玩家两侧、任务控制与地图入口的正式公平规则仍必须满足。当前正式 T24 仍 **53/75、余 22**，T23 **33/36**、T27 **5/6**，完整验收链 **0/3**。0 Provider、0 Room mutation、`trainingTruth=false`。

## V3.1 接线修正与当前修复队列（2026-10-01）

前述“9 条高地端超出半入口宽度”已被更正：离线扫描曾默认连接线 `path[0]` 是高地端，实际 Rules 编译器按与所属高地格子的距离选端点。[纠正后的来源报告](../build/ticket-24-semantic-source-topology-v7-endpoint-corrected-v1/source-topology-report.json)显示仅 **2/141** 条仍超半宽：Lost Temple 北高台 0.076in、Whirlwind 右下高台 0.041in。原 9 条不能再用于排图优先级。

Ohana 的 `ramp_ptr_west` 高地端在平台内，旧 V3 仅围绕该端点查边缘格，故整图停止编译；其作者连接线实际上穿过平台边缘。V3.1 将局部入口选择改为“已分配给该坡道的 rim 格 ∩ 作者连接线标称宽度”，不允许从未分配边缘或其它坡道偷格。编译版本已由 `local_ramp_corridor_v3` 升为 `local_ramp_corridor_v3_1`/3.1.0，旧报告继续作为旧几何证据。20 图新[净空报告](../build/ticket-24-semantic-ramp-clearance-v7-connector-v3_1-all20-v1/ramp-clearance-report.json)：**18/20 图覆盖层编译**（Ohana 恢复），120 条坡道进入 32mm 有界网格检查，68 条得到候选，52 条未得到；剩余 Lost Temple/Whirlwind 的 21 条未进入检查。由于入口几何变化，本轮重新对 68 条候选执行[真实地形 Rules/executor](../build/ticket-24-semantic-ramp-rules-v7-connector-v3_1-all20-v1/rules-witness-report.json)，**68/68 terrain-only Apply**、0 拒绝；仍不证明印刷 Speed、任务公平或正式 Room。

新[141 条互斥修复队列](../build/ticket-24-semantic-ramp-repair-queue-v3_1-v1/ramp-repair-queue.json)为：覆盖层未编译 21、地面种子缺失 9、入口格缺失 4、地面到入口受阻 1、局部高台无完整落点 15、入口至落点断开 23、地形规则器见证 68。[任务/部署对账](../build/ticket-24-ramp-task-readiness-v3_1-v1/ramp-task-readiness.json)同步引用新版队列，历史 53/75 不提升。[两张原图叠加与放大图](../build/ticket-24-v3_1-art-contact-review-v1/art-contact-report.json)画出了来源高地轮廓、坡道连接线及最短格子接触差；它们可用于下一轮最小源修订的人工审查，不是自动准许扩边。Daybreak V7 东南仍无有界通路，V3.1 候选正式 Room 仍在精确任务审计后失败关闭；对应定向门通过，未创建 Room。

本轮 harness：`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[source compiler, V3.1 local-gate compiler, 32mm clearance diagnostic, Special Terrain Rules/executor, frozen-task crosswalk]`；`uiTraceEvidence=art-contact crops only (not live UI)`；`agentDecisionEvidence=null`、`memoryTraceEvidence=null`、`trainingTraceCandidates=[]`；回退/降级条件是任何作者连接线与美术、底盘通道、Rules、官方任务或 Room 不一致；`userVisibleChecks=two source-art overlay crops, no live Web acceptance`。0 Provider，`trainingTruth=false`。

## 两处坡口隔离候选与诊断纠错（2026-10-01，仍未准出）

Lost Temple 北高台与 Whirlwind 右下高台的作者坡道端点原分别距所属高地格半入口宽外约 0.076in/0.041in。[原图放大叠图](../build/ticket-24-v3_1-art-contact-review-v1/art-contact-report.json)显示连接线未真正延到可见高台崖口。未改正式注册源：先分别保留宽度小幅调整的 v5/v3 隔离候选，再另存延长高地端的 v6/v4 候选，旧候选仍可按原报告重现。

这轮暴露了诊断器自身的独立错误：来源扫描早已从 Rules 编译器获取地面→高地顺序，但 32mm 路径诊断仍默认作者 `path[0]` 为高端。宽度候选下报告的 **82** 条路线因此不是可靠的新分母。诊断器现直接使用 `accessPoint.groundApproachPathMilli`；[同一宽度候选的全 20 图纠错报告](../build/ticket-24-semantic-ramp-clearance-v3_1-ordered-endpoints-v1/ramp-clearance-report.json)为 20/20 覆盖层编译、141 条检查、**80** 条有界路线候选。更早 68/68 terrain-only Rules 回执仍是历史执行事实，但其输入路径采用旧端点逻辑，不能作为当前几何准出或当前 80 条路线的证书。未为拿到绿色结果放宽底盘半径、碰撞或规则。

端点延到原图可见崖口后的*聚焦*证据：

| 隔离来源 | 32mm 有界坡道路线 | 对这些路线的真实地形 Rules/executor | 仍缺 |
| --- | ---: | ---: | --- |
| [Lost Temple v6](../build/ticket-24-semantic-ramp-clearance-v3_1-lost-temple-art-rim-candidate-v1/ramp-clearance-report.json) | 2/6 | [2/2 Apply](../build/ticket-24-semantic-ramp-rules-v3_1-lost-temple-art-rim-candidate-v1/rules-witness-report.json) | 神庙北/南 2 条局部没有完整 32mm 高台落点，东/西 2 条无可容纳底盘的入口网格中心；这只是有界诊断，不是连续空间不可能证明。历史官方任务/部署 3/5 通过、2/5 marker 重叠仍需新绑定重审。 |
| [Whirlwind v4](../build/ticket-24-semantic-ramp-clearance-v3_1-whirlwind-art-rim-candidate-v1/ramp-clearance-report.json) | 15/15 | [15/15 Apply](../build/ticket-24-semantic-ramp-rules-v3_1-whirlwind-art-rim-candidate-v1/rules-witness-report.json) | Grand Offensive 尺寸下仍无冻结的同规模官方任务/部署卡；真实单位 Speed、其它适用底盘、正式 Room/Replay 和 Web 尚未认证。 |

[两处最终候选的原图/规则线叠加](../build/ticket-24-v3_1-art-rim-candidate-review-v1/art-contact-report.json)已生成，来源端到高地栅格的超半宽量均为 0；人工查看裁片仅确认线大体落在可见坡口，不代替逐图美术准出。正式 Room V3.1 继续在精确任务审核后失败关闭，未热换旧房。两图各只验证其变化部分，没有重复已通过的其它 18 图规则器门，也不把两份聚焦报告拼装成全 20 图的正式结论。下一步应对 Lost Temple 中央神庙完整底盘侵蚀/坡口原图与官方 marker 冲突作同源诊断，先完成 Grand 同规模任务资料的来源判定，再做当前绑定下的任务/公平、打印 Speed、双向签名 Room/Replay、Web 截图。不得用路线长度夹具代替实际单位移动。

一次明确被权威规则否定的局部假设也须保留：[放宽落点诊断的失败报告](../build/ticket-24-semantic-ramp-rules-v3_1-lost-temple-standable-gate-corrected-v1/rules-witness-report.json)与 [Whirlwind 同项](../build/ticket-24-semantic-ramp-rules-v3_1-whirlwind-standable-gate-corrected-v1/rules-witness-report.json)显示，单看覆盖层 `blocksPlacement=false` 会把坡口片当成可落点，分别提议 4/6 和 15/15 路线；但真实 Special Terrain kernel 对全部新增终点返回 `SPECIAL_TERRAIN_ENDPOINT_OVERLAP_FORBIDDEN`，因为普通/不可通行地形上的**移动终点**另有比该显示字段更严格的合同。这个诊断放宽已撤回，未重跑先前通过的 2/2 和 15/15；旧红报告只作反例，不作新版路线或准出。中央神庙 2 条缺独立合法落点的判定恢复，东/西 2 条仍无入口网格中心。按三轮不收敛约束停止继续手调中央神庙源/规则，先提交清晰的原图—规则边界与终点合同审查，再作下一次有依据的修正。

只读进一步量化中央神庙：北、南入口的 V3.1 `ramp_gate` 分别是 3.00×0.75in、3.25×1.25in 的高台边缘矩形，南侧的 12 个作者局部格被包成 15 格外接片；东西口分别只有 2/1 个局部格。按规则器禁止非草地地形重叠终点的现行合同，25mm 与 32mm 的四个神庙坡道都为 **0 个独立高台落点**；25mm 虽在东/西各有 1 个候选入口中心，仍无法完成登台。这说明“只加密 0.25in 网格”不是修法。下次先核对原图中央神庙真实高台顶面与四侧墙/坡道的语义边界，再决定缩窄 V3.1 入口占地或修订高台源；不能把可视 `blocksPlacement=false` 当成 Rules 的移动终点许可。

本轮 `harnessLoopUsed=true`、`targetGames=[starcraft-tmg]`、`promptPackRoutes=[]`、`harnessToolsCalled=[Rules source compiler, V3.1 overlay, 32mm clearance, Special Terrain kernel/executor]`、`uiTraceEvidence=[two offline art crops]`、`agentDecisionEvidence=null`、`memoryTraceEvidence=null`、`trainingTraceCandidates=[]`、`rollbackOrDemotionRules=[source/art mismatch, any Rules rejection, task/fairness rejection, Room/Replay drift]`、`userVisibleChecks=[art crops only; no live Web]`。Provider/Room mutation/付费均 0，所有报告 `trainingTruth=false`。正式 T24 **53/75，尚余 22 组**；T23 **33/36（S248–250）**；T27 **5/6（S272）**；三条完整验收链 **0/3**。

## 中央神庙与任务点：把 22 个拒绝收敛为物理修复点（2026-10-01）

在冻结的官方任务/部署数据下，历史 22 个拒绝分成 **18 个任务标记碰地形**与 **4 个玩家侧/目标可达性失败**。18 个部署拒绝实际只涉及 **10 个不同的地图物理位置**：Lost Temple 2 处、Antiga Shipyard 1 处、Cloud Kingdom 4 处、Heartbreak Ridge 1 处、Ohana 1 处、Xel'Naga Caverns 1 处。后四组可达性是 Andromeda 2 种部署和 Antiga Shipyard 2 种部署；不能通过搬任务点或伪造通路解决。只读[物理修复点报告](../build/ticket-24-marker-repair-sites-v1/repair-sites.json)由当前 [75 组冻结报告](../build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/report.json)驱动；脚本对旧 marker 诊断的每行同时核对失败码与 binding hash，再按物理坐标去重，报告 hash `c6348e58…2ba8ae`。旧诊断文件共有 23 行，是早先基线，**不能直接把 23 当当前分母**。

Lost Temple 的两处原图/规则冲突为：PROVING GROUNDS 2 号任务点 `(36,12)in` 落在 `south_lake_system`，TYPHOON 1 号任务点 `(18,24)in` 落在 `northwest_water_system`；32mm 标记底盘与水体格实际重叠。它们在旧注册图和新中央候选里一致，非候选回归。早前 v4 水岸改动针对的是 *Hold Position* 的 `(42,12)in`，并未覆盖所有官方部署卡。这证明应从**五张冻结部署卡的所有任务点并集**设计水岸，而不是发现一个点就改一次。

当前四组可达性拒绝按当前失败行与旧[逐底盘诊断](../build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/reachability-diagnostic.json)的相同 binding hash 对齐后，32mm 的更早失败是部署入口：Andromeda/PROVING GROUNDS `player1=0` 个合法进入中心、`player2=34`；Andromeda/BREACH 双方 `0/0`；Antiga Shipyard/PROVING GROUNDS `0/10`；Antiga Shipyard/BREACH `0/0`。两张原图左右边是太空/虚空留白，绑定里对应 `void_west_band` 与 `space_west_edge`/`space_east_edge` 等不可通行域；冻结的 PROVING GROUNDS/BREACH 又要求从左右边进入。这是目前可见的**部署几何—地图艺术不适配**，不是 Agent、任务点或坡道规划的问题。后续目标不可达是零入口的连锁现象，不能先当成“高地坡道不够”处理。必须先把部署区轮廓与原图不可通行层/底盘完整边缘叠加，确认哪段边界吞掉全部入场位置；修订候选美术和规则后再用相同官方部署卡审计。

中央神庙的原图与 [Blizzard 官方 Lost Temple 图文](https://news.blizzard.com/en-gb/article/20930558/map-spotlight-the-lost-temple)、[官方旧地图图片](https://classic.battle.net/patch/map/old.jpg) 显示中央石质广场和四面墙，但单凭渲染图不能确证游戏瓦片的高度。原 v4–v6 将中央小圆区解释为高台，V3.1 四面坡道覆盖后，25/32mm 都没有独立合法高台落点。[裁片与逐坡口统计](../build/ticket-24-lost-temple-central-gate-diagnostic-v1/central-gate-report.json)证实这是源模型与入口分配的结构问题，不是单纯网格精度。于是另存隔离的 `lost-temple-semantic-geometry-candidate-v7.mjs`：仅去掉中央 1 高台＋4 崖线＋4 坡道，保留四面墙、其余水体、原图、正式任务坐标及全部旧版本；未改注册表/既有 Room。其[聚焦净空](../build/ticket-24-lost-temple-flat-center-candidate-v1/ramp-clearance-report.json)为剩余 2/2 坡道有 32mm 有界候选，[真实地形 Rules](../build/ticket-24-lost-temple-flat-center-rules-v1/rules-witness-report.json)为 2/2 Apply。但该候选的[五种冻结部署审计](../build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/lost-temple-candidate-retest.json)只有 **3/5**：仍是上面两处水域标记碰撞；这不是正式 Room/打印 Speed/Web 或美术通过。中央广场应采用平地解释还是保留并重绘为可落脚高台，待产品决定，不能自行晋级。

后续统一修复合同（先证据、后出图，不放松规则）：

1. 对每张地图读取同规模的冻结任务/部署全集，将重叠行去重为物理坐标，画出**标记的完整底盘圆**、水/虚空/墙的可见轮廓、规则轮廓与最近可站立陆地；记录当前源与 art hash。规则数据和美术必须是同一候选版本。
2. 在原图意象内设计最小可通行的岸、桥或平台；需要同时容纳底盘边缘、与可达陆地连接、保持双方到所有任务目标及部署入口的拓扑公平。四组可达性先修“部署区没有合法底盘中心”的入口，再复核到目标的通路，不能倒序只调坡口。不能仅在碰撞数据里挖一个孤立圆洞，也不能暗移官方任务点。若一张原图无法做到这些，应明确淘汰/替换该种子，不能硬算通过。
3. 隔离候选中同步修美术与规则轮廓，先单图执行标记/坡口/底盘门；只对变化的候选重跑五种部署与二十五组任务元数据。可达性四例在精确新几何下另做两图定向复核，不沿用旧网格失败。
4. 单图通过后才做有印刷 Speed 的双向签名 Room→Rules→Replay 与 Web 叠图/点击验收；最终才汇总 15 图 75 部署、五张 Grand 同规模任务来源状态和 20 图图集。历史 53/75 不在候选证据上直接增加。

本段 `harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[source/art overlay diagnostic, V3.1 32mm clearance, Special Terrain Rules/executor, frozen official five-deployment geometry audit]`；`uiTraceEvidence=[Lost Temple offline art crop only]`；`agentDecisionEvidence=null`；`memoryTraceEvidence=null`；`trainingTraceCandidates=[]`；`rollbackOrDemotionRules=[art-rules boundary mismatch, marker/base overlap, unfair topology, Rules rejection, Room/Replay drift]`；`userVisibleChecks=[source image and report; no live Web]`。0 Provider、0 正式 Room mutation，`trainingTruth=false`。

### Lost Temple 两处水岸的隔离美术试样（2026-10-01）

按已核对的两个官方坐标，用 imagegen 从现有 v4 原图做两次局部改图。首轮仅把西北标记中心改为陆地，南湖中心仍为蓝水；第二轮两个中心与约 19px 半径的审阅圆内多数/全部像素呈陆地色，但它在目标区域外也修改了约 **251,395** 个像素（按 RGB 总差 >48 的只读粗筛），所以整张生成图**不合格，不能替换地图**。保留该模型结果仅作局部素材。随后使用[局部化合成脚本](../scripts/support/ticket-24-lost-temple-imagegen-patch-composite-v1.mjs)将西北 `(512,341)px` 与南湖 `(1024,683)px` 附近两块椭圆形候选内容轻羽化合回原图，形成[可视候选 PNG](../build/ticket-24-lost-temple-marker-art-candidate-v1/lost-temple-shoreline-localized-candidate.png)。[合成记录](../build/ticket-24-lost-temple-marker-art-candidate-v1/localized-candidate-report.json)为原图外观仅在两块审阅区域内发生变化、约 62,381 像素变化、区域外 0；已目视看到局部水岸与纹理接缝，因此 **artAcceptance=false**。这尚不是经过轮廓提取的真实水域规则绑定；未将图片写入正式 assets 或改变任何任务、Rules、Room。不能用“中心像素已变色”替代完整圆周/连通性证据。

随后发现仓库另一隔离工作树已有 254-R8-17 的[三轮水岸检查点](../../ticket-24-slice-254r8-17-lost-temple/docs/ticket-24-slice-254r8-17-lost-temple-marker-shores-checkpoint-2026-09-28.md)：旧候选规则已把两枚实体标记的水域碰撞消掉，五部署达 **4/5**，却使 TYPHOON 双方到 markers 2、3 不可达；其 art v5-candidate-c 的两处岸线仍呈楔形，三轮视觉修复不收敛而停止。本轮纯图片试样没有超越它的 Rules/Room 证据。遵守三轮约束：**停止继续手调 Lost Temple 水岸像素/多边形**，先用原图分区和旧 v5 Typhoon 失败回执判定两枚新暴露任务点的连通性；若需更大版图修改，先做同一幅图全部五部署任务点及部署入口的拓扑设计，不能再只修眼前两枚圆盘。中央广场平地/高台产品选择及其旧版本保留另行处理。

## Fighting Spirit 单图正式准入试点（2026-10-01；未晋级）

选择注册 binding 不漂移、旧任务 5/5、当前 32mm 四坡道有界候选与地形 Rules 4/4 的 Fighting Spirit 作为**流程试点**，不以它代替 20 图最终验收。现有冻结任务诊断入口新增隔离的 `--candidate-overlay-v3`，仅对这张图执行一次五种官方部署 × 当前 V3.1 地形。 [逐部署报告](../build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/fighting-spirit-candidate-v3-retest.json)记录 5/5 均抵达 `SEMANTIC_ROOM_V3_RAMP_CLEARANCE_NOT_CERTIFIED`；这是前置语义证书/精确任务审计已经执行、正式 Room **尚未创建**，不是五种部署正式通过。5 组精确审计都满足现行预览策略所需的“两侧至少一种底盘进入、各目标至少一种底盘到达、至少一种底盘连通双方”，否则不会抵达该后置隔离门。旧的 `spatialReachabilityCertified` 是每种底盘都连通的更严诊断，在 4/5 部署为 false，不应覆盖用户已批准的 v2 准入语义。80mm 圆底盘与 40×100mm 长底盘在四处高地坡口均没有审计可用入口，后者在多处任务目标也不可达；这些限制需对军表/用户可见，不能谎称所有模型都可通行。

[打印速度约束的聚焦地形规则报告](../build/ticket-24-fighting-spirit-printed-speed-terrain-v1/rules-witness-report.json)从冻结官方 Marine 数据读得 Move Speed 4in；32mm 四条候选坡道路径分别约 1.458、1.250、2.415、1.500in，固定 4.000in 预算下地形 Rules/executor **4/4 Apply**。这排除了本例“仅因候选路径超出 Marine 印刷 Move 距离而失败”的假设，但该地形专用夹具尚未运行真实移动动作的难地形附加成本/已移动状态，也不是签名 Room Replay、双向通行或 Web 证据。报告保留 `printedUnitSpeedCertified=false`，避免把 Speed 上界试验冒充正式认证。

下一交付物应是**版本化单图坡道准入证书**：用相同 binding/art/overlay hash 固定每个声明可用的坡口和底盘，至少一组实际官方单位按真实动作预算从地面到高地及反向，权威 `createEnvelope→legalSpace→preview→apply→replay` 收据逐条通过；五部署同版精确任务/两侧公平、军表所含底盘可用范围和 Web 轮廓截图绑定同一证书。正式冻结入口只接受同版证书并复核关键输入，不使用 `4/4 terrain-only` 报告直接放开 V3 门禁；任何源/美术/覆盖层变化使证书失效。先完成 Fighting Spirit 试点，再把相同自动流程铺开 15 张有冻结任务卡的图；另五张 Grand 图仍需同规模官方任务来源或明确限用，不能借 Standard 卡。

本段 `harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[V3.1 semantic room freeze, five frozen deployment audits, official Marine data record, Special Terrain kernel/executor]`；`uiTraceEvidence=[Fighting Spirit source art inspection only]`；`agentDecisionEvidence=null`、`memoryTraceEvidence=null`、`trainingTraceCandidates=[]`；`rollbackOrDemotionRules=[hash drift, unsuitable base, failed official task/Speed/action/Replay, art-rule mismatch]`；`userVisibleChecks=[focused JSON reports; no live Web]`。0 Provider、0 正式 Room mutation、¥0；T24 仍 **53/75**、T23 **33/36**、T27 **5/6**、完整链 **0/3**。

## Fighting Spirit 正式移动探针纠错（2026-10-01；覆盖上节 4/4 的准入解释）

上节 4/4 是**当时给定路径**在 terrain-only Rules 夹具中的真实 Apply 回执，但路径的“地面起点”只按中心是否落入高地区域判断。真实交战位置推导却按**整个底盘是否接触可站立高地片**判断：西北路线原起点 `(10.125,26.375)in` 已与 `plateau_northwest:gate-1` 重叠，所以不能用该路径证明真实 Marine 从平地登台。修复共享[有界路径诊断器](../scripts/support/semantic-ramp-clearance-diagnostic-v1.mjs)：地面种子和地面段须让底盘与任何可站立高地片分离；从可达地面节点通过唯一声明入口跨进 gate 节点，再求高地落点。没有更改 32mm 半径、地图源、坡口宽度或权威规则。

[新单图报告](../build/ticket-24-semantic-ramp-clearance-fighting-spirit-base-v1/ramp-clearance-report.json)仍提出 4/4 条 0.25in 网格候选，但长度为 **5.000、8.250、5.578、4.750in**。按冻结官方 Marine **多模型 4in Move** 的一次新路径聚焦运行，[地形规则器/执行器报告](../build/ticket-24-fighting-spirit-base-aware-speed-v1/rules-witness-report.json)为 **0/4 Apply、4/4 `SPECIAL_TERRAIN_MOVEMENT_PLAN_INVALID`**。这不证明连续空间的最短合法路线也超过 4in；当前诊断器选的是靠近作者高端点的高地落点，不是按实际 Speed 求全局最短路。旧 1.458/1.250/2.415/1.500in 与旧 4/4 回执只作历史反例，**不再列作 V3 准入证明**。

[真实产品空间入口探针](../build/ticket-24-fighting-spirit-product-ramp-v1/probe-report.json)使用同一冻结来源及候选 V3.1 地形，隔离地从受伤只余一个模型的 Marine 出发，不创建签名 V3 Room。单模型的正式动作预算是 **7in**，与上面的多模型 4in 不可混用；Move 参数域可用，西北候选长 5in，但高地内部终点仍被 `SELECTED_SPATIAL_TERRAIN_ELEVATION_MISMATCH` 拒绝。因果链是：语义地图把高地内部放在 `officialTerrainHeightTierLedger`，`board.terrain` 只有坡道口和崖线；实际移动适配器以及交战图从 `board.terrain` 的支撑片推导高度，因而把内部终点视为无高地支撑。这是版本化**地形表面支撑接口**缺口，不是 Agent 选点或背景图的问题。此前那个假地面起点还在交战图处先报 `ENGAGEMENT_V2_ELEVATION_SUPPORT_MISMATCH`，新底盘起点修正后才显露终点问题。

下一次不要继续在单条路线或矩形边缘上试探；按三轮不收敛规则停止本轮验收循环，改为一次性实现以下同一合同，再只跑受影响的聚焦门：

1. 把冻结 V3 语义高地并集、`board.terrain` 坡口、底盘形状及唯一 access-point 合成一个**版本化表面支撑模块**。接口输入为签名地图版本与完整模型底盘；输出可站立高度、支撑证据及边缘/坡口碰撞，不得用中心点或独立局部矩形冒充全底盘。旧 V1/V2 房间严格保持原语义。
2. 实际移动、交战/射程、任务控制与 Web 空间查询共用该结果；在地图准入与真实动作间用同一源 hash。若任一消费者仍单独按 `board.terrain` 推高差，准入失败关闭。地形专用 Rules 夹具只提候选，不能单独签准入。
3. 对 Fighting Spirit 固定多模型与单模型官方速度分别求**最短有界合法动作**；地面→高地、高地→地面按 `createEnvelope→legalSpace→preview→apply→replay` 留存 Room 回执，再复核五部署/官方任务/美术轮廓/Web。20 图只在该接口被真实动作证明后按同一流水线推广，不做逐图硬编码。

本次 `harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[shared full-base clearance, official Marine printed-speed Special Terrain kernel/executor, selected-roster spatial Move enumeration/instantiation]`；`uiTraceEvidence=null`；`agentDecisionEvidence=null`；`memoryTraceEvidence=null`；`trainingTraceCandidates=[]`；`rollbackOrDemotionRules=[false ground start, full-base/surface mismatch, speed rejection, Room/Replay drift]`；`userVisibleChecks=[focused machine receipts; no live Web]`。这次 0 Provider、0 正式 Room 变更、¥0。正式 T24 **53/75**，T23 **33/36**，T27 **5/6**，三条完整链 **0/3**；Slice 254-R8-16 继续开放。

## V3.1 完整底盘支撑接口的第一层实证（2026-10-01；仍非正式准入）

上一节定位的“高地内部有台账、实际动作只读坡口片”已在一个[纯规则模块](../packages/rule-atoms/official-semantic-surface-support-v1.mjs)修复：输入冻结 V3.1 Room 版本与真实底盘，按证书中**精确格子并集**检查圆形或旋转矩形底盘是否整体处于高地；棋盘可站立片也要求完整底盘包含。高地格子不能用单个 0.25in 小格容纳整个底盘，但多个格子的无缝并集可以。标记台账为保证任务点唯一支撑会切出极窄缝，故模型表面使用同一冻结语义证书中的未切缝原格并集；台账 hash 与部署绑定仍须一致。旧 V1/V2 不启用该模块，不改旧房高差语义。交战图、实际选中军表空间移动与位移终点共用这一接口；旧的纯 `board.terrain` 推导不再用于 V3.1 终点高度。入口、碰撞、速度、任务/公平仍由各自现有权威规则检查，不把表面模块当作整条路径的合法性证明。

[接口聚焦门](../build/ticket-24-semantic-surface-support-v1/report.json)覆盖 4 个具体底盘案例：圆/旋转矩形完整处于相邻高地格并集为 `high`，中心在高地但底盘边缘/角越界为 `ground`；旧 V2 返回 null、冻结台账漂移拒绝。使用同一 Fighting Spirit 绑定与 V3.1 覆盖层的[隔离真实产品探针](../build/ticket-24-fighting-spirit-product-ramp-apply-v1/probe-report.json)中，伤亡后单模型 Marine 7in 预算的西北 5in 路线 `instantiate`＋`Apply` 均通过，终点 `(10.625,27.625)in` 的交战图表面再推导为 `high`，无棋盘支撑片 ID。这消除了上一轮同一输入的 `SELECTED_SPATIAL_TERRAIN_ELEVATION_MISMATCH`。探针从已接受的同源 V2 房间快照隔离替换候选 V3.1 地形/版本，**没有有效签名 V3.1 freeze、未创建 Room、未做 Replay**；它只能证明实际执行代码的局部高地接线可用，不能上报产品地图已准出。

当前待交付物保持三个不可混淆的层级：① 用真实速度与底盘按最短合法动作搜索四坡道，而非旧的“靠近作者高地端点”路线；多模型 Marine 4in 上轮候选 0/4 不代表无任何合法 4in 路线。② 为可用的坡道/底盘双向动作生成同 binding/art/overlay 的可审准入证书，并完成签名 Room 的 `createEnvelope→legalSpace→preview→apply→replay`。③ 再复核五部署任务公平和 Web 图层，逐图扩到 20 张；旧 V3 guard 不因这一局部实证解除。

本段 `harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[versioned full-base surface derivation, selected-roster spatial enumeration/instantiate/apply, engagement surface derivation]`；`uiTraceEvidence=null`；`agentDecisionEvidence=null`；`memoryTraceEvidence=null`；`trainingTraceCandidates=[]`；`rollbackOrDemotionRules=[old-room semantic change, certificate/ledger drift, base-overhang admitted as high, Room/Replay mismatch, art-rule mismatch]`；`userVisibleChecks=[focused JSON receipt only; signed Room and Web pending]`。0 Provider、0 正式 Room mutation、¥0，正式 T24 **53/75**、T23 **33/36**、T27 **5/6**、三条完整链 **0/3**。

## Fighting Spirit 四坡道最短局部动作（2026-10-01；候选未晋级）

旧路径搜索把作者标注的地面端当作一次移动的起点，又选离作者高地端最近的落点；这回答的是“沿画线走到远处”，不是“相邻棋子能否一回合通过坡口”。[新版共用诊断器](../scripts/support/semantic-ramp-clearance-diagnostic-v1.mjs)保留作者地面端到坡口的可达性校验，但本次动作从与坡口相邻、完整底盘合法的平地开始，以 Dijkstra 求经唯一 access point 到完整底盘高地落点的最短 0.25in 网格路径。它仍是离线有限网格候选，不宣称连续空间最优，也没有让不可接近坡口的孤立平地凭空入场。

[四坡道路径报告](../build/ticket-24-fighting-spirit-shortest-base-aware-v1/ramp-clearance-report.json)长度依次为 **2.25 / 2.75 / 3.061 / 2.25in**，作者地面端连通性全部为 true。基于同报告的冻结官方 Marine **多模型 4in** [地形 Rules/executor](../build/ticket-24-fighting-spirit-shortest-4in-terrain-v1/rules-witness-report.json)为 **4/4 Apply**。上一节 5–8.25in 的四条候选仍是当时路线选择策略的可复现结果，不能拿它们的 0/4 宣称四坡道无法在 4in 内通过；新版 4/4 同样只是地形/单底盘层，不包含多模型剩余棋子的站位与完整编队动作。

[实际产品上坡](../build/ticket-24-fighting-spirit-shortest-product-v1/probe-report.json)与[实际产品下坡](../build/ticket-24-fighting-spirit-shortest-product-reverse-v1/probe-report.json)保持同一 `bindingHash=d0e3368…` 与 `overlayHash=bf1150a…`，对受伤后单模型 Marine 的正式 Move 参数域，四条上坡 4/4、逆向下坡 4/4 完成 instantiate＋Apply；终点交战图分别确认为 `high` 与 `ground`。该单模型动作预算为 **7in**，不可代替多模型 4in 的整队位置证明。首次全四坡探针因为直接把模型移到新起点，却没有同步推导 `adjacentAccessPointIds`，报 `ENGAGEMENT_V2_ACCESS_POINT_ADJACENCY_MISMATCH`；这是探针状态不自洽，按新位置用交战图真实推导邻接后，只改探针并一次重验通过，没有降低入口条件。

这些动作仍在隔离的候选状态里，没有签名 V3 Room、Referee Replay 或 Web 截图。**正式 V3 拒绝门保持关闭**。下一交付物必须把四坡道、可用底盘/不可用底盘、当前官方任务/部署、美术/规则版本及真实动作收据合成可复核准入证书；接入工厂后再用签名 Room 双向 Replay 核验，不以这些 JSON 直接宣布图集晋级。此后才能运行 20 图同合同矩阵并修剩余物理失败点。

本段 `harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[Dijkstra full-base ramp clearance, official Special Terrain kernel/executor, selected-roster Move enumerate/instantiate/apply, engagement surface derivation]`；`uiTraceEvidence=null`；`agentDecisionEvidence=null`；`memoryTraceEvidence=null`；`trainingTraceCandidates=[]`；`rollbackOrDemotionRules=[authored-ground approach disconnected, speed/formation failure, false access adjacency, signed Room/Replay mismatch, art-rule mismatch]`；`userVisibleChecks=[four-route and forward/reverse JSON reports; no live Web]`。0 Provider、0 正式 Room mutation、¥0；T24 **53/75**、T23 **33/36**、T27 **5/6**、完整链 **0/3**。

## V3.1 坡道准入与首个签名 Room 动作（2026-10-01；试点未晋级）

这节覆盖上节“V3 正式拒绝门始终关闭”的时间状态。正式冻结入口现在**只在 V3.1 显式提供完整坡口候选路线时**调用[版本化准入模块](../packages/product-composition/official-semantic-ramp-admission-v1.mjs)：先对照同一冻结 binding 与 overlay、逐坡口唯一 access point，再从冻结官方单位与 P2P 底盘数据取得 Marine 32mm 和单模型印刷 Move 7in；完整底盘必须在起点清离升高地形、终点完全处于证书高地格并集，且四口上下行每一条都重新经过官方 Special Terrain 规则器。候选 JSON 的成功标志不受信；缺候选路线、来源/覆盖层变更或规则器拒绝仍不能冻成 V3 房间。旧 V1/V2 路径不经此逻辑。

[聚焦报告](../build/ticket-24-fighting-spirit-v3-admission-v1/admission-report.json)记录当前 Fighting Spirit 注册 binding `d0e3368…`、V3.1 overlay `bf1150a…` 四坡口 **8/8 双向规则证明**和工厂首次接受。随后在**两间内存验收 Room**中，以同一有效 V3 freeze、内部一致的伤亡后单模型 Marine 状态，西北坡口分别执行上坡、下坡的 LegalSpace→Preview→Confirm→Apply→Replay：两条 Ed25519 收据、状态 revision 1、Replay 匹配，模型终点分别被交战图判为 `high`/`ground`。首轮签名探针的冻结数据根路径配置错误，随后合成伤亡状态缺少 Supply/剩余生命同步，最后凭证标签引用错误；这些都是验收夹具修正，未放宽地形或动作规则。整个验证没有模型 Provider 调用，费用 ¥0；冷启动与权威动作构建耗时明显，后续性能工作需单列。

准入证书标记 `signedRoomActionProved=false`，因为它自身只覆盖官方地形规则器；签名 Room 的两条动作是外层独立验收。内存 Room 不证明 SQLite 重启持久性；验收起点是预置的伤亡后状态，并非从写表、部署、受击合法推进到此。其他三口尚无签名 Room 收据，四口全部 8/8 仅为规则器与先前隔离产品 Apply 证据。五种冻结部署当前 V3 同版正式矩阵、80mm/40×100mm 底盘限用的用户显示、美术轮廓与 Web 截图、20 图批量修复仍待完成；注册地图目录与历史 Room 不改，历史正式分母保持 **53/75、余 22**，Ticket 23 **33/36**、Ticket 27 **5/6**、完整三链 **0/3**，本 Slice 不关闭。下一步先把 Fighting Spirit 剩余坡口签名/持久化与五部署结合，随后按相同准入模块推进当前任务可用的地图；Grand 同规模来源缺口保持隔离。

随后把相同候选路线交给五种冻结 Standard 部署的当前 V3.1 精确任务审核，[独立 5/5 报告](../build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/fighting-spirit-candidate-v3-admitted-retest.json)记录 GAUNTLET、PROVING GROUNDS、ACROPOLIS、BREACH、TYPHOON 全部 `semantic_geometry_certified`，0 拒绝；每条都有自己的 Room freeze hash 与相同坡道 admission hash。旧“未提供准入路线”的红报告不覆盖。这五条是官方任务/进场**几何**，关联的 25 条任务×部署元数据并非 25 场已运行房间。历史 53/75 为旧版几何分母，当前 V3.1 同版只实证 Fighting Spirit **5/75**；不能相加，也不能宣布图集晋级。

同一西北坡口上下行又在 [SQLite 验收 Room](../build/ticket-24-fighting-spirit-v3-sqlite-v1/admission-report.json)各执行一次签名 Move；两间数据库各在 Apply 后关闭、用**同一个进程内临时加密密钥**重开，状态 hash 与 Replay 均一致。该结果把内存型 Room 的持久化疑问缩小到密钥管理/跨进程重启与完整对战流程，而不是宣称已完成这些事项。规则入口、全部四坡口和五部署证书未变；整轮工厂＋两间签名 Room＋重开回放用时超过三分钟，未作阶段分解，不把它归咎于单个 Agent 决策。验收只在本地发生，0 Provider/¥0，旧房未热换。

进一步将同一个聚焦脚本扩展为 `--all-gates`，输出到**独立目录**，没有复跑旧两口已绿命令。[全四口八方向签名报告](../build/ticket-24-fighting-spirit-v3-all-gates-sqlite-v1/admission-report.json)为 8/8：八个互异 `accessPointId/direction` 组合共用同一 `roomFreezeHash`/准入 hash，八条 Ed25519 Apply 收据、终点升降正确、每个 SQLite 库关闭重开后状态与 Replay 匹配。模型 Provider 0、`trainingTruth=false`。这证明本图四个坡口的**单模型 Marine 真实动作传输链**，但局面仍是预置伤亡后状态，不是合法部署、受击、伤亡再行走的连续对局；多人模型 4in 完整队形、Web 规则—美术轮廓、其它底盘的显式限用及另外 19 图仍待验。Fighting Spirit 不晋级。接下来优先补真实对局前缀和用户可见的底盘/地形边界，别再重复已通过的八口局部动作。

本次 `harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[V3.1 Standard Room factory, per-gate LegalSpace/Preview/Confirm/Apply, SQLite reopen and signed Replay]`；`uiTraceEvidence=null`；`agentDecisionEvidence=null`；`memoryTraceEvidence=null`；`trainingTraceCandidates=[]`；`rollbackOrDemotionRules=[any gate/direction missing or signed Replay mismatch, legal deployment prefix failure, base-profile disclosure gap, art-rule boundary mismatch]`；`userVisibleChecks=[eight action receipts and freeze parity; Web pending]`。

Blue Storm `ramp_tr_west` 用 R8 源 `fb609c11…`/V3.1 overlay `9fe3039f…`复核：默认 0.25in 网格旧队列的可达入口计数为 3；本轮现行诊断代码重算为 12，但高地连接均为 0。旧/新计数属于不同时间的诊断算法输出，不混作规则回归。新增单图可选节点输出与 0.125in 细采样，25/28/32mm 底盘的「可达入口 20/20/22；合法高地落点 87/79/46；入口可达落点 **0/0/0**」；[原图叠加](../build/ticket-24-blue-storm-tr-west-nodes-art-v1/blue-storm-ramp-crop.png)用橙/绿底盘圆显示两组被狭窄颈部隔开。证据为[0.25in 单图](../build/ticket-24-blue-storm-tr-west-clearance-nodes-v1/ramp-clearance-report.json)与[0.125in 三底盘](../build/ticket-24-blue-storm-tr-west-125mm-grid-v1/ramp-clearance-report.json)。这是源轮廓/实体净空的结构性嫌疑，而非连续空间必然无路或官方 Rules/任务准出；先按美术与官方任务审查实际颈宽、允许底盘及对称性，再决定修源或明确限用，禁止求路器穿墙/自动放宽。R8 与旧 Web gallery 索引仍是不同 binding hash，不把局部签名 Room 当正式上架。

本段 `harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[semantic R8 source/overlay compiler, base-aware bounded-grid clearance diagnostics, original-art overlay]`；`uiTraceEvidence=[annotated source art only; no Web Room screenshot]`；`agentDecisionEvidence=null`；`memoryTraceEvidence=null`；`trainingTraceCandidates=[]`；`rollbackOrDemotionRules=[any source/art discrepancy, official task asymmetry, missing Rule/Room witness, or gallery binding mismatch blocks promotion]`；`userVisibleChecks=[Blue Storm annotated crop and 0.125in three-base report]`。没有改 Agent 策略或真实 Room。

隔离 Fighting Spirit V3.1 又补了真实房间到当前 Expo Web 的一段连续证据：[房间报告](../build/ticket-24-fighting-spirit-v3-real-web-room-deploy-v1/acceptance-report.json)以同一 `d0e3368d…` 源/`bf1150a4…` overlay 和工厂重算的四坡口 admission 建 Standard 2000 Room；官方回合开始、先手选择、`player1-goliath-2` 合法部署共三条签名动作，Replay 3/3、revision 3。[规则地形关闭](../build/ticket-24-fighting-spirit-v3-real-web-room-deploy-v1/browser-evidence/fighting-spirit-real-battle-web.png)与[开启](../build/ticket-24-fighting-spirit-v3-real-web-room-deploy-v1/browser-evidence/fighting-spirit-real-battle-terrain-on.png)两张当前导出 Web 房间截图显示地图背景、五个任务点、一个 Goliath 底盘和 750 个地形片切换；page error 0。最小验收服务未挂副官/Bot/status，六个预期 404 被单独记录为 Medium；不能当完整人机服务准出。目视只能确认背景与棋子加载；截图可视范围偏向地图上半部，750 片边界仍是稠密格线，未对整图美术—规则边界逐段验收。此举证明合法部署→Web 投影而非合法受击减员→坡道动作连续历程，也未把候选从旧图库索引上架。

该段 `harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[V3.1 Standard factory, legalSpace, preview, confirm, apply, signed Replay, current Expo Web room projection]`；`uiTraceEvidence=[two browser-evidence PNGs; one unit and 750 terrain toggle]`；`agentDecisionEvidence=null`（部署位置由确定性合法队形求解器选出，非大模型策略）；`memoryTraceEvidence=null`；`trainingTraceCandidates=[]`；`rollbackOrDemotionRules=[binding/overlay mismatch, replay mismatch, missing legal deployment, broken map asset, or unreviewed art-rule boundary prevents promotion]`；`userVisibleChecks=[Goliath on art-backed board, five markers, terrain toggle, no page errors]`。

本段 `harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[official frozen unit/base bundle, complete V3 ramp admission kernel, Standard 2000 Room factory, selected-roster Move LegalSpace/Preview/Confirm/Apply, signed in-memory Room Replay]`；`uiTraceEvidence=null`；`agentDecisionEvidence=null`；`memoryTraceEvidence=null`；`trainingTraceCandidates=[]`；`rollbackOrDemotionRules=[missing/changed route source, any Rules rejection, full-base endpoint drift, Room receipt/Replay mismatch, formal task or art mismatch]`；`userVisibleChecks=[admission JSON and two signed action receipts; SQLite/Web pending]`。
