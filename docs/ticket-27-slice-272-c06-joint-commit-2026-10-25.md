# T27 / S272 / C06：军表与 Plan 联合提交恢复

## 交付结论

C06 的限定工程门通过：联合修改不会因 checkpoint 保存失败而只更新内存；同一提交在当前实例或冷恢复后重试不产生第二次修改。固定军表仍允许修改 Plan，可编辑军表支持联合修改。

这是实际工作流和实际文件存储边界上的故障注入验证，不是新模型生成或策略改进证明。原 B r23/event12227、A 和对局未启动、未修改。正式 Plan 仍 0/6，新对局 0/12。

## 具体问题与修改

修前 `commit_draft` 先修改内存中的 draft、scope、作者结果和事件，再保存 checkpoint。注入一次保存前 ENOSPC 后，磁盘仍为 r0，内存却显示 r1；失败的保存 Promise 还会使同实例后续保存继续失败。另一个风险是“保存成功、确认抛错”：不能盲目回滚或再提交一次。

修改位于 `packages/roster-strategist/roster-decision-workflow-v1.mjs`，仍使用原文件存储，不另建状态库或规则器：

| 保存结果 | 工程处理 | 后续行为 |
|---|---|---|
| 保存前失败，读回完整旧 checkpoint | 恢复旧内存，解除本次失败保存队列 | 原提交可重试，不重问模型 |
| 已保存，确认丢失，读回完整新 checkpoint | 接纳已保存结果，返回已核对标记 | 不重复修改、事件或作者执行 |
| checkpoint 读不了或与新旧完整状态都不符 | 保留最后已知旧状态并明确标记结果未知 | 禁止其它命令执行；只允许相同提交读回核对，或重新加载持久工作区 |
| 当前提交的精确重复请求 | 比较已保存草案、回执、scope、作者及前后版本 | 返回相同引用，无新增事件；同版本不同内容仍拒绝 |

比较使用文件存储的完整 JSON 表示，避免把存储自然省略的 `undefined` 属性当成实际内容差异。没有用新的签名条件决定策略，也没有清计数、改旧回执或重演动作。

## 定点验证：一次 RED → 一次 GREEN

脚本：`scripts/verify-slice272-joint-commit-c06.mjs`。

1. [RED 结果](../build/slice272-convergence-c06-commit-k000hn/result.json)：`failed durable commit must not expose the new joint draft in memory`，实际 `1 !== 0`。
2. [GREEN 结果](../build/slice272-convergence-c06-commit-tSlAwi/result.json)：六组检查通过，exit 0。

修前用冻结资料和真实 Builder 生成两份合法测试转换：固定军表只改 Plan；可编辑军表移除 Goliath 1 的升级并同步更新 Plan。该动作是明确标记的工程测试输入，不是策略推荐。固定模式拒绝同一军表改动，未触及的部署、计分路线、用途和反制等段落逐值保留。修后直接读取修前保存的 `prepared.json`，不重复 Builder 准备。

六组修后检查：

1. 保存前故障：旧草案、scope、作者结果和磁盘完整保持；同实例再次提交成功。
2. 相同提交：当前实例和冷恢复实例均幂等，磁盘及事件不变。
3. 相同版本但不同 Plan 内容：拒绝，不当作重复成功。
4. 保存后确认故障：读回新 checkpoint，完整军表与 Plan 一致。
5. 保存前／后读回不可用，以及意外 checkpoint：均阻止下一作者／工具执行；读回恢复后相同提交只产生一次事件。
6. 固定军表模式：实际存储提交只改变完整 Plan，军表逐值不变。

本次修前 Builder 调用 2 次；修后 Builder 0 次。全部真实 Provider 调用 0、原生对局动作 0、原生产写入 0。修后作者回复为显式注入，共 6 次，不能算真实模型。C01–C05 已通过门未重跑。

## 边界与下一步

- 只修 `commit_draft` 的持久化边界；没有宣称整个工作流每一种保存失败都已自动恢复。
- 未知保存结果时阻止执行是必要的工程安全边界，不把未知改成已完成。完整产品上层的异常呈现、续接和其它逐边故障仍由 C11 检查。
- 当前 C01/C02/C03/C05/C06 共 5/12，余 7 项；C04 的 TG06 跨轮／最早到达能力仍缺。下一 C07：实验结论到明确战略决策的终态交接。
- T27 5/6、T23 33/36，余 S272/S248/S249/S250 四片。本门不等于 P6 完成，不证明 Plan 收敛或策略优势。

## Harness 记录

- `harnessLoopUsed`: true
- `targetGames`: [starcraft-tmg]
- `promptPackRoutes`: [roster_workflow_strategy_decision]；本门使用显式注入，不调用真实角色
- `harnessToolsCalled`: [Native Builder evaluateRosterCandidate（仅修前准备）, workflow commit_draft, inspect, file-store load/get/save]
- `uiTraceEvidence`: []；本轮无 UI 修改或验收
- `agentDecisionEvidence`: 历史 r23 只作为完整输入结构；测试变更理由明确为工程注入，不冒充新决策
- `memoryTraceEvidence`: []
- `trainingTraceCandidates`: []；`canAffectRules=false`，`trainingTruth=false`
- `rollbackOrDemotionRules`: 如出现半提交、重复事件或未知状态仍执行后续角色，撤销 C06 工程门结论
- `userVisibleChecks`: RED/GREEN 原始结果、完整保存草案与磁盘 checkpoint、以上故障边界

使用 harness 技能使本次验证落在真实工作流／存储边界；使用离线 Teach 技能将注入证据与真实策略产物严格分开。
