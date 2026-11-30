# Scarab Proximity Detonation 与 Explosive Charge

独立 Web 专项房各从已校验的原生触发签名开始。Phasing Scarab 从敌军结束激活接 Phase Blast，Solarite Scarab 从成功冲锋接 Solarite Blast。两房新增 4／3 个 Web 签名动作，分别完成攻击、防御结算、自身移除与双席恢复重放。两次移除均发生于攻击结算后，且击杀归属不计给对手。[两种 Scarab 触发双席回执](evidence/scarab-trigger-pair-web.public.json)

三种 Scarab 分别绑定六条冻结身份。Proximity Detonation 从突击阶段敌方 Ground 单位结束激活的原生事件触发，2 英寸以模型底座判定。Explosive Charge 读取同一次成功冲锋冻结的目标集合，所有攻击骰只可分给其中一队。两条均在 Assault 用自身近战武器直接攻击。关闭 Close Ranks，保留模型站位。

既有近战消费者承担暴击、Surge、Pierce、INSTANT、防御骰池和伤亡。完整攻击回执落账后移除攻击者，清掉已移除单位的冲锋激活窗口并交回原有行动次序。移除不计作敌方击杀。

六房实际攻击与移除及两房拒绝边界共 33 个签名动作，全部独立只读恢复。边界覆盖敌方终点超 2 英寸、距离不足造成的失败冲锋、禁止带入无关目标或 Close Ranks。该批实现新增原子 1，39 条来源继续隔离。[原生回执](evidence/scarab-detonation.public.json)

2000 分方向规则房的 Solarite Scarab 在 Reaver 联动激活中成功冲锋。命中、护甲与闪避后，防守席从原第 66 个签名状态提交伤亡选择。第 67 个动作结算 Solarite Blast、移除三个目标模型与攻击者，收束两个继续状态，并将行动交回防守席。完整原生签名序列至该结算通过独立冷重放。[新配置房结算](evidence/pvp-engineering-web-scarab-settlement.public.json)

Phasing Scarab 的 Web 专项房从敌方 Ground 单位在 1.8 英寸结束激活的原生签名前缀起步。手机席位使用近战表单选择 Phase Blast 分配，完整攻击回执和攻击者移除后，两席均恢复并核对重放。专项房新增 4 个签名动作。[Proximity Detonation Web 回执](evidence/scarab-proximity-web.public.json)

补验 Phasing Scarab 仍归属在场 Reaver、且当前没有联动激活的状态。召唤限制允许同一强制攻击触发及其近战继续步骤。该状态的五个原生动作通过独立冷重放，Web 专项房从敌方结束激活的签名进入并新增四个实际动作完成攻击、自身移除及双席重放。[存活 Reaver 原生回执](evidence/scarab-proximity-linked-native.public.json) [存活 Reaver Web 回执](evidence/scarab-proximity-linked-web.public.json)

新版专项复验两种触发与存活 Reaver 的联动关系。Solarite Scarab 在 Reaver 结束激活后取得联动席，签出成功冲锋、Solarite Blast 和攻击后移除，共六签。Phasing Scarab 在敌方 Ground 单位结束激活后发起 Phase Blast 并移除，共五签。两房均从声明的工程摆位开始，原生冷重放一致。[有 Reaver 的双触发原生回执](evidence/scarab-trigger-pair-linked-native.public.json)

两间新版 Web 专项房各实签 3 个动作。Solarite 房从成功冲锋与联动激活的签名前缀进入，Phasing 房从敌方结束激活进入。两种武器实际完成攻击，随后移除自身。两席分别恢复，独立请求重放并核对最终哈希。[两种触发的新版双席回执](evidence/scarab-trigger-pair-linked-web.public.json)

新建两间 Web 专项房并把起点提前到触发前。Solarite 房从冲锋声明后的签名状态起步，390 px 席位确认成功落点，再结算 Solarite Blast 并移除攻击者，新增 4 签。Phasing 房从敌军仍在激活的状态起步，390 px 敌方席位确认结束激活，继而触发 Phase Blast、攻击结算与自身移除，新增 5 签。两房均核对触发、攻击、移除的签名顺序和双方重放，新增完整原子 0。[Web 触发到移除回执](evidence/scarab-trigger-pair-formation-web.public.json)

用包含高台重定位表单修复的本地 Web 包复验两条触发。两间新 Web 专项由手机席实际确认冲锋落点或结束敌方激活，分别新增 4／5 签。攻击分别为 Solarite Blast 与 Phase Blast，均先签结算再移除 Scarab。桌面与手机两席恢复并重放相同状态。v7 的 2000 分主局另在第三轮第 68 签由防守席确认伤亡，完成 Solarite Blast 与攻击者移除。[新 Web 包两种触发](evidence/scarab-trigger-pair-relocation-web.public.json) · [v7 主局战斗回执](evidence/pvp-engineering-web-compound-terrain-combat.public.json)

## Infested Marine 的伤亡前 Detonation

专项使用当前 Wave4 发布、伤亡前策略 1.10.0 和声明的初始站位与损耗。Infested Marine 结束激活后触发 Solarite Blast。防守席封存原骰和六个待结算伤亡模型，再付 1 BM 发动 Detonation。HITS 先移除 Scarab，原 Solarite Blast 继续按同一结算哈希移除这六个模型，扣 2 Supply，强制攻击只收尾一次。九签独立冷重放。该组合复用伤亡保留、近战恢复和 Scarab 强制攻击消费者，新增规则原子 0。[原生签名回执](evidence/scarab-infested-detonation-native.public.json)

Web 从上述六签前缀开始，由 390 px 防守席付款并结清 HITS，共续签三次。Scarab 先被反应移除，原攻击哈希、封存伤亡名单及 Supply 与原生回执相符。桌面和手机分别恢复并重放成功。[双席 Web 回执](evidence/scarab-infested-detonation-web.public.json)

Explosive Charge 通过一个十签原生专项。冲锋成功触发 Solarite Blast，防守席按接战规则逐个选定伤亡，第 8 签实付 1 BM 发动 Detonation。Scarab 被 HITS 移除后，原攻击按已签骰值和六个伤亡模型结清，扣 2 Supply。两条后继均完成，余下的 Reaver 所属席恢复行动。终态独立冷重放一致，沿用现有近战和伤亡前消费者。[冲锋原生回执](evidence/scarab-infested-detonation-charge-native.public.json)
