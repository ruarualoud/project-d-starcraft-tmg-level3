# A2固定表 军表与 Plan（真实生成可读版）

2026-11-06 · Ticket27/Slice272 · Plan3 · ready_for_release。以下整理模型公开计划，不补写策略、不包含隐藏思维链。准出表示当前事实审核闭合，不代表实战胜率或无人干预稳定性已证。

## 军表

|单位|规模|升级|
|---|---|---|
|u_jim_raynor_1 · jim_raynor|小规模|无|
|u_goliath_1 · goliath|小规模|Ares-Class Targeting System、Haywire Missiles|
|u_marauder_1 · marauder|大规模|Kinetic Foam、Laser Targeting Systems、Veteran of Tarsonis|
|u_marauder_2 · marauder|小规模|Veteran of Tarsonis|
|u_marine_1 · marine|小规模|Combat Shield、Slugthrower|
|u_medic_1 · medic|小规模|Stabilizer Medpacks、Advanced Medic Facilities|
|u_medic_2 · medic|小规模|Stabilizer Medpacks、Advanced Medic Facilities|
|u_marine_2 · marine|小规模|无|
|u_medic_3 · medic|小规模|A-13 Flash Grenade Launcher、Advanced Medic Facilities|

战术卡：tactical_cards:barracks__tech_lab_、tactical_cards:supply_depot、tactical_cards:academy。

## 总体方案

以 Terran Armed Forces 冻结军表为基础：Marine+Medic 构成射击与治疗核心，Marauder 提供中坚与 Stimpack 机动，Goliath 承担反装甲，Jim Raynor 提供指挥与额外火力。战术卡 Barracks (Tech Lab) 提供额外移动与 ANTI-EVADE，Supply Depot 提升标记争夺时的 Supply 值，Academy 降低 Support 单位 CP 消耗。计分以控制中立与己方标记为主、击杀敌方 Supply 为辅；所有到达、支付、伤亡与 VP 均为条件性意图。保留当前军表与 Plan 的目标、条件、收益与代价：目标是第 2 轮起控制中立/己方标记（每个 1 VP）并在安全时争夺对方标记（每个 2 VP）；收益是已合法且满矿（2000/2000 矿、120/200 气）的 9 单位射击+治疗核心与反装甲 Goliath，代价是放弃换表、接受 Worm 转防守、收缩标记路线与注册反制实验等替代，并承担对手 Omega Network 与 Creep 增益的未测风险；若地图几何或损失预算触发失效条件，则按既有触发收缩至己方标记。

## 得分路线

**主要路线**：主路线：第 2 轮起控制中立与己方标记（每个 1 VP），在安全时争夺对方标记（每个 2 VP）；辅路线：通过射击与近战摧毁敌方 Supply 获取每点 1 VP。领先 10+ 时立即结束。

**受阻后的选择**：若标记争夺受阻，转为防守己方与中立标记并集中火力击杀敌方 Supply；若损失超预算，收缩至己方标记并保留 Medic 治疗链。

**条件性目标时序**：[{"window":"第 2 轮末","plannedCumulativeVp":2},{"window":"第 3 轮末","plannedCumulativeVp":5},{"window":"第 4 轮末","plannedCumulativeVp":9},{"window":"第 5 轮末","plannedCumulativeVp":13}]

## 部署、协同与风险

**部署构想**：以 Marine+Medic 为射击核心部署于己方标记附近，Marauder 前置争夺中立标记，Goliath 居中提供反装甲火力，Raynor 位于后方指挥。利用 Supply Depot 的 Supply 增益在标记争夺时取得优势，Tech Lab 的额外移动用于中期抢占对方标记。以上部署与路线为条件性意图：地图几何与部署区尚未读取验证，若后续 map_summary/map_deployment 显示部署区或路线不支持，则按 trig-vp-deficit/trig-loss-budget 收缩至己方标记并优先保护 Medic 与射击核心，不把未验证几何当作已证事实。

**进场与增援**：军表为冻结选择，不涉及游戏内增援替换；若规则允许预备队，按实际规则与 Native 菜单处理，不从草稿模式推断。

**控制目标**：优先控制中立与己方标记（每个 1 VP），在安全时争夺对方标记（每个 2 VP）；利用 Supply Depot 的 Supply 增益提升争夺能力，Tech Lab 的额外移动用于中期抢占。若地图几何或损失预算触发失效条件，则收缩至己方标记。

**风险与交换**：主要威胁为 Kerrigan's Swarm 的 Omega Network 传送与 Creep 增益：以己方/中立标记周围的模型占位压缩对手可合法放置 Omega Worm 的地面区域，并在 Worm 落地当轮利用其特殊能力被禁用的窗口集中清除；优先清除 Creep 源。交换原则：以 Medic 治疗链维持 Marine 输出，避免在对方标记上无治疗支援的消耗战。

**声明的激活安排**：[{"ordinal":1,"unitInstanceId":"u_medic_1","phase":"movement"},{"ordinal":2,"unitInstanceId":"u_medic_2","phase":"movement"},{"ordinal":3,"unitInstanceId":"u_medic_3","phase":"movement"},{"ordinal":4,"unitInstanceId":"u_marauder_1","phase":"movement"},{"ordinal":5,"unitInstanceId":"u_marauder_2","phase":"movement"},{"ordinal":6,"unitInstanceId":"u_marine_1","phase":"assault"},{"ordinal":7,"unitInstanceId":"u_marine_2","phase":"assault"},{"ordinal":8,"unitInstanceId":"u_goliath_1","phase":"assault"},{"ordinal":9,"unitInstanceId":"u_jim_raynor_1","phase":"assault"},{"ordinal":10,"unitInstanceId":"u_marauder_1","phase":"combat"},{"ordinal":11,"unitInstanceId":"u_marauder_2","phase":"combat"}]

## 组件的具体用途

- **u_marine_1**：射击核心，Combat Shield 提升生存，Slugthrower 增强远程输出。
- **u_marine_2**：第二射击组，提供火力覆盖与标记争夺的模型数。
- **u_medic_1**：治疗与 CP 支持，Stabilizer Medpacks 与 Advanced Medic Facilities 维持射击核心存活。
- **u_medic_2**：第二治疗单位，分散治疗压力并支持多线标记争夺。
- **u_medic_3**：A-13 Flash Grenade Launcher 提供控制，Advanced Medic Facilities 增强治疗。
- **u_marauder_1**：大型中坚，Kinetic Foam/Laser Targeting/Veteran of Tarsonis 提升射击与生存，承担标记争夺主力。
- **u_marauder_2**：小型中坚，Veteran of Tarsonis 提供机动与火力补充。
- **u_goliath_1**：反装甲与远程火力，Ares-Class Targeting 与 Haywire Missiles 针对敌方装甲单位。
- **u_jim_raynor_1**：指挥与额外火力，Orders/Commander 支持友方单位。
- **tactical_cards:barracks__tech_lab_**：Go! Go! Go! 提供生物单位额外 2" 移动，Let's Have a Blast! 为首个远程武器提供 ANTI-EVADE 1，支持抢占标记与突破。
- **tactical_cards:supply_depot**：Additional Supply Depots 提升控制/争夺标记与完成目标时的 Supply 值，直接支持标记计分。
- **tactical_cards:academy**：Advanced Training 每轮一次降低友方 Support 单位 CP 消耗 1，增强 Medic 能力使用频率。

## 对手预设、反制与重规划条件

{
  "opponentHypotheses": [
    {
      "schema": "starcraft_tmg_roster_plan_opponent_archetype_hypothesis_v1",
      "hypothesisId": "opp-kerrigan-swarm",
      "archetypeLabel": "Kerrigan's Swarm 传送与 Creep 增益",
      "hypothesisText": "对手可能利用 Omega Network 在任意地面放置 Omega Worm 进行传送，并借助 Creep 上的 Wild Mutation 获得 Speed(1) 与 Precision(1)，以快速单位争夺标记。",
      "confidence": "medium",
      "expectedCounterTexts": [
        "占位压缩合法放置区",
        "Worm 落地当轮集中清除",
        "优先清除 Creep 源"
      ],
      "ownCounterResponseIds": [
        "resp-omega-worm",
        "resp-creep-clear"
      ],
      "falsificationText": "若对手未使用 Omega Network 或未在 Creep 上获得增益，则该假设被削弱。",
      "trainingTruth": false,
      "hypothesisHash": "8acbff3e5a3272ce2a1e685ce52ecfdc8db2b4441c3b21500d91abb7fc6e1dbd"
    }
  ],
  "counterResponses": [
    {
      "schema": "starcraft_tmg_roster_plan_counter_response_v1",
      "responseId": "resp-omega-worm",
      "triggerText": "对手使用 Omega Network 放置 Omega Worm",
      "responseText": "以己方/中立标记周围的模型占位压缩对手可合法放置 Omega Worm 的地面区域（规则要求距任一敌方模型超过 10\"，故模型密度直接缩小其合法落点）；Worm 落地当轮其特殊能力被禁用（结构除外），按既定激活顺序以 Goliath/Marauder 远程火力与 Marine 射击核心集中清除。",
      "linkedHypothesisIds": [
        "opp-kerrigan-swarm"
      ],
      "trainingTruth": false,
      "responseHash": "5417ac7fb4df22b6ab6ef18ff173d56794efacc2f1b54f6d3e699f6f1a6319a8"
    },
    {
      "schema": "starcraft_tmg_roster_plan_counter_response_v1",
      "responseId": "resp-creep-clear",
      "triggerText": "对手在 Creep 上获得 Wild Mutation 增益",
      "responseText": "优先清除 Creep 源，迫使对手失去 Speed(1) 与 Precision(1) 增益。",
      "linkedHypothesisIds": [
        "opp-kerrigan-swarm"
      ],
      "trainingTruth": false,
      "responseHash": "689a9fc37b0f969105f976924030bda8c3063c94e28eddedd1d1708e5103f5db"
    }
  ],
  "invalidationTriggers": [
    {
      "schema": "starcraft_tmg_roster_plan_invalidation_trigger_v1",
      "triggerId": "trig-vp-deficit",
      "observationKind": "vp_deficit",
      "triggerText": "第 3 轮末累计 VP 低于计划 5 VP",
      "revisionRequiredText": "重新评估标记争夺路线，考虑收缩至己方标记并集中火力击杀 Supply。",
      "trainingTruth": false,
      "triggerHash": "965fb0daac958c09210dbb47f6d8209842ac26c8c85a2d8394288acd8267bb48"
    },
    {
      "schema": "starcraft_tmg_roster_plan_invalidation_trigger_v1",
      "triggerId": "trig-loss-budget",
      "observationKind": "loss_budget",
      "triggerText": "累计 Supply 损失超过预算（第 2 轮前 2、第 4 轮前 4）",
      "revisionRequiredText": "收缩至己方标记，优先保护 Medic 与射击核心。",
      "trainingTruth": false,
      "triggerHash": "54d64f4c4349e382ea927e2dc21f10e5ceb22c11a35df04826c3593dbd39cfb8"
    },
    {
      "schema": "starcraft_tmg_roster_plan_invalidation_trigger_v1",
      "triggerId": "trig-omega-worm-landed",
      "observationKind": "battlefield_event",
      "triggerText": "Omega Worm 落地后下一轮成功夺取标记并造成超预算 Supply 损失",
      "revisionRequiredText": "重估占位压缩与落地当轮清除反制，考虑收缩至己方标记并优先保护 Medic 与射击核心。",
      "trainingTruth": false,
      "triggerHash": "1860fc86323d13bade4327617cefd4824f9b9a03a313e0d6e7b0822f0c1b87b7"
    }
  ]
}

## 证据边界

没有执行新对局；未来回合到达、控点、伤亡与VP是条件目标，不能当作已发生结果。公开理由中的战略取舍留待同条件对局比较。原始完整产物和请求/回复引用见同批次JSON记录。
