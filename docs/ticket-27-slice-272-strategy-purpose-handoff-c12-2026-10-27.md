# T27/S272：当前策略作者交接与实验用途准入

2026-10-27；P2/P4/P5局部施工，不是P6完成报告。

## 最新停点：184–186自动纠错后继完成，尚无策略实验结论

只读核对PID7071为exit0，result-186.json已落盘。最后公开作者回复不再重复提交旧文字：retain、mutation=null、strategicChanges为空，承认v21三个Plan用途未获支持，并用comparisonDesignRequest请求缩小比较用途。Plan仍r4，军表未变，没有新Native实验或对局。保留原请求/公开回复184–186及result-186；没有重发、清计数或自动执行新的设计。

工程进展：真实产品拒绝无变化声明后，既有纠错后继促使作者承认无变化并正确交回设计责任。未证明的部分：新提案仍需论证1CP机会成本、概率指标怎样影响具体行动选择；仅缩小Plan文字引用不是策略收益。不得据此报告实验通过、策略更优或正式生成完成。

用户再次明确的准入目标：实验从实际待选策略出发，固定条件与假设，预先说明各类有效结果如何采纳、淘汰或限定备选策略。负面或无实质差异可以支持明确的保留决定；缺测、无效场景、执行失败不是平局。若所有可能结果均不影响选择或适用范围，就没有执行价值。设计与审核应针对同一问题及判据；新增问题单列，已知规则/计算错误仍须修复。此段是下一项设计约束，不冒充新增代码已验收。

184–186新增468672 units，已知估USD0.051708486；累计15904908 units、已知估USD1.708658640＋旧未知费用，估价不是账单。T27 5/6、T23 33/36、相关余4片、工程11/12、正式Plan0/6、新局0/12不增。以下保留历史过程，旧在途描述以本节终态为准。

## 追加：r3→当前用途复审（177–179）

实际176已提交，但旧观察器把作者的superseded状态当成未结束；产品协调器又继续寻找已存在的旧作者，没有安排相关Plan改动后的复审。这是P4提交→P5受影响复审的真实缺口。

- 原生Node复现：`grounding_review_required`、scheduled为空。前一记录中的REPL `contract_mismatch`未在同环境复现，不能当成第二个生产合同bug。
- 最小复现命令：`node scripts/verify-slice272-plan-context-handoff-c12.mjs`。RED `build/slice272-plan-context-handoff-c12-NPaqhq/result.json`；唯一GREEN `build/slice272-plan-context-handoff-c12-KMDyZ9/result.json`。覆盖实际r3排入同一设计复审、精确前后内容交付、同内容不重复排队、无关措辞不重审，以及成功提交回执与当前状态匹配。未调用Provider/Native、未修改原断点；已过门不重跑。
- 产品修复：相关Plan目标、得分路线、损失预算形成复审上下文；同设计与冻结规则保持不变。当前内容改变才显式交接，保存旧审核与新旧内容，不静默把旧意见改成新通过。Run重新计算并核验该交接，观察器不自造审核。
- 观察器修复：已完成战略提交由真实`draft_committed`、前后revision、当前army/plan及保存的作者修订共同识别。未知请求、无回执、旧提交与当前状态不符均不能冒充完成。

| 实际请求 | 实际输入与行为 | 返回及边界 |
|---|---|---|
| 177 | 当前r3明确交付`/componentPurposes/3`和`/counterResponses/2`变化；同一v21、原前审、当前规则能力 | 请求读取Marauder/Raptor原件和Native概率工具范围，不执行实验 |
| 178 | 消费上述规则原件 | 返回15项审核，漏了4项原义务；并非策略结论 |
| 179 | 产品既有局部纠错 | 补齐19项，审核完成；3个目标仍conditional，产品`preflight_not_accepted`。军表/Plan未改，实验未执行 |

请求/公开回复：同隔离目录的`request-177.json`至`request-179.json`及对应`reply-*.json`；结果`result-179.json`。新审核resultRef `8ff1123dc8833b58853bb03220579305c84d614cd54fb8b90f099794420353a3`。PID95418 exit0。

该次真实接线成功，不代表实验设计已经合理：无Creep仍不能支撑Creep反制；审核仍复述“Medpack reaction”等不可靠资源理由。当前负面意见已按普通产品路径交原战略作者；必须解决实际用途，不能重复同一措辞修订或把未知当平局。177–179共251152 units，已知估USD0.020983668，Provider延迟25.114秒（非端到端耗时）；旧未知费用保留。

本次改动文件：`roster-comparison-purpose-v1.mjs`、`roster-hypothesis-cycle-v1.mjs`、`roster-decision-workspace-run-v1.mjs`、`roster-workflow-decision-records-v1.mjs`、隔离观察器及本问题复现脚本；未改Rules或战术评分。T27 5/6、T23 33/36、相关余4片、正式0/6、新局0/12不变。

Harness记录：`harnessLoopUsed=true`；targetGames=StarCraft；promptPackRoutes=roster_workflow_final_review→roster_workflow_strategy_decision；harnessToolsCalled=同产品角色读来源/当前内容复审；uiTraceEvidence=无（本段为后端能力证明）；agentDecisionEvidence=request/reply177–179；memoryTraceEvidence=保留原条件实验/未决问题，无本局战史写入；trainingTraceCandidates=无，trainingTruth=false；demotion=语义仍不足则拒绝实验，不重用旧绿灯；userVisibleChecks=报告明确负面审核及未发生的测量。

## 用户要求与本轮范围

### 追加180–181：重复声明的来源与修复

180作者、181来源补读确认后，正常产品又提交r3→r4。逐步核对`request-180.json`的`wholeDraft`与真实r3逐值相同：不是旧Plan漏传/错传。模型声称修正两项，但实际Goliath文本只把`Targeting System`改成`Targeting Systems`，Creep反制逐值未变。这不是策略改善，已停止继续同样复审；原r4保留，不回滚/修改付费原件。

新增同提交构造器的声明差异检查：每个可识别Plan路径的`strategicChanges`必须在实际归一化修改后发生变化。无变化的条目返回真实原值、拟提交值及原声明，走现有`draft_input_rejected`作者纠错。保留/无变化仍可返回draft_unchanged，存在文本变化不等于策略更优。Builder/Rules不改。

- 实际181 RED：`build/slice272-declared-plan-delta-c12-UQ13iZ/result.json`；GREEN：`build/slice272-declared-plan-delta-c12-PJfBoF/result.json`。复用原同军表Builder审计，只验证提交差异，没有新Native计算/模型调用/原件写。
- 旧已接受记录的产品回交RED：`build/slice272-committed-declaration-return-c12-W0bWpN/result.json`；GREEN：`build/slice272-committed-declaration-return-c12-48pwfk/result.json`。原协调器会再次派同题审核，修后一次交原战略作者，带原决定、真实当前值和无变化声明；同一个待办不重复调度，不重放181。
- 新增源码：`roster-workflow-draft-v1.mjs`的同一差异函数与提交门，工作区Run传递声明，协调器处理旧误接受记录。原声明不倒改，不把字段检查说成语义收敛。
- 180–181新增331197 units/估USD0.032048106；177–181总582349 units/估USD0.053031774。新真实责任回交PID4544运行中，结果待记录；无实验/对局执行。

### 182–183：提交校验在真实产品路径生效

PID4544已经exit0。182作者仍重复旧修复，183正常来源补读确认后，**产品实际返回`draft_input_rejected / ROSTER_WORKFLOW_DECLARED_PLAN_CHANGE_UNCHANGED`**，两条声明均与当前值相同，actualChangedSections为空。当前Plan保持r4，没有生成虚假的r5。拒绝outcomeRef `eb19e8bc5ba4cdbe9a22ef48fb09c9c5105180afb28606a4e20dd5338497f0c4`。

产品已自动排入该作者的`:repair`工作，携带完整本次拒绝及原回复，不需人工改字段。观察器原先在父任务evidence_ready便返回，现只跟随产品已创建、回执逐值相同的单个作者纠错后继；一次失败后停止本观察，不清计数或重置历史。这不是另建实验。PID7071正在执行这一既有后继，实际184已发；结果待核验。182–183新增345997 units/估USD0.033198294；至183累计15436236 units/已知估USD1.656950154＋旧未知。

重要边界：这证明“无变化声明不会再提交”及自动纠错任务确实生成，**尚不证明模型已改正战略决策或实验设计已收敛**。若后继仍重复相同理由，不继续无限审核/改写；应回到P2的职责与输入组织问题，而非增加新的同题调用。

实验必须回答实际策略比较点：待选方案、目标、条件与成本、可证伪假设、可测终点、不同结果怎样改变选择须预先明确。无实质差异可以支持保留，但摆放失败/缺测不是比较结论。不能先调用工具再为数据补用途，也不能以模型填了偏好字段证明策略合理。

本轮只在隔离能力证明 `build/slice272-native-design-owner-c12-FgFdWQ` 推进原设计/独立前审/作者回交。原A/B及B r23/event12227仍停；无Native实验、无对局、无新规则下载。

## 两个已复现并修正的交接问题

1. **实际165的新作者提案被旧读任务挡住。** 工作流图已使v16派生任务失活，但resolver与协调器仍将其历史pending当全局锁。现在同一graph负责判断：已被替代且停止的只读角色不能阻塞新设计，旧原件/未知费用/pending保留且不重发。当前分支、运行中的任务、Native操作和战略写入仍阻塞。
   - RED：`build/slice272-retired-reader-handoff-c12-iiBfmS/result.json`。
   - 唯一GREEN：`build/slice272-retired-reader-handoff-c12-Zy7yv5/result.json`。
   - 实际协调器仅排入当前设计；异常注入覆盖运行/当前未知/Native/战略写入仍阻塞。零Provider/Native/原断点写。没有复跑旧门。

2. **实际171承认不能支持目标Plan，却仍允许实验。** 审核指出无Creep实验不能支持`/counterResponses/2`的Creep反制，将其标为conditional；程序仍把该目标算通过。
   - RED：`build/slice272-plan-target-admission-c12-o8o1bU/result.json`。
   - 唯一GREEN：`build/slice272-plan-target-admission-c12-cM6bbX/result.json`。
   - 现在实际被声明为实验用途的Plan条目须获supported；conditional/免责声明不授予该用途。方法内部待实现的合法位置仍可正常有条件委派，不把所有conditional一概阻塞。
   - 原审核不改写；缺少后续问题也不吞掉明确未支持的目标，交战略作者。回交同时携带原审核已收到的冻结能力定义与具体Plan条目，明确审核意见不是规则事实。当前171绿灯不再授权执行。

## 真实执行轨迹

PID71080已exit0。全部请求/公开回复及脱敏完整prompt位于同隔离目录的`request-N.json`、`reply-N.json`；没有导出隐藏思维链。

| 请求 | 角色与实际操作 | 结果与边界 |
|---|---|---|
| 166 | 设计角色主动读Marauder/Raptor能力及旧前审 | 来源读取，不是比较结果 |
| 167 | 提交v21，显式携带作者decisionPolicy | 保留use/omit 1CP与冲锋成功概率；仍有错误机会成本理由 |
| 168 | 正常来源送达后的作者确认 | 接收设计`b7f2265e…`，未执行实验、未改Plan |
| 169 | 独立前审读能力与概率工具合同 | 未开始Native测量 |
| 170 | 提交19项审核 | 承认三个Plan用途只conditional，尤其Creep用途不受无Creep实验支持 |
| 171 | 正常来源送达后的审核确认 | 原程序记录preflight_accepted，现已被新准入逻辑拒绝；原件保留 |

审查仍有语义质量问题：它将作者声明的机会成本当作充分论证，重复了Medpack反应类别混淆。冻结资料实际明确Medpack/Stimpack为Movement主动，Concussive Shells为Assault反应。不得据171宣称该策略合理。此次目标准入修复不声称解决所有语义审核问题。

随后经同一`progressRosterProductComparisonV1`交原作者处理；观察器不再旁路创建作者、不再把设计入口硬绑147。当前恢复状态以CURRENT_WORK及真实进程/落盘为准，不按旧171绿色启动实验。

## 172–176：作者实际回交、暴露绕行、一次纠错后提交r3

PID76939已exit1：172/173仍称实验已授权，提出`nextInvestigation`的paired_comparison；174修订仍因`investigation_proof_claim_path`停。事实来源已交付，不能把这次无收敛归因于缺少Medpack时机数据。也不能只修路径让错误授权继续。

**第三个工程缺口**：普通战略控制合同未明确表达当前实验已停止，`comparisonDesignRequest=null`时也不核对普通调查是否重新启动该比较。当前合同增加来源绑定的executionAuthority；停止状态不允许paired_comparison/conditional_comparison借普通调查绕行，规则资料读取仍可继续。原支付回复不按新合同倒改；只有实际旧请求缺此权限且输出触发这个问题时，允许一次新合同纠错，失败历史保留、同修复不得重复。

- RED：`build/slice272-stopped-comparison-authority-c12-VLbEBC/result.json`。
- 唯一GREEN：`build/slice272-stopped-comparison-authority-c12-irKbHq/result.json`。只证明控制合同/恢复界限，不是战略正确性。
- PID81638真实175收到`executionAuthority.status=not_authorized`；它改选结构化Plan修订，没有继续调查。176为正常来源送达后的确认。原172–174全部保留，没有重买旧回复。

真实产品提交：`draftOutcomeRef=275e7a437fce44ab7d58ef30d916e5ded64a37e0f49249666683ffc202763292`，`applied=true/status=draft_committed`，revision2→3；军表逐值未变（870矿/115气，历史能力试验输入，**不是最终2000分产物**）。新draftRef=`68e154471a39303baf24352f16dcd5c3616fc4b9e7c7a1028c0cd8a90b1cffe1`，`accepted=false`。

| 实际Plan条目 | r2 | r3与评价 |
|---|---|---|
| Goliath用途 | 已明确不依赖Goliath拦截，并要求比较Concussive Shells路径 | 新增无Creep单Raptor下“暂不使用，待实测”。**不能采信模型声称自己首次修正拦截误解**；原文已有该限制。新增暂不使用的理由尚未证明更好。 |
| Creep反制 | 站位/Medic减伤或移除Creep Tumor | 保留操作，补“条件性，尚未由无Creep场景验证”。这是结论范围澄清，不是战术收益提高。 |

作者仍说“未测收益，所以选omit”，并保留Stimpack/Medic机会成本说法；不能把未知当实测无差异，不能据此接受策略。必要冲锋比较未解，Native测量仍为0，尚不证明收敛。应将当前暂定选择与已证优劣分开复审，不强迫为了验收而换表，也不对错误理由直接盖章。

### 当前真实停点与下一步

PID81638已exit1，原因`PROOF_OPERATION_BOUNDARY/status=superseded`：产品已经提交r3并将旧作者任务superseded，观察器只识别evidence_ready，因而未写result-176。**不存在可重发的176请求**；以实际workflow、上述提交凭据及request/reply176恢复。该观察器终态识别问题单列，不能误报提交失败或重做修订。

另发现旧只读pending在r3提交后由needs_repair变superseded，同一个busy判断仍需接受这一停止终态。实际状态只读复现RED后补齐；REPL带查询参数导入不支持，未执行验证，改用新Node进程仅验这一分支一次，`build/slice272-r3-reader-terminal-c12-HL4NlE/result.json` GREEN；未重跑前三门。

当前cycle仍awaiting_owner，preflightAccepted=false，decisionPreflight=contract_mismatch（r3内容变化后需当前上下文），没有活进程。下一先沿当前r3处理受影响设计/计划用途及待核对的机会成本，不能用171旧绿或重新初始化；继而完成有价值比较、实际采纳/保留与受影响复审，最终再做正式2000分新鲜生成。观察器终态需按真实提交识别，不应扩为重验全部历史。

## 用量及完成边界

166–176新增1,289,640 units，模型延迟合计126.978秒，已知估价USD0.128635854；不是端到端耗时。至176累计14,507,890 units、已知估价USD1.570720086；旧未知费用保留，估价不是账单。

Plan真实revision3、军表未变；没有可宣称的策略提升或正式产品生成。T27 5/6、T23 33/36、相关余4片、工程11/12、正式Plan0/6、新局0/12不增。

## 文件与验收范围

- `roster-workflow-graph-v1.mjs`、`roster-comparison-redesign-v1.mjs`、`roster-hypothesis-cycle-v1.mjs`：共享当前工作与历史只读请求的阻塞语义。
- `roster-comparison-grounding-v1.mjs`：被声明Plan用途的准入与作者责任回交，保留原始来源。
- `run-slice272-native-design-owner-c12.mjs`：观察当前作者结果，使用产品协调器，不再固定147或旁路战略回交。
- 三个新定点脚本只复现实际165/171/174错误；r3追加仅验同一旧读任务的新终态，已通过门不重复。无安装、清理、提交或子代理。

harnessLoopUsed=true；targetGames=starcraft-tmg；promptPackRoutes=strategy_decision→comparison_design→independent_review→strategy_decision；本轮无UI/Native证据，不宣称端上或对战验收。原始来源和公开决策可追溯，错误审批不晋级strategy_memory或trainingTruth；模型作者后续真实修正/独立认可和有效测量仍待。
