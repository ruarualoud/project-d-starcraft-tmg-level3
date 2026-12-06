# T27 / S272 / P3：原生冲锋与 IMPACT 测量接线

2026-10-26 18:16。**限定工程子项完成，战略比较和正式生产仍未完成。**

## 本轮实际变化

真实设计返回 YwajZ1 指出旧比较器只有单次攻击的四个期望指标，不能消费冲锋／IMPACT 原生结果。原生规则已经有对应执行，不另写规则引擎。

新增 `roster-native-outcome-measurement-v1.mjs`，由原产品 `compare_observations` 调用：

| 指标 | 原生来源 | 不能代表什么 |
|---|---|---|
| `chargeSucceeded` | 一次已结算、仅声明一个敌方单位的 `charge_succeeded/charge_failed` | 多目标中指定目标已接战、成功概率、后续伤亡 |
| `resolvedImpactCasualties` | 已结算 `impact_damage.casualtyModelIds` 数量，保留完整 ID | 仅触发／待分伤时的最终伤亡、期望伤亡、多次攻击合计 |
| `resolvedImpactSupplyLoss` | 同一事件的 `currentSupplyBefore - currentSupplyAfter` | 按模型数估 Supply、以后控点结果 |
| `resolvedImpactSupplyAfter` | 同一已结算事件的 `currentSupplyAfter` | 未来必然留存 Supply |

全部保留原件指针、前后状态身份、条件骰子假设及概率未证明标记。防守方分伤动作的 `pieceId` 是防守者，原攻击者使用原生 `attackerPieceId`，不混淆对象。单个事件不能冒充整段冲锋＋反应＋IMPACT 的累计实验。

`roster-measured-comparison-v1.mjs` 增加相应来源提取与布尔比较；仍拒绝模型直接提交测量数值。布尔只接受零容差，实际值保留 true/false，差值才编码为 0/1。原数值指标和新增原生指标分别保留量纲与推断范围。

`roster-tool-proof-scope-v1.mjs` 从实际比较器描述派生类型、终点与能力；新指标只归属 `native_action`，不能由 `scenario` 或 `probability` 冒名提供。比较结果仍不授予因果成立、策略优越或 Plan 发布。

## 失败复现与唯一修后验证

命令：`node scripts/verify-slice272-native-measurement-c12.mjs`。

- 修前 [AGytTc](../build/slice272-native-measurement-c12-AGytTc/result.json)：真实冲锋原件触发 `ROSTER_MEASUREMENT_METRIC_UNSUPPORTED`。这是已报告能力缺口，不是测试夹具失败。
- 修后 [zKTdph](../build/slice272-native-measurement-c12-zKTdph/result.json)：退出 0；本门只在修前、修后各运行一次，旧已过门未重跑。

读取的原件均来自 `slice272-product-generation-v645-UqljZ4`，未重新执行：

1. `2d8db6a4…`：Raptor 对 Marine 1 的冲锋成功，之后触发 IMPACT。成功可读，但伤亡不能因此读成零。
2. `7747afd5…`：IMPACT 骰池已返回，仍等防守者选分伤。新接口返回未结算，不把待选数量冒充已移除模型。
3. `8946d858…`：实际结算移除 `marine-1-model-6`，Supply 为 1→1。投影得到模型损失 1、Supply 损失 0、结算后 Supply 1。

注入项明确不是新游戏事实：失败布尔分支、防守者代选身份、错误动作／目标、重复事件、错误后态 Supply、虚假伤亡 ID、多目标整体成功歧义、错误设计臂。它们验证传递和拒绝边界，不证明实战策略。

同一真实原件自比较为无差异，仅证明算术／来源接线；不能当成有意义的两方案对照。原 workflow 与三个原件逐字节保持。新增 Provider 0、Native 执行 0、原生产写入 0，费用 0。

## 尚未完成，不能以本门代替

- 当前新鲜产品描述会提供上述能力；旧证明目录中的冻结工具描述仍是旧版，不能原样当新版目录继续调用。
- 真正的战略作者消费“设计返回＋新能力”尚未发生。下一步必须由作者明确重设计，而不是 Host 把旧不合理实验改名。
- 新对照不能先固定双方冲锋成功来测减速收益；必须保留干预所影响的机制，并在执行前声明结果怎样影响实际选择。
- 本接口没有提供冲锋成功概率、跨动作累计伤亡分布或期望收益。若作者的决策确实强依赖这些量，须补对应同 Native 的有界计算，或由作者明确论证另一个终点确实能回答原选择。不能把条件结果偷换成期望结果来过门。
- 新设计前审、真实实验、采纳／保留、受影响复审、最终军表／Plan、跨环节条件经验检索和 P6 中文报告仍待。

## 进度和约束

T27 **5/6**、T23 **33/36**；相关 S272/S248/S249/S250 余 **4 Slice**；正式 Plan **0/6**，新局 **0/12**，工程总账 **11/12** 不因这条局部门禁增加。

Harness loop used：是；目标 StarCraft TMG；改动路由为离线实验设计能力目录／原生事实比较，未改在线策略提示。无新 UI、模型决策、训练候选或战史。若终点、来源身份或原生后态不一致，观测不成立，不批准策略；不触发原动作重演。无子代理、安装、删除、官方刷新、提交或对局恢复；原 B r23/event12227 和当前 A/B 停点不动。
