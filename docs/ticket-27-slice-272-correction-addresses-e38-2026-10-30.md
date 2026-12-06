# E38：纠错聚焦必须消费全部具名诊断

T27/S272，P2输入分块、P5分类恢复。不是新Slice，正式产物数量不增加。

## D的实际错误与本次修复范围

D上层作者的原回复`f45bc23e…`已明确选择暂留Goliath，却提交`disposition=record_facts`，同时仍把整队Marine第二轮双点控制列为`necessary_fact`，没有下一调查、实际修订或结构化blocker。拒绝这组互相不一致的操作是有效的；本次没有放宽该准出条件，没有把未知改成已证，也不替作者决定战术。

但是纠错输入另有确定的工程缺口：同一反馈中，`decided_here_requires_explicit_owner_decision`通过单数`question`定位Goliath问题，`strategy_required_work_has_no_next_step`通过`questions`和`pendingQuestionNumbers`定位控点问题。消费方只识别后两种地址，实际下一请求`d6ff3615…`的`local_correction_context.questionNumbers`只有`[1]`，遗漏问题2及其相关来源聚焦。

生产者：共享角色/进度校验器的具名诊断。消费者：`roster-workflow-correction-context-v1.mjs`。仅增加对单数`question`的精确账本匹配，与原复数和编号取并集；不依据自然语言猜题、不增加权限、不删除账本或改旧付费回复。未匹配的题目不能被创造为新问题。

## 一次定点工程验证

脚本`debug-slice272-correction-addresses-e38.mjs`读取真实D停点，在隔离内存store上经同Product Run的`resumeRoleCorrection → advance → 实际作者请求`验证；外部Provider与Native禁止调用。原D保持不动。

- RED：`build/slice272-correction-addresses-e38-BbmdD0/result.json`，明确复现期望`[1,2]`却只交付`[1]`。
- 单次GREEN：`build/slice272-correction-addresses-e38-oglL3V/result.json`，两个具名问题与相关来源到达；原五个问题、必要未知、record_facts原操作、三次付费调用和正式稿均保留；冷打开不重放或批准。
- 0 Provider、0 Native、0原生产写。未重复已通过的E30/E35/E36/E37门。

这里只证明纠错输入完整，不证明模型已选对操作或D可发布。用户允许明确源修复后三轮停止追加一次；原D由PID49077加载新码，通过既有`resumeRoleCorrection`授予一次额外非法结果上限，保留旧三次及费用。日志`build/slice272-product-generation-v645-SHfF8N/runtime-e38-author-1793349362094.log`。

### 唯一一次真实结果

请求`4678476b…`实际送达`focusedQuestions=[1,2]`；回复`4e4fd84e…`把record_facts改为retain，明确选择保留Goliath，原decided_here操作冲突与未读引用错误均不再出现。仍把双点控制前提标为necessary_fact，却不给nextInvestigation、mutation或workflowBlocker，故只剩`strategy_required_work_has_no_next_step`，在r23/e5630再次停止。原稿ad55d4b7不变，4次原作者调用全部保留；新增1次181230units、12465ms Provider，不重置旧账。

PID49077已08:41:38Z正常closed/exit0。本次额外窗口已用完，不再重复advance。这个结果证明地址修复已在真实请求使用、作者操作有所纠正；没有证明残余事实已解决或整个D收敛。下一应定位原Plan的“条件目标”与作者仍要求的“必要事实”是否同一义务，以及实际工具能证明的范围，再由有权作者修订/说明阻塞；不由Host把该问题改成optional或把未命中写成无路。

## C同轮真实推进与独立停止

E37后C摘要`7430f51e…`确认合法1780矿/145气、剩220；方法`6d30d29f…`明确当前审计问题answered、workOrders为空、不再搜索。原正式r15稿未改。这是事实调查收口，尚非战略比较或Plan准出。

随后来源审核先读取5份证据；下一请求`3cd085c7…`在e4788以`ROSTER_WORKSPACE_PROVIDER_RESPONSE_REJECTED`停止，没有可用回复，费用未知。旧控制器PID22922已在08:32:53Z正常关闭。不要普通advance重试、重做审计、启动旧c29或伪造传输回执。

已确认诊断缺口：该单步控制器没有传`onEvent`，Product的可选observer没有持久保存本次Provider dispatch，journey trace中找不到该context。原workflow只保存通用拒绝及pending请求；尚无法区分HTTP容量拒绝、服务异常或其它响应状态。进一步源码定位：Secure Adapter会在拒绝异常上携带安全的providerRejection，但core的work_failed仅保留code/detail/dispatchOutcome，没有保留该分类。下一应修产品传输记录及有据恢复，不能宣称网络中断或把未发生的诊断补成原回执。这一处尚未修改代码或验证。D新控制器已接现有observer保存后续真实dispatch与round_failed；这是观察接线，不修复过去缺失的记录。

另有语义待审：C方法文字把32→29误写为少4个模型，原Native字段仍是32与29。应由来源审核反馈作者修正，不手改原结果或把该表述视为已通过。

E37阶段C现有5份真实回复合计309958 provider units、61854ms Provider时间，另1次拒绝请求费用未知；这些是该日志阶段累计，不重置以前费用。第六次比较价值审核未执行，原授权保留。

正式A–F 2/6＋G 0/1；T27 5/6、T23 33/36、关联剩S272/S248/S249/S250共4片，新局0/12。策略优越性未证明。无清理、安装、提交、子代理、新数据或对局。
