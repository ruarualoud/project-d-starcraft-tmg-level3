# B2 Plan8：已准出的军表与公开计划

2026-11-06 · T27/S272。产品状态 ready_for_release；尚未正式接入对局。下文来自实际保存 Plan8，不补写策略，也不包含隐藏思维链。

军表：2000矿 / 115气（上限200），8单位、29模型、11 Supply。固定合法审计复用；本轮修复未改军表。

## 军表

|单位|规模|升级|
|---|---|---|
|player1-marine-1 · marine|大规模|AGG-12、Bayonet、Combat Shield、Grenades - Frag、Rocket Launcher、Slugthrower|
|player1-marine-2 · marine|小规模|AGG-12、Bayonet、Combat Shield、Grenades - Frag、Rocket Launcher、Slugthrower|
|player1-marine-3 · marine|小规模|AGG-12、Bayonet、Combat Shield、Grenades - Frag、Rocket Launcher、Slugthrower|
|player1-goliath-1 · goliath|小规模|Ares-Class Targeting System、Haywire Missiles、Scatter Missiles|
|player1-jim-raynor · jim_raynor|小规模|无|
|player1-medic · medic|小规模|Stabilizer Medpacks、A-13 Flash Grenade Launcher、Advanced Medic Facilities|
|player1-branch-a778b39cffc2 · goliath|小规模|Ares-Class Targeting System|
|player1-branch-5face6a22dd6 · marauder|小规模|无|

战术卡：tactical_cards:barracks__proxy_、tactical_cards:supply_depot、tactical_cards:factory。

## 模型公开总体方案

Terran Armed Forces标记控制混合路线：1个Marine大编队为Core主力，2个Marine小编队与Marauder补充Core，2个Goliath反装甲，Jim Raynor与Medic支援，配Barracks (Proxy)、Supply Depot与Factory。Medic带Stabilizer Medpacks、A-13 Flash Grenade Launcher与Advanced Medic Facilities，强化主动支援与对抗Burrow Ambush/冲锋。Armed and Ready绑定player1-marine-1，从非玩家Entry Edge的表边部署（不得在敌方模型10英寸内，每轮仅一次友方Biological Unit）；player1红色顶边入口仅作为其余部队的常规部署入口。第2轮起争夺中立/己方标记，敌方亲和标记为机会目标，击杀敌方Supply为辅。采用budget-options(424)的合法满2000矿分支compound:098a3e80a195ae4e4814：marine-2/marine-3改small，新增Goliath small（Ares-Class Targeting System）与Marauder small，矿工2000/2000；气矿115/200，剩余85气保留：已读Armory(30气)、Barracks (Tech Lab)(45气)、Dropship(40气)原件，其槽位容量与现有Factory/Barracks (Proxy)/Supply Depot重复，不增加单位或计分体，故不强行耗尽。

## 得分路线（计划目标，不是实得分证明）

第2轮起优先控制中立与己方亲和标记（各1VP），机会性夺取敌方亲和标记（2VP）；以击杀敌方Supply（每点1VP）补充。领先10VP立即结束。

受阻后：若标记争夺受阻，转为以Goliath与Marine远程火力击杀敌方Supply单位积累VP，并保持己方标记不被清空。

- 第2轮末：累计目标 2 VP
- 第3轮末：累计目标 5 VP
- 第4轮末：累计目标 8 VP
- 第5轮末：累计目标 11 VP

## 部署、移动与协同

以Marine大编队为前线主体，Goliath居中提供反装甲火力，Raynor与Medic紧随支援；Barracks (Proxy)提供Core槽位并以Go! Go! Go!支持Marine抢点/脱离，Supply Depot置于后方安全处，Factory提供Elite槽位。

进场／增援：Armed and Ready绑定player1-marine-1，从任一非玩家Entry Edge的表边部署，不得在敌方模型10英寸内，每轮仅一次友方Biological Unit，目标为mission-marker-1(12,24)或mission-marker-3(36,24)等己方亲和标记；player1红色顶边入口(0,36)-(54,36)仅作为其余部队的常规部署入口。Go! Go! Go!用于Marine抢点或脱离。

控点：第2轮起集中控制中立与己方亲和标记，利用Supply Depot提升争夺Supply；敌方亲和标记在安全时夺取。

风险与火力交换：对手Kerrigan's Swarm以Burrow Ambush与Metabolic Boost快速接战，Devastating Charge冲击；我方以Goliath远程反装甲与Marine数量优势交换，Medic的A-13 Flash Grenade Launcher与Advanced Medic Facilities强化主动支援，避免被单体冲锋分割。

激活意图：

- 1：player1-marine-1 / movement
- 2：player1-marine-2 / movement
- 3：player1-goliath-1 / movement
- 4：player1-jim-raynor / movement
- 5：player1-medic / movement

## 组件用途

- **tactical_cards:terran_armed_forces**：阵营卡，提供Core3/Elite1/Support1槽位与Tactical Retreat、Terran Tenacity能力。
- **tactical_cards:barracks__proxy_**：提供Core+2槽位；Go! Go! Go!用于Marine抢点/脱离；Armed and Ready绑定player1-marine-1，从非玩家Entry Edge的表边部署（不得在敌方模型10英寸内，每轮仅一次友方Biological Unit），用于争夺己方亲和标记。
- **tactical_cards:supply_depot**：提供Core+1/Elite+1/Hero+1槽位，Additional Supply Depots提升争夺标记的Supply值。
- **player1-marine-1**：Core主力大编队，9模型提供数量与标记争夺Supply。
- **player1-marine-2**：Core小编队，6模型提供数量与标记争夺Supply，与marine-1大编队共同承担Core标记争夺。
- **player1-marine-3**：Core小编队，6模型提供数量与标记争夺Supply，与marine-1大编队共同承担Core标记争夺。
- **player1-goliath-1**：Elite反装甲单位；Haywire Missiles（RANGE 12，RoA 3，HIT 3+，PIERCE Armoured (3)，Armoured surge）与Scatter Missiles（RANGE 18，INDIRECT FIRE，LONG RANGE 24"）提供对装甲目标的穿透火力，用于应对Roach与Queen等装甲单位。
- **player1-jim-raynor**：Hero支援，Orders与Commander增强周围单位。
- **player1-medic**：Support恢复单位；Medpack/Life Support与Stabilizer Medpacks维持前线并吸收冲锋伤害；A-13 Flash Grenade Launcher将Optical Flare射程提升至16"以对突入单位施加Range(4)减益；Advanced Medic Facilities使本队Supply在Supply Pool计算中计为0，降低被击杀Supply的VP暴露。
- **tactical_cards:factory**：提供Elite+2槽位；Field Repair <Active><Movement Phase>对活跃Mechanical Unit执行HEAL(2)，可用于Goliath在Movement Phase的自我修复；气矿成本35，已由Builder审计确认合法（295/296）。
- **player1-branch-a778b39cffc2**：第二个Goliath小编队，Elite反装甲单位，带Ares-Class Targeting System；与player1-goliath-1组成双反装甲火力，应对Roach与Queen等装甲目标，并分担Elite槽位压力。
- **player1-branch-5face6a22dd6**：Marauder小编队，Core耐久单位，补充Marine小编队之外的Core模型数量与前线承伤，配合Marine大编队维持标记争夺。

## 对手假设与应对

- **Burrow Ambush突袭**：对手利用Burrow Ambush在近距突然出现并接战。（置信度 medium）
  失效条件：若对手未使用Burrow Ambush或无法接近，则此假设被削弱。
- **Devastating Charge冲击**：对手以Devastating Charge单位冲击我方前线。（置信度 medium）
  失效条件：若对手缺乏冲锋单位或冲锋失败，则此假设被削弱。

- 对手Burrow Ambush接近 → 以Goliath与Marine保持火力网，优先击杀突入单位。
- 对手发起冲锋 → 以Marine数量与Medic恢复进行交换，避免被单体分割。

## 损失预算与重新规划

若Marine大编队损失模型，其Supply与近战/远程输出下降，标记争夺能力减弱；Goliath损失会削弱反装甲手段，需以Raynor与Medic维持前线。Medic损失将失去恢复与Life Support反应。累计损失超过预算时触发Plan修订，转为保守防守与击杀VP路线。

- 第2轮末：累计最大计划损失 2 supply
- 第3轮末：累计最大计划损失 4 supply
- 第4轮末：累计最大计划损失 6 supply
- 第5轮末：累计最大计划损失 8 supply

- 第3轮末累计VP落后3点以上 → 转为击杀敌方Supply路线并收缩标记争夺。
- 累计Supply损失超过预算 → 转为保守防守，保留Goliath与Medic。

## 本轮实际发生了什么

原 Plan8 的审核读取被顶层 assessment 字段误拦。工程复用原回复、送达六份卡片规则；模型随后给出正式审核意见，六个终审领域全部完成，未新增 Plan9、未改军表。

Plan7→8（本轮开始前已提交）主要纠正 Goliath 武器机制、Medic 的 A-13 与 Advanced Medic Facilities 的实际作用；没有把这些事实修订说成策略胜率提升。

## 审核意见与尚未证明的效果

矿物：Builder审计确认预算2000、已花2000、未花0，满足用户构造目标。气矿：上限200、已花115、剩余85，气为上限而非强制支出目标，允许有理由保留。作者在/publicSummaryText中明确比较了三个可负担替代卡——Armory(30气)、Barracks (Tech Lab)(45气)、Dropship(40气)——并说明其槽位容量与现有Factory/Barracks (Proxy)/Supply Depot重复、不增加单位或计分体，故不强行耗尽。已读原件确认：Armory提供Elite+1并有Vehicle Weapons/Vehicle Plating；Barracks (Tech Lab)提供Core+1/Elite+1并有Go! Go! Go!/Let's Have a Blast!；Dropship提供Core+1/Support+1并有Strap in!/Ready For Dust-off。这些能力确实存在，但作者以槽位重复与不增加计分体为理由拒绝，属于有来源支撑的战略取舍，不是事实错误。现有Factory(35气,Elite+2,Field Repair)、Barracks (Proxy)(40气,Core+2,Armed and Ready)、Supply Depot(40气,Core+1/Elite+1/Hero+1,Additional Supply Depots)的槽位与能力已覆盖Elite/Core需求。该判断为定性条件性判断，未虚构数值收益，未强制购买，未声称全局最优。

保留85气的理由仍偏重“槽位重复、不增加计分体”，未量化额外能力的价值；这是后续实战/复盘可评估的策略弱点，不以个人偏好新增事实否决。

本轮不能证明策略优于旧版：产品明确记录 strategyImprovementProven=false、comparisonEvidenceStatus=not_proven，原方案保留已完成审核。未来得分、路线效果和对手行为仍属条件性计划。

## 原件

- 工作流：decision-17d7e893-78d8-469b-a64c-bc0dbad69b13
- Plan8 draftRef：4d38d0346987fe049a6d45da600b555bfacb3799beb59aabd0b1e7d2ac095ce3
- 本轮证据：../build/slice272-role-phase-e232-cI7gTc/live-result.json
- 准出回执：../build/slice272-product-generation-v645-XNNJh1/boundary-1793959113882.json
