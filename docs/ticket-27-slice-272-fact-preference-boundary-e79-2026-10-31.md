# E79：事实正确性与战略判断的审核边界

T27/S272，2026-10-31。用户明确：允许模型策略判断不佳，不允许捏造事实；工程和设计失误必须另行处理。本文是已查证诊断与后续修正范围，不代表E79代码或验收已完成。

## 当前证据

C仍r21，draft 9dbcdbfec6ea6b1b94d8c7bda2a0e8fcfe1bcb7efbd1c061a62cca2bf05a70fe。E77修复初次比较返修漏当前反馈，E78修复仅换引用也被视为新提案；其原产品/冷恢复门已通过，不重跑。真实新作者afe84b739962887cd627dde62c7d6d5e5a5049979cca2a8cf59ebaff342d7a61修改了tradeoff、thresholdRationale、decisionUse与结果分支。第五价值审fc080c59b6995258db182ff6bfaf37920ae7046b4d379d694cb6c9096d3545de三检查及逐句均supported、无requiredData/Decisions；原产品只读判定accepted/mayDesign=true/strategyApproved=false。

用户要求区分事实与偏好后，直接核对Builder原件3234905a515d98366f9b97fccfffd68ed63de80f2aa5f74fb2269f9ba636a04a（e1452 / draft:r21:builder），发现审核假阳性。因此不能把第五审返回通过当作本轮事实正确性已合格；未派比较方法或原生实验。

| 项目 | 实际证据或声明 | 归类 |
|---|---|---|
| 第二台Goliath成本 | Builder：190基础+90升级=280矿、startingSupply=2、armySlotType=Elite、occupiedArmySlots=2 | 已有正确原生事实 |
| 作者成本文本 | 多处写成280矿/2 Supply/1 Elite slot | 与原件矛盾，必须纠正，非战略偏好 |
| 第三支Marine | Builder已有6模型、160矿、0升级；替代建议升级此既有单位 | 不能把升级解释为增加一支新单位；本次额外scoring body措辞有误导风险 |
| 0.5预期伤亡阈值 | 模型愿以此作为保留/替换边界 | 可接受的作者偏好，不需要证实为客观最优 |
| below 0.5 indistinguishable from noise | 没有噪声估计或实测来源；当前用的是预期值指标 | 不能伪装成工具结论，可明确改为作者不重视这点差异 |
| 选择分支一致性 | 文本说低于0.5替代方案占优，但no_material_difference选择保留；文本at or above，合同是严格大于且相等中性 | 需要消除叙述和实际执行歧义，不由Host替作者选赢家 |

## 漏检来源

roster-comparison-premises-v1目前sourceAssertions的field只包含activationKind/phase/resourceType/resourceCost；未覆盖Builder的单位数量、Supply、栏位。当前准入还令numericAssertions为空（实验未测），成本与栏位只由模型阅读自由文本。第五审把1 Elite slot判为正确，未提交可与原件比对的断言。这是审核覆盖缺口，不是Builder算错，也不是缺少一轮实验。

过去价值审又容易把“为什么我愿意这样取舍”提升成“必须证明阈值客观正确”，形成不必要返修。后续应将事实核对、假设边界、战略偏好、操作一致性分开；弱策略记录给对局/复盘，不因未证明最优阻塞。

## 后续最小修正范围（未执行）

1. Builder事实由Host按真实身份投影，明确单位数/模型数/Supply/栏位/成本；输出只引用这些值，避免模型反复转抄。事实断言缺字段不当supported；不可用字符串关键词硬改策略。
2. 审核仅硬拦来源冲突、非法行为、错误执行映射、未测事实冒充已证；主观收益权重/阈值/风险偏好不得要求客观最优证明。仍需知道目标、条件、代价、选择，允许有据保留与实验无结论。
3. 用原C“2槽写1槽却通过”复现失败，再工程注入验证：真实值可通过；错值拒绝；不同主观阈值不被误拦；结果分区一致；保存/冷恢复后交回原作者。通过后才发真实请求；不清旧审、不改paid原件、不由Host代写决策。

## 执行与记录

C本次E77/E78作者及第五审共6次Flash：input867449/output15068/total882517 units，沿原费用账累计，不以units直接猜人民币。控制器55967/69905/82462均已关闭。C原四审、第五审和全部paid记录保留。无新对局/安装/删除/提交/子代理。

D E76已过的来源/覆盖继续有效；D后续损耗场景第一拒绝为空placements，参数修复后a375bcde...第二拒绝CURRENT_PRODUCT_FIRST_ROUND_SETUP_REQUIRED。真实spec为preservePositions=false+start_of_round+四组坐标；该阶段只允许同初始状态prepare，错误没有queryRepair。已关闭69906控制器，未再盲目重试。此问题另列工具输入合同缺口，不与C战略偏好混合。

正式产物2/7、T27 5/6、T23 33/36、余4片（272/248/249/250）、新局0/12，能力4策略优越性未证明。
