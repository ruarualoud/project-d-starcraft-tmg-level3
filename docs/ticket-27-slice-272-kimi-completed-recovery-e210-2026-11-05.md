# T27/S272 P5：完整无效回复的分类与实际恢复

## 交付范围

本项修复 K3 完整公开回复无法解析却停成网络未知，以及保存回复回交后缺少调度所需的 continuation result。沿新 P0–P6 产品恢复路径，不启动旧调查或对局，不批准军表/Plan，不清空计数、旧失败或费用。

原件为 C/K3 `final-review:r24:component_choices:check:0`，`kimi-call-JAHiLb/session/turn-01`。原请求 d2b2f219、context 53ee9179。终态 completed/end_turn，公开正文298字符，71591输入＋797输出＝72388 units 已知；没有有效JSON。不是网络未返回，也不是可以从正文推断审核通过。

## 原因和改动

| 责任端 | 原问题 | 本次行为 |
|---|---|---|
| kimi-code-shadow-deliberation-v1 / decodeKimiCodeJsonReplyV1 | JSON.parse异常成为通用Kimi中断，没有failedOutputRecord | 生成已有失败输出合同；保留原公开正文、原请求身份、Schema和用量；统一边界返回completed_invalid |
| 同适配器 / readKimiCodeSavedCompletedFailureV1 | 原错误调用已经落盘，重发会重复请求 | 只读明确选定的原调用；核对请求、终态、公开正文、已知用量和原解析错误，交现有产品恢复方法。未知用量、不同请求或失败终态不伪装成完整回复 |
| roster-decision-workflow-v1 / reconcile_provider_reply | 接收旧回复后仅设置needs_model_choice，遗漏resultRef；graph.canContinue因此不允许继续 | 保存标准的needs_local_correction解释型continuation结果；原错误与计数保留。精确同一已接收回复可幂等补该结果，不重复消费 |
| roster-decision-workspace-run-v1 / reconcileProviderFailure | 只从pending取context，无法完成已经消费但未交接的恢复 | 精确已reconciled且仍对应当前correction的原调用可提供context；不同回复仍拒绝 |

未修改审核判断、策略评分、规则算法、军表或Plan内容。没有新增模型角色或另建恢复状态机。Adapter使用原`roster-workflow-provider-boundary-v1`；下一角色仍由正式Product/Run调度。

## 工程过程与证据

证据目录：[E210](../build/slice272-kimi-completed-output-e210-adirH0/)。

1. `red.json`：保存298字符公开原文经离线ACP送入实际K3 Adapter，重现SyntaxError、shadow_failed、没有failedOutputRecord。离线协议不调用K3，不是新模型回复。
2. `green.json`：同Adapter→同Provider boundary已返回completed_invalid、output=null；完整原文/身份/用量不变，没有被当成有效决策或网络重试。
3. `product.json`初次运行：原停点隔离副本经正式Product接收旧回复成功，但下一请求变成check:4。追踪发现check:0没有continuation result，不能继续。这是产品恢复缺口，不是更改测试预期即可通过。
4. 修复共同恢复命令，从保存的消费断点仅续余项；不重跑前两项。实际check:0下一请求带原错误公开正文和格式诊断，停止在Provider之前。冷恢复保持同一纠错、调用、费用和Plan，原C/K3逐字节不变。最终5项通过，首次失败保留。
5. `original-consumed.json`：通过相同Product恢复方法接回原C/K3。原Plan仍r24，原72388 units记入已完成失败调用，resultRef=52046c8d；原错误保留，冷恢复通过，新增模型/Native调用均0。

仅上述具体缺口进行了验证。已过E209与其他旧门未重跑。脚本是产品客户端，未改原生规则、伪造事实回执或把注入审核当真实产物。新增的离线测试仅复现本次已知错误。

## 续行决定与未完成边界

- C/DS：E209已证明参数、三入口选择、实际工具后继与冷恢复；原r26由产品重验保存答，不重放成功前缀。
- C/K3：E210已证明适配器分类、旧答消费、实际原角色纠错请求与冷恢复；下一真实调用只修本角色回复。
- D/DS：原r31已完成的火力计算不重算，继续现有事实摘要。
- D/K3：原r32继续既有来源修订；不凭来源审核替作者批准Plan。

四支从原目录用同一工作树代码续行，见[运行清单](../build/e210-live-current.json)。进程启动不是模型收敛或Plan准出；真实后继结果单独记录。原B r23/event12227、A2/B2、所有新局不动。

正式完成度仍P0–P6 3/7、T27 5/6、T23 33/36，余Slice272/248/249/250，新局0/12。仅工程恢复已完成，完整生成/策略优越/正式报告未完成。

## 首次真实后继观察

见build/e210-live-observation.json。原C/K3的新调用kimi-call-bSLdEq/session对应check:0，新context为0c7e5a8f；实际promptNodes[14].failedProviderText完整交付原298字符正文。并行check:4是另一独立审核，不与原失败调用混淆。原C/DS旧方法已从needs_repair经产品重验成为evidence_ready，生成order-repair0。四个新句柄当前未退出，无新增失败记录；模型最终回复及Plan准出待。
