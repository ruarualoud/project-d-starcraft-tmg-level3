# E167：把序列失败当刻的原生事实交回方法角色

归属 T27/S272 P2/P3/P5，延续新分角色流程。不是新增策略假设或扩大实验。

## 缺陷

真实DS第37步的首样本前三武器已执行，第三击移除 Stalker model-1。E166实际inspect表明初始场景的Underbelly仅能攻击该模型；其他三种武器可攻击两个模型。第四步只返回`PROFILE_UNAVAILABLE/index/profileKey`，丢失该时刻原生拒绝原因，模型因而继续查拼写／初始菜单。这里只确认事实关联；最终原因必须取失败时刻同一Native枚举，不能凭推断填入。

DS45另把展示目录当原生事实引用，已被正确拒绝；原回复保留，不把该错误冒充Native计算错误。K337继续读取确切成功参数原件，无重复完整火力实验。

## 工程接口

- Producer：同一失败样本的`current`与同一原生ranged枚举。仅在找不到声明profile时查询includeDisabled诊断。
- Consumer：既有partialResult/failures/detail → 原概率Adapter repairContext → 产品工具结果 → 原方法修复角色。
- 新字段记录：失败状态hash、原始状态hash、index/武器/固定目标、实际剩余模型、当刻合法攻击目标列表、匹配该单位与武器的原生诊断。
- 诊断的原始拒绝原因保持来源含义。枚举可能记录首个失败目标的原因，不能伪称为对所有目标的因果证明；没有诊断仍是明确缺失。
- 不改数学、采样、种子、武器顺序、伤亡选择或控制策略。失败仍是不完整、估计null，不自动跳过、改阵型或追加攻击。
- 同Product隔离工具回归只使用1个固定种子样本，前三步逐字段对照旧原件。此1样本仅复现错误，不用于战略结论。修复角色必须实际收到新事实，冷恢复保留，原生产工作流不变。

## 实际验收

2026-11-04：原失败RED `build/slice272-native-failure-context-e167-LbEF69/result.json`，一次GREEN `build/slice272-native-failure-context-e167-y5RwZM/result.json`，3/3通过。1次真实Native首样本复现、1次明确标记的离线Provider注入、0次真实模型调用。未重跑E166或已完成的256样本。

1. 同Product实际执行，前三武器的完整步骤（骰子、状态hash、伤亡等）与原件逐字段相同。第四步仍失败，结果保持incomplete、估计null、完成样本0。
2. 原生失败状态`765ad620…`只剩`player2-stalker-2-model-2`，Supply为1；同原生枚举给Underbelly的拒绝码为`SELECTED_RANGED_NO_VISIBLE_TARGET_IN_RANGE`。不是名称不存在，也不意味着整组实验伤害为0。枚举首个失败目标的作用域限制随结果保留。
3. 产品原修复角色实际收到并读取新增字段，随后冷恢复保留工具/修复状态；源E158工作流逐字节未变。

生产改动仅`packages/online-agent-session/ranged-activation-probability-runtime-v1.mjs`，输出版本1.0.2。只补失败诊断，不改变成功计算；诊断异常单独记录，不掩盖原错误。不把离线验证回执导入正式证据；旧DS37与K3成功首臂原件保留。

下一步：同版续行E158两路，DS仅处理当前来源引用纠错，K3继续已读原件后的替代候选方法。尚未证明替代方案更优或D最终Plan收敛。
