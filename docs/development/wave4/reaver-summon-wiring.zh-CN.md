# W4-02 Reaver 召唤与 Scarab 移动

Reaver 可在移动阶段分别召唤三种 Scarab。候选军表实际购买了两种各 20 分的变体升级，基础召唤和两种变体均为 0 PE、各自每局一次。三种生成模型的 Supply 为 0，生成后保留本阶段的激活锁。工程候选有 106 个入选来源记录，其中三个 Scarab 仅提供生成单位数据，主 Builder 仍为 102/119。[工程底座审阅](scarab-geometry-review.zh-CN.md)

| 定义 | 原子与实际消费者 | 验收 |
|---|---|---|
| `unit:reaver/limited-artificial-intelligence-any-phase@1` | 新增 `parent-scoped-summon-capacity`。召唤枚举与实例化使用 `assertOfficialParentScopedSummonCapacityV1`，部署结算通过 `resolveOfficialSummonDeploymentV1` 再检查一次 | 三种存活子单位均阻止同一 Reaver 召唤另一种。独立边界检查覆盖不同父单位、已移除子单位及错误来源 |
| `unit:reaver/scarab-movement-phase@1` | 复用生成模型、接触落点和 Supply 合同。 `createOfficialSummonedActionRuntimeV1` 接管子单位的可选 Move，并恢复父激活 | 原生与 390 px 手机席实际移动 1 英寸并返回父激活 |
| `unit:reaver/solarite-scarab-movement-phase@1` | 同一结算链绑定 Solarite 正式来源及升级资格 | 原生与 1500 px 桌面席放弃移动，子单位保留初始落点 |
| `unit:reaver/phasing-scarab-movement-phase@1` | 同一结算链绑定 Phasing 正式来源及升级资格 | 原生实际移动 1 英寸并恢复父激活 |

源绑定由 `compileOfficialReaverSummonDeploymentV1` 和 `createOfficialReleaseRosterStateV2` 消费。Web 由 `describeOfficialSummonPlacementParameterFieldsV1`、`describeOfficialSummonedMoveParameterFieldsV1` 和 `NativeActionForm` 投影原生字段，玩家提交意图后经权威 Preview 与显式确认。Web 的两个房间分别签名 3 次，均验证双席恢复、Preview 只读及原激活结束。三种原生房签名 12 次。独立只读重建覆盖这五房和两个旧版对照房。[原生回执](evidence/reaver-summon.public.json) · [Web 回执](evidence/reaver-summon-web.public.json) · [冷验回执](evidence/reaver-summon-cold.public.json)

本批新增完整原子 1 个，累计 8/18。可选 Move 已接，`summoned-child-action-continuation` 还需 Siege Triangulation 才计入完成。随后补 Scarab 的 Timed Life、近战触发自移除，以及 Reaver 的 Microfactory 和 Shuttle Support。Expo Web 本地导出通过。TypeScript 输出与 Terran Charge 基线逐字相同，仍有 35 个已有诊断。通用召唤切片验收因旧构建报告缺失未启动，带签名的本批验收及旧房对照已独立执行。

Scarab Ø50 mm 和炮塔 Ø80 mm 均仅用于工程房。39 条来源冲突隔离，整版 Builder／建房和 500／2000 分 Web 双席仍待验收。付费模型、K3、AI 对局、复盘和生产发布保持暂停，模型调用 0。

v22 满额 Web 原房第 85 签由 Roachling 结束激活触发 Proximity Detonation。第 88 签保存 Solarite Blast 掷骰，召唤单位的行动锁曾挡住防守席选伤亡。召唤动作执行器现按已签触发、目标及所属席开放伤亡选择。玩家二在第 89 签移除三只 Roachling，沿用原骰，Supply 损失 0。Solarite Scarab 在攻击完成后移除一次，返回玩家二。Explosive Charge 与 Phasing Proximity 两个原生对照均完成冷重放。新增规则原子 0。[v22 满额原房回执](evidence/scarab-summoned-defender-standard.public.json)
