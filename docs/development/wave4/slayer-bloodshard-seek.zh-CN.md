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

新版 Seek Bloodshed 用实际供给下降打开反应。一间房的两个模型完成直接 Move，领队沿轴线走 3.621 英寸至友军底座，随队最接近位置由底座与连线切线共同约束。另一间房的单模型沿 18 个路径点绕过挡路模型，原生路径为 7.999 英寸，达到当前 8 英寸速度在原生精度下的下界。两间房各实际支付 1 PE，并核对签名、恢复原行动方及独立冷重放。并列路线由规则器提供签名选择。[多模型和绕障回执](evidence/slayer-seek-v2.public.json)

核对冻结卡表中的 PLACE 来源后，当前 Tal’darim Slayer 可合法使用自身 Blink 和通用 Protoss 战术卡 Warp Prism 的 Phase。其余单位来源只作用于各自单位，Ready for Pickup? 由 Terran 的 Raynor’s Raiders 持有。Phase Prism 则让 Artanis 从预备队入场并让友方单位退入预备队。

两间 Web 专项房分别从自身 Blink 和 Warp Prism Phase 操作。手机与桌面实际打开可选标记，提交两模型的领队和全部落点，核对签名后的两处坐标与指定敌军标记。两席各自重连，重放一致。500 分主局另外验证了标记进入 Particle Disruptors 的实战结算。[双入口 Web 表单回执](evidence/slayer-placement-web-v2.public.json) [500 分实战回执](evidence/pvp-engineering-web-scarab-settlement.public.json)

两间 Seek Bloodshed Web 专项房各从三个独立冷重放的原生签名动作起步，前缀包含实际攻击、供给下降和反应窗口。桌面与 390 px 手机席位通过原生表单选择友军和对应支付，预览、确认并提交签名动作。各房从 1 PE 支付走到实际移动、保留普通阶段行动权、两席恢复与一致重放。[Seek Bloodshed 双席 Web 回执](evidence/slayer-seek-web-v2.public.json)

工程房 `scoped_native_abilities_v4` 启用规则版本 3.263.0。Seek 为每个可用领队比较到友军的合法路线与其他领队的路线下界。已证明的绕行按原生速度提交，确认时重新校验队形。友军失去末模型后，用该次供给台账对应的最后在场坐标作方向参考。该坐标仍绑定到已签名的反应，亡者从棋盘碰撞与接战中移除。

四间原生房共 15 个签名动作，各有独立冷重放。双模型绕障房在 11 个路径点内完成 4 英寸移动，只开放路线比较通过的领队。末模型移除房从实际 Supply 1→0 开启反应，朝最后在场位置移动 5.851 英寸。两房均实际支付 1 PE，保留 Slayer 常规激活，并把行动权交还原席。新增规则原子 0。消费者仍为原生 Supply 损失反应、空间 Move、两条 PLACE 路由和目标 RoA 投影。[新版 Seek 原生回执](evidence/slayer-seek-v3.public.json)

双模型绕障和末模型移除的原生前缀各进入一个 Web 专项房。两席使用原生表单选择友军、路线与支付牌，各新增两个签名动作，付款、落点、激活资格、重连及双席重放一致。[新版 Seek 双席回执](evidence/slayer-seek-web-v3.public.json)

新版 Bloodshard Blink 在三个原生房签名，覆盖自身 Blink、Warp Prism Phase 和两个友军底座挤压落点的 Blink。受限房的随队落点距离下界为 3.180 英寸，规则器接受达到下界的队形，并拒绝额外后退的落点。最终仍由原生棋盘占位及连线校验决定是否合法。三房分别通过冷重放。[新版 PLACE 原生回执](evidence/slayer-placement-v3.public.json)

新版三个场景分别通过桌面或 390 px 手机原生表单提交敌军标记与两模型落点。每房新增一个签名动作，落点、目标标记、双方重连和重放均一致。[新版 PLACE 双席回执](evidence/slayer-placement-web-v3.public.json)

任意地形、领队路线下界不能区分结果或绕障队形无法达到已证距离时，仍需更完整的几何证明。两条定义的消费者和验证范围见[逐 ID 接线表](../../../coordination/wave4/ability-wiring-progress.json)。

## 矩形地形绕行

新版规则 3.272.0 以不可通行矩形的角点构造路线长度下界，获准路线仍由原生空间规则校验地形完整边缘、速度、接战和随队落点。直线被阻挡时，只公开达到原生距离下界的路线。单模型房保留绕两侧的等长选择并走满 8 英寸，双模型房走满 4 英寸并完成随队模型落位。两房各消耗 1 PE，各四个原生签名，攻击前缀及结果均经冷重放。新版配置也复验双模型 Blink 与 Warp Prism Phase，三间原生房各一签。复杂地形、跨高程和未达到队形下界的情况仍待验。新增完整原子 0。[Seek 矩形地形回执](evidence/slayer-seek-v4.public.json) · [两条 PLACE 原生回执](evidence/slayer-placement-v4.public.json)

新版 390 px Web 专项实签单模型和双模型的矩形绕行各 2 个动作，Blink 与 Warp Prism Phase 的三间双模型房各 1 个动作。两席分别恢复后，房间投影与原生重放均核对同一最终哈希。[Seek 双席回执](evidence/slayer-seek-web-v4.public.json) · [PLACE 双席回执](evidence/slayer-placement-web-v4.public.json)

## 地形约束随队落点

工程配置 `scoped_native_abilities_v6` 的 Slayer 规则绑定 3.274.0。圆底随队模型的距离证明纳入当前棋盘的阻放矩形单元。连续下界以底座碰撞、圆边和矩形边求交计算，确认仍走原生领队路线、模型占位和队形连线校验。Seek 的寻位与 Bloodshard 的 PLACE 共用这项几何证明，沿用现有规则原子。

Warp Prism Phase 的双模型房给出 2.154 英寸的随队距敌下界，实签落点距敌 2.155 英寸，处于原生千分之一英寸的容差内。规则器拒绝偏离方向的领队和更远的随队落点。新版原生范围覆盖 Slayer 自身 Blink、Warp Prism Phase、友军底座挤压和矩形墙挤压的四间房，共 4 签并冷重放。[PLACE 原生回执](evidence/slayer-placement-v5.public.json)

新版 390 px Web 专项验证了这次 Phase 的地形落点，以及两间 Seek 单、双模型绕障房。Seek 由实际供给损失进入反应，分别移动 8 英寸和 4 英寸，各支付 1 PE。三间 Web 房共 5 签，各由两席恢复并重放。[Phase 双席回执](evidence/slayer-placement-terrain-formation-web.public.json) · [Seek 原生回执](evidence/slayer-seek-v5.public.json) · [Seek 双席回执](evidence/slayer-seek-web-v5.public.json)

存在多块独立障碍、跨高程或队形连线使当前下界不可达的场景，规则器仍需要相应的路线或队形证明。

## 两块独立地形绕障

3.275.0 的 Seek 联合下界纳入最多八个障碍圆，使两块矩形墙的各角点可以同时进入证明。障碍圆给出保守下界，原生 Move 再核对整张桌面的实际地形、速度和队形。旧房沿用原证明范围，上一配置的双模型路线四个原签冷重放哈希一致。

新规则三间原生房共 12 签。复验单、双模型的 8／4 英寸路线，也在此前没有可签路线的两块独立墙场景走满 8 英寸。受实际友军 Supply 损失触发，付款一次，原行动权恢复。两块墙场景另有 390 px 手机 Web 房实签 2 个动作，两席各自恢复并核对重放。[原生回执](evidence/slayer-seek-v6.public.json) · [双席 Web 回执](evidence/slayer-seek-compound-web.public.json)

新版证明目前适用于验收的地面路线。跨高程和连线约束导致下界无法达到的情况仍需专门证明。

同一规则配置复验 Slayer Blink 与 Warp Prism Phase，并覆盖友军底座挤压和矩形墙挤压两种随队落点。四间原生房各一签并独立冷重放，四间 Web 专项各从实际双模型表单签入一次，两席分别恢复并重放。现有规则原子和来源准入数保持原计数。[v7 原生 PLACE 回执](evidence/slayer-placement-v6.public.json) · [v7 双席 PLACE 回执](evidence/slayer-placement-compound-web.public.json)

## 双模型落上高台

原生 MOVE／PLACE 的地形判定继续由规则器执行。原生双模型 Blink 从地面实际落上高台，规则器拒绝坐标相同、错误声明为地面的提案。旧 Web 表单漏交高度和支撑地形，第一个模型的预览被拒，在该房尚无签名动作时更换工程 Web 包复验。原生重定位的位置字段现在接收高度、支撑地形和模型朝向。

390 px 席位通过表单提交两个高台落点。两名模型分别保留 `high` 与地形支撑 ID，随后两席各自恢复并重放，回执共一签。工程包使用本地 Expo 离线导出，位于 `build/wave4-web/slayer-elevated/web-bundle-v1`。运行时验证范围为已验场景。Seek 跨高程路径仍待验。[原生高台回执](evidence/slayer-placement-elevated.public.json) · [高台 Blink 双席回执](evidence/slayer-placement-elevated-web.public.json)

### v23 Seek Bloodshed 跨高程

`--slayer-elevated-abilities` 为实际带 Slayer 的新工程房绑定 3.282.0 和 `official_slayer_directed_actions_v7`。在可直达的棋位，Seek 沿朝向轴使用棋盘已登记的通行口，并由原生 Move 校验完整扫掠、限速、落点和队形。随队模型的高程和支撑按各自底座求值。已有房间继续使用封存策略。跨高程且需要绕障时仍需证明最短合法路线。

五间原生房分别实签上台、下台、两段通行口、双模型上台，以及穿过高台后回到地面。每房由 Goliath 实射造成友军 Supply 损失，支付 1 PE，移动后保留普通阶段行动权。五房共 20 签并独立冷重放。Move 和后继接战查询使用同一组通行口，五房均能继续请求原生合法行动。对照移去通行口后拒绝该路线。复用供给损失反应、原生 Move、高地支撑与圆底队形消费者，新增规则原子 0。[原生回执](evidence/slayer-seek-v7.public.json)

五间 Web 专项从原生实射与供给损失前缀起步，通过桌面和 390 px 两席提交原生表单，共续签 10 次。逐房核对原生路线哈希及每名模型的坐标、高程、支撑，双席恢复和签名重放一致。[跨高程 Web 双席回执](evidence/slayer-seek-web-v7.public.json)

新配置在双方各实际花满 2000 分的 Web 原房完成 Builder 导表、建房与双席恢复。服务默认切回 v19 后，两席仍读取原房冻结的 v23 策略和同一个棋面哈希。[发布选择和双席恢复](evidence/pvp-slayer-elevated-full-budget-standard-release-selection-web.public.json)

满额 500 分通过相同发布流程。桌面先导出、重导并提交，服务默认切到 v19，来宾才从 390 px 手机打开对局冻结的 v23 Builder。两席各实际花满 500 矿。错误规模的导出文本退回，未入席的冻结 Builder 请求被拒绝。房间绑定已选 Slayer、Firebat 与 Tal’darim 原生能力，按军表排除未购 Warp Prism。两席冷恢复同一棋面及地图任务绑定。[500 分发布选择回执](evidence/pvp-slayer-elevated-skirmish-release-selection-web.public.json)

恢复同一 v23 原房并走完第 6 签开局。桌面席部署两名 Slayer，390 px 手机席部署 Stukov 并设置感染炮塔。双席恢复与开局重放通过。炮塔 Ø80 mm 继续用于工程估算。[满额原房开局](evidence/pvp-engineering-web-slayer-elevated-full-budget-standard.public.json)

v23 的 500 分原房双方各实际花满 500 分。桌面与 390 px 两席完成导表、部署两名 Slayer 与四名 Firebat，并在第 6 签由 Firebat 席付卡放置火墙。双席重进与开局重放通过，原房继续实战。[500 分原房开局](evidence/pvp-engineering-web-slayer-elevated-skirmish.public.json)

同一 500 分原房第 7 签使用 Stimpack，第 16 签结清普通 Perdition Flamethrower，核对至第一轮 Cleanup 第 27 签。2000 分原房第二轮第 57 签的 Shock Cannon 实际移除一名 Slayer，核对至第 58 签。两房继续沿原签名推进。[500 分原房检查点](evidence/pvp-engineering-web-slayer-elevated-combat-skirmish.public.json) · [2000 分原房检查点](evidence/pvp-engineering-web-slayer-elevated-full-budget-combat-standard.public.json)

### Standard 6 东坡

以 Standard 6 正式棋盘和 Hold Position 任务建立专项，保留原地图冻结哈希并指定测试棋位。v23 工程房工厂在棋盘含复合坡道时接入 Wave3 已有的签名坡道视线投影。Goliath 实签 Autocannon 造成友军损失 1 Supply，Slayer 随后支付 1 PE，从东坡中层穿过顶部通行口，上行 4.651 英寸至高台。四签独立冷重放，核对高程、支撑、原行动权和后继合法行动。桌面与 390 px 手机专项另从射击前缀经原生表单续签 2 次，核对相同的路线哈希及地图冻结哈希，并分别恢复和重放。新增规则原子 0。[原生回执](evidence/slayer-seek-standard6.public.json) · [双席 Web 回执](evidence/slayer-seek-standard6-web.public.json)
