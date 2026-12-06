# T23 / S249：原 SkillOpt 适配工程进展

本报告只汇总原方法调度与产品接线。未调用真实复盘模型、未发布候选 Skill；不把工程注入结果当作策略提升。

## 使用的原实现

[microsoft/SkillOpt](https://github.com/microsoft/SkillOpt/tree/ccfdcdf7ab50456e2556200499f2bccf1e1b43b2)，固定 commit ccfdcdf7ab50456e2556200499f2bccf1e1b43b2，MIT。55 个原文件按 Git blob SHA1 和 SHA256 核对，见 learning-flow-review-2026-11-10/original-sources/SkillOpt/CORE-SOURCE.json。原 Trainer、EnvAdapter、反思/聚合/排序/编辑/选择/慢更新代码未改；未安装依赖。

适配器用标准库 Python 执行原 Trainer，通过 Host 调用已有产品 Rules 和 Provider。没有另造规则器或让模型修改 Rules。

## 已取得的证明

|边界|结果与证据|能说明什么|
|---|---|---|
|原 Trainer 两个 epoch|skillopt-original-engineering-v1/result.json：4 项通过；4 个 step，1 接受、3 拒绝；analyst/merge/ranking/slow_update 都实际可达|原控制流完整执行，拒绝意见实际进入后续反思；rollout 指标和回复均注入，不说明战术质量|
|原策略文档→产品决策→Native|skillopt-product-handoff-v1/result.json：4 项通过；2 次实际隔离 Native|基线和修改文本均进入产品策略快照，指标来自 Native；决策注入为合法 Pass|
|外部结果已存、Host 未收|skillopt-external-recovery-v1/red.json、green.json|修前停在未知结果；修后通过执行身份恢复已存结果，推进下一个操作边界，无重复 Native/付费|
|进程意外退出|skillopt-owner-recovery-v1/red.json、green.json：3 项通过|修前残留文件导致 EEXIST；修后无主路径可恢复，活跃进程互斥，杀死持锁进程后可冷读|
|原提示→正式 Provider 网关|skillopt-provider-handoff-v1/result.json：4 项通过|原 system/user 文本完整送达，16384 输出额度保持，1100/100 注入 token 回执正确映射，保存答冷取回不重新发送|
|Native 终局胜负口径|skillopt-product-handoff-v1/terminal-contract.json|只接受 Native terminalOutcome.winner；短窗口或缺失 winner 不能冒充整局胜负；此项使用注入结果合同|
|完整原 Trainer＋两产品端|skillopt-integrated-engineering-v1/result.json|3 项一次通过，完整原 Trainer 经正式 Provider 网关注入、同产品 Native、候选策略再执行和冷读，3 次隔离原生动作/1 次外部注入答，0 真实模型。候选硬指标仍0，原算法拒绝并保留基线|

证据目录均在工作树 build/ticket-23-slice-249-*。已通过项没有重复执行；局部故障修正只续验未过边界。

## 实际修复与方法差异

1. 原 Trainer 用量汇总需要 total_tokens；桥接最初只填输入/输出，已修复。所有原操作已保存，仅冷重建汇总，无新外部调用。
2. 产品绑定记录必须包含 schemaVersion/updatedAt；首次产品试验在动作前暴露，已统一补齐。
3. Host 看到在途记录时原先没有问执行端取回结果；新增 recover 回交，使用原执行身份，未完成的原生操作沿原断点继续。没有完整模型答时仍是未知，绝不伪造或重复收费。
4. 文件存在不等于进程仍在。改用 fcntl 系统锁，跟随进程/管道释放；不删除历史请求或改变计数。当前实现用于 macOS/Linux。
5. 现有网关的命名频道外壳是明确的传输适配。保留原提示全文，Host 取出原版 JSON 交回原解析器；不能称 HTTP 消息字节与原 SDK 一致。原版 16384 输出使用独立研究 Profile，原两局的 Profile 不变。
6. 初版显式 analyst_workers=1；尚未验证并行分析完成次序对冷恢复的影响，因此不宣称支持原版并行恢复。编辑幅度、拒绝缓冲、慢更新仍由原算法决定；原算法接受候选不等于 Project D 已发布或证明提升，最终晋升走独立评价。
7. 原调用 retries 参数保留在记录中，网络重发由现有持久 Provider 控制；不会在失败后偷偷重置费用、换模型或补造模型答。

## 尚未交付

F3 工程组合验收已完成，157.5 秒；原 Trainer 决策与动作均使用明确注入，不是自主策略提升试验。正式 Web/CLI 四路统一消费属 F6，真实自主学习、完整场景矩阵和效果对照属 F7。F4 Memento2 数值检索、F5 VISTA 策略钩子尚未完成。四路完整验收仍 0/4；T23 仍 33/36（248、249、250）。
