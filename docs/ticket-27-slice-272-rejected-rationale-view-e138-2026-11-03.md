# T27/S272 P2/P5：失败提案与当前作者决策视图分离（E138）

## 实际问题

E137真实请求c3b80792的当前任务/审核权限已一致，但dd973026仍把八条旧理由、分类和引用逐值复制，保留四必要未知且无下一步。当前输入中错误的“task forbids”只在strategy_semantic_repair.questions[0].publicReason：它是上一失败提案，不是当前规则或权限。单加标签未使该实际作者重新判断；不能把这归结为Native错误或直接放行retain。

## 接口与范围

- Producer：既有focusRosterWorkflowCorrectionRequestV1保存的精确角色上下文，其中已有失败原回复、问题和公开理由；不新建历史包。
- Consumer：当前strategy_decision、author_command v3，且本次唯一语义错误种类为strategy_required_work_has_no_next_step。使用当前任务/完整Plan/事实与当前问题清单重新选择下一个操作。其余角色或格式/来源修复不换职责。
- 视图：questionNumber、question、classification、evidenceNumbers及未来额外字段保持。仅把先前失败publicReason改为同源原件的精确read地址；完整原值仍在Host映射状态和原请求中。必须逐值核对原问题/原reply/work/当前scope，不能猜地址或删除未匹配内容。
- 通道：本次任务/事实/当前Plan仍直接交付；历史理由不是当前权限，也不是已核实事实。作者可按普通read读回，得到的只是历史提案。
- 输出：原author_command Schema与Host增量合并不变；未改问题原样保留，不因隐藏历史正文而删除未知。保留且无下一步仍拒绝。不能迫使改表、把搜索unknown写成不可达或自动批准。

## 工程门

以原D只读状态走同Product Run：先RED复现旧理由仍为当前命令正文；修后捕获实际请求，逐项读回精确历史理由并核对Host状态、地图事实、当前Plan与返回合同；注入仅一次read，经产品reader到持久读取结果和冷恢复，确认旧理由可查、不变成事实/Plan批准。错误角色、错来源/原回复/问句不能使用投影。只测本次路径，不重跑E135–E137。零真实Provider/Native，不改原D；真实效果另验。

正式3/7，D r28未过，T27 5/6/T23 33/36；余272/248/249/250；能力4与完整P6仍未证明。

## 工程结果与实际验证边界

dxtWNc为同产品RED；WvrQif一次GREEN四项全过：当前完整问题/Plan/事实及输出合同保留；错误角色/错误来源不启用视图，旧空下一步仍拒绝；唯一离线注入read经产品reader读回精确历史理由；冷恢复保留来源、调用和原D字节。零真实Provider、零Native、零原D写，已过不重跑。

当前原D仍r28，五次旧回复的费用/语义失败全部保留。按用户明确源修复后可追加一次的授权，仅给同一任务一次新视图真实回复，观察是否有实质下一步；不得换workId、自动重试或重跑联合搜索。

额外只读核对：原2228联合实验的submittedArguments/request/actionSchedule均已在E137实际exact_read_results送达，不能归为参数漏传。其12个空间步骤均使用显式(0,0)偏好锚点；tacticalPurpose文字并不替代实际坐标。当前工具已有mission_marker符号目标。该观察只说明旧实验具体搜索条件，不证明换参数必成功，也不授权Host代选/执行新策略实验。

## 一次真实结果

bd4aab08→3e7b62a7，345806 units，Provider18.899秒，Schema合法。当前新视图确实生效；不再声称任务禁止新查询，公开理由区分几何、八条独立路线、联合无见证，并指出旧large对象不适用。但仍保留1/3/4/5为必要事实且无下一步/修订/blocker，被原语义门拒绝。旧理由隔离改善了本次解释，不证明策略提高或收敛。D r28/军表Plan未改，0新Native；52432于04:00:17Z闭合exit0。E135–E138累计2005709units，旧账保留。

继续检查发现：当前局部纠错输入仍内联requirements.strategyQuestions共43项和previousAuthor/三份completedInquiryDecision旧解释；同文件普通scopedOwner分支已有背景分离，纠错分支缺失。这是角色范围投影接线差异，并非已证全部未收敛原因。转E139统一该工程边界，不重复本次调用、不放宽必要事实准出。
