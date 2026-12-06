# E63：范围诊断和工具能力必须一起交给战略作者

任务：T27/S272，P4/P5。原C/D继续；A/B只读、旧B暂停，不启动对局。

## 真实缺陷

D原r23作者7ce6503a授权四队Marine在两点的联合未来到达，误把bounded_unit_temporal当联合查询。E61先返回同问题spatialScope改变，read-role因已有这一错误跳过能力校验；作者交接又只认可单个capability错误，结果进入普通格式纠错并耗尽次数。工具没有证明联合到达，旧独立八腿不重做。

## 最小合同修复

- 已经过结构校验的scope冲突仍计算同一请求实际交付的能力合同。两个诊断独立保留，不能以第一个遮住第二个。
- 现有作者交接识别这一类型；只从不可变请求/回复重建提案，核对原scope诊断，再计算同一交付能力。不改旧付费回复、不执行被拒绝查询、不批准Plan。
- 下一作者得到原问题、先前提案、两个诊断、当前完整Plan和现有选择出口。可作真实修订、另立明确局部查询、论证问题分类，或报告能力缺口；不能把单腿当联合证据。
- 使用已有一次所有权交接，保存旧纠错与费用，禁止再次通过此入口重置。

## 影响文件

两个生产文件：packages/roster-strategist/roster-workflow-author-handoff-v1.mjs、roster-workflow-read-role-v1.mjs。控制器仅暴露已有handoffStrategyAuthor，无新产品捷径。

## 工程证据

同产品零真实模型/Native/原断点写入，实际D停点作为只读输入。2vP3fG在旧代码上复现AUTHOR_HANDOFF_INVALID，未能进入作者。修复后的yVws98在执行，结果待补，不提前计通过。测试只用于本缺陷，不重跑E58–62已过门。

E63第二次yVws98：前两项实际交接/冷请求已通过，末段注入假回复误用了旧整体dataQuestions格式，被当前questionUpdates/newQuestions命令合同正确拒绝；这是测试夹具错误，不是生产结果。已仅修注入形状，并以--remaining-only补尚未通过的回复落盘/阻塞及冷恢复，不重复前两项验收。

C真实续审：计分55c32578、地图afbaa5de、连续性cc07f637均已完成；组件父ed5b0d3a持续存在，只有Engineering Bay追加合法性/取舍待解决。原方法25994fa1已提交一次具名builder_audit，尚未执行；旧Plan/2000矿145气未改。

最终工程证据：24UF8d仅余下两项通过，0真实Provider、0Native、0原生产写入，1次明确工程假回复；正确合同下能力缺口声明保存，必要事实和原Plan未被批准，冷恢复保持结果且禁止二次交接重置。与yVws98已通过的前两项合并为完整验收证据，不声称一次全量绿灯。现在才加载新代码进入真实请求。

## E64：作者交接后的旧确认状态残留

真实E63作者f7754d0d已明确知道单单位工具不能证明联合未来到达，但输入同时含strategy_author_handoff(7ce6503a)和旧evidence_delivery_handoff(3e5990ea)。作者命令也选旧回复为模板。这是阶段归属错误，不能归咎模型能力。

x4jX6h使用真实历史帧同产品复现：pre-owner pending proposal still controls the new author request，0真实Provider/Native/原生产写。最小修复以现有startedAtCallIndex界定待确认提案所属阶段：以前阶段的补读仍保存可引用，但不再成为当前指令/命令模板；本阶段新补读仍走原确认，未知来源仍抛原错误，不静默隐藏。没有删证据、改回复或清费用/计数。修后唯一门执行中。

C实际工具e3fe14b3：status legal，2000矿不变，170气，8单位/32模型/11Supply；这是候选而非已采用。summary325cd432已完成。D后续0a466ab9提出条件性Plan修改但把replace_decision塞进repair，被正确拒绝；还未提交，仍不准出。

E64最终IxOOqh唯一修后门通过：实际Product作者请求不含旧待确认提案/旧命令模板，保存全部已有读证据；新阶段补读仍要求确认，普通流程不受影响；冷恢复保留旧付费调用/Plan，0真实Provider/Native/原生产写。未重新执行E63已过门。

## E65：新请求统一作者命令

E64后的实际D2886d57a仍返回action=repair同时填replacementDecision，连续纠错三次已停止。最新请求确认没有旧source_confirmation；剩余原因是prepareRosterStrategyRepairRequestV1对strategy_required_work_has_no_next_step特判，跳过现行作者命令而退回旧v2 repair/replace_decision联合格式。模型已有修订意图但命令相互冲突，不能手改其回复来放行。

cnrpw1同产品原停止角色复现新请求schema仍为旧semantic_repair。生产只删除这一特判：所有有效作者基线统一用已有author_command（显式decision操作＋questionUpdates/newQuestions），旧付费回复仍保留原解码。修后唯一工程门执行中；不把协议通路当策略结论。

E65最终4jlUzR唯一修后工程通过：原停止工作通过现有有界恢复收到统一author_command；1次明确工程注入的能力缺口决定正常保存，原问题/旧调用/草案保留，冷恢复同结果；0真实Provider/Native/原生产写。不冒充策略结论。基于用户既有“明确修复后允许追加一次”授权，下一仅一次实际D恢复，不能循环刷新许可。

## 最终修复版真实验证（进行中）

D真实4ff6edce经统一作者命令，结果e84a99c3正常提交Plan r24（534b13ba），军表未改。原“第2轮四队联合到达/控点”仍列necessary_fact；作者仅把scoreRoute/deploymentConcept写成明确条件假设，不能把这次提交或文字变化叫策略优越性/最终准出。原八腿没有重复执行。

C真实753d374e提出采用EngineeringBay及对应Plan用途，补读后b67e2ab2已完成作者结果；等待产品提交边界，不提前宣称新军表落盘。真实原Native候选合法性e3fe14b3与原表不同身份仍明确保留。

## 本批实际提交已完成

C：b67e2ab2经普通产品链路提交r21，draftRef 9dbcdbfec6ea6b1b94d8c7bda2a0e8fcfe1bcb7efbd1c061a62cca2bf05a70fe；outcome e727684f为draft_committed/applied=true。新原生Builder legal：2000矿/170气，8单位/32模型/11Supply。作者确实加入EngineeringBay并更新对应用途/预算说明，非手改原稿。

D：e84a99c3提交r24，draftRef 534b13ba3d610f2496314a4f942938708ce373d667cc1a7c76242fc0a7827adb；Plan已改，军表未改。必须如实保留的未解：整队联合未来到达/控点仍列necessary_fact；旧气体卡只有槽位收益、追加查询不能证明替换非法等前提仍需当前版本审核核实，不能称策略优越性已证。

当前版本C r21/D r24正常审核已排入，旧通过的工程门不重跑，C旧版不再强行重复审核。正式验收2/7、T27 5/6、T23 33/36、相关余4、新局0/12。

## 修后当前审核结果（2026-10-31）

C r21六项组件检查全部通过，零模型父汇总4976596c73e87caccb4df608f466359993d09a092619d29f7699c7d478ec23cb。库存c37bd3be、购买约束7d1e73f8、预算595c5d1b、声明6770653c、用途5bbf2773、机会成本15bfce76。EngineeringBay真实采用与30气有据保留都被当前来源审核认可；不等于实战优越性或整稿通过。其余五域尚无当前版最终准出，未重复工程绿门。

D r24费用c57edc41明确requires_revision："只提供槽位"与七张卡的真实能力冲突，返回作者选择而非要求工具排名；计分e76ea8d5为conditional，明确第2轮起计分及条件目标。地图已两次读取，有新增2项原件，未结束，未重算八条路径。

D库存检查随后在发模型前出现独立身份映射错误。两组停止后按工程先行完成E66（[专门记录](ticket-27-slice-272-card-inventory-identity-e66-2026-10-31.md)），唯一GREEN qlNQwT；现同版从原C r21/D r24继续，不重建。

保留的Medium文本事项：C摘要将EngineeringBay的Core槽位提供写成"costs ... 1 Core slot"，真实Native是armySlotsAdded.Core=1；实际合法性和购买数值正确，不因此重做全部审核。D计分审核理由复述了域外旧气卡前提，费用域已明确反驳；计分通过不能为卡牌前提背书。
