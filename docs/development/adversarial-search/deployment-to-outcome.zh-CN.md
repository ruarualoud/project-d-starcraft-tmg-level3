# 波兰固定双表，从第一手部署到终局

[查看固定双表剩余工作验收表（M1–M7）](fixed-pair-acceptance.zh-CN.md)

固定 Mass Von BonkTable 与 Renon 的两张 2000 矿军表、Acropolis 部署、Hold Position 任务、五回合和原裁判版本。主线第 1 步结算回合开始，第 2 步已选定人族先行动；此处尚无部署，是本次比较的共同前态。完整开局仍保留先手选择。

| 编号 | 玩家或裁判可以验收的结果 | 完成条件 |
|---|---|---|
| D1 部署入口 | 直接从第一手部署打开原战桌，能按原操作摆放领队和队员。 | 同时核对真实军表、回合、行动席、部署前状态及每个核准方案的坐标。 |
| D2 胜率影响 | 部署前、选定这手后、同根备选走法各有整局独胜区间。 | 给出可证的百分点变化；区间仍重叠时保留未知。骰点只在玩家作出选择后计入条件概率。 |
| D3 续搜五回合 | 玩家核准的部署自动进入外接盘搜索，之后可以继续操作。 | 从同一房间的完整前态，通过实际双方行动、裁判回应和结算到胜负；中断可接续。展示具体回应、终局与所有开放分支。 |
| D4a 双表能力接入，已验收 | 在原比赛房按双方实际装备和所选卡查询每个能力。 | 逐项返回执行器登记，并与当前房间绑定核对。实测 88/88，待接入 0。 |
| D4b 搜索中的行动覆盖，进行中 | 在具体局面核验几何参数、随机结果、触发条件与双方回应。 | 用已复验收据标记覆盖范围，保留未展开的合法选择及骰路。 |
| D5 完整搜索验收 | 从部署前的局面开始，在双方最佳应对下求值。 | 给出已收敛的部署价值和对手回应，或对不会改变所报结论的余项给出证明；报告适用的规则、信息条件、地图、军表与状态。 |

### 已核验的开局对照与第五回合结果

九人陆战队的领队位于 (9, 33) 或 (9, 33.481) 英寸，人族随后选择结束激活。神族每个分队都有一组在两处都实际执行过的相同回应，共 10 对、20 份签名收据。逐对核对了分队、领队、路径、全员站位和朝向。其中狂热者 10 队领队在 (42, 33.5)，不朽者 3 队领队在 (10.8, 4.7)。双方最优独胜区间仍为 0%–100%，两个部署的胜率差未知。[十对回应与逐项坐标](../../../build/fixed-match-budget-v2/equipped-match/opening-handoff-pair-2d322ca9abfa.public.json)

旧版比赛在第 290 步后轮到神族，有 136 个合法行动。此时让过已有独立的五步完整证明，唯一终场为人族 11∶7 胜。原第 291 步收据缺失，回算用从同一裁判菜单重新执行的让过分支，保留历史后继局面与新收据的不同编号。回算器在缺少该分支证明时对这手返回未知。当前有 67/136 个行动的整局胜负已确定。[让过的完整证明](http://127.0.0.1:18946/equipped-receipts/ending-tree/68496d027de9045f43fefed279f317e37462afca5cc5189d839ef49ea0ec2d94.json) · [逐步回算](../../../build/fixed-match-budget/equipped-match/source-values.public.json)

外接盘使用 `node scripts/adversarial-search/poland-serial-search.mjs --work` 串行运行裁判。当前版优先从已有断点续走五回合，每 24 手切换到独立重放与回算。随后分批处理末回合行动、玩家申请的落点、部署后双方的选择及各自五回合续局。调度器只保留一个后台计算线程，进度和中断位置写入外接盘。战桌复用当前标签页。[串行调度状态](../../../build/fixed-match-budget-v2/deployment-to-outcome/serial-search.json)

### 从实际落点继续试走

九名陆战队员保持同一队形，领队分别放在上侧 (9, 33) 和 (9, 33.481) 英寸。人族若在部署后选择结束激活，两份签名菜单均给神族 10 个可部署分队。对照接口按分队、入场路径、领队、全员站位及朝向匹配相同的实际回应，逐项列出两份收据。仍开放的回应和胜率单列。已有部署收据的落点可直接进入原可操作战桌，无需等待整个分支建树。[两个深度的裁判对照](../../../build/fixed-match-budget-v2/equipped-match/opening-handoff-pair-2d322ca9abfa.public.json) · [独立试走房核验](../../../build/fixed-match-budget-v2/equipped-match/opening-grid-fork.public.json)

渡鸦在左侧 (3, 18) 英寸入场时触发反应窗口。人族让过后，从相同局面和同一份神族菜单，分别实走了让过和使用 Photon Overcharge。后者由原裁判耗竭神族第 5 张战术卡，触发入场命中结算。两手均可在战桌打开各自的收据与后续局面。只有在双方都让过、人族随后结束激活的所选路线上，才轮到神族从 10 个分队中选部署。两种反应的最终独胜率尚未知。[原裁判菜单和两手收据](http://127.0.0.1:18947/equipped-receipts/opening-handoff/d42d9a6eb76ffa48d088b8bdbd016598d7227b056069132cb50e0c26b6f6756a.json)

### 第一手部署的位置搜索

在原战桌展开“本步搜索”和“首部署”，选择分队。选手可以拖动棋子，自行调整领队、队员站位和朝向。对已有的部署点选“固定此队形扩搜落点”，会保留领队、朝向、模型间距和入场路径形状，按当前搜索预算改变沿边位置和入场深度。合法坐标须经比赛裁判预览、确认和独立重放，随后进入五回合续搜。边界和胜率分别显示。[原战桌](http://127.0.0.1:18947/desk?scene=equipped)

| 分队和入场边 | 此队形候选坐标数 | 可用规则排除 | 仍须考虑的范围 |
|---|---:|---:|---|
| 陆战队员 4 队，上侧 | 72,022,001 | 51,584,445 | 沿边 2.039–17.370 英寸，深度 2.039–3.371 英寸 |
| 陆战队员 4 队，下侧 | 72,022,001 | 51,584,445 | 沿边 36.630–51.961 英寸，深度 2.039–3.371 英寸 |
| 渡鸦 8 队，左侧 | 252,043,001 | 153,734,777 | 沿边 1.968–34.031 英寸，深度 1.967–5.032 英寸 |

坐标精度为原裁判使用的 0.001 英寸。以上各行冻结一组队形、朝向和直线路径。逐模型底座须在桌内，领队须从允许的入口出发并在移动距离内停下。这些必要条件给出范围。区间内的地形、模型重叠和其他条件仍经原裁判检查。三行共在四个边界的内外两侧预览 24 次。两侧陆战队各自核准了三个横向落点；渡鸦从左边既能在同一入场深度变换位置，也可由深度 3 英寸改为 5 英寸。[边界与签名凭据](../../../build/fixed-match-budget-v2/equipped-match/opening-grid-bounds.public.json) · [战桌截图](../../../build/fixed-match-budget-v2/equipped-match/opening-grid-table.jpg)

已验证的部署可分别查询两席独胜区间。其余坐标、朝向、队形、能力选择和对手回应继续开放，首部署面对最佳回应的独胜率仍为未知。战桌重启后保留已验坐标与玩家提交的目标预算。原比赛记录与从同一部署前态开始的试走各有独立签名日志，公开收据绑定各自的父收据及共用的规则、军表、局面和合法菜单。

目前 20 组首部署分队与入场边均已登记一组队形的位置搜索预算。陆战队两个入口各 12 个坐标，渡鸦左边 9 个，其余 17 组各 4 个。每组的已验数量和请求状态可在战桌“更新部署覆盖”后查看。[实时部署清单](http://127.0.0.1:18947/equipped-receipts/opening-segments.json)

续算程序为 `node scripts/adversarial-search/poland-search-opening-grid.mjs --work`。战桌向 `POST /desk-api/opening-grid` 传入 `job` 和 `through`，分别指定当前版本、同一部署前态下已登记的走法，以及该队形累计需核验的坐标数。重复提交同一目标会复用进度。批处理可使用 `--base=<首部署任务哈希> --per-lane=<累计坐标数>`。在 v2 环境运行 `poland-audit-opening-grid-bound.mjs` 可重新执行原裁判的边界预览并更新公开验收文件。后续换军表时需重新绑定比赛规则、军表和部署前态。

第 139 步的雷诺射击不朽者已按两类护甲结果继续实走。骰面 2、4 未产生豁免，随后双方各有一次放弃反应，伤害累计至 6 点。骰面 4、4 产生一次豁免，伤害累计 4 点。这两类各占 18/36，均已在各自的可操作战桌登记续搜任务。[原裁判记录](../../../build/fixed-match-budget-v2/equipped-match/defence-continuations-139.public.json) · [两条分支战桌验收](../../../build/fixed-match-budget-v2/equipped-match/defence-table-139.public.json)

### Wave 4 与实装军表的复核

原规则工作树和外接盘的 v31 台账一致。已裁定的新增规则机制 18/18，运行时待接入记录 0。建军目录收录 118/119 条来源记录，暂缓的 Archon 及其 15 个定义均未进入本场军表。两版战桌的实际比赛房都返回 19 个分队、88 个不同的开局能力定义，88 项逐一登记为 `executable_exact`。渡鸦的 Internal Tech Module、Seeker Missile 和 Deploy Auto-Turret 均在其中。[原规则台账](../../../coordination/wave4/ability-wiring-progress.json) · [当前裁判逐项结果](http://127.0.0.1:18947/equipped-receipts/roster.json)

旧回放目录的 197 个动作条目中有 152 项曾标记 `unsupported_explicit`，其中 18 项在已有行动收据中实际执行过。在搜索中，某处部署的胜率标为未知，表示尚不能从已展开的双方行动和随机结果确定那个部署的终局价值。[旧目录与执行记录](../../../build/fixed-match-budget/roster-route-evidence.public.json)

v1 的第 291 步原始行动文件缺失。原局第 291 步后的裁判签名检查点和第 292 至 295 步的原始签名可以连回终场。从第 290 步重新执行原来的五个选择，五个完整状态哈希与原局逐个一致，人族 11 比 7 获胜。重新确认的日志另存。可用的 294 份原始动作已逐份验签并单独打包。[两套日志和状态对应表](../../../build/fixed-match-budget/equipped-match/recovery-291.public.json) · [原始动作备份清单](../../../build/fixed-match-budget/equipped-match/receipt-backup.public.json)

v2 第三回合结束，双方 2 比 2。从第 2 步的首部署前态到第 157 步计分，155 次已签名转移已反向核对。第 83 步的护甲结算有 216 种等概率骰面，0 次豁免与 1 次豁免分别有 108 种。核验双方当时的菜单后，玩家只能触发这一次结算，相对最优选择的影响确定为 0 个百分点。[第三回合计分](../../../build/fixed-match-budget-v2/equipped-match/regression-round-3.public.json) · [216 种骰面](../../../build/fixed-match-budget-v2/equipped-match/defence-outcomes-83.public.json) · [双方行动菜单核验](../../../build/fixed-match-budget-v2/equipped-match/forced-80-87.public.json)

v2 第 83 步，人族掠夺者 1 队射击神族不朽者 3 队。试走房从原局完整状态和相同裁判版本开始。护甲骰 2、4、5 产生 0 次豁免，骰面 4、3、3 产生 1 次豁免。两名玩家随后各放弃一次反应，两条路线各自通过 4 步签名重放。不朽者原有 2 点伤害，分别新增 4、2 点，累计 6、4 点，两条路线都留在场上。216 组骰面中两类各占 108 组。每类目前有一条经过后续伤害结算的样本，面对最强对手的终局独胜率未知。[第 83 步原战桌](http://127.0.0.1:18947/desk?scene=e83) · [逐组骰面和两条续走](http://127.0.0.1:18947/equipped-receipts/defence/83.json) · [分支重放记录](../../../build/fixed-match-budget-v2/equipped-match/defence-continuations-83.public.json) · [两间游戏房和各自的续搜任务](../../../build/fixed-match-budget-v2/equipped-match/defence-table-83.public.json)

v2 第 139 步是第三回合的另一处护甲结算。36 组骰序已全部经过原规则运算，0 次、1 次豁免各有 18 组。[逐组骰面](../../../build/fixed-match-budget-v2/equipped-match/defence-outcomes-139.public.json)

v1 第 285 步，人族掠夺者射击后，神族在一个伤亡分配菜单里有两种合法操作。保留哨兵 2 号模型时，它位于 (8.681, 10.4) 英寸。保留 1 号模型时，它位于 (10.8, 10.4) 英寸。两种走法均只余一个带 1 点伤害的模型，各自用同一后续策略经原裁判签名重放 10 步，终场均为人族 11 比 7。原战桌已逐项核准两个不同的续搜任务，面对双方最佳应对的终局独胜率仍未知。[打开原战桌](http://127.0.0.1:18946/desk?scene=e285&seat=player2) · [双分支原局结果](../../../build/fixed-match-budget/equipped-match/casualty-choices-285.public.json) · [战桌预览与任务](../../../build/fixed-match-budget/equipped-match/casualty-choice-table-285.public.json)

在指定人族独胜效用下，部署前值取人族可选行动的最大值。玩家选定的部署至多与最优部署持平。如果只能证明相对最优值不增，变化幅度仍未知。一次五回合实跑的胜负、按一套策略反复得到的频率，以及未观测到的对手回应，分别记录。

第 290 步的有限菜单可用 `node scripts/adversarial-search/poland-ending-tree.mjs` 续算。对单独一手，可指定 `--action <原始走法哈希> --depth 32`。菜单、每条原裁判收据和分支终局均保存到外接盘。触及深度预算会保留未知，可在更大预算下接续。用 `node scripts/adversarial-search/poland-replay-ending-tree.mjs <原始走法哈希>` 从原比赛房重新执行已完成的分支。战桌按同一回应局面的上下界判断最强走法，允许同值，并保留暂时无法排序的回应。

给指定分支分配算力可运行 `node scripts/adversarial-search/poland-continue-line.mjs --focus <任务哈希>/<已验收据哈希> --steps=2`。支持传入多个任务与收据组合，依次补走较短路线，复用既有断点。省略步数后，所选续局持续到终局。路线上的应对和骰点只说明该条续局，双方最优值仍由所有开放分支共同决定。

Wave 4 工程房 v31 已接入本版已裁定的 18/18 项新增规则机制，118/119 条建军记录可选，待接入运行时的记录为 0。唯一暂缓的建军记录为执政官，涉及 15 个定义。两份波兰军表均未选执政官。旧回放清单列出 52 个定义，其中只有 8 个与这场的实际装备重合。按选手所带单位、装备和卡牌组装实际比赛房后，88/88 个定义全部返回 executable_exact。具体时机、目标和坐标由当时的裁判菜单及执行收据核验。首部署的独胜率取决于双方后续选择和骰子分支。[Wave 4 当前接线账](../../../coordination/wave4/ability-wiring-progress.json) · [旧清单与当前比赛房逐项对照](../../../build/fixed-match-budget-v2/equipped-roster-audit.public.json) · [当前比赛房实际能力清单](http://127.0.0.1:18947/equipped-receipts/roster.json)

四个开局的对照固定同一队三名狂热者。领队在 (9, 3) 英寸，另两名分别在 (7.275, 3) 和 (10.725, 3) 英寸。可用 `poland-audit-opening-windows.mjs` 复核比赛房版本、88 项能力、两种雷诺部署后的行动席与选择、四个神族菜单、40 份逐队部署签名和相同队形的四份收据。[可重跑核验](../../../scripts/adversarial-search/poland-audit-opening-windows.mjs) · [原战桌的 82 种具体部署](../../../build/fixed-match-budget/equipped-match/opponent-82-placements.jpg)

### 本次固定双表验收记录

| 子项 | 已复验的结果 | 仍待验证 |
|---|---|---|
| 开局规则 | 人族 9 个分队，神族 10 个分队，两席均为 2000 矿、200 气。比赛房返回 88 个不同的能力定义，88 项均绑定了执行器。 | 对局中每一次具体触发、反应和骰子仍按所处局面验收。[比赛房逐项明细](http://127.0.0.1:18946/equipped-receipts/roster.json) |
| v1 双表的一次完整对局与逐步重放 | 双方全部 19 支分队实际入场。独立裁判从初态重放 295 步、197 个骰点，得到相同的终态哈希和人族 11 比 7 的胜局。全局结算 16 次远程攻击。由终局按原签名逐步反推到首部署前态，共 293 手。 | 首部署的其他走法及双方最佳回应下的独胜区间继续单独计算。[首部署战桌](http://127.0.0.1:18946/desk?scene=equipped) · [第五回合终局](http://127.0.0.1:18946/desk?scene=e295) · [逐步反推收据](http://127.0.0.1:18946/equipped-receipts/regression/5.json) |
| 同一个模型的两种首部署会怎样改变后续操作 | 从同一前态将雷诺部署在 (10.8, 31.3) 或 (42, 2.5) 英寸。狮鹫支援可在各自的 (10.8, 26.3) 或 (42, 7.5) 放置破坏无人机。将两个支援坐标对调，原裁判两次均判超出友方锚点范围。两次部署和两次实际支援均复验成功。 | 两条支援续局首回合均为 0 比 0。左侧部署的第 39 手以 6 对 9 进入第二回合，另一部署的第 37 手以 5 对 10 进入第二回合，两条线均由神族取得先手。[逐手裁判记录](../../../build/fixed-match-budget/equipped-match/opening-pair-round-one.public.json) · [左侧部署第二回合](http://127.0.0.1:18946/desk?scene=bd08b6d216002) · [另一部署第二回合](http://127.0.0.1:18946/desk?scene=b2843bd19ea11)。终局独胜区间仍为 0% 至 100%。[原战桌首部署](http://127.0.0.1:18946/desk?scene=equipped) · [裁判收据与拒绝原因](http://127.0.0.1:18946/equipped-receipts/opening-support.json) · [无人机 (10.8, 26.3)](http://127.0.0.1:18946/desk?scene=bbf4ef888aaf0) · [无人机 (42, 7.5)](http://127.0.0.1:18946/desk?scene=b232a5cd92444) · [首部署与能力同屏](../../../build/fixed-match-budget/equipped-match/opening-support-table.jpg) |
| 固定双表封边修订 v2，已验收 | 两处雷诺首部署 (10.8, 31.3)、(42, 2.5) 各对照封左、封右、保留轨道指挥部。四次合法封边均耗尽卡牌，四次试图封锁正常入场边均被裁判拒绝。六个局面均列出全部 10 个神族分队，均已重放同一队三名狂热者从下侧入场。 | 局面中的持续效果、卡牌状态、模型坐标和神族菜单均可回查。[六组分支核验](../../../build/fixed-match-budget-v2/equipped-match/edge-lock-table.public.json) · [原战桌效果](../../../build/fixed-match-budget-v2/equipped-match/edge-lock-desk-state.public.json) |
| v2 首次部署的分队和入场边，已验收 | 从比赛裁判读取 9 个可部署人族分队。渡鸦可从四边进入，其余 8 个分队各有上下两段。20/20 个组合各有实际签名和逐模型坐标，共 22 个不同部署。四模型掠夺者上侧部署已验全队入场。 | 战桌可切换分队、展开队员站位、选择比较基准、打开分支或拖动提出其他走法。具体队形仅有抽样。首部署双方独胜率仍为 0%–100%。[逐模型重放凭据](../../../build/fixed-match-budget-v2/equipped-match/opening-coverage.public.json) · [战桌画面](../../../build/fixed-match-budget-v2/equipped-match/opening-segment-comparison.jpg) · [新版首部署战桌](http://127.0.0.1:18947/desk?scene=equipped) |
| v2 原房与试走房的首部署一致性，已验收 | 将同一组 22 个部署提案逐一交给原比赛房裁判，然后独立重放每个原房签名。两个房间的军表、规则、执行器、几何规则版本和初始棋局状态相同。 | 22 组均逐项核对了裁判动作和完整行动后状态。原房从比赛第 2 步开始，试走房从第 0 步开始，唯一差异是各自日志的行动序号。每个房间保留独立签名。[两个房间的逐手对照](../../../build/fixed-match-budget-v2/equipped-match/opening-source-correspondence.public.json) |
| v2 雷诺落子后可立即执行的菜单，已验收 | 两个落点各有 7 个菜单选项，包括 3 张分别可用的 Go! Go! Go!、扫描、封边、狮鹫支援及结束激活。每个选项至少有一个实走收据，各有 12 种已验走法。 | 后续搜索还需比较不同参数和对手的合法回应。[两份菜单的逐项核对](../../../build/fixed-match-budget-v2/equipped-match/opening-menu-coverage.public.json) · [召唤进入续搜的签名](../../../build/fixed-match-budget-v2/equipped-match/opening-support-lines.public.json) |
| v2 六个神族局面的逐队回应，已验收 | 两个雷诺落点，各对照封左边、封右边和保留卡牌。每个局面均由比赛房确认 10 个不同神族分队的具体部署。60 份独立签名逐项匹配父局面、合法菜单、行动席位、队员站位、战桌选项及后续搜索登记。 | 这 60 个样本各代表一项可走的部署，双方最佳应对仍待搜索。[六个局面、60 个部署](../../../build/fixed-match-budget-v2/equipped-match/edge-lock-squad-replies.public.json) |
| v2 同一分队的位置与队形，已验收 | 六个对手局面中均使用狂热者 9 队。每处分别换一个领队落点，再做一次保留领队 (9, 3) 只改变两名队员位置的试走。封左边后，队员可从 (7.275, 3)、(10.725, 3) 改为 (7.296, 3.270)、(10.704, 2.730)。 | 12 种新增走法逐一通过裁判签名并登记续搜，每个局面仍有其他合法坐标可选。[逐模型位置与收据](../../../build/fixed-match-budget-v2/equipped-match/edge-lock-formations.public.json) |
| v1 雷诺部署后，三张移动牌和轨道指挥部各能做什么 | 两种部署各开放 7 个行动选项，6 个选项已有 10 种签名走法。三张不同的兵营战术卡各验证两个落点。同一落点用不同卡会耗尽对应卡牌，得到不同后续局面。Scanner Sweep 在 (12, 24) 和 (42, 12) 英寸创建探测标记。战桌按具体行动展示走法和裁判反馈。扫描后，轨道指挥部耗尽，原裁判随即只给出 5 项。[扫描后的原战桌](http://127.0.0.1:18946/desk?scene=bb9c1e86447aa&seat=player1) · [左侧部署菜单](http://127.0.0.1:18946/desk?scene=be0d793316d5a&seat=player1) · [另一部署菜单](http://127.0.0.1:18946/desk?scene=bb76dbfc994fd&seat=player1) | 轨道指挥部的 ComSat Station 可以选择左、右桌边。两处部署的底层执行器均验证了耗牌和封边到回合结束。固定比赛房把封边转交给“模型放置后反应”时，四次预览均被拒绝。v1 保留四次预览拒绝的记录。v2 的比赛房签名见上一行。[双部署实测明细](../../../build/fixed-match-budget/equipped-match/opening-activation-audit.public.json) · [对照核验程序](../../../scripts/adversarial-search/poland-audit-opening-activation.mjs) · [原战桌截图](../../../build/fixed-match-budget/equipped-match/raynor-activation-choices.jpg) |
| 雷诺部署后使用或保留狮鹫支援 | 两种雷诺落点都可实际召唤破坏无人机或直接结束激活。随后四个神族局面各有 10 个可部署分队，每队至少一份单独签名的部署已登记五回合续算。雷诺在 (10.8, 31.3) 召唤后已核准 15 种部署，雷诺在 (10.8, 31.3) 直接结束后已核准 82 种部署，雷诺在 (42, 2.5) 召唤后已核准 13 种部署，雷诺在 (42, 2.5) 直接结束后已核准 10 种部署。| 其余合法落点、队形、后续应对和骰路继续影响最优值。双方独胜区间均为 0% 至 100%。[四个局面的坐标、收据和战桌标识](../../../build/fixed-match-budget/equipped-match/opening-response-audit.public.json) · [左侧雷诺选择支援或结束](http://127.0.0.1:18946/desk?scene=be0d793316d5a&seat=player1) · [右侧雷诺选择支援或结束](http://127.0.0.1:18946/desk?scene=bb76dbfc994fd&seat=player1) · [神族比较 82 种部署](http://127.0.0.1:18946/desk?scene=be89ce4895288&seat=player2) |
| 两种首部署之后神族可以怎样回应 | 雷诺部署、狮鹫支援放下无人机并结束激活后，两种局面均由原裁判开放 10 个神族分队。每个局面均已核对 10 份分队部署签名并登记续搜。进入分支可以切换双方独胜视角、比较同一局面的落点和逐模型队形，也可从回应前以神族试走。[雷诺 (10.8, 31.3) 后以神族试走](http://127.0.0.1:18946/desk?scene=b0ca4b0534bbe&seat=player2) · [雷诺 (42, 2.5) 后以神族试走](http://127.0.0.1:18946/desk?scene=b1dc99dfe8c58&seat=player2) | 其他位置、队形及后续回应仍在搜索。两个首部署的最优对抗独胜区间均为 0% 至 100%。[(10.8, 31.3) 后的逐队收据](../../../build/fixed-match-budget/deployment-to-outcome/units-0d9f6acfde7510992bcddd1b42eb27934fb409dbd61b1ec5aefe9e5820e87ebb-af35c3e779123ba472a54c165127cc1f1a8e440e3077cb7264788b2126063ab9-lines.public.json) · [(42, 2.5) 后的逐队收据](../../../build/fixed-match-budget/deployment-to-outcome/units-631f61f6ddfa1ce0a4e2accd9ef394e3ffdec432f9ba52cfd42ada4c3de4fd09-73517399ffc16299b8d2beb9f743f3beeeb0e80bd449dcebcc1dc63dc209f74d-lines.public.json) |
| 同一神族回应后的掠夺者双模型队形 | 两侧试走都由神族把不朽者放在 (10.8, 4.7)。雷诺从 (10.8, 31.3) 入场的线路上，掠夺者两名模型落在 (15.5, 33.6)、(13.381, 33.6)；雷诺从 (42, 2.5) 入场的线路上，两名模型落在 (10.8, 33.6)、(8.681, 33.6)。两条支援路线的前六手共 12 份签名、逐模型坐标和局面衔接已核对。 | 两个已验证的部署选择可在原战桌回放。其余合法回应和双方最优胜率继续搜索。[第一种队形](http://127.0.0.1:18946/desk?scene=b1b4ecd8b5796) · [第二种队形](http://127.0.0.1:18946/desk?scene=b6bc424c4849c) · [两条路线的原签名索引](../../../build/fixed-match-budget/equipped-match/opening-pair-responses.public.json) |
| 首部署后的对手选择 | 雷诺部署在 (10.8, 31.3) 英寸并结束激活后，神族 10 个分队各有一份由当前版本裁判复验的部署收据。 | 每队的其他位置、队形与后续应对继续搜索。[当前版本的 10 个分队及各自收据](../../../build/fixed-match-budget/deployment-to-outcome/units-0d9f6acfde7510992bcddd1b42eb27934fb409dbd61b1ec5aefe9e5820e87ebb-0ae8d005512cf439f39724784e78ed2411d38f65d9b36ce5efda565464791a2c.public.json) |
| 同一领队落点的两种回应 | 狂热者领队均在 (42, 33.5) 英寸。两名队员横向展开或旋转队形后，产生两个不同的规则局面。两条已验证路线可以逐步查看和分别续搜。[横向队形](http://127.0.0.1:18946/desk?scene=ba85330e6cbbe) · [旋转队形](http://127.0.0.1:18946/desk?scene=b6ca4a50536e2) | 两种队形的终局胜率区间均为 0% 至 100%，目前无法排定优劣。[同一前态、逐模型坐标与区间](../../../build/fixed-match-budget/equipped-match/formation-lines.public.json) |
| 从计分反推至部署 | 逐步核对首部署至第一、二、三回合计分的 30、96、156 手。第三回合人族 3 比 2 领先。保持双方补给得分和其余点位归属，神族把 1 号或 3 号点从人族手中夺下均得到 2 比 4。 | 两种计分条件能否在对手最佳回应下达成仍待验证。[第三回合逐步证据](http://127.0.0.1:18946/equipped-receipts/regression/3.json) |
| 在第三回合试走反推得到的目标 | 第 104 步可以选择不朽者向 1 号点移动，领队距点心由 13.35 缩短至 8.35 英寸。也可以选择使徒向 3 号点移动并摆好整队四人，领队距点心由 21.69 缩短至 16.69 英寸。两个落点均已从同一前态用原裁判独立重放。 | 两种走法在后续交战中能否夺点、能否提高终局独胜率仍未知。[第 104 步原战桌](http://127.0.0.1:18946/desk?scene=e104&seat=player2) · [两组坐标与签名](../../../build/fixed-match-budget/equipped-match/marker-approaches-104.public.json) |
| 从第四回合追分条件试走不同位置 | 第 164 步神族可选择三条已经独立重放的落点。追猎者 4 队向 1 号点移动，距离由 9.45 缩短至 8.45 英寸。使徒 6 队向 3 号点移动，距离由 21.69 缩短至 16.69 英寸。追猎者 5 队向 5 号点移动，距离由 12.28 缩短至 7.28 英寸。 | 三条走法各自从同一前态出发。能否夺得两点并顶住人族回应仍未知。[第 164 步原战桌](http://127.0.0.1:18946/desk?scene=e164&seat=player2) · [移动和距离的裁判收据](../../../build/fixed-match-budget/equipped-match/marker-approaches-164.public.json) |
| 从第五回合终局反推翻盘条件 | 保持前四回合比分与第五回合击毁补给得分，神族要靠最少的两处点位变化翻盘，唯一组合是把 1 号、3 号点均从人族手中夺下，终场变为人族 9 比 11 神族。 | 同时夺下两点的合法路线及人族能否阻止仍待搜索。[第五回合计分条件与终局签名](http://127.0.0.1:18946/equipped-receipts/regression/5.json) |
| 第五回合的两处夺点尝试 | 同从第 238 步出发，哨兵 2 队移向 1 号点，距离由 17.64 缩至 13.64 英寸。使徒 6 队移向 3 号点，距离由 16.72 缩至 11.72 英寸。两条路线的整队位置均已独立重放。 | 验收两条不同的第一手移动。能否同时夺点并在对手最佳回应下翻盘仍未知。[两个移动的签名与距离](../../../build/fixed-match-budget/equipped-match/marker-approaches-238.public.json) |
| 第四回合比分与对手追分条件 | 第 232 步人族 8 比 5 领先。由计分向前核对到首部署前态，共 230 手。保持补给得分与其余点位归属，神族至少需改变两个点的归属才可取得领先。 | 第五回合神族选择先手。各候选夺点路线仍需接受对手应对。[第四回合反推收据](http://127.0.0.1:18946/equipped-receipts/regression/4.json) |
| 第五回合最后一次选择先行动的一方 | 第 289 步由神族选择。两个顺序都从同一局面提交。双方依次让过的两条路线，各自回放到人族 11 比 7 胜，共复验 12 条原裁判收据。 | 两处行动菜单仍有可选能力。双方最佳应对下，两种顺序的终局独胜区间都为 0% 至 100%。[原战桌比较](http://127.0.0.1:18946/desk?scene=e289&seat=player2) · [双方顺序的逐手收据](../../../build/fixed-match-budget/equipped-match/ending-orders.public.json) |
| 第 290 步神族考虑让过或发动能力 | 行动前双方独胜区间均为 0% 至 100%。一旦神族让过，人族唯一合法回应也是让过，随后判定控制、计分与终局均为强制操作，人族独胜 100%。同一前态，Quick Strikes 可用于 8 支分队，追猎者 Path of Shadows 有 127 个裁判列出的支付选项。 | 其他路线的对手应对继续搜索。能力支付清单中的选项与已完成的五回合路线单独计数。[第 290 步原战桌](http://127.0.0.1:18946/desk?scene=e290&seat=player2) · [双方原菜单](../../../build/fixed-match-budget/equipped-match/final-combat-menus.public.json) · [最后四手唯一合法操作的收据](../../../build/fixed-match-budget/equipped-match/forced-290-294.public.json) |
| 收官行动覆盖 | 第 290 步已与比赛房原始收据核对完整菜单。神族可以让过，或选 8 个单位之一发动 Quick Strikes，或为追猎者从 127 套支付中选一套发动 Path of Shadows，共 136 种，人族此刻没有行动权。 | 展开战桌的本步搜索可以查看合法走法总数、已得到确定终局独胜率的走法数和逐手证据。完整菜单记录该局面，首部署、移动和队形由各自的参数域裁定。[全部走法与双席菜单](http://127.0.0.1:18946/equipped-receipts/ending-menu.json) · [战桌](http://127.0.0.1:18946/desk?scene=e290&seat=player2) |
| 同一局面实际发动两种神族能力 | 第 290 步后分别让狂热者 9 队发动 Quick Strikes、追猎者 5 队发动 Path of Shadows。两条路线都从同一已验前态开始，各用 7 手完成到终场的独立重放，终局比分均为 11 比 7。 | 其余支付组合、后续行动及最佳回应仍在搜索。[查看原战桌的能力分支](http://127.0.0.1:18946/desk?scene=e290&seat=player2) · [两条完整签名路线](../../../build/fixed-match-budget/equipped-match/ending-abilities.public.json) · [原战桌神族视角截图](../../../build/fixed-match-budget/equipped-match/ending-abilities-table.jpg) |
| 第 290 步的技能支付与胜率差 | 追猎者 5 队发动 Path of Shadows，单用第 6 张战术卡、或将可用的 7 张牌全部支付，两种选择均经原裁判核准，随后 6 手均为双席唯一合法操作，终场确定人族 11 比 7。神族独胜率 0%，相对实跑让过的差为 0 个百分点。单用第 2 张卡仍可结束激活或发动 Quick Strikes。 | 单用第 2 张卡的 56 次合法转移已核对。9 个终局均为人族 11 比 7，神族独胜率为 0%，与让过相差 0 个百分点。行动前胜率仍未知。[完整分支与裁判收据](http://127.0.0.1:18946/equipped-receipts/ending-tree/1cf087797221630ed3e6e71d548c5032785bb4ef78c0eada80f5e2a57c131ff9.json) 127 种支付按实际复验逐项发布。[原战桌棋面与技能胜率](../../../build/fixed-match-budget/equipped-match/payment-choice-live-table.jpg) · [选择与比较截图](../../../build/fixed-match-budget/equipped-match/payment-choice-table.jpg) · [仅付第 6 张](http://127.0.0.1:18946/equipped-receipts/payment/8e01270c6cd50e6d8ea5c22ebaf2ff98a9f77a1d452a1a1691fa113c4cb4c6ce.json) · [支付全部 7 张](http://127.0.0.1:18946/equipped-receipts/payment/78a999ae365f1c7bcdfc4432a9872df6a333217f49ddaa6cabda0c83a113ef2f.json) · [仅付第 2 张](http://127.0.0.1:18946/equipped-receipts/payment/1cf087797221630ed3e6e71d548c5032785bb4ef78c0eada80f5e2a57c131ff9.json) |
| v1 第五回合的一种六牌支付，已验收 | 第 290 步，神族追猎者 5 队用阵营卡和第 1 至 5 张战术卡支付 Path of Shadows，保留第 6 张战术卡。独立裁判重新生成后续合法菜单，逐手复验 56 个转移。 | 9 个终局均为人族 11 比 7，待查后继为 0。这种支付后人族独胜率 100%，神族 0%。[完整支付分支](../../../build/fixed-match-budget/equipped-match/ending-tree/case-b1bd0c10f167d625b2c7cd08d09d54e7c831a14cde31075c9a22952397f93d8b.json) · [独立重放](../../../build/fixed-match-budget/equipped-match/ending-tree/replayed-b1bd0c10f167d625b2c7cd08d09d54e7c831a14cde31075c9a22952397f93d8b.public.json) |
| 第 290 步同时支付两张战术卡 | 追猎者 5 队用第 3、6 张战术卡发动 Path of Shadows。两张牌均已耗竭，随后 6 手经双方菜单核验只有唯一合法操作。终场人族 11 比 7，神族独胜率 0%，与让过相比相差 0 个百分点。 | [该支付的裁判收据](http://127.0.0.1:18946/equipped-receipts/payment/0b9ccba6433bd17618a45d6e22404582f9e6cf2db278654afa25949b3cf07ef0.json) · [本步战桌](http://127.0.0.1:18946/desk?scene=e290&seat=player2) |
| 防御骰条件概率 | 第 86 步的三颗护甲骰共 216 种等概率结果，0、1、2 次护甲成功各占 25%、50%、25%。该次原局投出 6、1、6，有 1 次成功。 | 各骰点发生后继续按双方行动求终局独胜区间。[第 86 步战桌](http://127.0.0.1:18946/desk?scene=e86) · [216 种裁判结果](http://127.0.0.1:18946/equipped-receipts/defence/86.json) |
| 反应窗口的胜率影响 | 第 188 步神族唯一的合法操作是让过，人族此刻没有可选操作。原反应执行器将该窗口的全部合法输入归为同一手，选择让过对双方独胜率的影响都是 0 个百分点。 | 第 200 步有另一个合法反应，同样的让过在该处的胜率影响仍未知。[第 188 步战桌](http://127.0.0.1:18946/desk?scene=e188) · [唯一操作核验](../../../build/fixed-match-budget/equipped-match/forced-188-189.public.json) · [第 200 步对照](http://127.0.0.1:18946/desk?scene=e200) |
| 搜索路线进入原战桌 | 逐步重放雷诺部署、结束激活、狂热者部署到 (9, 3) 英寸。分别打开回应前和回应后，两间试走房的状态哈希均与对应收据一致。浏览器显示雷诺和三名狂热者，选择一名狂热者可打开原生头像与关联行动。 | 首部署相对其他落点的终局胜率仍未知。[回应前](http://127.0.0.1:18946/desk?scene=b3b0e118cc20d) · [回应后](http://127.0.0.1:18946/desk?scene=be6b11015455e) · [两步复验记录](../../../build/fixed-match-budget/equipped-match/first-search-branch.public.json) · [战场落点](../../../build/fixed-match-budget/equipped-match/first-search-branch-board.jpg) |
| 第三回合射击续接 | 雷诺打完“正义”左轮后，可以用 C-14 步枪续射或结束射击。第 141 步宣告步枪射击，进入对手反应。第 150 步对不朽者结算 6 次命中、4 次护甲成功、2 点伤害。这些步骤已独立重放。 | 终局按当前比赛房的独立重放进度验收。[续射专项及非法目标检查](../../../build/fixed-match-budget/equipped-match/followup-shot-140.public.json) · [实际交火收据](http://127.0.0.1:18946/equipped-receipts/150.json) · [本局重放进度](../../../build/fixed-match-budget/equipped-match/verified-head.public.json) |

切换裁判代码后，搜索队列把每个已请求的走法登记到新版。两个版本可以在同一部署产生相同规则局面和不同的签名收据。重新定位时逐步核对起点、行动与规则状态，再用新版裁判复验并估值。历史路线保留原收据，按其原版本展示。

首部署战桌连接裁判后，第 2 步的原始日志、规则状态、下一手的规则行动和反推起点逐项相同。浏览器已核对同屏的 88/88 项能力、行动前与选择后的独胜区间，以及第 3 回合计分向首部署回查的 156 手。[原战桌截图](../../../build/fixed-match-budget/equipped-match/roster-and-search.jpg) · [战桌与第 3 步原签核对](../../../build/fixed-match-budget/equipped-match/first-deployment-source.public.json)

原战桌“本步搜索”里的“沿这手续搜至终局”和“从此回应续搜至终局”分别保存选定行动与选定回应。每条路线独立保存进度，工作进程轮流向前验证一步。位置扩搜继续给同一局面加入其他落点与队形。查看所选路线时可以回到任意已验步骤，在原战桌拖动模型试走。

在外接盘工作树运行以下脚本可恢复计算。队列从此前保存的位置续算。

```sh
POLAND_COMPACT_SEARCH=1 node scripts/adversarial-search/poland-continue-line.mjs --work
node scripts/adversarial-search/poland-equipped-regression.mjs --follow
```

两个命令各用一个进程。前者给指定行动和回应追加原裁判收据，后者从已复验的每次计分或终局反推至首部署。反推给出的移动目标要到当时的行动席再验证。打开对应的实跑局面后，可以用 `node scripts/adversarial-search/poland-marker-approaches.mjs 3 104` 从第 104 步为第三回合的计分条件试走。每个合法落点都要经独立裁判重放，才会出现在计分路线的走法链接中。

雷诺首部署的分支库曾发生读取错误。保留原文件和隔离时的在线备份，从父局面重放第 7、20 层的两个局面，然后核对全部 68 个局面、67 条收据及两条指定路线的保存位置。两处原菜单都重新开放。外接盘的搜索进程支持 `POLAND_COMPACT_SEARCH=1`，让局面引用完整起点中逐字相同的数据，并在读回时重新检查局面哈希。队列中的起点始终自足。[恢复与签名核验](../../../build/fixed-match-budget/deployment-to-outcome/recovery/0d9f6acfde7510992bcddd1b42eb27934fb409dbd61b1ec5aefe9e5820e87ebb/verified.public.json) · [启用时的两条路线与原文件位置](../../../build/fixed-match-budget/deployment-to-outcome/recovery/0d9f6acfde7510992bcddd1b42eb27934fb409dbd61b1ec5aefe9e5820e87ebb/activated.public.json)

另外两个两步部署分支也从保存的起点复算。掠夺者和医疗兵的首手均用原签名重放。掠夺者第二步按留存的行动和局面哈希重新签名，医疗兵第二步按新执行的收据记录。两处旧文件都已保留。[掠夺者逐步凭据](../../../build/fixed-match-budget/deployment-to-outcome/recovery/f19cc51cbe434164b09f2c64e175bef9892c81f36267a3f03cf789d302ba4621/prefix-8xM2bW/verified.public.json) · [医疗兵逐步凭据](../../../build/fixed-match-budget/deployment-to-outcome/recovery/0777fbd2b816abb3146558e025874da30a171bad0663ed2a13282778f286ec84/prefix-eOTpg5/verified.public.json)

第 290 步可按单位、能力和实际支付组合挑选原裁判开放的全部 136 种走法。选中“神族阵营卡和第 1 到 4 张战术卡”后，比赛房和试走房预览了同一动作，按相同修订号比较的结算后态与事件均相同。重复提交会续算同一任务，棋面仍停在选择前，过期局面和非法走法均被拒绝。该支付的神族独胜率仍未知。[战桌](http://127.0.0.1:18946/desk?scene=e290&seat=player2) · [操作截图](../../../build/fixed-match-budget/equipped-match/full-ending-choice-table.jpg) · [核验记录](../../../build/fixed-match-budget/equipped-match/table-choice-preview.public.json)

**D4a 已逐项核对两份开局军表。** Wave4 当前裁定范围内的 18 个新增原子已全部接入。版本候选中另列为暂缓的 Archon 没有出现在这两张参赛表中。按参赛者的装备和卡牌筛选后，现有执行器为全部 88 项返回 `executable_exact`。渡鸦的 6 项包括 Internal Tech Module 和 Seeker Missile。4 个本版时点修订各自已有使用牌与让过的原生对照。局中召唤和交错反应按实际出现的局面检查，胜率按对抗搜索的覆盖程度计算。[当前版本范围](../wave4/pvp-data-candidate.zh-CN.md) · [逐项注册结果](../../../build/fixed-match-budget/equipped-roster-audit.public.json) · [4 项时点修订的裁判记录](../wave4/native-timing-wiring.zh-CN.md)

**整局裁判已接入全部 88 项开局能力。** 灵能闪电在塔萨达尔激活中结算。已宣告的追猎导弹和破坏无人机都可能在突击阶段末结算，裁判按控制方给出届时可选的效果。原先阻止装配的报错已解除。三种能力在同一实战局面中的触发、守方选择和行动权衔接另外验收。

这 88 项取自单位的实际装备和两位选手的卡牌。比赛房同时携带两种可生成单位的档案。渡鸦放置自动炮塔，炮塔的警戒、建筑与限时存在已绑定。“诺娃秘密行动”的狮鹫支援放置破坏无人机，无人机的建筑属性与突击阶段末效果已绑定。战桌展开“本步搜索”即可逐项查看开局能力登记。[比赛房能力登记](http://127.0.0.1:18946/equipped-receipts/roster.json) · [生成单位的来源与规则绑定](../../../build/fixed-match-budget/equipped-match/generated-roster.public.json)

**从出场到首部署。** 正式裁判执行回合开始、选择人族先行动，然后从同一部署前态分别提交并重放 5 份真实走法。雷诺的落点是 (10.8, 31.3) 英寸。医疗兵分队的两个领队落点分别是 (42, 2.5) 和 (12, 33.5) 英寸，每个落点均有两种队形，共得到 5 个不同的后态。坐标由参赛军表的本机搜索生成。双方最佳应对下的人族独胜区间仍为 0% 到 100%。[签名收据摘要](../../../build/fixed-match-budget/equipped-release/first-deployment.public.json)

新绑定的比赛与旧回放分开存储。复验入口为 `scripts/adversarial-search/poland-equipped-room.mjs`，五回合实跑入口为 `poland-play.mjs --equipped`，持久搜索入口为 `poland-long-search.mjs --work 1 --equipped`。从战桌预览的核准走法进入对应房间的队列。

独立进程 `poland-replay.mjs --follow --equipped` 从第 0 步开始重新执行收到的每条比赛记录，逐步对照坐标、事件、骰点和状态哈希。下列进度只计入已独立复验的行动。另一个条件练习把渡鸦和塔萨达尔放入同一个声明的交战位置，验证支付、激活、伤害与阶段末结算。它使用相同军表和裁判，单独保存收据。[比赛冷重放进度](../../../build/fixed-match-budget/equipped-match/verified-head.public.json) · [条件练习](../../../scripts/adversarial-search/poland-equipped-timing.mjs)

**同场时序已复验。** 在声明的交战位置，渡鸦先支付并宣告导弹。塔萨达尔摆放两片力墙，第 8 手灵能闪电对自己和渡鸦各造成 1 点伤害。双方让过后，第 12 手才宣告导弹命中，随后经过双方反应、护甲和伤害结算。17 手重放到同一近战阶段状态。同一名控制者的导弹与破坏无人机同时到期时，两种顺序的实装结果见下文。[时序实验收据摘要](../../../build/fixed-match-budget/equipped-timing/timing.public.json)

**实跑回放与试走。** 在战桌上用“上一步”“下一步”或输入已复验步数，原玩家界面会恢复当时的站位与行动席。可查看该步的原始签名收据、比较实跑下一手，或拖动模型尝试其他走法。回访已经试走过的步数时，从原始实跑局面打开新的分支。当前开放到独立重放进程公布的位置。第 11 步已验证为人族掠夺者编队的激活窗口，原局下一手为结束激活。[第 11 步战桌](http://127.0.0.1:18946/desk?scene=e11) · [实跑与试走核对](../../../build/fixed-match-budget/equipped-match/study-11.public.json)

“胜率视角”可以切换人族独胜与神族独胜，平局对双方的独胜效用都记为零。对手某个回应只有在它的保守界优于或等于同一局面其余全部选择时才显示“已证最优”。未展开的选择保留 0 到 1 的界。每份核准的走法都可单独搜索；附近坐标候选包含整队平移、领队固定时的队形转动和单个队员移动。

**首部署的队形扩搜。** 从领队在 (42, 2.5) 的横队出发，另外 4 份医疗兵部署都通过原裁判并进入整局续搜，包含 2 次领队换位和 2 次领队固定、队员换位。每个新方案均保存精确到千分之一英寸的模型坐标。该批对独胜区间的收窄仍为零。[医疗兵的 4 个新方案](../../../build/fixed-match-budget/equipped-match/first-deployment-neighbors.public.json)

**从同一个对手局面比较位置。** 从第 11 步回放起点结束掠夺者激活后，神族可以把同一台追猎者部署到 (6, 4.7) 或 (5.646, 5.312) 英寸。另一组已复验的回应是狂热者领队到 (42, 33.5) 或 (41.646, 34.112) 英寸。战桌按行动前的日志头分组，可换比较基准、查看队员的精确落点和各自签名收据。这四种走法的双方独胜区间均为 0%–100%。[第 11 步战桌](http://127.0.0.1:18946/desk?scene=e11) · [该局面的搜索结果](http://127.0.0.1:18946/equipped-receipts/start/e11.json)

对手位置扩搜可以用 `node scripts/adversarial-search/poland-widen-replies.mjs --follow` 续算。`--batch N` 只尝试 N 个候选。每个落点从同一局面的实证动作出发，包含邻近变形与沿部署边采样。裁判接受并独立重放成功后，才把新后继和收据加入原搜索树。被拒落点记入该局面的尝试记录。独胜区间继续保留未覆盖位置、其他走法和余下骰点。

第一手部署菜单有 9 个人族分队。先前登记的 9 种走法集中于雷诺和一个医疗兵分队。逐队展开后，9 个分队均有实际裁判核准的部署，共登记 16 种走法。可用 `node scripts/adversarial-search/poland-seed-opening-units.mjs` 按同一比赛版本恢复登记。第 11 步后的回应还复验了一组领队同在 (42, 33.5) 的狂热者队形。两名队员分别可以位于 (40.185, 33.5)、(43.815, 33.5)，或 (40.207, 33.784)、(43.793, 33.216)。[逐队名册与搜索任务](../../../build/fixed-match-budget/equipped-match/opening-unit-search.public.json) · [改变队形的收据](http://127.0.0.1:18946/equipped-receipts/search/45fa84554239e9b462d17acd94e162a108e81bc36763545245851a08020680a0/5fc39c7f00cbac87a0686d78275f5c3ffa13887d653397311cd99a8ae49150ae.json)

第 35 和第 101 步后均遇到同分争先。已对照实跑记录核验原裁判的四颗 D6 争先内核。在 1,296 种等概率骰序中，人族和神族当次各胜出 575 种，146 种同点重掷。重掷至分出先手，两边各为 50%。这一数值描述下回合的先手归属。后续交战和最终独胜率继续独立估值。[第 36 步争先收据](http://127.0.0.1:18946/equipped-receipts/36.json) · [原规则的有限概率空间](../../../packages/rule-atoms/initiative-roll-off-kernel-v1.mjs)

第 86 步后的防御骰有 216 种有序结果。`node scripts/adversarial-search/poland-defence-outcomes.mjs 86 216` 从比赛的已复验前态运行，先用实跑骰序逐字核对事件哈希，再用原条件骰接口运行其他骰序。每次都保存裁判给出的装甲检定结果及规则状态哈希。战桌可查看已覆盖的组数与各点数的组数。各组后续的防御选择及整局效用需另外求解。[第 86 步条件骰记录](http://127.0.0.1:18946/equipped-receipts/defence/86.json)

对手的整支部队可按 `poland-widen-replies.mjs --units <搜索任务哈希> <对手局面日志头>` 逐队检查。输入引用该任务内部的同一对手局面。每个可部署分队各寻找一个能通过独立重放的具体队形，随后可以继续用 `--follow` 扩展对应位置。`poland-certify-only-actions.mjs --terminal-suffix` 等待比赛终局通过独立重放后，沿原实跑从终局向前检验连续的必选决策，使用实际胜者更新战桌上的逐步独胜区间。

在同一组声明位置的条件练习中，渡鸦的导弹和狮鹫支援生成的破坏无人机同时等待突击阶段末结算。人族从同一第 9 步局面分别选择两种先后顺序，两条分支均有 29 手签名收据，并从各自起点重放至战斗阶段。先无人机的这条骰序记录到神族因损失塔萨达尔而失去 1 点补给。另一条骰序没有相应损失。每条分支都保留自己的真实掷骰，顺序的整局净胜率影响仍未知。[先导弹](../../../build/fixed-match-budget/equipped-timing/griffin-ready/seeker-first/timing.public.json) · [先无人机](../../../build/fixed-match-budget/equipped-timing/griffin-ready/drone-first/timing.public.json)

**强制动作的影响已经可以定量回答。** 从第 0、31、32、33、34 步的局面看，行动方各有唯一的有限动作、参数域为零，对方也没有可选动作。选这一手与行动前的独胜概率严格相等，两方的变化都是 0 个百分点。其中第 0 步是自动开场，首个由玩家摆放模型的局面在第 2 步之后。[开场核验](../../../build/fixed-match-budget/equipped-match/forced-0-2.public.json) · [回合末核验](../../../build/fixed-match-budget/equipped-match/forced-actions.public.json) · [第 31 步战桌](http://127.0.0.1:18946/desk?scene=e31)

`poland-recorded-values.mjs --follow` 沿已独立重放的原始收据向前读取，再从当前最远局面往回计算每一步的区间。对已选行动只计入实际骰向量所占的概率，剩余骰面和未核验的对手选项保留未知。第 5 回合终局经冷重放后，回算才使用裁判记录的赢家。试走房的有限动作键含有本房间及修订号，接入时重新匹配裁判动作并核对完整动作哈希。原局数值按原局的规则绑定、前态和日志头单独展示。[逐步回算数据](../../../build/fixed-match-budget/equipped-match/source-values.public.json) · [复验任意一段的强制动作](../../../scripts/adversarial-search/poland-certify-only-actions.mjs)

**新军表配置的首次实跑交火已独立重放。** 第二回合第 58 步雷诺宣告用 C-14 步枪射击不朽者。双方各让过一次后，裁判保留射击方的命中骰窗口。第 61 步掷命中骰，第 65 步完成结算，5 次命中、0 点伤害、移除 0 个模型。此前学院卡的折扣查询会在已绑定的目标反应状态上加入临时字段，令后续菜单无法读取。现由已宣告攻击的裁判继续生成该窗口的菜单，并继续校验状态完整性。从第 64 步的战桌展开“本步搜索”可查看这次实际交火。[交火前的原战桌](http://127.0.0.1:18946/desk?scene=e64) · [第 65 步裁判收据](http://127.0.0.1:18946/equipped-receipts/65.json) · [反应关闭后的双席菜单](../../../build/fixed-match-budget/equipped-match/target-window-resume.public.json)

[实装军表首部署战桌](http://127.0.0.1:18946/desk?scene=equipped) · [旧版五回合回放对应战桌](http://127.0.0.1:18945/desk?scene=r2) · [上游接入契约](../../../../portable-search-kit/docs/PORT.md) · [两份军表及比赛录像](poland-r1.zh-CN.md)

第 64 步已从原状态和日志头打开独立试走房。两房中下一手的规则动作相同，只有行动方可执行射击闪避与伤害结算。第 73 步不朽者以左侧光子炮攻击雷诺，结算 2 点伤害。这两条交火都出现在参赛军表从部署开始的同一条实跑里。[交火前战桌截图](../../../build/fixed-match-budget/equipped-match/study-64.jpg) · [原局与试走房的匹配](../../../build/fixed-match-budget/equipped-match/study-64.public.json) · [不朽者射击收据](http://127.0.0.1:18946/equipped-receipts/73.json)

在单独设置站位的双表练习中，渡鸦的导弹有多种 1 CP 支付法。选择学院卡支付后，雷诺第 4 手仍可使用阵营卡的“狮鹫支援”。裁判耗竭该阵营卡并实际生成破坏无人机。以阵营卡支付导弹的另一条记录从相同前态开始。两种支付对整局独胜率的差值仍未知。[保留阵营卡后的生成记录](../../../build/fixed-match-budget/equipped-timing/griffin-ready/seeker-first/trace.json) · [使用阵营卡支付的记录](../../../build/fixed-match-budget/equipped-timing/seeker-first/trace.json)

独立重放现在给已复验步数保存原裁判签名的检查点。战桌按需验签、核对原比赛的状态和日志头后恢复。第 64 步的压缩检查点为 1,514,623 字节，在已启动的裁判中读取并核对用时 3.569 秒，和逐手重放得到完全相同的局面。将比分改动 1 分后，裁判拒绝该检查点。首次启动裁判和加载原生页面耗时另计。[检查点复验结果](../../../build/fixed-match-budget/equipped-match/checkpoint-64.public.json)

医疗兵在 (42, 2.5) 的早期搜索分支曾有磁盘读错。保留了原数据库和可读部分。5 次转移与 6 个局面已从根局面在新进程重放。旧的第 2 手确认无法读回，其结果由 3 份可读的历史后继签名交叉核对。当前分支保留首手原收据，并为后四次转移保存新收据。新旧日志标识有逐条映射，分支尚无终局。[恢复清单](../../../build/fixed-match-budget/deployment-to-outcome/recovery/86c15784e40034be493e8ac697a871e05d5090d8d0d139be06bf122a9bc837e7/indexed-recovery.public.json) · [独立重放](../../../build/fixed-match-budget/deployment-to-outcome/recovery/86c15784e40034be493e8ac697a871e05d5090d8d0d139be06bf122a9bc837e7/cold-checked.public.json)
