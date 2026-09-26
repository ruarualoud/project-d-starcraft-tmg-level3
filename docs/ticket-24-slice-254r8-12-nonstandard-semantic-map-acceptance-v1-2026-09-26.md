# Ticket 24 / Slice 254-R8-12 — 11 张非 Standard 图语义地形准出:Skirmish 6 正式准出 + Grand Offensive 5 官方数据阻塞核实

2026-09-26。承接 `80155fb`(R8-11 九张 Standard 图正式准出)。本片目标:剩余
11 张非 Standard 图在**各自官方任务与尺寸**下完成 Room、Rules、Agent 地形接线
与网页截图验收;不得用 Standard 任务硬套。

用户授权(2026-09-26):美术地形轮廓与规则几何一致;部署区、任务点、底盘通行
与公平性按现有官方审计,不要求所有底盘全连通;每张实际启动房间、加载规则、
查询 Agent 可读地形,保存桌面及窄屏截图并人工检查边界;仅对本次改动运行一次
对应聚焦验证,已通过门禁不重跑;只让 Critical/High 阻塞,Medium 记录;三轮不
收敛即停止报告;保留预存脏文件
`scripts/verify-ticket-24-slice-254r7-map-gallery-browser-v1.mjs`;不动 T23/T27;
不推送;若量大先完成 Skirmish 6 正式准出再继续 Grand Offensive 5。

## 官方任务与尺寸核实(2026-09-26,全部来自现行官方数据束,非推断)

来源:`official-faction-army-eligibility-data-bundle-v1.mjs`(尺度定义)、
`official-mission-deployment-draft-data-bundle-v1.mjs`(任务/部署卡)、
`official-competitive-map-tabletop-adapter-v1.mjs`(逐图尺度与覆盖)、
`official-competitive-map-mission-compatibility-v1.mjs`(矩阵不变量)。

官方尺度定义(军备资格束):
- Skirmish:36in × 36in,矿产 ≤ 1000(现行为 500 配方)。
- Standard:36in × 54in,矿产 ≤ 2000(R8-11 已准出,本片不涉及)。
- Grand Offensive:36in × 72in,矿产 > 2000。

官方任务/部署卡(开发批次卡束):
- Standard:任务 5(Divide and Conquer / Frontlines / Gather the Resources /
  Hold Position / Supply Drop),部署 5(GAUNTLET / PROVING GROUNDS /
  ACROPOLIS / BREACH / TYPHOON)。
- Skirmish:任务 5(同名 Skirmish 变体),部署 5(CHAR PLAINS / FRONTIER /
  AGRIA VALLEY / ABANDONED CAMP / DIRT SIDE),每部署几何 **3 个任务点**
  (卡束合同 `skirmish_deployment_cards_define_markers_1_2_5_only`)。
- Grand Offensive:**0 张任务卡、0 张部署卡**;
  卡束明示 `unsupportedCurrentDraftEngagementScales: ["Grand Offensive"]`;
  兼容矩阵不变量 `grandFormalTaskRoomsBlockedUntilOfficialGeometry: true`
  (grandPreviewOnlyMaps = 5)。

逐图核实(adapter 权威字段):

| 图 | seedId | 尺度 | 桌面尺寸(in) | 官方任务几何覆盖 | 房间任务 |
| --- | --- | --- | --- | --- | --- |
| blue-storm | sc1_blue_storm_1_2_v1 | Skirmish | 36×36 | official_exact | Hold Position (Skirmish) + CHAR PLAINS(工厂钉定) |
| destination | sc1_destination_1_1_v1 | Skirmish | 36×36 | official_exact | 同上 |
| heartbreak-ridge | sc1_heartbreak_ridge_2_2_v1 | Skirmish | 36×36 | official_exact | 同上 |
| match-point | sc1_match_point_1_4_v1 | Skirmish | 36×36 | official_exact | 同上 |
| ohana | sc2_ohana_v1 | Skirmish | 36×36 | official_exact | 同上 |
| xelnaga-caverns | sc2_xelnaga_caverns_v1 | Skirmish | 36×36 | official_exact | 同上 |
| abyssal-reef | sc2_abyssal_reef_le_v1 | Grand Offensive | 72×36 | scale_exact_task_geometry_not_in_current_cards | **现行官方卡束无任务几何** |
| frost | sc2_frost_le_v1 | Grand Offensive | 72×36 | 同上 | 同上 |
| metalopolis | sc2_metalopolis_v1 | Grand Offensive | 72×36 | 同上 | 同上 |
| shakuras-plateau | sc2_shakuras_plateau_2_0_v1 | Grand Offensive | 72×36 | 同上 | 同上 |
| whirlwind | sc2_whirlwind_v1 | Grand Offensive | 72×36 | 同上 | 同上 |

结论:
- Skirmish 6 图具备 official_exact 任务几何,正式任务房间路径存在;房间任务
  采用 Skirmish-500 工厂钉定的官方 Skirmish 任务/部署(Hold Position
  (Skirmish) + CHAR PLAINS),与 R8-11 Standard 准出采用工厂钉定
  (Hold Position + GAUNTLET)同一解释。
- Grand Offensive 5 图的**对应任务在现行官方数据中不存在**。伪造任务点 =
  修改官方数据(禁止);套 Standard/Skirmish 任务 = 用户明示禁止的硬套,且
  桌面尺寸不匹配(几何绑定 fail-closed 于 COMPETITIVE_MAP_ROOM_SCALE_MISMATCH)。
  因此 Grand Offensive 的"任务房间"层属官方数据阻塞(High,外部条件),
  本片只交付不伪造官方数据即可认证的部分并如实报告阻塞。

## 子片清单(按序实施,每片一个局部提交)

1. **S1 — Skirmish-500 工厂 semanticTerrain opt-in 接线**
   (`packages/product-composition/official-skirmish-500-room-factory-v1.mjs`):
   镜像 R8-11 Standard 工厂接线:`mapConfiguration.semanticTerrain` 存在时走
   `certifyAndFreezeOfficialCompetitiveMapSemanticRoomV1` 语义冻结(官方协议 +
   任务点无缝支撑 + fail-closed 任务点放置 + official_task_geometry 可达性审计
   + 语义地形证书),manifest 指向语义冻结 hash;`mapConfiguration` 存在但无
   `semanticTerrain` → fail closed(旧两层矩形不变量不适用于真实美术地形,
   不为 Skirmish 新设该路径);**无 `mapConfiguration` = 默认路径逐字节不变**。
   authority 校验器按冻结 schema 分支(9 件→语义件数,7 件 balancedTerrainCertified
   → semanticTerrainCertified,同 Standard 工厂先例)。回归对照:默认启动
   receiptHash 钉定改动前实测值 `55d2e5136e4f…`(见 §验证回执)。
2. **S2 — Skirmish 6 图准出门禁**(新增
   `scripts/verify-ticket-24-slice-254r8-12-skirmish-semantic-room-acceptance-v1.mjs`,
   有界脱机一次运行)。每图(登记钉定绑定):
   ① 真实 Skirmish-500 工厂 semanticTerrain 启动 → ② 冻结验证 + manifest
   绑定 → ③ 真实核上下文验收(协议 + 全件,36×36 探针窗口)→ ④ 3 个任务点
   全部合法放置(官方核,零迁移)→ ⑤ 可达性审计政策三元组 true(严格全连通
   如实报告不强迫)→ ⑥ 公平签名 0 非对称硬失败 → ⑦ 房间持久化(一次性
   sqlite)+ Agent 房间背书空间查询 ok → ⑧ 执行器闭环地面→高地坡道攀爬
   (有坡道图;无坡道如实 skipped_no_ramp)→ ⑨ 截图(桌面叠加/关界 +
   390px,bindingHash 双侧一致,390 无横向溢出)。回归对照:无语义配置默认
   启动 receiptHash 与 S1 钉定值逐位一致。
   若某图任务点落在不可通行美术地形:按 R8-11 LT v4 / TC v3 先例做**局部
   修订**(美术与规则轮廓同步、登记重算、任务点坐标与任务规则零改动),
   每图一个独立子提交,三轮不收敛即停止报告。
3. **S3 — Grand Offensive 5 图官方数据阻塞核实 + 可认证层**
   (新增聚焦脚本,有界脱机一次运行)。每图:① 登记钉定绑定 → ② 语义规则
   几何编译 + overlay 构建 → ③ 官方可达性审计(`map_topology_preview`
   权威级 —— 这是现行官方审计对 Grand Offensive 图的唯一适用层级,部署区
   锚点 + control/contest 目标,全套底盘 profile)→ ④ 公平签名 0 硬失败 →
   ⑤ 桌面/390px 截图(bindingHash 一致)→ ⑥ 用与 Skirmish 相同的工厂入参
   实测启动,记录 fail-closed 阻塞码(证明阻塞在官方数据层而非接线缺陷)。
   阻塞结论写入本片报告与 CURRENT_WORK.md;不伪造任务点、不硬套其他尺度
   任务、不新建 Grand Offensive 任务卡数据。
4. **S4 — 收口**:本报告补全结果、CURRENT_WORK.md 追加检查点。每子片一个
   局部提交,不推送。

## 准出标准(全部满足才报准出)

**Skirmish 6(正式准出)**
- 6/6:真实 Skirmish-500 房间经 semanticTerrain 路由启动成功;3/3 任务点官方核
  放置合法(零坐标迁移);核上下文验收通过;可达性政策三元组 true(严格全连通
  如实);公平签名 0 非对称硬失败;房间持久化 + Agent 查询 ok;有坡道图执行器
  闭环真实 Apply;3 张命名截图 bindingHash 双侧一致、390 无溢出。
- Skirmish 默认路径回归对照通过(receiptHash 逐位不变)。
- 如有局部修订:美术/规则同版、公平签名不回退、可辨识度保留。

**Grand Offensive 5(阻塞核实,不冒充准出)**
- 5/5:绑定/overlay/拓扑官方审计/公平签名/截图全部通过并留存证据;
  任务房间阻塞码逐图记录(官方数据缺失,非接线缺陷);
  明确列出 High 阻塞与解除条件(官方 Grand Offensive 任务/部署卡进入数据束,
  需用户明示的官方源刷新指令)。

**通用不变量**
0 Provider、0 网络、0 凭据、0 Rules 原子/官方数据修改、trainingTruth 全 false;
预存脏文件原样保留;历史已通过门禁不重跑;只让 Critical/High 阻塞,
Medium 记录;三轮不收敛即停止报告。

## 结果(收口,2026-09-26)

**合同修正(用户裁定 2026-09-26)**:旧"五底盘外接圆/原地转弯全入场"矩阵
(`everyBaseEntersBothSides`)只是逐底盘**诊断**,不是所有地图硬门。真正硬门:
规则 Size 4.6 通行、**选定阵容**真实底盘合法入场两侧并可达全部官方任务点、
公平性 0 非对称硬失败;用户明确不要求所有底盘全连通。已落地:语义地形证书
政策 v2(硬腿 = 每侧至少一种现役底盘可入场 + 每个必需目标至少一种底盘可达 +
至少一种底盘连通两侧;五底盘矩阵如实记录为诊断,永不强迫);v1 证书保留其更
严格记录并可继续验证。提交 `81de9f1`。

**XelNaga Caverns(art-true v2,登记 737628f5)**:SE 水岸拓水支**三轮不收敛,
用户裁定停止**;生成器脚本原样保留为失败证据,不得再为该诊断指标修图或扩大
水岸。修正后硬门诊断(`build/ticket-24-slice-254r8-12-xelnaga-hard-gate-diagnostic-v1/`):
旧合同 fail-closed `SEMANTIC_RULES_REACHABILITY_FAILED` 留证;选定
Skirmish-500 阵容真实底盘(round_32mm,从真实启动房间实测)两侧入场 + 3 个
官方任务点全可达;任务点不在 impassable;公平 0 硬失败 →
**无真实硬失败,矩阵记 Medium**(round_80mm / rectangle_40x100mm 红方入场
见证 0,如实诊断)。

**S2 — Skirmish 6 图正式准出:6/6 通过**(提交 `ac9ed9d`,门禁 8/8,
reportHash `9f250d98…9e02297`)。每图:真实 Skirmish-500 工厂 semanticTerrain
启动(政策 v2 冻结)→ 3/3 官方 CHAR PLAINS 任务点官方坐标零迁移放置 → 修正
政策硬腿全 true → 选定阵容 round_32mm 两侧入场 + 全目标可达 → 核上下文验收
(真实启动状态全件)→ 房间持久化(一次性 sqlite)+ Agent 房间背书空间查询
ok → 执行器闭环地面→高地真实 Apply(destination 爬的正是 v4 迁位的
ramp_mesa_sw)→ 公平 0 硬失败 → 3 张命名截图 ×6(18 张,bindingHash 双侧
一致,390 无溢出)。回归对照:默认启动 receiptHash 钉定 `55d2e5136e4f…`
逐位一致。五底盘矩阵诊断:xelnaga false(其余 5 图 true);严格全连通如实
记录不强迫。过程中三处接线缺陷各修复一次即收敛:match runtime 增量接纳
Skirmish 房间形态(Standard 路径逐字节不变)、数据接线审计接受 Skirmish 工厂
的 `officialGameplayDataBundle` 键、坡道探针移植 R8-11 修复版算法(旧探针
milli/inch 双重换算使全部落点出界;有界全闸门搜索一次通过)。

**Destination v4**(提交 `653834b`):ramp_mesa_sw 迁位至美术可见的东北角
走道臂,美术像素零改动;登记钉定 v4(e17223ec);生成器修复 binding 哈希与
成稿一致性;工厂启动政策三元组 true、任务点零迁移、公平 0 硬失败。

**S3 — Grand Offensive 5 图:官方数据阻塞核实完成**(提交 `ca7701b`,门禁
7/7,reportHash `1a283c8b…973833d7b`)。现行官方卡束复核:
`unsupportedCurrentDraftEngagementScales` 含 Grand Offensive(0 任务卡、
0 部署卡),兼容矩阵 `grandFormalTaskRoomsBlockedUntilOfficialGeometry: true`
(grandPreviewOnlyMaps = 5)。每图:登记钉定 + 编译 + overlay +
map_topology_preview 官方可达性审计(现行官方数据对该尺度唯一适用层级,修正
政策腿 true;shakuras-plateau / whirlwind 五底盘诊断如实 false)+ 公平 0 硬
失败 + 3 张命名截图 ×5(15 张,bindingHash 一致)。与 Skirmish 相同工厂入参
实测启动,5/5 fail-closed `SKIRMISH_500_ROOM_COMPETITIVE_MAP_SCALE_MISMATCH`
——阻塞在官方数据层而非接线缺陷。**High 阻塞(外部条件)**:Grand Offensive
正式任务房间须待官方 Grand Offensive 任务/部署卡进入数据束,需用户明示的官方
源刷新指令;本片未伪造任务点、未硬套其他尺度任务、未新建卡数据。

**通用不变量**:0 Provider、0 网络、0 凭据、0 Rules 原子/官方数据修改;
trainingTruth 全 false;预存脏文件
`scripts/verify-ticket-24-slice-254r7-map-gallery-browser-v1.mjs` 原样保留未
入库;历史已通过门禁(R8-11 及之前)未重跑;仅 Critical/High 阻塞(GO 官方
数据阻塞为唯一 High,外部条件),Medium 均记录;三轮不收敛即停(XelNaga 拓水
支已按此停止)。
