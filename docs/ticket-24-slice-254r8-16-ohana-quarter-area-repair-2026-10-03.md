# T24 / S254-R8-16：Ohana 中央源修正与真实象限审核

## 当前结果与恢复入口

最新隔离候选为 `ohana-semantic-geometry-candidate-v5.mjs`，基于**当前注册 V3 / display-v2**，不是历史 V2。只修中央石苑：可见石墙仍不可通行，院内植被与地面不再整块封死；未改原图、海岸、高地、九坡道、官方任务坐标、注册索引或在途 Room。

[五部署正式几何审核](../build/ticket-24-ohana-courtyard-disjoint-v5/task-area-admission-report.json)：**2/5 冻结、3/5 拒绝**，报告 hash `59ce9443ee75153aa9dd927ec175d93b966d9f4ba1388c61ae1b7071c98f10ec`。

| 部署 | 结果 | 剩余原因 / 新证据 |
| --- | --- | --- |
| CHAR PLAINS | 拒绝 | 双方固定 marker1 不可达；不再误拒西南象限 |
| FRONTIER | 拒绝 | 固定 marker1；player2 无有效进场/与对方不连通，后续目标随之失败 |
| AGRIA VALLEY | 拒绝 | 双方固定 marker1 不可达 |
| ABANDONED CAMP | 几何冻结 | 9 坡口 × 双向 18 条官方单 Marine 地形准入；完整象限政策 |
| DIRT SIDE | 几何冻结 | 同上，独立官方部署冻结 |

这两个冻结不是签名 Room 动作、SQLite/Replay/Web 或完整对局。每个冻结中的坡道准入使用官方单 Marine **7in**预算，不冒充多模型整队 **4in**。当前候选 [9/9 净空提案](../build/ticket-24-ohana-courtyard-disjoint-v5/ramp-clearance-report.json)的 hash `ba4682ad2ba83685923b7c987924925c0217c2bb336c604ea1dd44d656792423`；binding `391d47097b44c88ae578b14da854dd17c42662327cdf0b219fb5c327a1caae7d`，overlay `890344808ee40afd113105fcd9dddcf8a8f603301c68361585607c3dad03cd4e`。

[中央原图—候选源放大叠图](../build/ticket-24-ohana-courtyard-disjoint-v5/courtyard-art-trace-crop.png)：灰白为可见石墙，绿色为院内植被。它是离线源审核图，不是用户 Web 验收截图；未宣称全图美术准出。

## 实际修复，不降低合法性

1. `official-competitive-map-semantic-geometry-v1.mjs` 可选保留 `rasterResolutionMilliInches=125`，仅允许不可通行多边形；旧源不附默认字段，旧 binding 不变。
2. `official-competitive-map-semantic-rules-adapter-v1.mjs` 按该显式精度编译细石墙并标记 1.1.0；默认仍 0.25in/1.0.0，高地仍 0.25in。原细墙在粗格下覆盖比 1.979 触发真实失败，不靠画粗墙或关闭覆盖门。
3. `official-competitive-map-spatial-reachability-v1.mjs` 加纯诊断：最近可达点、附近孤立落点及可选网格。没有 sink 时不做该工作，诊断不进入权威审计体。
4. 同模块新增**完整底盘在象限面积内**的可选目标；来自权威 `official-standard-mission-runtime-v1.mjs::whollyWithinQuarter` 的几何口径，不要求距象限中心三寸或看见中心。圆形用真实半径，矩形仍用保守外接圆；不凭空建立通路。
5. `official-competitive-map-semantic-room-freeze-v1.mjs` 仅显式 `semanticTerrain.quarterTargetPolicy=whole_base_area_v1` 启用新审计 2.1.0，并将政策与四面积写进冻结；旧政策、旧房默认不变。官方 marker/entry、碰撞和 Rules 准入仍严格。
6. 现有 task verifier 支持 `--quarter-target-policy=whole_base_area_v1`，只用于明确的单图精确候选。
7. 新 2.1.0 输出被公共 verifier 的旧版本列表拒绝，已用 `verify-ticket-24-whole-quarter-audit-contract-v1.mjs` **先红后修，再绿一次**。这是具体输出—读取合同故障的窄回归；不代表地图/单位部署全验证。

## 断路证据与本轮错误更正

[当前注册 V3 定点报告](../build/ticket-24-ohana-current-v3-target-diagnostic-20261003-v1/target-diagnostic.json)，hash `90a6b28466cd153659e663185d62ce5507743279ed980a9fd7b38b2561f2219d`，读取路线报告记录的确切 sourceModule，并核对该输入版本再诊断：CHAR PLAINS marker1 `(6,6)in` 控制范围内双方可达中心 0，局部合法但断开中心各 66，最近可达点 `(13.13,8.13)in` 距中心 7.441in。不是此处的 LOS 拦截。与此同时双方各有 **134 个**完整 32mm 底盘可进入的西南象限中心，直接反证“中心探针失败等于整个象限不可达”。[当前地形/网格叠图](../build/ticket-24-ohana-current-v3-target-diagnostic-20261003-v1/target-geometry-overlay.png)。仍为生产保守网格证据，不是连续空间不可能证明或整队移动。

本轮曾错误硬编码历史 V2 定点输入，并在此基础上产出 candidate-v3；该旧基准只有 8/9 路线，不能与当前 V3 的 9/9 比成回归。旧报告及 candidate-v3 保留并隔离，**不得用于当前准出或再续调**。candidate-v4 已换正确父版本、9/9，但源类别重叠而失败；candidate-v5 分离植被/墙、合并连续南墙，源类别冲突解除。这些失败原样保留，不改成通过。

另有两项诊断错误已纠正：初版填色错读 milli-inch 字段，修展示时直接使用保存 JSON，未重跑图搜索；像素比对混用 RGB/RGBA 导致假不等，统一去 alpha 后当前/历史中央 crop 的 243,375 个 RGB 样本完全相同。当前 V3 默认 binding/overlay 的断言已执行并与先前报告相同；同一调用随后因通道错误退出，不称那条整命令已绿。没有再跑不相关全量门。

## 下一具体交付物与禁止重复

1. 输出当前候选下三个拒绝部署的官方进场段/marker1/全底盘组件叠图，确定西南岸线与 FRONTIER player2 入口的实际通路缺口；若需桌面适配，必须原图和源同步，不移动官方 marker、放宽底盘或偷换输入版本。不要重跑本候选已绿九坡道或两已绿冻结。
2. 将已接受的 ABANDONED CAMP / DIRT SIDE 冻结进入实际持久 Room，取得合法部署、完整单位坡道、Replay 和 Web 证据；不得把本报告的 factory 几何冻结当产品动作。
3. 按同一版本化政策处理其他地图；五 Grand 图仍缺同规模冻结任务来源，不借 Standard 卡。地图选择器只在逐图准出后推广。
4. 最终地图之后再接同军表有/无计划终局 A/B、T27 两种写表/计划稳定性和复盘。

历史 **53/75**、Fighting Spirit V3.1 保留 **5/75**、本候选新政策 **2/5**分别记账，不能宣布同版本全图 7/75 已认证或任何新完整地图通过。T24 Slice 开放；T23 **33/36**（S248–250），T27 **5/6**（S272）；完整三链 **0/3**。本轮 Provider **0 / ¥0**。未启动子代理/K3、未更新官方数据、未安装/推送/提交。

Harness：`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[saved source/route read, semantic compiler, production task graph, official Room geometry freeze, official ramp admission, public audit verifier, offline art renderer]`；`uiTraceEvidence=offline source/diagnostic PNG only`；`agentDecisionEvidence=null`；`memoryTraceEvidence=project checkpoint only`；`trainingTraceCandidates=[]`、`trainingTruth=false`。回退/降级：输入版本、实际墙轮廓、正式任务、Rules/Replay 任一不符则候选继续隔离。用户可见检查是源叠图和分部署拒绝原因，不声称已可在 Web 使用。
