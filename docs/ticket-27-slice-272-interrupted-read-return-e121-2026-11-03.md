# E121：中断的只读查询交回方法角色

T27/S272 P3/P5。D旧查询在目标表达缺口已修后仍耗时；原CLI的stdin随观察器退出丢失，只能等待，冷恢复仅支持重复原查询。不能把不完整读取当Native结论，也不应因恢复只剩重试而继续旧输入。

新增产品控制动作只适用于已停止执行者、已拿到真实writer lease并由冷恢复标记DISPATCH_OUTCOME_UNKNOWN的有界时序只读查询。核对exact work/input/request/dispatch，不接受Native写动作或模型请求。永久保留原pending/失败/次数/旧参数；产生明确administrative interruption控制原件，不产生Native回执、不宣称不可达、无自动重发。沿既有工具回交通道交方法角色，当前工具能力随原问题送达。方法/作者才可选择新参数或延期该必要前提。

四门：真实中断快照在同Product写锁下回交/非法身份拒绝；正常sync生成正确方法任务；冷恢复幂等且原查询不复发；实际方法prompt捕获含原未解和新目标合同。工程注入不修改原D。通过前不停止原查询、不调模型。若原查询先自然结束，则直接消费实际结果，不适用此操作。

## 工程结果与实际 D 边界

- iHWVL0：原产品中断快照 RED，缺少不重复旧查询的回交接口。
- o9xMNy：原请求/次数/草案保留与身份拒绝门通过；夹具未公开 queryJointTemporal，未能覆盖当前工具接口。
- RZQZhH：补齐夹具后，正常 sync 方法交接和冷恢复幂等通过。最后断言错误地要求首个目录 prompt 内联完整接口，未通过不等于产品漏传。
- tCLx1m：只从 RZQZhH 保存断点续最后一门。离线注入一次读取 evidence2228 /operations/0，真实产品完成读取；下一方法请求确实含 preferredAnchorTarget，保留原问题未回答。前三门不重跑。0真实Provider、0Native、0原D写；四门合计通过。

实际 D 原 PID43713 在 2026-11-02T17:12:54.913Z 自然 closed，未调用本次中断回交，也未杀进程。真实结果 f831bfa664a57a01c4cd08a66abb9b331855adf1b6cbed2c43512ca7af483b4d：2000状态/1999转换/0失败、31未探索frontier、184次控制检查，0联合见证；在有限样本中仅出现点1控制或无控制。状态 unknown/bounded_search_no_witness，不是不可达证明。派发14:48:33Z至工具边界17:12:21Z约143.8分钟。

下一继续既有已生成的方法任务，不使用 return-read 或 recover-reads。新启动控制器加载 E119 目标引用及 E120只读所有权修复；策略参数仍由真实方法角色决定，旧结果/军表/Plan/费用保持。E121作为已通过的恢复能力，不冒充本次真实收敛或提速证据。

当前实际后继完整 ID（与隔离门使用的角色一致）：
```text
capability-update:r26:bounded-joint-temporal:decision:investigation:method:1a0b15264cfbc328:strategy-frontier:investigation:strategy-frontier:investigation:contract-revision:3ee1f2bd097f8b3c:investigation:order0:joint-temporal:input-repair:order0:joint-temporal-corrected:native-scope:1.0.4:input-repair:order0:joint-temporal-larger-budget:input-repair
```

实际续步：82853同原D已加载新码，17:18:23Z仅发送一次上述方法advance，日志build/e121-d-method-live.log；没有调用中断回交/重复旧查询，也没有派发新Native。须先观察这次回复，不重复advance。
