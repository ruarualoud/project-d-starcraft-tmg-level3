# E24：历史纠错指令不能成为新方法任务

T27/S272，P1/P2/P5；承接E23真实D r23/e5145。不得重启已停止的同方法循环、清计数或手改Plan。

## 具体证据与工程边界

新作者授权是0100d6e0上的单单位bounded_arrival_control；实际新方法请求94d94dc0的question及authorized_inquiry_window一致。但priorInvestigationEvidence.controlReturns[0].originalQuestion仍内嵌旧failedOrder和“Correct ONLY this invalid work order”指令，并错误描述1472为0100d6e0菜单。回复c2c553eb照此重提旧部署，选择器拒绝1472空菜单，0Native。当前没有本轮原始纠错任务要修那张旧工作单。

这是可验证的历史/当前输入混杂。不能断言移除混杂一定消除模型错误，但必须先修工程边界，不能再付费复读同样输入。

## 数据合同

| 生产者 | 消费者 | 保留内容与责任 |
|---|---|---|
| 已保存历史controlReturns | 同一事实方法背景发布器 | 原字节语义完整的对象，保存为可读背景；不改旧原件 |
| 历史背景投影 | 当前方法请求 | 每条返回的身份、原结果、来源编号、停止原因和绑定保持；旧originalQuestion/未解正文/争议正文通过精确指针读取，不内嵌旧命令 |
| 新作者授权 | 当前方法/现有来源审核 | 当前question、parentObligations、authorization、exact_read_results、当前local_contract_feedback完全保持 |
| 普通证据读取 | 方法角色 | 旧正文可查、未读不冒已读、历史指令不授予执行权；没有删除父级义务或放宽发布门 |

只修改既有分块上下文投影，不改工具、规则、实验结果、问题分类、计数或账。先用原产品Run当前纠错状态捕获真实下一请求，复现旧命令仍内嵌；修后一次对应验收：历史原文可按地址还原、当前任务/纠错/来源/父级义务逐值保持、无Provider/Native/原生产写入。随后才允许真实恢复。

## 已完成工程验收

- `build/slice272-historical-method-context-e24-Wrx8sm/result.json`：同产品下一请求RED，原历史纠错指令仍内嵌。不是伪造模型结论或生产变更。
- 仅改`roster-workflow-correction-context-v1.mjs`，fact_method_context/background为v2。历史返回身份、来源编号、停止原因、绑定保留；三种历史正文移到同一发布器可读对象，未删除未解事项。当前错误回复仍作为本轮待纠正提案交付，不隐藏它。
- `build/slice272-historical-method-context-e24-AZSc4m/result.json`：修后一次GREEN，旧正文按普通背景证据指针逐值还原；当前question/parentObligations、授权、Army、根来源和本轮选择错误保持。0Provider、0Native、0生产写，旧调用/原稿保持。已过门不重跑。

PID22588已closed/exit0。PID36571打开原D r23/e5145同产品单步入口，日志`runtime-e24-history-context-1793314375233.log`；不自动执行。待ready后只继续当前方法纠错，不重演e5102菜单或更早步骤。E23后两次作者及一次方法真实请求合计762105 units、Provider41765ms；方法这次失配保留原账。新投影的真实模型效果尚未证。

`harnessLoopUsed=true`；P1/P2/P5职责投影修复，无UI/规则变更、训练或本局记忆写入，`trainingTruth=false`。T27 5/6、T23 33/36、关联余4片、正式产出2/6、新局0/12；不能以工程GREEN称D收敛或策略优越。

## 真实验证与停止边界

PID36571已正常closed/exit0，原D r23/e5170、稿ad55d4b7不变，无pending。

1. 回复6172e4ca改为读取1455与1472的菜单/禁用说明/stateRef，原8项读取保存到e5161，没有重执行inspect/部署。77694 units、Provider5800ms。
2. 回复01201d8e已正确承认1472是初始setup09cd8aa、1455才是0100d6e0 movement。但它把SELECTED_SPATIAL_ACTION_REQUIRES_BATTLEFIELD解释成场景缺少battlefield，进一步声称部署后仍不能移动；没有实际后态支持这项推断。它还将stateRef与actionUnavailableDirectory等导航字段提交为nativeFacts，被原路径/来源门拒绝。108371 units、Provider10781ms。
3. 当前方法needs_model_choice、result37f49586，calls3（一次旧方案失败、一次有效读取、一次新结论拒绝），consecutiveCorrections2。新引用补读3项已保存，结果仍conclusionAccepted=false。按收敛要求不立即追加付费请求；后续先核实际单位在场状态对应的禁用码与引用来源合同，不应把这个模型blocked提案写成工具能力已证不可用。

本项真实模型侧证明了来源混同得到纠正、没有复读相同动作，**未证明方法结论正确或D收敛**。所有原始请求/回复、费用和拒绝原因保留；没有清计数、手改参数/Plan、启动新局、运行额外门或追加磁盘清理。E24两次实际请求合计186065 units、Provider16481ms。最后只读磁盘可用19.36GiB；一次性清理不再执行。
