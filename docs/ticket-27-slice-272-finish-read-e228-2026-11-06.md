# E228：结论重复携带已读列表，不应继续付费改格式

Ticket 27 / Slice 272，P2/P5；2026-11-06。C/D/A2已准出，原B2 Plan6尚未准出。没有新建对局。

## 真实来源与责任

B2工作流 decision-17d7e893-78d8-469b-a64c-bc0dbad69b13，final-review:r6:opponent_and_counters 连续三次被 finish_requires_role_decisions_only 拒绝。最后付费回复 258a5c7f27d1683fff6b72f84ce0f8e0ddc7eb3e8e7c74f012bad615e15b8fa7 已准确指出两支Marine缩编后，Plan仍写9模型而Native为6模型。它在finish中附带五条已完整读到的来源。原工程只在fresh读取非空时进入自动交接；fresh为空时落回格式纠错。此时没有必要让模型改判词或再删一次reads。

实际请求 83db8354511c60c9cd3de5de4a69c8ec281052fe81403bd73068aa73b4642871 的exact_read_results含五条完整正文。不是从“工具取过”推断“模型读过”。同一B2地图审核也有同类已保存答，尚未达到三次停止。

## 修改及消费范围

|责任|实现|行为|
|---|---|---|
|确认本次实际送达|roster-workflow-read-context-v1.mjs / projectRosterCompletedReadAnnotationsV1|复用精确正文覆盖判定；完成操作有决策正文时，仅移除实际送达的重复读取，记录原选择和contextHash；未读/未知保留|
|首次、编辑/纠错、保存原答消费|roster-workflow-read-role-v1.mjs|同一投影在语义校验前执行；判词、引用、数据问题不变；当前事实错误仍回作者|
|停止和排队态恢复|同模块 projectRosterCompletedReadRecoveryV1 + roster-decision-product-journey-v1.mjs|精确工作身份/当前scope/原答校验；复用既有空目录工程映射；同一原答只恢复一次；不增模型纠错次数、不重置旧账|

没有改变审核事实标准、战略偏好、军表或Plan；不把取到资料当作结论正确。

## 验证

证据目录：build/slice272-finish-read-e228-nmMMN8。

- red-r2.log / red.json：真实五条已读来源仍无法恢复，缺陷复现。
- red.log：首次夹具把未编号的持久目录当带number的请求目录；修正为产品一基编号后才得到有效复现，不能计产品Bug。
- local.log：已读归位且事实否决不变、未读/纯读取不归位、未知来源保留三类已过；最后恢复判定遗漏既有catalogueQueries空值映射，已补同源映射。
- local-recovery.log / local.json：仅补剩余原答恢复检查通过，先前三类不重跑。
- product.log / product.json：同Product Journey→两份原答消费→实际作者请求→冷恢复，2/2通过（97770 exit0）；0真实Provider/Native。不凭局部绿灯恢复生产。

## 当前未完成

产品门已通过；原B2以新Node 99313 继续真实作者修订与受影响复审。两支Marine描述和其它真实事实问题不能人工改掉。整体正式P0–P6 3/7、T27 5/6、T23 33/36，剩余272/248/249/250；局部修复不提高正式完成率。
