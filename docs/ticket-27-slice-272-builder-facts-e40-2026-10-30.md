# E40：Builder数值事实的共享投影

T27/S272，P2/P4/P5。具体缺陷来自C：完整Medic成本被110基础费用混淆，方法与审核同时把32→29描述成减少4。当前：共享数值投影与三角色产品请求/冷读取工程门已通过；真实语义修订、局部输入精简及C准出仍未完成。

生产者是既有官方Builder审计：预算unitRows、upgradeRows及summary。共享投影按具名源字段提供基础费用、升级费用和两者总额，返回来源地址；两份同规则、同规模、同侧及同预算的已读审计按`after − before`计算差值，不重跑规则，不把数值比较认定为战略优劣。缺少完整数量字段时保留null/不可计算，不默认0。

消费者统一为角色读取层：作者、事实方法和来源审核。只处理它实际已读/明确输入的注册审计，先解析旧视图到原件；不会因生成投影授予整份原件已读资格。基线限定为当前军表身份，备选保持原候选身份。不同规则/规模的数字不拼接，原结果和费用不修改。

本项只关闭工程展示与差值传递缺口，不承诺消除任意自然语言错误，不通过关键词扫描整段英文改判。当前错误原文保留，待同产品交接验证后交原有局部来源修订流程；模型supported不是确定性计算。

验收：实际C原件复现请求缺少统一费用/差值；修后捕获同Product作者、方法及审核请求，三者收到一致220及−3。缺字段/不同规则/不同规模反例不产生有效差值，冷恢复保留相同事实和原稿，0真实Provider/Native/原生产写。已过门不重跑。

## 已修改与已验收

- `roster-builder-candidate-facts-v1.mjs`：共享解析正式Builder审计、builder_audit与candidate_context原件；逐单位提供基础、升级、完整费用及源地址。比较只接受同规则数据、同规模/侧/预算的不同已审计候选，逐项`after − before`。旧候选摘要增加完整费用，保留原字段。
- `roster-workflow-read-context-v1.mjs`：从已读/已赋予的注册原件解析旧视图，收集同一数值投影，限定当前军表为比较基线，不覆盖原始数据或读取资格。
- `roster-workflow-read-role-v1.mjs`：所有读角色使用同一个`builder_audit_numeric_facts`节点，明确数据不选择策略、不证明未来结果。
- 具体脚本`debug-slice272-builder-facts-e40.mjs`。首次WLeNIE为夹具缺已保存场景身份恢复接口，未进入目标断言；仅修夹具。Lktjnt真实Product RED命中缺共享数值节点；源修后一次ULh6rf GREEN。共三次命令，已过不重跑。
- [最终工程结果](../build/slice272-builder-facts-e40-ULh6rf/result.json)：作者、方法、审核实际请求都收到Medic110基础＋110升级＝220；32→29＝−3，Supply−1、升级数−3、矿耗−220。缺升级列表保留总价null；不同规则/规模拒绝比较，缺总数差值null；原付费调用/源回执/Plan及冷读取保持。
- 三角色实际投影：[作者](../build/slice272-builder-facts-e40-ULh6rf/author-facts.json)、[方法](../build/slice272-builder-facts-e40-ULh6rf/method-facts.json)、[审核](../build/slice272-builder-facts-e40-ULh6rf/review-facts.json)。0真实Provider、0Native、0原生产写。

## 后继与边界

这不是自然语言数值断言的全自动验证器，也不是对原错误supported的改判。三角色请求送达已证，但模型是否采用正确事实需后续真实产品流程证明。当前新增事实表约40KiB/请求，尚未替换旧输入冗余，不能称为性能优化完成。

下一继续P2局部输入：C实际当前工具能力包含47项和完整nativeInterventions，另有tools及多个证据目录；读取地址已有但正文重复。基于精确来源和角色义务整理，保留当前完整Plan与可用工具能力，不用任意长度裁剪。该项受影响产品门通过后再发真实请求。C保持r15/e4802、旧控制器已发close，正式2/7、T27 5/6、相关余4片。

harnessLoopUsed=true；targetGames=StarCraft；promptPackRoutes=roster_scoped_workflow_v1；harnessToolsCalled=离线同Product Run；uiTraceEvidence=本项不涉及UI；agentDecisionEvidence=原C110/220与32→29真实反例；memoryTraceEvidence=原工作流不变；trainingTraceCandidates=无；rollbackOrDemotionRules=来源/缺字段/跨版本或三角色交接不符则不续产；userVisibleChecks=三份事实表一致，尚无新正式Plan。
