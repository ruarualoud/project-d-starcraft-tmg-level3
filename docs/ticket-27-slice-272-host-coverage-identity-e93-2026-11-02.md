# E93：唯一覆盖审核项由Host绑定身份

T27/S272 P1/P5。D真实请求49756b7d（scoped_coverage_form_v1）只有question_coverage一项，Schema仍要求自由文本checkId。模型808a64de写为领域名combat_and_losses；已返回的必要事实与作者选择均有具体内容，却因编号不一致被review_obligation_coverage拒绝。此缺口不涉及原件数值计算。

## 生产合同

- 仅作用于既有scoped inquiry、唯一question_coverage义务的覆盖表单。工程从实际请求分配唯一身份，模型仅填写判定、理由、每个已分配问题的分类和来源。
- 新Provider Schema不再要求checkId；Host在内部模型结果绑定唯一标识。旧已付费回复在同一明确单项分配下可采用同一绑定，不改原件。
- 多项、空项、其他角色/义务不猜映射。所有内容、问题覆盖、引用已读和必要事实/作者决定检查照常执行；不修改needs_evidence为通过。
- 不为内部编号再调用模型。复用808a64de经正常产品revalidateRoleReply，原调用/费用/军表/Plan保留。

## 定点验收

真实保存请求复现Schema要求模型填内部编号；新表单Schema及旧回复投影验证、非单项拒绝、判定与全部原问题逐字段不变。随后同Product保存回复重验、保存冷恢复；必要事实与作者决定仍阻止发布。0Provider/Native/原D写，工程通过后才对原D应用。

## 工程验证结果

- pSbf0Z：保存真实请求复现checkId自由文本合同，RED。
- okABfU：唯一一次GREEN，identity／new-wire／product／cold四步均通过。新表单经真实Product请求组装后注入一次不含checkId的回复，被Host绑定；原808a64de复验也通过。原needs_evidence、两条原问题及分类逐字段保持，requiredData=1、requiredDecisions=1、acceptance=false。
- 0真实Provider、0Native、0原D写；原工作流逐字节核对不变，测试注入明确offline_injection。已过不重跑。生产改动2文件：source-review-presentation与workflow-read-role；没有combat_and_losses特判。

## 原D实际结果与剩余工作

无模型控制器85740经revalidateRoleReply与具名advance复用原808a64de，实际e55279d605962f610079b9ae64262a1079309e83388072a1f03bfaab72323ac7=evidence_ready。只把checkId从combat_and_losses绑定question_coverage，verdictChanged=false、questionCoverageApproved=false；原needs_evidence不变，requiredData=1、requiredDecisions=1。r24/event7362、draft534b13ba不变，acceptance=false。该控制器已close，原调用/旧费用完整，未新买模型回复。

后继source-revision由产品排入ready；必须保留未测伤亡后的占点/移动/武器/Supply问题，并将是否采用定量比较交给战略作者。不要重复满编基线，不把损耗分配或累计损失上限伪装成既成事实。plan_continuity也尚未完成。C E90余项仍待此前已发出的定点补验答复；A/B只读、旧B暂停。

E91–E93这段共12次真实Flash，1,628,868输入＋11,745输出＝1,640,613units；E92/E93原paid重验均0新增模型调用。来源后继6次正常读/审占569,201units；不能把它们都记成格式纠错。人民币保持原账，不在此虚构换算。

本轮生产修改5文件：pregame-scene-laboratory-v1（共用阶段参数约束）、roster-workflow-laboratory-v1（旧失败的类型化诊断）、roster-native-fact-claims-v1（根回执地址）、roster-source-review-presentation-v1（无编号表单）、roster-workflow-read-role-v1（Host绑定唯一身份）。三个具体bug均先复现，再只验关联产品交接及冷恢复；无全量重跑、安装、清理、提交或子代理。正式产物仍2/7；T27 5/6、T23 33/36、相关余4片、新局0/12。
