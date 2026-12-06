# T24 / S254-R8-16：Ohana 整队真实过坡与同房重启取证

## 结果与恢复点

**Ohana candidate-v5 / ABANDONED CAMP 的一条正式产品 Room 链通过。** 36×36in、官方 Skirmish 500 分双方军表，不是 Standard 2000 验收。`player1-marine-2` 的 **6 个模型**实际合法部署；第一回合 Assault Run 接近，完成任务控制/计分、终局判断、回合结束/刷新与下一轮先手流程；第二回合 Move 经 `semantic:ramp_pbr_northwest` 将 **6/6 活模型**置于高地。未预摆坡口棋子、未删除模型、未绕过 Rules。

- [正式 Room 报告](../build/ticket-24-ohana-v5-abandoned-camp-signed-prefix-v2/acceptance-report.json)：hash `dade7cd510caca9b7fab59619c0eb3abfe4175e747265ab4d8433306f72bac1d`，r23、23 签名回执计数、Replay 与当前状态匹配。最终 Replay 使用已签名 r16 检查点和其后 7 条尾段，不声称从创世重新执行了 23 条动作。
- [新进程同房取证](../build/ticket-24-ohana-v5-abandoned-camp-signed-prefix-v2/same-room-resume-evidence.json)：hash `c9f399b905a41cbf5248fbc210cea8fa31c5b135fae5a716aff7f61e5b8e3052`。另一个进程重新读取原 SQLite、解密原状态、恢复原依赖登记、验签 Replay、加载实际 Expo Web；**没有新 Room、没有新 Apply**，仍 r23 / state hash `63ccb437cbc68fbaf828447e7ddc268f083935972f85b11528933e693e40a14e`。
- [完整战桌](../build/ticket-24-ohana-v5-abandoned-camp-signed-prefix-v2/browser-evidence/resumed-whole-board/ohana-real-battle-web.png)和[规则地形打开](../build/ticket-24-ohana-v5-abandoned-camp-signed-prefix-v2/browser-evidence/resumed-whole-board/ohana-real-battle-terrain-on.png)：真实网页 Fit 后直接截整个 SVG；706 件权威地形、6 个模型，页面错误 0。两图已经目视检查，整张图/下部单位均可见；旧的裁切截图保留，没有覆盖。

当前 Room：`ticket24-ohana-xxcLAuwGbNzHzggnAGLW-signed-room`。数据库为上述 build 目录的 `room-ohana.sqlite`；本地恢复材料 `private-room-recovery.json` 为 **0600**、位于 git 忽略的 build，不得放入公开报告或提交。它不包含 Provider key。已验证跨进程读取/Replay/Web；**尚未验证重启后的新动作提交、凭据过期恢复或生产密钥管理**。

同一来源：binding `391d47097b44c88ae578b14da854dd17c42662327cdf0b219fb5c327a1caae7d`，overlay `890344808ee40afd113105fcd9dddcf8a8f603301c68361585607c3dad03cd4e`，此 Room freeze `39891d04c8abe4fb1b0c4ba9e2d0c19a685b8d040abf6fe2338d030191955579`。Room ID 不同，freeze hash 与上一轮纯几何审核不同是预期；不得重写旧冻结。地图源、精度、官方部署坐标、象限政策均未在本轮改变。

## 本轮三处代码修改

1. `packages/product-composition/official-skirmish-500-room-factory-v1.mjs`：支持显式 `deploymentRecordKey`，以官方同规模 draft 产生任务几何与证据，公共读取器核对卡号/几何/证据，而非锁死 CHAR PLAINS；省略输入仍保留原默认。补传冻结数据集给 V3 坡道准入。修复地图 manifest 读取已离开作用域的 `semanticTerrain` 引用。没有把无效任务放行。
2. `packages/rule-atoms/official-round-supply-state-v1.mjs`：当前 Skirmish 工厂提供 V2 mission-IR 数据，旧供给入口却只接受 V1。现在按明确 schema 调用原生 V2 verifier；V1 分支保留，人口池算法、底盘和移动规则不变，不伪装/重封数据。
3. 既有 `scripts/verify-ticket-24-slice-254r8-11-standard-semantic-room-acceptance-v1.mjs`：加入显式同源候选/部署/规模/整队目标参数，复用真实 Room→LegalSpace→Preview→Confirm→Apply→Replay/Web；增加可选同房重启取证、受限本地恢复材料及完整战桌截图。候选不重复旧的 snapped-anchor 公平性诊断，报告标为未重测。旧 Fighting Spirit/Daybreak 模式未运行。

## 故障、修复和一次验证边界

- 传入 ABANDONED CAMP 却返回 CHAR PLAINS：窄真实工厂调用先红后修，修后相同调用绿一次。
- 第一轮候选入口因旧地图变量作用域错误退出，未建 Room；修复后建立隔离 v1 Room，但首个 Preview 拒绝。该 v1 仅 r0，保留，不覆盖/继续把它当成功房。
- 真实当前 runtime 的回合开始调用复现 `official_gameplay_data_bundle_invalid`，定位到 V2→V1 消费合同。修后同一窄调用绿一次：首轮人口池双方 3、在场 0、预备人口双方 3/2；第 2 回合供给在正式链中亦执行。
- 修正后 v2 正式链一次通过，20 后续动作加 3 初始化/部署动作至 r23。没有重新运行上轮九坡道提案门、两已绿几何冻结门、Fighting Spirit 已绿链或全量测试。
- 第一次重启取证实际解密成功，Replay 报 `DEPENDENCY_QUARANTINED`：原进程依赖注册没有在新 Engine 中恢复。修复是从原初始 envelope / 不变来源恢复源、数据、几何内容，利用相同 runtime 恢复其默认执行/展示依赖，并要求重建登记得到**原 match binding**；不修改房间绑定/旧签名。第二次仅同房取证一次通过。
- 新恢复材料将完整工厂依赖一并保存；本房早于该字段，按其初始 envelope 与冻结 source lock 恢复三个显式内容，已实际匹配原内容身份。不是另建工厂替代原房，也不是关闭依赖校验。

## 性能和准出限制

正式单图命令约 **456.817s / 7.6 分钟**，后续合法前缀 **366.055s**，最终 Replay **31.025s**。Run 的已计时工程阶段合计 **65.803s**（队形查询37.211s）；整队过坡动作 **42.639s**（队形查询15.280s）。这是 0 模型的工程验收，**不能宣称线上完整 Agent 动作达成一分钟**。分段记录没有涵盖初始部署耗时的细分；不能当完整性能剖面。

Medium：最小取证 HTTP 服务的副官/Bot/status 五个预期404；格子地形边界仍偏密；旧表层地形 preset 文案不够准确。它们不伪装成真实多副官/机器对战验收。未验证其他八坡口整队、DIRT SIDE 持久 Room、全部底盘、多机并发、图库推广或终局。

## 下一交付物

1. 对当前 candidate-v5 的三个拒绝部署，生成同源官方进场段/marker1/整底盘组件证据，做必要的美术与规则同步适配；CHAR PLAINS、AGRIA VALLEY 的固定西南 marker1、FRONTIER 的 player2 入口仍拒绝，不移动官方任务点或降低碰撞。
2. DIRT SIDE 及其余图按明确源版本继续验收、逐图准出后才进入图库。五张 Grand 仍缺同规模冻结任务/部署来源，不借 Standard 卡；若必须刷新来源，另需用户命令。
3. 最终 Standard 图之后才做同军表 2000 分有/无赛前计划终局 A/B、T27 两类写表/计划稳定性和复盘。不重开旧 A/E，不把此 Skirmish 规则试验当付费高策略对局。

进度保持：T24 当前 Slice **开放**；历史53/75、Fighting Spirit保留5/75、Ohana新版2/5几何分列，本轮只增加其中 ABANDONED CAMP 的一条完整单位 Room 证据。T23 **33/36**（S248–250余3）、T27 **5/6**（S272余1），三条完整验收链 **0/3**。后续地图 Slice 数尚未冻结，不造精确数量。本轮 Provider **0 / ¥0**。无新测试文件、子代理/K3、官方源刷新、安装、提交或推送；相关进程均已退出。

Harness：`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[official frozen source loader, Skirmish room factory, current product runtime, LegalSpace, formation query, Preview, Confirm, Apply, SQLite, Replay, dependency rehydration, actual Expo Web capture]`；`uiTraceEvidence=two original viewport PNGs plus two resumed whole-board PNGs`；`agentDecisionEvidence=null`（确定性验收动作）；`memoryTraceEvidence=checkpoint and root TASKS/PROJECT_MEMORY`；`trainingTraceCandidates=[]`、`trainingTruth=false`。`rollbackOrDemotionRules=source/binding/full-base/action/Replay mismatch keeps candidate isolated; do not rewrite old Rooms`；`userVisibleChecks=6/6 high models, full board/terrain-on images, same r23 before/after recovery, explicit remaining map rejects`。
