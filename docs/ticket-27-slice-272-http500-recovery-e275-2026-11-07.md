# E275：服务端500的原请求恢复

T27/S272 P5。真实Daelaam r3已提交；最终审核收到1个HTTP200/4字节无可用输出、3个500 internal_error。不是Teach语义失败；原回执费用unknown保留。共享分类仅允许502/503/504遗漏500，已由当前4份失败复现。

## 验收卡

- 交付：500服务失败进入与502/503/504相同的已有单次恢复，保持原请求身份、正文、历史、费用和正式外层后继；400/401/402/上下文超限不进入。
- 唯一源：secure-provider-runtime/provider-dispatch-recovery-v1.mjs；消费者：roster-workflow-provider-boundary的TransportResumeWork、Product Journey recoverProvider、core retryProviderDispatch、Secure Adapter retryDispatch均引用此分类。普通网络自动恢复政策未扩张；仅原授权一次重发。
- 验证：当前原workflow隔离副本，实际POST recover-provider→POST run→四个原请求按保存身份消费只读注入→下一请求发送前停→冷读；只替代Provider，不伪造Native或通过结论。原生产保持。新建和编辑属于正常请求、不改变；恢复/Web/CLI共享同一Product入口。
- 工程passed前不调用依赖该改动的模型；通过后原Daelaam r3继续，未改Plan/军表/工具。三场对局使用原有独立对局恢复，不受该军表分类变更影响。
- 证据目录：build/slice272-http500-recovery-e275-OEg0zi。0付费/0Native，原完成检查不重跑；不因本项增加P/片完成数。

## 工程结果与原流程续行（2026-11-07 07:30Z）

工程余项已通过：见 `build/slice272-http500-recovery-e275-OEg0zi/final-result.json`。四份原请求经实际产品恢复端口消费一次，正式外层到达后继；已保存的产品冷读、旧失败/计数/Plan/Native保留和重复恢复拒绝均有证据，0真实模型/0Native。没有重跑已过项。三次夹具问题分别是过短等待、过度要求发送全部后继、误把合法ready状态写成needs_model_choice；最后使用用户既有“明确修复后可补一次”授权，只完成保存状态上的余项。夹具修正不计产品功能。

07:20:28Z实际原r3续行，4条未知请求通过原端口恢复，未重建工作流、军表或房间。07:26:33Z自然停在blocked：新完成1份有效读取回复（155,445 units，5.721秒），8份审核未拿到可用结果，其中6份HTTP500/internal_error，2份HTTP200但正文仅4个非空白字节。没有新事实审核否决，r3仍未accepted，旧成功审核与费用保留。

同一final_fact_review合同在07:00–07:02有真实成功记录；另一个审核合同及独立对局请求也在这一时段失败。因此不能把本批失败说成某一Schema必然不可用，更不能把4字节内容猜成某个字符串。DeepSeek官方[事件7219383236287](https://status.deepseek.com/incidents/7219383236287)公告Flash/API部分中断、修复后观察中，与本地现象吻合；具体每次服务内部原因未获证明。结构化诊断保存在external-service-incident.json。

07:29:21Z设置原共享发送暂停，owner=provider-outage-7219383236287，actualQuotaExhausted=false。在途请求自然结算，之后不再发送；不清计数、不改模型/Prompt、不启动新房。恢复需先观察服务状态变化，再按原产品的分类恢复处理未完成请求；已消费读取结果与完成审核不重买。当前未安排循环付费重试。
