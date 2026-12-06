# E7：历史调用说明与执行前参数回交

归属 Ticket27 / Slice272，P2/P3/P5；不是新 Slice。按工程先行要求，只修本次真实 C 的两个接缝。B/C/D 已安全排空：B r8/event6839、C r14/event4245、D r18/event3559，pending 均为 0。原费用/失败/计数保留。

## 实际问题与数据流

1. C 的保存 inspect `8788f4fe…`仍含旧 `firstRoundInitialization.request` 字符串。新工具定义已有 v2，但角色从旧原件复制 `branchIdRef:''`；同时把完整状态绑定到 `/base`。事实原件正确不等于其嵌入的旧调用格式仍有效。
2. `resolveBoundArguments` 中的状态引用校验在执行器错误回交之外抛出，core 将错误记成 `unknown/needs_repair`。实际没有进入 Native，也没有 operation checkpoint。后面的同类校验虽然已有 catch，不能覆盖前面这条路径。

| 输入/生产者 | 唯一消费者 | 本次修正 | 边界 |
|---|---|---|---|
| 历史 inspect 的已交付读值＋当前 executor capabilityContract | 同一个角色请求装配器 | 旁列当前同名调用合同，明确旧 request 仅解释历史 | 原读值/原件不覆盖；不添加测量、不选择策略、不改变权限 |
| 完整来源绑定＋源头状态引用校验 | 正式实验执行器 | 执行前失败保存精确已绑定参数、诊断及 not_dispatched，回 needs_model_choice | 不删除无效字段凑成功，不换场景，不进 Native |
| 旧 unknown 停点＋其实际保存 assignment | 既有 reconcile_unissued_bound_inputs | 仅在无 operationState、无结果、同源校验再次明确拒绝时转相同 typed 结果 | 保留旧失败/attempt；已发出、待收结果或任意其它 unknown 不符合条件 |
| typed 结果 | 正式失败证据发布→参数修复任务→冷恢复 | 原问题、原工作单、完整来源与失败可读 | 不清计数，不把参数修复当路线成功或 Plan 批准 |

没有新增另一套模型编排/实验链路。`current_saved_source_invocation_contracts`只在实际已交付旧能力说明与当前版本不同时附加；pending 请求和旧付费回复重验不被改写。角色仍须选择真实 successor 菜单，不得自造 Native actionKey。

## 单步证据

- `state-input-e7-SmaiTv`：真实角色请求缺当前能力旁注已复现；另一条夹具漏 title，尚未到达绑定门，保留失败。
- `state-input-e7-5gugnG`：只补未执行绑定门，正式 core 复现 `needs_repair`，不是期望的 `needs_model_choice`。
- `state-input-e7-h5ckI8`：修后正式 core 已保存执行前 typed 结果，正式角色请求已送达 v2 说明。尾部夹具漏了产品本来会执行的失败证据发布，且把旧说明字符串当对象断言，故原报告保留 failed。
- [nQzyUJ/result.json](../build/slice272-state-input-e7-nQzyUJ/result.json)：只从 h5ckI8 保存点补失败证据发布/冷恢复，修复任务 ready；复用[实际捕获请求](../build/slice272-state-input-e7-h5ckI8/request.json)核对新说明与原读值。**0 绑定前缀重跑、0 模型、0 Native。**
- 旧停点恢复另有具体缺陷：`z0iORi` RED，修正后 [Mvidic/result.json](../build/slice272-state-input-e7-Mvidic/result.json) GREEN。只调用实际 core 的既有恢复命令；结果与上面已保存的新执行结果完全相同，冷打开不重复迁移、attempt 不变、旧 failure 留存。

这些门使用实际 core/store/参数修复构造器/角色装配器，模型边界只捕获请求；Native 端口设为禁止执行的陷阱，不返回假规则结果。原生产 workflow 字节不变。已有 E6 原生初始化成功前缀不重跑。本门不声称模型会正确选择、更好策略、完整路线或整份 Plan 已通过。

## 修改范围及后继

5 个生产文件：`roster-workflow-state-reference-v1`、`roster-workflow-laboratory-v1`、`roster-workflow-receipt-view-v1`、`roster-workflow-read-role-v1`、`roster-decision-workflow-v1`；1 个具体故障脚本 `debug-slice272-state-input-e7.mjs`。不安装、不改冻结数据、不清理、不提交 Git。

真实恢复前的实际进展：B资源三维 supported/supported/conditional，其余域未全完；C原问题已交回有权父级，但首次初始化尚未执行；D来源分块6项及父级覆盖已通过，已回到战略决策准备边界，尚未决定改表。详 E6 报告与 CURRENT。

E6此次真实恢复新增 B4/C5/D8 份回复，逐组用量/延迟/原件索引保存在 `build/engineering-e7-safe-stop-2026-10-29.json`；旧账保留，不猜价格。下一步同版从原停点续行，由产品自动迁移 C 执行前错误；不能直接改其工作单冒充自动修复。

T27 5/6，T23 33/36，关联剩余 S272/S248/S249/S250 共4片；历史准出2/6且B质量修订仍待，新局0/12。`harnessLoopUsed=true`，`targetGames=[starcraft_tmg]`，无 Skill 晋升或训练真值。
