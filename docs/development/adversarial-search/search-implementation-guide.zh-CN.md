# 独立搜索开发指导 · 文件、函数与验收

对应 [23 项开发与验收总清单](search-acceptance-checklist.zh-CN.md)。本文列出现有方法、拟改接口、数据流和验收方法。代码块为实施示意。标注“新增”的方法以及 C06 通用入口代码块中的存储状态检查需要开发。名称、职责和调用协议优先沿用现有原裁判。A01 停启与 A03 原桌玩家路径已获实跑回执。A02 继续使用同批已签输入，C01 可并行。只有验收结果可以更新 M1–M7 的通过状态。

## 代码归属和共享输入

| 模块 | 负责的数据与方法 |
|---|---|
| 原裁判 | 行动菜单、预览、签名、冷重放、正式判终。搜索和原战桌均使用同一版本、同一规则态 |
| 搜索队列 | 选哪个原局父态、哪些完整行动参数、剩余多少预算。收据先持久化，队列可在重启后补登记 |
| 搜索图与验算 | 由真实后继、完整菜单证据和概率权重回算双席值。独立验算绑定相同图摘要 |
| 原战桌 | 复用实际拖动、预览、确认和回放。用场景及完整原局动作标识查询值 |

搜索动作以 `{binding, root, parent, action}` 定位。这里的 `parent` 是行动前日志哈希，`action` 是完整裁判提案的哈希。坐标相同的两种路径、朝向或摆位可以是两个不同动作。确定终态用原裁判签名和赛果，公开进度用实际回合、末手号和证据路径。新增导出初始为 `trainingTruth: false`。

## A · 固定双表预算版

### A01 · 两套队形的对手入场预算与恢复

- **改动位置。** `poland-table-opening-replies.mjs` 已有 `registerEntryCoverage(actions, rounds)`、`entryCoverageProgress(id)`、`advanceEntryCoverage(id, steps)`。继续在这组方法内处理恢复。`poland-serial-search.mjs` 的 `jobs.autonomousOpeningReplies()` 已经能发现 `nextEntryCoverageJob()`。
- **具体实现。** 注册冻结两套部署、各自的回应父态、原菜单和最多尝试次数。持有现有 `reply-writer.sqlite` 写锁时读最新序号，选尝试次数较少的一套，每次最多推进两条。沿现有 `run(action, through, 0, true, rooms)` 和 `evaluateAutomaticPlacement()` 提交，使用 `replyMenuCoverage()` 复核生成顺序和计数。若签名已写但续算任务未登记，恢复时在锁内以本批**部署收据集合**调用 `reconcileOpeningReplyRequests(placements)`，再以受影响的动作调用 `queueJointReplyPairs(action)`。在判断本批已经跑完前补登记，旧收据不增加尝试数。锁由执行批次的进程持有。
- **报告。** `entryCoverageBudgets()` 提供每套的已签分队和入场边、尝试、拒绝和待随机结果。原进度表通过 `writeFixedPairProgress()` 消费这一接口。每个父态列全 20 组及其状态，每套最多使用冻结的 40 次尝试预算。

~~~js
// table-opening-replies 模块内调用示意。advanceEntryCoverage 是内部函数。
const id = registerEntryCoverage([placementActionA, placementActionB], 2)
const before = entryCoverageProgress(id)
await advanceEntryCoverage(id, 4)
const after = entryCoverageProgress(id)
// 验收检查两条账本均前进，旧收据哈希及尝试序号不变。
~~~

同一任务第二次以 `--entry-goal=<id> --entry-steps=4` 恢复。已有每组入场见证时显式追加 `--through-budget`，沿原任务上限继续采样。单工作进程验证一次正常停启，再在指定批次检查「签名已落盘，登记尚未完成」的恢复。提交两份父菜单、停前停后序号和新收据清单。[自动回应预算](../../../scripts/adversarial-search/poland-table-opening-replies.mjs) · [串行调度](../../../scripts/adversarial-search/poland-serial-search.mjs)

### A02 · 两套队形使用同一回应后续算

- `queueJointReplyPairs(onlyAction)` 继续用 `openingReplyInput(receipt)` 匹配完整标准输入，核对同一搜索根、同一手/阶段、同一席位。父日志和后继独立保存。先排已选择的「让过、使徒两个落点」三对。
- `requestReplyPairBudget({root, tasks, through, untilTerminal: true})` 复用持久预算。`nextRequestedReplyBudget(skip)` 给等待的两条原局路线分配后续预算，`score-original-line.mjs` 的 `advanceRequestedReplyBudgets(budget)` 按现有续算入口推进。`originalReplyProgress(task)` 提供末手、比分、拒绝或终判。任一路线遇裁判拒绝时，保留对方进度和拒绝回执。
- 验收原输入 3 对 6 份签名，首个优先对终判 2/2。文件上应能逐手从各自的部署、神族第 5 手回应接到最终判定。[续算任务](../../../scripts/adversarial-search/poland-opening-reply-requests.mjs) · [原局续算执行](../../../scripts/adversarial-search/poland-score-original-line.mjs)

### A03 · 回到对手走前，真的拖一次并登记

- **页面。** `player-search.js` 的 `gridProbeComparison()`、`branchButton(label, job, receipt, step, seat)` 已有入口。`jointOpponentView()` 提供 `parent`、`beforeStep` 和回应所在席位。两套样本直接使用对应回应任务的签名路线。原根为第 2 手完成，回应前是第 4 手完成，因此回放步数为 2。
- **恢复。** `poland-player-room.mjs` 的 `POST /desk-api/branch` 继续调用 `createBranchScene()`。用 `branchDescription()` 核对原局父日志和下一行动席位。通过战桌的 `visitScene()` 进入恢复房间。显示席位来自恢复后状态。
- **走棋。** `poland-player-service.mjs` 的 `handle()` 已有 `/desk-api/original-draft`。保持原拖动、预览、确认顺序，由 `activeOriginalAnchor()` 和 `provePlayerDraft()` 将该预览映射回真实父态。复用当前原局选择登记，页面展示真实签名和任务号。收到过期父态或第二次提交同一草稿，应分别返回可恢复的冲突或同一收据。

~~~js
// 请求示意。schema 沿用已有两个接口。
await api('branch', { job: replyTaskId, receipt: replyJournal, step: beforeStep })
// 原玩家房完成拖动和合法预览后，用这个证明入口提交实际草稿。
await api('original-draft', { root, parent, pre: parentState, action: draftAction })
~~~

验收分别核对两套不同父日志。各自选择同一合法神族落点并拿到 2/2 原局回执，再核一个不合法落点。已验证到「回到第 4 手结束」的阶段，仍要由真实原桌完成拖动、确认、搜索接单。[战桌页面](../../../apps/starcraft-tmg-battle-lab/player-search.js) · [草稿映射与冷重放](../../../scripts/adversarial-search/poland-original-player-draft.mjs)

### A04 · 领队、路径和队员坐标的具体试走

- 在 `poland-original-deployment-coverage.mjs` 用 `deploymentEndpointAt()` 查领队边界、`deploymentMemberAt()` 查选中队员的具体摆位。保留全部队员位置、入场边、路径点和领队 ID。同一终点的不同路径保持不同提案哈希。
- `poland-deployment-grid.mjs` 的 `placementWindow()`、`gridPoint()`、`gridOrdinal()`、`translateEntry()` 继续处理固定路径和整队平移。联合队形走 `poland-certified-deployment-grid.mjs` 的 `nextJointMemberGrid()`。复用 `evaluateDeploymentInput()` 的原裁判预览、应用和冷重放。
- 验收两个保留区落点、两个确定超界落点，再核单人移入占位拒绝和两人同时换位接受。输出每个样本实际完整参数和签名，以及仅对该范围成立的区域证据。[位置查询](../../../scripts/adversarial-search/poland-original-deployment-coverage.mjs) · [平移网格](../../../scripts/adversarial-search/poland-deployment-grid.mjs)

### A05 · 胜率前后和比较区间

- 在 `poland-audit-opening-bound-requirements.mjs` 的 `checkedQueries(start, a)` 对两套队形各列 2 席 × 上下界 2 项，沿现有 `originalBoundProof({root, parent, action, side, direction})` 找到缺口。原图装载后先用 `hasOriginalValueAudit(graph)` 核对同版摘要。
- `gridProbeComparison()`、`originalBranchValues()` 取得已核验的行动前值、所选走法值和基准值。沿用 `player-impact.js` 的 `boundsLabel()`、`impactLabel()`。两动作仅有区间时，差值边界为 `[所选下界 − 基准上界, 所选上界 − 基准下界]`。和行动前对照时可用已证决策方向裁去不可能的半区间。同一动作恒差为 0。按已有口径显示未知，并保留第一处缺口。
- 验收两套队形 8/8 查询、与自身比较为 0、审计摘要变动时延后新值、已证残局准确显示数值。证明端保留有理数，页面按精度格式化。[上下界查询](../../../scripts/adversarial-search/poland-audit-opening-bound-requirements.mjs) · [差值显示](../../../apps/starcraft-tmg-battle-lab/player-impact.js)

### A06 · 从未定的第 288 手具体走法交一条定值

- `poland-complete-finite-fork.mjs` 以 `nextRequestedFiniteWork()` 读优先任务，`nextFiniteFork(graph, {parent, requestedOnly: true})` 限定真实父日志。跟踪已有的 `166ec78c` 前态，按具体付牌/目标选择未定项。`search(graph, line, rooms)` 保存后继与冷重放结果。骰子需求从 `signedHitPool()`、`originalArmourCasualties()` 取得。
- `fixed-pair-status-table.mjs` 的 `endingChoiceTable(report)` 和原进度表按父日志分别显示第 283 手 264 项、两份不同第 288 手棋面。离散代价的选择用动作哈希去重。日常批次至少让指定菜单 1 项从未定变成已定并能独立重放。[有限菜单续算](../../../scripts/adversarial-search/poland-complete-finite-fork.mjs) · [终局菜单验收表](../../../scripts/adversarial-search/poland-fixed-pair-status-table.mjs)

### A07 · 把六类操作变成可重复验收

复用 A03–A05 的现有接口。检查脚本从页面控件操作或实际本地战桌会话触发，每项读取真实原局的前后态和报告。每次保留 `{case, room, parent, proposal, receipt, task, graphSha256, before, after, baseline}`。未定值附证明缺口。

| 用例 | 通过条件 |
|---|---|
| 领队拖到新落点 | 保存拖出的实际坐标、可回放签名及行动区间 |
| 终点相同换路径 | 两份完整路径、两份独立动作收据，保留同一终点 |
| 单队员改位 | 仅实际改动的队员位置变化，原裁判签名后可比较 |
| 两队员同时改位 | 合法共同换位获签，同时有碰撞时裁判拒绝 |
| 自选对手回应 | 在正确席位从真实对手前态提交并出现对应搜索任务 |
| 从回放分叉后续算 | 分叉锚点一致，新走法沿独立任务续算并可再回放 |

### A08 · 固定双表预算版发布与验收

- `poland-serial-search.mjs` 串行发布收据、图、独立图审计、开局上下界要求和进度报告。复用 `graphAuditStage()` 的图摘要检查。`publishRecordedValues()`、`writeFixedPairProgress()` 继续作为既有发布入口。
- 将同一开局根、版本、实际任务编号、图摘要和回放地址列在一份验收记录。走完 A01–A07 的主要入口，核对基准重放 287/287、A02 至少两份正式终判、A03 的两份玩家收据和剩余缺口。后台入口沿用 `--work --fixed-pair-only`。[报告发布](../../../scripts/adversarial-search/poland-fixed-pair-progress.mjs) · [图发布](../../../scripts/adversarial-search/poland-recorded-values.mjs)

## B · 固定双表的最强对手证明

### B01 · 逐类终态，从生成候选到原根可达

- 在 `poland-terminal-scenarios.mjs` 复用 `generateScenarioRequests()`、`scenarioPrefixSeeds(graph)`、`nextScenarioSeed()` 按计分目标、分差提前结束和全灭登记搜索任务。`scenarioProbe()` 根据当前正式菜单提出满足目标的下一手。源终判的最早有价值分岔由反查给出，再从原签名父态向前执行。
- `poland-terminal-classes.mjs` 的 `terminalClassIndex(graph)` 生成每个节点的可达类别和开放标记，`excludedAt(index, journal, goal)` 仅消费已闭合的证明。结果以 `{goal, status, source, proof}` 记录，状态为 `reachable`、`excluded` 或 `open`。生成成功与原根可达分别计数。
- 逐类验收 9 个规则目标和另列的双方全灭裁定。任何证明都能核到同一原根。[场景生成](../../../scripts/adversarial-search/poland-terminal-scenarios.mjs) · [终局类型反查](../../../scripts/adversarial-search/poland-terminal-classes.mjs)

### B02 · 条件骰路、反应窗口及剩余质量

- `poland-hit-pool-evidence.mjs` 的 `signedHitPool()`、`originalArmourCasualties()` 保存原裁判的骰池与结果依赖。需要补算时，复用 `poland-finite-dice.mjs` 的 `facesFromRecordedRoll()`、`applyConditionalRoll()`，按原规则窗口先结算该次骰，再让裁判产出实际反应菜单。每条边挂上骰面、条件窗口和原局后继。
- 在现有动作记录上归集 `{parent, action, total, outcomes, remaining}`。已有后继时用整数权重。`remaining = total − sum(outcomes.weight)`。合并骰路时需要证明未来窗口、可见信息、资源、合法动作和结果等价。同一伤害值可以产生不同副作用，按裁判的后继态核验。独立图审计逐动作重算并检查重复骰面。
- 先完成 A06 所选有限菜单中一项，再扩各个能改变最终界的动作。权重未齐时，余量保留在独立证明中。[命中与护甲证据](../../../scripts/adversarial-search/poland-hit-pool-evidence.mjs) · [按正式骰窗续算](../../../scripts/adversarial-search/poland-finite-dice.mjs)

### B03 · 几何与值的剪枝

- `certifiedGridLane()` 和 `nextGridCertificate()` 继续产生可复验的几何范围。其证明固定几何参数和裁判精度。路径、朝向或队形改变时重新绑定范围。`replyMenuCoverage()` 继续统计实试的分队与入场边。
- 证明记录需要绑定 `{binding, parent, menuHash, domainId, region, proofKind, proofRef}`。优先复用现有区域记录，只给真正证得整块界的查询添加该引用。三种证据分别为裁判几何不可行、状态及概率等价、针对本次目标的整块值界。已解的一般界不可复用到规则版本或目标不同的查询。
- 最大化时，候选的下界至少达到其他所有区域的上界，才可标一项最强。最小化对称使用候选上界与其他区域下界。裁判几何剪枝也要覆盖一整块参数域。核验从一个已证区间或边界出发，交换不同前态/参数得到拒绝，再检查位于边界两侧的点。[几何证据](../../../scripts/adversarial-search/poland-certified-deployment-grid.mjs) · [实试覆盖](../../../scripts/adversarial-search/poland-opening-entry-coverage.mjs)

### B04 · 从终局回到首部署的逐查询求值

- `poland-terminal-coverage.mjs` 的 `terminalDecisionFrontier()` 找仍可影响某席获胜的祖先，`nextFiniteFork()` 和现有部署调度取其可执行候选。候选按原规则向前走到下一决策或判终。`attachOriginalGraph()` 收录真实边，`solveOriginalGraph()` 以终态回算。另用 `originalBoundProof()` 给每条查询返回第一处仍缺证明的动作、参数域或骰路。
- 针对每一席单独求保证的独胜率。目标席选最大值，对手在该目标下选最小值，随机节点取按权重的和，平局对两席独胜都记为 0。对未完全枚举的行动或骰路延续现有未知项。涉及隐蔽资源时，结果还需要验证比较策略只依赖当时席位可见信息。证据不够则保留未知。
- 第一份交付以一个首部署严格收紧为准。严格结项须根的双席区间各闭合，最优部署和最强对手回应均能由原局证据复算。

~~~js
// 已有值查询形状。从当前前态检索一项完整提案的独胜下界。
const proof = originalBoundProof({
  root, parent, action, side: 'player1', direction: 'lower'
})
// 由已审计值与 proof 解释当前界，反查到未解决策后向原裁判提交新候选。
~~~

[图构建与求值](../../../scripts/adversarial-search/poland-original-action-graph.mjs) · [单条上下界证明](../../../scripts/adversarial-search/poland-original-bound-proof.mjs)

### B05 · 完整终态分母

- `reachableTerminalStates(graph, root)` 从原根遍历正权重后继，按同一裁判口径的完整规则态计算终态集合。用 `poland-audit-original-action-graph.mjs` 的 `checkEdge()`、`verifyDeclaredMenu()` 独立校验菜单、概率与可达关系。
- 将未展开、菜单未闭合、骰路未齐和裁定待定保留为缺口。只有全部核销，或对合并区域验证保留终态集合的等价证明，才填写可达终态分母。最优值已经证明时，仍需按这条标准验完整终态。
- 逐状态比较两次独立遍历生成的集合及其摘要。再移去一条正权重边验缺口被发现。[终态盘点](../../../scripts/adversarial-search/poland-terminal-coverage.mjs) · [整图独立验算](../../../scripts/adversarial-search/poland-audit-original-action-graph.mjs)

## C · 注入两份军表自动搜索

复用原产品建军入口并参数化房间身份。新增的通用调用入口以场景为参数。波兰赛事入口继续读原存档。先通过 C01–C03 固定输入和恢复合同，再改调度与战桌。

### C01 · 军表输入转换和可定位的校验

- 在 `scripts/adversarial-search/search-match-input.mjs` 拟新增 `normalizeMatchInput(raw, releaseContext)`，连接赛事配方和新提交军表。把用户输入变为标准工厂能接收的 `recipes`，核对单位/编制/装备/升级/卡牌的版本化标识，保留输入顺序中有规则意义的部分。
- 合法性复用 `official-standard-room-factory-v1.mjs` 的 `buildOfficialRoomArmyAuditV1()` 或工厂自身调用它的建局检查。统一返回 `{ok: false, errors: [{side, field, code, detail}]}`。检查双方矿、气和建军槽位。按所选发行版分开标记合法军表与可执行规则范围。
- 对同一规范数据生成稳定摘要，规范输入变更能定位到席位/条目。用原双表、另一份合法双表、超矿、超气、未知单位、重复槽位验收 6 项。[标准开局与建军](../../../packages/product-composition/official-standard-room-factory-v1.mjs)

~~~js
// 新增输入接口草案。recipes 内容与标准开局工厂一致。
const checked = normalizeMatchInput({
  releaseRef, recipes, scaleId, deploymentRecordKey,
  missionRecordKey, terrainPlan, initiative
}, releaseContext)
// checked: { ok: true, matchSpec } | { ok: false, errors }
~~~

### C02 · 原裁判建局和版本注册

- 在 `poland-equipped-room.mjs` 将 `buildEquippedRoom()` 内「准备房间、生成运行时 manifest、创建裁判」的共用实现抽到一个接受 `matchSpec` 的构建方法 `buildSearchMatch(matchSpec, releaseContext, storage)`（拟新增）。`poland-equipped-release.mjs` 的 `polandRosterOpening(context, recipes)` 保留作赛事配置入口。通用路径复用 `prepareOfficialStandardEngineeringOpeningV1()` 和 `prepareOfficialReleaseMatchRuntimeV2()`。
- 将固定的 `coverage.definitions.length === 88` 留在赛事回归验证。通用构建按本局实际定义检查，输出已登记、无实现和未覆盖引用。创建裁判后保存 manifest、authority、初态和绑定哈希。保留规则版本和基准初态，不改变赛事基线的先动处理。
- 验收原双表复现已签初态。替换一份表后，核对新军表单位、属性、卡牌及实际部署菜单。合法输入触及未覆盖能力时给出具体条目及可执行范围。[现有赛事房间构建](../../../scripts/adversarial-search/poland-equipped-room.mjs) · [赛事配方](../../../scripts/adversarial-search/poland-equipped-release.mjs)

### C03 · 搜索数据按对局隔离和恢复

- 在 `poland-budget-root.mjs` 引入新入口的 `openMatchStorage(matchSpec)`（拟新增），集中提供队列、签名、检查点、搜索图和报告路径。摘要包含两席规范军表、裁判发行版与运行时标识、地图任务、部署与先动。由同一模块分配和持久化场景身份，再由原裁判生成实际 `binding`。
- `poland-release-profile.mjs` 的旧目录和 `baselineRoot()` 留给赛事入口。新入口读保存的场景标识、版本和权威初态，复用 `writeJson()` 原子发布。拟新增 `restoreSearchMatch(storage, releaseContext)`，用已存 manifest、authority 与初态恢复，再检查绑定、规则版本和父收据。游戏身份由场景与起始条件决定，单次预算编号用于该场景内的独立跑批。
- 验收两个不同军表场景分别停启，从各自检查点恢复。交叉提交对方的收据或把版本改掉后，定位到明确的绑定不符。[当前预算路径和写入](../../../scripts/adversarial-search/poland-budget-root.mjs) · [当前发行版路径](../../../scripts/adversarial-search/poland-release-profile.mjs)

### C04 · 通用调度，自动搜到终判

- 从 `poland-serial-search.mjs` 抽出接受已绑定场景的调度调用 `runMatchBudget(match, limits)`（拟新增），执行真实菜单读取、候选生成、前向续走、反推缺口排序和暂停恢复。旧调度提供同一搜索调用所需的赛事根与指定前缀。通用路径从初态签名和实际决策窗获取顺序、结束与随机规则。
- 具体部署候选复用 `deploymentFamilies()`、`automaticDeploymentAt()` 与 `evaluateDeploymentInput()`。原裁判给出的有限动作和已支持的参数域分别入队。后续优先沿已登记、双方有交战的分支打到正式终判，再按终局反查分配分支和骰路预算。按手数、节点或时间预算决定本次停点。
- 发布预算结果时记录已走多少手、已覆盖什么、耗时与剩余前沿。用新军表完成一场有交战的终判并独立复验。无需为新军表手填一条比赛路线。[现有调度](../../../scripts/adversarial-search/poland-serial-search.mjs) · [菜单驱动的部署候选](../../../scripts/adversarial-search/poland-native-deployment-proposals.mjs)

### C05 · 战桌和报告接场景

- `poland-player-room.mjs` 的请求分发按场景定位 C03 的只读证据及对应房间。现有战桌 `render()`、`originalDeploymentPanel()`、`visitScene()` 继续显示对应棋面和原产品操作。位图、棋子与底座沿用现有场景资源。
- 将 `writeFixedPairProgress()` 中通用的覆盖、区间、回放信息汇总到 `readMatchReport(match)`（拟新增）可返回的同一结构。赛事报告补充比赛来源与固定动作比较。场景其他入口仍检查报告图摘要与审计一致。
- 验收部署拖动、区间比较、对手行动前的恢复和回放四项。胜率查询定位回输入动作、对手回应菜单、未解后继和证据。固定表和换表各验一遍，两个场景从页面、存档到收据一致。[现有页面渲染](../../../apps/starcraft-tmg-battle-lab/player-search.js) · [现有报告入口](../../../scripts/adversarial-search/poland-fixed-pair-progress.mjs)

### C06 · 一次提交、可续算、可查结果

- 组合 C01–C05 的入口。新增验收从真实 CLI 或现有战桌接入开始，收集标准建局结果、任务编号、当前状态、报告、恢复编号和回放。所有写入由对应模块完成。
- 原赛事双表、换一份合法表、超预算、合法但含未登记规则的军表共 4 项输入检查。两个成功案例均能生成或恢复任务，换表报告至少有一条新军表的正式终判。错误案例定位到席位和条目。
- 在任务已创建且报告发布尚未完成时验证重试，同一场景和任务不会多记。以实际任务结束或预算停点判断。投入规模沿用[验收总清单](search-acceptance-checklist.zh-CN.md)。

~~~js
// 新增通用入口的调用顺序示意，不是现有可执行命令。
const validation = normalizeMatchInput(rawInput, releaseContext)
if (!validation.ok) return validation

const storage = openMatchStorage(validation.matchSpec)
const match = storage.hasVerifiedInitial()
  ? restoreSearchMatch(storage, releaseContext)
  : buildSearchMatch(validation.matchSpec, releaseContext, storage)
const batch = await runMatchBudget(match, limits)
return { batch, report: readMatchReport(match) }
~~~

## D · 多表对抗和训练数据

### D01 · 对局矩阵与停启

- 新增 `scripts/adversarial-search/search-match-batch.mjs`，在同一模块实现 `planMatchBatch(inputs, options)` 和 `runMatchBatch(batch, limits)`。先组合三份规范军表、每对交换两席，用 C03 分配 6 个对局身份，再交 C04 执行。地图任务、席位和随机计划随项冻结。
- 用已有 SQLite 跑批方式记录 `{matchId, budgetId, status, attempt, reportRef}`，同一场次只持有一个写任务。恢复优先接原编号，失败重试延续原场景。可区分预算停点、裁判拒绝和进程失败。
- 验收 3 对 × 2 席位 = 6 个不同场次。停两次，恢复后执行清单仍有 6 个唯一对局编号，已跑场次保留证据。

### D02 · 多表比较报告

- 在 `search-match-batch.mjs` 拟新增 `summarizeMatchBatch(batch)`，从 C05 的逐场报告和正式终判读数，按军表组合、席位和场景条件汇总。报告保留已判终、未判终、独立已审计和未覆盖项的分母。
- 有样本时输出胜、负、平计数和所用预算。最优区间取各场自己的证明。若业务需要汇总多场区间，先给出明确场景权重。预算用完的场可显示未知及原因。
- 对同一批的 6 场均能打开对应独立报告，从汇总样本数反查原裁判收据或未完成说明。

### D03 · 按行动席位导出训练候选

- 新增 `scripts/adversarial-search/search-training-export.mjs`，以 `collectSearchTrajectories(match, selection)` 装配真实行动轨迹。源数据包含先前的席位可见投影、当时的合法菜单和实际所选动作。图中旁路、策略试走和未结束样本分别保留来源及当前已知标签。
- 复用 `createStarcraftTmgTrainingExportRuntimeV1()` 的 `exportNdjson()` 和 `verifyRoundTrip()`。候选记录包含 `{room, seat, move, observation, legalActions, selected, terminalLabel, searchBounds, release, receipt}`。事后终判及搜索区间存在标签区，玩家输入保留当时实际可见内容。若某步缺席位投影或完整动作来源，对该步报缺口。
- 两个不同原局各抽一条路线重放，逐手核前态、所选动作、合法菜单和双方席位可见内容。候选导出保持 `trainingTruth: false`。[现有训练导出](../../../packages/training-data/training-export-v1.mjs)

### D04 · 留出、查泄漏和晋级凭据

- 在同一导出模块拟新增 `reviewSearchDataset(trajectories)`，复用 `createStarcraftTmgTrainingGovernanceV1()` 提供的 `auditTrajectory()`、`assessEligibility()`、`createDatasetSplitManifest()`。`splitIdentity` 按治理接口要求组装，以军表家族、同源开局和同局分支关系保证分组一致。近重复需分到同一组。
- 记录独立重放、席位可见性、未来骰和隐藏牌泄漏检查、行来源和版本。导出原始候选，另产审查决定和留出清单。完成独立审查的样本才有资格进入训练数据。
- 验收一份可复算留出清单，故意放入跨组近重复和提前泄漏骰面的样本，分别查到违规。通过项每条有可复查的治理记录。[现有训练治理](../../../packages/training-data/training-governance-v1.mjs)

## 交接时填写的记录

~~~js
{
  task: 'A01',
  status: '待实跑',
  subject: { binding, root, parents },
  before: { attemptsByPlacement, signedEntriesByPlacement },
  after: { attemptsByPlacement, signedEntriesByPlacement },
  evidence: { requestId, menuRefs, receiptRefs, reportRef },
  nextGate: '原生调度以同一编号恢复，并给两套队形各增加真实尝试'
}
~~~

每完成一项，只在有实际通过证据后更新总清单对应行。发布用的整图版本、工作中的批次和已验收的证据分别保留时间。工程时间以总清单为准。涉及完整覆盖和根值闭合的搜索按实得证据计量。
