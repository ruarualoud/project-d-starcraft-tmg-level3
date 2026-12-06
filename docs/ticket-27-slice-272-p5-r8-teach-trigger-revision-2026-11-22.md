# Ticket 27 / Slice 272 / P5 — 先行动触发的 Teach 到 Plan 修订

同一隔离军表、规则和地图，从已保存的作者留案继续。两次 Codex 离线代答分别承担局部 Teach 和规划作者。产品实际工作单、请求、角色处理、Native Builder 和 Plan 存档均沿正式实现。通过明确的局部 Teach、作者工单入口完成本项，未覆盖从空表自动分派全局阶段。

| 环节 | 实际产物 |
| --- | --- |
| Teach | 读取旧 Plan 的计分路线、中央触发、先前留案和复用的原生证据。指出仅因已覆盖的先动顺序变化就额外重验侧点，缺少触发事实。对手干预、交火及争夺 Supply 变化仍重查。 |
| 作者 | 实际收到 Teach 的唯一提案和确切来源，提交两段修订。日常合法性检查照常。额外评估中央或同侧点改为由真实敌方行动、路线失败或争夺状况变化触发。条件控点预测与实得分分开。 |
| Builder 与保存 | 2000 矿、200 气、10 支单位，军表、累计 VP 目标、部署、损失预算和分工逐项保持。隔离 Plan v8 变为 v9。`scoreRoute`、`invalidationTriggers` 是仅有的待复核段。 |
| 冷读 | 从独立产品实例重新读取保存结果，结论、军表和全部未改章节一致。原接收版、此前隔离留案和冻结状态均不变。 |

第一次验收断言只接受作者状态 `evidence_ready`，实际提交后旧工单转为 `superseded`。已保存结果显示 `draft_committed`。保留首次断言输出，从该提交点只读补验一次，未重发代答、重查 Native 或重提 Plan。付费与开局均为零。两段修订仍待复核，策略改善也待实际比较。

- [Teach 完整脱敏 Prompt](../build/slice272-p5-r8-teach-trigger-revision-20261122/roster_workflow_local_teach-1.request.public.json) · [Teach 回答](../build/slice272-p5-r8-teach-trigger-revision-20261122/roster_workflow_local_teach-1.reply.public.json)
- [作者完整脱敏 Prompt](../build/slice272-p5-r8-teach-trigger-revision-20261122/roster_workflow_strategy_decision-2.request.public.json) · [作者回包](../build/slice272-p5-r8-teach-trigger-revision-20261122/roster_workflow_strategy_decision-2.reply.public.json)
- [产品结论与存档](../build/slice272-p5-r8-teach-trigger-revision-20261122/cold-verification/role-results.public.json) · [前后对照](../build/slice272-p5-r8-teach-trigger-revision-20261122/cold-verification/plan-before-after.public.json) · [军表和完整 Plan v9](../build/slice272-p5-r8-teach-trigger-revision-20261122/cold-verification/candidate-and-plan.public.json)
- [首次断言](../build/slice272-p5-r8-teach-trigger-revision-20261122/verification.json) · [冷读](../build/slice272-p5-r8-teach-trigger-revision-20261122/cold-verification/verification.json) · [原生对照证据](ticket-27-slice-272-p3-r8-first-actor-counterfactual-2026-11-22.md)

P0–P6 继续为 3/7。待完成全流程的独立正式生成、实际策略对比、最终报告和分组对局。本项只验证了已有事实驱动的独立角色交接及两段提交。
