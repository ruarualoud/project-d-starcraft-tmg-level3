# T27 / S272 / C07：证明能力不足的责任交接

日期：2026-10-25。所属 P4/P5；C07 部分工程交付，不是正式 Plan 或完整收敛验收。

## 本轮修了什么

1. `investigation_capability_unsupported` 已明确标为 `correctable:false`，实际执行器却仍把它塞进格式纠错。现在回到战略作者的独立决策阶段：原问题、原回复、已读证据、历史计数和精确缺少的证明能力全部保留，不新增调查权限。
2. 作者可提交 `workflowBlocker`，产品原先却把它当普通 `retain` 继续推进。现在实际 Run 的 readiness/advance、最终发布判断和产品旅程共用明确的阻塞投影，显示原问题、来源和负责人；正常继续或冷恢复都不会静默启动下一轮 Teach。

这两项不是新规则或战略评分。模型声称工具缺失，不等于工程已经证明其缺失，因此明确保留 `verifiedCapabilityAbsence:false`。人工或后续工程应先检查已有能力、接线和适用范围；不能凭模型声明新建重复规则器。

## 责任与下一步

- 能力不支持所需证明：交战略作者重新选择一个受支持且有必要的问题、以证据修订实际 Plan 依赖，或报告具体能力/外部输入缺口；不能只改标签把原必要事实删除。
- 同一个不可支持证明再次被授权：即时持久停止；重新打开进程不再派发相同调用。
- 工程未交付能力合同：直接报告 `ROSTER_WORKFLOW_CAPABILITY_CONTRACT_MISSING`，不要求模型修格式。
- 已声明工程阻塞：`ROSTER_DECISION_WORKFLOW_BLOCKED`，`dispatchOutcome=not_dispatched`。保留原始决定和断点，不清计数或自动重试。
- 旧版本阻塞不被无条件升级成新版本事实；同范围明确的责任转交沿既有已验证的 reconsideration 关系处理。新版本其它必要问题仍由原账本/审核负责，并非因此批准 Plan。

新请求携带 `returnProtocolVersion:1`；作者/综合决策合同为 `1.20.0`。旧付费请求按当时实际交付合同解释，不追溯补写、重新签名或伪造答案。

## 定点验证记录

| 步骤 | 真实发生的结果 | 证据 |
|---|---|---|
| 责任交接 RED | `correctable:false` 仍进入 `operation.correction` | [PxVfog](../build/slice272-convergence-c07-owner-PxVfog/result.json) |
| 首次修后 | 原问题完整交回作者通过；后续测试驱动漏执行产品已有的 `continue_work`，停在 `needs_model_choice` | [M2tgOe](../build/slice272-convergence-c07-owner-M2tgOe/result.json) |
| 仅续未过部分 | 直接复制上一步测试断点，在冷恢复后继续；不同受支持查询准入但原未知保留、重复不可用证明即时停止、缺工程合同单独归责均通过 | [5jBJ1H](../build/slice272-convergence-c07-owner-5jBJ1H/result.json) |
| 产品阻塞 RED | 实际产品 readiness 中没有已声明的阻塞 | [WkR9YJ](../build/slice272-convergence-c07-blocker-WkR9YJ/result.json) |
| 产品阻塞唯一 GREEN | 原问题/责任人可见；正常和冷恢复不派发；其它审核通过也不能发布；不将旧 revision 阻塞无条件移到新版 | [NAa6ZA](../build/slice272-convergence-c07-blocker-NAa6ZA/result.json) |

首个修后失败是测试驱动遗漏，不是新增产品 continuation 缺陷；没有据此改产品或重演已通过前缀。全部进程已退出。没有重复运行 C01–C06 或上述已通过门。

两个脚本分别为 `scripts/verify-slice272-capability-owner-c07.mjs` 和 `scripts/verify-slice272-product-blocker-c07.mjs`。它们只为上述具体 bug 复现而新增；使用真实工作流/角色执行器或产品 Run，但模型回复、工具描述和局部审核结果明确为注入。第二个脚本复用 C06 已保存的准备数据，不重做 Builder/Native 初始化。

全部检查：0 Provider、0 原生对局动作、0 原生产写入。不代表真实模型已成功改 Plan，也不代表缺少的工具已经实现。

## 改动范围

- `roster-tool-proof-scope-v1.mjs`：显式返回协议标记。
- `roster-workflow-author-handoff-v1.mjs`、`roster-workflow-read-role-v1.mjs`：从实际保存的请求/回复确认交接，保留未知，分离战略选择、格式错误、工程缺口和重复停止。
- `roster-workflow-decision-records-v1.mjs`：同源的已声明阻塞投影。
- `roster-workflow-readiness-v1.mjs`：readiness 和最终发布不能吞掉当前阻塞。
- `roster-decision-workspace-run-v1.mjs`、`roster-decision-product-journey-v1.mjs`：产品继续前检查并保留类型化原因，不派发下一普通 Teach。

## 仍未完成

C07 的不同必要调查与工程阻塞两条出口已有本轮证据；采纳/保留/推翻的完整实验结算与关闭责任仍须结合 C08 核对，不能把本门签成全部五种终态已验。混合能力缺口与引用错误的处理、产品上层完整异常恢复继续归 C11。工具缺口清单中的 TG06（有界跨轮/最早到达）未补齐；当前动作控点见证不能替代它。

总清单仍为 C01/C02/C03/C05/C06 限定工程门 **5/12**，剩余 **7** 项；C07 进行中。T27 5/6、T23 33/36，剩余 S272/S248/S249/S250 共4片。正式 Plan0/6，新局0/12。原 B r23/event12227、A及对局继续暂停。

## Harness 与证据边界

`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[roster_workflow_strategy_decision,roster_workflow_strategy_synthesis]`；`harnessToolsCalled=[]`；`uiTraceEvidence=[]`；`agentDecisionEvidence=[只读历史原问题,明确标注的注入回复]`；`memoryTraceEvidence=[]`；`trainingTraceCandidates=[]`。

`rollbackOrDemotionRules`：若混淆缺工具与不可能、丢原问题、绕过正式审核或冷恢复重复派发，撤销相应门结论。`userVisibleChecks`：readiness/产品失败中可查责任人、原问题与来源；没有浏览器验证，不宣称界面显示已验。上述证据均非训练真值，未发布 Skill 或改写规则。
