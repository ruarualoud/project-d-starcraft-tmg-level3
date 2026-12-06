# D：军表与 Plan31 中文可读版

2026-11-06 · Ticket27/Slice272 · 实际产品状态 ready_for_release。

D：自写军表＋Plan，对手为 Daelaam，最终 Plan31。采用四队小 Marine、两队小 Marauder、一台 Goliath、一队 Medic；没有雷诺。

以下为原模型公开方案的中文整理；数值来自已保存Native审计。战略解释是模型选择，不冒充规则或实战证明。原件与全部公开Plan字段链接在文末。

## 军表

2000/2000矿，110/200气；8单位、32模型、9 Supply。

|单位身份|单位|规模|升级|
|---|---|---|---|
|player1-marine-1|marine|小|AGG-12、Bayonet、Combat Shield、Grenades - Frag、Rocket Launcher、Slugthrower|
|player1-medic|medic|小|Stabilizer Medpacks、A-13 Flash Grenade Launcher、Advanced Medic Facilities|
|player1-branch-1a15f2f25a04|marine|小|AGG-12、Bayonet、Combat Shield、Grenades - Frag、Rocket Launcher、Slugthrower|
|player1-branch-1a15f2f25a04-2|marine|小|Bayonet、Rocket Launcher、AGG-12、Combat Shield、Grenades - Frag、Slugthrower|
|player1-marauder-1|marauder|小|Kinetic Foam、Laser Targeting Systems、Veteran of Tarsonis|
|player1-branch-5face6a22dd6|marauder|小|Kinetic Foam、Laser Targeting Systems、Veteran of Tarsonis|
|player1-branch-1a15f2f25a04-3|marine|小|Bayonet、Combat Shield、Rocket Launcher、AGG-12、Grenades - Frag、Slugthrower|
|player1-branch-a778b39cffc2|goliath|小|Ares-Class Targeting System、Haywire Missiles、Scatter Missiles|

战术卡：barracks、barracks__proxy_、barracks__tech_lab_。

## 为什么选这些单位与卡

以下忠实概括作者用途说明，没有补做新比较。

- 四队小Marine：均带六项升级，增加独立争点单位与射击/接敌能力；具体哪些队守哪点、哪队预备，没有写完整。
- 两队小Marauder：Kinetic Foam、Laser Targeting Systems、Veteran of Tarsonis，公开理由分别是生存、远程威胁与标记区域防护，支援对装甲交火。
- 一台Goliath：Ares＋Haywire＋Scatter，补充反装甲；对空不是当前对手已证需求。
- 一队Medic：Stabilizer、A-13、Advanced Medic Facilities，支援Marine；没有声称测量出这些升级的具体收益。

- Barracks：补Core容量，Go! Go! Go!支持前移。
- Barracks (Proxy)：补Core容量，额外移动及侧边部署。
- Barracks (Tech Lab)：补Core/Elite容量，额外移动及首件远程武器ANTI-EVADE。

## 怎么赢

四队 Marine 主要守己方点1、3，以击杀敌方 Supply 为辅。第2/3/4/5轮累计目标2/4/6/8，只计算持续占两点的条件性收入，没有计入击杀分和对手控点带来的净影响。

受阻后：第二回合无法到达或守住点1、3，就切换为集中歼灭敌方 Supply 的消耗路线，并依据实际控制状态重写得分计划。

## 地图、部署与进场

Marine与Medic中央集结，四队Marine及两队Marauder集中支援点1、3，Goliath提供反装甲支援。由于没有收到第二路线的证明，模型选择不分兵。组件用途中仍残留“争夺点5/第二路线”的条件措辞，应与当前集中方案区分。

已读地图大小、入口、标记位置。四队Marine分别到点1和点3的单队路线都有有限条件见证；但联合查询200状态、2000状态均未找到同时到达控点的见证，仍有未搜索前沿。模型正确没有把unknown说成不可能，但“未证明第二路线→不分兵”的选择可能偏保守。

原Plan写全军由红色入口部署，不声明场外预备队；Proxy卡另有侧边部署用途。完整何时由哪队兑现该能力，没有形成逐单位安排。

## 声明的行动优先顺序

这是原Plan中的列表，未替作者补齐未列出的单位。

|次序|单位|阶段|
|---|---|---|
|1|player1-marine-1|移动|
|2|player1-medic|移动|

## 如何理解对手与反制

明确对手为Artanis、两队大Stalker、两队Zealot、三队Adept、两队Sentry，关注Blink/Path of Shadows转点、Zealot接近、Adept射击与Sentry护盾/力场阻路。

Stalker/Zealot压点时由Marine守位、Medic维持；装甲单位上前时用两队Marauder反装甲；Goliath补充反装甲。对空仅作为未来条件，因为当前参考对手不展示空军。

## 损失与重新规划

只列到第5轮最多计划损失6个Marine模型，没有完整的全军损失预算。不能与其他组的Supply预算直接按数字大小比较。

第二回合不能到/守点1或3时改为击杀线并重审方案；若出现第二路线的可达证据，重新考虑Marine/Marauder分兵并恢复点5争夺。原触发也夹带重新看建军预算的内容，需与局内动作区分。

## 生成过程中实际改变过什么

r1从490矿的Marine＋Medic起步；r4–20通过合法候选逐步补单位、卡片和升级，r20达到2000矿。r21–31军表不变，多次调整路线声明、证据范围、对手描述和组件用途。16次armyChanged包含初建与补预算，不能算16次策略提升。

## 我对这份产物的判断（与模型原稿分开）

仅列Marine1→Medic的两步移动优先次序，未覆盖8个单位的整体协作。保留90气的理由是加卡不增加新计分体，但这没有定量评估已有单位增益；“已花满2000”也不能单独论证现有升级优于替代。联合路线仍未证。

这些是策略/表达质量问题，本文没有手改原表、原Plan、原审核或自动开启新实验。准出不等于已经证明更强。产品记录 strategyImprovementProven=false；具体来源见配套对比报告。

## 原件

- [军表与Plan完整保存稿](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/cb0dc518a9c03d395cc6173b9ba681243b3c589e65bbf7f57856220a43b86091.json)
- [本次只读汇总快照](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-four-plans-readable-t1RiwV/D-public.json)
- workflowId：decision-92f6d019-8033-4b31-8d80-25900e9892f3
- Plan revision：31

更聚焦的选兵成因分析：[针对对手的实际取舍](ticket-27-slice-272-opponent-choice-analysis-2026-11-06.md)。
