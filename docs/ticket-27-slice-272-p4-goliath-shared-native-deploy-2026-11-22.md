# Ticket 27 / Slice 272 / P3–P5 — 共同候选回交与原生部署前缀

| 环节 | 实际结果 |
|---|---|
| 正式事实回交 | 候选通过后，事实角色读到实际第 162 号回执视图。一次离线回复保存三项结论，分别确认候选、共同候选根的适用条件和仍缺的突击场景/VP。产品生成下一张方法工单并置为 `ready`。 |
| 复用旧回执 | 候选回执的冻结源与规则身份和已保存前缀一致。现有 29 条动作冷恢复后，第 2 回合突击只有 Marine 已在场；第二台 Goliath 和假设 Hydralisk 仍在预备。此局面不满足实验父态。 |
| 从更早父态分叉 | 保留旧路径上 Marine 部署及收尾，选其后、旧虫族 Pass 之前的确切行动状态。虫族 Hydralisk 的实际部署域显示所需 2 Supply，池中可用 6。Native 有界求解给出两份完整阵型。选第一份中心方向布置；应用 Hydralisk 部署和收尾，并在新增后继用同一个原生求解器选择、应用第二台 Goliath 部署。 |
| 保存与冷恢复 | 新增 3 条原生动作。第一回合移动阶段，Marine 6 模型、第二台 Goliath 1 模型、Hydralisk 2 模型都在场。在同一后态第 5 点查询为 0:0，尚未发分。重新打开时以 4 条旧和 3 条新回执恢复，三队位置及后态身份完全一致，无动作重跑。 |

一次离线角色回复，零付费模型、零正式开局，军表和 Plan v9 不变。保留原共同候选和原前缀。新增部署在隔离 Native 实验室执行，尚未作为正式实验方法的工具订单收据纳入决策。

阻塞点已缩小：局部 `native_action` 允许同轮安排双方行动，遇到跨轮则拒绝；现有 `bounded_joint_temporal` 支持到第 2 回合，另一侧只允许合法 Pass 和阶段选择。部署三队后的共同路径仍需双方在同一父链中继续。需为同一已登记实验接通有界双边前缀，限制至第 2 回合突击、指定三队及选定的合法步骤；后续两臂需核验同一父态、双方争点、Autocannon 合法目标、相同其他据点和原生发分。若合适的共同父态找不到，比较保持未测。

P0–P6 为 3/7。剩共同突击场景、双方实测支臂与结果回交，装备复核、新鲜正式生成、分组实战及策略效果仍待验证。

- [事实汇总 Prompt](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-card-repair/candidate-summary.request.public.json) · [答复](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-card-repair/candidate-summary.reply.public.json) · [后继](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-card-repair/candidate-summary-result.public.json)
- [旧前缀冷恢复](../build/slice272-p4-goliath-shared-parent-20261122/prefix-verification.json) · [分叉前菜单](../build/slice272-p4-goliath-shared-parent-20261122/restored-menus.public.json) · [Hydralisk 原生候选](../build/slice272-p4-goliath-shared-parent-20261122/formation-or-legality.public.json)
- [Hydralisk 部署](../build/slice272-p4-goliath-shared-parent-20261122-deploy/hydralisk-deploy.public.json) · [激活收尾](../build/slice272-p4-goliath-shared-parent-20261122-deploy/hydralisk-finish.public.json) · [Goliath 部署](../build/slice272-p4-goliath-shared-parent-20261122-deploy/goliath-deploy.public.json)
- [已在场底盘和分叉](../build/slice272-p4-goliath-shared-parent-20261122-deploy/verification.json) · [第 5 据点](../build/slice272-p4-goliath-shared-parent-20261122-deploy/r1-marker-control.public.json) · [新分支冷恢复](../build/slice272-p4-goliath-shared-parent-20261122-deploy/cold-verification.json)
