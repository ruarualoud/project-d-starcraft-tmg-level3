# 固定双表预算搜索

在原玩家战桌选模型、拖动棋子，预览实际落点和队形，然后比较这手的后续。[原战桌与验收](operable-table.zh-CN.md) 下文 A/B 用于比较已完成的批次。

本轮沿用波兰冠军赛首轮两张 2000 矿军表、Acropolis 部署和 Hold Position 任务。目标是量出增加预算所覆盖的走法，并检验它们能否收紧最优对抗下的独胜区间。起点可选原棋谱的任一步。比赛回顾只供对照。[战桌与分支](../../../apps/starcraft-tmg-battle-lab/search-replay.html#budgetPanel)

## 连续落点的后台预算

渡鸦入场后，若神族放弃反应，后台从这手的原裁判收据恢复，读取人族下一手的能力、坐标和支付菜单。候选来自模型周围和整张战桌，支付组合来自本手菜单。玩家也可在原战桌预览自选坐标。

在外接盘工作树执行 `POLAND_SEARCH_RELEASE=v2 node scripts/adversarial-search/poland-search-coordinate-actions.mjs --job=<首部署的回放编号> --parent=<神族放弃反应后的日志哈希> --budget=12`。每个父局面独立记账。已检验数包括裁判拒绝的输入，已签走法数按不同走法的收据计数。重启后从该父局面的下一个序号续算。独立裁判重放通过后，走法进入终局队列。全域最强回应和动作价值按 M4、M7c 的证据另行验收。[生成与记账](../../../scripts/adversarial-search/poland-search-coordinate-actions.mjs) · [总表](../../../build/fixed-match-budget-v2/equipped-match/fixed-pair-progress.zh-CN.md)

### 同一原局的两项具体走法

给两份已签走法分配共同预算，命令为 `POLAND_SEARCH_RELEASE=v2 node scripts/adversarial-search/poland-score-original-line.mjs --paired-choices=40136fcddb0f4e0a640ea97b487b76933e1fdb28ab39a0f17643472b858ca047,d3555765ebd3f7a839423758de3c7f699828f7ae756fda972c65f3ff291113a2 --steps=600`。这里比较同一第 5 手之后、相同能力、支付和施放单位的两种扫描坐标。程序核对根、父日志、行动方、原菜单及不同的提案；两个任务使用各自的检查点。每次取手数较浅、可继续的一条最多推进八手，重复运行可从各自断点继续。此预算用于生成可回放的终局见证；行动最优性仍按实际覆盖的对手回应与骰路回算。

## 可追踪子项

| 编号 | 可验收行为 | 检查入口 |
|---|---|---|
| B1 输入与身份 | 指定对局、根修订、独胜方、目标点、对方策略、队形、深度和累计边预算。检查点绑定军表场景、骰源所在的对局、规则版本、评分反推及策略代码。 | [开局请求](../../../content/adversarial-search/budget-opening.json) · [第五回合请求](../../../content/adversarial-search/budget-round-five.json) |
| B2 候选与回应 | 从人族反超所需的 2、4 号点出发，生成部署、横队与楔形摆放、接近目标点、射击、响应及阶段结算。对方可用主动争点或守位射击策略。对每条新增边做独立裁判重放。 | [候选策略](../../../scripts/adversarial-search/poland-budget-policy.mjs) · 战桌两路同根对比 |
| B3 预算与恢复 | 到指定的唯一签名边数停下，追加预算从未完成的路径接续。用同一根和行动复用已验后态，每一步用事务一并保存签名、后态和队列位置。 | [运行与恢复](../../../scripts/adversarial-search/fixed-budget-job.mjs) |
| B4 胜率与剩余范围 | 在同一根、目标和深度下分别求出扩搜前后双方的独胜上下界。每批区分实际完成的路线、未枚举合法行动、未知骰点质量和时域截断。单独在同一射击前态验证多个条件骰结果。 | [报告生成](../../../scripts/adversarial-search/poland-budget-report.mjs) · [命中骰核验](../../../build/fixed-match-budget/chance-57.public.json) |
| B5 战桌交付 | 同步对照两条路线的每一步、模型头像、底盘坐标、队形、控点、战果。可在全桌和编队近景切换。历史 240 步维持其签名坐标。 | [战桌](../../../apps/starcraft-tmg-battle-lab/search-replay.html#budgetPanel) |
| B6 后续开发接口 | 使新军表构造器、批次执行器、训练候选导出器可以分别接入。保存按行动席位检索的原始引用与证据。 | 下表 |
| B7 按胜率影响追加反例 | 对仍有未覆盖行动的已知局面，分别假设它最终可证为 0 或 1，重算根区间。优先在可能影响根值的局面寻找新先手、攻击目标、反应等可执行行动。假设值只用于排序。 | [追加候选与冷复验](../../../scripts/adversarial-search/poland-budget-challenge.mjs) |

## 已验收的运行结果

开局续算已验收。首批 4 条签名边耗时 166 秒，第二批增加 28 条，另复用 28 次已验过的走法，耗时 1,435 秒。八条路线分别走到第 9 或 10 步。2 号点方向的医疗兵 6 号队两种部署使用同一领队落点 (42, 2.5) 英寸，横队的模型中心纵向跨度为 0，楔形为 1.02 英寸。两条路线都有已核准的后续奔跑，最近模型到 2 号点的中心距都从 21.5 降至 17.5 英寸。[4 条边的检查点](../../../build/fixed-match-budget/opening-01/checkpoint-4.public.json) · [续算计数和用时](../../../build/fixed-match-budget/opening-01/run-32.json)

开局另外核验了 4 个按区间影响排序的反例候选，包括更改先手和双方提前让过。合计 36 条已复验记录，其中 34 条转移未出现在上一轮证据中。29 个决策局面里，23 个仍有未尝试的合法走法。人族和神族各自的开局独胜区间均为 0%–100%。[开局搜索报告](../../../build/fixed-match-budget/opening-01/report.public.json)

第五回合分支从主线第 198 步后开始。此时比分为人族 4∶6 神族，51 个模型在场。第 199 步向 2 号点移动的掠夺者 3 号队将最近模型的中心距从 13.60 缩至 9.75 英寸。向 4 号点移动的掠夺者 1 号队领队从 11.12 靠近至 8.52 英寸，但队内最近模型的距离从 8.26 变为 8.52 英寸。两条证据都能按模型重放；模型中心距离只是几何读数，目标点归属由裁判另行结算。[第五回合分支](../../../build/fixed-match-budget/round-five-01/report.public.json)

第五回合的独立回应核验另增 4 条，加上策略路线共 105 条签名转移；98 个决策局面中还有 46 个菜单未覆盖。两批共 141 条，139 条未出现在原主线。第五回合起点的人族独胜区间仍为 0%–100%。[组合核验](../../../build/fixed-match-budget/verification.public.json)

第五回合的累计预算为 104 条。四条路线在 101 条不同签名边时全部结算，共用 4 次已验边，耗时 88 分 41 秒。每条路线均包含双方各一次主动射击。下表按人族在前记录，不同路线分别使用该路径产生的骰点。[停止原因与用时](../../../build/fixed-match-budget/round-five-01/run-104.json)

| 人族目标 | 神族回应策略 | 从第 198 步续走 | 裁判比分 |
|---|---|---:|---:|
| 2 号点 | 移动使徒争点 | 27 步 | 6∶8 |
| 2 号点 | 守位后反击 | 27 步 | 6∶9 |
| 4 号点 | 移动追猎者争点 | 23 步 | 6∶9 |
| 4 号点 | 守位后反击 | 28 步 | 6∶9 |

## 固定双表的原局续算接口

玩家战桌在本地 18947 端口通过同源 POST 调用以下接口。`root` 是第一次部署前的父日志，`tasks` 按界面所选顺序传两条不同部署下的续算编号。两条路线须来自同一绑定，并有同一手对手回应的签名。

| 接口 | 输入及返回 |
|---|---|
| `/desk-api/original-opening-reaction` | 传 root 与首部署收据 placement。若该部署触发侧边入场反应，返回每手的行动方、原菜单、各项已签输入、骰面权重、可回放的收据和已登记的终局续算。合法总数未经核验时返回 null，整局最优独胜率尚未收紧时显示未知。每个已签回应从本方部署和交接收据即时登记；整图尚未收录交接时，续算任务保留签名父收据。回放到选手决策手会读取本局面的最新菜单，在出现原裁判拒绝时展示复验结果。 |
| `/desk-api/original-reply-comparison` | 传 `root`、`tasks`。返回共同回应手号、已逐手核对到的手号、两线进度、首次不同走法及其收据。每个已验终态另有自己的比分与终判棋面。 |
| `/desk-api/original-reply-cross` | 传 `root`、`tasks`、`hand`。在两条路线首次输入不同的同一手，用第一条路线的原棋面试走第二条路线的完整输入。合法行动签收、独立重放并登记续算。已取得的交叉记录随逐手比较返回。 |
| `/desk-api/original-reply-pair-budget` | 另传两条路线的绝对目标手号 `through`。一次可给每条可执行路线追加至多 8 手。重复请求保留较深的目标，反转两项时目标也随路线对应。 |

固定走法的本地菜单键由各自局面生成。比较时核对裁判签名的完整执行动作，带参数的走法核对完整提案。五回合样本的实际比分与最优对抗独胜区间在战桌上各自呈现。

批量展开首部署的原始回应时，`poland-table-opening-replies.mjs --all-current --replies=2` 冻结当前已签部署。重启后用相同的 `POLAND_SEARCH_RELEASE=v2` 和 `--opening-set=<清单编号> --replies=2` 继续同一批。已落盘的菜单与续算收据可复用，新的首部署另行入批。[原局验收与真实对照](fixed-pair-acceptance.zh-CN.md)

## 接口边界

| 后续工作 | 本轮可以使用的入口 | 后续实现 |
|---|---|---|
| 军表输入 | `execute(request, jobId, budget)` 在创建根局面后把 `binding, root, lanes, adapter` 交给 `runBudget`。适配器提供 choose、apply、replay 和 describe。当前 matchup 只接受这一个已核对场景。 | 军表解析、建军校验、逐表规则覆盖和其他地图根局面的适配器。 |
| 批量调度 | 版本化 JSON 请求、独立 jobId、累计边限；结果返回本次新增数、复用数、停止原因、耗时。相同 job 的写入经过 SQLite 事务。 | 多机队列、失败重试调度和跨阵容评测。 |
| 训练候选 | 每条已重放的边导出规则对局标识、根、行动席位、前态、行动与收据哈希。训练状态为 raw，trainingTruth 为 false。 | 按席位还原当时可见信息，隐藏信息检测、去重、留出集和样本审查。 |

## 复现

以下命令在外接盘的本工作树运行，使用 Node 24。预算是累计唯一签名边数，根记录恢复和冷重放的开销另计。一条边由一次合法宣告与一次裁判结算组成。同一父日志、同一规范行动在多条策略路线间共享。由 4 增至 32 时只补余量。保留开放路径后可以继续追加。

```sh
node scripts/adversarial-search/poland-budget.mjs content/adversarial-search/budget-opening.json opening-01 4
node scripts/adversarial-search/poland-budget.mjs content/adversarial-search/budget-opening.json opening-01 32
node scripts/adversarial-search/poland-budget.mjs content/adversarial-search/budget-round-five.json round-five-01 104
node scripts/adversarial-search/poland-budget-status.mjs opening-01 round-five-01
node scripts/adversarial-search/poland-budget-dice.mjs 12
node scripts/adversarial-search/poland-budget-report.mjs opening-01 round-five-01
node scripts/adversarial-search/poland-budget-challenge.mjs opening-01 4
node scripts/adversarial-search/poland-budget-challenge.mjs round-five-01 4
node scripts/adversarial-search/poland-budget-report.mjs opening-01 round-five-01
```

首次读取主线中较晚的局面时，从最近的已核验根正向重放，每 12 步保留恢复点。状态命令在运行中也可读取，分别给出已入库的边数、每条路线的深度、上次跑完的预算，以及战桌当前发布到哪条边。预算到期可直接用同一请求和 jobId 扩搜。深度属于请求身份，调整后需另起作业。每次报告同时输出 `report.public.json` 与 `candidate-refs.json`。

## 如何解释覆盖

下一批固定双表候选应覆盖绕障碍选路、面向选择、冲锋与接战、目标点屏蔽及单位间配合。当前几何策略覆盖两种多模型部署模板和向目标点的移动，可以回退到整队平移。此次每方每回合主动尝试的部署、移动、射击次数有限。扩充这些候选后，应在同一局面重算双方胜率上下界，并把实际缩窄量与新增签名边数一并记录。

本轮控制的是签名边数与单线深度。两种对方策略是寻找反例的具体对手，有限队形和目标只是反推得到的候选。位置、行动和自然骰的其他可能性始终计作未知。阶段被动结算也消耗边预算。预算计数不等同于模拟对局数或独立样本数。确定性缓存仅在完全相同的签名父日志及规范化行动下复用。收官已证明的值只在完全相同的状态哈希处使用。

历史主线的部署用固定队形，移动主要用整队平移。预算分支可以从完全相同的领队位置改摆队员，每次提交都经过原生裁判。战桌给出各模型的英寸坐标、纵横跨度、最近模型到目标点的中心距离。在走法 A/B 的每一步，人族独胜区间取自该局面的搜索值。相邻区间给出变化范围，其中包含已经发生的骰子结果。区间无法区分两种队形时显示未知。

素材导出器使用指定提交的 Wave4 加载器。扩展包中的 15 种单位与本场参赛单位没有交集，本场 11 种单位的棋子均来自该提交的原战桌身份图，点选使用同一图集解析出的通讯头像。图像裁到原生底盘形状，搜索和裁判使用逐模型坐标。[指定媒体提交](https://github.com/ruarualoud/project-d-starcraft-tmg-level3/commit/93de9cdbc62f67d8a5ab46a78f51bcc4cef52a7e)
