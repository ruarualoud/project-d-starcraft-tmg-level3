# A/B 正式方案、Teach 前后变化与实验阅读入口

2026-10-30 · T27 / S272 · P4/P5/P6。本文只读原产物，不修改已接受的军表、Plan 或审核记录。

## 先说结论

**确实增加了公开的策略论证和部分可执行细节，但没有证明这些多轮过程让策略更强。** A 的提升主要是明确到达条件、损失预算与组件理由；B 额外补了具体争点分工、对手假设、反制和替换预案。两组在首次正式提交后都没有改军表；大量后续轮次是工程修复、补来源和纠正过强结论，不应全部算“更深入的战略思考”。

正式状态：A r5、B r8 均有产品 acceptance、合法 2000 矿和六域审核通过记录；两份回执同时明确 `strategyImprovementProven=false`。这不是无人干预稳定性证明，也不是完整对局效果证明。

本次导出核对发现：**审核通过仍有论证缺陷**。A 原有错误见下；B r8 摘要仍把 Academy 的“提供 Support 2 槽位”说成“需 Support 槽2”，且用“没有证据证明替换更优”回答“为何不追加一张可负担卡”，比较对象并不完全一致。原文保留，不能由报告代替作者改好。

## 1. 对照方法：不是严格无 Teach 消融实验

本次逐值比较同一条轨迹中的 **r1 首次提交 → 最终正式版本**。事件记录显示两组 r1 提交前没有已保存的 `local_teach` 结果；但初始作者都已读取规则/Skill，B 尤其已做多轮查证和工程恢复。因此这是“首份 Plan 与后续 Teach＋审核＋修复的合并效果”，不能把效果全归给 Teach，也不能冒称独立重跑的无 Teach 对照。

| 可观察项 | A：r1 → r5 | B：r1 → r8 |
|---|---|---|
| 军表 | 完全不变；本就固定表 | 完全不变；允许改表但提交后未改 |
| 获胜主路线 | 原本就有争己方1/3、中立5与杀伤备用路线；未换路线 | 原本就有双大Marine占点、Goliath支援；未换主路线 |
| 目标分数 | 从未声明补为 R2–R5累计2/5/8/12 | 从未声明补为2/4/6/8 |
| 损失上限 | 补累计3/8/12模型上限 | 补到R2损失最多2 Supply、到R4最多5 |
| 实际地图理解 | 将泛泛争5改成指定大Marauder在有限条件下R2 Assault到达见证 | 补Marine各守1/3、第二波争5、后排火力与路线/静态底盘见证 |
| 行动顺序 | 初稿已有9单位顺序；最终顺序未改 | 初稿空，后续补8单位顺序，但不是逐阶段完整合法日程 |
| 对手与反制 | 两个假设、两个反制前后逐值相同 | 空 → 虫群冲点、耐久Roach、Hydralisk远射三假设与对应反制 |
| 备选和机会成本 | 12项组件理由扩展，但仍夹有错误规则理由 | 两个补位单位的取舍、30矿再投资预案、未花50气理由；最后一项仍不够充分 |
| 比较实验的结论 | 支持单单位条件性到达；未比较两套整军开局孰优 | 一次火力结果被错误当成替换比较，后续撤回过度使用；没有证明补位Goliath优于Marine |

**判断：** B 的“明确对手会怎样、我如何应对”确实比初稿多，A 的地图计划也更具体。这是有价值的内容进展。但“内容更完整”“更少越界宣称”“胜率更高”是三回事，当前只支持前两项的部分结论。

## 2. A：先看正式方案，再看它怎么形成

[A r5 中文完整方案](ticket-27-slice-272-A-r5-readable-plan-2026-10-29.md)包含9单位、升级、12项组件理由、部署、分数目标与反制原文。

| 步骤 | 实际做了什么、为何 | 实验/证明范围 | 原请求与公开回复 |
|---|---|---|---|
| r1 | 固定表初步Plan：Marauder前排、Marine/Medic中排、Goliath/Raynor后排，争1/3/5 | 当时没有分数日程和损失上限 | [r1](../build/slice272-ab-reading-X5mq3E/A-stage-01.json) |
| r2 | 接Teach质疑；作者自行声明目标分数与累计损失上限 | 它们是作者风险偏好，不是未来实得分/伤亡预测 | [r2](../build/slice272-ab-reading-X5mq3E/A-stage-02.json) |
| r3 | 发现“全军R2到达历史”超出工具能力，缩小声明，授权单单位时序查询 | 不能靠缩措辞假装已测全军 | [r3](../build/slice272-ab-reading-X5mq3E/A-stage-03.json) |
| r4 | 采纳大Marauder到中立5的R2 Assault见证，指定领先争点单位 | 无对手干预、指定先手分支；不是最早到达、整军日程或实得VP | [r4](../build/slice272-ab-reading-X5mq3E/A-stage-04.json) |
| r5 | 为12项组件补“为何选它、为何不选替代、如何协同” | 只改用途文字；主路线、反制、激活顺序未变 | [r5](../build/slice272-ab-reading-X5mq3E/A-stage-05.json) |
| 最终保留 | 不再把“先守1/3还是直冲5”升级成没有适合指标的整军实验，保留未测与重开条件 | 有依据结束调查，不等于证明当前开局最好 | [作者](../build/slice272-ab-reading-X5mq3E/A-stage-18.json)／[收尾审核](../build/slice272-ab-reading-X5mq3E/A-stage-19.json) |

关键实验证据：

- [计分来源144](../build/slice272-ab-reading-X5mq3E/A-evidence-144.json)：规则事实与作者目标分数分开。
- [路线202](../build/slice272-ab-reading-X5mq3E/A-evidence-202.json)：栅格路线见证，不等于实际移动/部署许可。
- [单单位时序313](../build/slice272-ab-reading-X5mq3E/A-evidence-313.json)、[回执视图314](../build/slice272-ab-reading-X5mq3E/A-evidence-314.json)、[确定性测量索引355](../build/slice272-ab-reading-X5mq3E/A-evidence-355.json)：同一有界实验的不同投影，不是三次独立验证。

A 仍需讨论的理由问题：

1. 原文称冻结虫族对手有机械目标，但实际对手没有 mechanical 标签。
2. 把 AGG-12 / Rocket Launcher 说成一次性反装甲替代，原冻结文本不支持该组合说法。
3. r5 加了很多“为什么”，但有些论证在为固定军表事后合理化，而不是以实测比较排除备选。
4. 声明累计损失上限有利于后续监控，但3/8/12这些数值本身没有伤亡概率模型支撑。

## 3. B：最新正式军表与 Plan r8

不是旧r5报告。当前是可修改军表模式的最新r8，2000矿、150/200气，剩50气作废；8单位。大规模/小规模指单位编制，不自动等于底盘大小。

| 单位 | 编制 | 升级 | 模型给它的用途（中文摘要） |
|---|---|---|---|
| Marine 1 | large | Combat Shield、Grenades–Frag、Rocket Launcher、Slugthrower | 主占点身体，优先标记1 |
| Marine 2 | large | 同上 | 第二主占点身体，优先标记3 |
| Goliath 1 | small | Ares、Haywire、Scatter Missiles | 后排远射，清除敌方得分单位 |
| Goliath 2 | small | 同上 | 第二火力线，支援另一大Marine |
| Jim Raynor | small | C-14 rifle | 第二波机动支援/反制精英 |
| Medic | small | Advanced Medic Facilities、Stabilizer Medpacks、A-13 Flash Grenade Launcher | 保大Marine，避免自身暴露 |
| 额外 Goliath | small | 无 | 第三远射平台；支援/争夺而非单独计分保证 |
| 额外 Marine | small | 无 | 廉价多模型补位身体，6模型、1 Supply；支援第二波 |

战术卡：Barracks (Tech Lab)、Factory、Supply Depot、Armory。具体完整原名及实例ID以[正式表与Plan](../build/slice272-ab-reading-X5mq3E/B-accepted.json)为准。

### 它准备怎么打

- 两个大Marine争己方标记1=(12,24)、3=(36,24)；Goliath在后方支援，Medic跟随。Raynor、额外Marine/Goliath第二波争中立5=(27,18)。不轻易深入敌方2/4。
- R2–R5累计目标2/4/6/8 VP。失去占点条件时改靠消灭敌方得分单位；这些是计划目标，不是算出的结果。
- 到R2累计损失不超过2 Supply，到R4不超过5。超限则重新评估暴露与恢复位置。
- 对快虫群：先用Scatter与Frag削弱，保持大Marine挡在Medic前。对耐久Roach：Rocket/Autocannon集中打，避免小Marine单独送上。对Hydralisk远射：利用掩体/额外火力线拉近，保护Medic。以上是模型预设，未证明每种情境下足够有效。
- R3失去标记1或3、损失超限、对手超出三类假设时触发重规划。

### 各版本的理由与改变

| 步骤 | 实际变化与理由 | 不能据此宣称什么 | 原请求与公开回复 |
|---|---|---|---|
| 空表 → r1 | 多轮初始查证后首次提交合法满2000表；主路线已是双大Marine占点、Goliath支援 | 不是一次无工具直出；有工程恢复 | [r1](../build/slice272-ab-reading-X5mq3E/B-stage-01.json) |
| r2 | Teach指出作者字段空；补2/4/6/8目标、2/5 Supply损失上限、行动顺序 | 新填目标不是概率预测 | [r2](../build/slice272-ab-reading-X5mq3E/B-stage-02.json) |
| r3 | 补具体点位、对手三假设/反制、两个补位单位理由；当时采纳火力583 | 后来证明583不覆盖声明的完整替换比较 | [r3](../build/slice272-ab-reading-X5mq3E/B-stage-03.json) |
| r4 | 纠正583对象/接口不符，把该结果降为历史背景；保留原表 | 撤回错误证据不是证明原表更好 | [r4](../build/slice272-ab-reading-X5mq3E/B-stage-04.json) |
| r5 | 为“若换小Goliath成小Marine”补30矿再投资声明；把路线/静态队形与真实到达区分 | 条件性替换没有实际执行，也不是Native已审的新表 | [r5](../build/slice272-ab-reading-X5mq3E/B-stage-05.json) |
| r6 | 补150气与剩50解释，但错误声称追加会破坏满矿结构 | 是失败论证，不能计改善 | [r6](../build/slice272-ab-reading-X5mq3E/B-stage-06.json) |
| r7 | 开始考虑卡的能力，不只槽位；仍主要比较重复Supply Depot，理由不充分 | 未覆盖真实未选卡机会成本 | [r7](../build/slice272-ab-reading-X5mq3E/B-stage-07.json) |
| r8 | 读Academy/Barracks/Proxy/Dropship/Engineering Bay/Orbital Command，承认可追加纯气卡且不改矿物 | 最终理由仍偏“没有证明更优”，且摘要留有Support槽语义错误 | [r8](../build/slice272-ab-reading-X5mq3E/B-stage-08.json) |
| 收尾 | 作者保留，来源/最终域审核与比较收尾通过，原产品接受r8 | 不是每个自然语言理由都可靠，更非策略优势证明 | [作者](../build/slice272-ab-reading-X5mq3E/B-stage-24.json)／[收尾审核](../build/slice272-ab-reading-X5mq3E/B-stage-25.json) |

### 实验实际证明了什么

| 记录 | 实际内容 | 对最终方案的作用 |
|---|---|---|
| [583火力交换](../build/slice272-ab-reading-X5mq3E/B-evidence-583.json) | 参与者是大Marine、额外Goliath、敌Swarmling；不是所宣称的两套完整替换军表对照 | r3曾过度使用，r4撤回为历史上下文；不能证明Goliath替代优于Marine |
| [630](../build/slice272-ab-reading-X5mq3E/B-evidence-630.json)、[665](../build/slice272-ab-reading-X5mq3E/B-evidence-665.json) | 两个主Marine去1/3的条件路线 | 有读地图，不只口头说“向前”；不证明实际何时占住 |
| [712联合队形](../build/slice272-ab-reading-X5mq3E/B-evidence-712.json) | 中立5区域的静态联合摆放检查 | 说明该几何构想的适配范围，不是合法部署历史/整军移动日程 |
| [835后排路线](../build/slice272-ab-reading-X5mq3E/B-evidence-835.json) | Goliath到后排支援位置的路线 | 支持位置构想，不证明火力优势 |
| [1032 Builder审计](../build/slice272-ab-reading-X5mq3E/B-evidence-1032.json) | 2000矿与150气的当前合法表 | 只证明合法/预算，不给出“保留50气更好”的战略结论 |
| [47 Academy原来源](../build/slice272-ab-reading-X5mq3E/B-evidence-47.json) | 卡的真实槽位/能力文本 | 可人工核对最终摘要中的Support槽语义错误 |

## 4. 值得先讨论的合理性问题

1. **同意保留与停止研究，不等于认可每句理由。** 没有合适指标时停止整军模拟是合理边界；把未测结果说成输赢则不合理。
2. **B的气体问题比较错位仍在。** 问题是“当前4卡之外可否追加一张”，最终理由多次回到“替换现有卡会损槽位”。追加与替换必须分开；“无证据更优”不构成追加选项的代价论证。也不能反过来由Host强制花完气。
3. **A是成表写计划，不应把改不了表当成选表优越性。** 可以解释使用方案、暴露弱点和设重规划条件，不能强行为每件装备证明其优于所有替代。
4. **已追加的内容有用，但离策略收益证明有距离。** 具体点位、对手假设、失效条件能被对局验证；事后扩写用途和机械字段补齐，不应算同等收益。
5. **记录数量不是思考质量。** 当前保存的调用索引A为214条、18,744,447 units；B为433条、42,352,810 units。含查证/纠错/审核及B继承历史，不是本次调用费用或项目总账；也不是214/433次有效战略升级。读取此次材料没有新Provider调用。

建议讨论顺序：先看 B r1→r3 是否确实补出你要的对手/占点推演；再看 A 单单位到达证明是否足以支撑其声明；最后讨论 B 未花50气的比较和现有审核为何没抓住残留错误。本文不自动重开A/B，不修改其accepted状态。

## 5. 全部环节如何查看

- [A环节、全部调用与工具索引](../build/slice272-ab-reading-X5mq3E/A-index.json)；[B索引](../build/slice272-ab-reading-X5mq3E/B-index.json)。`selected`中每项指向独立JSON，含该环节的实际脱敏request（promptPack、promptNodes、userMessage）、公开output、结果与费用回执；不是重新生成的解释。
- 已导出A 19个、B 25个关键环节：每次草案提交、局部Teach、六域终审、最终保留与收尾。完整调用索引还列出未在正文重复铺开的读值/纠错调用；工具索引保留原请求、状态和结果引用。
- [A初稿](../build/slice272-ab-reading-X5mq3E/A-r1.json)／[A正式稿](../build/slice272-ab-reading-X5mq3E/A-accepted.json)；[B初稿](../build/slice272-ab-reading-X5mq3E/B-r1.json)／[B正式稿](../build/slice272-ab-reading-X5mq3E/B-accepted.json)。理由历史在正式Plan的`revisions[].reasonText`中原样保留。
- [导出核验](../build/slice272-ab-reading-X5mq3E/summary.json)：两原workflow字节未改，0 Provider/Native；未复制整段历史build、不含隐藏思维链。本文不是P6要求的最终完整逐请求报告，也不代替C/D生成或对局验收。

当前整体：T27 5/6、T23 33/36；正式2/6、新局0/12，相关余S272/S248/S249/S250四片。C/D继续前须遵守工程先行；本报告不扩大准出或对局权限。
