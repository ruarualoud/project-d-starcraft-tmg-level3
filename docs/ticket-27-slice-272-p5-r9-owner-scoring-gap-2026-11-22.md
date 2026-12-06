# Ticket 27 / Slice 272 / P4–P5 — 策略作者离线验收

## 验证设计

从隔离 Plan v9 选一个可能改变行动的 Teach 提案。由正式 `RosterDecisionWorkspaceRunV1.advance` 生成策略作者 Prompt，以一次 Codex 答复替代供应商回复。核对工作单后继、可选问题的保存及草案地址。原工作流字节保持一致。零开房、零原生动作、零外部调用。

| 环节 | 实际证据与结论 |
|---|---|
| Teach 交给作者 | 正式 Prompt 送达 #49 草案、#50 Builder、#101 Hold Position 规则、#113 公开对手信息、#132 已保存的 Teach 提案。只知道对手势力。实验参考 Hydralisk 不代表真实敌军表。 |
| 确定要测的收益 | 第二回合突击，同一合法激活窗口。现案将第二台 Goliath 留给第二轴，备选用它支援中央。应对照本轮中央的任务点实得分，并单独考虑可见的第二轴机会。 |
| 接线缺口 | `native_action` 和 `bounded_joint_temporal` 都提供 `awardedObjectiveVp`，但作者收到的 `intents` 均为空。`rosterComparisonMetricSemanticsV1` 未声明该分数的数值语义，后继意图编译仍固定要求攻击者／目标。计分读取本身已有 seat／award 选择器。只开放比较方向会遗漏主体绑定。 |
| 作者决定 | 保留第二台 Goliath 的第二轴职责。同一场景的任务分差异留作可选验证。实际递交 `retain`，不修改 Plan，不拿期望 Supply 代替控点或任务分。 |
| 产品后继 | 作者从 `ready` 到 `evidence_ready`，内容地址 `3c83a009ca6dd29ef16572e55fc8273e97503a546e7b48393f7848e60ebd9377`。一项 `optional_probe`，零必需事实、零待选作者决策。草案地址一致，整体尚未准出。 |

## 余下最小验证

先核验同产品比较入口支持同座位、同轮次、实际结算事件。复用旧原件的同轮 1:1 检查等分中性，并在同一个定点验证中检查跨轮或非原生分数被拒。再从一个合法父状态做一对最小分支，固定骰子、反应、伤亡策略及后续动作，保持其他据点条件等同。分支结果只适用于声明条件。若对照结果足以改变局部行动，再由作者评估第二轴代价。装备二审、新鲜独立生成与策略效果仍待验。P0–P6 完成度为 3/7。

- [产品实发格式的 Prompt](../build/slice272-p5-r9-participant-and-comparison-20261122/strategy-decision/roster_workflow_strategy_decision-1.request.public.json)
- [唯一离线回复](../build/slice272-p5-r9-participant-and-comparison-20261122/strategy-decision/roster_workflow_strategy_decision-1.reply.public.json)
- [产品落盘结果](../build/slice272-p5-r9-participant-and-comparison-20261122/strategy-decision/author-result.public.json)
- [验证收据](../build/slice272-p5-r9-participant-and-comparison-20261122/strategy-decision/verification.json)
