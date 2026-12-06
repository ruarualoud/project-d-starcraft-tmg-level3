# Ticket 23 / Slice 248：计分、部署 Supply 与队形评分描述修复

日期：2026-11-09。状态：本轮源码修复及相关工程门通过；尚未向运行中的对局加载，也未调用真实模型验证策略变化。Ticket 23 仍为 33/36，剩余 248/249/250；Ticket 27 为 5/6，Slice 272 未收口，P0–P6 为 3/7。

## 结论与来源

分数描述确实存在误导，不只是数值本身。战报 1 的 Raptor r30 公开理由引用“最高 solver score 306.10”支持所选位置，但其领队从 y=4.37 英寸变成 y=4.00 英寸，后退 0.37 英寸；目标为 (42,12)，所选队形没有模型进入目标 3 英寸，原生资格仍为不能争点。这里的 advance 衡量跟随模型相对领队的队形方向，不代表整支单位向任务推进；敌方距离也不等于预计受伤或安全性。不能把这些布局指标加权后当成战略收益。

旧模型还宣称所选项有最佳敌方间距，而保存候选中存在更大的间距。这是公开回复中的判断，不是工具事实。此次修复不会替模型规定一定进攻、一定冒险或一定选择某个候选。

同时，不能把留守完全归因于分数：该次返回的六个候选都靠后。保存搜索记录中有 48 次连续性拒绝、49 次地形路径拒绝，49 次绕路尝试均未得到接受路线，搜索结果本身仍标明可能存在更优候选。这是有界搜索结果，不是对整个合法位置空间的不可达证明。尚未做新模型对照，不能声称去分后已改善交战意愿。

原核查见 [两战报留守/增援/Supply 记录](../build/r1-battle-matrix-e242-AcuVPu/battle-report-unit-supply-review-20261109/review.zh-CN.md)。

## 修改与消费入口

| 问题 | 修改 | 受影响入口与边界 |
|---|---|---|
| Impact 造成 Supply 损失却未归属得分 | 共享 loss ledger 识别 impact_damage，以事件攻击方归属，仍要求目标一致和真实移除证据 | Native 伤亡结算、任务计分；自伤、连续性移除、无移除、目标不符仍不计敌方击杀分 |
| Medic 带部署减免、池余额 0，却被误认为不能进场 | Native 与查询共用有效 Supply 投影，部署域显式提供 requestedSupply、poolRequirementSatisfied 和来源 | 实战部署域、Planner、预游戏场景 availableUnits；池成本与占点 Supply 不混用，满足池额度不代表几何和窗口也合法 |
| 求解分和描述被当成战略价值 | 模型侧去除 solverScore、Pareto 排名，保留候选 ID、完整坐标和测量事实；澄清 advance、距离、接近目标的含义 | 同步/异步队形查询、实战 Action 两种接口、历史工具回复出站投影、Teach 候选修复投影 |
| scoreOrPositionValue 混合真实得分与估计 | 改为描述任务/位置后果，区分已授予 VP、条件性未来 VP、物理位置变化，不创造综合效用分 | Planner/Action 需求和工具 Schema；Pass 必须考虑参数化动作域，不能只数有限动作 |

内部摆位仍保留模型选择的目标权重，用于排列跟随模型；没有把它们当作胜率、任务得分或替模型做战略选择。此次没有改搜索候选顺序或摆位算法，也没有给输入强塞“应主动交战”的策略。

## 实际工程证明

所有检查均只针对本轮具体缺陷，没有全量重跑。

1. 保存的真实 r232 前态：当前 Native 实例化同一伤亡选择并执行，伤害/移除不变，新增正确攻击方 +1 Supply VP；原房只读。
2. 原生任务 prepareScore→apply 消费修复后 ledger。此处使用保存控制结果的隔离计分夹具，不冒充整局重放。
3. 三条原 Impact 事件分别正确归属 1/2/2；四类反例仍拒绝错误归属。
4. 保存的 R2 前态经 Native 完成激活与对手 pass，三个 Medic 在余额 0 时仍显示自身费用 0、池条件满足。隔离负例同时移除真实升级名和装备后，非零费用部署被拒绝。
5. 保存的 Raptor 六选项：过滤后全部 ID、模型坐标和原测量值保留，旧回执原件不变。共享摆位生成器在两个真实锚点修改前后得到相同完整位置。
6. 外层 live decide 到实际 Planner 请求：三 Medic 的费用 0/余额 0/足够 true/原 baseSupply 1 及来源确实送达。
7. 外层 live decide 到实际 Action 请求：JSON 与 Native Tools 两模式均送达六候选，旧工具续接消息不泄漏总分或 Pareto 排名；冷读保留旧付费请求、回执和费用。

预游戏入口已接共享投影，但没有重跑整套 Teach 生产流程；不把局部工程通过当作新的军表/Plan 生产准出。

- [汇总结果](../build/systematic-repair-20261109/score-supply-formation/final-result.json)
- [核心定点结果](../build/systematic-repair-20261109/score-supply-formation/green-result.json)
- [Planner 实际出站请求](../build/systematic-repair-20261109/score-supply-formation/captured-planner-prompt.json)
- [Action JSON 实际出站请求](../build/systematic-repair-20261109/score-supply-formation/captured-action-prompt-json_channels_v1.json)
- [Action Native Tools 实际出站请求](../build/systematic-repair-20261109/score-supply-formation/captured-action-prompt-native_tools.json)

外部模型调用为 0，原房写入为 0。验证期间修过三处夹具问题：旧动作传输身份、负例未完整移除升级装备、误取已完成 Action 之后的截点。失败证据保留；最后一种早期计数器中的 modelCalls=1 实际是被阻止的查询桩，不是外部模型调用。没有删除失败来凑通过。

## 本轮 diff 摘要

- rule-atoms/official-supply-loss-ledger-v1.mjs：补 Impact 归属。
- product-composition/official-selected-roster-spatial-action-runtime-v1.mjs：统一部署成本事实及 Native 判断。
- online-agent-session/formation-decision-facts-v1.mjs：新增共享出站事实投影。
- online-agent-session/legal-formation-search-v1.mjs：移除暴露给模型的总分和排名，保留摆位计算。
- online-agent-session/live-flash-decision-port-v1.mjs：全部候选投影、两种 Action 工具续接、评分措辞及部署/Pass 说明。
- roster-strategist/roster-teach-query-recovery-v1.mjs：旧候选回交同样不带总分。
- roster-strategist/pregame-scene-laboratory-v1.mjs：显示共享部署 Supply 事实。
- scripts/verify-ticket-23-slice-248-score-supply-formation-v1.mjs：三个已复现缺陷的定点回归。

生产改动文件均位于 packages 下。[逐文件本轮前后版本](../build/systematic-repair-20261109/score-supply-formation/change-manifest.json) 用本轮开始前副本计算，不混入工作树已有历史修改。此前 Daelaam 资源描述否定识别修复保持原样。

## 后续加载边界

本轮仅交付已验证代码，尚未加载到在跑房间，也不重算旧签名战史。部署域元数据和计分语义均有变化：续跑时必须在动作边界使用既有版本化运行时/续行机制，保留旧执行器来源与旧结果，重新取得当前菜单，不能混版热替换旧回执。

下一项为同一保存局面的真实决策对照，观察选点与公开理由是否变化，再按版本化边界续行。真实策略改善、完整 Teach 和整局新计分均未在本轮证明。原战报的 15:6、12:12 仍是原程序结果；此前静态补记 15:9、12:14 仅是修正漏记的账目，不是重跑胜负。
