# B2 军表与 Plan（真实生成可读版）

> 本页保留旧 Plan7 快照。当前已准出版本见 [Plan8 可读版](ticket-27-slice-272-B2-plan8-ready-2026-11-06.md)。

2026-11-06 · Ticket27/Slice272 · Plan7 · Plan7已保存，终审进行中。以下整理模型公开计划，不补写策略、不包含隐藏思维链。准出表示当前事实审核闭合，不代表实战胜率或无人干预稳定性已证。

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

## 总体方案

Terran Armed Forces标记控制混合路线：1个Marine大编队为Core主力，2个Marine小编队与Marauder补充Core，2个Goliath反装甲，Jim Raynor与Medic支援，配Barracks (Proxy)、Supply Depot与Factory。Medic带Stabilizer Medpacks、A-13 Flash Grenade Launcher与Advanced Medic Facilities，强化主动支援与对抗Burrow Ambush/冲锋。Armed and Ready绑定player1-marine-1，从非玩家Entry Edge的表边部署（不得在敌方模型10英寸内，每轮仅一次友方Biological Unit）；player1红色顶边入口仅作为其余部队的常规部署入口。第2轮起争夺中立/己方标记，敌方亲和标记为机会目标，击杀敌方Supply为辅。采用budget-options(424)的合法满2000矿分支compound:098a3e80a195ae4e4814：marine-2/marine-3改small，新增Goliath small（Ares-Class Targeting System）与Marauder small，矿工2000/2000；气矿115/200，剩余85气保留：已读Armory(30气)、Barracks (Tech Lab)(45气)、Dropship(40气)原件，其槽位容量与现有Factory/Barracks (Proxy)/Supply Depot重复，不增加单位或计分体，故不强行耗尽。

## 得分路线

**主要路线**：第2轮起优先控制中立与己方亲和标记（各1VP），机会性夺取敌方亲和标记（2VP）；以击杀敌方Supply（每点1VP）补充。领先10VP立即结束。

**受阻后的选择**：若标记争夺受阻，转为以Goliath与Marine远程火力击杀敌方Supply单位积累VP，并保持己方标记不被清空。

**条件性目标时序**：[{"window":"第2轮末","plannedCumulativeVp":2},{"window":"第3轮末","plannedCumulativeVp":5},{"window":"第4轮末","plannedCumulativeVp":8},{"window":"第5轮末","plannedCumulativeVp":11}]

## 部署、协同与风险

**部署构想**：以Marine大编队为前线主体，Goliath居中提供反装甲火力，Raynor与Medic紧随支援；Barracks (Proxy)提供Core槽位并以Go! Go! Go!支持Marine抢点/脱离，Supply Depot置于后方安全处，Factory提供Elite槽位。

**进场与增援**：Armed and Ready绑定player1-marine-1，从任一非玩家Entry Edge的表边部署，不得在敌方模型10英寸内，每轮仅一次友方Biological Unit，目标为mission-marker-1(12,24)或mission-marker-3(36,24)等己方亲和标记；player1红色顶边入口(0,36)-(54,36)仅作为其余部队的常规部署入口。Go! Go! Go!用于Marine抢点或脱离。

**控制目标**：第2轮起集中控制中立与己方亲和标记，利用Supply Depot提升争夺Supply；敌方亲和标记在安全时夺取。

**风险与交换**：对手Kerrigan's Swarm以Burrow Ambush与Metabolic Boost快速接战，Devastating Charge冲击；我方以Goliath远程反装甲与Marine数量优势交换，Medic的A-13 Flash Grenade Launcher与Advanced Medic Facilities强化主动支援，避免被单体冲锋分割。

**声明的激活安排**：[{"ordinal":1,"unitInstanceId":"player1-marine-1","phase":"movement"},{"ordinal":2,"unitInstanceId":"player1-marine-2","phase":"movement"},{"ordinal":3,"unitInstanceId":"player1-goliath-1","phase":"movement"},{"ordinal":4,"unitInstanceId":"player1-jim-raynor","phase":"movement"},{"ordinal":5,"unitInstanceId":"player1-medic","phase":"movement"}]

## 组件的具体用途

- **tactical_cards:terran_armed_forces**：阵营卡，提供Core3/Elite1/Support1槽位与Tactical Retreat、Terran Tenacity能力。
- **tactical_cards:barracks__proxy_**：提供Core+2槽位；Go! Go! Go!用于Marine抢点/脱离；Armed and Ready绑定player1-marine-1，从非玩家Entry Edge的表边部署（不得在敌方模型10英寸内，每轮仅一次友方Biological Unit），用于争夺己方亲和标记。
- **tactical_cards:supply_depot**：提供Core+1/Elite+1/Hero+1槽位，Additional Supply Depots提升争夺标记的Supply值。
- **player1-marine-1**：Core主力大编队，9模型提供数量与标记争夺Supply。
- **player1-marine-2**：Core小编队，6模型提供数量与标记争夺Supply，与marine-1大编队共同承担Core标记争夺。
- **player1-marine-3**：Core小编队，6模型提供数量与标记争夺Supply，与marine-1大编队共同承担Core标记争夺。
- **player1-goliath-1**：Elite反装甲单位，Haywire/Scatter Missiles应对Roach与Queen。
- **player1-jim-raynor**：Hero支援，Orders与Commander增强周围单位。
- **player1-medic**：Support恢复单位，Medpack与Stabilizer Medpacks维持前线；A-13 Flash Grenade Launcher与Advanced Medic Facilities强化主动支援与对抗Burrow Ambush/冲锋。
- **tactical_cards:factory**：提供Elite+2槽位；Field Repair <Active><Movement Phase>对活跃Mechanical Unit执行HEAL(2)，可用于Goliath在Movement Phase的自我修复；气矿成本35，已由Builder审计确认合法（295/296）。
- **player1-branch-a778b39cffc2**：第二个Goliath小编队，Elite反装甲单位，带Ares-Class Targeting System；与player1-goliath-1组成双反装甲火力，应对Roach与Queen等装甲目标，并分担Elite槽位压力。
- **player1-branch-5face6a22dd6**：Marauder小编队，Core耐久单位，补充Marine小编队之外的Core模型数量与前线承伤，配合Marine大编队维持标记争夺。

## 对手预设、反制与重规划条件

```json
{
  "opponentHypotheses": [
    {
      "schema": "starcraft_tmg_roster_plan_opponent_archetype_hypothesis_v1",
      "hypothesisId": "opp-burrow-ambush",
      "archetypeLabel": "Burrow Ambush突袭",
      "hypothesisText": "对手利用Burrow Ambush在近距突然出现并接战。",
      "confidence": "medium",
      "expectedCounterTexts": [
        "保持间距与侦察",
        "以Goliath远程火力先手"
      ],
      "ownCounterResponseIds": [
        "resp-screen"
      ],
      "falsificationText": "若对手未使用Burrow Ambush或无法接近，则此假设被削弱。",
      "trainingTruth": false,
      "hypothesisHash": "ee0e0eefd44d6d29813313c16864f5fd7daf94ff159ea42a82d5a2fb886ac665"
    },
    {
      "schema": "starcraft_tmg_roster_plan_opponent_archetype_hypothesis_v1",
      "hypothesisId": "opp-charge",
      "archetypeLabel": "Devastating Charge冲击",
      "hypothesisText": "对手以Devastating Charge单位冲击我方前线。",
      "confidence": "medium",
      "expectedCounterTexts": [
        "Marine数量与Combat Shield吸收",
        "Medic恢复"
      ],
      "ownCounterResponseIds": [
        "resp-trade"
      ],
      "falsificationText": "若对手缺乏冲锋单位或冲锋失败，则此假设被削弱。",
      "trainingTruth": false,
      "hypothesisHash": "b4e7fc91b91709378c20867eeba6a4228820e0be508f1a1dc6c4b4c8f1846e77"
    }
  ],
  "counterResponses": [
    {
      "schema": "starcraft_tmg_roster_plan_counter_response_v1",
      "responseId": "resp-screen",
      "triggerText": "对手Burrow Ambush接近",
      "responseText": "以Goliath与Marine保持火力网，优先击杀突入单位。",
      "linkedHypothesisIds": [
        "opp-burrow-ambush"
      ],
      "trainingTruth": false,
      "responseHash": "2a9a7860e3309851fa69bc72994efb433abd23d9c015fb4d1cf2f0bfcd9f5402"
    },
    {
      "schema": "starcraft_tmg_roster_plan_counter_response_v1",
      "responseId": "resp-trade",
      "triggerText": "对手发起冲锋",
      "responseText": "以Marine数量与Medic恢复进行交换，避免被单体分割。",
      "linkedHypothesisIds": [
        "opp-charge"
      ],
      "trainingTruth": false,
      "responseHash": "2734688ff0b3e11b45b5d77e8c48a988ce88b98da3fe2df927f86c5b279229fc"
    }
  ],
  "invalidationTriggers": [
    {
      "schema": "starcraft_tmg_roster_plan_invalidation_trigger_v1",
      "triggerId": "trig-vp-deficit",
      "observationKind": "vp_deficit",
      "triggerText": "第3轮末累计VP落后3点以上",
      "revisionRequiredText": "转为击杀敌方Supply路线并收缩标记争夺。",
      "trainingTruth": false,
      "triggerHash": "f0a91612224c6d306bc8dcd6c5984c61351faded99ecd8a5e55c6f0cc7564120"
    },
    {
      "schema": "starcraft_tmg_roster_plan_invalidation_trigger_v1",
      "triggerId": "trig-loss",
      "observationKind": "loss_budget",
      "triggerText": "累计Supply损失超过预算",
      "revisionRequiredText": "转为保守防守，保留Goliath与Medic。",
      "trainingTruth": false,
      "triggerHash": "aa2163a40027062c040aed493feab191dee32a8e72378ea5b9e58778bfeb5086"
    }
  ]
}
```

## 证据边界

没有执行新对局；未来回合到达、控点、伤亡与VP是条件目标，不能当作已发生结果。公开理由中的战略取舍留待同条件对局比较。原始完整产物和请求/回复引用见同批次JSON记录。
