# T23 / S248：两局异常停止恢复

## 范围与原因

2026-11-10 用户要求排查两个异常停止。T23 仍 33/36，余 248 收口、249、250；T27 仍 5/6，P0–P6 仍 3/7。此次不增加完成数。

- **Daybreak r210 / R3 Assault**：恢复驱动加载旧 `dist`。房间为 `agent_agent_live_evidence`，旧网页没有显示驱动所需的 `agent-agent-match-control`。已有 `dist-product` 修复了这个模式判断，故直接用已验证构建续跑，不再修改/重建网页。原房已实际超过 r210。
- **R1DS r270 / R3 Combat**：防守方 player2 已 Pass，却仍负责对手攻击的伤亡移除。Native melee 能列出这一强制结算，但总分发器先经过 `activeSide` 的未 Pass 条件，导致产品 LegalSpace 和 Planner 候选都为空。三轮 `PLANNER_CANDIDATE_NOT_CURRENT:missing` 是工程输入缺候选，不是策略选择能力问题，也不是网络失败。

## 责任与改动

唯一生产改动在 `packages/product-composition/official-current-product-match-runtime-v1.mjs` 的 `enumerate`：与现有 ranged casualty 分支一致，将明确 schema/stage 的 melee defender casualty 先交回 Native，再判断是否能开始普通激活。

| 边界 | 所有者/本次处理 |
| --- | --- |
| 已掷骰、当前伤亡域、应操作席位 | 原 r270 Native pending，原样保留 |
| 是否允许该席位选择伤亡 | melee Native，仍校验防守方身份 |
| 房间/AI/UI 可见候选 | 同一总分发器；只修被 Pass 错误过滤的分支 |
| 选择移除哪些模型及理由 | 模型/玩家；工程验证中的选项仅用于隔离房间，不代选真实对局 |
| Preview、Confirm、Apply、Replay | 共用产品 Room 和 Native，不建立备用规则 |
| 已失败模型请求与费用 | 保留；新候选空间产生新的当前决策身份，不清旧次数 |

原普通攻击/移动的 Pass 限制不变。此项修正已声明规则的实现，不刷新冻结资料、修改规则合同版本或重掷骰。若新证据显示越权或普通激活被放行，停止此路径并回退本分支；不回滚已完成的其他对局动作。

## 唯一聚焦验证

`scripts/verify-slice248-passed-defender-r270-v1.mjs` 只读原房，使用实际 r270 局面建立隔离产品房。Provider 调用 0，原房写入 0，工程记录不作实战训练数据。

证据目录：`build/systematic-repair-20261110/`。

- `r270-red.json`：改前在产品 LegalSpace 复现 `PASSED_DEFENDER_CASUALTY_DOMAIN_MISSING`，候选域 0。
- `r270-green.json`：改后候选展示与席位权限通过；后续 Apply 因本次夹具漏传 `expectedStateRevision` 被拒绝，不计为第二个生产缺陷。原失败保留。
- `r270-product-result.json`：补正夹具后完整通过 Room→Planner 空间→防守方选择→Preview→Confirm→Apply→回放及新 Room 实例读取。隔离选择移除 `player2-raptor-model-1`，交回 player1；Passed 保留、骰子不变、原房字节不变。该选项不是代真实模型作出的决定。
- `ds-r270-choice.private.json`、`ds-r270-state.json`：定点失败输入；不用于报告展示密钥或隐藏推理。

复用既有 `dist-product` 页面验收证据。本项不重跑地形、写表、其他 Slice 门禁；不声称整个产品或策略已验收。另一次 Node REPL 内诊断受不同执行上下文对象原型影响而出现假 stale；正常 Node 进程中的同原件 Native instantiate/apply 成功，未据该假象修改产品的域比较。

## 恢复执行

R1DS 于 2026-11-10 01:37（北京时间）从原 r270 恢复，supervisor 48640、driver 48645。新动作空间有真实伤亡候选，旧空候选请求、三轮失败、账单均保留；没有清计数或重建原房。

01:43 已真实完成 r271：player2 的 Raptor 防守伤亡选择，`replayMatchesCurrent=true`。动作沿用 Native 的 `fight` 类型，并非允许已 Pass 单位重新主动攻击。新增 2 次模型调用，累计估算 ¥127.232869 → ¥127.579654（新增 ¥0.346785）。截图：

[真实 r271 棋盘](../build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-ds/screenshots/1690-r271-player2-fight-complete-board-applied.png)。

Daybreak 从原 r210 已实际推进至 R4 Movement/r226。其它运行局在已完成 Apply、两席都无当前在途决定的边界加载同一分发修复：达拉姆 r412、known r347、Daybreak r226。操作记录 `actual-resume.json`、`same-code-rollout.json`；最终实时进度以四组 `run-status.json` 为准。

`harnessLoopUsed: true`。受影响工具为 Native LegalSpace、玩家空间观察、Preview/Apply/Replay；不改 Skill、模型策略 prompt 或房间长期计划。隔离证据 `trainingTruth: false`，真实决策理由继续由原生产链保存。

最终加载状态（01:47）：四局均已启动同版原房驱动。DS 已至 r273，达拉姆 r414，known r348。Daybreak 在 r226 边界退出超过90秒；确认旧进程全部自然退出后才启动新驱动 58330，未强杀或双写。最后一次加载后的 r227 尚未观察，不冒称该后继已完成；原 r210 停点此前已明确越过。
