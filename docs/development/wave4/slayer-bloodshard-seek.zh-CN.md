# Slayer 的 Bloodshard Blink 与 Seek Bloodshed

两条冻结来源都接到了原生 Room 的选择、预览、确认、结算和冷恢复。首轮验收覆盖仅剩一名模型的 Slayer，后续多模型验收记录于下文。候选工程底座沿用已记录的 Ø80 mm 估算。

| 定义 | 复用或新增 | 实际消费者 |
| --- | --- | --- |
| `unit:slayer__stalker_/bloodshard-blink-any-phase@1` | 部分实现新原子 `rule-atom:wave4/before-place-direction-and-target-buff@1` | `createOfficialRelocationFamilyAdapterV1` 接受 PLACE 前的可选敌军目标。 `prepareOfficialBloodshardBlinkV1` 使用底座几何确定最近参考模型与方向。 `projectOfficialCharacteristicStatusFamilyModifiersV1` 投影远程 RoA，`instantiateOfficialSelectedRosterMeleeActionV1` 约束近战分骰，回合清理移除目标加成。 |
| `unit:slayer__stalker_/seek-bloodshed-any-phase@1` | 复用友军 Supply 损失窗口、PE 支付和空间 Move | `createOfficialFriendlySupplyLossReactionRuntimeV1` 消费已签名攻击结算的损失台账。 `prepareOfficialSeekBloodshedMoveV1` 使用实际速度、最近底座方向及原生棋位校验。 `applyOfficialSeekBloodshedMoveV1` 在通用 Reaction 完成后消费原始记录并恢复行动方。 |

Bloodshard Blink 的 32 个签名动作包括一次实际 PLACE、一次对指定单位的远程攻击、一次近战和下一轮开始。远程骰从 4 到 5，近战从 2 到 3，其他单位没有加骰。偏离方向的指定目标 PLACE 被拒，不指定目标时可以选择其他合法方向。[Bloodshard Blink 回执](evidence/slayer-bloodshard.public.json)

Seek Bloodshed 以实际 Autocannon 命中造成友军 Supply 由 2 降至 1 来开启反应。一席支付 1 PE 并耗尽一张卡，Slayer 朝友军移动 8 英寸，保留常规 Movement 和 Assault 的激活资格。另一个房间主动放弃，支付和位移均为 0。两间房各有 4 个签名动作，分别通过独立冷恢复。[Seek Bloodshed 回执](evidence/slayer-seek.public.json)

客户端表单已用原生候选验证。Bloodshard Blink 允许选择敌方目标或留空，两种表单结果都可进入实际 PLACE 实例化。Seek Bloodshed 由表单提交友方目标和规则器给出的支付卡牌，并继续完成签名原生结算。

新规则版本下，两模型 Slayer 已分别以自己的 Blink 和 Warp Prism 的 Phase 完成实际 PLACE。领队按最近物理底座距离选择，领队落点沿目标方向，随队模型达到与队形及敌军间距相容的距离下界。原生预览拒绝横向领队落点和未靠到下界的随队位置。两间房各签名一次并冷重放。[多模型 PLACE 回执](evidence/slayer-placement-v2.public.json)

余项包括 Seek Bloodshed 的多模型、绕障与不足全速，以及其他可作用于 Slayer 的 PLACE 宿主与浏览器内操作。本次计入的完整新增原子数为 0。两条定义的当前消费者和未验范围登记在[逐 ID 接线表](../../../coordination/wave4/ability-wiring-progress.json)。
