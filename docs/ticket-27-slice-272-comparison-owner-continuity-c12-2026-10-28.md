# T27 / S272：Plan 修订后的比较负责人接续

## 本轮范围

P1/P2/P4/P5 的未完成交接继续单步调试。沿已保存的 r4/event3497 隔离链，不重跑旧方法收尾或六域复审。真实模型、原 B/209/A–F 和对局均不启动。

当前统计：T27 5/6；T23 33/36；余 S272/S248/S249/S250 四片。正式 Plan 0/6、新局 0/12。下述离线注入不增加正式产物，不证明模型策略能力。

## 已修产品缺陷

真实症状：现有 Teach 提案在 Plan r3 时产生，r4 仅修计划后，比较作者任务却立即变为 superseded；任务已存在的判断又让调度器不再创建后继，流程没有可执行任务。

原因不是缺工具或模型没回答：新比较入口把旧 Teach 作为当前 Plan 依赖，遗漏了已存在的只读历史用途。提案仍可供当前作者审视，但不是当前规则事实。

修复 `packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs`：

- superseded Teach 显式以 historical_reference 读取；当前完整军表/Plan 另行投影。
- 旧作者任务已失效时，创建当前 Plan revision 的唯一后继；保留旧任务、输入、失败和次数，不覆盖原件。
- 已有当前后继不重复排入；来源/军表/规则的约束不放宽。

## 实际步骤与结果

产物目录：`build/slice272-comparison-product-step-c12-TuWd9D/`。每步保存原始请求、显式离线回复、checkpoint、artifact 与 `result.json`。报告不是生产结果。

| 步骤 | 实际输入与操作 | 实际结果 |
|---|---|---|
| 1 | r4/event3497 调用正式 comparison progress | 复现作者立即 superseded、无请求派发；event3498。产品 RED。 |
| 2 | 修复上述调度后续原停点 | r4 作者请求实际准备完成，旧 Teach 明确历史用途，完整 r4 正文送达；event3506。产品定点 GREEN，无 Provider。 |
| 3 | 将只供控制流使用的实验室替换为真实冻结 Rules/Builder/地图端口 | 冻结根和规则身份匹配，但资料重复发布被拒绝。定位为调试存储的编号算法，不是事实不同。 |
| 4 | 只修调试存储、续未完成准备 | 同一参与单位正文原样复用；实际请求提供伤害、伤亡、Supply 和火力交换等 13 项测量，不再只有冲锋概率。event3514。 |
| 5 | 显式注入作者的局部比较提案，经实际 Schema、读取资格和决策处理 | 正常 evidence_ready，failure=null；event3522。表和 Plan 不变。不是已完成实验，不是模型自主生成。 |
| 6 | 正式 comparison progress 消费保存作者决定 | 独立价值审核请求实际准备，event3529；同一提案、当前 Plan、来源和三项审核义务完整交付。 |
| 7 | 显式注入独立价值审核，逐条17项声明及3项总检查；待测结果标为 experiment_measurement | 正常 evidence_ready，failure=null；event3536。未宣称测量完成，下一仍需正式准入评估和方法设计。 |
| 8 | 正式 progress 消费审核，实际准备 `purpose:v1` 方法设计请求 | event3547，唯一活动任务 ready，无失败；Provider 前正常停止。作者完整提案和 criterion 均逐值一致，1条 experiment_measurement 原样传递；mayDesign=true，experimentExecuted/strategyApproved/planApproved=false。 |

### 两处调试器修正，不计产品缺陷

原控制流夹具只有描述/恢复方法，没有 queryProbability 等真实方法。能力目录按实际方法登记，故只剩不依赖这些方法的冲锋摘要；不能为此修改产品来虚报能力。现从原产品保存的 immutable laboratory source 读取精确根，用同一 V6 Rules、官方 Builder 与地图端口构造完整实验室。

随后资料正文逐字段和序列化字节完全相同，但夹具 put 使用 canonical contract hash，生产 store 使用原 JSON 字节 SHA256，导致同一 evidence ID 指向不同地址。现按生产字节寻址；旧离线地址仍可读、已存原件不改。没有把冲突检查删除，也没有改签生产文件。

## 作者这次具体选择了什么

离线工程输入见 `offline-owner-choice.json`，不是实际模型回复：

- 当前表保留，选择一个局部首攻分工：Goliath 与带 Rocket Launcher/AGG-12 的 Marine，谁先对冻结参考 Corpser 射击。
- 两种选择各使用一个激活机会；保持目标状态、距离、LOS/地形效果一致，分别由 Native 核验合法武器、编队和窗口。
- 先声明 expectedDamage、差异阈值 0.5、支持/反驳/无实质差异的选择后果，再设计方法。不投一次随机骰子来证明期望。
- 仅能影响该条件下的 Plan 分工；不证明整个双单位组合、所有大型目标、反载具、控点、Supply 或胜率。
- 这只是待独立审查的设计请求，尚无两分臂测量，不能标为策略改善或正式通过。

## 后续单步：阈值合同统一与设计退回

步骤8后逐句检查发现，我们自己编写的离线作者夹具把“至少多0.5”当作改变分工条件，而原生比较规则把 `abs(delta) <= 0.5` 算作中性。步骤7的离线审核也遗漏了它。这不是一次真实模型错误；不能用该注入审核证明语义正确。

工程输入确有缺口：作者 `criterion.minimumDifference` 没有方法端已有的边界说明，作者与审核请求也没有交付同一条精确定义。现共用中性容差描述，明确严格超出才支持/反驳，等号中性；作者仍自行决定容差与战略理由，不改计算结果或替作者选赢家。

- `roster-comparison-intent-v1.mjs`：作者与方法共用字段合同。
- `roster-comparison-redesign-v1.mjs`、`roster-comparison-value-review-v1.mjs`：实际作者/审核输入交付同一说明。
- 具体失败门 `slice272-owner-tolerance-contract-c12-DSPz5M` RED；唯一 GREEN `slice272-owner-tolerance-contract-c12-eU6CB4`，覆盖共享字段及两个实际角色构造器。0 Provider/Native/生产写，已过前缀不重跑。

| 步骤 | 操作 | 结果 |
|---|---|---|
| 9 | 显式设计退回：指出包容边界冲突，不伪造实验 | event3557，设计正常 evidence_ready，比较为 design_returned_without_experiment，未解决且未批准 |
| 10 | 正常产品调度，不手改旧作者结果 | event3565，原问题作者的 design-return:decision 已准备 |
| 11 | 注入新作者修订，仍选相同单位/指标/0.5，仅纠正严格边界 | event3573，实际 evidence_ready、failure=null；当前表和Plan未改 |
| 12 | 正常产品调度消费修订 | 新独立价值审核请求已准备，作者新原句与同一阈值说明实际送达；后续未完成步骤继续单步执行 |

调试驱动新增显式交互命令：同一个已初始化产品 Run 每次只处理一个未完成角色，并保存断点后等待下一命令；不为每个角色重复冷恢复。它不自动填回复、不调用 Provider、不绕过 Schema 或产品审核，也不是线上性能测试。设计/价值审核仍为明确离线注入，真实有限测量及最终发布尚待。

### 真实有限工具已推进，不再只有角色注入

| 步骤 | 实际推进 | 边界 |
|---|---|---|
| 13–15 | 修订后价值审核保存；`purpose:v2` 设计请求及回复均正常；event3610 | 判据逐值保留，不是已测结果 |
| 16–18 | 14项方法前置检查保存，正常进入实验角色；event3638 | 显式离线审核，不是实际模型效果证明 |
| 19–21 | 正式读取工具片段与根场景；提交共同静态工作单，event3668 | 未读取者不能直接冒用别人的引用 |
| 22 | 实际 `querySpatial / space.solve_static_formation`，event3674，回执 `c48d518e…` | 7次评估返回3个候选；不是连续空间最优或到达证明 |
| 23–26 | 按真实回执汇总，下一方法角色被正常唤起，再读候选0原件；event3713 | 无重求解，不只相信摘要；两次伤害仍未测 |
| 27–28 | 明确选择候选0，正式排入应用→假设阶段→菜单读取三步；event3734 | 工作单接受不等于工具已应用 |
| 29 | 实际 `runFormationSelectionBranch` 应用候选0，event3739，回执 `fd697e1f…` | 三单位Native完整几何均ok；正式表/Plan/房间未改 |

真实静态结果：Corpser 3模型、Goliath 1模型、Marine 6模型。两条攻击者→Corpser最近底盘距离均为6000 milli-inches，三单位均未接敌。候选0为 `static-group-dc034baf5d4f249a3d247e44`；应用后状态 `e2283b84fcee30038eaa51089044d65f1c935216fea1ca19ce104a17829a217b`。使用原地图与真实配置，不造fallback、模型位置回执或伤害数字。

这两次真实实验室操作没有调用 Provider、没有推进真实对局。后续仍必须读取真实攻击菜单，再在同一条件场景上测量双方伤害期望、审核来源并交作者使用。不得用几何合法替代比较完成。

性能待项（不据此停掉正确性主线）：同一隔离 Run 的步骤27/28分别149.128s/191.723s，布局应用步骤29为94.664s，均无真实模型调用。驱动的stepMilliseconds含产品调度和advance，不含末尾checkpoint压缩保存。尚未单独剖析，不能猜测为模型慢、不能声称线上性能达标；作为后续精确定位输入。

### 菜单已读到；发现本离线用例的激活/武器测量口径不匹配

步骤30/event3744 的 `runScenarioBranch`（`6f239094…`）保位创建明示Assault/player1假设，三单位几何仍ok、资源/地形保留、生命周期推进0。步骤31/event3749 的实际inspect（`92c8f4d…`）在状态 `45b57c7956bed8feed2621b4da43ba1cf238bc580ca3bdd989f77bc7a32dc4ed` 返回可用菜单：Goliath四个射击武器域，Marine三个；C-14域当前有5个参与模型，AGG-12独立成域。准备阶段已走通，不是没有合法射击目标。

但**本次离线作者/方法夹具把“整次单位激活”与“一次武器组概率查询”混在一起，之前离线前置审核也未捕获这一点**。这是我们这份验收设计的不足，不能冒称已验证真实模型自动识别，不能默认挑一个域就代表完整单位火力。

来源核对：

- `official-selected-roster-ranged-action-runtime-v1.mjs` 的 `profilesAllowedByPending` 按已用模型/武器筛后续可射击配置；实际结算保存 `pendingCurrentProductRangedSequence`，仍有合法配置时不结束激活。
- `pregame-scene-laboratory-v1.mjs::queryProbability` 选择一个真实domain/profile并调用一次attack_probability；不是序列合计。
- `spatial-query-contracts-v1.mjs` 的attack_probability与fire_zone_exchange明确排除sequential combined volleys/combined attack losses。现有公开合同不能据此给出整激活合计；不得简单求和，因为共享模型、武器排他和伤亡后态会影响后续批次。

下一项属于已有C04工具能力核对：先确认并补足有界、显式武器序列的整次激活测量（复用同Native与概率分布，不掷一次随机骰子当期望）。如果需要改变原比较问题，必须由作者显式重登记并审核，不能在方法里静默缩为单武器。当前几何与菜单原件直接复用；在该口径解决前不查任意单武器来凑赢家，也不宣称策略提升或正式发布。

### 续行：能力边界核对与正常资料确认

继续同一PID11826和隔离Run，没有冷重建、真实Provider或新对局。

| 步骤 | 实际结果 | 结论边界 |
|---|---|---|
| 32–33 | 菜单后事实汇总保存，event3762，`e34231c9…`；下一方法ready | 不代表伤害已测；只报告真实几何/菜单和测量口径问题 |
| 34–35 | 方法读取626正式概率合同；离线输入把636的深层设计误写为根字段，event3786 | `path_missing`被保留，产品返回同一原件的准确路径；这是本次夹具错误，不是缺能力证据 |
| 36–37 | 按导航补读`/proposals/0/comparisonPurpose/decisionTest/decisionPolicy`和652菜单，event3808 | 旧失败及成功读取都保留，没有重跑626合同或几何查询 |
| 38–39 | 提交有来源的blocked结论；产品先自动交付完整652并请求作者明确确认，event3819后准备新请求 | `evidence_reads_pending_recheck`是正常资料交接，不是Schema纠错或无后继死锁；尚不能声称blocked已获独立核对 |

实际依据来自已经公开给角色的合同与回执，而非地址错误：626只承诺一个选定攻击且排除连续合计；636以一次激活为目标/机会代价但仅测单攻击；652确有多个不同武器域。方法不能选择任一武器后扩大为整激活结果。应验证缺口归还和后续负责人的明确决定；此分支无伤害数值或赢家，不增加能力4的验收数量。

| 后续步骤 | 实际结果 | 归属 |
|---|---|---|
| 40–41 | 新证据确认后，方法结论`ec5545a9…`正常evidence_ready，event3843；独立审核请求准备至3850 | 正常交接，不是卡住、重查或事实批准 |
| 42–43 | 审核读菜单原件后提交两条判断，event3867 | 离线审核错误引用被审结论656作为佐证，产品正确返回`review_subject_is_not_evidence`，另补完整651原件；不能把全部needs_model_choice都说成正常补读 |
| 44–45 | 当前协议已是局部`checkPatches`，却提交旧完整`checks` | 离线输入在dispatch前被正确拒绝；进程11826正常退出。不是新模型调用，也未执行无效回复 |

修正只针对离线输入：`offline-scope-review-local-patch.json`对q1使用reported_error，对同样含被审对象引用的q2显式new_finding；真正依据仍是已读657工具合同、658原设计、651原生菜单。被审对象656保留为上下文，不当独立证明。保留原输入/失败/计数，从step45保存断点只执行未通过修订，已成场景和读取前缀不重放。产品验证器未放宽、原生产未改。补验结果在后续记录，不凭文件写好宣称通过。

步骤46唯一修订结果：event3894，审核`39b6cf1e…`为evidence_ready、failure=null；PID7553正常exit0。现唯一活动任务是原方法的`strategy-frontier`，ready，未重排Native或相同调查。累计20条明确离线注入、0真实Provider、0生产写；未把审核“支持缺口”改成实验已完成。原比较仍not_started，ownerReturned/comparisonResolved仍false，因为原作者尚未决定如何处理未测的问题。下一请求只核对该负责人收到的完整上下文，不回放前缀。

步骤47：event3902实际准备原负责人的`roster_workflow_strategy_decision`请求，文件`step-47-request.json.gz`。`wholeDraft`包含revision/mode/rosterEditAuthority/candidateInput/plan；`investigationFrontier`保留原目标、2批实际工作、`fact_owner_blocked`和未测整激活问题，`acceptanceGranted=false`、`nativeActionSucceededByHandoff=false`。实际请求亦含原比较设计、已有场景/菜单来源及当前工具能力；不是只入队未组装。PID8770正常exit0，无在途请求；下一只接此负责人决定。该段没有新增产品代码变更，新增离线输入和逐步原件、更新本报告/TG07/CURRENT_WORK/TASKS；没有提交、删除、安装、联网或子代理。既有三条旧任务收尾已通过，不是当前阻塞；完整比较/最终发布与真实模型稳定性仍未验收。

## 边界与下一步（以下为步骤8时记录）

价值审核到方法设计的工程交接已完成。下一从步骤8保存的实际设计请求继续设计/方法、真实限定测量、结果回交及最终发布，不重复步骤5/7。PID97730已结束。整个工程链未通过前继续停模；不能用注入的批准或任选延期关闭来满足策略能力证明。

原 E7Jbhw 生产 workflow SHA256 仍为 `ac552fcfaee6ae5b39e8fddbcc84320252e4bf0ba4da1c2896bf93fb2d01123f`。本轮截至步骤8：0真实 Provider、0新 Native 测量、0生产写，2条显式离线回复。没有删除、安装、联网、提交或启动子代理。

### 本轮 diff 摘要

- 产品：只改 `roster-hypothesis-cycle-v1.mjs` 的 Plan-only 作者接续及旧提案读取用途。
- 调试：新增 `debug-slice272-comparison-product-step-c12.mjs`；按实际请求 Schema 先检查再注入，冻结根与真实测量端口复用、生产字节寻址、精确记录停止与拒绝，不把返回即成功。
- 证据：build 中保存两份明确离线夹具及八步原件；未执行当前有限比较，不生成 Native 成功回执。
- 记录：更新 CURRENT_WORK、根 TASKS/PROJECT_MEMORY 和本文。其他工作树/项目不修改，不提交。

`harnessLoopUsed=true`；target=StarCraft；routes=战略作者→独立比较审核；tool=正式比较调度/资料登记/作者处理；无 UI/战史/训练晋级；`trainingTruth=false`。任何测量/后审缺口仍阻止该能力验收，调度通过不替代事实或策略通过。
