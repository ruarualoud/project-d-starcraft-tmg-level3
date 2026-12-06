# C：军表与 Plan27 中文可读版

2026-11-06 · Ticket27/Slice272 · 实际产品状态 ready_for_release。

C：自写军表＋Plan，对手为 Zerg Swarm，最终 Plan27。采用三队 Marine、双 Goliath、三队 Medic 的持续作战方案；没有雷诺或 Marauder。

以下为原模型公开方案的中文整理；数值来自已保存Native审计。战略解释是模型选择，不冒充规则或实战证明。原件与全部公开Plan字段链接在文末。

## 军表

2000/2000矿，195/200气；8单位、32模型、11 Supply。

|单位身份|单位|规模|升级|
|---|---|---|---|
|player1-marine-1|marine|小|AGG-12、Bayonet、Combat Shield、Grenades - Frag、Rocket Launcher、Slugthrower|
|player1-marine-2|marine|大|AGG-12、Bayonet、Combat Shield、Grenades - Frag、Rocket Launcher、Slugthrower|
|player1-goliath-1|goliath|小|Ares-Class Targeting System、Haywire Missiles、Scatter Missiles|
|player1-goliath-2|goliath|小|Ares-Class Targeting System、Haywire Missiles、Scatter Missiles|
|player1-medic|medic|小|Stabilizer Medpacks、A-13 Flash Grenade Launcher、Advanced Medic Facilities|
|player1-branch-9a9a5c9c2009|medic|小|A-13 Flash Grenade Launcher、Advanced Medic Facilities、Stabilizer Medpacks|
|player1-branch-9a9a5c9c2009-2|medic|小|A-13 Flash Grenade Launcher、Advanced Medic Facilities、Stabilizer Medpacks|
|player1-branch-1a15f2f25a04|marine|小|无|

战术卡：barracks__tech_lab_、factory、armory、academy、engineering_bay、orbital_command。

## 为什么选这些单位与卡

以下忠实概括作者用途说明，没有补做新比较。

- 两队配满升级的 Marine：一小一大，承担占点、射击与接敌后的自保；AGG-12/Rocket Launcher/Frag/Slugthrower/Bayonet/Shield 分别有公开用途说明，但没有逐项测出收益。
- 第三队裸装小 Marine：增加独立计分体与冗余站场。
- 两台 Goliath：同样的 Ares＋Haywire＋Scatter 配置，第二台用于保留反装甲冗余；没有证明比换成 Marine/Marauder 更好。
- 三队 Medic：分别覆盖和补位，Stabilizer 为治疗用途，A-13 为 Optical Flare 距离，Advanced Medic Facilities 为 Supply Pool 作用；不能统称都是治疗加成。

- Barracks (Tech Lab)：补容量，额外移动与 ANTI-EVADE 服务 Marine。
- Factory：补 Elite 容量，Field Repair 保护 Goliath。
- Armory：机械单位进攻、防护能力，与 Marine 的生物单位增益区分。
- Academy：支援单位 CP 优惠，服务三队 Medic。
- Engineering Bay：为 Marine 增加生物单位火力、防护；r21 真实加入。
- Orbital Command：反侧边部署及移除 HIDDEN 的工具能力；r22 真实加入。

## 怎么赢

三队 Marine 是争点与主要射击单位，Goliath 清除可能将其赶离标记的装甲、多伤目标，Medic 维持模型数量。击杀分作为辅线。累计目标为第2/3/4/5轮 2/5/8/11 VP；这是模型的条件性目标，不是未来实得分。

受阻后：早期争点失败时，将 Marine 与 Medic 集中互相支援，Goliath 远程优先攻击高价值目标；取得局部火力优势后再争点。

## 地图、部署与进场

三队 Marine 前置且相互支援；两台 Goliath 位于后方或侧面；三队 Medic 分布覆盖 Marine，并提供治疗冗余。已读54×36英寸地图、双方入口、五个标记坐标及归属。计划争夺点1、3、5。

原件964仅说明一队 Marine 在特定预备队进场、对方只合法 pass 等条件下，可以在第二回合到达并争夺点1。联合查询2385探索64状态、剩8个前沿，未找到三队同时控点见证；非穷尽，也没证明不可能。计划明确保留这个未证前提。

把所购单位作为初始兵力来规划；何时从预备队进场没有完整实测。单单位预备队例子不是全军部署时间表。

## 声明的行动优先顺序

这是原Plan中的列表，未替作者补齐未列出的单位。

|次序|单位|阶段|
|---|---|---|
|1|player1-marine-1|移动|
|2|player1-marine-2|移动|
|3|player1-branch-1a15f2f25a04|移动|
|4|player1-goliath-1|移动|
|5|player1-goliath-2|移动|
|6|player1-medic|移动|
|7|player1-branch-9a9a5c9c2009|移动|
|8|player1-branch-9a9a5c9c2009-2|移动|

## 如何理解对手与反制

明确配置中的装甲 Roach/Queen 和多伤目标可能压退 Marine；Zergling、Swarmling、Raptor 等轻型群体可能以数量争点。另列“车辆为主的对手”为可选反事实，不应当成当前 Zerg 实际军表。

Roach/Queen 压点时，两台 Goliath 集中攻击，Marine 前线由 Medic 维持。轻型群体争点时，Marine 用已有武器组合打数量交换，Goliath 优先重型目标。原反制段仍有“two Marine squads”等旧措辞，原军表实际是三队；这里照实标出，不替模型改写原 Plan。

## 损失与重新规划

计划累计 Supply 损失上限为第2/4/5轮 3/6/9；不是伤亡概率预测。文本同时讨论模型移除造成争点面积、火力与指定模型升级的丢失，Goliath 损失削弱反装甲，Medic 损失削弱治疗覆盖。没有把这些损失逐项定量成预算。

未来改表若留矿，先完成有用途的合法补额；若对手没有预设的 Roach/Queen 装甲核心，重新评估双 Goliath 投资。部署段还说第二回合未建立控制就改计划。部分触发属于建军期，不能直接作为战斗中改军表的许可。

## 生成过程中实际改变过什么

r1建立1400矿初表；r4–6继续增加/强化Medic；r7缩一队Marine；r8加第三队Marine达到2000矿。r21、r22分别加Engineering Bay和Orbital Command，气145→170→195。r23–27未再改表，主要修正说明与地图证据强度。r22明确受到当时“尽量填气”的旧指令推动，因此高气支出不能完全归因于对抗Zerg Swarm。

## 我对这份产物的判断（与模型原稿分开）

治疗冗余是明确选择，但第三队Medic与替代火力/占点单位的净收益没有得到有效对照结论。地图坐标已读，但没有联合到达的可执行成功方案；长篇unknown说明不等于更好的路线。

这些是策略/表达质量问题，本文没有手改原表、原Plan、原审核或自动开启新实验。准出不等于已经证明更强。产品记录 strategyImprovementProven=false；具体来源见配套对比报告。

## 原件

- [军表与Plan完整保存稿](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-resource-author-c28-hRrUeR/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/34a2b77a455a12ecdd4d356212190d17447ab9fc10962a460d1f00476a52fcb5.json)
- [本次只读汇总快照](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-four-plans-readable-t1RiwV/C-public.json)
- workflowId：decision-37ee784a-09e2-4719-b7ed-93ee954d71d2
- Plan revision：27

更聚焦的选兵成因分析：[针对对手的实际取舍](ticket-27-slice-272-opponent-choice-analysis-2026-11-06.md)。
