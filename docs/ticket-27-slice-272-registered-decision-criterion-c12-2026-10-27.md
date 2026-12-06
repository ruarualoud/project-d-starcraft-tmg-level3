# T27/S272：策略问题先于方法设计

所属P1/P2/P3/P5。原209循环、原A/B及B r23/event12227保持停止；不追加相同审核、不清计数。正式Plan 0/6、新局0/12；T27 5/6、T23 33/36，余S272/S248/S249/S250四片。

## 实现及证据

1. **作者先注册判据。** `decisionPolicy v2.criterion`包括可用工具的指标身份、可证伪假设、控制条件、意图/阈值及理由、终点、Plan用途、结论边界。方法原样传递，编译及结果分类使用同一合同。作者选择战略阈值，Host不添加效用权重。旧设计可读，不自动补字段获得新执行权。
2. **补回执漏传。** `resolveRosterComparisonBindingV1`原版本列表漏了v6，未携带决策表及分区；已补齐。
3. **修首次入口。** 原产品Teach完成后直接派`requestStrategicComparisonDesign`，绕过战略作者。现在先派`question:decision`，引用真实Teach及当前军表/Plan；在途不重复。实际作者选择进入统一价值审核，通过后才派方法。公开方法入口也强制来源和价值批准；首次没有旧purpose时不造`role:null`引用。
4. **明确审核职责。** 审核收到注册判据，评估它能否回答真实取舍。否定应指明具体字段、缺少的因果/代价联系或反例，不能要求重复声明已有选择、先提供实验结果或另定标准。这部分真实语义效果尚待实测。
5. **约束查证审核的职责范围。** 新鲜运行实际暴露“候选审核已回答，却追加当前空表审核”的越权扩题。局部覆盖审核现在必须按原问题身份逐项分类，缺少子证据必须说明它如何阻止原问题；额外担忧不得自动成为本实验的新阻塞项。Host不删除、降级或回答问题，错误交原审核者纠正。Native参考场景不再标成当前正式军表；实际军表以`draft.candidateInput`为准，审计某个候选不要求先审计另一份空草稿。

字段一致不证明策略好。负结论和无差异可支持保留；缺测、非法场景没有比较结论。机制概率不能自行升为存活/控点/VP；若真正目标需要工具没有的指标，应交回具体能力缺口，不能换成容易测的子问题冒充解决。

| 定点门 | 真实记录 | 范围 |
|---|---|---|
| 判据贯穿设计/结果 | `build/slice272-owner-criterion-c12-IpKJul/result.json` RED → `GyNi4Y`夹具错误 → **`6xgnuH/result.json` GREEN** | v22保留可读但不能自由定新判据；注入换指标/意图/阈值/假设/条件/终点/Plan用途/边界被拒；支持/反驳/平局同阈值，缺测不当零；v6回执携带决策表；真实工具缺项/不存在Plan路径被拒。 |
| 首次问题归作者 | `build/slice272-initial-owner-c12-IqSbBf/result.json` RED → **`LC3uST/result.json` GREEN** | Teach先派作者、不重复派发；作者请求/回复/提交结果来源一致；更改Teach来源拒绝；作者结果先入价值审核，不直接派方法。 |

第一门夹具误用实际207精简后的`deferred_context`，已沿原`comparison_context_navigation`读取完整保存请求后修正，没有补造memory。两门均0Provider、0Native、0原断点写；注入的作者回复、阈值和测量数值不是战略证据。通过后不复跑；第二门仅验证后续新增的首次入口，不重跑第一门或旧全量门。

## 新鲜产品实测（已停止，不是成功产出）

- 新目录：`build/slice272-product-generation-v645-E7Jbhw`。
- workflowId：`decision-7a110025-576b-4df8-985a-a34bf3b23226`。
- 启动PID84990，`2026-10-27T03:27:13.306Z`；已确认exit0。观察器退出不代表产品通过，产品实际停止为`ROSTER_DECISION_NO_READY_WORK`。
- 现有`run-slice272-product-generation-v645.mjs --mode editable`，Web/App相同`POST /workflows`及`/run`，既有冻结数据，从空军表生成；没有导入旧Plan，没有重建/启动对局。
- 已越过初始化，真实模型发起Builder候选审核，经过一次输入修复取得合法的假设候选：1020矿/115气，6单位、19模型、7 Supply、无升级。该候选未满2000，未提交，不是最终军表。实际审计artifact：`83837851aab4b096d82bb4e481ceb4e0d9ea9eb6cda4eae1943eb1a5a04b1379`。
- 覆盖审核承认候选审计满足原`stopWhen`，却增加“当前正式军表是否也合法”的necessary_fact。当前正式草稿仍为空；后继方法又把冻结参考场景参与者拼成“当前军表”，连续传递`startingModelIds:null`，收到`ARMY_BUILDER_CANDIDATE_MODEL_IDS_INVALID`，三层输入修复未推进。不能只去掉null去审核一份错误身份的军表。
- 原件保留：覆盖审核`2fa6f609e05bbd793fb85979d75fda2441f9e76575fa62e65c100f7b2535b6c4`；最后错误工具`dc193a33788e2feb618bdb878a45e3c66d36cd54ede4c4054992b1ccf907aff3`。此时r0、0已提交单位、无Plan；没有走到本轮新的首次Teach比较入口。
- 针对此真实错误新增门`verify-slice272-inquiry-scope-owner-c12.mjs`：`FAIHw1/report.json` RED；`6it4xT/report.json`前两项过、后半夹具误用未投影的原始目录；沿实际请求的带validity目录纠正后，仅`--remaining`补验，`4jkUMv/report.json` GREEN。已过前半不重跑。真实付费旧回复通过产品执行器原样重验，被交回普通审核纠错，不再当作可以直接委派的查证；参考来源与空草稿身份分开。0新Provider/Native/原状态写。未买新审核、未续跑或清计数。
- 本Run真实22次模型往返，输入838610、输出22287、合计860897 units；缓存命中270080、未命中568530。均在本地冻结价格快照的peak时段，估USD0.198923880；服务商账单为准。

下一步先让这个局部审核按修好的同题合同收口，保留合法候选审计，不能重跑Builder或把错误参考军表补字段后当正式军表。随后才观察军表/Plan提交 → Teach质疑 → 新首次作者选定的具体策略比较 → 价值审核 → 方法忠实执行 → 有效结果采纳/保留。原A/B与209不恢复。真实策略有效性与完整收敛尚未证明；当前报告不是最终中文执行报告或最终流程图。

## Diff范围

### 同产品恢复接线（2026-10-27 后续轮）

上一轮属于实际进展：注册判据、首次入口及同题范围修复已取得定点证据；E7Jbhw的真实失败改变了下一动作。仅新增输入检查无法恢复已接受的错误审核，因此本轮补上产品协调器的同题恢复，而不是重开生成。

- 真实缺口：`source-revision`已返回工具工作单，但`experimentConclusion=null`；旧恢复判断仅看`evidence_ready`，误把“已列工具计划”当成“已完成事实答案”，保护了错误分支。
- 修复：inquiry stage v3只识别实际已存回复中的越权阻塞项；版本变化本身不触发重新审核。原子来源检查复用，仅覆盖审核重做。对于该明确范围错误，可退役尚无结论的委派；已完成答案、已提交战略及在途操作仍保护。恢复事务与冷启动协调使用同一判断，原回执和费用不删。
- 定点`verify-slice272-inquiry-owner-recovery-c12.mjs`：`build/slice272-inquiry-owner-recovery-c12-UkIiJm/report.json` RED → `giK2gE/report.json`唯一GREEN。真实已存状态经产品enqueue及冷协调，只替换错误分支；无新Provider/Native/生产写，正确旧审核不因版本重购。上一轮通过门不重跑。
- 真实同Run恢复：PID10536，`2026-10-27T03:53:54.462Z`，原`--resume E7Jbhw --mode editable`产品HTTP链路；03:55:17Z观察到产品停止，进程已exit0。覆盖审核实际收口，`c6a3e9f04dfdde4deb631bb31e3df8941a84f4d4945ae864a42f44b2d2b4af35`明确原候选审计已满足问题、无必要补查；采纳与部署不是该问题的缺测。随后战略作者三次仍选择已回答的问题1去审核不同的扩展候选，没有新增问题，产品停止。原合法候选审计没有重做，正式草稿仍r0。此时27调用/1113395 units，本Run冻结价格估USD0.263050536，历史另计。

涉及`roster-inquiry-review-stage-v1.mjs`、`roster-source-review-repair-handoff-v1.mjs`、`roster-workflow-experiment-owner-v1.mjs`、`roster-decision-workflow-v1.mjs`及上述具体复现脚本。无旧流程恢复，无计数清零。

### P1/P2/P5：已回答问题与新候选查询的明确交接

- 实际错误不是工具拒绝所有扩展：三次作者回复都想把1020矿候选扩展到目标规模，却在`nextInvestigation.questionNumbers`继续选已是`answered_fact`的问题1，`newQuestions=[]`。旧错误只泛称授权无效；局部纠错又只保留问题2/3，选错的问题1及其证据没有进入纠错焦点。产品已有允许临时军表/Plan的合同，不能归因为必须满预算才准提交；作者自行推迟提交的行为仍需观察。
- 修复只投影实际选择身份：统一返回所选问题/分类、当前可查问题、追加问题的下一个地址；作者命令1.7.0与纠错焦点共用。没有替模型新增问题、改分类、写Plan或放行旧错误。旧无此反馈的停点通过既有反馈恢复机制获得一次非续期纠正，旧账/原回复/失败次数保留。
- 定点门`verify-slice272-inquiry-selection-feedback-c12.mjs`：`7EJkBS` RED；`MpPU9F`第一项已过，后半夹具从精简提示取原回复而空。原文实际保存在`strategyRepairState.originalOutput`，改为读取该原件，仅`--remaining`补验，`7bhU8Z/report.json` GREEN，0Provider/Native/生产写。前项引用原通过证据，不重跑。
- 实际原产品续行：PID25337，04:08:47Z。模型一次新回复`86d2ca870dea4c5e47615b28a795f47d2e40a44a9f9e82669f7a226d88dc6917`，结果`e352717f1646c531b761966140ae722ee8fa184caf2846a58dddde35bc0d14f7`：保留问题1原事实，明确追加问题4并选择它；问题2/3由作者声明计分/部署意图，扩展候选进入新事实审核。尚未提交军表/Plan，不能把作者声明、合法性查询或纠错通过计为策略优化。原A/B/209/B r23仍停。
- 涉及`roster-workflow-fact-inquiry-v1.mjs`、`roster-workflow-author-command-v1.mjs`、`roster-workflow-correction-context-v1.mjs`、`roster-workflow-read-role-v1.mjs`和`roster-decision-product-journey-v1.mjs`。下一观察实际候选审计→军表/Plan提交→Teach及注册策略比较；不再重复本门。

### P3/P5：重复Builder候选不是新实验

- PID25337实际扩展出合法1330矿/115气、8单位27模型、9 Supply、0升级候选。原生结果`f7876ecef1ff663d2e7f706d1e2fcdc9ce478a28a654f2eac0752d4a3fe585ac`。下一方法名为`audit-expanded-upgraded`，文字说增加单位与升级，但实际参数完全相同，结果`31637fbef55c681b948201e12e983fb3c28a3041dbdc61e438db7ae8ef5285cf`，candidateHash仍为`e13f083ee7812b242231d476fb4ecec72996e7186e55891c8fe40b23c6ab82d7`。已请求安全停止并确认exit0；发现重复时已在途的后继也保留，未改其付费原文。r0/无正式Plan，没有策略改善。
- 具体缺口：既有重复观察机制覆盖空间/概率等操作，却未覆盖显式Builder审计；方法改名和口头“加升级”掩盖了参数未变。新增共享识别只接受同冻结依赖、同Builder版本、同显式candidateInput的已完成回执。隐式当前草稿、不同候选、规则/数据/版本变化不复用；不把错误/未知回执当成功。
- 工具执行器可复用原回执，标记无新测量；若整个新方法批次都是重复已完成审计，在派工具前通过普通有界纠错交回方法作者，给出实际候选、已有成本与升级数和原件地址。混有真正新操作的批次不因此整批拒绝，原有后置条件仍检查。Host不改单位/升级、不给预算豁免、不把合法性升为策略优越性。
- `verify-slice272-builder-observation-progress-c12.mjs`：`vFR8d0` RED → `YWnmQi/report.json`唯一GREEN。实际保存方法经产品角色执行器被交回纠错；候选/冻结依赖/实现变化与隐式草稿不误复用。0Provider/Native/原状态写。该门不宣称已验证所有并发缓存组合，也不代替真实作者改好参数。
- 涉及`roster-experiment-progress-v1.mjs`、`roster-workflow-read-role-v1.mjs`、`roster-workflow-laboratory-v1.mjs`及本具体复现脚本。PID33216于04:17:02Z原产品续行；作者已授权下一次明确含升级的候选调查，实际参数/结果待观察，没有恢复旧生产或对局。
- 至PID25337安全停点：40调用，新增13调用/505958units/估USD0.061569342（off_peak），本Run合计1619353units/估USD0.324619878；含旧已知估USD2.441436858，旧未知费用保留。PID33216后续另计。最终Plan与策略证据仍未验收。

`packages/roster-strategist/`：`roster-comparison-intent-v1.mjs`（注册判据/目录/对齐）、`roster-comparison-decision-test-v1.mjs`（新准入/旧读取）、`roster-comparison-observation-v1.mjs`（v6回执）、`roster-comparison-redesign-v1.mjs`（首次及重设计来源）、`roster-comparison-control-command-v1.mjs`（v6）、`roster-comparison-purpose-v1.mjs`（方法职责/历史读取）、`roster-comparison-value-review-v1.mjs`（同题审核/首次反馈）、`roster-workflow-read-role-v1.mjs`（作者输出1.22.0）。

`packages/roster-planning-workspace/`：`roster-hypothesis-cycle-v1.mjs`（首次作者调度）、`roster-decision-workspace-run-v1.mjs`（公开方法入口与首次引用）。后续定点修复涉及`roster-review-data-questions-v1.mjs`（原问题身份/禁止扩题）、`roster-workflow-read-role-v1.mjs`（实际执行器纠错接线）、`roster-workflow-read-context-v1.mjs`（参考来源与当前草稿身份）。另有三项上述定点验证脚本及本报告、CURRENT_WORK、TASKS、MEMORY。

未提交/推送、未安装、未删除、未更新官方数据。历史已知估USD2.116816980及未知费用保留；加本Run已知估合计USD2.315740860，旧未知另列，未返回费用不记为零。

## Harness闭环边界

harnessLoopUsed=true；targetGames=starcraft-tmg；promptPackRoutes为strategy_decision→comparison_decision_value→comparison_design→experiment。harnessToolsCalled：门禁仅本地接口/只读历史，真实新Run走原安全Provider/产品入口。uiTraceEvidence无，本轮HTTP同链路不冒充浏览器验收。agentDecisionEvidence为实际旧v22/207/209失败来源及新Run原件；memoryTraceEvidence为原断点字节未变/新Run无旧Plan导入。trainingTraceCandidates无，trainingTruth未批准。rollbackOrDemotionRules：判据错配、来源失效、工具缺项不执行，缺测不判结论，三轮不收敛停止。userVisibleChecks：尚无完整新军表/Plan或策略优越性证明，工程GREEN不替代产品验收。
