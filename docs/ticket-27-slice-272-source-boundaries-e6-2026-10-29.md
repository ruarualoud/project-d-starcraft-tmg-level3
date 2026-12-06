# E6：真实恢复后发现的两条输入边界

## 真实恢复观察（2026-10-29，覆盖下文历史停点）

原B/C/D按09:59:29Z准入继续，PID58153/58160/58167；没有重建、改计数或重跑通过门。本节记录实际模型结果，不以工程注入代替。

- **B r8**：event6764资源审核分别返回budget_facts=supported、declared_choice=supported、opportunity_cost=conditional；event6783计分域conditional。结果`fc5ae376c4aa3de2021ced80e87007866e3c9f992be337ed5f9310649fb0246c`明确区分事实、声明与取舍，Academy被正确读为提供Support2，而非要求Support2。当前未改表/改Plan；这是局部审核结果，不是整稿准出或战略优越证明，其他域继续。
- **C r14**：第一次新回复仍只扩大搜索预算，不能算初始化已解决。1.6.5前置校验在搜索前返回`native_start_not_initialized`；下一真实回复`dae70bdefdfe24625a674cef4acf4473990e6ce41b5289fa44bc44b5a1e6d28b`正确识别本地修复器无scenario/native_action权限，将原问题和真实起点交回父级，不宣称不可达。event4206将四个旧子任务标成returned_to_owner，原件保留；event4225父级新方法`review-resolution:r14:map_and_arrival:method:1dcf206e49852b7e`已开始读取。交接在真实流程中发生，但完整初始化及路线结果仍未取得。
- **D r18**：新真实回复`2388c2aa8f12114c3986cba2e34b623f73020d7f776e55350d8711e785a9c4e1`已按原件字段提交局部结论，明确不选军表、不排名、不声明全局无解；event3524独立source-review分块/汇合入队。event3533为正常补读`reads_completed`，不是审核通过，也不是新错误；没有重算Builder查询。尚待独立审核及后继战略选择。

实际数据交接：C「工具前置失败→局部修复器无权处理→typed原问题回交→父级方法」；D「原件字段→确定性引用核验→独立语义覆盖审核→后继作者」。这验证了一部分角色交接有效，不证明整个流程已经稳定或策略更好。工程与真实验收继续分账；已通过门不再重跑，真正新的交接缺陷须先做具体单步。

T27仍5/6、T23仍33/36；历史已准出2/6且B质量修订待整体审核，关联余S272/S248/S249/S250四片、新局0/12。本观察只改记录，不改生产源码、权限、军表或原回执。

T27/S272，P2/P3/P5；不是新增Slice。B/C/D同版恢复后已安全排空。C已成功消费原付费计分回复，不重买；D停在原件引用，C的新路线查询停在未初始化的setup。旧回复、费用和计数保留。

## 先行接口设计

| Producer | Consumer | 必须一致的合同 | 失败后继 |
|---|---|---|---|
| Native原件→receipt view | 角色读取→事实核验 | 完成状态是执行元数据；分支目录是导航；确切字段可一一对应原件。目录整体不可冒充原生数组。原件地址由同一视图模块提供，读取、反馈、核验共用；不改旧artifact | 原结论仍不通过；模型选择原件字段后再验证，最多一次明确修复后的纠错，不重算Builder |
| 实验室inspect→单单位时序工具 | 方法规划→Native搜索 | setup无动作不等于已搜索无路径。原生起点若无生命周期/单位动作，必须报告起点未准备及现有firstRoundInitialization合同；不偷换phase/Supply/位置 | 方法角色读实际初始化合同，明确选择私有起点，或保留未解交回；无工具默认改场景 |
| 保存错误/更新后的合同 | 产品恢复与父级汇合 | 历史失败不删除，不重复购入成功回复；已读原件保留。父级仍需独立来源/覆盖审核，局部字段通过不批准整份Plan | 当前有限工程门通过后才恢复真实请求 |

## 工程验证边界

使用D真实失败回复与C真实inspect/工具结果复现。只对本次变更运行一次红绿；普通摘要、假值、旧源、原件未读不能获事实批准。C须明确证明没有执行动作、没有生成到达结论；初始化仍须模型授权。实际产品角色消费、持久状态和冷恢复要保留当前稿及历史。记录原回复与注入回复的区别；不声称注入代表策略提升。

## 父级续验发现及源头修订（2026-10-29，后续段）

工程门必须使用产品存储和真实执行器，不能仅靠内存夹具声称闭环。本段没有真实Provider请求，原B/C/D、费用与计数不变。

### C：说明本身与执行器不同协议

`temporal-start-e6-8BbJno`按源头初始化说明构造实际工作单，正式执行器拒绝`branchIdRef:''`。这是产品合同缺陷：旧`firstRoundInitialization.request`暴露旧客户端调用格式，但新workflow只接受完整的`stateRef`；不是模型不理解规则。

现于唯一说明源`pregame-scene-laboratory-v1`修成`shared_official_first_round_setup_v2`（实验室1.4.15）：交付`workflowOperation`、真实`workflowArguments`、`workflowStateBinding`；绑定同一次inspect结果的完整`/stateRef`，不手写hash、不以空字符串默选源。一般描述尚未拿到状态时不猜firstPlayer，要求先inspect。工具前置异常复用同一说明，因此发现端和错误反馈不会各写一套调用范例。

`Vnl3vl`已通过实际inspect→工作单编译→私有初始化→后继inspect。随后测试夹具把有限动作的`action.actionType`误读成`action.type`，在断言停止，尚未调用时序搜索；不是Native执行失败。已修断言，从保存的隔离workflow只续`temporal`尾段，不重放前三步。它使用原C精确source、冻结Rules、Builder和同一compiler/core/tool；原地图、军表、预备队没有改写。

准出仅覆盖本次边界：按明确工程注入选择准备起点，时序工具从完整状态引用执行第一条真实Native生命周期后安全暂停，再冷恢复。**不把这个暂停当到达证明、得分证明、模型决策或正式Plan生成。**角色语义与完整条件路线仍留待工程通过后的真实生成。

### D：使用真实产品入口后的两个夹具错误

- `fsNESq`：从EAQAZ2保存补读点进入实际Product Module，尚未请求注入回复即被正式store拒绝。此前内存夹具以canonical hash命名，却写普通JSON字节。只在新的隔离副本规范化这些夹具文件，值和引用不变，原件及正式store校验不改；原生内容仍硬链接复用。
- `VwTKuj`：存储修正后已真正进入方法角色，收到一次工程注入确认；但注入断言声称读了整个17 KiB候选数组。实际请求按产品规则仅交付导航及具体字段，故`evidence_not_read`是正确拒绝，不能放宽它。后续注入改为明确选择已交付的首分支成本精确别名；原先已过字段映射门不重跑，独立来源/覆盖审核仍须入队。
- 两次失败不是两次付费模型失败，真实Provider均为0。新的父级续验仍使用Run.advance真实`continue_work→run_ready→synchronize`和实际文件store；不再以手工调core替代产品父级流程。

**工程设计约束补充**：调用说明必须能作为对应操作的输入通过实际编译与执行；Native能力说明不能夹带另一客户端的旧传输格式。实际读到导航、单字段与整对象是不同权限，注入测试也必须遵守。跨内存/文件测试时必须复用真实store或证明序列化同一性，不以测试旁路掩盖问题。以上均归P2/P3/P5，不增Slice。

### 本段最终工程结果与真实恢复

| 边界 | 实际证据 | 已证内容 | 未声称内容 |
|---|---|---|---|
| D父级交接 | [uFr70C/result.json](../build/slice272-receipt-boundary-e6-uFr70C/result.json)、[实际构造prompt](../build/slice272-receipt-boundary-e6-uFr70C/requests.json) | 一次标注的注入确认→四条精确事实→来源审核分块及汇合入队→冷打开不重发；已完成Builder/Native查询不重跑 | 没有真实模型新结论、来源审核通过、改表或Plan批准 |
| C原生执行前缀 | [ShM5kU/result.json](../build/slice272-temporal-start-e6-ShM5kU/result.json)、[注入工作单](../build/slice272-temporal-start-e6-ShM5kU/injected-method-order.json) | 同源私有初始化后，实际`resolve_mission_start_of_round`从round1/start_of_round进入round1/movement；一条Native转换后安全暂停，0失败、无到达/VP证明 | 报告总status仍保留failed：执行已过，随后夹具误把draftRef=null当undefined，不能改旧结果装成全绿 |
| C剩余冷恢复 | [L7TOPf/result.json](../build/slice272-temporal-start-e6-L7TOPf/result.json) | 仅从ShM5kU保存点冷加载，真实tool恢复私有分支、core保留队列/回执，0新增Native转换、0模型、无草案或批准 | 不重跑成功前缀，不把暂停的时序查询算完成 |

D来源汇合在等待`source-batch:0`是正常依赖：该分块实际`ready`且graph.canRun=true；不是又生成一个无法执行的审核。真实语义审核仍待，不能因为字段通过跳过它。

两条有限工程边界通过后，于`2026-10-29T09:59:29Z`恢复原B58153/C58160/D58167。确认原三组均pending0且没有重复owner后才启动，同版源码/门/原停点详`build/engineering-e6-live-admission-2026-10-29T09-59-28-932Z.json`；参数/PID/日志详同时间`engineering-e6-live-processes`。不重建房间/草案，不清失败/费用/计数，A和对局保持不动。B入口仍是原质量修订的完整产品审核，非从空表生成或资源域已通过。

本段实际改动：1个新增生产修复文件（实验室初始化说明）、2个具体故障脚本；连同前段E6共5个生产源码。无无关测试、安装、数据更新、清理或Git提交。接下来观察真实使用及语义收敛，不把已启动当验收；T27仍5/6、相关余4片、新局0/12。

## 当前证据

- D r18/e3483：四个`native_fact_receipt_view_metadata`，引用`/status`、`/budgetBranchDirectory`、`/budgetBranchScope`、`/nextPage`；两次新请求正常返回，不是网络失败。前两者不应被当作Native事实，后两者有确切原件地址。
- C r14：原计分回复重验成功；修复了不存在的entry路径后，实际时序回执只展开1状态/0动作。保存inspect同source，phase=setup，有限动作和参数域均为空。不是已经证明不可达。
- B r8：资源三项审核已开始读取；产品同时安排其他完整域，尚无资源新结论。入口范围/最终验收不能混称为资源域已通过。
- 三组当前均已安全停止；无新军表/Plan准出、无新对局。工程门与实际后续结果待补记。

## 本轮实际修改及结果

### D：显示字段的原件身份（局部已过，闭环未过）

`roster-workflow-receipt-view-v1`统一生成`citationContract`及确切字段别名，新视图和旧artifact的当前读取投影共用。`roster-native-fact-claims-v1`反馈消费同一合同；只映射逐值相同的分支scope/nextPage/单个原生字段，不把目录整体、索引、文字指令或Host完成状态当原生计算。仍检查原件资格、实际读取、逐值相等与后续覆盖。

`roster-workflow-read-role-v1`新增旧合同的一次有界反馈修复资格；收到新citationContract后不能重复获得，历史失败/费用不清。**代码存在不代表允许自动恢复：下列闭环未过前禁止启动真实产品。**

定点脚本`debug-slice272-receipt-boundary-e6.mjs`：

1. `9HCyNX`：RED，真实D反馈没有明确投影分类。
2. `0snxUY`：字段边界已过，夹具误要求一次输出即可直接evidence_ready。
3. `C0ru6h`：只续未过段，夹具把真实`evidence_reads_pending_recheck`误写为`reads_completed`。
4. `EAQAZ2`：按此前明确修复后一次追加授权，仅续未过段；已完成真正补读，但夹具直接调`run_ready`，漏了产品`Run.advance`在此之前执行的`continue_work`，仍停`needs_model_choice`。只读代码已确认这个调用顺序；夹具补上该调用，**本轮达到收敛停点，不再运行**。

已通过的字段前缀沿`0snxUY/result.json`引用，不重复执行。`EAQAZ2/workflow.json`及`artifacts/`保留隔离断点；生产D仍r18/e3483，原件不变。现有证据仅证明字段解析和补读，不证明父级来源审核、作者决策或最终产物；不能宣称完整GREEN。下一步必须从这处单步接缝完成真正产品父级汇合/冷恢复，不能再绕过产品推进顺序，也不能恢复真实D来代替工程门。

### C：未初始化起点（源头门通过，恢复闭环待）

`pregame-single-unit-temporal-v1` 1.6.5：实际起点是setup且无Native动作时，在搜索前返回`native_start_not_initialized`，携带同一次inspect的`firstRoundInitialization`、source/base身份。明确没有搜索/执行动作；没有Host改phase、Supply、位置或军表。发现接口与异常共用同一源头合同。

`debug-slice272-temporal-start-e6.mjs`以C真实inspect及旧1状态/0动作回执复现，`rmwmxr` RED→`leO5me`一次GREEN。只回放真实inspect，禁止额外Native动作；旧版先走到未保存的另一席读取，新版第一次inspect即给明确前置诊断。共享`projectRosterWorkflowToolRepairV1`保持该诊断/初始化合同，原参数/生产workflow逐字节不变。这是前置条件与错误交接门，不是实际初始化、找到到达路径或整条产品恢复门。

### 真正运行与费用边界

三组无pending/存活worker：B r8/e6738，C r14/e4181，D r18/e3483；原始计数、账本、回复均保留。C原计分JSON成功重验，不计为新调用。此前准入恢复共新增11份真实回复：B 3次/429766 units，C 6次/762573 units，D 2次/175046 units，共1367385 units；未猜价格，原定价/未知费用账继续保留。索引`build/engineering-e6-safe-stop-2026-10-29.json`。

本轮4个生产源码文件、2个具体bug脚本和本说明；未安装/更新资料/开局/清理/提交。工程注入不是模型策略改善，B资源取舍未得到新结论。下一次真实恢复仍受未过父级工程门阻挡。T27 5/6、T23 33/36，关联余S272/S248/S249/S250共4片，新局0/12。

`harnessLoopUsed=true`；`targetGames=[starcraft_tmg]`；角色为事实规划/只读工具/后继作者，实测在同源角色core及原生工具前置接口。无UI验收、新训练候选或Skill晋升；所有新证据`trainingTruth=false`。若来源资格/逐值核验/当前稿或权限破坏则拒绝采用，保留原件；未过工程门不发真实请求。
