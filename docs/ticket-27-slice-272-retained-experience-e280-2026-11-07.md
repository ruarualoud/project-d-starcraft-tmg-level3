# E280：已审核保留决定的只读经验入口

T27/S272，P4/P6。具体缺口：旧D/K3真实工作流已保存 reviewed_optional_comparison_closure，公开选择保留Goliath、条件及未测项均持久存在；现有经验查询只有观察、已证结论和延期假设，漏掉这类保留决定。不能因此把它升级为已证结论。原工作流只读，本项不恢复旧生产。

## 接口与所有权

- 来源：核心 close_optional_comparison 已保存的 goal.comparisonClosure.reportRef、作者结果、闭合审核、原引用。检索不重新审核或执行实验。
- 新共享读取器：roster-conditional-experience-reader-v1.mjs。原观察/结论/延期结果原样保留，增加 retainedDecisions；独立类型 reviewed_retention_decision，conclusion=null、advisorySkillEligible=false、trainingTruth=false，保留 conditions/unverifiedClaims/reopenWhen 与工作流内引用地址。
- Host校验持久闭合记录的goal/作者/审核身份，不由模型补ID。依赖匹配只表示旧上下文一致，不代表场景适用或动作批准。原件缺失/不一致显式报错，不伪造理由或成功回执。
- 消费端：Run.conditionalExperiences与正式HTTP→Journey共享读取器；产品组合根提供只读store端口，GET不创建Run、不恢复Native场景、不调用Provider或调度。无端口的既有注入消费者沿用原Run接口。
- 初始无实验的保留、跨工作流检索、Skill晋级与在线Agent消费仍属后续边界；不声称本项已完成整条P4。

## 最少充分验收

用真实已闭合原件复现经验查询漏返回；一次修改后验证真实Product HTTP读取→同源保留决定→冷读、查询过滤、原件字节不变、Provider/Native零调用。对破损闭合身份及依赖变化分别检查拒绝/显式标记，不重跑旧v915门、不启动对局或真实模型。

本轮实现与定点验证已完成，目录 build/slice272-retained-experience-e280-p7wO7F。

## 已完成的实现与验证

- RED：真实D/K3已保存闭合决定，旧经验集合返回144观察、0已审结论且没有该保留决定，断言复现。
- 一次GREEN：真实 Product Module → HTTP → Journey → 文件存储 → 共享读取器，返回原公开决定、条件、未测项与引用；查询筛选正确，没有写入/晋级路由。
- 同次异常边界：更换地图仅标记依赖不匹配；篡改闭合审核身份被拒绝。
- 同次冷读取：返回内容一致；原源文件和隔离副本均逐字节不变；createForRun未被调用，无Provider或原生动作。
- 夹具为真实旧D/K3状态的隔离副本和原件只读链接；只为HTTP登记改用了真实产品metadata的测试工作流ID，未伪造原生测量或审批。不是恢复旧运行，也不是当前对局已消费这条经验。

证据：[slice272-retained-experience-e280-p7wO7F/green.json](../build/slice272-retained-experience-e280-p7wO7F/green.json)、[产品实际返回](../build/slice272-retained-experience-e280-p7wO7F/retained-decision.json)、[消费入口对应表](../build/slice272-retained-experience-e280-p7wO7F/consumer-map.json)、[源码范围](../build/slice272-retained-experience-e280-p7wO7F/source-manifest.json)。无重跑旧门，无新增模型角色、事实审核、搜索或计划变更。

## Diff范围与剩余工作

1. 新共享读取器：合并既有三类经验，加独立retainedDecisions，不把作者理由当已证事实。
2. Run读取方法改用共享读取器；首次/编辑/纠错/恢复不新增写路径。
3. Journey可接只读端口，缺省保留原Run接口兼容。
4. 正式产品组合根提供store只读端口，GET不再初始化实验Run。

本项证明同工作流保留决定可检索。跨工作流索引、初始无研究闭合的保留、适用性/held-out及线上Agent检索仍待；不会凭本项给P4或P6整体勾选。已有对局进程不依赖此读取改动，无须为它重启。T27 5/6，P0–P6 3/7，余Slice272/248/249/250。
