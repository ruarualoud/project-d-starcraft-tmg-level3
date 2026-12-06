# 已知完整敌军与仅知子势力：军表、Plan和入口分析

2026-11-06，Ticket27/Slice272。只读比较已完成产物；未调用模型、测试、启动对局或修改原Plan。P0–P6 3/7、T27 5/6、T23 33/36，余272/248/249/250。

## 结论与比较边界

本次未知表r9与历史B2 Plan8：都是Terran Armed Forces对Kerrigan’s Swarm、Standard 2000、Hold Position，同部署记录、同地图配置和拓扑绑定、同fixtureRoot。唯一明确的输入政策差异是open_roster与unknown_roster；但代码/提示和恢复历史也不同，所以这不是严格同版本配对实验。可以比较产物，不能把所有差异归因于“知道对手军表”。

两份产品状态都是ready_for_release，均未接受开局。本次复查发现未知表Plan仍有旧章节，需先修同步缺口，不能把审核准出误作完整可用性证明。

## 军表实际差别

|项目|已知表 B2 Plan8|未知表 r9|
|---|---|---|
|预算|2000矿/115气|2000矿/120气|
|单位/模型/编成Supply|8/29/11|9/38/11|
|Marine|1大＋2小，多种武器和防护升级|4小，3队Rocket Launcher，1队Combat Shield|
|Marauder|1小，无升级|1大，Kinetic Foam/Laser Targeting Systems/Veteran of Tarsonis|
|Goliath|2小；分别承担多武器反装甲/远射与第二火力支点|1小，Haywire Missiles|
|Medic|1小，治疗与A-13功能升级|3小，都有Advanced Medic Facilities和Stabilizer Medpacks|
|英雄|Jim Raynor|无|
|卡牌|Barracks(Proxy)、Supply Depot、Factory|Barracks(Tech Lab)、Academy、Barracks(Proxy)|

已知表把预算投向双Goliath、英雄指挥和较多配装；未知表投向更多Marine独立单位、三Medic治疗和大Marauder。只是投资不同；“未知表更鲁棒”或“已知表更强”均未验证。

## Plan具体差别

|维度|已知表|未知表|能得出的结论|
|---|---|---|---|
|对手理解|提Burrow Ambush、Devastating Charge，以及Roach/Queen等反装甲目标|低置信度的近战Zergling群、远程Hydralisk群两个假设|已知表论述更具体；没有完全展开逐个对手单位的应对|
|卡牌能力|明确Proxy侧边进场与Go! Go! Go!、Supply Depot争点Supply、Factory对Goliath修复|三张已选卡的用途主要写槽位；Dropship能力虽读过，但因既定集中路线而未选|本次未知流程没有充分让卡牌能力参与塑造路线；已知版也不是所有卡都论证充分|
|获胜路线|己方/中立点＋击杀补分|己方/中立点＋机会夺对方点|大方向高度相似|
|逐轮目标|2/5/8/11累计VP|同样2/5/8/11|目标相同不是预测相同，更不是实得分|
|落后处理|第3轮末落后3点以上，转击杀Supply并收缩争点|第3轮末落后≥4，转保守守点|阈值不同但未实测优劣；未知版未提出很强的逆风翻盘方案|
|地图落实|有入口、标记坐标及单队有界路线记录；完整联合部署未证|r8写了各轮争1/3/5，再伺机争2/4；没有联合到达/交换实验|未知版更细的文字分配，不代表几何验证更充分|
|损失预算|R2–R5累计Supply上限2/4/6/8|2/3/4/5|未知版声明更保守，不是更低伤亡的计算结果|
|激活安排|列5个单位，实际8单位|列7个单位，实际9单位，新增两Marine未同步|两版均有计划维护深度不足，不能归因于信息边界|

这里的卡牌/能力解释是保存Plan的说法；本次未更新或重新核验官方规则。

## 为什么初稿容易保留：已证实的工程原因

未知表初始marine_1、marine_2、marauder_1、medic_1全部保留至r9，主要增量为加单位、扩规模和升级。r2/r3/r4/r6采用同一mixed_breadth_first_v4预算菜单。四份实际回执都声明：

- includedOperations: change_composition、add_upgrade、add_unit。
- excludedOperations: remove_unit、remove_upgrade、replace_tactical_card。

这意味着常用工具返回的是补预算候选，而不是完整策略重构候选。Native会审计合法性，但不会评选最优策略。作者有另一条自由编辑路径：editable允许unitIdsToRemove、unitsToUpsert和tacticalCardRecordKeys；r5也确实换了卡、删了一个升级，所以并非硬锁第一轮。

然而“可自由改”不等于“实际会比较替换”。本次主要菜单没有删除/替换，作者不断在初稿周围补齐，因此有工程造成的初始方案锚定。B2也保留了初始单位骨架，仅缩两支Marine规模并加入新单位；这个问题并非未知军表独有。

代码：packages/roster-strategist/roster-budget-branch-query-v1.mjs的searchScope/生成说明；roster-workflow-draft-v1.mjs的editable和删除/卡牌提交入口。

## 本次复查新增的确定性质量缺口

未知表r9仍保存：

1. reinforcementPolicyText：“后续补足410矿时优先增加Core/Support单位……”；实际r6已经2000矿。这是r4阶段留下的构造说明。
2. lossConsequencesText：“当前军表起始9 Supply（Marine×2……）”；实际为4支Marine，Native编成汇总11。
3. activationOrder只有7单位，新加的第三/第四Marine在objectiveControlText出现，但未同步动作优先安排。允许局部激活计划，但这里没有说明遗漏单位将何时行动。
4. 局内触发仍提增加支援单位、调整升级选择，未区分下一次写表建议与本局合法重规划。

第1/2条是当前事实过时；第3/4条是计划交接/阶段语义缺口。原终审没有完整发现它们。原件不手工修改，不把旧的ready记录删除或补造成通过；下一开发应先修这一责任链，再沿产品流程修订。

## 是否增加入口：建议

### 必须先修：改表后的Plan影响投影

同一军表提交输出具体差异：单位加入/移除/规模与配装变化、预算变化、卡牌能力变化。工程生成当前事实及受影响段落；作者只重规划相关职责、部署、进场、激活、损失和反制。纯数值从Native投影，不要求模型抄写。仍需显式区分建军期、锁表后及局内。

验收：用本次r5→r6的真实变化，证明最终Plan不再留下410矿/旧两Marine与9Supply，并对新两Marine给出安排或明确保留条件；不得靠审核器追加无穷策略要求。

### 建议补入口一：按卡牌能力提出组合候选

放在现有作者/Teach和候选工具中。作者可先选一个目标/能力组合，例如侧边进场争点、额外移动、机械维修、治疗覆盖，再让工程把对应单位/卡牌/资源前提组装为Native可审计候选。不是强制先买卡，也不是给某能力固定策略加分。

验收：同一初稿可以形成至少两种合法路线候选，卡牌能力、受益单位、使用条件和代价可见；模型可保留原案，但要区分没比较与已有证据不值得换。

### 建议补入口二：替换/重构候选

扩展现有budget-branch/candidate_context能力与作者可见菜单，不另造一套实验生成器。支持删单位/删升级/换卡与相应补位，作者限定想解决的问题、可动部分和需保留约束，有限搜索/Native审计返回候选。满2000矿不关闭重构窗口；完成预算不等于完成策略评估。

验收：从本次三Medic方案生成一个删一Medic再分配资源的合法候选；能查看差异与取舍，也能有依据保留三Medic，不强迫替换。不得用“该页没有”证明其他方案不存在。

### 产品页面与后续阶段

现有写表入口已经有“知道完整军表／只知道子势力”选项，本次已通过同Web/App HTTP入口跑通未知表生成，无需再造独立写表页面。后续真正有用的是“锁表后公开对手→只修Plan”的产品阶段；原信息边界方案已有记录，本次未实现或验证该阶段。

优先顺序：Plan同步缺口 → 卡牌组合与替换候选两个入口 → 同版本已知/未知各新生一次（旧B2保留作参考） → 后续对局。此次只完成分析，不自行开始新生成或修改原Plan。

## 可读原件

- [已知表B2](ticket-27-slice-272-B2-plan8-ready-2026-11-06.md)
- [未知表完整成型过程](ticket-27-slice-272-unknown-roster-formation-r3-readable-2026-11-06.md)
- [既定信息边界方案](ticket-27-slice-272-information-boundary-and-data-refresh-plan-2026-11-06.md)
