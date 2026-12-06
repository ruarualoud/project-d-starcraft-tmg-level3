# T24 / S254-R8-16 — Daybreak v4 房间状态差异检查点

2026-09-29。保持 v4 未登记，v3 及旧房未改。没有 Provider 调用、没有训练真值。

同一候选 binding `81e3cfd43acb1deeb8483e61e9f73af3cbf38e091ddb64c950f7b565dcead20a`、overlay `d1c45aef8a57453f82bd292ff8b550bff72c6ab274c45f2631edd31ec2382842`：冻结官方 Standard 五部署几何审查 5/5。西南坡道 `semantic:ramp_pnc_south` 的独立 Rules 认证→待决→枚举→实例化→Apply 到 `(14.686,5.624,high)`，保存的 [机器报告](../build/ticket-24-slice-254r8-16-daybreak-v4-candidate-v1/ramp-semantic-ramp_pnc_south-report.json) hash `4e32815e…afb7b3e6`。

东南坡道 `semantic:ramp_pse2_north` 此前独立 Apply 到 `(41.911,4.410,high)`，计划 hash `ac8ccd9dd81e57ba6d907cff079e1b092bd94ed35f07185f07d77087099836bf`，当时机器报告 hash `4f72938b08c0c0c0fc74b72fb7d24588308ef309048027c51c8f5097f8a556fb`。旧探针把不同 `--access-point-id` 结果写到同一个文件，后运行的西南报告覆盖了东南 JSON；这是证据留存缺陷，**不能把东南完整机器报告仍在磁盘上**。探针输出路径已改为按 access-point ID 唯一命名；遵守已通过门禁不重复执行，保留此前观察但东南留存强度不足以正式晋级。

针对 v4 的现有九图 Room 验收脚本增加单图隔离模式。首个运行暴露脚本把 v3 注册 hash 与 v4 原始 binding 混传；修正后暴露其旧的单方向西南落脚搜索没有见证。改为把已保存的西南见证在真实 Standard 工厂 `state` 克隆上按相同路径重新实例化，仍停在 `daybreak: authored ramp must apply through the Rules executor`。这证明单独 fixture 与正式建房状态之间尚有规则输入差异，**不证明坡道不存在**。脚本尚未创建候选持久 SQLite Room，也未生成 v4 Web/App 截图；不得称房间/回放通过。多轮门禁未收敛，停止重复全门禁。

下一步应先用只读状态差分与一个保存局面的最小复现提取 booted-state 拒绝码，区分官方 mission marker/状态字段、terrain bundle、路径绑定或底盘阻挡；依据确定原因修改唯一受影响边界后再运行单图门禁一次。随后做持久 Room 读取/签名动作回放和桌面/390px 实图审查。正式地图仍 53/75；T24/S254-R8-16 未收口。

`harnessLoopUsed: true`; `targetGames: [starcraft-tmg]`; `promptPackRoutes: []`; `harnessToolsCalled: [official source lock, semantic compile, frozen deployment audit, special-terrain Rules executor, Standard Room factory]`; `uiTraceEvidence: v4 missing`; `agentDecisionEvidence: none`; `memoryTraceEvidence: none`; `trainingTraceCandidates: none`; `rollbackOrDemotionRules: v4 remains quarantined until booted-state Apply/Replay plus art and room evidence`; `userVisibleChecks: 5/5 deployment geometry and independent ramp Apply only, not Room acceptance`.

## 2026-09-29 后续定位与修正（保留上方历史检查点）

上述“正式工厂状态拒绝坡道”的判断已被更精确的复现推翻：验收脚本把原始 `geometry.path` 数组当成归一化 binding 的 `{x,y}` 对象，导致 `maxDistanceMilliInches` 为非有限值。这是**验收脚本坐标读取错误**，不是 Rules 对正式房间坡道的拒绝。修正为读取编译后 binding，单图聚焦验证确认工厂状态的西南坡道成功 Apply，计划 hash 与已保存独立见证逐字相同：`efaba5cc0d2c2470e5435312fd2c90b227861b88772b9db7a2f0bbc0d27a5486`，落点 `(14.686,5.624,high)`。

随后仅运行一次 Daybreak v4 候选正式单图验收：[机器报告](../build/ticket-24-slice-254r8-16-daybreak-v4-room-acceptance-v1/acceptance-report.json)，报告 hash `4195cd02f6ab2a5bbb524fd40d7e8dccd99e3fee784425e49f33357383dc512f`。2/2 检查通过：1229 个权威地形片、5 个任务 marker 入位、五部署几何先前 5/5、工厂态坡道 Apply、临时 SQLite Room 创建/读取、同房 Agent 空间查询、桌面及 390px 共 3 张展示层截图，浏览器错误 0。公平性硬失败 0；入口容量、路径成本、回合差三项 advisory 未达到参考范围，保留为 Medium，不隐去。该脚本在房间外克隆状态上执行坡道动作，**并未在持久 Room 中签名提交与 Replay 这步动作**。

目视 [桌面叠层](../build/ticket-24-slice-254r8-16-daybreak-v4-room-acceptance-v1/browser-evidence/daybreak-desktop-semantic-overlay.png)、[无边界背景](../build/ticket-24-slice-254r8-16-daybreak-v4-room-acceptance-v1/browser-evidence/daybreak-desktop-boundaries-off.png)、[390px](../build/ticket-24-slice-254r8-16-daybreak-v4-room-acceptance-v1/browser-evidence/daybreak-narrow-390-semantic-overlay.png)：这些截图是独立 `SemanticMapTerrainLayer`，不是带单位的真实对战桌；亮青色粗连接线覆盖坡道美术，独立展示层也没有绘制 `binding.art.overlays`。实际对战桌有 overlay 图层接线，但此次未截图证实。故仍不登记 v4、不提升正式 53/75；下一项是持久 Room 签名动作 Replay + 实际 Web 对战桌/美术-规则轮廓审查，之后才考虑晋级。东南独立机器报告此前被覆盖的证据缺口仍保持原状。

本次无 Provider 调用；C 写表独立重置后新增 0 calls/估费 ¥0，地图验证不计入 C。`harnessLoopUsed: true`; `targetGames: [starcraft-tmg]`; `promptPackRoutes: []`; `harnessToolsCalled: [Standard Room factory, special-terrain Rules executor, SQLite Room, room-backed spatial query, Playwright semantic display]`; `uiTraceEvidence: three semantic-display screenshots, real battle table missing`; `agentDecisionEvidence: none`; `memoryTraceEvidence: none`; `trainingTraceCandidates: none`; `rollbackOrDemotionRules: v4 quarantined pending Room Replay and actual table art review`; `userVisibleChecks: 2/2 focused technical checks, visual/product acceptance still open`.

## 2026-09-29 语义展示层坡道素材修复

先前截图的亮青色宽条不是坡道美术，而是 `SemanticMapTerrainLayer` 把 `ramp_access` connector 按完整规则宽度画成不透明粗线；该独立展示层还完全漏画绑定中的 `art.overlays`。这两个因素共同遮蔽/遗漏了用户应看到的工业坡道。现在按与正式对战桌一致的 bottom-left→top-left 坐标映射绘制已哈希绑定的两张坡道 sprite，`flipX` 也投影；connector 改为可辨识的细中心线和端点，**只改显示，不改 Rule footprint 或通行性**。

只运行了截图刷新模式，复用未改的上一份正式 Room 报告，没有重建 Room 或重复规则门。第一轮 [美术截图 v1](../build/ticket-24-slice-254r8-16-daybreak-v4-art-visual-v1/browser-evidence/daybreak-desktop-boundaries-off.png)确认两张素材加载/坐标正确，但开启边界仍被粗线遮挡；第二轮 [桌面边界开启 v2](../build/ticket-24-slice-254r8-16-daybreak-v4-art-visual-v2/browser-evidence/daybreak-desktop-semantic-overlay.png) 与 [390px v2](../build/ticket-24-slice-254r8-16-daybreak-v4-art-visual-v2/browser-evidence/daybreak-narrow-390-semantic-overlay.png) 目视确认素材可见，细线仍指示入口。v2 [机器报告](../build/ticket-24-slice-254r8-16-daybreak-v4-art-visual-v2/acceptance-report.json) 1/1、3 截图、两张 sprite decoded、UI bindingHash 一致、无横向溢出及浏览器错误；报告 hash `e345768d107709913114823c11895f63727604fc96307e477e81a3a5ad049fcb`。本项依旧只是**独立展示层**，不冒充真实有单位 Web 房间截图或已签名的 Room 坡道动作 Replay。v4 继续隔离，正式 53/75；0 Provider，C 不计地图费用。

## 2026-09-29 持久 Room 签名动作与 Replay

沿用同一候选 binding `81e3cfd4…da20a` 但使用新的隔离 SQLite Room，不覆盖前一报告或历史房。现有验收脚本 `--room-replay-only` 只走正式 Standard 工厂、Room 创建/读取、Agent 空间查询，以及 `LegalSpace→Preview→Confirm→ControlLease→Apply→Replay`，跳过已经通过的坡道规则门和截图门。实际合法动作是 `choose_first_actor`；持久状态到 revision 1，Ed25519 签名收据 hash `7d6697bc7c3b71244f1dd1bece7b89bfdc73cee335bf3c27b0f7226472169934`，Replay 1/1 与当前状态一致，持久状态仍带同一 `mapRoomFreezeHash`。聚焦 [机器报告](../build/ticket-24-slice-254r8-16-daybreak-v4-signed-room-v1/acceptance-report.json) 1/1，报告 hash `6dc6ab166ca608bf89c2a8ff4a23a09dc7781dc10d015a3f0c742bd4b2fb401f`，0 Provider。

这证明正式候选地图可以承载**一条真实签名房间动作和回放**；它不是坡道移动。坡道的具体 Rule Apply 证据仍来自工厂态克隆上的同 hash 见证。两者不可拼成“持久房间内坡道已行动”。还需真实带单位 Web 对战桌截图及针对可见坡道/地形轮廓的审查，才能考虑 v4 登记；正式仍 53/75。`harnessLoopUsed: true`; `targetGames: [starcraft-tmg]`; `promptPackRoutes: []`; `harnessToolsCalled: [Standard Room factory, LegalSpace, Preview, Confirm, ControlLease, Apply, Replay, SQLite Room, room-backed spatial query]`; `uiTraceEvidence: standalone map screenshots only`; `agentDecisionEvidence: none; deterministic legal setup action`; `memoryTraceEvidence: none`; `trainingTraceCandidates: none`; `rollbackOrDemotionRules: v4 remains quarantined until user-facing battle table and art/Rules audit`; `userVisibleChecks: signed receipt/replay 1/1, real battle view pending`.

## 2026-09-29 真实 Expo Web 候选房间视图

在同一 v4 候选 binding 上，新建隔离 SQLite Room，执行合法 `choose_first_actor` 签名动作后，用实际 Expo Web 导出产物打开 `/room/<roomId>`，进入正式 `/match` 对战页；不是先前的独立语义展示组件。聚焦 [Web 房间验收报告](../build/ticket-24-slice-254r8-16-daybreak-v4-web-room-v3/acceptance-report.json) 1/1，报告 hash `ac9abd8f8dae32c46bc8da7635a485019c4c814e29d8567e3a70d5fdd3aa6d8d`。实际页面加载 Daybreak 地图及两张坡道 overlay；[默认视图](../build/ticket-24-slice-254r8-16-daybreak-v4-web-room-v3/browser-evidence/daybreak-v4-real-battle-web.png) 不让 1229 个细分地形遮挡美术，[开启规则地形](../build/ticket-24-slice-254r8-16-daybreak-v4-web-room-v3/browser-evidence/daybreak-v4-real-battle-terrain-on.png) 后显示 1229 个细分片、无逐格文字。曾有第一版实页截图暴露逐格标签/白边遮图；本次仅修高密度地图的展示默认值及低强度边界，不改 Rules 几何、碰撞或地形效果。

这个本地最小 Room Web 服务仍有 5 个可归因的辅助接口 404：副官 `character-presentation`、Agent UI status 和 3 个 Bot API 请求；地图/坡道素材请求没有失败。它们被记录为此验收服务的 Medium 缺口，不代表正式集成服务已通过这些功能。更重要的是，该合法 setup 动作后 15 个 Unit 仍在预备队，**场上 0 单位**；两张真实网页截图不满足“带单位对战桌”准出。下一步须通过同房合法部署动作让真实单位入场并在页面确认底盘、头像、坡道与地形轮廓关系；Room 内坡道移动/回放及 20 图完整正式准入仍另行验收。v4 继续隔离，正式地图 53/75，0 Provider；C 写表独立窗口新增 0 calls/估费 ¥0，A/B/D/E 与 C 分别记账。

`harnessLoopUsed: true`; `targetGames: [starcraft-tmg]`; `promptPackRoutes: []`; `harnessToolsCalled: [Standard Room factory, signed Room action/replay, actual Expo Web export, Playwright /match, map/overlay asset requests]`; `uiTraceEvidence: two actual Expo Web screenshots, no on-field models`; `agentDecisionEvidence: none; legal finite setup action`; `memoryTraceEvidence: none`; `trainingTraceCandidates: none`; `rollbackOrDemotionRules: candidate stays quarantined until on-field Web and geometry/Rules acceptance`; `userVisibleChecks: real Expo page 1/1 with optional stub 404s separately recorded, 0 unit visual still open`.

## 2026-09-29 正式回合入口、单单位部署与真实页面

上一节的 `choose_first_actor` 房间能签名与回放，但不能当作正式首回合接线证明。地图验收脚本直接把工厂 `setup` 状态交给旧权威归一化；该归一化不保留 `setup`，把它改写为 `movement`，因而跳过了回合开始初始化。我们尝试在其后部署时，LegalSpace 只有 `pass`；七个我方预备队单位的 disabled reason 全是 `SELECTED_SPATIAL_DEPLOY_SUPPLY_UNAVAILABLE`，持久状态根本没有 `officialRoundSupplyState`。这不是地图几何阻挡或可通过 UI 伪造单位解决的问题。

候选房间现沿用正式 Standard-2000 对局夹具的边界：克隆工厂状态，进入 `start_of_round`，让 Rules/Room 依次签名执行 `resolve_mission_start_of_round → choose_first_actor → deploy`。不手写 Supply 或单位位置；部署位置由现有队形求解器提出、Rules 实例化并由 Room Preview→Confirm→ControlLease→Apply，最终持久房间 Replay 3/3 与当前状态一致。雷诺单模型入场，revision 3，`onFieldModelCount=1`、预备队 14，正式 Expo Web 页面中可见底盘与位置。聚焦 [机器报告](../build/ticket-24-slice-254r8-16-daybreak-v4-web-room-deploy-v3/acceptance-report.json) 1/1，hash `862db169a65b0c114a51daff0ee9faafe0c017887d3f2879f07f4099da537f67`；[真实页面截图](../build/ticket-24-slice-254r8-16-daybreak-v4-web-room-deploy-v3/browser-evidence/daybreak-v4-real-battle-web.png) 与 [规则地形开启截图](../build/ticket-24-slice-254r8-16-daybreak-v4-web-room-deploy-v3/browser-evidence/daybreak-v4-real-battle-terrain-on.png)。共约 241 秒，0 Provider。五个已知辅助接口 404 仍是最小 Web 服务缺口，地图/坡道资产无 404。

该截图还暴露雷诺底盘只有色块、没有头像。最小复现中 `player1-jim-raynor` 单位媒体解析为 `null`；现把已有雷诺 idle/alert 素材接入媒体目录，映射复验通过、实际 Expo Web 导出通过。**尚未有修复后的同房截图**，不能把旧图说成头像已目视验收。此步只证明一个单模型合法入场与页面接线；多人队形、持久 Room 内坡道移动、两席完整对战和 20 图正式晋级均未完成。旧的 revision-1 `choose_first_actor` 报告保留为归一化问题的负面证据，不再作为正式回合开始证明。v4 继续隔离，正式 53/75，C 独立窗口仍新增 0 calls／估费 ¥0，A/B/D/E 分账不变。

`harnessLoopUsed: true`; `targetGames: [starcraft-tmg]`; `promptPackRoutes: []`; `harnessToolsCalled: [formal start-of-round Room, LegalSpace, formation search, Rules instantiate, Preview, Confirm, ControlLease, Apply, Replay, Expo Web /match]`; `uiTraceEvidence: one on-field Raynor screenshot before portrait fix and terrain-toggle screenshot`; `agentDecisionEvidence: deterministic Rules-legal compact deployment only, no strategic Agent`; `memoryTraceEvidence: none`; `trainingTraceCandidates: none`; `rollbackOrDemotionRules: quarantine v4 until full map/art and room-ramp gates; demote former setup-normalized Room evidence`; `userVisibleChecks: signed Room 3/3 and one base visible, avatar fix only resolver/build verified`.

## 2026-09-29 Authority setup 阶段静默漂移修复

对上段所发现的边界做了精确复现：使用权威引擎 `createEnvelope`，输入 `{phase:"setup",stage:"army_in_reserves"}`，修前实际输出 `movement`（断言先红）。旧 v0 正规化器只认四个历史阶段；Level-3 Authority 虽显式保留 `army_building`、`pre_game`、`cleanup`、`start_of_round`，却漏掉了工厂实际使用的 `setup`。现将 `setup` 纳入 Authority 保留列表，同一最小断言通过。这样直接把原始工厂 setup 入房时不会再被误报为移动阶段；它也不会自行获得 Supply，正式可玩房仍必须显式走 Rules 的 `start_of_round`。

地图验收脚本所有签名房间模式现统一采用正式 2000 分对局的 start-of-round 状态入口，而非只有部署模式如此。只执行与这次代码修改相关的最小红/绿复现、脚本语法和差分空白检查；**没有重复运行已经通过的 v3 三动作房间门**。v3 存档仍说明旧代码下那次真实部署通过，新 Authority 修改只触及旧 setup 分支；但新代码下完整 Web/Room 端到端尚未重新签发收据，不能把红/绿断言扩大解释为全图正式准出。v4 继续隔离，正式 53/75。0 Provider，C 独立窗口仍新增 0 calls／估费 ¥0。

## 2026-09-30 当前 Authority 代码下的候选房间重验

验收脚本新增仅改变输出位置的 `--output-dir`，让本轮收据与旧 v3 存档分开保存；没有修改地图 binding、Rules、Room 或用户界面。针对这个变化只运行一次 Daybreak v4 `--daybreak-v4-candidate --web-room-deploy` 聚焦门：[机器报告](../build/ticket-24-slice-254r8-16-daybreak-v4-web-room-deploy-v4/acceptance-report.json) **1/1**，报告 hash `90c9df6b4061aace0cec45537df96cdc90229a8191e79ca6c2bebe78f2ba4297`。当前代码新建隔离 SQLite Room，正式 `start_of_round` 起点按 `resolve_mission_start_of_round → choose_first_actor → deploy` 提交三条签名动作；雷诺部署收据 `d774c7c6ba247f92c38fb1bf725209e50d634f81e1beeedb292d230c2acd1073`，revision 3，Replay **3/3** 与当前状态一致，场上 1 模型、预备队 14。

实际 Expo Web [默认截图](../build/ticket-24-slice-254r8-16-daybreak-v4-web-room-deploy-v4/browser-evidence/daybreak-v4-real-battle-web.png) 与 [地形开启截图](../build/ticket-24-slice-254r8-16-daybreak-v4-web-room-deploy-v4/browser-evidence/daybreak-v4-real-battle-terrain-on.png) 显示 Daybreak 背景、两张坡道素材、场上雷诺底盘和已有原版头像；1229 个权威地形片可切换显示，默认不遮挡地图。页面异常 0；最小验收服务的副官/status/Bot 可选接口有 6 次 404/console error，记录为该服务的 Medium 缺口，不冒充完整产品服务通过。此门耗时约 424 秒，0 Provider、0 新模型费用。

本轮 `rampProbe: not_retested`：独立 Rules 坡道 Apply 与持久 Room 的三条部署动作不能拼成“Room 内坡道移动”。也未完成多人编队、全图美术轮廓逐项审查和剩余官方任务/部署组合。v4 继续隔离，正式覆盖仍 **53/75**；这份证据只关闭“当前 Authority 代码下是否能签名部署并在真实 Web 看到一个单位”这个较窄疑问。

`harnessLoopUsed: true`; `targetGames: [starcraft-tmg]`; `promptPackRoutes: []`; `harnessToolsCalled: [formal start-of-round Room, LegalSpace, Preview, Confirm, ControlLease, Apply, Replay, Expo Web /match]`; `uiTraceEvidence: two current-code real-Web screenshots with one on-field model`; `agentDecisionEvidence: none; deterministic legal deployment`; `memoryTraceEvidence: none`; `trainingTraceCandidates: none`; `rollbackOrDemotionRules: v4 remains quarantined until Room-internal ramp and full visual/mission acceptance`; `userVisibleChecks: signed Replay 3/3, portrait visible, optional auxiliary API failures separately recorded`.
