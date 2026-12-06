# T27 / S272 P2/P5：当前作者权限与单份事实输入（E137）

## 具体反例与范围

D r28 的第四次真实请求 f9396816…同时交付：主任务允许有意义的有界新查询；reviewResolutionAuthorization.instruction 却保留“本任务不请求新观察”。E136只隔离 previousQuestion，漏了同一旧任务的审核回交说明。责任在工程交接，而非Native计算。存档请求的 authoritative_decision_facts 正文确实逐值重复445758字符，但继续核对secure Adapter后发现同请求编码器早已去重；这不等于实际多发这些token。初步把它当新增发送缺陷的判断撤回，新增alias实现已撤掉。不能把本次修复直接当作全部不收敛原因或策略改善。

## Producer / Consumer / 合同

1. 审核回交作者使用同一份指令常量：审核只提供问题，策略作者可提出有界查询；实际执行仍需既有nextInvestigation、范围和工具校验。当前具体任务限定始终保留。
2. 已通过明确correct_decision_assignment修正的旧任务，在最终模型视图中同步审核回交说明；仅当同work、当前策略作者、修正question一致、reviewerAuthorizesExperiments=false且authorChoosesInquiry=true时启用。旧workflow、审核、原问句和paid请求全部不变。其他角色和未修正任务不因此取得权限。
3. 不增加新的事实引用类型或去重实现。继续使用既有encodeRosterProviderInputV1 / same_request_evidence_v1；用它实际编码保存请求和最终产品请求，核对重复引用指向当次JSON完整原文、可逐值还原。当前Plan、地图坐标、工具证明边界、读资格、必要未知、返回Schema和原调用计数保持。
4. 失败后继不变：作者必须明确选择/修订/查询或真实blocker；同样的空下一步仍失败。旧模型理由仍是可审计提案，不自动升级事实。

## 定点验收

使用当前D只读状态，经同Product Run捕获真实下一请求（Provider前暂停）：RED复现旧说明与重复正文；GREEN核对共享指令、事实逐值可恢复、原语义拒绝未放宽、错误角色/不等值注入不提升权限；然后冷恢复检查同一输入和账本不变。原D不恢复、不发第五次请求、不执行Native、不改军表/Plan。已过E135/E136门不重跑。

正式产物仍3/7，T27 5/6，T23 33/36；余272/248/249/250。模型真实收敛与策略优越性尚未证明。

## 工程实际记录

pmwfbA为同产品RED：旧审核回交说明仍处于当前权限输入。VKC2cD三门通过：当前权限一致、错角色/错事实输入不提升、相同空下一步仍拒绝、冷恢复与原D字节不变。该版本曾含新的事实alias，随后发现已有Provider编码器完成相同功能，因此撤掉新alias；不把减少存档字符冒充token节省。

最终源码仅共享审核回交作者指令，以及明确修正任务在finalizer的同源权限投影。其余语义判决、规则、候选、Plan、调用次数不改。最后只从VKC2cD断点补验撤掉alias后的实际编码和冷恢复，不重跑前面的角色权限/语义门。零Provider/零Native/原D未恢复。

最终补验i4yj3O 2/2通过：沿保存断点走产品实际发送，既有编码器将旧请求1582507→1099402字符、新请求1560068→1076963字符；二者都以同一个原事实hash引用/promptNodes/0并可逐值还原。这是字符观测，不是本次token改善。原D字节不变、0Provider/Native。

工程门完成后，按用户此前“明确修复后可追加一次”的持续授权，仅为E137新发现的仍生效冲突追加一次原D作者调用；不重开旧联合搜索、不新建workId、不得再原样续行。该步骤与上述零Provider工程阶段分开记账，真实结果待记录。

## 实际模型验证：未收敛，已停止

原D请求c3b80792→回复dd973026，Flash实际343261输入＋2676输出＝345937units，36.749秒；Schema合法。实际请求已包含共享后的reviewResolutionAuthorization，明确区分作者提出有界查询与Native执行权限。模型仍retain＋4必要未知、无nextInvestigation／mutation／workflowBlocker，被原语义门拒绝。军表和Plan仍r28；控制器25350于03:32:01Z正常closed/exit0。没有第六次调用。E135–E137五次累计1659903units，原账保留，不猜RMB价格。

进一步定位：当前模型可见输入中“task forbids”只出现在strategy_semantic_repair.questions[0].publicReason，即上一失败提案的理由；当前任务/权限说明已无该禁令。另三处“no new observation”分别是重复旧查询无新信息/不代表新观测的边界，不是禁止查询。来源位置见build/e137-rejected-rationale-occurrences.json。这个观测支持继续检查旧理由继承，但不证明模型能力或上下文长度是唯一原因。

本次questionUpdates逐项对照：[{"questionNumber":1,"reasonIdentical":true,"classificationIdentical":true,"evidenceIdentical":true},{"questionNumber":2,"reasonIdentical":true,"classificationIdentical":true,"evidenceIdentical":true},{"questionNumber":3,"reasonIdentical":true,"classificationIdentical":true,"evidenceIdentical":true},{"questionNumber":4,"reasonIdentical":true,"classificationIdentical":true,"evidenceIdentical":true},{"questionNumber":5,"reasonIdentical":true,"classificationIdentical":true,"evidenceIdentical":true},{"questionNumber":6,"reasonIdentical":true,"classificationIdentical":true,"evidenceIdentical":true},{"questionNumber":7,"reasonIdentical":true,"classificationIdentical":true,"evidenceIdentical":true},{"questionNumber":8,"reasonIdentical":true,"classificationIdentical":true,"evidenceIdentical":true}]。不能把重复提交算策略进展。

最终diff：roster-review-owner-v1抽出统一作者权限说明；roster-role-communication-v1对明确修正的当前作者同步该说明，原workflow不改；具体bug单步脚本、报告、CURRENT_WORK、TASKS与持久经验同步。没有新规则实现、Native改动、军表/Plan修改、清计数、数据刷新、删除或Git提交。

下一项属于P2：旧失败理由改为明确的只读参考，当前决策根据事实和当前权限独立形成；原问题/分类/证据必须可恢复，不能通过去掉未知凑合格。先设计并通过同产品作者/冷恢复与实际命令投影，再考虑真实运行。不会再原样追加这个作者纠错调用。正式3/7、T27 5/6/T23 33/36、余四片、0/12对局，主目标未完成。
