# T27 / S272：实验必须回答策略比较点

日期：2026-10-26。对应 P1 合同、P3 实验准入、P5 前后审核一致性；不是新增 Ticket。

## 要求与完成边界

实验必须由与军表／Plan 选择有关的假设驱动，正常结果必须能确认、否定或排除一个策略比较理由。不能把“没有回答问题，但存了一条未定记录”当 Teach 成功。

本轮已实施共同决策合同，完成具体失败复现和产品入口／交接验证。真实 Flash 已产出一份设计，独立前审已返回 `review_required`，没有放行。人工检查还发现测量与决策判据不够具体，不能把这次形状正确的设计当作策略可用。尚未完成实验测量、实际改表／Plan 或完整新鲜生成，不增加正式产物计数。

总体：T27 5/6，T23 33/36；相关剩余 S272/S248/S249/S250 四片；工程 11/12、正式 Plan 0/6、对局 0/12。

## 已查明的问题

B 原设计 `afbb45c82b5873f814774434515079ddb57485a26a01ec273dd67aae20aff4d2` 比较 Laser Targeting Systems 与 Kinetic Foam，混合了射程先行射击、Raptor 对 Marine 的冲锋及 Marauder 生存三个指标。它有支持／反驳后的笼统文字，却没有明确结果与决策对应表；“足够改变角色”也未形成清晰判据。

这不说明两个升级不可比较，而是各自的收益机制必须在所选场景中可观察。不能只在对另一个目标的冲锋后观察 Marauder 血量，就把未被激活的血量机制当作零收益；也不能只观察即时权限变化就判断后续射击价值。

代码已有前审，但主要检查事实、配置和可执行性；后审重新开放讨论区分优劣，两边没有共用结果—选择表。产品 `requestExperiment` 还只重复检查参与配置，没有在入口重新验证设计审核真正通过。

## 已实施的共同合同

新 `decisionTest` 包含：具体假设、影响的选择与对象、场景相关性、控制条件／变化因素、真实工具与可观察量／终点／判据、支持／反驳／无实质差异的选择后果、结论边界。

工程拒绝缺表、缺测量、缺分支、重复测量编号和全部结果具有完全相同后果的设计。语义前审另检查文字不同但意思相同、场景无关、机制未生效、工具测不到和判据不可判定。**字段完整不等于设计合理。**

同一原设计引用生成 `comparisonDecisionContract`，不增加新签名或让模型填 hash。产品入队、冷恢复、方法／纠错、来源审核和结果审核读取同一份表。后审不能增加成功标准；真正发现设计缺陷时仍须提出具体条件／指标／主张及来源或反例，不因前审通过而忽略错误。

| 结果 | 处理 | 是否回答比较点 |
|---|---|---|
| 有效观测支持假设 | 按预定结果分支供作者采纳／比较代价 | 可以，限条件 |
| 有效观测反驳假设 | 排除理由或改变方案 | 可以，限条件 |
| 有效观测无实质差异 | 不再以该指标区分方案 | 可以，限条件 |
| 工具／规则错误或缺观测 | 修工程／补实际缺项，不当作零收益 | 不可以 |
| 设计不能回答原问题 | 记录设计失败并归还作者，不自动无限重做 | 不可以 |
| 未定假设延期 | 仅结束可选调度，保留未来观察条件 | 不可以 |

保留原军表可以是有证据的决策；不能为了显示进展强制改表。`comparisonEvidenceStatus` 与调度上的 `comparisonResolved` 区分，延期闭合不能作为能力4的证明。

## 定点工程证据

全部为 0 Provider／Native／原生产写；已通过命令未重跑。

- `verify-slice272-decision-test-contract-c12.mjs`：实际 B 无表设计旧代码返回 `matched`，RED `build/slice272-decision-test-contract-c12-vCUG7Y/result.json` → 一次 GREEN `build/slice272-decision-test-contract-c12-olWH2u/result.json`。覆盖缺表、缺分支／测量、无决策差异、历史可读、前审拒绝、合同替换及后审同表。
- `verify-slice272-decision-test-product-entry-c12.mjs`：未跑过的正常产品入队／审核交接一次 GREEN，`build/slice272-decision-test-product-entry-c12-traDyH/result.json`。旧绿灯不能绕过；注入合格前审才入队；冷恢复拒绝换表；原调查、方法纠错、覆盖审核、原子来源审核均保留同表。注入前审不是真实语义通过。
- `verify-slice272-native-query-encoding-c12.mjs`：实际 A 原件 RED `build/slice272-native-query-encoding-c12-sFk1Qf/result.json` → 一次 GREEN `build/slice272-native-query-encoding-c12-EPMqhC/result.json`。typed `arguments` 与历史 `argumentsJson` 同一读取；冲突／缺失／错域／无 Rules 授权拒绝，原候选与参数不变。

## 更正 A 的停止原因

15:27 的“模型把静态几何当 Native 动作”判断错误。原件 `255fbd748e63fa178ac523e9650bf3dd55842c89df43b87482dea8217a03d537` 的第3个候选有 `rulesAuthority=true`、`completeFormationPlacementChecked=true` 和完整 `canonicalParameters`，域一致。消费者漏读保存的 `request.arguments` 而只读旧 `argumentsJson`，造成误拒。

修复不改变规则、不重算位置、不替模型选候选。只证明原选择可进入实际 Native 校验，不等于动作已执行或整个到达主张已证明。原付费回复的产品重验／实际后继仍待。

## 真实 Flash 证明

目录 `build/slice272-decision-test-proof-c12-HKuUk3`；入口 `scripts/run-slice272-decision-test-proof-c12.mjs`。生产调度器、读角色、来源投影和前审工厂；原 B 冻结材料只读导入隔离目录。禁止 Native、军表／Plan 修改和对局。完整脱敏请求／公开回复／费用估计／断点保留；不含密钥、隐藏思维链。

已观察：

1. 请求1主动读9份来源，37,022 units。
2. 请求2提出反冲锋对比，但把固有 Concussive Shells 填入购买升级，被真实 Builder 目录检查拒绝。
3. 请求3自行改正购买配置，但将 `decisionTest` 放错父字段；Schema 指出两个精确路径。
4. 请求4自行纠正字段，设计被正常接收。没有手填模型内容。设计提出同表下不同反冲锋用法，对应 Plan 角色／CP 分配，尚不代表机制和判据合理。
5. 请求5读取前审来源，请求6完成前审；`frozen_context`、`army_baseline`、`decision_value` 被模型判为 supported，但 `bounded_executable_design` 为 conditional。共同入口返回 `review_required`，没有执行实验。前审把已知的工具能力约束“不能用 attack_probability 单独证明冲锋成功，方法须选择覆盖此能力的工具”列为 necessary_fact，可能把方法配置误转成事实调查；本 proof 没有继续该调查。

最终结果 `result-resumed-6.json`；PID4521于08:12:19Z退出0（表示脚本完成，不表示设计通过）。共6次真实请求，288,136 units，按冻结价格估算 USD 0.066993144，非账单，不重置旧账。没有 Native、对局或正式 Plan 产出。

### 真实设计尚未合格的具体理由

- 比较把 Zergling/Raptor、Marine/Marauder、多种防御和 Goliath 射击混在一起，未选定一个可重现的交互及合法时机；“固定位置”仍不是实际位置或有界选择规则。
- 三个测量只填通用 `spatial`，尚未将每项观测绑定到确实返回该量的操作和输出字段；不能据此认定能测量。
- “反驳＝未显著优于”包含“无实质差异”，分支不互斥；“至少1伤害或1模型”混合不同量纲，未解释如何支持消耗1CP的取舍。
- 前审把不同措辞／预先声明阈值当成充分的 decision_value，说明仅增加自由文本共同表不够，语义审核仍有漏检。
- 主张是局部反冲锋战术选择，不能从一次局部测量推导整张军表优劣。设计目前未证明策略提高，不能以未定存档替代成功比较。

正确的后续目标是：先由作者确定一个具体选择和预期收益，给出同一合法场景下的对照；将指标绑定到真实工具能力；用不重叠且覆盖正常结果的判据输出支持／反驳／无差异，再将该局部结论交回战略作者比较代价。不承诺每次获得预想的优势，但不执行事先无法区分选择的实验。

最后两处范围收束（原子来源审核不接管整个实验、旧作者审核不继承当前作者的 evidenceStatus）已改源码，但尚未新增执行验证；不算在上述三项已通过证据内，尚未用于后续真实调用。

验证脚本有两处胶水错误：漏 `continue_work`，随后漏正常 `publish_evidence`。均修脚本后从同 proof 保存结果续行，没有重买已完成请求、改原断点或清计数。首次费用计算缺时间参数已补，使用保存请求文件时间估算，旧错误记录保留。两次脚本错误不能伪称产品或模型问题。

## 后续最小交付

1. 修真实前审暴露的设计／能力／判据缺口，以及“已知方法约束→未知事实调查”的职责错分；前后审核仍用同一标准，不仅补文本字段。先定点验证再修订同 proof，保留本次所有拒绝／费用，不清计数。
2. 只对能回答明确策略比较点的设计执行限定实验，核对结论对军表／Plan 的实际影响；有效反例或无差异也可结案，缺测量／无区分度不可冒充完成。
3. 通过正常产品重验原 A 有效选择；B 尚需合法 2000 分及完整 Teach。
4. 补跨环节条件经验查询与完整 P6 中文报告；正式产物验收后才进入约定对局。

此前一手资料提供原则参考：[Anthropic evaluator–optimizer](https://platform.claude.com/cookbook/patterns-agents-evaluator-optimizer)、[COS Registered Reports](https://www.cos.io/initiatives/registered-reports)。这是本项目设计，不声称资料已证明其策略效果。

`harnessLoopUsed=true`；目标 StarCraft；无 UI／对局轨迹、无训练晋级，`trainingTruth=false`。实际不收敛必须保留失败，不用形状门或延期收口证明策略比较完成。
