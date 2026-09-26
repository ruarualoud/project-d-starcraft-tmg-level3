# Ticket 24 / Slice 254-R8-9 — 同版语义地图几何进入真实 Room/Rules 路径的最窄接线 + Lost Temple 权威证据 + 20 图同路由加载矩阵

2026-09-25。承接 `1530e58`(20/20 预览登记)。本片按续工指令独立完成:
同版本(v3/v2 登记绑定)语义地图几何进入**真实 Room/Rules 路径**的最窄接线,
Lost Temple 至少一条受墙/崖阻止、一条坡道可通过、一条地形效果的**权威**
(真实 Rules 核/执行器)证据;再评估其余 19 图是否能同路由加载,逐图列出
状态与 advisory。**预览登记不是产品准出**:本片证据仍属集成候选接线层,
Room 工厂正式摄入语义几何(共享主线文件)是 Codex 集成决策,本文 §5 给出
具体补丁/文件清单与阻塞,本片不越界修改。

不变量:0 Provider、0 网络刷新、0 官方数据刷新、0 凭据读取、0 Rules/Authority/
Client Domain/source-data/action 合同修改;预存脏文件
`scripts/verify-ticket-24-slice-254r7-map-gallery-browser-v1.mjs` 与 tmp 原样保留;
不重跑已通过的旧门禁;trainingTruth 全 false。

## 编号计划(先冻结,再按序实施)

1. **接线支持模块** `scripts/support/ticket-24-slice-254r8-9-semantic-room-overlay-v1.mjs`
   (新增,纯组合、零主线修改):已登记语义绑定 → `compileOfficialCompetitiveMap
   SemanticRulesGeometryV1` 编译格几何 → **Room 板面契约件**:
   - 不可通行(水体/结构)逐合并格 → 官方 `createOfficialTerrainPieceV1`
     impassable 件(协议条目按核的 impassable 派生合同:有邻接层对、无接入点);
   - 草地/掩护逐合并格 → grass(size 2)/ ordinary(size 1)件;
   - 可站立高地 → **崖缘环带件**:区域 0.25in 格网的边界格,坡道闸口胶囊
     (外放 1in 安全边)覆盖的格并入对应"闸口件"(ordinary/可站立/size 3 +
     该坡道编译接入点,connects ground:high),其余环带格按行游程合并为
     impassable 崖体件;台地内部不成件(站立面由高度层台账表达)——这与
     核的既有语义一致(端点不得重叠非 grass/ramp 件、跨层必须经接入点);
   - 官方 `createOfficialSpecialTerrainAgreementV1` 协议、`createOfficialTerrain
     HeightTierLedgerV1` 台账行(不可通行 + 高地格,英寸)、
     `finalizeOfficialMissionMarkerPlacementV1` 任务点重放(缝上双支撑则
     如实记录核阻塞,9.3 直核兜底);
   - 全程 hash 封缄的**覆盖回执**(bindingHash/semanticRulesGeometryHash/
     件数分类统计/被替换字段清单/陈旧证书标注)。
2. **LT 聚焦门** `scripts/verify-ticket-24-slice-254r8-9-semantic-room-wiring-v1.mjs`:
   A 覆盖构建(绑定 hash 对登记) → B 真实 Standard-2000 Room 工厂启动
   (mapConfiguration sc1_lost_temple_v1)+ 覆盖 → C 核上下文验收探针
   (`certifyOfficialSpecialTerrainPlanV1` 开阔地短移,内部全量验证件/协议)
   → D **阻止证据**:地面路径横穿水体格 → `SPECIAL_TERRAIN_IMPASSABLE_
   MOVEMENT_FORBIDDEN`;地面→高地无接入点 → `SPECIAL_TERRAIN_ACCESS_POINT_
   REQUIRED`;错配接入点 → `..._INVALID`;恒定地面横穿崖缘环带 → 阻止
   → E **坡道可通过**:神庙南坡道接入点 ground→high 核认证通过,再走
   **执行器闭环**(openPending→enumerate→instantiate→apply,真实状态变更:
   模型坐标/elevation 更新) → F **地形效果**:草地 LOS 批量评估
   (grassAssessments 非空 + visible false)+ 无草地对照 visible true
   → G Room 持久化(丢弃 sqlite)+ Agent 房间背书空间查询
   → H 任务点台账结果 + 9.3 直核 → I 命名截图(桌面 1500×1050 + 390×844,
   证据路径标注,绑定 hash 双侧一致,390 无横向溢出)。
3. **20 图同路由加载矩阵** `scripts/verify-ticket-24-slice-254r8-10-map-room-load-matrix-v1.mjs`:
   每图 overlay 构建 + 官方工厂合同验证 +(Standard 尺度 9 图)真实 Room
   启动 + 核探针;Skirmish(6)/Grand Offensive(5)如实记
   `room_scale_not_bootable_via_standard_factory`(Skirmish-500 工厂不接
   mapConfiguration、Grand Offensive 任务卡几何不在现行卡束——均为既存
   主线边界,非本片缺陷);联登记 advisory,出逐图状态表。
4. **中文验收报告**(本文档补全)+ 提交(每子片一个局部提交,不推送)。

## 结果(2026-09-26 完成)

### 0. 断点恢复与工厂慢点分析(回应"300 秒超时")

上一会话两次 `createOfficialStandardRoomInitialStateAuthorityV1` 完整启动探针在
300 秒前台 Bash 上限被杀,并非工厂本身超过预算。新增分阶段计时探针
`scripts/support/ticket-24-slice-254r8-9-factory-timing-probe-v1.mjs` 实测:

| 阶段 | python | lost-temple |
| --- | --- | --- |
| source lock 载入 | 2.6s | 2.0s |
| adapter catalogue | 0.7s | 0.5s |
| two-layer compile | 1.2s | 1.1s |
| **工厂启动(含冻结认证)** | **107.8s** | **77.1s** |

结论:工厂启动单图约 80–110 秒(地图无关的 Standard-2000 装备/名冊/认证包构建
占主导);旧会话把"两次完整启动 + 认证 + 截图"塞进一个 300s 前台调用才超时。
本片做法:门禁脚本内部只做**一次**真实启动,并改为脱离前台上限的有界运行
(日志 + 报告文件),不空等。证据:
`build/ticket-24-slice-254r8-9-diagnosis/probe-sc1_python_1_3_v1.json` /
`probe-sc1_lost_temple_v1.json`。

### 1. 修复:overlay 闸口单元分配(本接线层,0 主线改动)

首次构建 LT overlay 失败 `SEMANTIC_ROOM_OVERLAY_GATE_UNREACHABLE:
central_temple_mound:semantic:temple_ramp_east`:神庙丘台地仅 3.5×2.5in,四条
编译坡道接入点足印(+1in 胶囊)两两覆盖全部崖缘格,先到先得的贪心分配把环岛格
全部耗尽。已把分配改为确定性三段式:唯一候选先配 → 每闸口保留距自有接入点
足印最近且相交的格(核要求件/接入点相交;必要时从仍保留相交格的捐赠闸口调换)
→ 其余候选格归最近闸口 → 胶囊外缘格回落为崖体件。LT 构建通过:1249 件
(impassable 296 / grass 518 / cover 270 / 闸口 6 / 崖缘环带 159),6 个坡道闸口
全部可达。

### 2. LT 聚焦门 14/14(真实 Room/Rules/Agent 证据)

`scripts/verify-ticket-24-slice-254r8-9-semantic-room-wiring-v1.mjs` 一次通过
(修复后 rerun 一次;报告
`build/ticket-24-slice-254r8-9-semantic-room-wiring-v1/semantic-room-wiring-report.json`,
reportHash `51cbce63627e13d623ea3290f21f15fcfe6b23eab8bbaefc7578f0fbe3ae4404`):

- **A** overlay 绑定 hash 钉住已提交登记表(`759314e9…`,lost-temple v3);
- **B** 真实 Standard-2000 工厂启动(mapConfiguration `sc1_lost_temple_v1`,
  80.7s),启动后应用 overlay;manifest 编译/冻结 hash 与诊断探针逐位一致;
- **C** 核上下文验收:真实 overlay 板面上一次开阔地短移认证,一次性验证全部
  1249 件 + 协议(`terrainInteractions == 1249`);
- **D 阻挡(真实 overlay 房间态,注入同一封存批次的官方 Marine 棋子)**:
  - D1 地面路径横穿西北水系 → `SPECIAL_TERRAIN_IMPASSABLE_MOVEMENT_FORBIDDEN:
    northwest_water_system`;
  - D2 地面→神庙丘顶无接入点 → `SPECIAL_TERRAIN_ACCESS_POINT_REQUIRED`;
  - D3 同一穿越路径声明错配接入点(西坡道)→ `SPECIAL_TERRAIN_ACCESS_POINT_INVALID`;
  - D4 恒定地面横穿北台地崖缘环带 → `SPECIAL_TERRAIN_IMPASSABLE_MOVEMENT_
    FORBIDDEN:north_plateau:rim-1`;
- **E 坡道连通**:
  - E1 神庙南坡上、北坡下穿越认证通过,`accessPointUses` 依次为
    `semantic:temple_ramp_south`(ground→high)/`semantic:temple_ramp_north`
    (high→ground);
  - E2 **执行器闭环直接在真实 overlay 房间态上运行**
    (openPending→enumerate→instantiate→apply):北台地坡道攀爬应用后模型落到
    (28.125, 32.125) 且 `elevation: "high"`,`lastSpecialTerrainRulesResolution
    .planHash` 与 pending 选择一致;
- **F 地形效果**:草地 LOS 批量评估 — 穿过 `central_jungle_ring:grass-61` 的
  视线 `visible: false` 且该件在 `blockingTerrainIds`;对照(同一对模型、移除
  草地后按核的 LOS 适配转 ordinary)`visible: true`;
- **G** overlay 房间态持久化至一次性 sqlite 并经真实 Agent 房间背书空间查询
  (`space.inspect_relationships`)读取,持久化协议 hash 与 overlay 协议一致
  (`b30d457b…`);
- **H** 任务点层:**如实失败关闭** — 见 §3;
- **I** 命名截图 4 张(桌面 1500×1050 与 390×844 各一张语义叠加、一张关界对照),
  UI 侧 bindingHash 与核侧一致,390px 无横向溢出,0 浏览器错误。

探针态注入的 Marine 棋子来自同一封存开发批次(71/69/48);真实房间态的源锁溯源
存于 Authority 依赖而非状态字段,执行器探针态以**同一**封存审计作投影字段(已在
脚本注释与报告中声明)。全程 0 Provider、0 网络、0 凭据、0 主线/Rules 修改,
trainingTruth 全 false。

### 3. High 调查:LT 任务点 2 × 南湖(结论:本片范围内不可合法修复,证据齐全)

**测量结论:冲突是美术真实的,不可通过收紧轮廓合法消除。**

1. 直接核:`finalizeOfficialMissionMarkerPlacementV1` 对不可通行支撑**硬性失败**
   (`DEPLOYMENT_GEOMETRY_MISSION_MARKER_IMPASSABLE_OVERLAP`),官方核**不存在**
   任务点迁移程序;任务点坐标系经源数据确认为 bottom_left,解释无歧义。
2. 像素级诊断(仅诊断、非游戏规则真相):对**语义工作之前已提交**的分割源图
   `lost-temple-display-v2.png`(画廊美术,非由几何生成)用工具链自身的
   色相/饱和/纹理规则测量,任务点 2 中心像素 hsv(223°,0.62,0.31) 蓝带,
   81 格补丁 61 格蓝带;局部纹理 7.39,比南湖锚点 (764,254)=10.47、中段
   11.51、西北水系 10.70 **更平滑** — 按工具链"平滑蓝=water_like"规则即水体。
3. 几何量:任务点 2(归一化 777.8,333.3)在南湖外环内,**距边界 29.3 归一单位**
   (≈1.6in),超出工具链软性边界的 ±16 单位评审收紧容差 — 即使最大合法收紧也
   无法把该点移出水面。
4. v2(美术真实)与 v3(桌面重设计)同样冲突 → 非重设计回归,继承自原始语义测绘。

**结论与可选裁决路径(均属 Codex/产品裁决,本片不越界)**:
a. 官方任务增设"任务点落在不可通行地形时最小位移至合法地面"规则(改 Rules
   核,主线决策);
b. 经人工评审局部修正美术+轮廓(美术为已提交生成原件,需新授权);
c. LT 在语义地形下从 Hold Position 任务池隔离(登记 fail-closed)。
在此之前 LT 保持:接线层同路由可加载 + Hold Position 任务点层 fail-closed。
等价证据链:真实房间启动(B)+ overlay 任务点层在真实 overlay 态上失败关闭(H)。

### 4. 20 图同路由加载矩阵(逐图状态)

`scripts/verify-ticket-24-slice-254r8-10-map-room-load-matrix-v1.mjs` 一次通过
(修复非 Standard 9.3 口径后 rerun 一次;报告
`build/ticket-24-slice-254r8-10-map-room-load-matrix-v1/matrix-report.json`,
reportHash `da420328fb24aad84c6556bc0e2ad1cc3cb362d63d809166a3cc45943264f7a9`)。
等价性声明:每图跑工厂**地图相关段**的同一批函数与共享输入(两层编译 → 房间冻结
认证 → 冻结验证)+ 同一 overlay 构建 + 真实核上下文验收;地图无关段(约 80s)各图
逐位相同,已由 LT 完整启动证明一次。andromeda 另用**完整工厂启动**复核,同样失败于
`certifyAndFreezeOfficialCompetitiveMapForRoomV1` 内部同一点 — 证明矩阵段与真实
工厂路由一致。

| 图 | 尺度 | overlay 件数 | 核验收 | 房间冻结 | 9.3 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| lost-temple | Standard | 1249 | ✓ | ✓ | **点 2 冲突(§3)** | same_route_loadable |
| python | Standard | 986 | ✓ | ✓ | clear | same_route_loadable |
| daybreak | Standard | 1241 | ✓ | ✓ | clear | same_route_loadable |
| tau-cross | Standard | 796 | ✓ | ✓ | **点 5 冲突(中心水池,同 §3 类)** | same_route_loadable |
| andromeda | Standard | 989 | ✓ | ✗ BALANCED_TERRAIN_LARGE_ACCESS_POINT_UNREACHABLE | clear | room_freeze_failed(既存主线两层认证缺陷,完整工厂复核同码) |
| antiga-shipyard | Standard | 697 | ✓ | ✗ BALANCED_TERRAIN_QUADRANT_DISTRIBUTION_FAILED | clear | 同上 |
| circuit-breakers | Standard | 477 | ✓ | ✗ 同 QUADRANT | clear | 同上 |
| cloud-kingdom | Standard | 426 | ✓ | ✗ 同 QUADRANT | clear | 同上 |
| fighting-spirit | Standard | 734 | ✓ | ✗ BALANCED_TERRAIN_CENTRE_SIGNIFICANT_MISSING | clear | 同上 |
| blue-storm / destination / heartbreak-ridge / match-point / ohana / xelnaga-caverns | Skirmish | 328/744/907/200/628/435 | ✓ | ✗ COMPETITIVE_MAP_ROOM_SCALE_MISMATCH | n/a(非 Standard 口径) | room_scale_not_bootable_via_standard_factory(既存主线边界,明确标注不冒充通过) |
| abyssal-reef / frost / metalopolis / shakuras-plateau / whirlwind | Grand Offensive | 777/438/1044/1229/1090 | ✓ | ✗ SCALE_MISMATCH 或 ROOM_CERTIFICATION_INELIGIBLE | n/a | 同上 |

汇总:**20/20 语义 overlay 均被真实规则核接受**(协议 + 全件验证);Standard 9 图中
4 图同路由可加载、5 图倒在既存两层冻结认证(与语义 overlay 无关,已用完整工厂复核);
非 Standard 11 图如实标注尺度边界。9.3 任务点公平性:Standard 口径 7 图 clear,
LT 点 2 / Tau Cross 点 5 两处美术真实水体冲突(High,待裁决 §3)。

### 5. 给 Codex 的集成缝(具体)

- 接线模块 `scripts/support/ticket-24-slice-254r8-9-semantic-room-overlay-v1.mjs`
  输出 `rows`(板面件)+ 官方协议 + 台账行 + 闸口索引 + hash 封缄回执;
  `applySemanticTerrainOverlayToRoomStateV1` 替换 `board.terrain /
  specialTerrainAgreement / accessPoints` 并标注陈旧字段(旧两层冻结证书/台账/
  任务点/manifest hash);
- 工厂正式摄入点:`official-standard-room-factory-v1.mjs` 660–668 行
  (`certifyAndFreezeOfficialCompetitiveMapForRoomV1` 之后)——由 Codex 决定是否让
  Room 冻结直接消费语义几何;
- 待裁决:§3 任务点裁决(a/b/c);5 张 Standard 图的既存两层冻结认证缺陷
  (BALANCED_TERRAIN_* 四类);神庙丘顶无净空 advisory(台面全被闸口件覆盖,
  核禁止端点落在 ordinary 件上 — 穿越已证,停顶不可,供集成评审)。

### 6. 验证回执

| 命令 | 退出码 | 覆盖 |
| --- | --- | --- |
| `node scripts/verify-ticket-24-slice-254r8-9-semantic-room-wiring-v1.mjs` | 0(第 3 次运行;前两次分别修复源锁投影字段、H 改为如实 fail-closed 断言) | §2 全部 14 检查 |
| `node scripts/verify-ticket-24-slice-254r8-10-map-room-load-matrix-v1.mjs` | 0(第 2 次运行;首次后修复非 Standard 9.3 口径) | §4 全部 20 图 |
| `node scripts/support/ticket-24-slice-254r8-9-factory-timing-probe-v1.mjs sc1_andromeda_1_2_v1` | 1(**预期失败**:完整工厂在同一路由点抛同一 BALANCED_TERRAIN 码,作为等价性复核证据) | §4 等价性 |

未重跑任何历史已通过门禁(20/20 预览、r3/r4/r5/r7 等均保持原样)。
预存脏文件 `scripts/verify-ticket-24-slice-254r7-map-gallery-browser-v1.mjs`
原样保留未提交。0 Provider 调用、¥0、0 网络、0 凭据、0 主线/Rules/官方数据修改。
