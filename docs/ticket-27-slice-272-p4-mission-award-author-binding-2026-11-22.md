# Ticket 27 / Slice 272 / P4–P5 — 任务点实得分比较接线

## 改前反例与验收范围

- 原因：Plan v9 策略作者正式 Prompt 的两个 awardedObjectiveVp 入口都没有比较方向；方法编译固定要求攻击者／目标，执行后又拒绝把任务分绑定到任何设计。
- 方案：同一计分指标贯穿作者目录、正式方法、参与方预检与执行结果。定义双方显式同一 seatKey 和 round；结算事件编号按原生工具来源选择。
- 影响面：不修改计分或空间规则。已有伤亡、冲锋、供给测量仍用原攻击者／目标字段；已保存设计、原生回执和模型原文不改写。
- 旧版无损及验收：复用历史同回合 1:1 原件，验证新入口可登记且旧比较仍读作相同的原生数值。跨回合、无原生计分、未绑定当前设计均不得触发策略结果。以隔离正式 Workspace Run 验证作者提交与后继；旧记录不得补造来源绑定。

## 实际结果

| 环节 | 结果 |
|---|---|
| 正式作者请求 | `native_action` 和 `bounded_joint_temporal` 的 `awardedObjectiveVp` 均提供增／减方向。以正式 Workspace Run 生成 Prompt，Codex 代答一次，登记同一计分方的第 2 回合任务分判据。 |
| 从作者到复核 | 已保存作者答复，新增一张独立价值复核工单，状态 `ready`。重新打开真实产品存储后，作者收据、复核工单和 Plan v9 草案地址一致。 |
| 方法与身份 | 独立验证当前方法合同可编译计分方及回合，混用攻击者／目标字段被拒。新方法和汇总响应合同为 1.4.0，旧方法结构继续读取。 |
| 已有原生回执 | 旧 R2 两臂 1:1，差 0，无正向收益；作为新比较来源时，缺当前实验身份被拒。注册 R3 后使用 R2 结果也被拒。跨回合与只有控点、尚未结算两案保持未测量。 |

这次的策略提案是在同一局部激活窗口内，比较第二台 Goliath 立即支援中央或保留第二轴。判据读取实际任务点 VP，排除击毁 Supply 得分，且须核对其他据点条件一致才能把差值归于中央。已登记的有收益分支仍要求实战存在相同合法窗口、第二轴没有更高优先级的机会。固定骰子条件下的局部结果仅能验证该分支。此次没有执行双方武器、计分或其他 Native 动作。条件场景、正向原生结果到决策分支、独立复核，以及策略效果仍待验证。

首两次工程启动在 Provider Schema 注册时停止，分别定位到 `anyOf` 层声明说明和座位字符串限长，均在任何角色答复前修正。首次冷读核对已走完同轮与归属检查，缺计分时返回的原因错误归为指标不匹配。修正后单独补验了未结算和跨回合，保存旧停止记录。全程 1 次离线代答、0 外部调用、0 开房。

## 修改范围

- `roster-comparison-intent-v1.mjs` / `roster-comparison-decision-test-v1.mjs` / `roster-comparison-execution-question-v1.mjs` 负责计分指标、座位回合和条件推断合同。
- `roster-comparison-participant-preflight-v1.mjs` 保留干预单位的身份核验，避免把计分方或回合当作单位。
- `roster-measured-comparison-v1.mjs` 通过现有原生回执、两臂归属和方法来源校验回绑计分；错轮和缺计分不进入结果分支。
- `roster-workflow-read-role-v1.mjs` 更新两项当前方法响应合同的版本。

## 工单与证据

P0–P6 仍为 3/7。剩余本案例的独立价值复核、合法受控场景、原生两臂及结果复核，另有装备第二轮、新鲜正式生成和已约定分组对局。Wave3 主线当前仍由 W3-10 导航。

- [实际作者 Prompt](../build/slice272-p4-award-author-bind-20261122-r3/roster_workflow_strategy_decision-1.request.public.json) · [一次离线答复](../build/slice272-p4-award-author-bind-20261122-r3/roster_workflow_strategy_decision-1.reply.public.json)
- [已保存作者提案](../build/slice272-p4-award-author-bind-20261122-r3/author-result.public.json) · [正式复核工单](../build/slice272-p4-award-author-bind-20261122-r3/comparison-handoff.public.json)
- [方法合同](../build/slice272-p4-award-author-bind-20261122-r3/method-contract.public.json) · [冷读及缺证据补验](../build/slice272-p4-award-author-bind-20261122-r3/cold-remaining/verification.json)
- [第一次停点](../build/slice272-p4-award-author-bind-20261122/verification.json) · [第二次停点](../build/slice272-p4-award-author-bind-20261122-r2/verification.json) · [首轮冷读停点](../build/slice272-p4-award-author-bind-20261122-r3/cold-check/verification.json)
