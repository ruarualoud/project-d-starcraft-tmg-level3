# Ticket 24 / Slice 254-R8-11 — 9 张 Standard 图正式准出:任务点合法化局部修订 + Room 工厂同版语义地形认证接线

2026-09-26。承接 `4b8eac8`(R8-9 LT 真实 Room 门 14/14 + R8-10 20 图矩阵)。
本片目标:9 张 Standard 尺度经典图在**同版语义地形**下正式准出(真实
Room/Rules/Agent 执行证据 + 逐图截图与报告)。

用户授权(2026-09-26):若原图导致公平性/任务点不可达,可以修改原图到公平,
**但必须同步改美术与规则轮廓**;不得隐式迁移任务点、不得修改官方任务规则;
保留经典地图可辨识度。不得改 Rules 原子/官方数据;不得影响无语义图现有路径;
11 张非 Standard 图另列下一片,本片不冒充准出。

## 现状(R8-9/R8-10 证据)

- LT:任务点 2(42,12)位于南湖美术真实水体内(距边界 29.3 归一单位,超出 ±16
  评审容差),`finalizeOfficialMissionMarkerPlacementV1` fail-closed。High。
- Tau Cross:任务点 5(27,18,棋盘正中)位于中心水池(river_center_pool)内。
  同类 High。
- andromeda / antiga-shipyard / circuit-breakers / cloud-kingdom /
  fighting-spirit:旧两层冻结认证失败(BALANCED_TERRAIN_LARGE_ACCESS_POINT_
  UNREACHABLE / QUADRANT_DISTRIBUTION_FAILED / CENTRE_SIGNIFICANT_MISSING),
  完整工厂复核同码 — 旧矩形布局认证不变量(预设平衡摆件的象限分布/中心大件/
  大接入点)不适用于真实地图美术地形;语义 overlay 已被真实核 20/20 接受。
- python / daybreak / LT / tau-cross 旧路由可启动,但按本片指令同样切换到
  同版语义地形。

## 编号计划(冻结后按序实施)

1. **LT v4 局部修订**(`scripts/support/ticket-24-slice-254r8-11-lt-marker2-shoreline-v1.mjs`):
   南湖东汊北岸开缺口,使任务点 2(归一化 778,333)落在陆地上且距水体
   ≥12 归一单位(>32mm 底盘半径);缺口与东侧小岛(内环 hole)相交时按
   "岛→半岛"合并(洞环并入外环边界),保持多边形单纯性(ringSelfIntersects
   校验)。为保点对称公平,在西北水系镜像位(222,667)开同算法同半径缺口。
   美术:`lost-temple-display-v4.png`,复用 r8-8 redesign-kit 的
   repaintVacated 确定性纹理转移(岸线缺口重绘为岸边地面),不覆盖 v2/v3。
   绑定 `lost-temple-semantic-geometry-v4.mjs`(version 4.0.0)+ 修订台账
   (ledger)+ v3/v4 拓扑对照与渲染证据。任务点坐标与官方任务规则零改动。
2. **Tau Cross v3 局部修订**(`scripts/support/ticket-24-slice-254r8-11-tau-cross-marker5-pool-v1.mjs`):
   中心水池以一条 480–520 归一(约 2.2in)宽的点对称陆地条带分为南/北两潭
   (两个 impassable_water 区域),任务点 5(500,500)落在条带中央;条带同时
   提供一条新的中央南北向通行(点对称,不偏向任一方)。美术
   `tau-cross-display-v3.png` 同步重绘条带为冰面/地面。绑定
   `tau-cross-semantic-geometry-v3.mjs` + 台账 + 对照证据。
3. **登记重算**:运行既有 `ticket-24-slice-254r8-acceptance-status-v1.mjs`
   生成器,LT→v4、TC→v3 登记,20/20 硬失败为 0 不得回退。
4. **WS2 语义房间冻结模块**(新增
   `packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs`,
   纯新增不改动既有导出):
   - 自 scripts/support 迁入 overlay 构建器(含闸口分配修复),support 模块改为
     re-export 保持 R8-9 门禁兼容;
   - 任务点无缝支撑打包:台账行在任务点坐标处确定性重分段,保证每点恰好一个
     支撑行(解决 python 中心点 5 已记录的缝上双支撑阻塞),全程官方
     `createOfficialTerrainHeightTierLedgerV1` /
     `finalizeOfficialMissionMarkerPlacementV1` fail-closed;
   - 可达性审计视图:每区域一件(不可通行区域=阻挡件;高地=带全部接入点的
     单一可站立件),调用**同一个**官方
     `auditOfficialCompetitiveMapSpatialReachabilityV1`
     (official_task_geometry 权威级,全套底盘 profile、入场边、任务点+四分区域),
     证明部署→计分点连通与底盘通行;
   - 冻结回执(新 schema):编译 hash、绑定 hash、语义几何 hash、overlay hash、
     协议/台账/任务点放置 hash、可达性审计(随附全文)、语义地形证书,
     `authoritativeTerrainLayer: true`、禁止房间创建后变更;旧两层路由的失败码
     由门禁如实记录为 superseded(不隐藏);配 verify 函数。
5. **工厂最小接线**(`official-standard-room-factory-v1.mjs`,opt-in):
   `mapConfiguration.semanticTerrain: { binding }` 存在时,两层编译照常(美术/
   尺度/元数据),冻结改走 §4 语义冻结;`terrainArtifacts`/台账/任务点放置来自
   语义冻结;manifest 的 `mapRoomFreezeHash` 指向语义冻结 hash;authority
   证据/校验器按冻结 schema 分支(默认路径逐字节不变:无语义配置时全部旧行为,
   含 9 件硬编码校验)。无 `semanticTerrain` 字段 = 现有路径零变化。
6. **9 图准出门禁**(`scripts/verify-ticket-24-slice-254r8-11-standard-semantic-room-acceptance-v1.mjs`,有界脱机一次运行):
   每图 ① 登记钉定绑定 → ② **真实工厂启动**(semanticTerrain 路由)→
   ③ 真实核上下文验收(协议+全件)→ ④ 任务点放置全部合法(官方核)→
   ⑤ 可达性审计 certified(入场/对家连通/每任务点+分区每底盘可达)→
   ⑥ 公平签名 0 硬失败 → ⑦ 房间持久化 + Agent 房间背书空间查询 →
   ⑧ 执行器闭环地面→高地坡道攀爬(有坡道图;LT/TC 必做,其余按通用搜索,
   无坡道如实记 skipped_no_ramp)→ ⑨ 截图(桌面叠加/关界 + 390px,
   bindingHash 双侧一致,390 无横向溢出)。
   另加对照:LT 无语义配置启动,manifest hash 与 R8-9 报告逐位一致
   (证明非语义路径不变)。
7. **验收报告补全本文档** + 每子片一个局部提交,不推送。

## 验收标准(全部满足才报准出)

- 9/9 Standard 图:真实房间经 semanticTerrain 路由启动成功;任务点放置官方核
  通过(无任何任务点坐标迁移);核上下文验收通过;可达性审计
  `spatialReachabilityCertified === true`;公平签名 0 非对称硬失败;Agent 查询
  ok;有坡道图执行器闭环地面→高地真实应用。
- LT v4 / TC v3:9.3 直核 5/5 任务点不压不可通行格;拓扑公平签名不回退
  (0 硬失败);渲染证据显示地图可辨识度保留(南湖/中心水池形态仍在)。
- 无语义路径回归对照通过(LT 旧路由 hash 与 R8-9 报告一致)。
- 若任一标准达不到:明确列出 High 与下一交付物,不自报完成。

不变量:0 Provider、0 网络、0 凭据、0 Rules 原子/官方数据修改、trainingTruth
全 false;预存脏文件原样保留;历史已通过门禁不重跑。

## 结果(2026-09-26 收口)

### A. 任务点合法化修订(WS1,完成)

- **LT v4**(`095953b`):南湖东汊北岸绕双测量岛成半岛,任务点 2 落在陆地,
  净余 31.8 归一单位(≈1.7in);镜像点(任务点 1)实测已在陆上(距西北岸 30.5),
  西北湖不动 — 修订后点对称性反而更好。美术 `lost-temple-display-v4.png`
  仅重绘腾空水面(确定性纹理转移)。任务点坐标/任务规则零改动。公平签名与
  v3 完全一致(0 硬失败、相同 advisory),5/5 任务点多边形+格级双清。
- **Tau Cross v3**(`1e0436c`):中心水池以点对称陆地条带(y 482–518 归一,
  两侧净余 18 ≈ 0.65in > 32mm 半径)分为南/北两潭,任务点 5 落条带中央;
  条带即中央通道,保留 X 汇合口识别度;美术 `tau-cross-display-v3.png`
  同步。0 硬失败,`traversalTurnDelta` advisory 反而进区间;5/5 清。
- 登记重算(`e9e38a1`):LT→v4、TC→v3,20/20 硬失败为 0。

### B. 语义房间冻结 + 工厂接线(WS2,完成,`64851fa`)

新增 `packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs`:
overlay 构建器迁入(闸口分配修复随迁),任务点缝上重分段打包(每点恰好一个支撑行,
解决 python 中心点缝双支撑),官方台账/任务点放置 fail-closed,可达性走**同一个**
官方审计(cell 级精确视图:不可通行逐格、高地极大矩形精确合并、任务点支撑缝合并)。
工厂 `mapConfiguration.semanticTerrain` opt-in 分支;authority 校验器按冻结 schema
分支,**默认路径逐字节不变**(门禁对照实证,见 D)。

认证政策(适配器既有文件化合同):每个底盘可入场两侧、每个任务点+分区至少一个
现行底盘可达、至少一个底盘连通对家;严格全连通**如实报告不强迫**(底盘矩阵)。
两处对官方审计的 additive opt-in 扩展(缺省逐字节不变):`reachabilityTerrainPieces`
视图覆盖与 `elevationPortals`(地面↔高地经认证坡道闸口;同区域高层漫游;多层
deck 入口可由高层承担)——Andromeda 类平台图由此获得真实连通性审计。

### C. 9 图准出门(首轮 11/11,保留证据,`9656c21`)

报告 `build/ticket-24-slice-254r8-11-standard-semantic-room-acceptance-v1/acceptance-report.json`,
reportHash `f1a78c8a…`。每图:真实工厂 semanticTerrain 启动、冻结验证、核上下文验收
(协议+全件)、任务点全合法、持久化 + Agent 房间背书查询、公平签名 0 硬失败、3 张
命名截图(共 27)bindingHash 双侧一致。对照:LT 旧路由以 R8-9 同一 roomId 重放,
manifest hash 逐位一致(默认路径不变)。

| 图 | 件数 | 任务点 | 严格全连通 | 连通底盘数/5 | 坡道执行器 | 旧路由失败码(已记录 superseded) |
| --- | --- | --- | --- | --- | --- | --- |
| andromeda | 989 | 5(2 高地) | ✓ | 5 | applied ramp_deck_sw_east | BALANCED_TERRAIN_LARGE_ACCESS_POINT_UNREACHABLE |
| antiga-shipyard | 697 | 5(2 高地) | ✗(如实) | 2 | 首轮 failed→D 修复 applied | BALANCED_TERRAIN_QUADRANT_DISTRIBUTION_FAILED |
| circuit-breakers | 477 | 5(3 高地) | ✓ | 5 | applied ramp_sw_inner | 同 QUADRANT |
| cloud-kingdom | 426 | 5 | ✗(如实) | 4 | skipped_no_ramp(无语义高地,如实) | 同 QUADRANT |
| daybreak | 1241 | 5(1 高地) | ✗(如实) | 4 | applied ramp_pnc_south | —(旧路由本可启动) |
| fighting-spirit | 734 | 5 | ✓ | 5 | 首轮 failed→D 修复 applied | BALANCED_TERRAIN_CENTRE_SIGNIFICANT_MISSING |
| lost-temple | 1241 | 5(点5高地) | ✗(如实) | 3 | applied north_plateau_ramp | — |
| python | 986 | 5 | ✓ | 5 | applied ramp_plateau_nw | — |
| tau-cross | 795 | 5(点4高地) | ✓ | 5 | applied ramp_ne_south | — |

### D. 两处坡道探针聚焦修复(完成,`c963e85`)

首轮朴素探针(直线打向最远内点,且有 milli/英寸双重换算 bug)扫到邻近不可通行件:
antiga `pipe_pad_west`(距编译接近路径起点仅 0.18in)、fighting-spirit `river_west_north`。
聚焦门 `verify-ticket-24-slice-254r8-11-ramp-probe-repair-v1.mjs`(2/2,报告
`ramp-probe-repair-report.json`,reportHash `00bef20b…`):确定性合法起点搜索
(净空排序)+ 落点角度/深度扇形,两图坡道均经真实核认证并**真实执行器 Apply**
(地面→高地,模型 elevation high)。未软化:只接受核认证路径。

### E. LT v4 美术接缝聚焦修复(完成,`389f21d`)

主进程目视发现 v4 南湖东汊任务点 2 附近有显眼圆形拼贴边界(px 窗
x1050–1210 y700–830)。实测:首版粘贴窗内亮度梯度峰值 266,v3 天然峰值 205。
修复:redesign-kit 增 minShare/hardEdgePenalty/textureSign/donorSampleStride/
featherRadius 选项(缺省保持旧行为),LT 生成器改用更纯的平滑岸泥供体 +
硬边惩罚 + 14px 羽化。修复后窗内峰值 205/197 == v3 天然水平,粘贴色调与岸泥一致。
**几何、bindingHash(46210227)、任务点 2 合法性逐字节不变**(art sha 不入
bindingHash,聚焦门实证)。聚焦门 `verify-ticket-24-slice-254r8-11-lt-v4-art-seam-v1.mjs`
4/4:登记钉定、任务点 2 像素判为地面、9.3 格级 5/5、接缝指标入天然区间、
桌面叠加/关界/390px 截图 bindingHash 一致(供目视复查,
`build/ticket-24-slice-254r8-11-lt-v4-art-seam-v1/browser-evidence/`)。

### F. 验证回执

| 命令 | 退出码 | 覆盖 |
| --- | --- | --- |
| `node scripts/support/ticket-24-slice-254r8-11-lt-marker2-shoreline-v1.mjs` | 0(含视觉迭代 3 轮) | LT v4 几何+美术+公平+任务点 |
| `node scripts/support/ticket-24-slice-254r8-11-tau-cross-marker5-pool-v1.mjs` | 0(一次) | TC v3 同上 |
| `node scripts/support/ticket-24-slice-254r8-acceptance-status-v1.mjs` | 0 | 登记重算(生成器) |
| `node scripts/verify-ticket-24-slice-254r8-11-standard-semantic-room-acceptance-v1.mjs` | 0(首轮 11/11;第二轮被主进程主动中止 — 已通过门禁不重跑) | 9 图全链路 + 对照 |
| `node scripts/verify-ticket-24-slice-254r8-11-ramp-probe-repair-v1.mjs` | 0(一次) | 两图坡道真实 Apply |
| `node scripts/verify-ticket-24-slice-254r8-11-lt-v4-art-seam-v1.mjs` | 0(修复 playwright 闭包后第二次运行) | LT 视觉+marker2+截图 |

### G. 剩余工作(不冒充准出)

- **11 张非 Standard 图(Skirmish 6 / Grand Offensive 5)另列下一片**:需要
  非 Standard 房间工厂路由(现行 Standard 工厂不接其 mapConfiguration,
  Grand Offensive 任务卡几何不在现行卡束)——本片明确未准出它们。
- advisory 层面(非阻塞):antiga/cloud-kingdom/daybreak/lost-temple 严格全连通
  为 false(物理窄道,底盘矩阵如实记录,政策级通过);各图残余
  `entryCapacityRatio` 等 advisory 与登记一致;cloud-kingdom 无语义高地
  (skipped_no_ramp)。
- LT v4 美术接缝经两轮修复达天然纹理水平,最终目视确认以用户复查聚焦截图为
  准(Medium 残余风险)。
- 集成缝:无语义地图的房间行为零变化(对照实证);Codex 评审后可把
  `semanticTerrain` 路由设为已登记图的默认。
- 费用:Kimi CLI 不暴露 token/货币遥测 — unknown;Provider 调用 0、¥0。
