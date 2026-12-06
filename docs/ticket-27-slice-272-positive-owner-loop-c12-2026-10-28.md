# T27 / S272：证据回交到根级决策的离线单步记录

日期：2026-10-27 至 2026-10-28。对应用户“走一轮试试呢”。

## 结论与边界

### 2026-10-28 续修：三条旧方法阻塞已解除，进入六域终审队列

从本报告的9yOhEr/event2882继续，未重放37条已过注入回复。根因是：重复查询触发战略回交后，原失败工具及等待它的汇总/修复选择没有获得终态；旧停止摘要虽然被生命周期视为已回交，其依赖者仍永远等待成功回执。

P1/P5新增共同的“委派方法控制收尾”投影，核对已有暂停记录、原负责人、战略回复及保存结果、接替负责人和版本；沿显式所有权及数据依赖关闭旧方法，不凭ID前缀或顶层retain批量清任务。用独立control report保存原状态/失败/结果/次数，终态为returned_to_owner，**不写tool成功、不批准事实或Plan**。接替负责人仍负责原问题的证据和审核。运行中/未知请求、缺回交记录、错绑、过期或其他活跃消费者依赖时，不自动关闭。核心冷恢复及新回交入队使用同一投影。

- RED：[1w3EpA](../build/slice272-returned-method-settlement-c12-1w3EpA/result.json)，实际产品核心恢复后仍有原三条active work。
- 唯一GREEN：[OBDo6n](../build/slice272-returned-method-settlement-c12-OBDo6n/result.json)。三条active→0；连同原已被视为返回的停止摘要，共4条记录保存正式控制终态。原失败、输入、结果、次数和全部已完成工作逐值保留；冷恢复幂等；五类不安全情形仍阻止自动收尾。
- 同一产品`requestFinalReviews()`实际排入6条ready：单位选择、计分时序、地图到达、火力战损、对手反制、计划连续性。只排队，**没有注入通过回复**。发布仍false，不是完整生成验收。
- 新恢复点：`build/slice272-returned-method-settlement-c12-OBDo6n/isolated-checkpoint.json.gz`，event2884；同目录artifact闭包完整。2883为控制收尾，2884为终审入队。
- 新增Provider0、Native0、注入回复0、生产写0；原E7Jbhw workflow字节不变。未运行旧已过门、浏览器、对局，未提交。

本轮diff：新增`roster-workflow-returned-method-settlement-v1.mjs`；核心`roster-decision-workflow-v1.mjs`接入原子收尾；`roster-workflow-graph-v1.mjs`识别有凭据的控制终态；新增定点脚本`debug-slice272-returned-method-settlement-c12.mjs`及本记录。`harnessLoopUsed=true`、`targetGames=[starcraft]`、`trainingTruth=false`。技能要求使本次只在实际产品停点先RED再一次GREEN，不靠改模型文本或删除旧失败过门。

**下一步**从OBDo6n接未完成六域终审与最终交付的离线逐步验证，不重做来源/作者前缀。工程全链未完成之前继续停模；正式Plan0/6、新局0/12、T27 5/6、T23 33/36、相关余4片不变。以下保留本次修复前的历史结论。

**充分证据→来源审核→原问题覆盖→逐层战略回交→根级保留决定，已在隔离副本走通。完整生成/发布尚未通过。**

本轮修复一处真实产品输入缺陷：联合修订后的根级战略决策只收到军表/费用摘要及历史决定，未收到当前完整 Plan。现在由共享资料组装器向战略决策角色提供同一份当前完整军表、Plan、版本和编辑权限。没有修改计划内容或替模型选择策略。

最后停点仍有三条旧到达查询/修复工作未结算，且六域终审尚未完成。`readyForRelease=false`、`acceptanceGranted=false`，不可启动生产或对局。

- 使用真实已存工作流、工具原件和产品 Run/调度/读取/审核/决定接口；模型端口为明确标记的离线回复注入。
- 成功阶段共 **37 条注入回复**，不是37次付费模型请求；冷边界逐步保存。不能据此证明真实模型策略提高或自主收敛。
- 新增真实 Provider 调用0，Native计算/对局动作0，生产断点写入0。实验资产不晋升训练真值。
- 原生产仍 `slice272-product-generation-v645-E7Jbhw` / event2500 / draft r3，SHA256：`ac552fcfaee6ae5b39e8fddbcc84320252e4bf0ba4da1c2896bf93fb2d01123f`。
- 军表、Plan、旧费用、旧失败和已过验证不改、不清、不重跑。全部本轮离线子进程已经退出；无后台生产。
- T27 5/6，T23 33/36；相关余 S272/S248/S249/S250 共4片。正式 Plan 0/6、新对局0/12。

## 先核对原件，不重新计算

上一隔离门 `slice272-paused-owner-chain-c12-0QEzSM` 正确保留三个必要缺证，但其夹具未核对状态关系。不能据此认定两个 hash 对应的场景冲突。

| 已存来源 | 本轮读到的事实 | 不能推导的结论 |
|---|---|---|
| 442：地图部署原件 | player1 的入口为 `red-entry-1` | 不单独证明某单位能部署/到达 |
| 502：原生选择先手转换 | `79e51458… → 6928322d…`，只改变 `phaseFirstActorByRound` 和 `log` | hash 改变不等于换了地图；也不是新查询 |
| 522：原生有界单单位到达见证的分段视图 | 同源、从692后态出发，marine-1在两个先手分支均有R2 Assault到marker1并当时控制的见证 | 不证明持续持守、实得VP、全军同时到达、最早回合或策略最优 |

522对应的原始receipt位于 `2d845dd834797abb3af1dd26a302009e31c62b52ca3271c2a9c3840cee251e1b`。既有计算为36状态、35次Native尝试、randomDraws0；本轮均未重演。地图来源hash均为 `4871ab61260d5d9ca0052bb7cc5ac68ebeb95d0967e2d484967c924dd3d8d6a7`。

## 实际步骤：要求什么、读取什么、返回什么

路径均位于本工作树 `build/`。每个成功目录含 `result.json`、隔离checkpoint、新artifact闭包和逐条 `step-N-communication.json.gz`；后者保存实际组装的request/prompt及明确标记的注入reply。公开理由不是模型隐藏思维链。

| 步骤 | 角色与任务 | 实际结果 | 注入回复 / 停点 | 证据目录 |
|---|---|---|---|---|
| 1 | 来源修订者补读442/502/522；三项原子来源核验；原问题覆盖审核 | 三问题按原件条件回答；生成下一战略负责人，不发布Plan | 10 / event2646 | [M5HE72](../build/slice272-evidence-return-c12-M5HE72/result.json) |
| 2 | 最内层战略负责人读取完整草案及新事实 | 保存有依据retain，无新调查、无改表改Plan，回交上一级 | 2 / event2675 | [51pVfW](../build/slice272-evidence-return-c12-51pVfW/result.json) |
| 3 | 上一级事实负责人对原问题作答并独立审核 | 来源与覆盖通过，返回第二层战略负责人 | 10 / event2747 | [7N6ktJ](../build/slice272-evidence-return-c12-7N6ktJ/result.json) |
| 4 | 第二层战略负责人 | 保留当前方案及其他已声明选择；不把条件方案说成实测优势 | 2 / event2775 | [uNJaEU](../build/slice272-evidence-return-c12-uNJaEU/result.json) |
| 5 | 根级事实负责人和来源/覆盖审核 | 新事实完整返回根级战略决策 | 10 / event2848 | [NCz1LM](../build/slice272-evidence-return-c12-NCz1LM/result.json) |
| 6 | 检查实际根级战略请求的输入 | 修前缺完整Plan；修后逐值等于保存的当前完整草案，仅读一次不决策 | 1 / event2857 | [SfPZxN](../build/slice272-evidence-return-c12-SfPZxN/result.json) |
| 7 | 根级战略负责人读取并保存选择 | `retain`、`draftUnchanged=true`、`nextInvestigation=null`；继续拒绝正式发布 | 2 / event2882 | [9yOhEr](../build/slice272-evidence-return-c12-9yOhEr/result.json) |

步骤2曾有一次夹具准备错误：把内联 `wholeDraft` 当作可读取的evidence，`Z5DvMX`在派发前退出。修正的是脚本的读取地址，不是放宽产品校验；原成功来源审核不重放。

三层各有一次来源与覆盖审核，37次中30次来自这三段。它们是有限的父任务回交，不是相同work无限循环；但同一组事实被多层再审，**存在可优化的审核重复成本**。目前只记录，不跳过独立问题覆盖，也不把冷启动夹具时间当真实对局性能。

## 真实产品缺陷：根级作者没拿到当前完整Plan

### 修前失败证据

[jm5E1A实际根级请求](../build/slice272-evidence-return-c12-jm5E1A/actual-author-request.json.gz)在注入回复前断言失败。请求有 `currentArmyAuthority`、军表配置、身份、历史决定和草案摘要，却没有 `wholeDraft`，其他节点也没有当前完整Plan。不是模型自行忽略Plan。

该失败保留在独立夹具中，不清其pending、不伪造Provider结果。修后从未派发的NCz1LM隔离停点建立新测试副本，未重放通过的来源前缀。

### 改动与唯一修后验证

在 `packages/roster-strategist/roster-workflow-evidence-lineage-v1.mjs` 的共享 `projectRosterWorkflowRoleSourceInputsV1` 中：

1. 仅向 `roster_workflow_strategy_decision` 角色投影当前完整草案；事实角色不额外接收全局Plan。
2. 复用现有 `projectRosterWorkflowAuthorDraftInputV1`，携带军表、Plan、revision、模式和军表编辑权限。
3. draft版本/分派scope不符时，在外调前拒绝；已有wholeDraft与当前版本冲突时不静默覆盖。
4. 只改新请求投影，不改不可变旧请求、work输入、军表或Plan。

唯一GREEN为SfPZxN：实际请求与保存草案的candidateInput/plan逐值相等，revision3，模式允许根据证据重新选择军表。Plan hash仍为 `9e8aa414c592b768b7e891e7768c535c4fef9f5dd023be3ae0bb62340569c86d`。随后步骤7使用该修复完成根级决定。没有重复其他已通过门。

## 根级最后返回的含义

本轮根级注入选择是：保留marine-1向marker1推进的**有条件意图**；现有证据不构成改军表的理由，备选是先集结支援再争点。保持当前合法2000矿军表，Goliath为通用重火力支援，既有反制/VP目标仍是条件计划，不伪装为已经实测的收益。

原调查明确的stopWhen只要求单队Marine到最近marker的R2有界见证，不允许扩展整场或全军演练。本轮依据该范围处理原宽泛问题；**没有证明宽泛字面中的持续持守、全军行动顺序和未来计分**。这需要最终审核检查Plan是否保持相同限定，而不是靠一条answered_fact标签批准整套方案。

实际最终决定及公开理由见 [step-2请求/回复](../build/slice272-evidence-return-c12-9yOhEr/step-2-communication.json.gz)。当前完整Plan仍是原r3，不是本轮新生成的最终Plan。

## 未完成：三条旧任务阻止全链准出

`9yOhEr/result.json.finalAssessment`中机械阻塞为空，但六域审核尚未完成，另有以下三个active work；没有ready工作。

| 原任务末段 | 状态 | 具体依赖 |
|---|---|---|
| `order-repair0:order0:step-arrival` | needs_model_choice | 原工具查询仍等待其委派选择/修复返回 |
| `order-repair0:order0:summary` | waiting_dependency | 等待上述原查询的正式结果 |
| `step-arrival:input-repair:order0:repair-choice` | waiting_dependency | 依赖旧 `input-repair:order0:summary`，后者仍needs_repair |

三者属于同一个调查goal。已审核的新见证能回到根级策略，但**没有把原失败方法的控制状态一并结算**。不能把旧失败标成成功，也不能用顶层retain直接清除任何未知/在途操作。因此本轮完整链路仍判未通过；没有声称“系统已完全修好”。

下一项是P5的定点收尾：用此保存停点先复现旧方法未结束，核对接替结果的授权、原问题和来源，明确保留原失败的方法结束/回交记录；禁止伪造原工具成功回执或让下游误读失败为成功。完成后才继续同一隔离链的比较结算、六域审核及P6发布；已过前缀不重跑。

## diff与验收范围

- 产品：`packages/roster-strategist/roster-workflow-evidence-lineage-v1.mjs`，统一战略请求的当前完整Plan交付。
- 新定点脚本：`scripts/debug-slice272-evidence-return-c12.mjs`，保存停点续验、真实材料读取、首个异常停止、每条通信/状态留证、原生产及已过前缀不变断言。
- 记录：本报告、CURRENT_WORK、根TASKS、持久经验条目。没有提交、安装、下载或删除文件。
- `harnessLoopUsed=true`；`targetGames=[starcraft]`；`trainingTruth=false`。本轮改变的是输入可见性，不是策略提示、规则、模型或Skill。
- 未做浏览器/UI验证；未调用真实模型；未证明新策略优于旧方案。工程全链通过之前，生产继续停止。
