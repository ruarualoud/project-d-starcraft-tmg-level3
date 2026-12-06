# C24：事实身份与作者候选选择的职责交接

2026-10-29，T27/S272，P1/P3/P5。属于新 P0–P6 产品链路的实际失败修复，不恢复旧调查。

## 两处实际停点

- C：4NftZx，r10/event1817，2000矿145气。作者同时把 Medpack 列为选用能力和预算机会，绑定器把同一个 Native 定义的重复引用误判为重复事实。失败回复 `1e3dcfd60a17ad992046a245f39483f312cebea9d4b78d618dea6cf863a1c9eb`；请求 `4f57433a1051f12d87374a19cc7863ce1fac72735239c8e46b8962f4cb3a48e6`。
- D：SHfF8N，r12/event2360，1030矿0气。方法角色已明确返回 `fact_owner_strategy_required`，要求作者给出具体候选；旧问题合同仍禁止把“选哪支军表”标为作者选择。三轮以 `factual_question_replaced_by_choice` 停止。最后请求 `3e6dd9aedde46f88f470edada618da274b02866fdf24f7615097450011e9a565`，回复 `4c3d80b05c3b12e7a505fa033e4cc6d34beb5c9ca157dfb6f2fe7dea1d27ea0e`。

C23 的实际效果：D 方法角色读到了预算工具不搜索删除/替换的边界，并返回作者；未继续重复相同 Native 查询。此后停在上述不同的职责错误。C23不能据此称整链已收敛。

## 源修复

1. `roster-comparison-owner-choice-v1.mjs`：相同 actor/definition 共享一个 Native 事实索引，但每条作者机会保留并分别核对阶段、资源和预算。不合并作者意图，不证明支付竞争、合法行动或策略优势。
2. `roster-author-question-contract-v1.mjs`：只有原问题确实来自 Builder candidate_audit、且事实负责人明确要求作者选择候选时，v3 合同允许作者提出具体改表或具体候选查询。原问题不丢失，空保留不能消除义务，候选仍必须通过 Native 审表。普通事实问题继续严格校验。
3. `roster-decision-product-journey-v1.mjs`：复用既有一次性恢复入口。C 对原付费回复做源绑定重验，不重买回复；D 发一次新合同纠错请求，不把旧合同回复追溯改成批准。保留原失败、费用及历史，现有恢复键防止循环授予。

## 定点调试与边界

`scripts/debug-slice272-owner-boundaries-c24.mjs` 使用两个真实停点，0 Provider、0 Native、0生产状态写入。

- `build/slice272-owner-boundaries-c24-DKUuGE/result.json`：真实 RED。
- `9wqOMb`、`PnlUk8`：测试接缝遗漏真实角色已有的父字段归位投影，不能视为生产仍失败。第一次仅接语义映射不足，第二次查明真实保存字段嵌套位置。
- `build/slice272-owner-boundaries-c24-wtiz0l/result.json`：按既有“明确修复后追加一次”授权，复用同源 `projectSchemaOwnedParentFieldsV1` 后 GREEN。五组断言通过；后续不重复运行。

这证明原件的事实绑定、问题职责和一次恢复选择条件；不证明候选合法、第三Medic投资划算、策略比较合理或最终生成通过。C 当前的能力使用实验能否回答第三Medic投资，仍需独立价值审核；D 新增第四Marine的提案也不能绕过Core限制。

## 同产品真实续行

原 C88043 / D88050 经进程检查均不存在，日志已结束。C12646 / D12653 从原目录同版启动，日志各为 `runtime-owner-boundaries-c24-20261029.log`。续行效果须读实际状态与回执，不凭此PID文字重启。已accepted A/B不恢复，E/F、对局未启动。

正式验收仍2/6；T27 5/6、T23 33/36；关联剩余 S272/S248/S249/S250 四片，新局0/12。六能力中的策略优化、完整新鲜稳定生产、中文完整逐步报告均未完成。

## Harness 记录

- harnessLoopUsed: true；targetGames: starcraft-tmg。
- promptPackRoutes: strategy_decision → experiment_planner → strategy_decision；现有 scoped author correction。
- harnessToolsCalled: 实际保存 Builder/Native 资料；本次门禁不重放工具，实际后续走同产品HTTP客户端。
- uiTraceEvidence: 本轮没有新增UI截图，不宣称UI验收。
- agentDecisionEvidence: 上述两条真实公开回复；策略合理性不由Host代判。
- memoryTraceEvidence: 同workflow原件及版本，旧输出不回填。
- trainingTraceCandidates: none；实验/修复均不自动晋级训练真值。
- rollbackOrDemotionRules: 若重复绑定掩盖阶段/资源差异，或作者选择绕过Native合法性，则撤销此恢复资格并保留停点；不清计数重试。
- userVisibleChecks: 当前只有具体错误门通过；完整产物和策略质量继续以真实生成验收。
