# Wave4 人人对战统一工程数据

## v31 Alarak 人人工程房

新建工程房选入 118/119 条记录。Alarak 的 8 个定义接入建军和原生房间，累计接入 18/18 个新增原子。Archon 的 15 个定义暂缓。[底座、消费者和定点验收](alarak.zh-CN.md)

## v30 原生感染机械与 Alarak 阶段勘误（历史）

当时的新建工程房使用 v30 的 117/119 条建军记录。Infested Goliath 和 Infested Siege Tank 共 23 个定义接入现有消费者，以等量 BM 支付印刷 CP。Alarak 的 Bane Blades 按战斗阶段编译，整卡仍待底座与献祭接线。剩余 15 个来源隔离定义均属于 Archon。[玩家裁定与验收](player-source-rulings.zh-CN.md)

## v29 人人对战工程房收尾（历史）

119 条来源记录中选入 115 条。可用记录需要的新增规则原子已完成 **16/16**，本轮补齐其中 3 个，对应 5 个能力 ID。冻结差分共有 18 个所需原子，其中 2 个只由隔离记录使用。Alarak、Archon、Infested Goliath、Infested Siege Tank 共 39 个来源定义继续隔离。[逐 ID 台账与消费者导出](../../../coordination/wave4/ability-wiring-progress.json) · [准入计数](evidence/atom-admission-scope.public.json)

| 本轮原子 | 实际消费者 | 定点验收 |
| --- | --- | --- |
| Firebat 逐模型替换攻击骰 | Fire it Up 使用远程盖板批次。Need A Light? 使用近战武器分配、Close Ranks 和目标反应后继。 | 火墙后继续原武器，普通骰、盖板主目标、友军溅射各结算一次。HIDDEN 反应后恢复武器选择，移动只执行一次。远程 Perdition Flamethrower 的 INSTANT 对两个批次生效。[混合近战与冷重放](evidence/firebat-flamer-melee-combined.public.json) · [HIDDEN 后继](evidence/firebat-hidden-loss-continuation.public.json) · [远程 INSTANT](evidence/firebat-ranged-dark-swarm.public.json) |
| 移除伤亡前触发 Detonation | Infested Marine 与 Infested Trooper 共用伤亡保留和恢复执行器。新房同时绑定火墙、Disengage 和 Consume。 | v29 的 Disengage 先保留最后一个模型供双方反应，放弃后只移除一次。触发引爆、Consume 支付和火墙伤亡沿用已签专项。[v29 房间与移除回执](evidence/combined-ability-room.public.json) · [Consume](evidence/consume-web.public.json) · [火墙引爆](evidence/fire-wall-movement-detonation.public.json) |
| Slayer 放置前选方向并标记攻击目标 | Bloodshard Blink 从自身 Blink 与 Warp Prism 的 Phase 两个 PLACE 入口使用同一队形校验和目标攻击加成。 | 同一挡墙和旋转 Raven 实测底座下，两种入口都完成双模型落点及冷重放。无遮挡时最近边距 1.001 英寸，有挡墙时实际落点为 4.795 英寸。落点仍需满足原生合法性及最近距离证明。[两种 PLACE 回执](evidence/slayer-placement-measured-target.public.json) |

v29 工程房使用 `scoped_native_abilities_v29`，当前可显式指定 `--v29-abilities` 复核。火兵泪滴盖板长 190 mm、最宽 60 mm，仅作工程估算。Siege Tank 的 Shock Cannon 保留单独的 127 mm 圆形盖板以及主批、溅射和 Surge 结算。[Siege 终局逐批核对](evidence/pvp-siege-template-v28-terminal-audit.public.json)

满额 500 分与 2000 分两间 v28 Web 原房均已打完五轮并由双方独立冷重放，分别在第 168 签以 1–2、第 248 签以 5–1 结束。v29 验收复用这两场，仅对本次改动签入短场景。生产发布、付费模型、K3、AI 对局及复盘继续暂停。[两间原房终局回执](evidence/pvp-engineering-closeout.public.json)

## 初版候选与历史验收

`wave4-u98-c88-r50-pvp-data-engineering-v1` 将分别核过的单位、底座、新卡和 Tal’darim 能力身份绑定到同一份候选清单。119 条来源记录中选入 115 条。Alarak、Archon、Infested Goliath 和 Infested Siege Tank 四条记录所涉及的 39 个来源阻断定义继续隔离。Stukov 军表中的 Goliath 使用已核准的普通 Goliath 来源记录。

| 建军上限 | 玩家一 | 玩家二 |
| --- | --- | --- |
| 500 | Tal’darim，双模型 Slayer 与升级后的 Zealot | Terran Armed Forces，Firebat、Marine 与 Marauder |
| 2000 | Nerazim，Reaver 双变体升级、Zealot 与 Robotics Support Bay | Stukov’s Forces，Infested Marine、进口 Goliath 与合法战术卡组 |

四张军表经同一候选清单解析，再由原生 Builder 返回合法结果与军表哈希。三种 Scarab 与 Tal’darim Pylon 只可生成。Firebat Ø40 mm、Reaver Ø150 mm 有直接底座依据。Scarab Ø50 mm 和此前 Infested Missile Turret Ø80 mm 为工程估算。Slayer 与 Tal’darim Pylon 各按用户确认引用 Ø80 mm 卡莱底座。正式几何读取会拒绝含工程几何的候选。

本次新增原子 0。实际消费者为发布解析器 `createOfficialReleaseResolverV2`、军表校验 `createOfficialArmyBuilderQueryPortV1` 和底座绑定 `getOfficialReleaseModelBaseGeometryBundleV2`。候选发布类型为 `candidate`，常规战斗解析会拒绝它。主 Builder 继续使用已有发布选择和 102 条记录。

两种规模通过实际开局工厂预检。500 分双方恰好花满 500 分，使用 36×36 英寸地图。2000 分按 Wave3 的合法军表允许未花完的预算失效，使用 54×36 英寸地图。两场都选择冻结数据里的 Hold Position，沿用 Wave3 对应规模的地图种子和部署卡。开局编译只读取候选纳入的 56 条单位记录来生成攻击档案。正式工厂对同一请求拒绝工程几何。[开局预检回执](evidence/pvp-engineering-openings.public.json)

签名工程房由这两种开局直接生成。两房各签名 5 个动作，依次开始首轮、选择首位行动方、部署玩家一单位、结束激活、部署玩家二单位。500 分实际部署 Slayer 和 Firebat，2000 分实际部署 Reaver 和 Infested Marine。两房独立只读恢复通过。工程规则行的显式选择记录在回执。[签名部署回执](evidence/pvp-engineering-signed.public.json)

仓库内运行 `node scripts/compile-wave4-pvp-data-candidate.mjs` 和 `node scripts/verify-wave4-pvp-engineering-openings.mjs` 可复核。编译命令带 `--creep-displacement` 时产出 v20 清单与组件，复核 115 条记录及 Ø28 mm Creep Tumor 的最终几何绑定。[v1 数据](evidence/pvp-data-candidate.public.json) · [v20 数据](evidence/pvp-data-candidate-creep.public.json)

## 工程 Web 双席

v20 工程房使用 `wave4-u98-c88-r50-pvp-data-engineering-v2`。候选用最终模型几何重绑战场组件，沿用已有 Ø28 mm Creep Tumor。双方实际军表决定 Creep 标记的生成来源和 Stukov’s Creep 被动。同一席拥有两者时，接入移动查询、位移与 Close Ranks 执行器。新增原子 0。桌面席先交军表，服务默认切回 v19 后，390 px 受邀席才首次打开 Builder，仍读取准备房保存的 v20 清单。双方各花满 2000 分。再次重启后，两席按相同清单与原生执行器恢复，棋面哈希一致。[v20 发布选择](evidence/pvp-creep-displacement-release-selection-web.public.json)

v20 500 分新房双席分别导入满额军表。桌面部署双模型 Slayer，390 px 席部署四模型 Firebat，并在第 6 签实付火墙。双席恢复并重放一致。同一清单下，Builder 在两个规模核对 11 条单位和 10 条卡牌的媒体绑定，桌面加载 Firebat 官方商品照，手机核对新势力与单位的缺图提示。两席还在同一第 6 签棋面查看 Firebat 照片及 Slayer 缺图提示，查看前后棋面与重放一致。[v20 500 分开局](evidence/pvp-engineering-web-creep-displacement-skirmish.public.json) · [Builder 媒体](evidence/pvp-builder-media-web-v20.public.json) · [战桌媒体](evidence/pvp-battlefield-media-web-v20.public.json)

v20 的 2000 分原准备房继续签入双模型 Slayer 和 Stukov。手机席第 6 签设置感染炮塔，保留结构能力及出场轮的 Detection／Ocular 锁。炮塔 Ø80 mm 仍为工程估算。两席核对开局重放，Stukov 方进口 Goliath 的资源转换与 Creep 位移来源均随同一房间清单绑定。[v20 2000 分开局](evidence/pvp-engineering-web-creep-displacement-full-budget-standard.public.json)

v21 沿用 v20 的数据清单。实际军表选用 Cocoon 时，房间以生命周期来源 2.28.0 同时绑定 `card:cocoon/ravager-morph-any@1`、`card:cocoon/spawn-larva-any@1` 和已有的 Hostile Incubation。两条 Cocoon 定义复用原生变形／复生与火墙 SET 后继，新增规则原子 0。500 分房双方各花满 500 矿。桌面席先交军表，默认改回 v19 后手机席首次从受邀房打开 Builder，仍使用冻结的 v21 清单。成房后再次重启，两席恢复同一棋面和执行器。[v21 双席 Builder 与建房回执](evidence/pvp-cocoon-release-selection-web.public.json)

2000 分工厂对照使用 Reaver 对 Cocoon 的合规军表。选入 Cocoon 时逐字段保留五条旧生命周期路由与 Reaver／Scarab 的其他已接定义。移去 Cocoon 后，候选棋面和执行选项与 v20 一致。满额 2000 分 Web 房进一步由两席实际导入这两类阵容。默认切回 v19 后来宾仍读冻结 v21 清单，双方各花满 2000 矿。冷恢复保留 Cocoon、炮塔、Microfactory 和三种 Scarab 的七条生命周期绑定。[v21 标准规模组合回执](evidence/pvp-cocoon-composition-standard.public.json) · [满额 2000 分双席建房回执](evidence/pvp-cocoon-full-budget-standard-release-selection-web.public.json)

v21 的 500 分原房部署 Firebat 和 Roach 后，390 px 手机席在第 6 签通过原生表单选定 Roach 模型及合法接触落点，完成 Ravager Morph。原编队剩两个 Roach，变形移除不给敌方击杀计分，Ravager 保留本轮激活锁。桌面和手机重进并验证同一签名重放。[500 分原房实签变形](evidence/pvp-engineering-web-cocoon-skirmish.public.json)

同一 500 分 v21 原房打满五轮，第 114 签玩家二以 1–0 获胜。Ravager 第 56／80 签两次实射，共移除三名 Firebat。第五轮第 106 签火墙伤害又移除一名 Firebat。独立服务从签名副本恢复桌面与 390 px 手机两席，报告逐字段一致，新增签名 0。[500 分原房终局](evidence/pvp-engineering-web-cocoon-match-skirmish.public.json) · [双席独立冷重放](evidence/pvp-engineering-web-cocoon-terminal-replay-skirmish.public.json)

满额 2000 分 v21 原房沿第 6 签 Ravager Morph 继续。第二轮 Ravager 和 Roach 各实射一次。第三轮第 57 签 Reaver 召唤 Solarite Scarab，触发即时移动，同一席位在第 58 签确认移动。核对至第 60 签，双方仍各花满 2000 分，原房继续整局。[变形、召唤与即时移动原签](evidence/pvp-engineering-web-cocoon-full-budget-reaver-standard.public.json)

同一原房第四轮第 110 签后，Phasing Scarab 的近战续接触及第 6 签变形后仍有两体的 Roach 编队。伤亡内核现在分别核对原编队名册中的变形移出和阵亡 ID。原房只读回归沿用已经签名的攻防骰，完成近战伤害并移除 Scarab。对照验证，变形模型从后续伤亡选项排除，真正阵亡仍进入独立账，重复或遗漏的变形记录被拒绝。普通多模型伤亡对照通过。新增规则原子 0。[近战续接与变形账回执](evidence/cocoon-scarab-casualty-boundary.public.json)

修复版本在同一原房继续第 111 签。玩家一用 Phase Blast 移除两只剩余 Roach，扣 1 Supply。Phasing Scarab 在攻击后移除一次。第 6 签变形的模型仍在独立变形账，攻防骰原签和第 110／111 签状态哈希连续。[第 111 签 Web 结算](evidence/cocoon-scarab-casualty-boundary.public.json)

v21 的 2000 分原房在第五轮第 153 签以 2–2 终局。整局包括三种 Scarab 的实射及结算后移除，覆盖 Proximity Detonation 与 Explosive Charge。桌面与 390 px 手机两席在独立服务恢复，比分、签名终态和攻击回执逐字段一致，新增签名 0。[2000 分原房终局](evidence/pvp-engineering-web-cocoon-full-budget-match-standard.public.json) · [双席独立冷重放](evidence/pvp-engineering-web-cocoon-full-budget-terminal-replay-standard.public.json)

满额 2000 分原房继续实签 Reaver 和 Roach 部署，手机席第 6 签支付并结清 Ravager Morph。该房另有一支从军表购买的预备 Ravager，结算按签名指定的生成单位身份核对其落位、原编队两名幸存者与本轮激活锁。两席恢复第 6 签并核对开局重放。[2000 分原房实签变形](evidence/pvp-engineering-web-cocoon-full-budget-standard.public.json)

两种规模通过 Web 工程大厅、四份军表导入、双边实际部署及双席重连。桌面 1500 px、手机 390 px，500 分分别部署 Slayer／Firebat，2000 分分别部署 Reaver／Infested Marine。两房各五个签名动作，Preview 不写入状态，两席读取同一状态哈希并可重新进入地图。2000 分示例实际花费 410／340 分，并满足 Wave3 未用预算失效政策。

网页导入此前按同阵营匹配单位，会悄悄漏掉 Stukov 合法购买的 Goliath。导入与手动选择共享候选包的原生建军资格表。2000 分房验证 Goliath 的原正规记录保留，进入 Stukov 阵营后加 Infested 标签、单位技能 CP 转 BM、禁止获得 Burrowed。手机手动选兵录入并保存 Goliath，搜索 Raven 无可选项。[手动 Builder 回执](evidence/pvp-engineering-web-manual.public.json)

工程大厅与库位只监听本机 5484。运行 `node scripts/serve-wave4-pvp-engineering-v1.mjs <工程数据目录> <本地 Web 导出目录>`，再运行 `node scripts/verify-wave4-pvp-engineering-web-v1.mjs <同一工程数据目录>` 复核。两套目录均位于 `build/wave4-web`。正式发布选择、未支持的能力和媒体仍需独立准入。[双席开局回执](evidence/pvp-engineering-web.public.json)

工程服务重启后，同两间房恢复原签名开局和两席。继续完成 Movement、Assault、Combat、任务计分、清理和下一轮开始，各房追加 16 个明确确认的签名动作，进到第 2 轮 Movement。移动、突击与战斗阶段用合法结束激活或 Pass 测回合控制。完成后两席重新进入并核对同一状态哈希。

在原工程数据目录和两房开局记录运行 `node scripts/verify-wave4-pvp-engineering-web-v1.mjs <同一工程数据目录> --continue-round`。该步骤从原始五动作检查点验至第二轮开始。进入后续回合后，保留该轮已签名的状态哈希，用实战脚本接续。[双席首轮回执](evidence/pvp-engineering-web-round.public.json)

## 实战检查点

v20 的 500 分原房至第二轮第 55 签，Firebat 遇到两道火墙，所属席第 44 签选择来源，第 48 签结算 4 点伤害并移除两个模型，第 49 签重排后完成 Run。满额 2000 分原房至首轮第 36 签。Siege Tank 的普通攻击 Twin Cannon 在第 23 签经防守席 Ground Armor 后，第 26 签由防守席分配并移除一名 Slayer。两份检查点均从原开局的签名延续。[500 分实战回执](evidence/pvp-engineering-web-creep-displacement-combat-skirmish.public.json) · [2000 分实战回执](evidence/pvp-engineering-web-creep-displacement-full-budget-combat-standard.public.json)

同一 v20 500 分房沿原签名打完五轮，第 177 签按任务轮数结束，玩家二以 1–0 获胜。原房双席恢复通过。独立服务从同一签名数据库的副本恢复桌面和 390 px 手机两席，终态、比分、胜方及七次攻击的回执逐字段一致，新增签名 0。[500 分终局](evidence/pvp-engineering-web-creep-displacement-match-skirmish.public.json) · [独立双席冷重放](evidence/pvp-engineering-web-creep-displacement-terminal-replay-skirmish.public.json)

同一 v20 满额原房第 45 签由 Stukov 席实付 1 BM 切入 Siege Mode。第 57 签结清 Shock Cannon，盖板覆盖主目标的一名 Slayer，按 BT+4 投 5 骰，固定 Surge 1，1 个命中绕过护甲，另投 1 颗护甲骰。该落点形成一批，第 57 签武器收尾，验签到第三轮第 72 签。逐批审计从同一房间的签名验证炮手、变形和原骰，累计覆盖 11 间原房的 16 发 Shock Cannon。[v20 实签 Siege 检查点](evidence/pvp-engineering-web-creep-displacement-full-budget-siege-standard.public.json) · [逐批审计](evidence/pvp-siege-template-settlement-audit.public.json)

第 72 签 Warp Conduit 结束该单位的移动激活，玩家一先取得激活结束反应的优先权。第 73 签玩家一放弃，第 74 签玩家二结清 Brutal Instinct，反应关闭并恢复玩家二的移动行动权。整局验收分别核对窗口优先席和窗口关闭后的行动席。[交接原签](evidence/pvp-creep-v20-standard-conduit-reaction-handoff.public.json)

同一 v20 满额房第三轮再次使用 Shock Cannon。第 93 签封存 5 颗命中骰，防守席第 95 签使用 Ground Armor，第 97 签选择 TOUGH 的护甲转换。第 98 签按原命中骰、护甲骰及所选转换完成结算。主批固定 Surge 1，移除一名 Slayer 并扣 1 Supply，武器收尾一次。原房核对至第 108 签。统一审计同时复核这次主批和 v19 溅射批的护甲续接，两房的对照均拒绝篡改已封存的盖板落点。[第二发 Shock Cannon 与护甲反应原签](evidence/pvp-engineering-web-creep-displacement-full-budget-siege-reaction-standard.public.json) · [逐批审计](evidence/pvp-siege-template-settlement-audit.public.json)

同一 v20 满额房第四轮实签两批 Shock Cannon。防守席第 135／137 签对首批溅射签入 Ground Armor 和 TOUGH。第 138 签按原命中骰、护甲骰和所选转换结清溅射，投 1 骰、无 Surge。第 139 签结清主批，投 5 骰、固定 Surge 1，武器和声明各收尾一次。两批均无伤亡，原房已核对至第 142 签。统一审计另复核两批和封存落点的篡改对照。[第三发 Shock Cannon 两批原签](evidence/pvp-engineering-web-creep-displacement-full-budget-siege-spillover-standard.public.json)

第五轮第四发 Shock Cannon 有三个批次。第 176／177 签分别结算两个溅射批，各投 1 骰、无 Surge。第 178 签保留主批命中骰，防守席第 180／182 签签入 Ground Armor 与 TOUGH，第 183 签按原骰结清主批，投 5 骰、固定 Surge 1，武器和声明各收尾一次。三批均无伤亡。审计拒绝篡改后续签名批次选定的单位。[第五轮原房回执](evidence/pvp-engineering-web-creep-displacement-full-budget-siege-fifth-round-standard.public.json)

v20 的 2000 分原房在第五轮第 194 签以 2–2 结束。原服务与独立服务均恢复桌面、390 px 手机两席。终态、比分和四发 Shock Cannon 的全部批次回执逐字段一致，独立服务新增签名 0。[2000 分原房终局](evidence/pvp-engineering-web-creep-displacement-full-budget-match-standard.public.json) · [独立双席冷重放](evidence/pvp-engineering-web-creep-displacement-full-budget-terminal-replay-standard.public.json)

统一审计现覆盖 12 间原房、21 发 Shock Cannon。每个主批和溅射批均将实际模型 ID 对回该批签名封存的覆盖与目标，核对签名骰池、掷骰、伤亡席位和武器收尾。对照拒绝替换受击模型、改动骰池或批次封存哈希、改动已签跳过目标和提前结束声明。首批触发 Detonation 摧毁坦克的用例中，已声明的后续主批继续结算，覆盖已空的批次按原签跳过且不掷骰。v20 和 v23 各自四发的整局回执与独立终局冷重放一致。[Shock Cannon 原签审计](evidence/pvp-siege-template-settlement-audit.public.json)

v23 满额 2000 分原房第 48 签实付 1 BM 切入 Siege Mode，第 57 签结清首发 Shock Cannon。主批覆盖一个 Slayer 模型，投 5 骰，固定 Surge 1，另投 1 颗护甲骰。移除受覆盖的模型、扣 1 Supply，并完成武器。检查点核对至第二轮第 58 签，原房继续实战。[v23 原房 Siege 回执](evidence/pvp-engineering-web-slayer-elevated-full-budget-combat-standard.public.json)

同一 2000 分原房第三轮第 85–88 签结清第二发 Shock Cannon。主批覆盖四个模型，按 BT+4 投 8 骰。固定 Surge 4 使四个命中绕过护甲，造成 8 点伤害。防守席沿用原骰，手选移除两个受覆盖模型并扣 1 Supply，随后武器和攻击声明各收尾一次。检查点核对至第 118 签。[2000 分防守方伤亡签名](evidence/pvp-engineering-web-slayer-elevated-full-budget-siege-defender-standard.public.json)

第四轮第三发 Shock Cannon 在第 120 签先结算 Tal’darim Pylon 溅射，覆盖 1 个模型、投 1 骰、无 Surge。第 123 签结清主批，覆盖 3 个模型、投 7 骰、固定 Surge 3。两个批次分别结算伤害，武器和声明在第二个批次后各收尾一次。检查点核对至第 131 签。[2000 分两批原签](evidence/pvp-engineering-web-slayer-elevated-full-budget-siege-spillover-standard.public.json)

第五轮第 157 签声明第四发 Shock Cannon。第 159 签的溅射批覆盖一个模型，投 1 骰且无 Surge；第 162 签的主批覆盖两个模型，按 BT+4 投 6 骰并使用固定 Surge 2。两批均无伤亡，主批结清后武器和声明各收尾一次。2000 分原房第 173 签以 0–3 结束。独立服务从桌面与 390 px 手机恢复双席，四发炮击的批次、终态与比分逐字段一致，新增签名 0。[原房终局](evidence/pvp-engineering-web-slayer-elevated-full-budget-match-standard.public.json) · [独立冷重放](evidence/pvp-engineering-web-slayer-elevated-full-budget-terminal-replay-standard.public.json)

同场四发共六批都按各自目标核对 Aftershock Rounds。Size 3 的 Slayer 主批和 Tal’darim Pylon 溅射每个确认伤害骰均为 3 点；Size 2 的 Adept 和 Zealot 批次均为 2 点。[逐批伤害审计](evidence/pvp-siege-template-settlement-audit.public.json)

v23 500 分原房第 86–91 签完成 Fire it Up。先结算普通射击的 2 点伤害，再结算覆盖两个模型的 FT 主批。FT 主批投 2 骰，固定 Surge 2，最终 0 伤害，武器收尾一次。检查点核对至第 100 签。[500 分两类射击回执](evidence/pvp-engineering-web-slayer-elevated-fire-it-up-skirmish.public.json)

同一 500 分原房第五轮第 174 签以 0–0 结束。独立服务从桌面与 390 px 手机恢复两席，终态、盖板、火墙、比分和原房逐字段一致，新增签名 0。两种规模均完成 v23 工程房的原房整局和终局冷重放。[500 分原房终局](evidence/pvp-engineering-web-slayer-elevated-match-skirmish.public.json) · [独立冷重放](evidence/pvp-engineering-web-slayer-elevated-terminal-replay-skirmish.public.json)

v24 在新工程房冻结显式 Pass 移交。500／2000 分均完成桌面导出与重导，服务换回 v19 默认值后，390 px 手机来宾仍从冻结的 v24 Builder 提交同版军表。两席冷恢复同一签名棋面，实际选用的来源定义分别为 64／82 条。正式整版准入仍待完成。[500 分发布选择](evidence/pvp-explicit-phase-pass-skirmish-release-selection-web.public.json) · [2000 分发布选择](evidence/pvp-explicit-phase-pass-standard-release-selection-web.public.json)

同一 v24 500 分原房继续六签开局。桌面与 390 px 手机分别部署两名 Slayer、四名 Firebat，并由 Firebat 席实付一张卡放火墙。满额 2000 分原房也继续六签，由桌面席部署两名 Slayer，390 px 手机席部署 Stukov 并设置 Infested Missile Turret。结构可用，Detection 和 Ocular Overwatch 仍受生成当轮限制。两房均通过双席恢复及开局重放。[500 分开局](evidence/pvp-engineering-web-explicit-phase-pass-skirmish.public.json) · [2000 分开局](evidence/pvp-engineering-web-explicit-phase-pass-full-budget-standard.public.json)

v25 在军表实际购买 Artanis 时绑定 Phase Prism。单位生命周期适配器复用预备队提名、Supply 校验和 PLACE（0）接触摆放。火墙消费者只检查落点，自动命中消费者先结算仍在预备队的 Artanis。Artanis 存活则入场并让友军返回预备队，若入场前被消灭则友军留在原位。两种结果都结束 Artanis 的激活一次。三个原生场景冷重放通过，新增游戏原子 0。满额 2000 分建房在默认配置回到 v19 后通过两席冷恢复，同一原房随后通过六签开局和双席重放。[原生原签](evidence/phase-prism-fire-wall-native.public.json) · [2000 分发布选择](evidence/pvp-phase-prism-full-budget-standard-release-selection-web.public.json) · [2000 分开局](evidence/pvp-engineering-web-phase-prism-full-budget-standard.public.json)

三个 Web 专项工程房分别实签正常换位、火墙后存活换位及入场前被消灭。390 px 手机可直接提交原生的目标模型和落点字段。独立服务重启后从桌面与手机恢复两席，7 个动作的签名状态哈希逐一匹配，新增签名 0。[Web 双席实签](evidence/phase-prism-fire-wall-web.public.json) · [独立双席冷重放](evidence/phase-prism-fire-wall-cold.public.json)

工程数据候选 v3 为轮末落点加入 Deep Tunnel 的 Ravager Burrow。先验证 Wave3 原快照，再确认两版 Ravager 的原始记录哈希和规则内容哈希一致，沿用原确认单据的 32 mm。圆形直径是 Wave3 已记录的解释。候选保持 115 条选入记录，四张军表通过来源和合法性校验。[轮末落点候选回执](evidence/pvp-data-candidate-token-round-end.public.json)

v26 满额 2000 分房同时绑定实际军表上的 Adept 和 Ravager。原生施放适配器生成各自标记，单位生命周期适配器处理以标记为领队的队形，原有共享轮末队列交给标记所属席决策。桌面重导军表后，默认选择改回 v19，390 px 来宾仍从冻结的 v26 Builder 提交，双席冷恢复同一房间与绑定。新增游戏原子 0。[满额建房及双席恢复](evidence/pvp-token-round-end-full-budget-standard-release-selection-web.public.json)

同一 v26 满额原房通过六签开局与双席重放。桌面席部署 Reaver，390 px 手机席部署三个 Corpser 模型，再付 2 BM 实签召唤三个 Roachling 模型。该次开局核对了手机原生落点表单以及衍生单位的 0 Supply。[v26 2000 分原房开局](evidence/pvp-engineering-web-token-round-end-full-budget-standard.public.json)

v26 轮末在工程原生房实签 25 次并通过冷重放。原有生命周期守卫曾在共享队列接管前拒绝安排待办。修正后，轮末动作只在匹配房间冻结政策且没有已打开的后继时交接，已打开的后继仍须先结清。Adept 付 1 PE 设置 Shade 并在第 20 签摆放；Ravager 付 1 BM 设置 Burrow，在第 23 签跳过摆放。轮末清理移除两枚标记。[v26 轮末原签](evidence/token-round-end-native-v26.public.json)

v27 为实购 Ravager 或 Cocoon 路线产生的 Ravager 绑定已有的 4 英寸 Squadron。原生棋位的 Adept 与 Ravager 分别在第 20／23 签整队落地。Ravager 的轮末棋面记录 4000 毫英寸队形范围，两枚已付费标记在清理时移除。25 个原签冷重放与终态一致。新增游戏原子 0。[v27 轮末原签](evidence/token-round-end-native.public.json)

v28 在同房具备火墙和标记引导摆放时接入轮末中断。落点校验按火墙实际矩形轮廓计算。原生和 Web 两间 2000 分规模专项房各有 25 签，双方实花 460／2000 分。初次触发消耗原火墙，先结算激活外 HITS 5 (1)，幸存 Ravager 在第 23 签完成已付费的摆放。Web 由桌面席摆火墙，390 px 席支付 Burrow 并提交轮末落点。双席恢复和独立冷重放均通过。[原生](evidence/token-round-end-fire-wall-native.public.json) · [Web 双席](evidence/token-round-end-fire-wall-web.public.json)

采用 Ravager 剩 1 伤口的声明棋位复验致死分支。第 23 签先结算 3 点伤害并移除 Ravager 及其 Burrow，随后取消同一轮末摆放。第 24 签关闭该轮末机会，第 25 签清理。原生独立冷重放一致。[致死取消](evidence/token-round-end-fire-wall-lethal.public.json)

v28 的 500 分对阵双方花满。桌面席导入、导出和重导军表后，默认 v19 的服务仍给受邀席打开冻结的 v28 Builder。双方冷恢复后，沿原房五签开局，桌面部署四名 Firebat，390 px 席部署四名 Adept。两席在初始部署后恢复同一签名棋面。[发布选择](evidence/pvp-token-round-end-fire-wall-skirmish-release-selection-web.public.json) · [500 分原房开局](evidence/pvp-engineering-web-token-round-end-fire-wall-skirmish.public.json)

500 分另用 Adept 原领队剩 1 伤口的专项棋面。轮末第 20 签触发火墙，结算 5 点伤害，移除领队在内的两名模型。390 px 席第 25 签另选领队并提交两名幸存者的落点，既付的 1 PE 保持原扣款。27 签独立冷重放一致。[领队重排](evidence/token-round-end-fire-wall-replan-web.public.json)

Nerazim Watchers 的原生 500 分专项也实签了 Shade、火墙伤亡及第 25 签领队重排，27 签独立冷重放一致。Incinerator Gauntlets 的轮末 SET 由原有火墙执行器调用 HITS，再交回共享轮末摆放队列。v28 在此时完成了 13／16 个有准入来源的新增规则原子。[Watchers 原生重排](evidence/token-round-end-fire-wall-watchers-replan-native.public.json)

v28 Builder 复核 21 条媒体绑定。500 分原房的第 29 签副本供战桌媒体独立恢复。桌面和 390 px 席均加载 Firebat 商品照，11 条单位媒体状态与 Builder 一致。本地 BGM 实际循环并暂停，两席查看前后的棋面与重放相同。[Builder 媒体](evidence/pvp-builder-media-web-v28.public.json) · [战桌媒体](evidence/pvp-battlefield-media-web-v28.public.json)

2000 分双方各花满 2000 矿，Builder 保留传入的卡牌、编队规模和升级。桌面 Terran 军表同时选用 Firebat 与 Siege Tank，手机 Zerg 军表选用 Ravager、Corpser 与 Cocoon。默认改回 v19 后，双方仍在同一 v28 原房恢复，Ravager 的 32 mm Burrow 和 Squadron 继续绑定。[2000 分发布选择](evidence/pvp-token-round-end-fire-wall-standard-release-selection-web.public.json)

同一 2000 分原房完成六签开局。桌面席部署四名 Firebat，390 px 席部署三名 Corpser，再通过原生落点表单支付 2 BM 召唤三名 Roachling。双席恢复同一开局签名。500 分原房的第 19 签是 Quad K12 射击，第 20 签由防守席确认伤亡。Adept 第 6 签设置 Shade，第 34 签完成同一标记的整队摆放，第 36 签完成清理，第 39 签打开第二轮。[2000 分原房开局](evidence/pvp-engineering-web-token-round-end-fire-wall-full-budget-standard.public.json) · [500 分原房首轮](evidence/pvp-token-round-end-fire-wall-skirmish-round-one-web.public.json)

2000 分原房在第 7 签经 Cocoon 变形生成 Ravager。军表中另一个 Ravager 在第 12 签设置 Burrow，第 22 签完成 Plasma Discharge 攻击并造成一名伤亡，第 42 签按同一 Burrow 完成轮末摆放。第 44 签清理，第 46 签进入第二轮。[2000 分原房首轮](evidence/pvp-token-round-end-fire-wall-standard-round-one-web.public.json)

同一 2000 分原房第 55 签支付 1 CP 切换到 Siege Mode。第 69 签先结算 Roachling 溅射，覆盖一名模型，投 1 骰，未触发 Surge。Corpser 主批覆盖两名模型，投 6 骰，固定 Surge 2。防守席沿用已签骰池，第 71 签确认移除一名模型并扣 1 Supply，武器和声明各收尾一次。核对至第 72 签。[原房首发 Shock Cannon](evidence/pvp-token-round-end-fire-wall-standard-siege-web.public.json)

同一签名链第 77 签声明 Fire it Up，普通射击批第 80 签造成 1 点伤害。FT 主批覆盖一名 Corpser，投 1 骰、固定 Surge 1，第 83 签结算 0 点伤害并完成武器。两种盖板各自通过签名批次审计，火焰模板 190 × 60 mm 继续按工程估算使用。[同房两种盖板回执](evidence/pvp-token-round-end-fire-wall-standard-template-coexistence-web.public.json)

第二轮轮末，第 102 签后原房同时提供两个 Burrow 的开始动作。验收脚本依原生选项顺序续签。变形 Ravager 第 104 签按自己的标记摆放，实购 Ravager 第 107 签放弃摆放。第 109 签清理，连同第 102 签的前缀哈希完整核对。[两个 Burrow 的原房续签](evidence/pvp-token-round-end-fire-wall-standard-two-burrows-web.public.json)

第三轮，第 132–134 签打出第二发 Shock Cannon。友方 Firebat 与敌方 Ravager 各吃一个独立溅射批，均覆盖 1 个模型、投 1 骰且无 Surge。Corpser 主批覆盖 1 个模型，投 5 骰、固定 Surge 1，实际移除本批覆盖的模型，武器和攻击声明各收尾一次。同一原局核对至第 145 签。[第二发盖板逐批结算](evidence/pvp-token-round-end-fire-wall-standard-second-siege-web.public.json)

同一 500 分原房在第三轮出现 Firebat 的 Run 落点与仍在棋面的矩形火墙重叠。验收脚本按实际底座和旋转后的标记轮廓筛选全队落点。修正后的四模型 Run 在第 86 签触发火墙，前态哈希等于第 85 签的后态哈希。第 90 签结算 4 点伤害、两名伤亡和 1 Supply，随后由幸存两名 Firebat 在第 91 签重排并完成 Run。[第三轮续签](evidence/pvp-token-round-end-fire-wall-run-continuation-skirmish.public.json)

v28 的 500 分原房在第五轮第 168 签以 1–2 结束。两次火墙伤害分别在第 90、129 签结清，第二次移除余下的两名 Firebat。独立服务恢复桌面与 390 px 两席，签名终态、比分、攻击和火墙回执逐字段一致，新增签名 0。[500 分原房整局](evidence/pvp-engineering-web-token-round-end-fire-wall-match-skirmish.public.json) · [独立双席冷重放](evidence/pvp-engineering-web-token-round-end-fire-wall-terminal-replay-skirmish.public.json)

v28 的满额 2000 分原房在第五轮第 248 签以 5–1 结束。三发 Shock Cannon 共七批。第三发第 185 签先结清 Ravager 溅射，覆盖 1 个模型、投 1 骰且无 Surge。第 187 签的 Roachling 主批覆盖 3 模型、投 7 骰、固定 Surge 3，防守席沿原骰移除三个召唤模型，Supply 扣 0。独立服务恢复桌面与 390 px 两席，终态、比分、Shock Cannon 和 Firebat FT 结算均与原房逐字段一致，新增签名 0。[2000 分原房整局](evidence/pvp-engineering-web-token-round-end-fire-wall-full-budget-match-standard.public.json) · [独立双席冷重放](evidence/pvp-engineering-web-token-round-end-fire-wall-full-budget-terminal-replay-standard.public.json)

从同一 2000 分原房的 248 张签名回执逐骰复核三发 Shock Cannon。七批均按实际覆盖数校验，主批加 4 骰及固定 Surge，溅射按覆盖数投骰且无 Surge。核对盖板声明、原骰续接、伤亡签名方及武器收尾。另用 Firebat 的消费者核对第 80／83 签的普通批与 FT 主批。独立双席冷重放与原房报告逐字段一致。[v28 双模板结算审计](evidence/pvp-siege-template-v28-terminal-audit.public.json)

### v28 工程候选收尾

冻结同一套 115 条数据记录，继续隔离四个记录下的 39 个来源定义。只读收尾核对两套满额军表、导入导出、冻结的发布与任务、原房终局、双席冷重放以及 Builder 和战桌媒体。新增签名为 0，沿用既有两场整局。Firebat FT 按 190 × 60 mm 工程估算，近战使用已有双席专项证明，远程使用 2000 分原房回执。Shock Cannon 保持 Ø127 mm，感染炮塔底座 Ø80 mm 仍为工程估算。[收尾校验结果](evidence/pvp-engineering-closeout.public.json)

工程大厅使用 `--token-round-end-fire-wall-abilities` 选择 v28。整版准入仍有 Slayer 其他目标和障碍、Infested Detonation 剩余移除入口，以及 Firebat 模板的完整交互范围。后续按实际变更检查对应入口，复用 v28 的整局证据。生产发布保持暂停。

Infested Trooper 和 Infested Marine 的末模型在 Disengage 无法落位时，各从两签原生前缀接续 Web 实签。原生表单发起 Disengage，Detonation 与其伤亡选择结清后各移除末模型一次。Marine 扣 1 Supply，Trooper 扣 0。两房共 12 签，独立只读冷重放保持原终态哈希及执行器签名，新增签名 0。[末模型 Web 实签](evidence/detonation-disengage-last-web.public.json) · [独立冷重放](evidence/detonation-disengage-last-web-cold.public.json)

Khassar 四个原生专项共 38 签，补齐 Marine 在委托 Fight 中的 Detonation，以及 Trooper 在委托射击、Charge IMPACT 和原委托者阵亡时的 Detonation。各案独立冷重放，原伤亡顺序、委托收尾和 Supply 扣减一致。[四个委托原签](evidence/detonation-khassar-alternate-infantry.public.json)

Trooper 在目标选定后的 Dark Swarm 分支通过两个原生整轮，共 55 签。使用 Dark Swarm 时没有开启 Detonation，放弃时沿原目标和伤亡批次触发 Trooper 的 Detonation。后一分支由 Web 双席续签六次，390 px 席可确认反应。原伤亡结算和目标反应各收尾一次，独立冷重放没有新增签名。[两条原生路径](evidence/detonation-target-trooper.public.json) · [Web 续签](evidence/detonation-target-trooper-web.public.json) · [独立冷重放](evidence/detonation-target-trooper-web-cold.public.json)

Trooper 的 Detonation 也接续了 Head Shot、Shaped Blast 和 Smart Shells 三种已声明攻击，共 27 签并独立冷重放。两发 Shock Cannon 的审计逐批核对原骰、覆盖名单、主批和溅射、伤亡签名方，以及武器完成后才关闭声明。[三个原生声明](evidence/detonation-declaration-trooper.public.json) · [两发盖板审计](evidence/pvp-siege-template-trooper-declaration-audit.public.json)

三个声明的 Web 后继由双席实际确认，共 17 签。两个盖板场景继续原先封存的声明与覆盖批，移动端可处理 Trooper 的伤亡反应。独立冷重放核对三个终态，新增签名 0。[Web 续签](evidence/detonation-declaration-trooper-web.public.json) · [独立冷重放](evidence/detonation-declaration-trooper-web-cold.public.json)

High Templar 的 Psionic Storm 在 Trooper 上覆盖 Detonation 的使用与放弃，共两个原生整轮、53 签。使用分支由 390 px 防守席继续原伤亡链并移除施法者，随后 Storm 沿原骰、原伤亡选择结算一次。Web 双席续签五次，独立冷重放一致。[原生整轮](evidence/detonation-storm-trooper.public.json) · [Web 双席](evidence/detonation-storm-trooper-web.public.json) · [独立冷重放](evidence/detonation-storm-trooper-web-cold.public.json)

Ravager 在 Movement 实签设置 Corrosive Bile，延迟到 Assault 结算。Trooper 的使用和放弃 Detonation 分支共 52 签，均完成第一整轮。使用时实际移除 Ravager，原批次保留骰值及伤亡顺序并完成一次。390 px 席在 Web 双席续签四次，独立冷重放一致。[原生整轮](evidence/detonation-bile-trooper.public.json) · [Web 双席](evidence/detonation-bile-trooper-web.public.json) · [独立冷重放](evidence/detonation-bile-trooper-web-cold.public.json)

Trooper 参与 Consume 的两种 Web 发起合计 10 签。Plague 是七签，使用 Detonation 后 Defiler 存活，原已付费施法结清。Dark Swarm 是三签，付款移除原射击目标 Trooper，原射击批在同一签名中跳过并正常结束武器序列及激活。两房各移除一次费用模型，双席恢复和独立冷重放一致。[Web 双席](evidence/consume-trooper-web.public.json) · [独立冷重放](evidence/consume-trooper-web-cold.public.json)

Goliath 依次实射 Autocannon 和 Underbelly Machine Gun。后一武器的伤亡分配触发 Trooper Detonation，原武器序列保留骰值和伤亡顺序，再分别按 Goliath 阵亡或存活收尾。两个原生场景共 15 签，均独立冷重放。[双武器原签](evidence/detonation-weapon-sequence-trooper.public.json)

Raven 实签发射 Seeker Missile。延迟伤害在激活外开启 Trooper 的 Detonation，由先手标记席获得优先权，无激活 ID。使用与放弃共两个原生整轮、50 签。使用分支通过 390 px 防守席的 Web 双席四签及独立冷重放，Seeker 保留原伤亡顺序并收尾一次。[原生整轮](evidence/detonation-seeker-trooper.public.json) · [Web 双席](evidence/detonation-seeker-trooper-web.public.json) · [独立冷重放](evidence/detonation-seeker-trooper-web-cold.public.json)

Stukov 的 Bio Kill Switch 直接伤害触发 Trooper Detonation。原生六签与 Web 双席三签均实测 Stukov 阵亡后，原伤害及 Infestation 清理各完成一次。独立冷重放确认相同终态。[原生](evidence/detonation-bio-kill-switch-trooper.public.json) · [Web 双席](evidence/detonation-bio-kill-switch-trooper-web.public.json) · [独立冷重放](evidence/detonation-bio-kill-switch-trooper-web-cold.public.json)

Marine 的 Detonation 补验 Sabotage Drone 与 Photon Overcharge。两个使用和两个放弃场景共 125 签，均走完原生第一轮。Web 双席各续签五次并通过独立冷重放。Drone 路线实际移除伤害来源后仍完成原批次，Photon 路线由六模型 Marine 经 Ventral Sacs 入场，反击移除 Zealot 模型并完成原 Photon 批次。[Drone 原生](evidence/detonation-drone-marine.public.json) · [Drone Web](evidence/detonation-drone-marine-web.public.json) · [Drone 冷重放](evidence/detonation-drone-marine-web-cold.public.json) · [Photon 原生](evidence/detonation-photon-marine.public.json) · [Photon Web](evidence/detonation-photon-marine-web.public.json) · [Photon 冷重放](evidence/detonation-photon-marine-web-cold.public.json)

Slayer 通过 Warp Prism Phase 摆放两个模型，绕开旋转 90° 的两枚官方 40 × 100 mm Hydralisk 底座，并向 Ravager 施加 Bloodshard Blink 标记。原生签名通过冷重放，390 px 席用同一落点经 Web 确认，双席恢复一致。本案验证圆底座队形受直角矩形底座限制的情形。[原生](evidence/slayer-placement-rectangular-blockers.public.json) · [Web 双席](evidence/slayer-placement-rectangular-blockers-web.public.json)

同一 Warp Prism Phase 队形也通过底座转至 135° 的场景。原生与 390 px 席分别提交双模型落点，终态哈希一致。方向证明合入两枚同向矩形，实际落点仍逐模型校验。[斜向矩形原生](evidence/slayer-placement-diagonal-blockers.public.json) · [Web 双席](evidence/slayer-placement-diagonal-blockers-web.public.json)

Blink 和 Warp Prism Phase 均通过同一混合障碍棋面。原生规则器把 130°、135° 的 Hydralisk 底座与不可通行墙体合入同一次队形求解。完整距离下界为 5.755 英寸，分别去掉墙体、130° 底座或 135° 底座会降到 5.043、2.327 或 1.751 英寸。两条 PLACE 各实签一次，双模型终态与 Web 双席重放逐条一致。另复验原有 135° 底座和纯墙体两房，原终态哈希一致。[混合障碍原生](evidence/slayer-placement-mixed-blockers.public.json) · [Web 双席](evidence/slayer-placement-mixed-blockers-web.public.json)

两条 PLACE 另各实签一次，标记带两枚 90° 矩形底座的 Hydralisk 单位。连续距离证明按两个模型各自的真实边与角计算，墙体把随队落点下界从 1.001 英寸推到 4.031 英寸。原生校验接受 4.032 英寸的实际落点，并拒绝错误的方向和更远的落点。原生冷重放及 Web 双席恢复后的两条终态哈希分别一致。旧混合障碍的 Warp Prism Phase 再次重放到原终态。[矩形目标原生](evidence/slayer-placement-rectangular-target.public.json) · [Web 双席](evidence/slayer-placement-rectangular-target-web.public.json)

v27 的 2000 分 Web 原房双方都花满预算。桌面席导出与重导后，房主服务默认值切回 v19，390 px 受邀席仍由准备房的冻结 v27 Builder 提交。独立服务恢复双席时保留同一候选、同一棋面及 Ravager 的 Squadron 来源定义。[v27 满额建房与双席恢复](evidence/pvp-token-leading-coherency-full-budget-standard-release-selection-web.public.json)

v27 原房第三轮从第 77 签续打时，Reaver 的 Siege Triangulation 触发位移模型归属校验。位移查询与执行现在从签名几何计划读取实际移动单位。第 78 签由桌面席确认，移动单位为 Solarite Scarab，行动来源仍记录为 Reaver。该签的前态哈希与第 77 签一致。[v27 原房第 78 签](evidence/pvp-reaver-child-displacement-v27-original-web.public.json)

同一 v27 满额 2000 分原房第五轮第 171 签以 1–0 结束。Solarite Scarab、Phasing Scarab 和基础 Scarab 分别在第 89、123、161 签结算攻击并移除本体，覆盖 Proximity Detonation 与 Explosive Charge。基础 Scarab 的伤亡数为 0，仍按结算移除一次。桌面及 390 px 两席在独立服务冷恢复，攻击账、比分和终态逐字段一致，新增签名 0。[v27 原房终局](evidence/pvp-engineering-web-token-leading-coherency-full-budget-match-standard.public.json) · [独立双席冷重放](evidence/pvp-engineering-web-token-leading-coherency-full-budget-terminal-replay-standard.public.json)

同一 v27 原房再完成六签开局。桌面部署 Reaver，390 px 手机部署 Corpser 并实付 2 BM 召唤三名 Roachling。开局第一签对回建房哈希，第六签对回终态。双方各自重放、恢复并读到同一棋面。[v27 满额原房开局](evidence/pvp-engineering-web-token-leading-coherency-full-budget-standard.public.json)

另一间满额 2000 分 Web 工程棋位由桌面席在第 3 签付 1 PE 设置 Shade，第 20 签摆放四名 Adept 模型；390 px 手机席在第 5 签付 1 BM 设置 Burrow，第 23 签摆放 Ravager。四次均由各自席位填入原生表单、预览并确认。两席清理后重进，独立原生引擎冷重放 25 个签名动作与终态一致。[v27 两席表单原签](evidence/token-round-end-web.public.json)

两间工程房已继续完成 Move、真实攻击与第二轮任务计分，进入第三轮。500 分 Slayer 的 Particle Disruptors 移除一个 Firebat 模型，Firebat 随后完成 Perdition Flamethrower 攻击。2000 分 Infested Marine 的 Infested C-14 Rifle 完成攻击结算。检查点分别在第 52 和 54 个签名动作，两房当时的比分均为 0–0。结算沿用各房首次开局时冻结的能力配置。

两席在桌面和手机布局恢复各自身份。后续动作由浏览器测试经对应席位的 Web API 提交，每步走预览、显式确认、控制租约和签名结算。运行 `--combat-checkpoint` 可只读核对已签名攻击，运行 `--continue-match` 可从原签名进度推至终局。第三轮检查点保留用于复核。Firebat 的模板估算与正式几何继续待核。[双席实战检查点](evidence/pvp-engineering-web-combat.public.json)

## 原配置两场终局

两间工程房均从第四轮服务重启后恢复，按原冻结配置继续执行到第五轮任务终局。每场共 97 个签名动作，包含 3 次实际攻击。500 分玩家一以 1–0 获胜，实际移除 4 个 Firebat 模型。2000 分玩家二以 2–0 获胜，Infested Marine 最后一次攻击实际移除 Reaver。两席分别重连，并通过终局状态哈希和原生重放核对。该回执对应各房首次开局时冻结的能力配置。[双席终局回执](evidence/pvp-engineering-web-match.public.json)

## 新工程房的能力配置

工程服务可用 `--verified-abilities` 创建带已验能力的新房。500 分从同一候选读取 Slayer 的 Bloodshard Blink 和 Seek Bloodshed，适用范围仍是单模型。2000 分绑定三种 Scarab 的召唤、武器、两类强制触发和 Timed Life，并使用所选任务的 Supply 原始记录。已有房间按各自的建房记录恢复规则配置。

服务开启新房配置后，可用 `--continue-match --original-rooms` 续验已签名的原配置房间。上文两间房均已在第四轮重启后恢复，继续签名原生动作。

原生工厂测试 `node scripts/verify-wave4-pvp-engineering-openings.mjs --signed --verified-abilities` 已通过两种规模。两房各 5 个签名动作并独立冷重放。[新配置原生开局回执](evidence/pvp-engineering-ability-openings.public.json)

新配置也通过两种规模的浏览器建军、提交、建房、双边部署和双席地图重连。每场验证预览无状态写入，完成 5 个签名动作并核对两席重放。Web 房实际安装的定义 ID 与原生开局证据逐条一致。新能力的浏览器内使用和完整对局仍待验。[新配置 Web 开局回执](evidence/pvp-engineering-web-abilities.public.json)

使用 `--directed-abilities` 创建采用新版 Slayer 方向规则的工程房。500 分安装双模型 Bloodshard Blink、Warp Prism Phase 与新版 Seek Bloodshed，2000 分继承三种 Scarab 的召唤及两类触发。两规模各 5 个原生签名开局动作已通过独立冷重放。[方向规则配置的原生开局](evidence/pvp-engineering-directed-openings.public.json)

两规模的方向规则配置随后各完成 5 个 Web 签名开局动作。桌面与手机席位完成建军、建房、实际部署、地图重连与开局重放，房间的能力定义逐条与原生开局一致。专项能力实战和终局从这两条开局哈希续验。[方向规则配置的 Web 开局](evidence/pvp-engineering-web-directed.public.json)

运行 `--continue-match --from-opening` 可沿方向规则的开局签名进入后续回合。验证脚本经两个浏览器席位的 Web API 使用规则器公布的合法候选、预览和确认。检查点记录 500 分第四轮的双模型 Bloodshard Blink（第 76 个动作，指定 Firebat），以及 2000 分的基础 Scarab／Solarite Scarab 召唤（第 28／52 个动作）。两场都已有实际攻击。该检查点之后继续余下专项操作和终局。[方向规则配置的实战检查点](evidence/pvp-engineering-web-directed-combat.public.json)

500 分房走到第 5 轮终局，比分 1–0，获胜者为玩家一。全房有 131 个签名动作，其中第 84 个动作结算对标记 Firebat 的 Particle Disruptors 攻击并移除三个模型。桌面与手机双席均恢复终局并重放一致。2000 分房的 Explosive Charge 在第 67 个签名动作完成防守方伤亡选择、攻击和 Scarab 自身移除，同一签名序列已独立冷重放至该结算。[500 分终局与 2000 分结算](evidence/pvp-engineering-web-scarab-settlement.public.json)

两个方向规则工程房均已完成五轮终局。500 分 131 个签名动作，玩家一 1–0。2000 分 117 个签名动作，玩家二 2–1。两席各自重连并核对终局状态和重放。500 分主局验 Bloodshard Blink 实战，2000 分主局验 Explosive Charge。Seek Bloodshed 与 Proximity Detonation 在已签名原生前缀的独立 Web 专项房验收。汇总记录每房开局和终局哈希以及专项回执入口。[双规模终局与专项能力](evidence/pvp-engineering-web-directed-match.public.json)

使用 `--certified-abilities` 创建新版 Slayer 工程房，两种分值的建房记录均绑定 `scoped_native_abilities_v4`。新版 500／2000 分房通过同一工程大厅和桌面／390 px 双席建军、部署、恢复和开局重放，各有 5 个签名动作。[新版双规模开局回执](evidence/pvp-engineering-web-certified.public.json)

两间新版工程房都打完五轮。500 分房共 137 签，1–1 平局。第 60 签标记敌方 Firebat，第 72 签结算 Particle Disruptors，第 129 签完成两个模型的 Seek Bloodshed。2000 分房共 120 签，玩家二 2–1。第 66 签完成 Solarite Blast，移除三个目标模型并在结算后移除 Scarab。联动 Scarab 在第四轮突击阶段使用规则器的 Run 候选后继续原局。每间房的两席都重新进入，并各自核对终局重放。Proximity Detonation 由单独的已签触发前缀房验证，完成 Phase Blast、防御结算和自身移除。[新版双规模终局与专项回执](evidence/pvp-engineering-web-certified-match.public.json)

Firebat 喷火模板 190 × 60 mm 仅供工程估算，正式轮廓与尺寸待核。39 条来源继续隔离。[模板量测说明](firebat-template-geometry.zh-CN.md)

使用 `--terrain-abilities` 创建 `scoped_native_abilities_v5` 新房。500／2000 分各完成 5 个正式签名的工程开局动作，核对四张军表、首轮部署和桌面／390 px 双席开局重放。新版专项另覆盖 Seek 绕地形、Blink／Warp Prism Phase 及两条 Scarab 触发。[新版双规模开局](evidence/pvp-engineering-web-terrain.public.json)

两个 `scoped_native_abilities_v5` 工程房均完成第五轮任务终局，桌面与 390 px 席位各自恢复并核对最终状态和重放。500 分房 144 签，1–1，完成 Bloodshard Blink 与标记目标的 Particle Disruptors。Seek Bloodshed 的单／双模型绕地形由同版专项房验收。2000 分房 135 签，玩家二 2–1，实签三种 Scarab 召唤。第 66 签结算 Explosive Charge，Solarite Blast 移除 3 个目标模型。第 127 签结算 Proximity Detonation，Phase Blast 移除 2 个目标模型。两次攻击都先结算再移除 Scarab。[两规模终局与专项回执](evidence/pvp-engineering-web-terrain-match.public.json)

工程配置 `scoped_native_abilities_v6` 新建 500／2000 分双席房。每房由桌面和 390 px 浏览器各导入一套军表，完成入场、原生预览、双方部署及开局重放，各五个签名动作。500 分部署两模型 Slayer 与四模型 Firebat，2000 分部署 Reaver 与六模型 Infested Marine，并从军表绑定 Stukov 的 Goliath 感染转换。同一份候选清单继续隔离 39 个来源定义。[新版双席开局回执](evidence/pvp-engineering-web-formation-terrain.public.json)

新版 500 分房经五轮以 1–1 终局。147 个确认与裁判签名连续，包含 Bloodshard Blink 标记、对同一目标的 Particle Disruptors 实际攻击和友军 Supply 损失后由 Slayer 实际完成 Seek Bloodshed。两席分别从恢复入口重进并核对终局状态及重放。[500 分终局回执](evidence/pvp-engineering-web-formation-terrain-match-skirmish.public.json)

新版 2000 分房经五轮以 4–2 终局，共 131 个签名动作。Reaver 分别召唤 Solarite Scarab、Scarab 和 Phasing Scarab。Solarite 的 Explosive Charge 实签 Solarite Blast，攻击结算后自身移除。两席分别恢复并重放，终态哈希一致。新 Web 专项另签入 Proximity Detonation 的敌军结束激活、Phase Blast 结算和自身移除。[2000 分终局回执](evidence/pvp-engineering-web-formation-terrain-match-standard.public.json) · [Scarab 两种 Web 触发回执](evidence/scarab-trigger-pair-formation-web.public.json)

工程配置 `scoped_native_abilities_v7` 延用同一份候选清单。500／2000 分各自新建房，由桌面与 390 px 手机两席完成导表、入场、双方部署、恢复和开局重放，每房各五签。500 分房的签名起始状态绑定新版 Slayer 障碍证明，2000 分房核对 Stukov 进口 Goliath 转换。[v7 双席开局回执](evidence/pvp-engineering-web-compound-terrain.public.json)

v6 终局在独立重启的工程服务再次由桌面和 390 px 席位核对。500 分 147 签、2000 分 131 签的开局哈希、终局哈希和实际攻击记录均与原回执一致，新增签名动作 0。可用 `--continue-match --from-opening --replay-terminal` 复核已结束的房间。[双规模冷启动终局回执](evidence/pvp-engineering-web-formation-terrain-terminal-replay.public.json)

v7 两间工程房均在原五签开局后继续实战并完成第五轮计分。500 分房 147 签，1–1。第 60 签完成 Bloodshard Blink 标记，第 72 签用 Particle Disruptors 攻击标记目标，第 137 签在真实友军 Supply 损失后完成 Seek Bloodshed。2000 分房 137 签，玩家二以 2–1 获胜。Reaver 实际召唤三种 Scarab。第 64 签成功冲锋触发 Explosive Charge，第 68 签结算 Solarite Blast 并移除攻击者。第 125 签结束敌军激活触发 Proximity Detonation，第 129 签结算 Phase Blast 并移除攻击者。[500 分整局](evidence/pvp-engineering-web-compound-terrain-match-skirmish.public.json) · [2000 分整局](evidence/pvp-engineering-web-compound-terrain-match-standard.public.json)

另从新启动的服务加载新版 Web 包。桌面与 390 px 两席各自重新入场，两个房间的终局状态、动作数与攻击记录均与原回执一致，新增签名 0。39 条来源继续隔离。[500 分冷重放](evidence/pvp-engineering-web-compound-terrain-terminal-replay-skirmish.public.json) · [2000 分冷重放](evidence/pvp-engineering-web-compound-terrain-terminal-replay-standard.public.json)

工程大厅使用 `--firebat-abilities` 创建 v8。建房时从同一份候选清单绑定 Fire it Up、Need A Light? 和 Stimpack，同时校验房间选用的定义未落入 39 条来源隔离。500 分 Terran 军表用一队购买 Need A Light? 的 Firebat、一队未升级的 Firebat 和 Marauder，精确花费 500。两种分值均通过桌面与 390 px 双席导表、部署、恢复及开局重放，各五签。2000 分房核对 Stukov 的 Goliath 转换。Firebat 模板 190 × 60 mm 仅用于工程房。v8 整局与终局重放正在验收。[v8 双席开局回执](evidence/pvp-engineering-web-firebat.public.json)

### Builder 媒体来源

工程大厅的 Builder 以同一冻结发布比较 Wave3 与 Wave4 的记录。获准的 21 个新增单位和卡牌在冻结数据中缺少官方卡图，界面逐条显示来源状态。Firebat 可展开已审查的 Archon 商品照，工程服务只提供与冻结 SHA-256 一致的图像。照片标为官方商品照，卡图仍标为未提供。[Firebat 冻结来源](../../../content/source-releases/wave4-20261127/firebat-product-20261128/unit-base-source.json)

离线构建的桌面 Web 实际展开 Firebat 图像并核对本地字节。390 px Web 实际查看 Infested Marine、Stukov’s Forces 和 Healing Pathogen 的卡图来源提示。[Builder 媒体 Web 回执](evidence/pvp-builder-media-web.public.json)

独立 v19 服务的 500／2000 分 Builder 返回同一份媒体来源清单，回执逐条登记 11 个单位和 10 张卡牌。桌面实际展开 Firebat 商品照并核对冻结字节。390 px 浏览器查看 Slayer、感染步兵及对应卡牌的未提供提示。隔离记录保持在发布清单之外。[v19 Builder 逐 ID 媒体回执](evidence/pvp-builder-media-web-v19.public.json)

战场选中单位面板按签名房间固定的 release ID 和标准化数据哈希读取同一来源。工程房提供 11 个新增单位的媒体状态。数据哈希不匹配时查询拒绝。新建 v8 500 分工程房经真实导表、部署和五签开局，1280 px 和 390 px 两个席位各自恢复后均可查看 Firebat 商品照与 Slayer 的卡图来源提示。查看前后的修订与签名状态哈希一致，两席重放匹配。v8 整局验收继续。[战场媒体 Web 回执](evidence/pvp-battlefield-media-web.public.json)

v19 独立媒体专项从同版 Builder 双席导表和六签开局进入。桌面和 390 px 手机分别从签名房恢复，按房间冻结的发布和数据哈希查看 Firebat 商品照及 Slayer 卡图状态。媒体服务拒绝错误数据哈希，两席查看前后仍为第 6 签且重放一致。[v19 双席开局](evidence/pvp-engineering-web-tactics-media-opening-skirmish.public.json) · [v19 战场媒体回执](evidence/pvp-battlefield-media-web-v19.public.json)

v23 的 500／2000 分 Builder 核对同一清单的 11 个单位和 10 张卡牌。桌面实际加载并校验 Firebat 商品照，手机核对 Slayer、感染步兵和新势力的卡图提示。500 分跨版本恢复原房继续完成六签开局。桌面与 390 px 手机两席分别重进，核对战桌 11 项状态与 Builder 逐 ID 相同，实际加载 Firebat 商品照、查看 Slayer 卡图提示、选择本地 BGM 并循环及暂停。两席查看前后棋面哈希与原生重放一致。[Builder 媒体](evidence/pvp-builder-media-web-v23.public.json) · [500 分开局](evidence/pvp-engineering-web-slayer-elevated-media-opening-skirmish.public.json) · [双席战桌媒体](evidence/pvp-battlefield-media-web-v23.public.json)

### 建军与建房的发布选择

500 分工程准备房创建时固定候选发布和 v8 规则配置。桌面端从 Builder 导出含发布、来源哈希和规模标记的军表并回读，核对单位、升级、卡组、任务和部署。手机席使用旧格式导表，另验证错误规模标记会被拒绝。服务以 v7 默认配置重启后，原准备房仍以 v8 建房。再次重启后，桌面与 390 px 浏览器各自恢复，发布、地图种子和状态哈希一致。[发布选择回执](evidence/pvp-release-selection-web.public.json)

### Siege Tank 模板接线

使用 `--siege-template-abilities` 创建 v9 工程房。冻结 Siege Tank 单位及模板规则记录的来源哈希和内容哈希均与 Wave3 一致，沿用已确认的 Ø127 mm 圆形 BT。实际消费者为 `createOfficialBlastTemplateCoverageRuntimeV1` 和 `createOfficialBlastTemplateAttackRuntimeV1`，武器批次复用原生远程攻击骰、护甲、闪避、伤亡与 Supply。Mode Transformation 和声明升级分别经已有码面特征和声明反应消费者。新增原子 0。

2000 分房的 Builder 导入购买 Mode Transformation、Shaped Blast 和 Smart Shells 的 Siege Tank，并完成军表导出回读、建房与桌面／390 px 双席冷恢复。该房同时有 Shock Cannon 的声明、批次和伤亡后继，以及 Firebat 两条模板攻击执行器。[2000 分 Web 建房回执](evidence/pvp-siege-template-web-room.public.json)

同版原生专项在开阔棋位签入 Mode Transformation 和 Shock Cannon。先结算溅射的 Infested Trooper，1 颗攻击骰、1 颗护甲骰。主目标 Infested Marine 覆盖 6 个模型，投 10 颗攻击骰，固定 Surge 6，防守方选择并移除 5 个模型。整把武器只完成一次，10 个签名动作冷重放一致。这个棋位使用基础 Shock Cannon，声明升级另有既存专项证据。[v9 原生结算回执](evidence/pvp-siege-template-printed-native.public.json) · [声明升级专项](evidence/detonation-declaration.public.json)

原生和 Web 实战验收共用 Shock Cannon 回执检查。逐批核对主目标 BT+4、固定 Surge 的命中旁路、溅射覆盖数、护甲、闪避、最终伤害、Supply 和一次武器收尾。五间原生房覆盖基础武器、溅射先结算触发 Detonation、Shaped Blast、Smart Shells 和混合 Size。三个反应房的坦克被移除后，已声明的批次仍继续，失去全部覆盖模型的批次跳过。另核对 v10／v11 两间 2000 分整局的 Shock Cannon 原签。七房共十次伤亡选择，签名席位与目标所属席一致，结算沿用逐颗相同的原骰。对照拒绝改变续接骰值、伪造溅射 Surge 和改写最终伤害。v9 Web 配置绑定 Siege 声明升级，至 v10 将 Infested Marine／Trooper 的 Detonation 接入同房。[逐批回执核对](evidence/pvp-siege-template-settlement-audit.public.json)

11 间原房的 17 发 Shock Cannon 已将逐批结算骰与各阶段签名行动的掷骰序列核对。Detonation 独立掷骰，暂停批次沿用原签命中、护甲与闪避序列。只改签名掷骰、保留最终事件的对照被拒绝。满额 Web 整局和终局重放共用该检查。新增规则原子 0。[逐骰审计](evidence/pvp-siege-template-settlement-audit.public.json)

新原生工程棋位在同一次 Shock Cannon 中覆盖 Size 2 的 Infested Marine 主目标和 Size 3 的 Goliath 溅射。购买 Mode Transformation 后实签 SIEGE MODE，Aftershock Rounds 分别以每骰 2 点和 3 点伤害结算。Marine 承受 8 点，Goliath 承受 3 点。Goliath 的单模型溅射投 1 攻击骰且无 Surge。整个声明的第 11 签独立冷重放一致。[同次盖板的 Size 对照回执](evidence/pvp-siege-template-aftershock-sizes-native.public.json)

友军溅射专项在同一次 Shock Cannon 中先结算友方 Firebat。覆盖两模型，投两骰，无 Surge，目标的护甲阈值为 5+，本批没有命中。敌方 Infested Marine 主批采用 4+ 护甲阈值，四次命中均绕过护甲，由敌方席位签名移除四个模型。最后独立结算 Infested Trooper 溅射，武器在第 11 签收尾。冷重放一致，对照审计拒绝为溅射添加 Locked In 或 Surge。[友军溅射原签](evidence/pvp-siege-template-friendly-splash-native.public.json) · [对照审计](evidence/pvp-siege-template-settlement-audit.public.json)

七发原签已重验伤亡签名席位。对照仅改签名席位而保留行动侧，检查仍拒绝该记录。基础武器与 Aftershock 对照分别核对主批实际投出的 BT+4 及溅射骰数，溅射无 LOCKED IN，无剩余覆盖模型才跳过该批。双方各满 2000 矿的 v17 Web 原房第 38 签实际由 Stukov 方支付 1 BM 切换坦克至 Siege Mode，Size 由 2 改为 3。第 21 签的 Twin Cannon 单独计为普通炮击。满额房的终局检查要求至少一发在 Siege Mode 声明的 Shock Cannon 完成主批和武器收尾。[七发逐批回执](evidence/pvp-siege-template-settlement-audit.public.json) · [满额原房检查点](evidence/pvp-engineering-web-tal-darim-full-budget-combat-standard.public.json)

该满额原房第 50 签实射已结清。Shock Cannon 盖板主批覆盖 1 名 Slayer，投 5 颗攻击骰，固定 Surge 1，其中 1 个命中绕过护甲，另投 1 颗护甲骰。Slayer 模型移除，损失 1 Supply，武器完成一次。该落点只形成一个批次，溅射继续由多单位专项见证。[满额原房第 50 签](evidence/pvp-engineering-web-tal-darim-full-budget-combat-standard.public.json)

另用独立只读原生服务从该满额原房的初始棋面重放到第 50 签。重算的盖板声明、逐批回执、伤亡和棋面哈希与 Web 原签一致，新增签名 0。[满额原房盖板冷重放](evidence/pvp-engineering-web-tal-darim-full-budget-siege-cold-prefix.public.json)

同一满额原房在第五轮第 113 签按任务轮数结束，Stukov 方以 2–0 获胜。桌面与手机分别从原服务恢复终态，并核对比赛重放。回执保留第 50 签 Shock Cannon 的盖板主批及伤亡结果。[满额原房终局](evidence/pvp-engineering-web-tal-darim-full-budget-match-standard.public.json)

独立 Web 服务冷启动后，两席再恢复同一原房第 113 签。终态哈希、比分、获胜方及第 50 签 Shock Cannon 的声明和结算逐字段一致，新增签名 0。[独立双席终局冷重放](evidence/pvp-engineering-web-tal-darim-full-budget-terminal-replay-standard.public.json)

v19 满额 2000 分 Web 原房第二轮第 35 签由 Stukov 方支付 1 BM，进口坦克切入 Siege Mode。第 48 签的 Shock Cannon 主批覆盖两名 Slayer，6 颗攻击骰，固定 Surge 2，两次命中绕过护甲。另投两颗护甲骰，最终未移除模型，武器只收尾一次。回执核对至第 49 签。[v19 原房实射](evidence/pvp-engineering-web-tactics-full-budget-combat-standard.public.json)

同一 v19 原房第三轮第 76 签先结算 Tal’darim Pylon 溅射。单模型覆盖投一颗攻击骰，无 Surge。第 79 签主批覆盖三个模型，投七颗攻击骰，固定 Surge 3。两批均未移除模型，整把武器结清一次。回执核对至第 85 签，逐批审计共十一发。[v19 两批实射](evidence/pvp-engineering-web-tactics-full-budget-siege-spillover-standard.public.json) · [逐批审计](evidence/pvp-siege-template-settlement-audit.public.json)

远程盖板验收逐颗对照签名骰序，按各骰阈值重算命中、护甲和闪避，并核对 Precision 与 TOUGH 的转换。Shock Cannon 主批按覆盖数 +4 投攻击骰，固定 Surge 为实覆盖数。溅射按各批实覆盖数投骰，无 Surge。Fire it Up 复用逐骰检查并保留自己的骰池规则。两种武器的审计均拒绝改动单颗阶段骰值的对照。Firebat 十间房共复核 33 个批次，含 v19 500 分原房第 90／93 签的普通与 FT 两批。[Shock Cannon 签名审计](evidence/pvp-siege-template-settlement-audit.public.json) · [Firebat 签名审计](evidence/firebat-settlement-audit.public.json)

v19 满额 2000 分房在第五轮第 168 签以 3–0 结束。独立服务恢复桌面和 390 px 手机两席，核对同一终态和四次 Shock Cannon、八个批次，新增签名 0。第四轮第 109 签的首个溅射命中动作封存盖板声明。防守席随后实签 Ground Armor 和 TOUGH，首批沿用已签骰值。两个溅射批各投 1 骰、无 Surge，主批覆盖 2 模型，投 6 骰、固定 Surge 2。第 116 签武器和声明各收尾一次。审计以原签名验证盖板声明的哈希，并拒绝更改封存的落点。[原房终局](evidence/pvp-engineering-web-tactics-full-budget-match-standard.public.json) · [独立双席重放](evidence/pvp-engineering-web-tactics-full-budget-terminal-replay-standard.public.json) · [逐批核对](evidence/pvp-siege-template-settlement-audit.public.json)

v19 500 分原房在第五轮第 175 签按任务轮数以 0–0 结束。原服务与独立 Web 服务分别核对桌面、390 px 两席的终态和重放。两份回执逐字段一致，独立重放新增签名 0。回执保留四次火墙伤害、两次 Ground Armor 和第 93 签 Fire it Up 收尾。[v19 500 分终局](evidence/pvp-engineering-web-tactics-match-skirmish.public.json) · [独立双席冷重放](evidence/pvp-engineering-web-tactics-terminal-replay-skirmish.public.json)

Web 原生表单支持输入盖板中心，也可在战桌点选坐标。规则器负责校验主目标覆盖和推导受影响单位。390 px 手机专项从已验证的七签原生棋位创建，实际输入 (24.32, 31.50) 英寸，较默认盖板中心偏移 0.01 英寸。Preview 保持原状态，玩家确认后的签名保留精确坐标及 Trooper、Marine、Goliath 的结算顺序。表单宽 298 px，无横向溢出，双席重进通过。该专项覆盖声明入口。[手动盖板中心 Web 签名](evidence/pvp-siege-template-center-web.public.json)

竞技图中，声明菜单曾在 v9 的 2000 分实战超时。Shock Cannon 的同一候选范围复用目标单位几何、地形视线和棋面哈希。预览、确认和应用在完全相同的棋面上共用声明菜单。1804 个地形单元的第 7 签验收中，原菜单的三种声明各保留 10 个落点，整份菜单逐字段相同。首次计算从 184.8 秒 CPU 降到 65.8 秒，相同棋面复查为 0.535 秒。覆盖回执和 v10 已有 15 签冷重放一致。[竞技图声明耗时与等价性回执](evidence/pvp-siege-template-declaration-timing.public.json)

竞技图原生专项从上面的第 7 签继续。预设棋位保留 1804 个地形单元，第 8 签确认基本声明，第 9 签先按 1 攻击骰结算 Trooper 溅射。主目标批次投 10 攻击骰，固定 Surge 6，2 颗护甲骰。防守席在第 11 签移除 6 个 Marine 模型，记录 2 Supply，武器和声明各收尾一次，随后冷重放与终态一致。[竞技图逐批结算](evidence/pvp-siege-template-competitive-native.public.json)

### v8 双规模实战终局与新版部署

v8 的 500 分房打完第五轮，140 签，玩家一以 1–0 获胜。实际攻击 5 次。已购升级的 Firebat 实签三次 Stimpack，第一轮以普通 Perdition Flamethrower 开火，第三轮被标记后的 Particle Disruptors 移除四个模型。另起服务后桌面与手机两席各自恢复，终局哈希相同，新增签名 0。本局只登记实际出现的攻击和能力。[v8 整局](evidence/pvp-engineering-web-firebat-match-skirmish.public.json) · [v8 独立冷重放](evidence/pvp-engineering-web-firebat-terminal-replay-skirmish.public.json)

v8 的 2000 分房也在第五轮结束，共 136 签，玩家二以 2–1 获胜。第 67 签的 Solarite Scarab Explosive Charge 移除敌方 3 个模型，第 128 签的 Phasing Scarab Proximity Detonation 移除敌方 1 个模型。两次攻击均记录 Scarab 在结算后移除。桌面与 390 px 手机两席在独立服务恢复，完整终局回执逐字段一致，新增签名 0。[2000 分整局](evidence/pvp-engineering-web-firebat-match-standard.public.json) · [2000 分独立冷重放](evidence/pvp-engineering-web-firebat-terminal-replay-standard.public.json)

v9 的 500 分新房沿同一候选发布完成双席导表、五签开局及部署，1500 px 桌面与 390 px 手机席位均复验恢复，签名部署 2 模型 Slayer 和 4 模型 Firebat。房间执行器同时绑定 BT 和 FT。[v9 双席部署](evidence/pvp-engineering-web-siege-template-skirmish.public.json)

同版 2000 分工程房沿已经双席导表并冷恢复的准备房完成五签开局。实际部署 Siege Tank 和六模型 Infested Marine，并核对 Stukov 进口 Goliath 的资源转换。1500 px 与 390 px 两席均重放并重新进入战桌。验收器可按原签名继续 v9 实战。[v9 2000 分双席部署](evidence/pvp-engineering-web-siege-template-standard.public.json)

### v10 Siege 与 Detonation 同房

`--siege-detonation-abilities` 固定 v10 工程房配置，引入 Infested Marine 和 Infested Trooper 两个已准入的 Detonation 定义。沿用伤亡前分批策略 1.5.0，Shock Cannon 由声明升级和 BT 批次执行器处理，Detonation 由反应适配器、伤亡前续接和自动 HITS 投骰执行器处理。新增原子 0。新配置 500／2000 分均完成真实双席导表、建房、五签部署、恢复和重放。500 分部署 Slayer／Firebat，2000 分部署 Siege Tank／Infested Marine。[500 分开局](evidence/pvp-engineering-web-siege-detonation-skirmish.public.json) · [2000 分开局](evidence/pvp-engineering-web-siege-detonation-standard.public.json)

同一配置的原生专项在预设棋位对预先受伤的 Siege Tank 实签 Mode Transformation 和 Shaped Blast。Shock Cannon 主批覆盖 6 个模型，投 10 骰，固定 Surge 6，防守席分配伤亡。Infested Marine 中断结算并以 Detonation 移除坦克，主批沿用原骰和伤亡，Infested Trooper 溅射接续并投 1 骰，武器和声明各完成一次。第 15 签独立冷重放一致。[v10 原生结算](evidence/pvp-siege-template-detonation-native.public.json)

v10 的 2000 分 Web 房从实际部署继续到第二轮 Assault。第 35 签落盖板，防守席第 36 签按规则器的逐模型约束直接提交伤亡名单。第 38 签由防守席触发 Detonation，Shock Cannon 使用原骰结算，主批固定 Surge 6，移除 6 个 Marine 并记录 2 Supply。第 40 签回执核对双方确认、签名和当时的状态哈希。[v10 实战结算检查点](evidence/pvp-engineering-web-siege-detonation-combat-standard.public.json)

原 2000 分房在第 5 轮结束，第 95 签玩家一以 2–0 获胜。桌面和 390 px 手机两席在独立服务恢复，终局回执逐字段一致，新增签名 0。[2000 分整局](evidence/pvp-engineering-web-siege-detonation-match-standard.public.json) · [2000 分独立冷重放](evidence/pvp-engineering-web-siege-detonation-terminal-replay-standard.public.json)

原 500 分房第 154 签在第 5 轮以 1–1 结束，实际使用了 Slayer 的 Bloodshard Blink、Seek Bloodshed 和 Firebat 的 Fire it Up。第 75 签完成普通射手的 2 骰结算，第 77 签完成同次 FT 主目标批次，覆盖一个目标模型，投 1 骰、固定 Surge 1，武器收尾一次。桌面和 390 px 手机两席在独立服务恢复，终局回执逐字段一致，新增签名 0。[500 分整局](evidence/pvp-engineering-web-siege-detonation-match-skirmish.public.json) · [500 分独立冷重放](evidence/pvp-engineering-web-siege-detonation-terminal-replay-skirmish.public.json)

v17 500 分实房由桌面与 390 px 手机分别导入 500 分军表并部署双模型 Slayer 和四模型 Firebat。第 6 签真实支付 1 CP 摆放火墙，双席恢复与开局重放一致。Builder 按同一发布验证 Firebat 商品照、Stukov 和 Tal’darim 势力媒体状态，以及 Infested Marine 和 Slayer 缺图标签。该战桌两席也实际加载商品照和缺图标签，查看前后健康检查所得签名状态与重放一致。[500 分开局](evidence/pvp-engineering-web-tal-darim-reserve-aura-skirmish.public.json) · [Builder 媒体](evidence/pvp-builder-media-web-v17.public.json) · [战桌媒体](evidence/pvp-battlefield-media-web-v17.public.json)
