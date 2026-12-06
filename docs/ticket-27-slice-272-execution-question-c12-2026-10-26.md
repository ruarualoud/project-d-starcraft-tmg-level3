# T27/S272 P3/P5：实验观测域的确定性准入修复

时间：2026-10-26 19:45（UTC+8）。这是C12工程子项，不是正式军表／Plan或完整策略实验交付。

## 具体缺陷

真实r9设计413ce904…固定两边冲锋成功，却声称检验减速阻止冲锋、减少IMPACT；审核a731a8c1…四项supported，产品accepted。约束已实际送达，不能归因为旧prompt或网络。产品缺少“问题涉及哪些结果，指标实际覆盖哪些结果”的确定性检查。

## 实施范围

1. 实际Native测量适配器声明冲锋成功／失败分支与IMPACT已结算事件分支；单攻击期望适配器声明单攻击估计。这些定义进入能力目录，不由模型填造，不修改规则计算。
2. 设计合同v3新增executionQuestion：问题的观测域、推断类型及是否企图固定计算结果。旧v2原样可读、可解释历史算术，但不能在缺新定义时授权新实验。没有迁移旧状态、清计数或修改paid回复。
3. 主指标必须覆盖声明的结果分支；缺事件不能补零，模型不得固定计算结果，条件结果不能升为概率或整段期望。编译只证明覆盖与类型，不批准策略或因果。
4. 模型提交、前审准入、公开实验入口、既有冷恢复与比较消费者共用检查；新计算与缓存结果均验证实际测量定义。前审、方法、后续作者携带同一合同。

修改文件：

- 新增`packages/roster-strategist/roster-comparison-execution-question-v1.mjs`。
- 共享合同：`roster-comparison-decision-test-v1.mjs`、`roster-comparison-purpose-v1.mjs`。
- 测量／目录：`roster-native-outcome-measurement-v1.mjs`、`roster-measured-comparison-v1.mjs`、`roster-tool-proof-scope-v1.mjs`。
- 来源／消费：`roster-comparison-observation-v1.mjs`、`roster-workflow-laboratory-v1.mjs`。
- 产品：`packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs`、`roster-hypothesis-cycle-v1.mjs`。
- 定点回归：`scripts/verify-slice272-causal-admission-c12.mjs`。

## 实际验证轨迹

| build下证据目录 | 结果与范围 |
|---|---|
| slice272-causal-admission-c12-QxiDps | RED：原r9原样通过准入，复现真实错误。 |
| slice272-causal-admission-c12-NPEBXn | 原r9拒绝检查通过；新Schema遗漏array.minItems，后续未执行。 |
| slice272-causal-admission-c12-Vslkwr | 仅补未过分支；共享Schema不接受number/boolean原始union。 |
| slice272-causal-admission-c12-v3Nszc | 删除无必要的固定结果值，只声明企图固定的指标名；按既有“明确修复后追加一次”授权，未过8项一次通过，原r9已过项不重复。 |

最后8项检查：冲锋问题配IMPACT主指标被拒；固定chargeSucceeded被拒；完整条件冲锋定义可编译但不授策略批准；审核必须绑定精确编译合同；提交入口返回同一错误；旧排队r9在冷读检查中被阻断；v3支持／反驳／无差异算术及结果消费者检查；v2历史解释保留而不静默升权。

正常分支及审核票为**明确标注的工程注入**，不是新模型设计，不证明实际合法场景／策略前审通过。所有命令0Provider、0Native、0原生产写；原workflow逐字节保持。新增费用0。没有安装、删除、提交、联网、代理或旧GREEN全量重跑。

## 尚未完成

这不是完整可执行实验方案，也不是通用因果证明器。如果模型将真正的冲锋问题谎报为IMPACT问题，或提出不存在的合法行动时序，仍须绑定原作者意图、规则来源与实际方法检查；编译成功不能独立批准这种设计。

下一项仍在P3/P5：把一个实际干预、同一初态／随机输入接成能执行的比较方法，核对它回答原策略选择；结果由Native产生并覆盖声明终点。需要累计伤亡／冲锋概率时应补同Native能力，不把条件布尔或已结算伤亡冒充它，不靠字段齐全、改用途文案或未定归档完成当前比较。

未追加第四次真实设计／前审。FgFdWQ三轮历史不变，r9仍不得执行；原A/B及旧B r23/event12227不恢复。

T27 5/6、T23 33/36，余S272/S248/S249/S250四片；工程11/12、正式Plan0/6、新局0/12不增加。

Harness：harnessLoopUsed=true，starcraft-tmg；影响设计local_teach→preflight final_review→experiment_planner→strategy_decision。本轮仅离线产品接口与注入，无UI/模型/Native实证。无战略记忆或训练晋升，trainingTruth=false；真实策略收敛与P6最终交付未完成。
