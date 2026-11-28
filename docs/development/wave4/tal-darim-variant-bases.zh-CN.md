# Wave4 塔达林变体工程房底座

Slayer 的冻结单位记录名为 `Slayer (Stalker)`，官方说明将其描述为塔达林的 Stalker 变体。按工程房确认口径，Slayer 沿用 Stalker 的 Ø80 mm 圆底座，Tal’darim Pylon 沿用卡莱 Pylon 的 Ø80 mm 圆底座。参考来源为现有 Protoss P2P 的第 6 页和第 4 页。[官方介绍](https://starcraft-tmg.com/news/rules/double-the-action-with-the-new-starcraft-tabletop-miniatures-game-2-player-starter-set) · [参考 P2P](https://starcraft-tmg.com/files/downloads/StarCraft-Protoss-P2P-Card-Sheets-A4_EN.pdf)

候选数据保留两条 Wave4 单位各自的来源哈希，并记录它们分别复用的底座档案哈希。两项对应关系仅供工程房，正式几何门拒绝这些记录。塔达林 Pylon 的 Other 分类保持生成单位口径；Slayer 保留自己的军表费用、槽位和能力。

500 和 2000 分候选军表都通过原生建军验证。双模型 Slayer 消耗两个 Elite 槽，通过 Forge 补足势力提供的一个。Pylon 由 Proxy Pylon 实际设置，生成后 Supply 为 0。Shield、攻防和能力身份仍来自各自的 Wave4 冻结单位记录。[建军与原生回合回执](evidence/tal-darim-variants.public.json)

| 逐 ID 定义 | 实际消费者与已验行为 |
|---|---|
| `unit:slayer__stalker_/squadron-any-phase@1` | `projectOfficialHorizontalCoherencyV1` 按源解释 4 英寸 |
| `unit:slayer__stalker_/blink-movement-phase@1` | `createOfficialRelocationFamilyAdapterV1` 实际执行 6 英寸 PLACE，应用双模型 4 英寸队形，支付 1 PE |
| `card:tal_darim/proxy-pylon-any@1` | `createOfficialUnitLifecycleFamilyAdapterV1` 检查离敌超过 10 英寸、地面及重复设置，复用 `bindOfficialSpawnRoundAbilityLockV1` |
| `unit:tal_darim_pylon/structure-any-phase@1` | `createOfficialStructureSourceV1` 绑定 Structure，原生战桌核对不可普通激活、Supply 为 0 |
| `unit:tal_darim_pylon/overwatch-assault-phase@1` | `createOfficialAutoTurretOverwatchRuntimeV1` 复用激活结束时点和父流程恢复，首轮受锁、次轮实际接窗 |
| `unit:tal_darim_pylon/overcharged-pylon-assault-phase@1` | `inspectOfficialAutoTurretOverwatchShotV1` 将反应授权绑定到具名数值武器并完成射击 |

Proxy Pylon 和双模型 Blink 各在 Web 双席工程房完成一次确认，手机和桌面均用原生参数表单。独立冷验共核对五房、76 个原动作。Overwatch 在另一个房间通过两轮 45 个签名动作，验证本轮锁生效，下一轮由 Overcharged Pylon 实际射击并恢复原流程。[Web 回执](evidence/tal-darim-variants-web.public.json) · [冷验回执](evidence/tal-darim-variants-cold.public.json) · [Overwatch 回执](evidence/tal-darim-pylon-overwatch.public.json)

上述范围增加 0 个原子。Slayer 的 Bloodshard Blink、Seek Bloodshed 和武器，以及 Pylon 的 Warp Conduit、Bloodshard Monument 仍待接线。整版 500／2000 分 Web 建房和双席对战继续推进。
