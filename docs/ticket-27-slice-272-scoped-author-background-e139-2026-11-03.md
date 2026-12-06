# T27/S272 P2/P5：局部作者共享历史背景范围（E139）

## 失败与设计

E138真实bd4aab08仍被必要问题无后继拒绝；当前请求的requirements.strategyQuestions直接包含43条历史任务（含r0预算构造），previousAuthor及三个completedInquiryDecision携旧全量决策。普通scopedOwner入口已有全局账背景分离，但focusLocalAuthorCorrection漏接，违背局部角色只承担当前任务的P2接口。不能据此认定它是所有语义问题的唯一原因。

不新增角色、工作流、数据包或策略裁定。复用已有原请求role-context与精确reader。由同一辅助投影处理两种入口的全局strategyQuestions；当前局部审核作者由精确reviewResolutionAuthorization.groupId/workId、domains、authorChoosesInquiry及reviewerAuthorizesExperiments识别，不匹配不启用。

Producer为当前产品请求及不可变历史原件；consumer仍为同一策略作者。当前任务、原问题账及分类、完整军表/Plan、机械预算、当前地图/原生事实、工具证明范围和原审核问题保持。全局历史问题及旧作者/已完成调查的解释正文变为原件读取地址；来源元数据和本次实际读到的测量结果保留。读背景不授权新实验，也不自动回答任何问题。原语义、Builder、来源审核和发布门不变。

## 工程准入

以原D r28和E138真实请求为反例：先同产品RED；修后捕获实际作者请求，核对背景逐字可恢复、当前事实/Plan/输出合同和Host问题账不变、同原失败仍被拒绝；错角色/不匹配授权不投影。通过真实产品reader读回一个旧问题并保存，再冷恢复作者，确认原D字节不变。零真实Provider/Native。已过E138门不重跑；只测本次角色背景边界。

正式3/7，T27 5/6、T23 33/36；余272/248/249/250，0/12对局。工程完成不代表D通过或能力4策略优越已证明。

## 工程结果

WlL5k6同产品RED复现；KC3pMv一次GREEN四门全过。当前完整军表/Plan、当前审核问题、机械预算和事实包逐值保持，五组旧背景均可精确还原；错角色/错授权保持旧视图，原必要未知无下一步仍拒绝；唯一离线read实际读取旧问题，冷恢复保留来源和原账且原D字节不变。0真实Provider/Native/生产写；已过不重跑。只修改一个运行文件中的共享需求投影和局部作者调用点。

工程通过后按已有明确源修复后一次授权，仅对同D同任务做一次真实新视图验证。不得把工程绿灯当策略通过；不重开联合搜索，返回后单步观察。

## 一次真实验证：有范围收敛，尚未准出

487c2666→e997158d，实际输入310904、输出2345，共313249units，Provider25.026秒；此前输入343218，本次减少32314（约9.4%），不能据此推断整体效率或策略无损。实际request含scopedOwnerBackground，旧背景未再次内联。

作者据已有几何和八条单单位见证，提议把问题1/3/4改为answered_fact，指出旧large对象不再适用；原语义门的pendingQuestionNumbers从[1,3,4,5]减少到[5]。这是实际作者提案变化，不是三项已经独立审核通过。军表/Plan仍r28，正式接受数未增加。

剩余矛盾：同一回复公开理由说当前条件Plan不依赖联合证明，却把联合同时到达/控制仍列necessary_fact，nextInvestigation/修订/blocker均null。原门拒绝strategy_required_work_has_no_next_step。并且“只可增加state budget”的工具判断是作者意见，不由Host认可；旧行动安排含显式锚点参数，不应凭该意见自动扩大2000状态搜索。

67900保存后closed/exit0，0新Native，没有第八次相同调用。E135–E139累计2318958units，全部旧账保留。下一P1/P2需要明确“事实是否已证”和“当前决定是否必须依赖它”两件事的控制表达；不能用模型理由关键词自动改分类，不能把未定当证明，也不能把每个未定假设自动升为必做实验。先设计并用实际返回走同产品单步，现有门不重跑。

本轮diff：一个运行文件roster-workflow-correction-context-v1.mjs统一普通owner/局部纠错的全局任务背景处理，并保留旧作者/调查解释的精确reader地址；一个具体bug脚本完成RED→一次GREEN；报告、CURRENT_WORK、TASKS及持久经验同步。无安装、清理、子代理、数据刷新、Git提交或对局。
