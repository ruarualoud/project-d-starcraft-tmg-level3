# E20：inspect 输入与保存证据读取边界

## 设计与真实失败

T27/S272，P1/P2/P3/P5。原 D r23/e5028，草案 ad55d4b7 不变。
真实方法回复 4fab3d9e 提交 `inspect({evidenceNumber:1454})`，想读取已有先手后菜单。
Native inspect 只支持场景 base 与 seatKey，却忽略 evidenceNumber 并返回初始 setup。
dc803f5a 被记为 completed；没有部署，没有形成控点证明。已停在事实汇总之前。
本次请求 95,699 units，Provider 8,564ms，原账保留。

| Producer → Consumer | 合同与本次改动 | 失败出口 |
|---|---|---|
| 方法工作单 → 纯编译器 | inspect 仅接明确场景/席位；工作流 stateRef/contextRef 仍由原解析器处理 | 未派发的参数错误，原选择保留 |
| 已保存工作单 → 绑定执行器 | 绑定后再用同一源头合同；旧队列不能绕过新校验 | returned_to_model、executed=false，不保存成功菜单 |
| 实验室调用 → Native inspect | 场景解析之前校验未知参数 | 明确拒绝，不能退回初始场景 |
| 保存证据目录 → 角色读取 | evidenceNumber 属于已有证据 read，不是 inspect | 不自动改成另一种工具，不由 Host 代选场景 |

禁止修改原错误回执、猜测正确部署参数、重放成功前缀或清计数。
旧错误结果仅作为失败证据，不可让原待执行摘要继续将它当作所问场景的答案。
真实恢复须走现有 public control 回交及正常角色决策，不手填队列。

## 单步门

使用原真实错误工作单、同 Product Run 和明确注入的派发捕获器。
先复现错误参数可通过；再验证编译拒绝、旧队列绑定后拒绝、原生合同拒绝、合法场景输入保留、冷恢复不重发。
不运行真实 Provider/Native，不伪造任何规则成功回执，不改变原 workflow。

工程结果和真实恢复结果将在执行后分别追加，不能以本设计宣称通过。

## 本次实际修复与证据

- 两个产品文件：`pregame-scene-laboratory-v1.mjs` 提供唯一 inspect 参数合同并在 Native 入口调用；`roster-workflow-laboratory-v1.mjs` 在编译新请求及绑定后的旧队列执行调用同一合同。未知字段不丢弃、不猜测替代工具。
- RED：`build/slice272-inspect-input-e20-3WB7IX/result.json`，原错误请求实际未被拒绝。
- `gqqvU4/result.json`：纯编译拒绝、合法场景保持、源头合同拒绝均通过；后段夹具删掉其它 retained work 导致原子工作单不完整，失败保留。
- 只改夹具并以 `--execution-only` 补验，`F1wOjA/result.json`：同 Product Run 旧队列拒绝、原请求保留、修复责任生成、冷构造保存同一结果均已实际执行。最后断言失败：注入的 `deliberate` 函数被调用一次并立即抛错，脚本误将此计为真实 Provider 调用。实际没有 Provider Adapter、网络请求、Native 或生产写入。
- 计数已改为 `injectedProviderAttempts`，真实 `providerCalls` 单独保持 0。**没有再跑已过门；整条脚本最后一次结果仍为 failed，不能改写成全绿。** 本次可证范围是上列已完成断言；修复后完整脚本退出绿未声称。
- 原 D workflow 逐字节保持到控制恢复前；原错误回执 dc803f5a 不删除、不改成正确来源。不是策略效果或端到端收敛验收。

## Harness 边界

`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；路由为 experiment_planner → tool → 参数修复；本次工具 inspect。实际公开决策原件 4fab3d9e、错误结果 dc803f5a。
`uiTraceEvidence=not UI acceptance`，没有实时对局记忆变更；`trainingTraceCandidates=[]`、`trainingTruth=false`。
失败摘要不得升级成源菜单证明；回滚/降级保持原稿未接受，不重放成功前缀。剩余真实查询、部署与策略收口仍未通过。

## 原产品控制恢复

原 public `returnInvestigation` 保存72b0102f33aec76a9311f243d53bf127f2da32d78678a8b3c2d8bd711a6138c7，r23/e5031，草案不变、planApproved=false。原待执行汇总hold，旧错误查询和全部费用保留。
下一作者是原goal下的strategy-frontier，不另建生成任务或清读取窗口。尚需处理“窗口结束但确切源正文没交付”的读值交接；本次没有继续付费试错，也没有让错误场景答案进入事实汇总。
