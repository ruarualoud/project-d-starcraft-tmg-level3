# Ticket 23 / Slice 248 — 原房 r123 Worm 火力语义与慢资产搜索

状态：**原 Standard-2000 无赛前计划 A-A 房间停在动作 116、revision 123、Round 3 Movement、player2**。Room 未接受动作 117；高风险语义纠错已经达到该 choice 的三轮收敛上限，本轮不再自动追加付费请求。Ticket 23 保持 **33/36**，余 S248 全局、S249 复盘、S250 汇总。

## 已执行与策略观察

原房连续执行到动作 116：player2 Swarmling 通过 `resolve_battlefield_asset_ability` 放置 Creep Tumor，Apply/Replay/截图完成。该动作从一次 Planner 决策到完成约 **873.3 秒**；其中 `decision_port_complete` **785.4 秒**，Preview **19.9 秒**、Apply **20.9 秒**、Replay **25.3 秒**。5 次模型调用记录在该动作内，期间 Planner 第 3 次付费回复 19:12:53Z 到 Action 第 1 次付费请求 19:22:48Z 有约 **595 秒**非模型请求窗口；此窗口有 6 项空间/资产查询。`legal_asset_placement_options` 回执为 231 尝试、134 便宜预筛、97 精确 Rules 实例化、96 战略候选池、最终 6 方案。现有只读 r122 诊断脚本扩为可指定 revision/预期方案，同房复现资产搜索超过 60 秒而被子进程超时停止，Provider 0、Room mutation 0。**尚未证明**这 595 秒全由资产搜索造成，也没有完成优化；不得把性能问题记作已解决。

动作 117 的已付 Planner 在六次 planning 调用后 `LIVE_DECISION_PLANNER_DID_NOT_CONVERGE`，Room 保持 revision 123。保存的最后公开材料明确承认 Raptor 与 Queen 处于 Terran 已确认当前静止火力之内；另一句却称 Omega Worm 对四支可见 Terran 的当前入射 profile count 为 0。相同冻结 revision 的原始关系回执 `7d01cac6…` 实际给 Worm 列出 Marine 1 的 AGG-12/Rocket Launcher、Marine 2 的 AGG-12/Rocket Launcher，以及 Goliath 1 的 Scatter Missiles，当前静止 profile count 分别 2/2/1。这里是**模型读错权威事实**，不能自动改写为安全或提交动作。

同时旧语义检查器把分号后的“Entry Edge 在当前火力带外”这个空间点论述，当成所有己方单位的无火力断言，反馈了 Raptor、Queen 等 27 条混杂边；它却没识别前半句明确的“zero incoming current-round profile counts”。保存原答的聚焦门先红：错误地只在分号后触发全军范围。现只改该检查器：单位火力闸不把 Entry Edge/placement point/token coordinate/anchor point 当作所有单位；识别明确的入射 profile count 为零；保留原正向否认、己方 outgoing 与真实反例。原样本一次绿，反馈仅含 Worm 的 3 条已确认入射边，假称 Raptor 不受敌火仍被拦。语法/差异门聚焦通过；Planner 本地语义版本 v16→v17，以便未来**显式恢复**时重验已保存回答，不重用旧错误反馈。未发新 Provider 请求，未重新执行旧局动作。

后续：先隔离量测资产搜索 97 次实例化与战术投影各自的耗时，找到可保持精确 Rules/策略候选的等价加速；对当前 High 则需一次新的、有明确 Worm 回执的模型语义纠正或用户明确采用别的合法选择。不得抹掉旧付费回答、重掷或跳过 High。就本轮三轮收敛约束，**此处停止 T23 原房推进并报告**。

Harness 记录：`harnessLoopUsed:true`; `targetGames:[starcraft-tmg]`; `promptPackRoutes:[opponent_prompt,planner,action]`; `harnessToolsCalled:[same-room LegalSpace, space.inspect_relationships, legal_asset_placement_options, Rules Preview/Apply/Replay, saved-choice local inspector]`; `uiTraceEvidence:动作116截图与 failure screenshot，117 无 Apply`; `agentDecisionEvidence:Worm 零入射断言与回执矛盾，Raptor/Queen 火力承认保留`; `memoryTraceEvidence:Round3 连续本局计划及同房保存回复，未晋升`; `trainingTraceCandidates:false`; `rollbackOrDemotionRules:任何与 Worm 当前射击回执矛盾的安全论述继续 High，不交接动作或 Skill`; `userVisibleChecks:116 Apply/Replay，117 High 停，聚焦原样本纠错门一次红→绿`。

截至失败检查点累计 **303 次模型调用 / 32,530,110 reported units / 估算 ¥53.974881**；动作 116 后至失败新增 6 次 / 892,290 units / 估算约 ¥1.200534。费用是本地价格表估算，不是账单实扣。T27 的零付费写表重放与 K3 地图工作树互不改变此房间。
