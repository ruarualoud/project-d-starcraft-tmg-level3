# E236–E238：Plan 同步与规划入口

用户授权先修同步，再试卡牌组合／替换重构。旧准出及原始 Plan 保留。

1. E236：Native 当前军表→结构化差异与章节影响→作者所有入口；库存事实审查覆盖全稿公开文本，仍只判断事实，不评选策略。用未知表 r9 的旧9 Supply/410矿复现。部分激活表仅提示未覆盖单位，由作者安排或解释，不强迫固定行动序列。局内重规划与下次改表明确区分。
2. E237：共用候选工具的规划入口。已有 candidateEdits 支持删单位、删升级、换卡；增加明确能力导向／重构导航，复用其 Native 审计及有限补位，满分也可比较。卡牌能力来自冻结原文，模型选组合，工程绑定并保留查询来源。不新增战略打分或自动购买。
3. E238：产品单步提交→后继事实检查／作者回交→冷恢复通过后，走真实产品请求试用；报告实际修订与是否使用新入口。不得用工程合法性宣称策略提升。

消费者：共享作者草稿投影（初始、建设、Teach后、调查回交）；审核父域→原子库存子项→提取器→Native比较→作者；共用实验室 candidateEdits／builder_branches／candidate_context；产品 HTTP 与冷读。已有版本结果不重签、不修改旧回执。

工程验证只覆盖本次边界，旧门不重跑。模型请求须在相关产品门后；本轮不启动对局。P0–P6 3/7、T27 5/6、T23 33/36，余272/248/249/250。

## 当前工程结果

- RED确认库存提取漏掉嵌套损失和部署文本；源修后两项通过，Native11拒绝旧9。新共享投影保存当前Native事实、军表差异、未列入激活的单位和建军/局内阶段边界。
- 新规划选项接入共享Web/App表单→客户端→产品seed→草稿→所有作者wholeDraft／Teach摘要。预制表选择重构才允许editable；其余默认fixed。
- 候选验收首先暴露无排除约束，添加preserveUnitIds/excludedNewUnitRecordKeys，贯通Schema、编译、生成、缓存归一与续页。第二次有限页只有1930矿：不是无解。原生明确替代（删一Medic、新Marine+Rocket、加Dropship容量）2000矿160气；另两条卡牌组合均合法。成功查询未重跑。
- 作者夹具首次漏strategicChanges；修后真实HTTP已提交r1并派发Teach，但断言读取先前独立Run缓存的r0。最后余项改读取产品保存/冷读，不重发作者/查询。记录全部失败，不以夹具错误当模型错误。
- 证据：build/slice272-plan-sync-e236-ndhZDB。UI仅改动文件语法检查，无截图/交互验收；真实模型尚未调用，以后续试用日志为准。

## 工程余项完成与真实试用

product.json 已 passed：冷恢复/逐项触发条件引用/原r9未改均确认。最后断言曾把原生逐项触发引用误当整数组引用，改用实际分块边界；不重发成功查询或提交。真实试用已启动于 build/slice272-planning-entry-live-e238-zxvOI2，原未知表r9的隔离修订支线，先同步、再比较新入口。结果以result.json为准，尚不代表正式准出或战略变强。

## 实际模型结果与本次停点

### 旧r9同步修复

真实Flash一次提交r10：军表仍2000矿/120气，9单位38模型11Supply。损失/部署中的旧410矿、9Supply、两Marine被修正；新增两Marine进入激活安排；局内重规划与下一次改表区分。完整公开稿见 [r10可读版](ticket-27-slice-272-unknown-plan-r10-readable-e238-2026-11-06.md)。

旧历史上的入口试用返回retain，未新查候选，仍讨论早期scoreRoute Teach。不能把这次保留称为卡牌/重构策略比较已验证。其第二次回复遗漏空catalogueQueries，现将既有默认转换提前到共享包装Schema验证之前：原样RED、定点绿、同Product原答消费→冷恢复均过。显式非法查询仍拒绝，不改模型策略。工程证据 build/slice272-inert-product-e238-NYceFq。

### 新产品入口试用

通过Web/App相同POST创建，mode=editable、planningEntry=restructure，只给现军表不带旧Plan/Teach。workflow decision-6e3abef9-6a93-49e8-b314-47939f9851df；build/slice272-planning-entry-http-e238-cCgXOd。真实路径：读取军表/任务/工具→要求Native审计→Host绑定当前候选→Native合法2000矿120气→事实汇总→补读已保存槽位/升级明细→模型尝试结论时截断。没有重新运行审计，没有新Plan提交，最终r0 blocked，未准出/未启动对局。

截断并非已经完成可直接补括号的回复：模型把nativeFacts展开为大量逐字段引用，甚至包含hash/profile编号，公开输出118057字符/32768units而未结束。部分未接受文字另有Core3/3与所列六Core占用混用基础槽位/卡牌扩容的事实矛盾。Native审计本身返回合法，不能用模型未完成的解释推翻或替代它。下个明确修复边界是Host输出完整槽位/专家分配事实组，模型只选已有事实组并解释用途，避免复制数百路径；先同产品单步再恢复该停点。不能简单提高输出上限或采纳半截回执。

### 费用与验证边界

本轮11次有收费回执的响应（10份完整＋1份截断），输入1133487、输出44709、合计1178196 units。按仓库2026-09-14冻结低谷费率约USD0.142207，非服务商账单。新HTTP任务外层监听器未收到Journey自有Run回调，已按持久operationState.calls及trace失败回执去重回填result.json，不使用初始0费用。

UI共享表单已接入三选项、中文提示和创建参数；未做浏览器截图/点击验收。未修改任何原历史工作流；所有准出/策略提升标志保持未授予。P0–P6 3/7、T27 5/6、T23 33/36，余272/248/249/250。

## 本次diff范围

- 新增 roster-plan-synchronization-v1：当前Native事实、军表差异、全稿事实文本投影；接draft/库存提取/父子审核/ready入口。
- 新增 roster-planning-entry-v1：卡牌能力组合、替换重构；接产品seed/Journey/Web/App客户端与表单。
- builder_branches及mixed候选：preserveUnitIds/excludedNewUnitRecordKeys贯通规范化、生成、续页和工具描述。
- semantic-repair共享入口：空catalogueQueries在包装Schema前规范化，不为此付费纠错。
- 仅本次缺陷复现、产品单步及试用脚本；文档/当前入口/TASKS更新。既有工作区其他改动不属于本次，不做提交、删除或全量验证。
