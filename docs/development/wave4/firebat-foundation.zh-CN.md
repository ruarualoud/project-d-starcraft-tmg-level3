# Firebat 来源与基础消费者（整单位接线进行中）

本批 5 个完整原生回合、122 个签名动作通过，均实际走过任务开始、三个阶段、计分、清理及下一回合。显式 Root 3.243.0 只为 Firebat Stimpack 新来源开放回合生命周期，已有版本分支保持。Firebat 的完整准入仍未完成；主 Builder 仍为 102/119，完整新增原子仍 6/18。

| 定义 ID（共同前缀 `unit:firebat/`） | 差分 | 本批实际范围 |
| --- | --- | --- |
| `stimpack-movement-phase@1` | 已有原子的新组合 | CP 付款、NON-LETHAL DAMAGE (2)、Speed +3、Perdition Flamethrower 和全部近战 PRECISION (3)，回合清理 |
| `perdition-flamethrower-assault-phase@1` | 数值／武器数据 | 实际远程攻击与防御、伤亡及激活收尾；有／无 Stimpack 两房 |
| `flame-strike-combat-phase@1` | 数值／武器数据 | 实际近战、敌方反击、伤亡及激活收尾；有／无 Stimpack 两房 |
| `fire-it-up-assault-phase@1` | 新语义，未完整接线 | 实签远程逐模型替换、普通骰、主目标与友军溅射、防守选伤亡和武器收尾 |
| `need-a-light-combat-phase@1` | 同一新语义的第二消费者 | 已购升级接入原生 Fight 的投骰前查询，按实际出战模型核对模板覆盖 |
| `incinerator-gauntlets-movement-phase@1` | 新语义，部分接线 | 已验付费摆放、Move／Run／Charge／Deploy／Disengage／Close Ranks 与直接 PLACE 前 HITS，穿墙冲锋关闭 IMPACT |

`Stimpack` 原通用编译器会把 Firebat 的远程武器误归为 C-14 Rifle。本批按精确 ID、正文、时点和 CP 费用单独绑定 Perdition Flamethrower，仍复用既有付款、非致命伤害、武器修正和清理消费者。没有新增完整游戏原子。

[原生证据](evidence/firebat-foundation.public.json)：远程有／无药分别 24／20 动作，近战有／无药分别 29／27，真实移动分支 22。攻击计划实际读到 PRECISION 3／0；费用后模型数不变、伤害标记为 2。移动分支中，同一 6.5 英寸提案在原 4 英寸速度下被 Native 拒绝，付款后原生上限为 7 英寸，四个模型真实移动并在清理后结束加成。没有改骰、回滚或代写后继；驱动参数／菜单选择纠正均在同一签名断点续行。早期无动作建房失败目录单列保留。

官方 [Firebat 商品内容](https://archon-studio.com/shop/products/starcraft-tabletop-miniatures-game/starcraft-firebat-terran-expansion-set)列出 40 mm 与 40×100 mm 底座，冻结图片可辨六个圆形模型底座及一个长形 Fire Wall。模型用 40 mm 圆底座，来源为商品内容加视觉关联，明确没有冒称 P2P。新增 geometry 2.3.0 为这类来源保留独立字段和严格校验，既有 Raven 轮廓、工程炮塔与步兵估算保留。[冻结底座证明](../../../content/source-releases/wave4-20261127/firebat-product-20261128/unit-base-source.json)与[七项来源检查](evidence/firebat-source.public.json)绑定原件字节，尺寸篡改和向旧 geometry 版本塞入新来源均拒绝。

冻结 HTML 保留服务器原始换行和尾空白，单独以字节哈希验收；代码及记账文件通过语法和空白检查，未格式化原始来源来消除其空白差异。

[逐模型选择组件](evidence/firebat-model-selection.public.json)使用真实 Builder 的小／大军组及付费 Need A Light?：远程 Supply 1 最多选 1 模型、Supply 2 最多 2，近战最多 1；所选模型不再出现在普通池，零选择保留全部普通模型。重复、超额和未购买升级拒绝。此项是四个组件用例、零签名动作，不证明覆盖、混合攻击池或完整后继。

[独立当前五房／122 原动作](evidence/firebat-current-cold.public.json)冷重建及实际棋子的 Stimpack 清理验证通过。旧 Consume／Plague 四房 14 原动作已再次只读验证，合计九房／136 原动作，描述器与原状态一致、0 新动作。[实际消费者映射](evidence/firebat-foundation-consumers.public.json)记录这批的原生消费者、组件选择和仅编译来源。Firebat 已进入工程 Builder，整版准出仍需两类模板攻击与火墙后继。39 条既有来源阻断保持隔离，80 mm 炮塔仍仅作工程估算。付费模型、K3、AI 对局、复盘和生产发布继续暂停，模型调用 0。

## Incinerator Gauntlets 火墙摆放

购买升级的 Firebat 在 Movement 支付 1 CP，于底座边缘 4 英寸内的空位设置一枚 Fire Wall。原生预览拒绝占位、超距、越界和无付款，错误席位与未购买升级的军表均无该动作。同回合不能重复设置。两个工程房共五个签名动作，通过独立冷重放。40 × 100 mm 来自冻结商品资料，工程轮廓采用商品图支持的椭圆近似。[原生摆放回执](evidence/fire-wall-placement.public.json)

手机席位从两条签名开局进入 Web 专项房，填写费用、坐标和朝向，再预览、确认并应用。桌面与手机分别重连，原生火墙轮廓可见，双方重放一致。验收包含一笔 Web 摆放签名和一次只读复验。喷火模板的 190 × 60 mm 另为工程估算。[Web 摆放回执](evidence/fire-wall-placement-web.public.json) [喷火模板量测](firebat-template-geometry.zh-CN.md)

旧版 Firebat Stimpack 移动房在单独进程中读取原描述器和 22 条签名动作，重建绑定与末态哈希一致。

## Move 和 Run 的火墙结算

3.262.0 专项配置用原生路径检查领队穿越，以及任何模型的终点与火墙底座的最近距离。当提案触发火墙时，签名状态先移除 token，保留单位原坐标与已选路径，再进入 HITS 5 (1) 护甲和防守方伤亡选择。攻击归属火墙制造方，当前行动席保留后继控制。领队幸存且路径未失效时，原规则器重新校验幸存模型并继续。领队阵亡时，原席位重新选择同单位、同类移动的路径。

三间工程房共 28 个签名动作并冷重放。穿越 Move 造成 4 点伤害并移除领队，由防守方重新规划。仅随队模型到达 1 英寸内的 Move／Run 分别造成 3／4 点伤害，领队幸存并沿原路径继续。原生预览也核对了不触发的合法路径。[原生移动及伤亡回执](evidence/fire-wall-movement.public.json)

Web 专项从七个原生签名动作起步，其中已完成火墙移除、移动暂停和护甲骰。390 px 手机防守席提交一笔有签名的伤亡选择，实际结算伤害并继续原 Move。两席重连和重放一致，之后又在同一个已签名状态完成只读复验。[Web 伤亡与移动恢复回执](evidence/fire-wall-movement-web.public.json)

## 冲锋前火墙与 IMPACT

3.264.0 工程配置让已掷骰的冲锋在写入位移前检查火墙。触发时，原生签名先移除火墙，保留冲锋骰值、声明目标和原位置，再由冲锋方处理 HITS 5 (1)。原路线仍合法时由原生规则器重新校验并完成冲锋。火墙抑制字段只由已绑定的服务器后继传入，普通 IMPACT 入口及 Terran Charge 的追加 IMPACT 入口均读取该签名结算。

三个原生对照房共 29 个签名动作，分别冷重放。无火墙的 Goliath 成功冲锋并开放强制 IMPACT。穿墙的 Goliath 承受 2 点伤害，按原骰值完成冲锋，两席均无 IMPACT。低血量对照中 Goliath 阵亡，冲锋行动结束且未发生位移。[原生冲锋与对照回执](evidence/fire-wall-charge.public.json)

Web 专项从冲锋已掷骰的八个原生签名动作启动。390 px 手机席填写原生冲锋落点，确认签名后继续护甲和伤害结算。新增三个签名动作，双方重新进入、分别重放，并通过 LegalSpace 核对 IMPACT 入口关闭。[Web 冲锋、结算及双席回执](evidence/fire-wall-charge-web.public.json)

四模型 Marauder 与 Barracks (Reactor) 用同一军表做了三个原生对照。无墙时成功冲锋开放 Terran Charge。火墙移除随队模型后，幸存者沿用原路线与原骰，Reactor 保持就绪且无 IMPACT。声明领队阵亡时，三名幸存者留在原位，该次冲锋结束。[三间签名对照](evidence/fire-wall-charge-terran-native.public.json)

绕障棋位在火墙移除连线中的随队模型后，规则器拒绝已断开连线的原队形，只向控制席开放该次冲锋的重排。第 13 签保留原领队和距离骰，修改幸存模型落点，抑制 Terran Charge 的 IMPACT。原生冷重放一致。390 px 手机从伤亡已结清的第 12 签接手，以表单一签完成重排，双席重放一致且未重复结算火墙。新增原子 0。[绕障原生回执](evidence/fire-wall-charge-terran-replan-native.public.json) · [手机表单与重放](evidence/fire-wall-charge-terran-replan-web.public.json)

独立进程以当前代码只读重放旧火墙摆放和 Move 房，原有 3／9 个签名及末态哈希一致。

## Deploy 和 Disengage 的火墙结算

3.265.0 工程配置用同一火墙后继拦截已校验的部署和脱离路径。部署单位在预备队状态下结算 HITS 5 (1)，幸存时再由原生部署写入棋子位置及预备队清单，阵亡时只登记毁损并结束行动。脱离单位留在原位承伤，幸存后由原生脱离完成位移并设置后续攻击限制。

三个原生房共 21 个签名动作并冷重放。Goliath 在部署前分别承受 4 点伤害并入场，或承受 3 点伤害并在场外阵亡。脱离对照承受 3 点伤害后完成原路径。三个房均核对了合法的绕墙路径和非行动席权限。以 3.265.0 代码只读重建旧 Move／Charge 房，20 条原签名及末态哈希一致。[原生路径、结算及重放](evidence/fire-wall-deploy-disengage.public.json)

两个纯本地 Web 专项房分别从四个原生签名动作起步。390 px 手机席用战桌编辑器提交 Deploy 或 Disengage，再依次确认护甲与伤害结算。两房共新增六个签名动作，预览期间状态保持，签名暂停时模型仍在原位或预备队。桌面与手机分别恢复席位并重放。[Web 路径、结算及双席回执](evidence/fire-wall-deploy-disengage-web.public.json)

## Close Ranks 先承伤再完成近战

3.266.0 工程配置检查 Fight 内嵌的 Close Ranks 路线及随队终点。签名触发先移除火墙并打开 HITS 窗口，单位仍留在原位。伤亡后使用原生 Close Ranks 重新校验幸存棋子的路径。路径仍合法时提交位移，并只向原席开放原武器的后续 Fight。该步根据新位置计算参战模型和骰池，已完成的 Close Ranks 不会重复执行。若单位阵亡，则结束该单位行动，未发生位移或攻击。

两间原生房共 29 个签名动作并冷重放。幸存对照承受 4 点伤害，先完成位移，再实际结算近战。低血量对照承受 1 点伤害，在位移及掷攻击骰前阵亡。3.265.0 的 Deploy 和 Disengage 两房已用当前代码只读重放，14 条原签名和末态哈希一致。[原生 Close Ranks 与近战回执](evidence/fire-wall-close-ranks.public.json)

390 px 手机 Web 房从十签原生前缀进入，分别填报含路线的首次 Fight 和只含攻击分配的接续 Fight，再结算攻击。专项房新增六签，两个表单无横向溢出，桌面与手机均恢复席位并重放。[Web Close Ranks 回执](evidence/fire-wall-close-ranks-web.public.json)

双模型 Marauder 的第 11 签 Close Ranks 先触发火墙。第 14 签结算 2 点伤害，由 Marauder 所属席选择移除原领队。幸存模型在第 15 签重选领队和落点并开始近战骰池，第 17 签结清一轮近战。全程只触发一次火墙，原房十七签冷重放一致。[多模型 Close Ranks 重排原签](evidence/fire-wall-close-ranks-replan-native.public.json)

Web 专项从原生第 14 签的伤亡棋面开始。390 px 所属席提交幸存者的新路线与攻击分配，三签结清近战。双席重进后，重放保留新领队、精确落点与 0 次新增火墙结算；再次只读重进新增签名 0。[多模型 Close Ranks 手机重排](evidence/fire-wall-close-ranks-replan-web.public.json)

3.279.0 组合工程房接入 Fire Wall 与战场标记位移。初次 Close Ranks 确认验证标记落点，火墙触发时仅结算 HITS。伤亡结清后，移动方根据当前棋面确认路线和标记落点，提交位移才开放近战骰池。专项由 Stukov 侧 Goliath 实签设置 Creep Tumor，第 12 签触发火墙并保留原标记，第 15 签完成 Close Ranks 和一次标记位移，后续才掷攻击骰。18 签独立冷重放一致。组合工程配置重绑了 Creep Tumor 的组件来源与更新后的模型几何。[火墙与标记位移原签](evidence/fire-wall-close-ranks-displacement-native.public.json)

390 px 专项从原生第 14 签继续。所属席用表单提交 Close Ranks 及 Creep Tumor 标记落点。首签完成移动和标记位移，后续三签结算近战，未重复结算火墙。桌面和手机重放一致，再次只读重进新增签名 0。[火墙与标记位移 Web 回执](evidence/fire-wall-close-ranks-displacement-web.public.json)

v20 统一候选从实际 Terran 与 Stukov 军表装配 Firebat、进口 Goliath、Hatchery 和 Healing Pathogen。 2000 分工程专项使用声明棋位。第 12 签触发火墙，第 15 签结清 2 点伤害，第 16 签由移动方确认 Close Ranks 和 Ø28 mm Creep Tumor 位移，第 19 签完成近战。原生冷重放逐字段一致。沿用现有火墙、位移和近战执行器，新增原子 0。[v20 实签](evidence/pvp-fire-wall-close-ranks-displacement-native.public.json)

## Set 的直接 PLACE 结算

3.267.0 工程配置接入原生 relocation 的 Set 落点。火墙检验各模型落点与底座的距离。Blink 的原地到落点连线穿过火墙而落点超出 1 英寸时，原生预览没有火墙触发。实际触发后，先扣 Blink 的 PE 或耗尽 Warp Prism 的源卡，再移除火墙和结算 HITS。幸存者的落点由同一原生规则器重新校验。费用和能力使用次数只提交一次，发生阵亡时取消落点。

三个原生房共 21 个签名动作并冷重放。Blink 幸存对照承受 4 点伤害后完成 Set，低血量无盾对照承受 3 点伤害后阵亡。Warp Prism Phase 耗尽源卡，承受 2 点伤害后完成 Set。旧 Close Ranks、Slayer Blink 和 Warp Prism Phase 三房已只读重放，18 条原签名和末态哈希一致。[原生 Set 回执](evidence/fire-wall-set.public.json)

两个 390 px 手机专项房从各自的四签开局进入，并分别提交 Blink、Warp Prism Phase 的原生落点表单。六个新签名动作覆盖确认、付款、护甲及伤害结算和最终落位，桌面与手机均完成席位恢复及重放。[Blink Web 回执](evidence/fire-wall-set-blink-web.public.json) · [Warp Prism Phase Web 回执](evidence/fire-wall-set-phase-web.public.json)

双模型 Stalker 的在场 Blink 按 Squadron 的 4 英寸队形提交。第 5 签支付 1 PE，火墙造成 4 点伤害并移除原领队。第 9 签由 Stalker 所属席用幸存模型重选领队和落点，费用及能力使用只记录一次。九签冷重放与原房一致。[在场 Set 重排原签](evidence/fire-wall-set-blink-replan-native.public.json)

Web 专项从同一原生第 8 签的伤亡棋面开始。390 px 手机席在原生 Blink 表单重选领队和落点，确认后签一次，新增费用为 0。双席重进与重放保留幸存模型位置及 Supply。再次只读重进新增签名 0。[手机重排回执](evidence/fire-wall-set-blink-replan-web.public.json)

## 预备队 Burrow Ambush

Firebat 付费摆墙后沿原生 Move 离开，Burrow Ambush 继续检查与全部敌军底座之间的 10 英寸限制。合法接近火墙的落点先冻结入场，直到真实护甲与伤亡结算结束。预备模型承伤时坐标仍为空，也未占用桌面人口。

三个原生房共 26 签并通过冷重放。Defiler 分别在承伤后入场或在场外阵亡。三模型 Infested Trooper 由防守席移除原领队，受伤后仍在预备队，随后由拥有该席位的玩家选出新领队，余下两模型完成入场。三个案例均核对预备队清单、桌面人口和无费用的被动触发。Trooper 的 32 mm 参照仍为工程口径。[原生入场、伤亡及变更回执](evidence/fire-wall-reserve-set.public.json)

两个 390 px 手机专项房分别走完 Defiler 的三签直接入场，以及 Trooper 的五签伤亡重排。Trooper 房从可读伤亡表单选择移除原领队，再用新领队和幸存模型的落点确认入场。两房均核对伤害先于落位、预备清单和桌面人口，桌面与手机分别恢复及重放。[Defiler Web 回执](evidence/fire-wall-reserve-set-web.public.json) · [Trooper 重排 Web 回执](evidence/fire-wall-reserve-replan-web.public.json)

## Reaver 召唤的 Set 落点

3.268.0 在 Native 校验召唤、接触位置与能力用途后，允许火墙对尚未落位的单模型召唤承伤。该模型保持在场外，且未列为预备队。护甲和 Nimble 的闪避均由 HITS 流程结算。子单位阵亡时取消入场，不开放即时 Move，Reaver 仍处于原激活。子单位幸存时重新核对原生召唤几何，入场后才开放即时 Move。

四个原生工程房共 29 签并冷重放。Scarab 和 Solarite Scarab 各承受 2 点伤害后入场并实际移动。Phasing Scarab 承受 4 点伤害，在场外阵亡。Solarite 的远端落点对照直接入场并移动。旧 Burrow Ambush 重排和旧 Reaver 召唤的 14 条签名只读重放一致。[原生回执](evidence/fire-wall-summon.public.json)

三间由原生签名前缀生成的 Web 工程房共 12 签。390 px 的召唤表单完成只读预览和明确确认。三种 Scarab 均承伤后落位，并由玩家明确放弃即时 Move。每个房间两席恢复并重放一致。[Web 回执](evidence/fire-wall-summon-web.public.json)

## 己方锚点和非入场边部署

Rapid Reinforcements 的手机表单使用规则器公布的己方锚点单位和存活模型。非入场边包含 Barracks (Proxy) 的 Armed and Ready、Spawning Pool (Six Pool) 的 Timing Push 和 Warp Gate 的 Warp In。Warp Gate 由原生适配器先耗竭来源卡，保留预备队位置，结算火墙后按非入场边和人口限制核对幸存阵形。原领队阵亡时，幸存者换领队并复用同一次卡牌付款。Armed and Ready 与 Timing Push 复用已有的 relocation 部署接线。

六个原生工程房共 51 签并冷重放。验证了 8／10 英寸敌距、预备队清单和桌面人口，并实签正常避开火墙的 Warp Gate 对照。旧 Burrow Ambush 重排和 Phasing Scarab 召唤的 17 条签名冷重放一致。[原生回执](evidence/fire-wall-reserve-entry-variants.public.json)

五间 390 px Web 房共 22 签，覆盖锚点单位与模型选择、非入场边、Timing Push 逐模型伤亡、Warp Gate 换领队和一次用卡。各房两席均恢复、重放一致。[锚点](evidence/fire-wall-reserve-anchor-web.public.json) · [Armed and Ready／Warp Gate](evidence/fire-wall-reserve-non-entry-web.public.json) · [Timing Push](evidence/fire-wall-reserve-timing-web.public.json) · [Warp Gate 换领队](evidence/fire-wall-reserve-warp-replan-web.public.json)

## RESPAWN 恢复模型

Cocoon 的 Spawn Larva、Vileling 和 Swarmling 的 Zergling Reconstitution 先由原生 RESPAWN 规则核对落点。落点触发火墙时，原卡或 Biomass 先确认一次，HITS 只作用于尚在场的原单位。恢复中的模型保持阵亡状态，幸存者结算后再校验底座接触、敌距和 Supply 档位。若原接触模型阵亡，玩家从幸存模型中重选接触点，仍使用原计划的待恢复模型。原单位全灭时取消恢复。

五个原生工程房共 37 签并冷重放，覆盖三种来源、无墙对照、整队阵亡和换接触点。旧 Warp Gate 重排与 Scarab 召唤的 18 条原签冷重放一致。[原生回执](evidence/fire-wall-respawn.public.json)

四个 390 px Web 专项房共 16 签。双方均完成恢复、状态核对和原生重放。Vileling 房在场上原接触模型阵亡后开放已付费的恢复表单，实签新的接触模型。[Cocoon 落位](evidence/fire-wall-respawn-cocoon-web.public.json) · [Cocoon 全灭](evidence/fire-wall-respawn-destroyed-web.public.json) · [Vileling 换接触](evidence/fire-wall-respawn-vileling-web.public.json) · [Swarmling 恢复](evidence/fire-wall-respawn-swarmling-web.public.json)

## 同一行动触发多道火墙

3.271.0 绑定冻结规则章节 10.1 的同名效果规则和操控方条款。在同一次移动或落位意图上，受影响单位的操控方选择一道火墙，双方等候该选择时单位坐标和两道墙仍在原位。选择后只移除所选 token，按该墙的制造方归属结算 HITS 5 (1)。其余同次触发墙保留，同一行动继续时不再重复结算。后续独立行动仍可触发保留的墙。

四个原生工程房共 50 签并冷重放。两间移动房分别选己方和对方的墙，并验证保留墙在另一单位的后续移动中触发。另有一间原地阵亡取消移动，以及一间 Stalker 对两道同方火墙的付费 Blink。Blink 的 PE 在选择窗口前支付一次，承伤后按原规则落位。旧 Vileling 恢复和 Warp Gate 重排的 19 条原签冷重放一致。[原生回执](evidence/fire-wall-overlap.public.json)

四个 390 px Web 专项房共 16 签，两席均恢复并与原生重放一致。行动席从原生表单选择火墙，另一席的合法空间无该选择。Blink 手机房也核对了一次付款及伤后落位。[己方墙](evidence/fire-wall-overlap-friendly-web.public.json) · [对方墙](evidence/fire-wall-overlap-enemy-web.public.json) · [阵亡](evidence/fire-wall-overlap-destroyed-web.public.json) · [Blink](evidence/fire-wall-overlap-blink-web.public.json)

## Fire Wall 与伤亡前 Detonation

伤亡前策略 1.10.0 将 Fire Wall 加入已有 HITS 来源。火墙命中在场感染步兵时，Detonation 暂挂原火墙及位移，保留原伤亡名单和骰池。反应结算后恢复原火墙伤害，再用幸存模型重排原位移。待落位单位可承受火墙伤害，Detonation 仍需要已经在场的模型。

13 签的移动房验证 Infested Marine 的 Detonation 先结算。火墙随后使用原五颗护甲骰，造成 3 点伤害并移除原先选定的两个模型，幸存方重排后完成移动。10 签的预备队 Burrow Ambush 对照中，Infested Trooper 在落位前承受 4 点伤害，原领队阵亡，幸存者换领队并完成落位。两个房间独立冷重放一致。新增完整原子 0。[移动与 Detonation](evidence/fire-wall-movement-detonation.public.json) · [预备队重排对照](evidence/fire-wall-reserve-detonation-control.public.json)

### v13 人人房

`--fire-wall-abilities` 在 v12 上只增加 Incinerator Gauntlets 的来源绑定。两种分值均编译已有棋面 token 注册表及火墙位移后继，2000 分另绑定单模型召唤时的拦截。500 分军表购买 Incinerator Gauntlets 和 Need A Light?，总计恰好 500。两席从大厅导表并部署，验收程序从原五签恢复后，第 6 签实付 1 CP，放置 100 × 40 mm 工程轮廓的 Fire Wall。2000 分两席完成六签开局，原桌同房绑定火墙、Shock Cannon、Detonation 和 Firefly。两房均通过双席恢复及开局重放，已从原签名房开始整局。[500 分摆墙回执](evidence/pvp-engineering-web-fire-wall-skirmish.public.json) · [2000 分开局回执](evidence/pvp-engineering-web-fire-wall-standard.public.json)

原 2000 分房第 9 签支付 1 CP 摆墙。第 15 签 Firebat 的 Run 碰到自己的墙，先结算 HITS 5 (1)。第 18 签沿用原五颗护甲骰，造成 4 点伤害，由该单位所属席选出两名伤亡。幸存模型换领队，第 19 签完成 3.5 英寸 Run。签名链核对至第 21 签，整局继续。[实战签名回执](evidence/pvp-engineering-web-fire-wall-combat-standard.public.json)

普通 Deploy／Charge／Close Ranks 的其他伤亡重排，以及 Terran Charge 或位移 token 的组合继续验收。

普通 Deploy 新增六模型 Marine 专项。单位从预备队通过左侧进场边，第 5 签拦截后在场外结算火墙的 5 个 HITS。原领队被移除，场上占用保持为 0。第 9 签由 Marine 所属席位另选领队和进场点，五个幸存模型按新落点一次完成部署，最终计入 1 Supply。九签只读冷重放一致。[多模型部署重排原签](evidence/fire-wall-deploy-multimodel-native.public.json)

同一伤亡棋面从原生第 8 签引入独立 Web 专项。390 px 手机席打开部署编辑器，选择幸存领队与进场边并提交五个落点。Preview 保持棋面一致，确认后只签一次部署。两席重新入房，重放核对原领队仍已移除、五个坐标及 1 Supply 一致。[手机部署重排回执](evidence/fire-wall-deploy-multimodel-web.public.json)

## 直接设置单位时进入火墙

3.273.0 接入 Raven 的 Deploy Auto-Turret、Raynor’s Raiders 的 Rapid Ingress 和 Khalai 的 Pylon Warp-In。支付与原生设置意图先签名，生成单位留在场外且不占预备队。命中按目标本身的数据结算。阵亡则取消落位，存活则保留伤害，按原生规则复验原坐标并设置单位。施放单位保留原激活。

七个原生工程房共 45 签冷重放。Raven 付 1 CP，Rapid Ingress 与 Pylon Warp-In 各耗竭势力卡一次。原生房验证了 Auto-Turret 和 Point Defence Drone 阵亡取消，以及 Auto-Turret 承受 2 点伤害后以 1 点生命落位。Pylon 承受 2 点伤害后落位，保留当轮能力抑制。三种无触发对照均正常落位。旧版三种 Scarab 的四房 29 个原签哈希一致。[原生签名回执](evidence/fire-wall-special-set.public.json)

Raven 与 Rapid Ingress 的两个 390 px Web 房共新增 6 签。两席各自重连并核对最终状态与重放，两个生成单位都在落位前阵亡。新增完整原子 0。[两个 Terran 入口的 Web 回执](evidence/fire-wall-special-set-web.public.json)

Khalai Pylon 的 390 px Web 房新增 3 签。施放前 Firebat 已从已签火墙远离，Pylon 经正常敌距校验，承伤后落位并保留当轮能力抑制。两席分别恢复，终态和原生重放一致。[Pylon 双席回执](evidence/fire-wall-pylon-web.public.json)

Proxy Pylon、Hostile Incubation 和 Griffin Support 复用同一原生设置后继。六间工程房共 40 个签名动作并独立冷重放，含三间无触发对照。前两种来源先核对距敌限制，单次耗卡后由 Tal’darim Pylon、Infested Missile Turret 承伤落位。原生能力锁继续限制 Pylon 的 Overwatch 与炮塔的 Detection，并在下一轮解除。Griffin Support 绑定真实己方锚点，Sabotage Drone 在火墙房阵亡取消落位，无墙对照保留轮末移除标记。[原生回执](evidence/fire-wall-spawn-variants.public.json)

三间 390 px Web 专项房共新增 9 签，两席各自恢复，最终哈希与原生重放一致。新增完整原子 0。仍需覆盖其他召唤、变形与桌面多模型伤亡重排。[双席 Web 回执](evidence/fire-wall-spawn-variants-web.public.json)

## Nova 的 Holo Decoy

两种 Nova 形态的 Holo Decoy 复用已有 SUMMON 接线。火墙通过落点自动触发，结算只作用于这次已付费的生成单位。Decoy 禁止成为能力目标的规则继续由原生消费者执行。两次触墙各支付 1 CP，Holo Decoy 留在场外承伤，阵亡后取消落位。两次绕开火墙的对照均实际落位并可立即移动。四间原生房 26 签并冷重放。[原生签名回执](evidence/fire-wall-holo-decoy.public.json)

两间 390 px Web 专项由 Nova 席实际提交落点和付款，新增 6 签并通过双席恢复与重放。新增完整原子 0。[双席 Web 回执](evidence/fire-wall-holo-decoy-web.public.json)

`card:cocoon/ravager-morph-any@1` 复用生命周期适配器固定原 Roach、待 SET 的 Ravager 和计划落点。火墙位移后继用 Ravager 底座测落点，由自动 HITS 与伤亡执行器先结算待落位单位。原 Roach 在此期间留在场上。结算后先 SET 受伤的 Ravager，再移除选中的 Roach 模型，保留同队两个模型。变形移除没有敌方击杀计分，新单位保留本轮激活锁。新增规则原子 0。

两间原生工程房共 12 签，以火墙覆盖和无覆盖落点作对照。火墙房 Ravager 实际承受 4 点伤害，两房均独立冷重放。390 px 手机席从火墙房原第 4 签接手，确认变形和两个 HITS 后继，共 3 签，两席恢复和重放一致。只读重进复核三签的状态哈希，新增签名 0。[原生回执](evidence/fire-wall-morph-native.public.json) · [双席 Web 回执](evidence/fire-wall-morph-web.public.json) · [只读重进回执](evidence/fire-wall-morph-web-reentry.public.json)

另两间原生房用 Roach 已损失两名模型的声明棋位验证最后一名变形。专项启用共享的显式 Pass 移交策略。有墙房先对待摆放 Ravager 结算 3 点伤害，无墙对照直接变形。此前两名伤亡与本次变形分别入账。原 Roach 出场后只结束一次激活，对席 Goliath 获得合法 Move，变形不记敌方击杀。两房共 12 签并独立冷重放。手机席从有墙房原第 4 签恢复，续签变形和 HITS 共 3 次。对席实际读取下一步 Move，随后双席重放一致。新增规则原子 0。[原生对照](evidence/fire-wall-morph-last-source-native.public.json) · [双席回执](evidence/fire-wall-morph-last-source-web.public.json)

v23 签名开局未绑定显式 Pass 策略。v24 新工程房复用 Wave3 的 `offer_turn_until_passed_v1`。在双方都没有可激活单位的有墙和无墙对照中，Cocoon 完成后玩家一亲自签入必需 Pass，玩家二再签入必需 Pass，阶段进入 Assault。两间原生房共 16 签，各自冷重放。[显式 Pass 原生对照](evidence/fire-wall-morph-explicit-pass-native.public.json)

Web 复用同一有墙原生房的第 4 签前缀。390 px 玩家二确认变形及 HITS，桌面玩家一先签必需 Pass，手机玩家二再签必需 Pass，共五签。两席各自恢复并重放进入 Assault 的棋面，核对首个 Pass 归属。[显式 Pass 双席回执](evidence/fire-wall-morph-explicit-pass-web.public.json)

v23 满额 500 分原房第 43 签提出 Run，第 44 签由所属席在两道火墙中选择其一。第 46 签的五颗护甲骰用于第 48 签的 4 点伤害和两名伤亡，友方效果导致的 1 Supply 损失不计分。第 49 签按新领队完成剩余两名 Firebat 的 Run。七次签名和状态哈希连续，另一道火墙按签名保留。[500 分原房回执](evidence/pvp-engineering-web-slayer-elevated-fire-wall-replan-skirmish.public.json)

## Corpser 的三模型 Roachling 召唤

`unit:corpser__roach_/roachling-infestation-movement-phase@1` 由生命周期适配器锁定生成单位、三体队形和 2 BM 付款。火墙位移后继按声明落点触发，自动 HITS 与逐模型伤亡在场外结算。领队幸存时按原坐标安置剩余模型，领队阵亡时由所属席选择新领队与落点，全灭时取消落位。重排复用原召唤结算器、生成单位、付款和骰值。幸存队形保留伤亡记录、0 Supply 和召唤当阶段的激活锁。新增完整规则原子 0。

领队幸存、换领队和全灭三个原生房共 25 签，各自冷重放一致。换领队还拒绝以原阵亡模型提交。390 px 手机席从另一间同规则原生房第 8 签的伤亡棋面重选领队，确认后新增 1 签，沿用原 2 BM 和伤害骰。双方分别恢复与重放，另一次只读重进新增签名 0。[原生回执](evidence/fire-wall-roachling-native.public.json) · [双席 Web 回执](evidence/fire-wall-roachling-web.public.json) · [只读重进回执](evidence/fire-wall-roachling-web-reentry.public.json)

满额 2000 分工程房 v22 从军表中实际购买的 Corpser 绑定该入口。生命周期版本 2.29.0 共八条来源路由，含 Cocoon、Reaver 和炮塔。服务默认切回 v19 后，来宾仍用冻结的 v22 Builder 导表，双方各花满 2000 矿并冷恢复原房。[v22 建房与回读](evidence/pvp-roachling-full-budget-standard-release-selection-web.public.json)

同一满额房部署 Reaver 和 Corpser。390 px 手机席第 6 签实付 2 BM，提交贴靠 Corpser 的领队和三体队形。三只 Roachling 落位，合计 0 Supply，本阶段受召唤激活锁约束，Corpser 保留当前激活。桌面和手机各恢复并重放至同一状态，原房继续实战。[v22 满额 2000 分原房召唤](evidence/pvp-engineering-web-roachling-full-budget-standard.public.json)

同一 Corpser 在第 7 签继续使用 Cocoon，将一个自身模型变形成 Ravager。这次移除的敌方击杀计分为 0。两签来自同一席，前后棋面哈希连续。[同激活的召唤与变形原签](evidence/pvp-roachling-cocoon-full-budget-standard.public.json)

同一 v22 满额 2000 分原房进入第三轮。玩家一第 64 签召唤 Solarite Scarab，第 65 签以同一继续键实际完成子单位的立即 Move，保留召唤阶段锁，第 66 签结束 Reaver 激活。三签的席位、父子身份及连续状态哈希均已核对，原房复核至第 69 签。[Reaver 与 Scarab 实战原签](evidence/pvp-engineering-web-roachling-full-budget-combat-standard.public.json)

同一 2000 分原房第五轮第 165 签以 2–0 结束。第 89 签 Solarite Blast 移除三只 Roachling，第 123 签 Phase Blast、第 157 签 Scarab Detonation 各完成实际伤亡及 Scarab 自身移除。桌面和 390 px 手机在独立服务恢复，终态、胜方和实际攻击逐字段一致，新增签名 0。[2000 分终局](evidence/pvp-engineering-web-roachling-full-budget-match-standard.public.json) · [双席独立冷重放](evidence/pvp-engineering-web-roachling-full-budget-terminal-replay-standard.public.json)

500 分 v22 房由 Firebat 对 Corpser、Zergling 和 Defiler，双方各花满 500 矿。Corpser 席用 Zerg Swarm 与 Hatchery 提供 Biomass。该房按所选 Skirmish Hold Position 来源绑定任务 Supply，通过跨默认版本导表和双席冷恢复。Cocoon 在满额 2000 分组合中验收。[v22 500 分建房回执](evidence/pvp-roachling-skirmish-release-selection-web.public.json)

同一 500 分房实际部署 Firebat 和 Corpser。手机席第 6 签实付 2 BM 并安置三只 0 Supply 的 Roachling。双席重进和重放一致，继续使用原房进入后续回合。[v22 满额 500 分原房召唤](evidence/pvp-engineering-web-roachling-skirmish.public.json)

第二轮第 31 签 Firebat 放置火墙，第 32 签使用 Stimpack。第 43 签 Corpser 用 Acid Saliva 实射，移除一名 Firebat。第三轮第 70 签 Firebat 声明盖板，第 72 签普通射手的 2 骰批移除一只第 6 签生成的 Roachling，Supply 下降为 0。核对 FT 覆盖批跳过，第 73 签武器收尾一次。原房已复核至第 81 签。[v22 满额 500 分实战回执](evidence/pvp-engineering-web-roachling-combat-skirmish.public.json)

同一原房第四轮第 97 签，联动激活中的 Roachling 移动触发火墙。签名回归复现了联动筛选按来源单位过滤掉护甲准备动作的问题。规则器现在用火墙签名和受影响的联动子单位共同验证伤害续接，护甲准备归 Roachling 席。存活时接续移动，仍可结束激活。全灭时结清子单位激活并清除联动。两条原生对照从同一签名棋面以固定攻防结果验证，各结算一次、Supply 下降 0，原房描述符一致。新增规则原子 0。[联动移动火墙回归](evidence/fire-wall-linked-summon.public.json)

修复后同一原房由玩家二续签第 98–101 签。第 101 签沿用第 99 签原护甲骰，经玩家二选择移除剩余两只 Roachling，结算 5 点伤害、Supply 下降 0，联动激活结束一次。第 102 签玩家一实际获得行动权并选择 Pass。两席签名和状态哈希由原第 97 签连续核对。[原房续签回执](evidence/fire-wall-linked-summon.public.json)

原房打满五轮，第 133 签按任务轮数结束，玩家二以 1–0 获胜。第 108 签 Corpser 的第二次 Acid Saliva 移除三只剩余 Firebat。独立 Web 服务从同一签名数据库的副本恢复桌面和 390 px 手机两席。终态、比分、胜方、Roachling 召唤、盖板及第 101 签火墙结算逐字段一致，新增签名 0。[v22 500 分终局](evidence/pvp-engineering-web-roachling-match-skirmish.public.json) · [独立双席冷重放](evidence/pvp-engineering-web-roachling-terminal-replay-skirmish.public.json)

v22 的 Builder 在 500／2000 分配置逐 ID 比对 21 条媒体来源。桌面验证 Firebat 商品照可打开，手机验证感染步兵与 Slayer 的来源提示。共 21 个正式卡图待补，其中 Firebat 已有核实商品照。[v22 Builder 媒体](evidence/pvp-builder-media-web-v22.public.json)

另建的 v22 500 分媒体工程房经双席导表、实际部署和手机席召唤六签。1280 px 桌面和 390 px 手机均按房间冻结的发布 ID 与数据哈希读取媒体，11 条新增单位媒体状态与 v22 Builder 一致。两席加载 Firebat 商品照，验证 Corpser 和三只已生成的 Roachling 引用各自棋盘图并共用 Roach 通讯头像。两席还实际播放 Roachling 的选中语音，并播放、循环配置和暂停用户本地选择的 BGM。查看和播放前后均保留同一第 6 签状态，两席重放一致。[媒体专项六签开局](evidence/pvp-engineering-web-roachling-media-opening-skirmish.public.json) · [v22 战桌媒体回执](evidence/pvp-battlefield-media-web-v22.public.json)

## 远程与近战的逐模型模板覆盖

原生工程查询 `firebat_flamer_coverage` 复用当前合法攻击的资格。在突击阶段，Supply 2 的 Fire it Up 从六个可攻击模型中选出两个，分别计算主目标及友军溅射，另外四个仍使用数值武器。在近战阶段，已购买 Need A Light? 的模型组从两个实际 Fight 贡献模型中选出一个，另一个仍使用数值武器。两个房均拒绝重复和外部模型，主目标按受影响模型计原始攻击骰和固定 Surge，溅射按单位建批且无 Surge 或射速修正。重载房间后查询回执一致，签名状态保持原修订。

190 × 60 mm 轮廓用于显式开启的工程房。本段回执覆盖投骰前查询，远程与近战签名结算分别见下两节。正式模板尺寸仍待核定。[原生查询回执](evidence/firebat-flamer-coverage.public.json)

## Fire it Up 签名远程攻击

工程 Root 3.277.0 在原生普通攻势资格上开放 Fire it Up。Supply 2 的同一次 Perdition Flamethrower 攻击先签名封存两个模板攻击模型、瞄准模型和其余普通出战模型。普通骰成一个独立批次，每张 FT 对每个覆盖单位各成一批。控制者从仍待结算的批次中选择次序。已声明覆盖保留原坐标，前批已移除的目标模型从后批排除。每批沿用原生攻防、伤亡选择及 Supply 台账，武器仅收尾一次。

原生房共 11 签并冷重放，四个普通模型投 8 颗攻击骰及普通 Surge。两张 FT 的主目标分别固定 Surge 4 和 2，友军溅射各自结算且无 Surge。原生房主动选择友军溅射先结算。390 px Web 房共 10 签，两席分别恢复并重放一致。[原生攻击](evidence/firebat-flamer-attack.public.json) · [双席 Web 攻击](evidence/firebat-flamer-attack-web.public.json)

同一工程配置启用 Shock Cannon 的 BT 执行器。开启 FT 前后，Shock Cannon 的原生模板几何和投骰计划一致。9 个签名动作覆盖溅射先投 3 骰、无 Surge，主目标覆盖 6 模型按 BT+4 投 10 骰、固定 Surge 6。第一批触发 Detonation 摧毁坦克后，已声明的主目标仍完成伤亡和一次武器收尾，两房版本各有冷重放证据。[同配置 Siege 回执](evidence/firebat-siege-template-coexistence.public.json)

## Need A Light? 签名近战攻击

工程 Root 3.278.0 在购买 Need A Light? 后从原生 Fight 取得实际出战模型。Close Ranks 的合法移动只执行一次，模板攻击模型从普通骰池扣除。普通骰、FT 主目标和逐单位溅射按已签声明独立结算。主目标按仍在场的覆盖模型计算固定 Surge，溅射无 Surge。两类目标都走原生护甲、闪避、伤亡选择和 Supply 台账，友军溅射的伤亡由友军所属席位选择。所有有效批次结束后只收尾一次 Fight。

两间原生工程房分别签入 11 和 12 个动作并独立冷重放。先 Close Ranks 的用例核对最终模型坐标，同时走过受击方及友军所属席位的伤亡选择。[原地攻击](evidence/firebat-flamer-melee.public.json) · [Close Ranks 后攻击](evidence/firebat-flamer-melee-close-ranks.public.json)

原地攻击的 390 px Web 房签入 12 个动作。两席各自提交所控单位的伤亡选择，分别恢复后重放到同一终态。[双席近战回执](evidence/firebat-flamer-melee-web.public.json)

新增完整原子 0，累计仍为 12／18。与攻击目标反应或火墙位移拦截的组合，以及实际打出 FT 的工程大厅整局仍待验收。190 × 60 mm 仅用作工程估算。

## Stimpack 与远程模板同轮结算

大队 Firebat 在 Movement 使用 Stimpack，自伤 2。Assault 中选一名模型铺 FT，其余模型投普通攻击骰。按友军溅射、普通骰、FT 主目标顺序实签，三个掷骰窗口均获得 Precision 3，防御前实际选择转换失败骰。溅射没有 Surge，FT 主目标按结算时覆盖的 3 个存活模型取得固定 Surge 3。共移除友军 2 个模型和敌军 4 个模型，一次武器完成。第 33 签进入第二轮 Movement，首轮计分、Stimpack 清理和冷重放通过。本专项采用 190 × 60 mm 工程 FT。[同轮签名回执](evidence/firebat-stimpack-flamer.public.json)

同一验证器使用 `--melee` 可核对已购 Need A Light? 的近战组合。普通骰先使用 1 点 Precision，模板主目标与友军溅射从剩下的 2 点继续，整把武器共转换 3 颗失败骰。溅射移除 2 个友军模型，其他模型仍由各自玩家结算。第 39 签进入第二轮 Movement，验证首轮计分、Stimpack 清理和冷重放。该棋位选择原地 Fight。[近战签名回执](evidence/firebat-stimpack-flamer-melee.public.json)

## 对照 Siege 的逐批验收

已从原签名房复核 Shock Cannon 的七次声明，并将远程盖板骰池的回执检查复用于 Firebat。Firebat 五间原生房与两间 Web 双席房共有 27 批结算，其中 20 批为盖板命中，17 次伤亡选择由目标所属席签名并沿用原骰。主批按仍存活的覆盖模型数计算固定 Surge。友军溅射按单位独立结算，无 Surge 和射速修正。每次武器声明仅收尾一次。七房均用篡改溅射 Surge 和签名席位的对照验证检查能拒绝错误回执。Shock Cannon 的 BT+4 继续只加主批。 [Firebat 回执](evidence/firebat-settlement-audit.public.json) · [Siege 回执](evidence/pvp-siege-template-settlement-audit.public.json)

整局 Web 验收也逐批复核 Fire it Up 的远程盖板。v10 的 500 分原房第 72 签声明，第 75 签结算普通射击池，第 77 签结算盖板主批并完成整把武器。主批 1 个覆盖模型提供固定 Surge 1。这一局无溅射，溅射、友军选席与原骰续接另有上面的专项房回执。合计 8 间 Firebat 房、29 批攻击，其中 21 批为盖板命中。Flame Strike 近战盖板继续使用原生和双席专项验收。[逐批回执](evidence/firebat-settlement-audit.public.json)

Fire it Up 与 Flame Strike 的伤亡复核同时读取签名回执的实际提交席位。七个有手选伤亡的原房各用一条对照，只改提交席位、保留行动的所属方，检查均拒绝。远程 FT 和 Shock Cannon 共用溅射射速检查。两者溅射均不带 Burst Fire 或 Locked In，仍按各单位实际覆盖模型、护甲与闪避结算。[Firebat 原签回执](evidence/firebat-settlement-audit.public.json) · [Shock Cannon 原签回执](evidence/pvp-siege-template-settlement-audit.public.json)

Firebat 审计增至 11 间原房、34 个结算批次，其中 23 个是盖板批。v22 的 500 分原房第 72 签先由普通池移除本次 FT 唯一覆盖的 Roachling，Supply 损失 0。第 73 签以同一目标签入跳过，未掷 FT 骰，武器收尾一次。独立终局冷重放逐字段一致，改动跳过目标的对照被拒绝。[Firebat 原签审计](evidence/firebat-settlement-audit.public.json)

v23 的 500 分原房第五轮第 174 签以 0–0 结束。独立服务恢复两席，Fire it Up 的普通射击和 FT 主批与原房一致，新增签名 0。审计累计覆盖 12 间原房、36 个结算批次，其中 24 个是盖板批。[Firebat 原签审计](evidence/firebat-settlement-audit.public.json) · [v23 独立双席冷重放](evidence/pvp-engineering-web-slayer-elevated-terminal-replay-skirmish.public.json)

逐 ID 接线表记录了这五条定义的证据和实际消费者。Stimpack 组合特征状态、移动速度、精准和回合清理。Perdition Flamethrower 与 Flame Strike 的数据进入现有远程和近战执行器。Fire it Up 与 Need A Light? 共用一个逐模型 FT 替换原子，把几何结果分别交给远程盖板和近战批次执行器。190 × 60 mm 仅作工程估算，本轮新增完整准入原子 0。[逐 ID 接线表](../../../coordination/wave4/ability-wiring-progress.json)

v17 的 500 分原房曾在第 80 签后因漏导入射击几何查询而拒绝合法的 Fire it Up。补齐原生模板执行器的导入后，从同一签名房恢复。第 81 签声明，第 84 签结清普通批，第 87 签结清覆盖两名 Slayer 的 FT 主批，固定 Surge 2，武器完成一次。本次盖板为单目标批次。v19 的 500 分原房第 16 签结清普通 Perdition Flamethrower，第 32 签设置 Proxy Pylon。[v17 实战盖板](evidence/pvp-engineering-web-tal-darim-reserve-aura-combat-skirmish.public.json) · [v19 实战检查点](evidence/pvp-engineering-web-tactics-combat-skirmish.public.json)

v19 的 500 分原房第三轮第 81 签对火墙实签 Ground Armor，第 85 签结清伤害并继续移动。该房从第 86 签改由加载射击几何修复的同版服务恢复。第 87 签签入 Fire it Up，第 90 签结清普通批，第 93 签结清覆盖两名 Slayer 的 FT 主批，固定 Surge 2。两批均完成攻防，整把武器只完成一次。签名核对至第 97 签。[v19 原房续打](evidence/pvp-engineering-web-tactics-fire-it-up-skirmish.public.json)

同一 v17 原房第五轮第 167 签终局，Terran 方以 1–0 获胜。整局四次触发火墙，第 147 签移除一名 Slayer 并打开移动重排。桌面与手机席均从原服务恢复并重放到终态。第 84／87 签的 Fire it Up 两批也加入逐批审计，现共九房、31 批。[v17 双席终局](evidence/pvp-engineering-web-tal-darim-reserve-aura-match-skirmish.public.json) · [盖板逐批审计](evidence/firebat-settlement-audit.public.json)

独立 Web 服务恢复同一 500 分原房。两席冷重放的第 167 签、比分、棋面哈希、火墙和盖板结算均与原房回执一致，新增签名 0。v17 的满额 2000 分原房也有独立双席冷重放回执。[v17 500 分冷重放](evidence/pvp-engineering-web-tal-darim-reserve-aura-terminal-replay-skirmish.public.json) · [v17 2000 分冷重放](evidence/pvp-engineering-web-tal-darim-full-budget-terminal-replay-standard.public.json)

同一 v10 原房从独立 Web 服务由桌面和手机冷恢复。两席核对第 154 签的终态哈希，主批和普通池与逐批专项审计一致，新增签名 0。[终局冷重放](evidence/pvp-engineering-web-siege-detonation-terminal-replay-skirmish.public.json)

同批的 v10 2000 分原房也在独立 Web 服务重验。Shock Cannon 第 35 签声明，第 38 签经 Detonation 反应后完成主批。6 个覆盖模型加坦克的 BT+4 得 10 个攻击骰，采用固定 Surge 6；目标席选择伤亡并沿用原骰。桌面与手机均恢复第 95 签，2–0，新增签名 0。重放校验的请求时限单独延长，覆盖并行验收时出现的慢重放。[2000 分终局冷重放](evidence/pvp-engineering-web-siege-detonation-terminal-replay-standard.public.json)
