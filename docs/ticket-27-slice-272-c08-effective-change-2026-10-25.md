# T27 / S272 / C08：保留、实际变化与假进展

2026-10-25；P4/P5；限定工程验收，不是完整生成或策略优势证明。

## 具体缺陷与修复

旧联合提交器把 `mutation.plan` 中非 null 的键全部当成改变，即使内容经构造器规范化后与当前 Plan 完全相同，也会增加 revision、PlanVersion、修改历史及复审范围。这是可确定复现的假进展来源，不是对全部历史循环的单一归因。

现在先应用结构化参数和构造器，再逐一比较实际战略内容：

- 没有实际变化：返回 `draft_unchanged`，前后版本／军表／Plan身份不变，`acceptanceGranted=false`，`strategyImprovementProven=false`；不重建场景，不伪造提交事件。
- 部分字段真改变：只将实际改变的字段列入 `revisedSectionKeys` 和待复审范围；同时提交的相同字段不产生新审核义务。
- 作者原始 `revise` 决定完整保存，不改写成模型说了 `retain`。产品将“请求修改但操作无效果”与真实改动、明确保留分开显示。
- 作者同时明确授权的调查继续保留原问题和权限；明确的可选比较关闭申请仍进入独立审核。无效修改不能丢掉后续控制请求，也不能自动关闭必要事实。
- 旧回执不重写，不迁移旧 Plan 或恢复原运行。

这是结构化内容相等判断，不是自然语言语义理解器。更长的理由、换一种说法不被自动宣称为更优策略；现有纯用途文字修改检查和重复调查停止仍有效。真正战略优势仍需同条件比较及 C12 的真实生成证明。

后续同项检查还发现边界：旧 Plan 内单位规格若与当前 Native Builder 审计不一致，不能因文字相同而跳过纠正。现复用现有 `rosterWorkflowPlanCandidateMatchesNativeV1` 判定；规格／选项需要纠正时提交实际 `rosterCandidate` 变化，保持真正军表输入不变，明确 `canonicalCandidateChanged` 并交相关复审。军表没变时保留其已有 candidateId，不因重新构造身份制造假变化。该修正不是允许模型重写规格，更不是让模型填写成本或规则结果。

## 验证轨迹

脚本：`scripts/verify-slice272-no-effect-revision-c08.mjs`。只为本次具体 bug 新增，全部使用保存的 C06 原生 Builder 审计和显式注入回复；不重新计算原生审计。

1. [fyc5DO / RED](../build/slice272-convergence-c08-no-effect-fyc5DO/result.json)：同一 `publicSummaryText` 导致 `applied=true`，明确复现。
2. [WTU6we / 首次修后](../build/slice272-convergence-c08-no-effect-WTU6we/result.json)：前三项通过——相同字段、空提交／整段同值／局部同值、实际变化的准确复审范围；产品部分因测试夹具漏填已存在的 `conditions` 出错，尚未进入提交。该错误不是产品合同缺陷，没有据此修改产品。
3. [pUK85l / 仅续剩余门](../build/slice272-convergence-c08-no-effect-pUK85l/result.json)：补齐夹具后跳过前三项，只执行产品正常／冷恢复和关闭申请分支，均通过。原回复保留、无升版、无伪提交、无自动发布；关闭申请保留来源，过期地图和必要事实不能被当可选比较关闭。

没有重跑前三项或其它旧门。所有进程已退出。全程0 Provider、0新Native调用、0原生产写入；修后第一次复用保存审计5次，剩余门只读取保存审计1次，均不是重新执行规则器。

### 当前审计规格不能被无效果分支吞掉

独立具体边界脚本 `scripts/verify-slice272-native-plan-change-c08.mjs`：保持保存的军表输入和真实审计不变，显式注入一个旧 Plan 误写 `large` 而审计为 `small` 的合法存储结构；不将其作为新规则事实。

- [EEDzIX](../build/slice272-convergence-c08-native-plan-EEDzIX/result.json)：首次夹具把存储的 nullable 升级字段直接当构造参数，提前报错，未触发目标缺陷；只修夹具省略可选 null。
- [ogZRY7 / 有效RED](../build/slice272-convergence-c08-native-plan-ogZRY7/result.json)：相同文字使需要纠正的规格被错误返回无变化。
- [D5JZdM / 唯一GREEN](../build/slice272-convergence-c08-native-plan-D5JZdM/result.json)：共享 Native 投影比对后，Plan 规格恢复为审计选择；原军表输入和部署概念不动，仅标记实际规格改动和所需复审，不批准策略。

这条边界三次内完成，0 Provider/新Native/原生产写；没有重跑前述已经通过的无效果门，也未重跑 C06。上述字段纠正来自工程当前审计，不是作者策略优化。

## 复用的既有证据，不重复执行

- C06 已证明固定表可改 Plan、可编辑表可联合改表/Plan；不为本项重演。
- 现有 `roster-strategy-progress-contract-v1.mjs` 对纯 `componentPurposes/.../publicPurposeText` 修改要求明确比较去向，不能只靠新用途描述交差；本轮未改变该合同或重跑其已过检查。
- 原 B 真实 `optional_comparison_closed` 回执 `b1689547412d3ffc0494aa2a1215620397e01653c1acd0856b38a90b3aa1a966` 已定点只读：有作者、独立审核、条件、未测主张和重新打开条件，且 `nativeQueryAutomaticallyResolved=false`、`planApproved=false`、`strategyImprovementProven=false`。其来源说明见[v969历史报告](ticket-27-slice-272-P1-P5-retention-closure-v969-2026-10-24.md)。这里只确认该关闭动作确实发生，不重新认可所有旧战略理由，不作为本轮新模型结果。

## 终态消费与边界

| 作者请求／实际结果 | 产品处理 | 不能据此声称 |
|---|---|---|
| 真正军表/Plan修改 | 联合提交、实际变化范围复审 | 改了就更优 |
| 有据保留并明确关闭可选比较 | 独立关闭审核，保留未测部分及重开条件 | 未测已测、整个Plan批准 |
| 修改请求实际无变化 | 保存 `draft_unchanged`，不升版；原控制请求保留 | 作者主动说了retain、策略升级 |
| 必要事实仍缺 | 原账本保留，只有明确授权才能调查 | 改成可选标签即可跳过 |
| 工具确实不能提供所需证明 | 沿C07明确返回战略／工程负责人 | 工具缺失意味着游戏不可能 |

“推翻假设”仍必须依来源审查，不能由这个相等比较器判定。C07 全部终态的综合验收、C09 固定审核义务和依赖域复用、C11 上层逐步异常覆盖尚待，不能用这里的幂等检查替代。

## 文件变化

- `packages/roster-strategist/roster-workflow-draft-v1.mjs`：比较规范化后实际内容、显式无效果结果、精确变化范围。
- `packages/roster-strategist/roster-workflow-decision-records-v1.mjs`：共享无效果回执识别，保留作者原决定。
- `packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs`：产品保存、就绪判断和显式调查沿用同一个无效果结果。
- `packages/roster-strategist/roster-comparison-closure-v1.mjs`、`packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs`：无效果修订不丢关闭请求、不冒充策略修订；既有证据审核仍需通过。
- 本次具体缺陷脚本、工作清单、CURRENT_WORK、根TASKS。

## 进度与下一步

C01/C02/C03/C05/C06/C08 限定工程门 **6/12**，剩余 C04/C07/C09/C10/C11/C12 **6项**。下一处理 C09：保留原审核义务与已过且未受影响的结论，防止每次小修重新打开无关审核；不能抹去新的严重反例。

T27 5/6、T23 33/36；剩余 S272/S248/S249/S250 共4片。正式 Plan0/6，新对局0/12；原 B r23/event12227、A与对局继续暂停。没有提交、推送、安装、更新规则数据或调用模型。

`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[roster_workflow_strategy_decision,roster_workflow_final_review]`；`harnessToolsCalled=[]`；`uiTraceEvidence=[]`；`agentDecisionEvidence=[历史真实关闭回执只读,新隔离注入回复]`；`memoryTraceEvidence=[保存原回复及正常/冷恢复同结果]`；`trainingTraceCandidates=[]`；`rollbackOrDemotionRules=若实际有变化被吞掉、必要问题消失或无效果冒充批准，则撤销此门`；`userVisibleChecks=无升版/精确变更/原决定保留/关闭申请仍须审核`。
