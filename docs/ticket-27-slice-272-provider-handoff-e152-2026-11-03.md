# E152：同一逻辑请求的显式 Provider 交接

归属 T27/S272 P5。D r30 的 DeepSeek 503 请求仍暂停；用户已授权暂用 Kimi Code/K3。E150/E151 工程证据不重跑。本项不选择军表、不改 Plan、不扩 Teach。

## 已确认缺口
共享 Provider boundary 已有 retry，它调用 factory.createForRun({retryDispatch})。Kimi 适配器未消费此参数，直接替换工厂会把新线缆请求当普通首答，缺旧失败身份与明确目标记录；不是缺少顶层 retry 方法。

## producer / consumer
1. 产品恢复命令：在原 retry_provider_dispatch 增加可选 providerHandoff（目标 providerKind/modelVersion），仍使用同一旧失败资格、一次授权、未知费用和 pending 身份规则。
2. Core：持久保存交接目标、原 dispatch / pending / failure / counters；不改 requestRef，不清历史。
3. Provider boundary：交接目标必须与工厂声明相符；只有声明支持显式交接的适配器可接收。
4. Kimi Code：核对原 session/context/round/output 合同、明确授权与目标。仍使用同一逻辑 request；新请求记录实际 K3 body hash，并链接旧 request/body hash/费用。不能宣称网络字节相同。
5. 同一产品角色执行器：按原输出合同消费回复、读取证据；不改变作者职责或自动批准。

新适配器失效仍保留新 dispatch 和未知费用，不自动重复交接；目标错误在发送前拒绝。原同 Provider 重试保持不变。

## 本次单步门
- RED：原 D 请求的隔离副本，经同 Product run 授权交接后丢失目标。
- GREEN 仅一次：目标持久化/旧输入与账保留；错误目标拒绝；实际 Kimi Adapter + 假 ACP 外部进程产生一条明确注入的 read 回复，由同 Product 消费；冷恢复保留结果且原 D 字节不变。
- 假 ACP 无模型/网络/Native，使用原 Builder 来源。不把注入的选择当真实策略。通过后才真实 K3 单步恢复原作者，再由 E150 共享阶段调度比较。

## 同产品复现揭示的确定性调度缺口

MkdPTn 已过交接目标/旧账保留；随后未发模型，停在父级反复失效。E151 让下一组件审核进入 round2；复用选择器只评估新 round2，Core 却把缺席于结果集合的旧 round1 子审全部当依赖失效，清掉已完成父级，作者又等父级。不是模型错误，也不是 K3 回执问题。

修复：两个产品调用点同时传 consideredWorkIds；Core 只撤回确实已重新评估且不再可复用的工作。未纳入本轮评估不代表失败。新 round2 覆盖门保持，不让旧审替代升级审。旧假设/结果/费用保留。余项从 MkdPTn 续验，不重跑首门。

## 工程结果：3/3

- rGuG4r：真实 RED，恢复命令丢交接目标。
- MkdPTn：首门通过；暴露审核范围失效问题后，只续剩余两门，实际 Kimi Adapter＋无网络 ACP 回复被同 Product 接收；父级先完成零模型汇合，随后原作者读 Academy 原件；冷恢复保留全部结果与旧未知费用。原 D 字节相同。
- 0 次真实 Provider、0 次 Native、1 条明确注入 ACP 回复。前一失败保留在 previousFailures，已通过门不重跑。E150/E151 不重跑。
- 生产改动：Core 持久交接目标及审核评估集合；两个 Workspace 调用点传同一 consideredWorkIds；Provider boundary 核对显式目标；Kimi Adapter 关联原请求并补 Host 会话/轮次身份。
- 这不证明 K3 战略判断、候选优劣或 D 最终通过。下一一次真实同请求恢复仍由现有产品接收。

## 真实结果

原 D 同作者逻辑请求已经 Kimi Code CLI 2.0.2/K3 完整返回并由产品接受：公开 JSON Schema 通过，Host sessionId/roundIndex/contextHash 一致，旧 DS 503 与未知费保留。Provider 267526ms，input 290712/output 8138/total 298850 units；CodePlan 金额未报告，不能估作零。请求/公开回复/回执见 slice272-k3-product-e152-aPTRHW/kimi，产品原始 replyRef 18354a4ea9ffbb4514287cc6cbee22b4c57c497a298b6b3fd43373f76b5cedb7。

模型拟保留军表、扩展36升级用途说明；未进行 Marine/Marauder替换Goliath比较。出现“预算已用满所以裸单位替代不能买另一模型、结构已final”的公开理由，此推断不能作合法性或比较结论，后续须交原作者/比较流程校正，不由Host改文。

产品现为 evidence_reads_pending_recheck：自动取回8份它引用但尚未完整送达的原件，需要正常来源确认；r30军表与Plan尚未提交更新，原pending已正常清除，旧账未清。21288/21378均退出，无在途；下一同作者正常source return，不再retry旧503、不重买旧回复。

## 正常来源确认的控制脚本缺口（如实记录）

E152主工程3/3与首真实K3恢复完成；首答267526ms/298850units，产品保存reply18354a4e，自动读取8份新引用，未改r30军表/Plan。正常来源确认由29434启动，但我在onRequest比较了旧作者指令与当前source-confirmation指令，ERR_ASSERTION在Provider前停；29434/29495均已退出，只有preflight事件，无dispatch/receipt/新增模型费用。新pending32b1c729/df8e8157保留，calls仍2；不得伪造Provider回执或直接清pending。脚本已改为到deliberate时按actual request共享投影惰性创建K3，尚未验证该正常续行入口。下一只做此发送前失败的明确恢复证据与同产品单步/冷恢复，再续当前作者；E150/E151/E152已过门不重跑，旧DS503/未知账与首付费回复不重发。公开首答仍用“2000已满/结构final”排除替代，不是有效策略比较；后续比较必须查真实替代候选。原B暂停、A–C只读，正式3/7，T27 5/6，T23 33/36，余4片、新局0/12，长期目标active。

本轮修改文件：roster-decision-workflow-v1.mjs、roster-decision-workspace-run-v1.mjs、roster-workflow-provider-boundary-v1.mjs、kimi-code-shadow-deliberation-v1.mjs；另有定点复现/ACP夹具、单步控制脚本、本文及工作记录。未提交、未安装、未刷新数据、未启动对局。历史未提交改动没有覆盖。
