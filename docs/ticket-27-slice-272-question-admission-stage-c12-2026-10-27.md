# T27 / S272：实验问题准入与结果审核分离

所属 P1/P2/P3/P5。本文是局部实施及真实证据记录，不是 P6 最终生产报告，也不代表实验或策略改善已经完成。

## 修复目标

用户要求：每个实验由一个能指导实际策略取舍的假设产生；事先说明条件、可信备选、指标、判断标准和结果对应的决策变化。不能先测无关数据再解释价值，也不能要求先知道实验答案才能批准实验。

实际198同时出现两种问题：将待测冲锋概率列为准入必要事实；正确的能力字段与错误成本文字同时获认可。本轮不恢复原 A/B、B r23/event12227 或对局。

## 已实施的产品改动

1. `roster-review-data-questions-v1.mjs`：新增明确的 `comparison_question_admission` 阶段。仅该阶段可声明 `experiment_measurement`，绑定当前作者的 `/decisionPolicy/observableRelevance`；它保持未测、留待实验履约，不成为已知事实或正式 Plan 准出豁免。
2. `roster-comparison-value-review-v1.mjs`：价值合同 v2，逐条保留作者成本、目标和结果分支原句；复用已有原句审核，不另开一个审核角色。正常入口、回复校验和已保存回复恢复共用专用 Schema。完整前提审核及三项价值审核共同决定是否允许设计。
3. `roster-comparison-premises-v1.mjs`：复用原句切分；新增来源断言绑定。审核解释原句实际声称的类型、阶段、资源和费用，工程核对选定的 Native 标量。矛盾原句不能在仍标 supported 时通过；有依据的拒绝正常回作者，不强迫审核者修改成通过。
4. `roster-workflow-read-role-v1.mjs`：实际请求选择上述专用合同，覆盖通用最终审核提示；普通纠错、引用投影和结果保存继续使用同一产品链路。
5. 声明来源：价值前审的 `authored_choice` 绑定当前 `proposedDecision`，不是只认正式 Plan。存在声明与理由是否充分分开；普通 Plan 审核的来源要求未放宽。
6. 观察脚本的作者回交模式跟随产品当前价值审核，而非仍按旧方法审核推算任务 ID。脚本不代填作者答案、不批准实验。

工程能核对引用和显式标量，不能确定性证明自然语言语义全部正确。审核漏读事实仍须如实报告，不能以 Schema 通过当策略认可。

## 单步验证

| 验证 | 实际失败 | 修复后结果 | 范围 |
|---|---|---|---|
| 阶段及原句来源 | `build/slice272-value-review-stage-c12-4B1p84/result.json`：实际为 `pre_game_roster_plan` | `build/slice272-value-review-stage-c12-PW9RFp/result.json` passed | 准入阶段、待测义务保留、规则缺件仍阻塞、原句矛盾与合法拒绝、同产品门 |
| 已声明偏好的来源 | `build/slice272-value-authored-subject-c12-lXh4v2/result.json`：没有当前提案声明来源 | `build/slice272-value-authored-subject-c12-hAQ4h1/result.json` passed | 精确当前提案可引用，旧提案/正式 Plan 不能替代；普通发布门不继承该例外 |

中间 `LiDhzV` 失败来自本次新增 Schema 表达不符合仓库限定子集，已在最后一次门禁前修正。没有重复执行旧通过门禁；这些测试的模型回复是明确标记的注入，不是实际策略证据。均 0 Provider、0 Native、0 原断点写入。

## 真实199–201

目录：`build/slice272-native-design-owner-c12-FgFdWQ/`。真实脱敏请求、公开回复和最终观察分别为 `request-199.json` 至 `request-201.json`、对应 `reply-*.json`、`result-201.json`。

- 199：正常读取来源；实际 prompt 的阶段已是 `comparison_question_admission`，输出合同含 `experiment_measurement` 与原句来源断言。
- 200：正确将冲锋概率归为以后要测的结果；首次明确拒绝“这1 CP因此不能用于所列其他能力”的成本原句。但总项仍写 conditional，与分项 requires_revision 矛盾。
- 201：现有纠错针对上述聚合矛盾自动修正，成本总项改为 requires_revision。进程98978 exit0，产品 `decision_value_rejected`。未设计或执行实验。

不能夸大结果：审核仍把已经声明的偏好列为待声明，也没有充分辨明 Medpack 主动/反应及 Any Phase 的所有语义矛盾。前者已定位到声明来源绑定并定点修复，尚待下一真实消费；后者仍需作者依据真实来源修正，旧审核不是规则真值。本轮不再重审同一未修改提案。

199–201新增138,427 units，已知估算 USD0.032128536；累计17,289,589 units、已知估算 USD1.860740172，加此前全部未知费用。估算不等于账单，费用未清零。

## 真实202–203及当前后继

PID5603已因ENOSPC退出，`stopped-1793066689228.json`记录usages为空；当时没有第202请求，作者工作单ready且原r4断点完整。只读空间检查重新显示约0.94GiB可用后，PID10415续同工作单，随后观察可用约6469MiB；没有删除文件、不重做201审核、不重买已完成回复。

PID10415现exit0，`result-203.json`为`strategic_scope_owner_returned`：

- 202提出只修改Goliath用途说明；产品以`comparison_revision_requires_resolution`退回，因为这没有处理当前实验选择。
- 203由现有结构化纠错转为`operation.kind=redesign`，修正“已证明CP不可用于别的能力”为明确的假设预算取舍；没有强迫改表、没有把未测结果声称为已测。
- 实际draftOutcome为`retain`、`applied=false`、`draftUnchanged=true`，Plan仍r4、军表870矿115气。新提案请求不是实验完成或策略改善。
- 203仍写`Medic Life Support/Medpack reaction`和“所列能力都在不同Native阶段”；Medpack来源为Movement主动，Life Support Any Phase不能当成排除Assault。只修了成本断言强度，没有修完来源语义。不要盲启该提案的设计/实验，也不要仅重复同样价值审核。已通过的来源绑定门不重跑。

202–203新增262,695 units、已知估USD0.079238412。本轮199–203合计401,122 units/已知估USD0.111366948；累计17,552,284 units/已知估USD1.939978584＋旧未知。无在途；原 A/B、B r23/event12227和对局继续暂停。

下一需要消除同一规则事实在正确类型字段与错误自由文字之间的双重表达：作者选择来源能力、资源假设和战略取舍，规则类型/时机/成本由同一来源提供；确需自然语言事实的地方必须逐条绑定，不能靠又一次笼统审核。当前逐句审核虽拒了成本前提，仍漏掉能力类型及Any时机，是未完成项，不能宣称已统一解决。保持原审核/纠错次数和费用；新提案未准入前不得进入设计或测量。

## Harness 记录与范围

- harnessLoopUsed: true；targetGames: StarCraft TMG。
- promptPackRoutes: `roster_scoped_workflow_v1`，问题准入审核 → 战略作者。
- harnessToolsCalled: 普通冻结来源读取、产品审核与回交；无 Native 动作、无 UI/对局。
- agentDecisionEvidence: 真实199–203；自动聚合纠错及作者操作纠错有效，战略产物未完成。
- memoryTraceEvidence: 原工作流和原始回复保留；不写真实对局记忆。
- trainingTraceCandidates: 无自动晋级；全部仍非训练真值。
- rollbackOrDemotionRules: 缺必要规则事实、原句矛盾、未测冒充已测、不同提案复用批准均不得授权实验。
- userVisibleChecks: 可读取原句、完整脱敏 prompt、实际回复与拒绝原因；尚非最终 UI 或完整生成验收。

T27 5/6、T23 33/36；余 S272/S248/S249/S250 共4片；工程11/12、正式Plan0/6、新对局0/12不变。
