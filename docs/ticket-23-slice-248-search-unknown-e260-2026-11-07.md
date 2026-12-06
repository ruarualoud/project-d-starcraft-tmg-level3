# T23/S248 · E260：有限摆放搜索不能证明候选非法

2026-11-07。状态：源修复与受影响产品调度验证通过；真实续行尚未开始。

真实失败是 R1-Daybreak r21→r22：五个 deploy 候选分别搜索失败，Host 把它们加入 unavailableCandidateIds，过滤到只剩 Pass 后替模型完成动作。唯一保留的失败回执为 unknown / RULES_QUERY_NO_LEGAL_FORMATION_OPTION；这不是穷尽不可行证明。模型最后一次公开回复还明确表示该未知不支持改选 Pass。

修改 packages/online-agent-session/live-flash-decision-port-v1.mjs：保留全部未被确定性证明排除的候选；旧 unavailable 字段仅作历史，原样保存；新增按候选＋查询参数绑定的失败记录；将未知搜索及范围送回 Planner。模型可改摆放意图、换动作或主动 Pass。队形和资产摆放共用回交函数。完全相同状态/参数的失败搜索复用原结果，通过既有纠错计数防止无进展重复，不重复计算、不清计数。只有原有确定性冲锋距离下界排除仍能影响自动唯一动作判定。

消费端：decisionInputForChoice → Planner/Action prompt 与候选归一；completeCurrentSingleton → 自动生命周期动作；formation/asset 两个 Host 强制查询分支 → returnPlacementSearchToPlanner → commitChoice 持久化 → 下一 Planner 请求；冷恢复重用同一状态。未改 Rules、地图、军表、Skill 或策略评分。

证据目录：/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice248-search-unknown-e260-Fb9Gaw

- red/result.json：真实原件隔离复现，错误地零 Provider 请求自动 Pass。
- legacy-green/result.json：正式 decide 入口到 Planner 请求；五个候选＋Pass 全部送达，五条旧失败作为未知，冷读保留。
- return/result.json：formation 原失败回执重放，以及 asset 明确工具异常注入，均从 Action 前置查询回到 Planner；冷读后同意图重复不再查询。0外部模型、0Native执行、0原房写入。
- 两次夹具错误单列：候选投影为 finiteActions/parameterDomains 对象而非数组；增量 Planner 需原 currentPlan 基底。修正夹具后余项通过，不计产品修复。已通过门不重跑。

影响：R1-DS、R1-K3 未触发该排除分支；可同房续行。固定敌军组最早 r16；换图组最早 r13；须保留合法前缀后产生新后续，旧后续只作工程错误记录，不作干净策略比较或训练材料。工程暂停已保留各原账和原房，不是 DS 额度耗尽。

未完成：受影响两组的安全前缀分支与真实新动作；五组终局仍0/5。T27/S272 5/6，P0–P6 3/7，T23/S24833/36。


## 2026-11-07 00:04Z 同产品前缀恢复已完成

固定敌军原r16、Daybreak原r13之前的有效动作保留；后续受错误搜索过滤影响的旧动作只留作故障/费用记录，不作为正式策略或训练数据。新分支并非重新生成军表或Plan。

恢复缺口在正式server/runner与versioned-room-memory-handoff-v1统一修复：继承原decision_workflow/冻结地图/军表/Provider；按最后已执行自方回执读取完整Plan和futureActionPlans；普通resume不再重放fork；冷分支从原Provider库继承interaction mode；前缀所有六类截图保持原字节、不重复动作。

工程证据：build/slice248-search-unknown-e260-Fb9Gaw/prefix-result.json及cold-resume-result.json均ok；两组16/13动作、96/78截图引用逐字节核对、0新Native动作、0外部模型调用。known-full-plan-preservation.json两席10组Plan字段完全一致，origin及新room绑定正确。首次两次冷验证分别定位缺interaction-mode来源与旧完整Plan缺失；第三次完成，两组均通过，不重复已过门。旧失败、请求、计数、费用保留。

此证据证明受影响恢复路径，不证明真实模型随后策略效果或最终五局完成。DS原r158、K3原r25没有历史候选排除，可同房续行；Daybreak排队，Daelaam仍等E252限定余项许可。


## 00:08Z 真实后继已落地

固定敌军新分支r16真实Hydralisk搜索返回unknown/NO_LEGAL_FORMATION_OPTION，Host完整保留candidate、参数、原回执和provesNoLegalAction=false并回交Planner；模型改选Corpser，下一搜索exact、instantiate exact，正式r17 deploy已apply且replayMatchesCurrent=true。实际收据bf4bb6524e0141840eee2e24b55015fc443203e3bd417fb2180b329ad58c3403；截图0113-r017已目视。见同证据目录live-known-return-result.json。只证明这一真实选择闭环，不证明后续全部搜索或胜率。

K3 E257原房r25的受控恢复同样真实完成r26 finish_activation/medic_1，收据c528795dc5b41d968be2086eddc8944da32784daa56fda5c0f124d0bd3f44de5、回放一致；保留两次旧超时和未知费用。matrix/R1-K3/e257-recovery-outcome.json，不据一次成功宣称全部请求稳定。
