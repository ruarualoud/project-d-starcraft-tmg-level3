# A 组固定军表＋Plan r5：实际产物可读版

2026-10-29 · T27 / S272 / P6

## 当前结论

同一产品接口已返回 accepted，合法满2000矿，六领域审核完成。它不等于战略优于旧版、胜率已证或本长任务全部完成。生成期间有工程修复，不能称无人干预稳定生成。没有启动对局。

人工定点核对仍发现两处论证错误，原文保留：

- 冻结虫族对手8单位均无 mechanical 标签；Corpser/Vile 为 armoured、biological、ground。反装甲理由可以成立，但原文“机械目标”不成立。
- AGG-12 / Rocket Launcher 当前冻结升级原文没有一次性属性；Rocket Launcher 也没有所暗示的反装甲专属属性，不能据此论证替代方案较差。

两项记为 Medium 论证质量项，未发现改变规则计算或军表合法性；须经产品作者修订，不能手改已签产物。整体新对局尚未启动。

## 军表

2000 / 2000 矿，120 气；9 单位、29 模型、表内 Supply 11、14 项升级。A 是固定表写 Plan，军表全程未改。Terran Armed Forces 对 Kerrigan’s Swarm，任务 Hold Position。

| 单位 | 规模 | 升级（原名） |
|---|---|---|
| 吉姆·雷诺 · u_jim_raynor_1 | small | 无 |
| 歌利亚 · u_goliath_1 | small | Ares-Class Targeting System；Haywire Missiles |
| 劫掠者 · u_marauder_1 | large | Kinetic Foam；Laser Targeting Systems；Veteran of Tarsonis |
| 劫掠者 · u_marauder_2 | small | Veteran of Tarsonis |
| 陆战队员 · u_marine_1 | small | Combat Shield；Slugthrower |
| 医疗兵 · u_medic_1 | small | Stabilizer Medpacks；Advanced Medic Facilities |
| 医疗兵 · u_medic_2 | small | Stabilizer Medpacks；Advanced Medic Facilities |
| 陆战队员 · u_marine_2 | small | 无 |
| 医疗兵 · u_medic_3 | small | A-13 Flash Grenade Launcher；Advanced Medic Facilities |

战术卡：tactical_cards:barracks__tech_lab_；tactical_cards:supply_depot；tactical_cards:academy。

## 怎么获胜

以下为模型保存的目标，并非未来实得分保证。

主路线：第 2 轮起控制中立标记5与己方标记1、3，每轮稳定获取标记 VP；辅路线：以 Goliath/Marauder 远程火力杀伤敌方 supply 换取额外 VP。

备用路线：若标记争夺受阻，退守己方标记1、3并集中火力杀伤敌方 supply，避免为争夺敌方标记2、4付出过高伤亡。

| 窗口 | 计划累计 VP |
|---|---|
| round 2 | 2 |
| round 3 | 5 |
| round 4 | 8 |
| round 5 | 12 |

## 部署、行动与路线

以 Marauder 前排、Marine 与 Medic 中排、Goliath 与 Raynor 后排的纵深部署，向中立标记5与己方标记1、3推进；由大型 Marauder 作为条件性领先单位在第2轮 assault 阶段争取触及中立标记5，Marine/Medic 中排随后跟进稳固己方标记1、3，保持队形避免被近战冲锋分割。

优先控制中立标记5与己方标记1、3。已测得：冻结地图上己方部署区到标记5/1/3均有认证路线见证，且大型 Marauder（u_marauder_1）在无对手干预、第1轮先手判定成立的条件性见证下可于第2轮 assault 阶段抵达中立标记5并满足控制资格；该见证仅限单一领先单位、非穷尽搜索，不证明整军日程、最早到达或实得 VP。因此以领先 Marauder 为条件性争5单位，其余单位按实际到达窗口跟进；敌方标记2、4仅在明显优势时争夺。

激活顺序：1. u_marauder_1（movement） → 2. u_marauder_2（movement） → 3. u_marine_1（movement） → 4. u_marine_2（movement） → 5. u_medic_1（movement） → 6. u_medic_2（movement） → 7. u_medic_3（movement） → 8. u_goliath_1（movement） → 9. u_jim_raynor_1（movement）

增援：按 Supply Depot 与任务 supply 增长逐步投入增援，优先补充前线标记争夺单位。

风险取舍：避免在开阔地被 Kerrigan's Swarm 近战冲锋包围；以远程火力在冲锋前削弱敌方，必要时放弃敌方标记2、4换取己方标记稳固。

## 组件用途原文

逐条保留模型公开原文，上面指出的错误也保留，避免用报告替模型修订。

### u_jim_raynor_1

英雄指挥与远程火力支点：Orders/Commander 支援与 C-14/Justice Revolver 远程火力，用于在近战冲锋前压制敌方轻型单位。拒绝的替代：以第三个 Marine 替代 Raynor——Marine 更便宜但缺少 Orders/Commander 的指挥支援，无法在冲锋前组织集火。场景协同：冻结对手参照（106）以 Kerrigan/Raptor/Swarmling 近战冲锋为主，Raynor 的指挥与远程火力正好在接触前削弱冲锋群。

### u_goliath_1

主要远程反装甲火力：Ares-Class Targeting 与 Haywire Missiles 用于打击敌方装甲与机械目标。拒绝的替代：Scatter Missiles——对轻步兵散射更好，但冻结对手参照（106）含 Roach 系与机械目标，反装甲/导弹火力更关键。场景协同：Goliath 在后排以 Autocannon/Haywire 在近战冲锋接触前削弱高价值目标，配合 Marauder 前排形成纵深火力。

### u_marauder_1

大型 Marauder 前排抗线与压制：Kinetic Foam/Laser Targeting/Veteran of Tarsonis 提升持续输出与生存。拒绝的替代：第二个小型 Marauder——更便宜但缺少大型底盘的耐久与输出，无法承担领先争点。场景协同：大型底盘是已测的条件性第2轮 assault 阶段触及中立标记5的领先单位（313/314/355），需要该升级包在接近途中承受近战冲锋并保持控制资格。

### u_marauder_2

小型 Marauder 机动支援：Veteran of Tarsonis 增强近距交战，用于补位与保护标记。拒绝的替代：第三个 Marine——更便宜但缺少 Marauder 的耐久与 Concussive Shells 反应，无法作为第二前排身体。场景协同：在大型 Marauder 领先争5时，小型 Marauder 作为第二前排在中场补位，防止近战冲锋从侧翼分割 Marine/Medic 中排。

### u_marine_1

Combat Shield+Slugthrower Marine，承担标记占领与中距离火力。拒绝的替代：AGG-12 或 Rocket Launcher——一次性反装甲选项，但标记占领角色更需要生存与稳定的 assault 阶段武器。场景协同：Combat Shield 提升在近战冲锋下的存活，Slugthrower 提供可靠的 assault 阶段输出，使 Marine 1 能在 Medic 覆盖下稳固己方标记1、3。

### u_marine_2

基础 Marine，作为机动占点与火力补充。拒绝的替代：给 Marine 2 也加 Combat Shield+Slugthrower——会挤占矿物预算且与 Marine 1 角色重复；保留裸装 Marine 作为廉价弹性身体，用于补位与次要标记。场景协同：在 2000 矿预算内，裸装 Marine 提供额外模型数与占点弹性，不承担主要抗线。

### u_medic_1

Stabilizer Medpacks+Advanced Medic Facilities，提供恢复与续航，维持前线单位存活。拒绝的替代：Optical Flare——干扰更好但缺少持续恢复；损失预算（531）与近战冲锋威胁（106）使持续恢复成为绑定需求。场景协同：Medic 1 覆盖前排 Marauder，在冲锋接触后恢复关键模型，支撑累计损失上限。

### u_medic_2

第二 Medic，分散恢复覆盖，降低关键单位被集火损失。拒绝的替代：只带一个 Medic——单点恢复覆盖不足，关键单位被集火时无冗余。场景协同：Medic 2 覆盖中排 Marine，与 Medic 1 形成分散恢复，降低被近战冲锋分割后单点崩溃的风险。

### u_medic_3

A-13 Flash Grenade Launcher+Advanced Medic Facilities，兼具干扰与恢复。拒绝的替代：第三个相同的 Stabilizer Medpacks Medic——恢复冗余但缺少干扰；A-13 Flash Grenade Launcher 对聚集的冲锋单位提供干扰。场景协同：在对手以集群近战冲锋时，A-13 的干扰配合 Advanced Medic Facilities 的恢复，为前排争取接触前的削弱窗口。

### tactical_cards:barracks__tech_lab_

提供 Core/Elite 槽位与 Go! Go! Go!、Let's Have a Blast! 机动/爆发支援。拒绝的替代：裸 Barracks——槽位更少且缺少 Go! Go! Go! 的移动支援与 Let's Have a Blast! 的爆发。场景协同：Go! Go! Go! 支援部署概念（544）中的移动窗口，Let's Have a Blast! 在 assault 阶段提供爆发，配合领先 Marauder 争5。

### tactical_cards:supply_depot

提供槽位与 Additional Supply Depots 增援能力。拒绝的替代：不带 Supply Depot——缺少增援能力，部署概念（544）的逐步投入增援政策无法执行。场景协同：Additional Supply Depots 支撑按 supply 增长逐步投入增援，优先补充前线标记争夺单位。

### tactical_cards:academy

提供 Support 槽位与 Advanced Training 反应支援。拒绝的替代：不带 Academy——缺少 Support 槽位与 Advanced Training 反应。场景协同：Advanced Training 反应支援在近战冲锋接触时提供额外反应选项，配合 Medic 的 Life Support/Restoration 反应链。

## 对手假设与反制

### Kerrigan's Swarm 近战冲锋

对手以 Kerrigan、Raptor、Swarmling 等近战单位快速冲锋，配合 Burrow Ambush 突袭我方前线。

置信度：medium。反证条件：若对手实际以远程或固定防守为主，则本假设被削弱。

### Roach 消耗战

对手以 Corpser/Vile Roach 的再生与 Hydriodic Bile 进行消耗战，拖慢我方标记争夺。

置信度：low。反证条件：若 Roach 未形成持续消耗，则本假设被削弱。

- 敌方近战单位接近我方前线 → 保持纵深与距离，利用 Goliath/Marauder 远程火力在冲锋前削弱，Medic 维持存活。
- 敌方高价值或再生单位出现 → 集中 Goliath 与 Marauder 火力优先击杀，避免分散伤害被再生抵消。

## 损失与重规划

以下是作者设定的累计可接受上限，不是工具预测。

- round 5：累计最多 12 models
- rounds 1-2：累计最多 3 models
- rounds 3-4：累计最多 8 models

- 第 3 轮后标记 VP 明显落后 → 重新评估标记争夺优先级，考虑转向杀伤 supply 路线。
- 对手实际构成与冻结参照显著不同 → 更新对手假设与反制响应。
- 关键单位损失超出预期 → 调整部署与增援优先级。

## 实际版本如何形成

| 实际提交 | 改了什么 | 为什么／证明边界 |
|---|---|---|
| r0 → r1 | 固定表形成初步Plan | 从任务、对手和Skill建立计分、部署、反制；未复制旧Plan |
| r1 → r2 | 累计VP与损失上限 | 区分作者目标和事实；不要求工具提供未来实得分 |
| r2 → r3 | 缩小部署时序主张 | 不再要求全军多回合证明；此轮存在交接漏传，不算独立策略提升 |
| r3 → r4 | 大型劫掠者条件领先争5 | 复用真实单单位第2轮Assault见证；不推断整军、最早到达或实得VP |
| r4 → r5 | 12项组件用途、备选、协同 | 只有用途文本改变；部署/计分不变，且仍存在两处论证错误 |
| r5 → accepted | 保留审核＋六域审核后产品接受 | 不重跑已完成测量，strategyImprovementProven=false |

## 可证明与未证明

- 已证明：固定表可以通过同产品流程产出Plan，读取路线/有界到达事实、提交修订，经六域审核形成产品可消费产物。
- 未证明：两种开局孰优、整军日程、全局损失预测、定量火力取舍、实战优越性及多场无人干预稳定性。
- 未定探针仍未定，未升为测量结论或训练真值。
- 本文是可读产物和关键版本概览，不冒充包含全部模型请求的最终逐步报告。

## 原始证据

- [正式 acceptance.json](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-product-journeys/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/acceptance.json)
- [r5草案与五次提交历史](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/74f89e85017294079f74d4df44e84b4911ca836f57972f04567a87e6be5ebb2c.json)
- [Native Builder审计](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/2f667029a6e9a5433a6b05aeef653a966aeedf3f5b9237e371edada8915c409e.json)
- [原对手参照和实际标签](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/7c1bd6a7867dac5031145e8b7dca85d9acc7de43b2d36caf456c956adbff9945.json)
- [组件域原审核](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/be7659bafd526c41af504cc8336061de54fd960b31acc64ffd7fc051b0d98e8c.json)
- [本轮修复记录](ticket-27-slice-272-private-budget-root-handoff-c12-2026-10-29.md)

accepted planHash：0ce728d25475e14459609502696ca4fd58a05476bd3ea299da0f8c5b36fbafb1

receiptHash：3ea31564796eb944ecdfad7d158697f9f57ad0454e36c2182e308917530e3654

