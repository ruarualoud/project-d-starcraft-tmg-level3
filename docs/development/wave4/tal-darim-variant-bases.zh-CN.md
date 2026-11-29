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
| `unit:tal_darim_pylon/warp-conduit-any-phase@1` | `resolveOfficialCurrentPylonEntrySourcesV1` 按底座来源提供预备队入口，`applyOfficialSelectedRosterSpatialActionV1` 按签名入场计划结束部署单位的激活 |

Proxy Pylon 和双模型 Blink 各在 Web 双席工程房完成一次确认，手机和桌面均用原生参数表单。独立冷验共核对五房、76 个原动作。Overwatch 在另一个房间通过两轮 45 个签名动作，验证本轮锁生效，下一轮由 Overcharged Pylon 实际射击并恢复原流程。[Web 回执](evidence/tal-darim-variants-web.public.json) · [冷验回执](evidence/tal-darim-variants-cold.public.json) · [Overwatch 回执](evidence/tal-darim-pylon-overwatch.public.json)

Overwatch Web 从 32 个签名动作后的原生状态开始，手机端确认支付与射击，两席都恢复到同一终局修订。[Overwatch Web 回执](evidence/tal-darim-pylon-overwatch-web.public.json)

Warp Conduit 原生两轮共 36 个签名动作。Proxy Pylon 首轮受锁，第二轮允许指定地面预备队沿 Ø80 mm 底座周界部署。源周界、投入 Supply 和结束激活写入同一回执，部署后的下一次入口查询排除已耗用的水晶塔。手机 Web 使用标准部署表单选入口、录路径及放齐三模型。一次确认后交换行动方，双方恢复通过。[原生回执](evidence/tal-darim-warp-conduit.public.json) · [部署 Web 回执](evidence/tal-darim-warp-conduit-web.public.json)

上述范围增加 0 个原子。Slayer 的 Bloodshard Blink 与 Seek Bloodshed 见其专项报告，Bloodshard Monument 和同房接线见下文。

## Bloodshard Monument

塔达林 Pylon 复用签名 Supply 损失账和非 Unique 已耗竭战术卡刷新。8 英寸用实际模型底座测量，整队被移除时使用最后在场的底座。近距友军或敌军有 Supply 损失时，Pylon 控制者选择一张合格卡并恢复 Ready。Unique 卡、无 Supply 损失、超距以及生成当轮锁定的 Pylon 都不会给出相应选择。

五间具名工程房完成 7 个签名动作并逐房独立只读恢复，新增原子 0。原生攻击后继已验，独立网页卡牌选择和同房混合条件待补。[原生回执](evidence/bloodshard-monument.public.json)

## 两种分值的军表接线

v15 工程房从实际军表读取 Slayer、Tal’darim 势力、Warp Prism 和 Reaver。Slayer 接入移动、PLACE 和反应，Tal’darim 绑定 Proxy Pylon、Bloodshard Monument 与三条 Chain of Ascension，实际购入 Warp Prism 时绑定 Phase。Reaver 军表按实际出现绑定 Scarab、Shuttle 和轮末后继。复用现有原生消费者，新增游戏原子 0。

2000 分 Web 大厅接受 Tal’darim 对 Stukov 的军表，导出回读及错版拒绝通过。服务默认切回 v14 后，原选房以 v15 创建并在再次重启后由两席恢复到同一初始哈希。对照重建两个 v14 原房的初始状态与定义列表，状态哈希、定义顺序逐项相同。Proxy Pylon 的 Overwatch 和 Warp Conduit 的同房配置见下文。

[2000 分发布选择回执](evidence/pvp-tal-darim-release-selection-web.public.json)

同一 v15 配置在 500／2000 分各签五次开局动作，双模型 Slayer 在两局均实际部署，并逐房通过独立只读冷重放。500 分双方各实花 500，2000 分房依允许未用资源作废的建军政策，双方实花 500／821。此回执覆盖开局及配置绑定，2000 分的完整军表对局继续验收。[两分值原生开局](evidence/pvp-engineering-tal-darim-openings.public.json)

## v16 的 Pylon 与感染炮塔

v16 在实际 Tal’darim 军表上追加 Overwatch、Overcharged Pylon 和 Warp Conduit 三个来源 ID。Pylon 与感染炮塔共享原生结束激活反应，授权各自的 Overcharged Pylon 和 Firefly Missiles。Warp Conduit 使用已验的原生底座周界入场和激活收尾。新增完整原子 0。

2000 分 Tal’darim 对 Stukov 在同一个 Web 房绑定两套反应来源和各自武器，并保留 Warp Conduit 来源。服务以 v15 为默认重新启动，两席都恢复到固定 v16 的同一初始状态。该轮验证到建房、版本和恢复。两项 Pylon 能力在此房间的实际执行继续验收。[同房发布选择回执](evidence/pvp-tal-darim-pylon-release-selection-web.public.json)

同一 v15 的 500／2000 分 Web 原房各完成六签，桌面与 390 px 席位均独立提交、恢复并校验开局重放。两局实签部署双模型 Slayer，分别对 Firebat 和 Stukov。500 分房另实签设置 Fire Wall，2000 分房另实签设置受首轮锁约束的感染炮塔。两房从各自开局继续。[500 分 Web 开局](evidence/pvp-engineering-web-tal-darim-skirmish.public.json) · [2000 分 Web 开局](evidence/pvp-engineering-web-tal-darim-standard.public.json)

整局验收器从原生菜单读取 Warp Conduit 的周界和模型底座，以原生路径与队形校验筛选落点，再通过现有 Web 部署表单确认。用独立专项第 20 签回放检验三模型候选，投入 Supply、来源模型与结束激活的授权完全一致。超出周界弧长的对照被原生拒绝，专项原房维持第 36 签。v16 原 Web 房的周界实签仍在推进。[周界候选回执](evidence/pvp-pylon-entry-native-witness.public.json)

## 感染炮塔与预备队部署

v16 的 2000 分原 Web 房六签开局及双席重放通过。原生同房专项第 26 签复现部署菜单缺失：感染炮塔的 Detection 尝试测量尚无战场位置的 Zealot，规则器报 `MODEL_BASE_GEOMETRY_TARGET_UNIT_INVALID`。v17 接入正式规则已有的 `battlefield_only_v1` 光环范围。在同一签名棋面的只读对照中，原生重新列出 Zealot 的 Warp Conduit 周界入口。新房在服务以 v16 为默认重启后，两席仍恢复同一 v17 配置。新增游戏原子 0，同房实签继续验收。[v16 开局](evidence/pvp-engineering-web-tal-darim-pylon-standard.public.json) · [第 26 签对照](evidence/pvp-reserve-aura-regression.public.json) · [v17 发布选择](evidence/pvp-tal-darim-reserve-aura-release-selection-web.public.json)

v17 标准原房签入 Slayer、Stukov 和工程炮塔。桌面与 390 px 手机分别核对第 6 签后状态哈希及开局重放。炮塔出场当轮 Detection 与 Ocular Overwatch 锁定，Structure 可用。[v17 双席开局](evidence/pvp-engineering-web-tal-darim-reserve-aura-standard.public.json)

按 v17 发布军表构建的专项原生房使用声明棋位。第一轮第 3／5 签分别设置 Pylon 和感染炮塔。第二轮第 27 签让预备 Zealot 经 Pylon 周界进场并立即结束激活。Goliath 的 Run 触发 Pylon Overwatch，第 34 签结算 Overcharged Pylon，3 个攻击骰、0 点伤害，当签收尾。感染炮塔的 Firefly 继续拒绝地面 Slayer。34 签独立只读冷重放与原终态一致。[同房结算回执](evidence/pvp-pylon-native-v17.public.json)

满额标准场使用 Tal’darim 对 Stukov，各 10 个单位。原生建军审核记录双方各花 2000 矿、剩余 0，气体分别为 185／200。旧文本解析把 Spawning Pool (Six Pool) 误认成普通 Spawning Pool，导致 Stukov 席 Core 不足。修复后按行末费用括号截取卡名，重建 Web 包后核对两席导入的卡与升级。Tal’darim 军表导出回读，错版导入被拒。服务重启并恢复 v16 默认时，双方仍从同一个 v17 满额原房恢复。[满额建房回执](evidence/pvp-tal-darim-full-budget-release-selection-web.public.json)

此前的 v16 标准工程房在第五轮第 115 签以 1–0 结束。原签包括炮塔设置、Bloodshard Blink、三次 Particle Disruptors 射击及感染后激活交换。独立工程服务使用当前 Web 包从原房日志恢复桌面和手机，两席最终哈希、比分与原实战一致，新增签名 0。[原房终局](evidence/pvp-engineering-web-tal-darim-pylon-match-standard.public.json) · [双席终局冷重放](evidence/pvp-engineering-web-tal-darim-pylon-terminal-replay-standard.public.json)

满额原房完成六个开局签名。桌面 Tal’darim 部署双模型 Slayer，390 px 的 Stukov 席部署 Stukov 并设置工程炮塔。双方重进并与原生重放对上第 6 签的哈希。军表矿物和气体审核与零签发布回执一致。[满额原房开局](evidence/pvp-engineering-web-tal-darim-full-budget-standard.public.json)

双方各 2000 分的原房已实签第一轮交火。第 16 签 Slayer 用 Particle Disruptors 攻击进口 Siege Tank。第 18 签完成 Stukov 的 Bio Kill Switch。第 21 签 Siege Tank 的 Twin Cannon 移除一名 Slayer。该检查点验证普通炮击的实际伤亡，盖板仍在原房后续验收。[实战检查点](evidence/pvp-engineering-web-tal-darim-full-budget-combat-standard.public.json)

v17 500 分双席原房第 16 签完成 Perdition Flamethrower 普通射击。第二轮第 31 签，Tal’darim 席耗竭源卡完成 Proxy Pylon 设置，出场轮能力锁随同一签名记录。Firebat 在第 6、33 签两次放置火墙。该房继续到第 39 签的 Assault。Warp Conduit 与 Overwatch 的完整后继另见同配置原生专项。[500 分双席实战](evidence/pvp-engineering-web-tal-darim-reserve-aura-combat-skirmish.public.json)
