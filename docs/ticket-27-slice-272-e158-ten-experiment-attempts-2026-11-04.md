# DS／K3：十条实际执行尝试与反复原因

T27/S272，2026-11-04。仅只读核对E158已保存记录；没有调用模型、重做实验或改军表。编号是控制器步骤，不是对局回合。这不是十次有效策略比较：包括场景前置、成功求解、拒绝执行及一次完整测量。

原比较：固定Stalker目标、突击阶段、底盘边缘6–8英寸、未接战、相同种子/采样/移除政策，比较当前Goliath与第五队升级Marine的单次激活Supply损失。不是整场胜率，也不覆盖占点、生存或全地图部署。

## DeepSeek五条

| 步骤／原件 | 实际操作 | 结果 | 为何继续 |
|---|---|---|---|
| [5](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/turn-5-result.json) | Goliath中心(0,0)，Stalker中心(7,0)，创建假设场景 | 两单位固定锚点均未找到合法完整编队；分支被保存但合法性未证 | 必须修几何；不是战略反证，有限搜索未找到不等于无解 |
| [15](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/turn-15-result.json) | 在指定区域内联合求解两单位，约束底盘边缘6–8英寸、双方未接战 | 返回6个静态合法候选；首个最近距离6英寸 | 正常进入选择/应用/测量，静态布局不证明移动或未来得分 |
| [25](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/turn-25-result.json) | 256固定种子样本，Goliath四武器依次攻击；每步parameters为空 | 返回EXPLICIT_UNIQUE_PROFILE_SEQUENCE_REQUIRED，没有完整测量值 | 缺每步targetUnitId，旧报错未精确定位；移除政策不是攻击目标 |
| [33](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/turn-33-result.json) | 修订后再次提交同一射击序列 | 新统一前检准确列出四个targetUnitId缺口，Native未执行 | 同一缺参被再次提交；属于无效修复，不是新策略实验 |
| [37](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/turn-37-result.json) | 补齐目标，再执行四武器序列 | 首样本前三击执行，第四Underbelly不可用；完整样本0/256，估计null | 当前场景近处Stalker被移除后，剩余模型不在该武器可见射程内；旧回执未解释失败当刻原因 |

最后一条的精确原因由E167同Native首样本复现得到，见[验收报告](ticket-27-slice-272-native-failure-context-e167-2026-11-04.md)：前三击前缀不变，失败状态仅余model-2，原生拒绝码NO_VISIBLE_TARGET_IN_RANGE。该诊断尚不能替代正式256样本结果。

## K3五条

| 步骤／原件 | 实际操作 | 结果 | 为何继续 |
|---|---|---|---|
| [6](../build/slice272-provider-convergence-e158-zB9Dje/kimi/turn-6-result.json) | Goliath中心(10,10)，Stalker中心(18,10) | 固定锚点未找到合法完整编队 | 需要改为有约束的联合求解；不能据此说整幅地图无解 |
| [9](../build/slice272-provider-convergence-e158-zB9Dje/kimi/turn-9-result.json) | 进攻者区域x24–28/y16–20，目标区域x32–36/y14–18，步长0.5英寸；最多128评估 | 返回1个静态合法候选，最近底盘距离6英寸、未接战 | 正常选择/应用该候选，保留原比较条件 |
| [18](../build/slice272-provider-convergence-e158-zB9Dje/kimi/turn-18-result.json) | 256样本四武器射击；每步parameters为空 | 同样收到EXPLICIT_UNIQUE_PROFILE_SEQUENCE_REQUIRED，未完成测量 | 读取该场景的原生攻击菜单并补参数；与DS共同暴露目标参数交接问题 |
| [25](../build/slice272-provider-convergence-e158-zB9Dje/kimi/turn-25-result.json) | 每步明确目标，固定四武器顺序/种子/移除政策 | 256/256完整，0失败；伤亡和Supply损失均值0.9609375，含溢出伤害11.18359375；工具用时2988400ms | 当前方案一边完成，尚缺替代方案，不能据单边数值判断谁优；此结果未重算 |
| [32](../build/slice272-provider-convergence-e158-zB9Dje/kimi/turn-32-result.json) | 直接摆放player1-marine-5与Stalker作为替代场景 | 前检拒绝PARTICIPANT_UNKNOWN，Native未执行 | 第五队Marine尚未创建，须先candidate_context生成/审计替代候选；不是Marine策略失败 |

## DS为什么尚无有效结论

两层问题：先是测量不完整；再是诊断用了错误场景。

- [42](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/turn-42-result.json) 的inspect参数实际为空，读到09cd根场景的setup/预备队。它没有读取f733射击场景。
- DS45公开回复却将该回执称为f733，推断需要重新部署/切换阶段。这是输入绑定与模型来源核对共同问题，不是事实证明工具缺少部署能力。另将/actionMenuDirectory展示导航当原生事实，当前纠错明确拒绝。
- E166已修新请求的显式场景选择，E167已补真实失败状态诊断；但不能自动改写旧回复或宣称模型已用新事实正确收口。正式DS目前仍待这一步。
- 当前采样接口对声明序列中途不再合法返回不完整。必须明确后续合法行动政策，不能工程静默跳过或把未完成值当零；是否结束此比较应由有权限作者决定。

## K3为什么提出候选实验

读取原付费回复[76f99557](../build/slice272-provider-convergence-e158-zB9Dje/kimi/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/76f9955731da3f189478b198221193833c85237892460802fb2640650c4b9ec3.json)的公开理由：保留Goliath已测结果；第五Marine不存在导致替代臂未测；candidate_context是已可用工具，因此先移除Goliath、加入第五Marine的私有候选，Native审计后在同区域/距离条件下求队形，再进入后续测量。

这是补原实验缺失的依赖，不是新增战略目标。但创建候选本应在原方法里提前安排，不能每发现一个机械前置就重新展开完整方法讨论。它的“候选预算合法”目前仍是待审提案，不是Native确认。

## 本次核对另发现的合同歧义（未修复，不能当既往失败原因）

同一原始scope的decisionQuestion问“Goliath是否比Marine高0.5”，decisionImpact将支持映射为保留Goliath；hypothesisTest却定义“Marine减Goliath大于0.5”为支持，并映射为选择Marine。数值比较还没完成，尚无已提交的错误胜负，但后续必须统一有符号差值及结果映射，不能让不同角色解释相反的“支持”。

此外声明“equal-cost”与K3新提案中的280换270文字不一致；这不是已确认的Native成本，需在真实候选审计后明确比较究竟是等成本还是预算内替换。不能从本报告推断某单位实际成本。

总体：两路各有多条执行尝试，只有K3当前臂得到完整统计。反复主要来自前置依赖、参数合同、场景绑定、失败诊断和运行恢复，尚未证明端到端自动收敛。正式3/7不变，T27 5/6、T23 33/36，相关余272/248/249/250，新局0/12。
