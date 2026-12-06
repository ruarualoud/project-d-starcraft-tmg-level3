# D 组当前军表与 Plan：r30 中文整理

日期：2026-11-03。所属 T27/S272。本文是当前真实草案的人工可读整理，不是新生成的 Plan，不代表已验收或策略优越性已证。

## 实验和阶段
- D：从头生成 Terran Armed Forces 的2000分军表及Plan；对手是固定参考Daelaam军表，公开军表边界。
- 地图：Official TMG standard-d6-1；54×36英寸；使用已保存的冻结地图/规则配置。
- 当前为写表/Plan/Teach生成验收，没有启动对战。Plan r30；当前军表最近版本为16。
- 原件：../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/d26f5b2d4c72593bda5d0f2a8f8eaba3703ddb8731533263f076ddbf9657e1e6.json

## 当前军表
Builder报告合法：2000/2000矿、110气，8支单位、32个模型；90气未花。未花资源是lost，不能当成对局中的备用资源。

| 单位 | 数量 | 编成 | 每支已选升级 |
|---|---:|---|---|
| Marine | 4 | small | AGG-12、Bayonet、Combat Shield、Grenades - Frag、Rocket Launcher、Slugthrower |
| Marauder | 2 | small | Kinetic Foam、Laser Targeting Systems、Veteran of Tarsonis |
| Goliath | 1 | small | Ares-Class Targeting System、Haywire Missiles、Scatter Missiles |
| Medic | 1 | small | Stabilizer Medpacks、A-13 Flash Grenade Launcher、Advanced Medic Facilities |

三张战术卡：Barracks、Barracks (Proxy)、Barracks (Tech Lab)。
合计36项升级选择，涉及15种不同升级；不是36种不同升级，更不要求36场实验。

## 当前Plan想做什么
1. 四队Marine作为火线与占点主体，集中争夺己方属性的标记1和3；两队Marauder支援反装甲，Medic维持Marine，Goliath按敌方装甲/空中威胁提供条件性支援。
2. 从红色进场边进入，不预留独立的场外增援队伍。此声明没有证明所有单位可在第一回合同时进场。
3. 从第二回合起争取控制1、3。第2至5回合的累计目标写为2/4/6/8；原文明确排除了击杀Supply收益和对手占点的净影响。因此这是带前提的占点目标，不能读成真实比赛必得总分。
4. 已填写的激活顺序只有：先Marine 1，再Medic；其余单位没有完整的逐步时序安排。
5. 对手假设：参考Daelaam带Artanis、Stalker、Zealot、Adept、Sentry；考虑闪烁/机动抢点、冲锋逼近、远程压制、护盾和力场干扰。
6. 应对：Marine守点，Marauder处理装甲，Medic支援；若到第二回合仍无法到达或守住目标，则转向击杀敌方Supply得分并重规划。若后来证明第二条路线可用，则重新考虑分兵和标记5。
7. 伤亡预算是作者声明“截至第五回合累计最多损失6个Marine模型”，不是计算出的伤亡预测或已证控制阈值。
8. 不花90气的作者理由：Engineering Bay/Supply Depot虽然能强化现有部队，但不增加占点模型，故保留不买。此处是作者的战略判断，不代表系统证明它优于购买增益。

## 已经证明与没有证明
- 已有实际单单位时序见证：四队Marine各自到标记1/3的独立路径，在对手只做合法pass/阶段选择的条件下可到达。不能拼成全军同时到达的证明。
- 现有联合搜索分别达到200、2000状态边界，均没有找到见证；搜索不完备，所以是“不确定”，不是“不可能”。
- 地图、计分、交战审核已条件通过；对手审核复用未变结果。
- 组件审核仍要求说明实际所选升级的用途、配合和取舍。当前Plan多是单位层面说明，未完整覆盖升级。
- 连续性审核仍将联合到达/整体足迹路线视作必要前提，与地图审核的条件化解释有分歧，须由作者明确当前计划到底依赖什么；不能按关键字自动改成通过。
- 作者首轮说要查升级，但实际选择的是五张卡牌规则(50/51/52/55/78)，没有取得所称的单位升级效果。下一请求遭遇HTTP503，未得到新作者结论。

## 为什么仍在处理
r29→r30军表没有改变，只补了增援声明。近期主要是交接、问题分类、重复审核和保存性能修复，不能据Plan版本号或审核轮数宣称战略不断提高。当前有策略草案，但尚不能证明比未优化版本更好，也不能称为无人干预稳定生产。

准出应检查当前军表合法、事实有真实来源、军表/Plan一致、选择理由和条件完整。对未来对手行动或未穷尽搜索的结果应保留条件，而不是要求预先证明整场比赛。升级用途覆盖是已有合同要求，但此前审核覆盖不稳定；必要前提与条件性目标的界限也仍存在执行歧义。
