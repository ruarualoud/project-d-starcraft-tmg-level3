# E21：已选动作的来源正文交付

T27/S272，P2/P3/P5；不增加Slice或正式验收计数。

## 已确认问题

D原方法9bf91206请求已交付1454/current/bodyRead=false及正确0100d6e0父态；operation.reads仅含两条失败查询原件，没有1454。不是正文裁剪，也没有证据认定模型已读但忽视。
`projectRosterWorkflowRepairDependenciesV1`只继承显式同批work绑定，遗漏Native selection已经解析的保存证据型来源。窗口3次读取后已结束，模型用错误inspect取证，触发E20。

## 修改前接口设计

| Producer → Consumer | 变化 | 不改变的权限 |
|---|---|---|
| 已解析选择的来源绑定 → delegatedScenes | 同批work补精确sourceWorkId；保存证据仍保原ID/原artifact | 不选新domain或场景 |
| delegatedScenes＋当前证据目录 → 既有repair dependencies | 校验来源身份、唯一已选domain，给出原domain与原参数合同的精确读取地址 | 缺件不编造；不读取其它候选或完整历史 |
| dependencies → control.readEvidence → read ledger → 实际角色请求 | 复用原读取/持久化/裁剪通道，先交正文后推断可引用范围 | 不重开窗口、清费用、执行Native或批准结论 |
| 冷恢复 → 同一依赖读账 | 已读相同来源/指针不重复存取 | 原错误请求与旧回执不改写 |

先以原绑定复现缺依赖，再在同Product Run捕获实际请求，核对逐字段正文、原父态、窗口计数、冷恢复、缺件/冲突拒绝。0真实Provider/Native/生产写。只验证本次具体接线，E17–E20已过项不重跑。
原D停r23/e5031；本门通过后走现有作者后继，不恢复hold旧摘要或重放成功初始化。

## 工程证据

- cQV3wK RED：原请求的保存菜单未进入读值依赖，符合真实故障。
- PR0Bx2：依赖及错误来源拒绝通过；请求已捕获，脚本误按平铺results读取产品shared_metadata_v1编码，故后段失败。原失败保留。
- 复用产品`rosterExactReadRowsV1`解码，只跑尚未通过的delivery段：Q3fc22一次GREEN。实际同Product请求逐值交付1454中已选deploy域及参数合同，usedReadBatches=3/synthesize保持；冷构造保存原读账，无重发。
- 0真实Provider/Native/生产写；原D workflow逐字节未改。当前选中动作依赖已交付不等于部署合法或策略成立。
- 产品修改3文件：state-reference保留精确sourceWorkId/pointer；repair-dependencies将选中原件的精确读取并入已有依赖；read-role在原read ledger之前计算共享delegatedScenes并等待继承读取。没有另造prompt读取通道或重置窗口。

`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[experiment_planner,tool_parameter_repair]`；`harnessToolsCalled=[readEvidence]`；`uiTraceEvidence=not UI acceptance`；`agentDecisionEvidence=保存的4fab3d9e及新产品捕获请求Q3fc22/request.json`；`memoryTraceEvidence=仅既有证据读账，无对局记忆`；`trainingTraceCandidates=[]`、`trainingTruth=false`。若来源或父态不匹配则拒绝，不能降级到初始场景；仍不批准Plan。

## 同版真实单步结果

原产品客户端PID73774，日志`build/slice272-product-generation-v645-SHfF8N/runtime-e21-author-1793310183901.log`；已正常closed/exit0，无pending。从r23/e5031到e5083，原稿ad55d4b7保持，0部署/新对局，未宣布收敛。

| 次序 | 真实角色/公开返回 | 产品处理 |
|---|---|---|
| 1–2 | 作者d1d4cc3f、ebe6263f：保留原稿，授权单Marine部署后菜单，不扩全场 | 自动补读13引用并由作者确认，4b7ddbe4入队；不是控点或Plan准出 |
| 3 | 方法90204b69：inspect绑evidenceNumber；Native选择缺match/index和parameters | 原选择合同执行前拒绝，Native未执行 |
| 4 | 方法762d1837：补match和空parameters，但仍绑inspect/evidenceNumber | 原编译器以BINDING_TARGET_MISSING拒绝；未排Native步骤，交order-repair0 |
| 5 | 局部修复eff68a4a：删除错误inspect，但引用1472选择deploy | 原选择器查得matchCount=0、availableIdentities=[]，拒绝；第三错误边界停止，不再付费续圈 |

真实5次合计705661 units，Provider耗时合计50.832秒，原账不清零。E21正文继承由工程门证明，本次新方法在形成合法的已解析Native选择之前即失败，**不算E21真实部署成功**。

### 新定位与下一步

- 1472是E20旧错误查询的view，实际stateRef为初始09cd8aa、空菜单；正确0100d6e0菜单为1454/1455。原错误原件不改。
- 本次局部修复请求只提供1472目录（bodyRead=false），exact_read_results没有1472；模型却声称菜单已读且存在deploy。这是公开输出错误，不是规则器判有deploy。
- 当前失配反馈只有match、matchCount和availableIdentities，没明确交付该来源实际父态/阶段；下一定点检查“已查源→失配反馈→纠错角色”的身份与正文交接。不再以同样大请求继续纠错，不手选正确菜单。
- 原作者输入365302字符：currentToolCapabilities86419、decisionEvidenceDirectory82971、wholeDraft60996、tools33529。重复目录/能力投影列P2 Medium精简项；删减前须证明工具可达与证据覆盖不丢失，目前未擅删。

T27 5/6、T23 33/36，余S272/S248/S249/S250四片；正式生成2/6、新局0/12；策略优越性仍未证。B accepted、C原三轮停保持。
