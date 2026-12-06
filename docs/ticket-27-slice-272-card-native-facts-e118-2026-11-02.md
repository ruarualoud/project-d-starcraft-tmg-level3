# E118：所选卡牌的 Host 事实投影

T27/S272 P1/P2/P3。2026-11-02。原 D 在途查询保持；A/B/C 接受原件只读。

## 确切缺口

当前 B r8 把 Academy 提供 Support 2 写成需求；C r21 把 Engineering Bay 提供 Core 1 写成费用。原生 Builder 算术正确，共享 authoritative_decision_facts 却没有所选卡牌的购买费用及容量方向。资源菜单可读不等于作者每次输入都已收到这些具名事实。

## 本子项合同

- Producer：当前 draft:rN:builder 的实际 Native audit.armyResourceBudgetResult.tacticalCardRows；继续核对现有绑定、readOnly、clientSuppliedLegalityAccepted。
- Projection：逐已选 cardInstanceId 投影 vespeneGasCost 与每个实际存在的 armySlotsAdded 类别。原字段没有的值不补零；不依据卡名硬编码价格。每项有 cardName/recordKey、原件指针、费用或提供容量的语义。提供容量与单位占用槽位使用不同单位标签。
- Consumer：既有角色实际请求的 authoritative_decision_facts，以及现有 source_fact_selection 和事实审核的数值提取。无新模型角色、无新事实填空协议。
- State：只读派生，不修改旧 Plan、接受记录、原审计或计数；新作者冷恢复从同一当前 Builder 投影。缺行/缺字段明确 missing。
- Authority：数据补齐不自动纠正文案、不改变购买选择，不批准策略。数值比较只能证明数量；不能把“1 等于 1”称为“消耗 1 槽”的语义成立。已知 B/C 文案仍标待作者修订，本子项不宣称语义审查全覆盖。

## 本次定点工程门

1. 以 C r21 原生审计复现缺失，实际卡牌成本/容量与来源指针逐值一致。
2. 数量带类别、不串占用/提供单位；缺失值不造零；错误数量仍可识别。
3. 隔离当前 C 状态，经同产品 requestDecision/advance 捕获作者实际请求，验证同源卡牌事实与当前完整 Plan 送达。禁止真实 Provider/Native。
4. 保存后冷重建，卡牌事实一致、旧军表/Plan/原 C 字节不变，不产生接受授权。

本门针对明确输入遗漏；不重跑 E80/E84 等既有审核调度门。不用此门冒充最终作者修订或端到端正确性。

## 实际结果

- 初次新调试脚本有字符串转义错误，未进入任何产品执行；修正后 oxng3k 精确 RED 复现当前卡牌事实缺失。
- 只改一个生产模块 roster-decision-fact-slots-v1.mjs：由原 Native 逐卡投影购买费用和提供容量，含类别、语义、原件地址；现有数量提取识别容量类别且明确不批准叙述方向。未增加审核次数、未改变规则/模型输出协议。
- [dideEB 四门保存记录](../build/slice272-card-native-facts-e118-dideEB/result.json)均已通过，包括实际作者输入及保存后冷重建。观察 Node 工具在等待命令时超时重置，测试终态未落盘，进程随后消失；原因未证，不写成模型失败或规则错误。
- 没有重复四门。仅 --complete-saved 复核最后余项：当前 C workflow 与 RED 前原样快照逐值一致、保存请求/断点存在、零 Provider/Native。见[收尾回执](../build/slice272-card-native-facts-e118-dideEB/completion.json)。原 running 状态记录保留，不覆盖成当时完成。
- [实际作者请求](../build/slice272-card-native-facts-e118-dideEB/request.json)有当前完整 Plan、30 项真实卡牌事实；不含新模型答复。

## 剩余边界

这是输入数据遗漏修复，不能称 B/C 公开叙述已纠正：提供与消耗的原句语义仍待作者沿新合同明确修订及审核。数量原件正确不等于整句正确；本模块显式标记 numeric_quantity_only / interpretationApproved=false，未引入全篇关键词判定。原 A/B/C 接受记录仍只读；D 当前查询已加载旧代码，待保存终态后再打开同 Run 使用新投影，无在途热切换。E109仍3/4、正式接受记录3/7，不增加能力4或端到端完成率。
