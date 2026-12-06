# T27 / S272：预算查询能力边界与重复观察 C23

所属 P2 分块输入、P3 确定性执行、P5 恢复。不是新 Ticket，也不是完整产品验收。

## 来源与根因

D 原 `slice272-product-generation-v645-SHfF8N` / `decision-92f6d019-8033-4b31-8d80-25900e9892f3`，r12/event2294，1030矿、0气、四单位。

- 两次作者要求删除／替换邻域，但结构化 candidateQuery 的单位／卡牌改动都是空。
- 方法分别传 maximumEvaluations=24 和省略该字段；两份真实结果 `67154a25…`、`6c5318fd…` 的 receipt 逐值一致，hash `a9ae3fb45c90daf4467a090f89053df0fae68a9d1757cd90952f3792bdbf60b5`。
- 工具确实只搜索 change_composition/add_upgrade/add_unit，排除 remove_unit/remove_upgrade/replace_tactical_card。目的文字不能扩展这个能力。
- 完整方法说明有排除项，策略侧精简 capability projection 却只说“预算邻域”，丢失这条重要边界。
- 已有完成查询复用只接 builder_audit/builder_choices，遗漏 builder_branches；因此相同分页重新进入 Native。

## 实施

1. 同一预算源模块负责默认参数规范化和 searchScope；执行器、精简能力说明、作者候选说明与回执使用它。没有新增策略排名或自动删卡／选单位。
2. 既有 Builder 观察复用接入预算查询，比较物化后的具体军表、规范化分页／深度／生成策略、冻结依赖、上下文。原始输入和回执保留，不修改付费记录。
3. 同参数命中返回原件，executed=false、newObservation=false；既有无新增观察交接能识别。调用方结果约束仍检查。
4. 变化的分页／军表／规则／Builder／算法版本不命中；过期候选／菜单保护不绕过。失败不是成功缓存。
5. 新回执标记计算版本与 Builder 数据来源。旧有明确 bounded_mutation_page 合同仅在 1.0.0 兼容路径、同源 Native 基线审表仍可验证时复用；不回填旧版本或重签旧回执。

## 定点验证

命令：`node scripts/debug-slice272-budget-query-reuse-c23.mjs <D的workflow目录>`。

- `6gdvlX`：测试夹具误把 Builder 方法挂到 laboratory，被真实执行器拒绝，不是有效业务复现。
- [wnWu05 RED](../build/slice272-budget-query-reuse-c23-wnWu05/result.json)：改用真实 Builder 入口，确认相同查询仍进入 Native 端口、策略能力投影缺少排除项。旧游标异常已由产品包装，修正夹具读取该已有结构。
- [PsgHny GREEN](../build/slice272-budget-query-reuse-c23-PsgHny/result.json)：真实两份原件＋真实产品执行器，5组检查通过：重复不重算、等价默认值／游标、后置条件、变化／错误隔离、作者及方法能力一致。

0 Provider，0真实Native计算，0生产写入；使用拒绝新计算的受控端口，绝不制造合法候选。原 workflow 字节不变。通过门不重复运行。

## 实际续行与边界

确认旧62869/63425均不存在后，从原停点同版续行：C **88043**、D **88050**，各日志 `runtime-budget-query-reuse-c23-20261029.log`。没有恢复授权参数、重置计数、改原军表／回复或重新初始化房间。PID只作定位；后续必须探活，不凭文档重启。

- C起点r8/event1508，2000矿145气8单位；完整Teach、资源解释、最终审核尚待。
- D起点r12/event2294，待策略作者；应观察是否根据真实能力选择具体改表／有价值的新查询，而非改一句描述重复原查询。
- 已accepted A/B不恢复；B50气的机会成本仍未得到新版本真实比较。E/F尚无模型调用，对局0/12。
- 正式仍2/6、T27 5/6、T23 33/36、剩余S272/S248/S249/S250四片。局部工程门不证明收敛、策略更优或完整无人干预生产；完整中文报告仍待最终产物。

## Harness证据边界

- harnessLoopUsed: true
- targetGames: StarCraft TMG
- promptPackRoutes: roster_workflow_strategy_decision / roster_workflow_experiment_design / roster_workflow_tool
- harnessToolsCalled: 同产品 builder_branches；定点门仅读取已有原件，真实续行保持产品HTTP入口
- uiTraceEvidence: 无新增浏览器验收，不把HTTP调试当截图验收
- agentDecisionEvidence: 旧D两个相同查询是真实失败；新合同模型采用尚待
- memoryTraceEvidence: 同工作流原始请求／回复、工具结果、失败、费用保留
- trainingTraceCandidates: trainingTruth=false
- rollbackOrDemotionRules: 错误复用新军表／新规则／分页、后置约束绕过、把空页当全局无解，或作者继续同参数循环，均立即停止相关执行并按来源修复
- userVisibleChecks: 真实原件身份一致、重复计算消除；实际军表/Plan产出与策略提升仍须单独证明
