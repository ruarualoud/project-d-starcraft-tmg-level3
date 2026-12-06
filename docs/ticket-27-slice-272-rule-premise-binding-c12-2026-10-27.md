# T27 / S272：规则前提与引用传递修复，真实193–196

## 结论

两个具体工程缺陷已按实际失败 RED→各一次 GREEN 修复；实际产品作者完成193–196。**尚无合格策略实验或策略改善证据，不执行新实验／对局。** 原192的前审误绿不能继续授权。196只是策略责任回交，不是新设计通过。

当前输入仍是历史870矿／115气军表、Plan r4，不是新鲜2000分正式产品。原A/B及B r23/event12227保持暂停，费用、原回复和断点不改写。T27 5/6、T23 33/36、相关剩余S272/S248/S249/S250共4片、工程11/12、正式Plan0/6、新局0/12均不增。

## 本轮要求与准出含义

用户要求实验必须来自能指导策略比较的假设；无决策用途的测量不应执行。执行前应有：

1. 当前真正待选的方案，以及该选择服务的具体目标。
2. 两个可信且合法的备选；固定比较条件、资源、时机、对手假设和观察终点。不同机制可以比较，但要评价同一个决策目标，而不是强迫它们使用同一战术。
3. 可证伪假设、可取得的观察量，以及这些观察为什么足以回答该取舍。代理量不足时缩小结论，不把冲锋概率自动升格为存活、控点或胜率。
4. 预先说明支持、反驳、无实质差异分别如何改变或保留实际选择。所有结果都不影响选择且无待填决策缺口的实验，不值得执行。
5. 设计、执行、审核共用同一题目和判据。审核可以指出原设计错误，但不能事后扩大问题或替作者补战略理由。

“必须能回答问题”不等于保证备选获胜。有效负结论可以排除备选；无效场景、缺失测量和工程错误不能冒充负结论或平局。未完成记录可保留供未来经验补充，但不算成功实验。

上述是验收要求。**本轮规则前提绑定只实现其中事实一致性的一部分，不代表全部要求已经落地。**

## 1. 实际192：规则字段与自由理由不一致

旧审核将Medpack称为反应，并据此认可机会成本。冻结能力事实为：

| 能力 | 类型 | 时机 | CP |
|---|---|---|---|
| Marauder Concussive Shells | reaction | assault | 1 |
| Marauder Stimpack | active | movement | 1 |
| Medic Life Support | reaction | any | 1 |
| Medic Medpack | active | movement | 1 |

共享作者合同新增`rulePremises`，以同一Native目录核对actor、definition、类型、时机、资源与成本。旧自由文字或旧绿色审核不再代替这些来源前提；必要前提缺失交原策略作者，不修改旧付费回复。

范围限制：相同CP标签不证明资源互斥；不同actor／phase也不证明不互斥。现有Rules支付逻辑使用玩家的可支付卡牌，不能误写成单位私有CP钱包。`any`也不能因为字符串不同而排除Assault。还需具体支付集合、可用时机与条件。来源匹配本身不批准战略。

定点证据（不重跑）：

- [RED：实际192误准入](../build/slice272-tradeoff-rule-premises-c12-opkGId/result.json)。
- [唯一GREEN：来源匹配／错actor／错类型／假免费／缺主能力／产品交接](../build/slice272-tradeoff-rule-premises-c12-nnud1j/result.json)。
- 0 Provider、0 Native、0原件写。源码验收通过不证明语义全部正确。

## 2. 真实193–196发生了什么

全部在同一隔离产品工作流`build/slice272-native-design-owner-c12-FgFdWQ`。公开prompt及回复保留在该目录的`request-N.json`、`reply-N.json`；不含隐含思维链。没有改原A/B生产。

| 请求 | 真实行为与结果 | units | 已知估算USD |
|---|---|---:|---:|
| 193 | 收到新版规则前提合同；试图延后比较，但选择关闭的是necessary_fact问题1，产品拒绝错误关闭 | 151641 | 0.023362980 |
| 194 | 改选问题2；关闭命令缺少显式空修改字段，进入既有结构纠错 | 128634 | 0.019936770 |
| 195 | 改为重设计；四项规则前提正确，但内层已引用924、外层漏924，出现误导性的作用域报错；三轮后停止 | 129055 | 0.011052666 |
| 196 | 修复传递后沿同产品补读／确认；策略作者提交重设计请求，`strategic_scope_owner_returned`，无Plan变化、无新实验 | 169495 | 0.009831948 |

193–196合计578825 units／已知估算USD0.064184364。至196累计17056196 units／已知估算USD1.818321144，另有此前未知费用，不清零；不是服务商最终账单。

PID39490已exit1，PID45764已exit0，不再在途。以[result-196](../build/slice272-native-design-owner-c12-FgFdWQ/result-196.json)和原请求／回复为准，不按旧初始化日志重启。

## 3. 实际195：重复引用字段导致工程拒绝

模型在已选择的重设计命令中明确引用924，但外层引用清单没有重复填写924。原mapper将此报成混合修改与重设计，不能让模型为同一个引用反复重写答案。

修复：在共享命令投影中无损合并**所选命令已经声明**的引用。不得加入未选择的历史来源；不授读资格／有效性／策略通过。正常来源检查仍执行。已付费冷重验调用同一mapper，只有确定性引用投影且其余检查通过才恢复；不重买195、不清计数、不改原件。

- [RED：实际195引用重复要求](../build/slice272-control-reference-union-c12-qmpAE5/result.json)。
- [唯一GREEN：显式引用并集／不自动导入历史／错误前提仍拒](../build/slice272-control-reference-union-c12-lkru7R/result.json)。
- 0 Provider、0 Native、0原件写。恢复后196是真实新补读确认，不能写成恢复全程零模型调用。

## 4. 仍未解决的关键点

196的结构化前提已正确，但`tradeoff.acceptableCost`仍把Life Support／Medpack统称反应，声称花掉这1CP即不能用于其他能力；同时文字把`any`与`assault`当作排他的时机。它又把任何严格正向的冲锋概率变化解释为值得付费，尚未给出可信的机会成本／目标取舍依据。

这证明：**精确字段匹配不能自动修复与之矛盾的自由战略论述。** 不应再用更多正确字段或一次自由审核同意来宣布问题消失，也不应执行测量后再倒推“为什么值得”。

下一最小交付应是同一策略比较的决策价值合同：把可执行规则事实／支付条件交工程提供；作者负责目标、可信备选和取舍；指标必须覆盖它宣称指导的选择。先验证该合同是否能拒绝当前196的不足、又允许有依据的真实取舍，再启动一个被认可的实验。不得自动以“没有测量”判断备选无价值，也不得以“字段齐全”判实验有价值。

另记Medium接口兼容性：选择允许唯一精确能力名解析，但新前提主能力校验依赖definitionId；当前实际请求使用精确ID，未受影响。后续若启用别名路径，应复用同一个已解析身份，不另建规则事实。

## 文件变更摘要

- `packages/roster-strategist/roster-comparison-owner-choice-v1.mjs`：共享前提schema和Native事实解析。
- `roster-comparison-redesign-v1.mjs`：作者合同v4与来源校验。
- `roster-comparison-grounding-v1.mjs`：grounding v9，旧绿色前的来源检查与原作者交接。
- `roster-comparison-purpose-v1.mjs`：当前前审拒绝未绑定前提。
- `roster-comparison-control-command-v1.mjs`：显式选择引用无损并集。
- `roster-workflow-read-role-v1.mjs`：同mapper已付费冷重验。
- `scripts/run-slice272-native-design-owner-c12.mjs`：恢复原因使用实际类型，不误称schema搬运。
- 两个同名定点验证脚本：仅复现上述具体bug，均RED后各一次GREEN。

没有提交、删除、安装、官方数据更新、子代理或旧通过门重跑。

## Harness 可观察性

- harnessLoopUsed: true；targetGames: starcraft_tmg。
- promptPackRoutes: roster_workflow_strategy_decision；本轮未执行新的实验设计／终审。
- harnessToolsCalled: 同产品作者提交、已保存证据读取、来源前提解析、明确引用投影／冷重验；无新Native动作。
- uiTraceEvidence: 本轮无UI调用，不宣称网页验收。
- agentDecisionEvidence: 原始193–196公开回复与result196；未修改军表／Plan，策略改善未证明。
- memoryTraceEvidence: 保留隔离假设／错误与恢复证据，不写真实对局记忆。
- trainingTraceCandidates: 无，trainingTruth=false。
- rollbackOrDemotionRules: 来源匹配与自由文字矛盾、测量无法指导所声称的取舍，均不得成为已证策略；旧记录留历史，不伪改。
- userVisibleChecks: 能明确区分工程修复、作者回交、实验准入、策略结论和正式Plan；本轮只完成前两者的限定证据。
