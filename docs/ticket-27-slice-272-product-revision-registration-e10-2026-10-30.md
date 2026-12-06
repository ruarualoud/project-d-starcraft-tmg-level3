# P5/P6 E10：既有修订 Run 接回正式产品调度

## 具体失败与范围

B的`resource-author-c28-FQEHDv`修订支线已经r8/e7027、六域审核返回，但CLI直接调用Product Module的Run，未创建对应产品Journey。该脚本在资源审核完成处退出。当前真实`assessRosterProductHypothesisCycleV1`为`awaiting_owner`、`ownerReturned=false`、`comparisonResolved=false`，不能把六域结果当作整稿准出。原accepted B r5保持只读。

本项属原P5/P6，不增加Ticket/Slice，不重新生产B或重买审核。C/D原进程继续；只增加既有Run的受控登记Interface，不改变角色prompt、规则、已有运行中的调度算法。

## Interface和数据流

Product Module提供**服务器内部**`registerExistingDecisionWorkflow({runId, setup, expectedRevision, expectedDraftRef})`；不接受任意路径、军表/Plan正文、审核结果或批准标记。普通Web新建流程不变，外部HTTP不能任意导入历史Run。

1. Product Module从自己的dataDirectory读取真实workflow/draft，核对精确版本、完整身份、没有活动/未决工作；同一个`openDecisionWorkflow`用冻结环境和声明setup验证scope。不存在/不匹配直接拒绝，不创建替代稿。
2. Journey登记当前Run和已核验setup，记录`existing_revision`来源，不调用initializeDraft，不修改工作队列、旧审核、原稿或计数，不把它标为新鲜生成或已批准。
3. 正常HTTP GET/run/accept消费同一个Run。`run`依旧决定下一职责；`accept`依旧要求全部真实准出条件，当前B比较未闭合必须拒绝发布。
4. 重复登记同一版本幂等；后续版本/配置冲突拒绝。冷打开从已存身份继续，不再次登记或复买审核。发布和启动对局仍分离。

producer是持久Run/Native审计和服务器配置；consumer是现有Journey。登记只解决产品任务缺失，不解释模型文字、不替作者结束比较。角色/事实/决策三通道仍按工程先行规范执行。

## 定点工程门

用B当前真实workflow及不可变原件的隔离副本，同一Product Module、冻结输入；不接真实Provider，不启动原B或对局。先复现产品读取缺失，再验证：

- 当前草案/表/Plan/旧work和费用身份保留，错误版本/来源和活请求不能登记。
- 登记后HTTP可读，当前未完成比较不能accept。
- 冷打开无重新初始化/重复模型调用；正常HTTP run可将当前缺口交给原角色，捕获实际请求与同一Run身份后停止。
- 只证明登记/调度接缝，不能以注入或shape检查宣称B策略已过；已有发布门不重跑。

工程门通过后，B沿该Interface继续真实比较/作者收口与正式发布；先检查真实准出，再生成可读报告。不得手造journey.json、acceptance.json或清理旧记录。未获用户新清理指令，不删除本项副本。

## 本次实现与单步记录

- Product Module与Journey已补服务器登记接口；CLI复用原`run-slice272-product-generation-v645.mjs --register-existing`，从修订来源读取原setup并登记同一个Run，后续仍用原HTTP run，不另建决策引擎。
- `LstQlA`：真实B隔离副本RED，原产品GET为404，缺少登记接口；0 Provider/Native/生产写。
- `ZH8IUS`：原稿/288项work、错误版本/来源/活动writer拒绝通过；幂等事件失败。根因是`...origin`覆盖了事件kind，现改为独立`origin`对象；保留错误事件。
- 同副本续尾已越过幂等、未完成比较拒绝发布、冷读，并保存实际下一请求`3a2d1acf-71b0-447d-a75a-51f02ffb0946.json`。测试Provider内部等待`pause()->read()`造成自等待，未完成退出；不是正式B模型故障。现改为发出暂停请求、先释放当前操作再等待。
- 第三次尾段错误地只复原隔离workflow快照，旧journal重放了该测试的未决派发；产品正确拒绝把未知派发当未执行。**此轮失败，不算GREEN**，失败夹具与journal均保留，未触碰正式B。
- 最后一项仅派发门改用全新隔离副本`lWHSJD`，既有登记等前缀只作为初始化、不重复断言；**退出0、GREEN**。同一个HTTP scheduler确实派发`product:teach:r8:subject-v1`、`roster_workflow_local_teach`，捕获1份实际请求后排空停止；0真实Provider/生产写/对局，原B状态字节完全不变。证据`build/slice272-product-registration-e10-lWHSJD/result-dispatch.json`、`next-request.json`。已通过门不重复、无全量测试。

工程门通过后确认正式B仍r8/e7027、精确draftRef相同、无running/pending，已用原v645客户端`--register-existing build/slice272-resource-author-c28-FQEHDv`启动PID73889，日志`runtime-e10-product-resume-1793296880503.log`。这是既有修订接回同产品工作流，不是从空表新生成、不是已批准发布；原accepted B r5不变。先看该PID/日志，不重复启动。本项不计新产物准出，不宣称策略改进。

## C/D观察（与E10登记修复分开）

C实际提交r15后停止。正常Node独立只读诊断`build/e11-c-handoff-1793296371542.json`证明：真实handoff可解析且与原请求一致，消费者不是丢了结果；同一个比较的前三次审核已用尽，第四份提议没有新授权，状态`stopped`。当前提议只测Marine留存却要决定医疗兵与火力单位矿耗取舍，不能据此宣布更优。保留停点、不自动购买第四轮、不清次数。交互解释器的跨realm对象深比较曾产生伪差异，正常Node诊断已排除；未为该伪差异改生产代码。

D已经r21，Builder确认2000/2000矿、110气、8单位、32模型、9起始Supply；与恢复前r18/1720矿不同。仍在同一产品流程查证路线，未最终验收。完整策略优越性尚未证明。无新对局。

最新观察18:03Z：B已真实登记并进入running（PID73889，原r8，未重新初始化）；D已r22、同军表同Builder审计，作者仍在运行。C保持停点。本轮至17:59Z已存C15份回复1,688,379 units、D40份3,511,510 units，合计5,199,889；这是时点增量，不含其后请求，也不是累计费用清零。历史费用保留，未用未知定价猜费用。

## 本次diff概要

- `packages/product-composition/roster-planning-product-module-v1.mjs`：提取同一草案上下文构造，增加严格既有Run登记准备，不改变角色/Native规则。
- `packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs`：加受控登记、幂等来源记录及未提交目录容错；origin不覆盖事件kind。
- `scripts/run-slice272-product-generation-v645.mjs`：既有修订登记后复用原HTTP产品客户端，仍区分freshGeneration=false与全新生成。
- `scripts/debug-slice272-product-registration-e10.mjs`：真实保存B的隔离复现/定点派发门；失败轮次与边界如实保留。
- `scripts/inspect-slice272-comparison-handoff-e11.mjs`：只读解析真实C交接与三轮停止依据；没有生产改动或新的付费循环。
- CURRENT_WORK、根TASKS/PROJECT_MEMORY及本说明记录实际状态与边界；未Git提交，未改其他项目内容。
