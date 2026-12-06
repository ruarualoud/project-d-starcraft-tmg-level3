# T27/S272：把效果观测与策略选择分开

2026-10-27。P1/P2/P4/P5 局部实施记录，不是最终 P6 报告或正式生成完成证明。

## 本次真实问题

用户要求实验必须回答一个可用的策略比较点，而不是测完再解释用途。实际 v20 / reply154 的前审虽通过，但 `compileRosterComparisonIntentV1` 在 v5 中直接生成：支持效果假设→偏好备选，反驳→偏好当前，无差异→tieChoice。审核据此把“冲锋成功率只要下降就值得 1 CP”当作已声明的有效取舍。程序实际上替战略作者完成了效果到偏好的跳跃。

原审核还把 Medpack 与 Life Support 混称为反应、把不同时机的能力并列为现实机会成本。这些原件保留，不能据旧绿灯继续执行或推广。

## 先前155–162的真实边界

同一隔离目录：`build/slice272-native-design-owner-c12-FgFdWQ`。原 A/B 和 B r23/event12227 始终暂停。

| 请求 | 实际操作及结果 |
|---|---|
| 155 | 读取当前工具与冻结单位来源。 |
| 156–159 | 方法准备缺显式父状态，且混淆设计来源与 Native 来源；自动纠错未取得可执行场景。 |
| 160 | 共享接口修复后，模型明确选择冻结根源并修正参数嵌套；Native 参数形状仍不合法。 |
| 161 | 正常局部纠错修坐标/目标参数；参照单位未入场，关系查询没有可用对象。 |
| 162 | 模型将参照单位加入联合求解；真实只读查询返回零候选。不是不可达证明，不是策略反驳，没有冲锋/伤亡/概率比较。 |

当前边界 `study-boundary-1793052173859.json` 为 `no_state_progress`，不是仍在执行。旧 stdout 字符串观察未及时更新曾造成“初始化中”误判；后续使用可变日志对象并核对实际请求/回复文件，不能据旧日志认定未计费。

此前已完成的共享修复：当前设计统一选择，旧实验派生任务不得在新设计队列空时被重新调度；场景来源错误带精确 stepId 和 Native 父态接口；一次定点纠错保留 paid159。`slice272-current-study-source-c12-JZjsBQ` 实际 RED，`3I6j2C` 部分通过，`fKLkGi` 复用已通过项并完成剩余检查。原 v16 的 returned-summary 被本地观察器在 Provider 前挡住，零调用；其 pending/失败原件保留，不重发、不抹记录。该历史观察器痕迹不等同未知的真实服务商返回。

## 本次新合同

- `decisionTest v6`：程序只计算效果方向和支持/反驳/无差异分区。
- `decisionPolicy v1`：战略作者明确 objective、observableRelevance，以及每个结果的 choiceEffect、实际 Plan/action consequence、tradeoffReason。测量作者只能原样传递，准入核对与原作者一致。
- `comparison_redesign_contract v3`：作者在申请实验时提交这份策略；不能把战略选择延期给坐标求解或计算器。
- 三个结果均选择同一实际方案，仅理由换措辞，不能构成有决策价值的实验。
- 缺策略时交原作者；旧 v5 仍可读，不能无声补字段或以旧自动偏好授权新执行。
- 结构合格不是策略正确。独立审核仍需检查目标、指标代理关系、场景、合法机会成本和结果分支是否真正相连；不要求先证明未知实验结果或整场最优。

生产协调器与调试观察器共用 `createRosterComparisonOwnerDecisionInputV1`。本次只选择当前作者节点，不恢复历史生产、不开展新场景。

## 定点验证

命令 `node scripts/verify-slice272-effect-policy-separation-c12.mjs`：

1. `build/slice272-effect-policy-c12-0rwiSb/result.json`：真实154仍能授权自动偏好，RED。
2. `...-PWPnl9/result.json`：旧误放行已拒绝；新 Schema 的版本字段漏写数值边界，验证停住。这是本轮实现错误，不是模型错误。
3. 修正边界后，以 `--reuse-passed build/slice272-effect-policy-c12-PWPnl9/result.json` 只验证未通过部分，`...-PkhxGv/result.json` 通过。

注入检查表明：效果改善可以保留作者声明的当前方案，Host 不自动选备选；缺策略及仅改措辞的同选择表被拒；设计不能替换作者策略；旧缺策略回交作者。注入数字与选择只是工程夹具，不是实际概率或策略改善。零 Provider、零 Native action、原 workflow 字节不变；已通过门不复跑。

## 真实验证与仍待工作

PID55533 已 exit1；actual163、164均真实返回。163实际收到 redesign v3、requireOwnerDecisionPolicy=true 和新策略要求，483469字符；164为正常局部纠错，462903字符。新作者确实写出了目标、指标相关性、三种结果的选择/后果/代价理由，但仍复述“任何下降都值得1CP”，混淆 Medpack 反应时机，并把旧绿审核描述为停审。**不认可其策略理由，不批准新设计或实验。**

两次返回将 `evidenceNumbers` 放到 decisionPolicy 内，又把 mutation/dataQuestions 等放到 comparisonDesignRequest 内。普通纠错重复相同错误，实际 `identical_invalid_reply_and_diagnostics` 在第二次即停。原值存在，不能靠再次生成补回。

新增共享 `projectSchemaOwnedParentFieldsV1`：只按封闭 Schema 唯一匹配的类型，从子对象向**直接父对象**移动原值；不猜祖先、不合成对象、不覆盖冲突、不删除未知内容、不改策略。普通战略回复与已付费重验共用。实际冷恢复又发现未使用正常链路已有的 catalogue 空查询包络，已统一同一处理器，而非给旧原件补字段。

实际164回归：`slice272-policy-parent-fields-c12-i5JZdK` RED；`DP2KXE` 停在冷恢复包络遗漏；修后 `rmN79b` 唯一GREEN，5处值逐字搬运，目标已占用/未知字段仍拒绝，零模型调用、零原断点写入。已通过门不重跑。

PID61249 已 exit0。通过同产品 `revalidateRoleReply` 重验原 paid164，保存一次恢复键 `98fffc138028b8f142aae9f572ca253eea6a726d39199d125d6c11b37b6c321d`，保留两次调用/失败/费用；没有重买164。结构正常后，正常来源读资格流程补读并发 actual165 作者确认（517986字符），所有原始请求/回复仍保留。165再次错放同样五字段，普通产品入口自动投影后接受其控制请求，证明修复不限于冷恢复。

最终 `result-165.json` 为 `strategic_scope_owner_returned`，ownerResultRef `ab6a48c8c48373c43ff3879bae3f4c9e1677f32e31a0262d3838b1561bc02837`，draftOutcomeRef `5459774391396b8873a1511f105b3ba09f32f9d50670c9dae097c9afeb72fd47`。前后 draftRef 均 `d61f8e37a9e0acee6b461695669451202c792b6c26f7e08b1c29d026c4dcf529`，revision2，未改表/Plan。

**实际语义仍未通过**：165继续复述163/164的机会成本理由，仍混称Life Support/Medpack reaction、把跨阶段未来使用当现成替代，并把旧审核错误描述为已停止。结构接收只表示作者请求保存，不是实验/策略批准。下一先对这些具体依据做独立语义核对及责任回交，不再盲启动坐标求解，也不能复用旧154绿色。新决策策略语义门尚未完成实际证明。

这仍是能力证明输入（军表/Plan r2），不是从空表生产完成。后续必须看到：作者有用的比较策略→设计与固定标准前审→实际测量→有依据采纳/保留→受影响复审；再完成新产品正式生成和六能力验收。不能用本报告或门禁替代最终产物。

## 费用和范围

155–162 共528308 units，已知估 USD0.071421726。163为147952 units/估USD0.022904580，164为141630/估USD0.015461610，165为157327/估USD0.008596320。155–165共975217 units/估USD0.118384236；截至165累计13218250 units、已知估 USD1.442084232，149及其他旧未知费用保留。估价不是账单；后续另按真实回执累计。

T27 **5/6**、T23 **33/36**；余 S272/S248/S249/S250 **4片**；工程 **11/12**、正式Plan **0/6**、新局 **0/12**。无提交、无清理、无新数据下载、无子代理。

## Harness 记录

- harnessLoopUsed: true；targetGames: starcraft-tmg。
- promptPackRoutes: strategy_decision → comparison design/review；本次不进入方法执行。
- harnessToolsCalled: 前序162只读 static formation；本次工程验证无 Native action。
- uiTraceEvidence: 本次无 UI 验收，不声称端上完成。
- agentDecisionEvidence: actual154 原审核及 actual163–165实际请求/回复；策略声明已出现，理由未认可。真实结构错误/停止与无损重验分别记录。
- memoryTraceEvidence: 原条件记录保留，不晋级已证策略。
- trainingTraceCandidates: false，尚无有效比较结论。
- rollbackOrDemotionRules: 原作者策略缺失、被设计者改变、指标不能判别选择或来源不正确时，不授权实验；旧结果只读。
- userVisibleChecks: 测量结果与选择理由分列；正式军表/Plan尚未改变。

## 本轮 diff 摘要

- `roster-comparison-intent-v1.mjs`、`roster-comparison-decision-test-v1.mjs`、`roster-comparison-execution-question-v1.mjs`：效果分区与作者策略分开，v5历史保留，v6禁止自动偏好和无选择差异比较。
- `roster-comparison-grounding-v1.mjs`、`roster-comparison-purpose-v1.mjs`、`roster-comparison-redesign-v1.mjs`：作者策略准入、原样绑定、缺策略回交及新设计输出合同。
- `roster-hypothesis-cycle-v1.mjs`：生产调度与观察器共用作者问题输入。
- `schema-owned-field-projection-v1.mjs`、`roster-workflow-read-role-v1.mjs`：封闭Schema直接父字段无损归位、普通与冷恢复一致包络；语义/来源仍单独验证。
- `run-slice272-native-design-owner-c12.mjs`：当前作者节点不再硬绑135/145，已保存付费回复可按明确恢复证明重验；原生产、旧实际调用均不重放。
- 两个新定点脚本只复现本轮实际154/164错误；其余已通过门没有重跑。文档、CURRENT_WORK与根TASKS/PROJECT_MEMORY同步，未提交Git。
