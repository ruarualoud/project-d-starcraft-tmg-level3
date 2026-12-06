# StarCraft 双席可见性与 PPO 输入

适用范围为冻结 v31 路线、双人 Standard、Hold Position。以下按当前行动席描述。切换行动席时，Host 用另一席的权限重新投影。策略网络与价值网络共用该席的当前观察，每个实际提供的动作另有候选特征。军表由建军器生成并冻结。

## 信息逐项核对

| 信息 | 本席可见 | 对手可见 | 已接入与验证边界 |
| --- | --- | --- | --- |
| 单位、编制、选用升级与换武器 | 自己的完整军表，含未入场单位 | 默认开表可查完整军表。闭表依原生协议与赛事覆盖决定，只保留已披露条目 | 从本席军表、双方公开披露表读取单位类型、编制、起始模型数和 Supply、所选升级及替换项。已核对真实满编的四个视角 |
| 闭表部署、离场与再次入场 | 自己预备队中的单位可查 | 已上桌单位可查卡面、选装与装备。游戏已登记的静态披露可保留至离场后。未披露的预备队数量、类型和当前状态隐藏 | 模型引用只为本席可见实体建立。增加或移除对手隐藏条目、替换隐藏单位种类均做了输入对照；离场记忆使用原生公开军表中已登记的行 |
| 阵营卡、战术卡与可支付资源 | 卡面、阵营资源类型、印刷值、就绪或耗尽状态及自己的当前卡资源行 | 开闭表均可查公开阵营卡与战术卡。翻面代表耗尽，可支付值为零 | 卡面和能力取冻结目录，翻面取同阵营、同卡实例、同印刷记录的实际 readiness。超额支付作废。对手内部支付行、日志及私有组合不进入网络。实例对照已测试 |
| 已结算 VP 与任务计分 | 双方已得分、已公开结算与目标标记 | 相同 | 当前比分、轮内结算进度、已结算比分历史分别表示。缺失值与真实的 0 各有编码。Hold Position 带入公开的计分条款、轮数及终局条件。未结算预测与未来结果不作为已得 VP |
| 标记、亲和与任务进度 | 桌面标记的位置、启用、移除、已登记控制方及亲和 | 相同 | 含已记录的破坏等级、每轮开始或计分是否执行、公开收集和结算历史。实测改变控制方、比分或轮内进度会改变数值输入。其他任务的搬运、连续交互须逐任务验收 |
| 地图、模型及地形 | 当前公开战场 | 相同 | 保留地图尺寸、逐项地形规则轮廓和已提供的高度、阻挡、可站立及入口字段。模型有底座尺寸、方位与已在场坐标。满编房包含 1,804 项规则地形记录。完整测距、逐模型路径、视线、掩体、坡道与异形底座的动作关系仍待原生查询验收 |
| 单位印刷值、损伤与装备 | 已知单位的印刷能力及自己的动态状态 | 已披露军表的印刷资料，及可查的场上模型状态 | 区分印刷属性、装备对应模型、当前模型数、伤标、剩余伤和已摧毁标记。已测模型所属单位的公开伤标变化。印刷武器说明与所有临时修正后的有效武器数值仍须分开 |
| 四类 Supply 与损失 | 起始、当前、回合上限、可用量、已知己方损失 | 开表有对应已知量。闭表保留公开的共同池上限，对手可用余额和损失汇总保留未知 | 开表对场上单位分别查询池占用、控点、做目标和脱离四类原生有效 Supply。在保存的 Alarak 状态中，池占用为 1、控点贡献为 2。闭表依赖条件尚未证实的派生量保留未知 |
| 高阶领主之怒 | 提交当前合法的己方支付单位和相应伤亡模型。额外奔跑成为本席可选动作时，距离取原生奔跑域的当前上限 | 另一席继续看到已披露场上单位的公开损伤与模型状态。接收方的操作权限只交给接收方 | 此能力的选择按己方可见单位与模型引用编码。支付原生签收证据见[公开房 R95](../../../build/ppo-v31/roster-families-01/locked-alarak-r95.public.json) |
| 激活、效果与反应 | 当前行动、先手、各阶段激活、公开状态或效果、已登记的本席能力限制 | 当前公开窗口与场上可查状态 | 传入已投影的状态类型、修正、叠层或到期字段和当前轮阶段的再激活标记。已成对测试 HIDDEN、BURROWED、INFESTATION 标签、原生再激活实例、编队状态，以及由原生工厂生成的 Creep Tumor 位置、创建者与留场标记。后续满编实局已验证扫描范围、菌毯和影体归属、召唤炮塔当轮能力锁；其他探测与 Creep 覆盖、BUFF/DEBUFF 来源链、控制转移、变形和多段父动作恢复仍须逐能力验收 |
| 掷骰及候选选择 | 当前决策已经公开的骰池、可选动作和参数 | 轮到对手时按该席重建 | 对已发生的自动命中护甲选择，读取已掷结果、失败下标、可转换上限与选中的组合。保存的第 10 个修订有 5 种不同选择，v1 压成同一组特征，v2 区分 5 组。更改未来闪避骰不改变该观察。其他反应与连续几何选择仍待补齐 |
| 私有及未来信息 | 自己的已知信息 | 对手建军草案、私有记录、未来骰、最终输赢与裁判证明不作为策略特征 | Host 保留签名、状态哈希与回放资料。数值学习投影只接收核准字段。成对回归验证所列隐藏变量；全部参数域的候选数量、次序与派生字段仍须逐家族审查 |

规则依据为冻结 [数据集中](../../../content/source-releases/wave4-20261127/dataset.json) 的军表章节 `rules_sections:Rj6sMyNODPQ8OHUc9Clp`、能力与卡资源章节 `rules_sections:H3Fn8YSvEvpJZpT57qw1`、Ready 词条 `rules_sections:FuahgilWtc8nccVSp2Vv` 及清理步骤 `rules_sections:iuUyObNTQ2M8xK4IUqzC`。已披露单位的登记及查阅、原生任务结算与 Supply 均使用本地冻结规则。[军表披露](../../../packages/rule-atoms/official-roster-disclosure-rules-kernel-v1.mjs) · [部署披露写回](../../../packages/rule-atoms/official-roster-disclosure-rules-executor-v1.mjs) · [任务运行时](../../../packages/rule-atoms/official-mission-runtime-v2.mjs) · [情境 Supply](../../../packages/rule-atoms/official-contextual-supply-projection-v1.mjs) · [每轮 Supply](../../../packages/rule-atoms/official-round-supply-state-v1.mjs)

## 输入、采集与奖励

每次决策先检查行动席、状态修订号、状态哈希与冻结数据版本，再投影当前知识和候选。策略读取 2,048 维全局输入和每个候选的 256 维动作输入，价值网络读取同一席的全局输入。全局一半用于战场几何，另一半用于双方、任务与决策窗口。采用定宽带符号特征哈希，仍存在碰撞可能。历史覆盖原生记录的披露和结算事实，尚无完整的逐席事件记忆。[席位投影](../../../packages/ppo/player-knowledge-v2.mjs) · [数值编码](../../../packages/ppo/knowledge-features-v2.mjs)

策略从原生校验过的候选中采样。Host 将所选提案提交原规则，保存签名动作、前后状态、候选次序和当时的策略概率。终局奖励按行动席视角胜 +1、负 −1、和 0，普通步骤为 0。达到步数限制会标为截断，冷验重算下一状态估值。开表与闭表各有一个实房被限定为单步验证，均在第一轮任务开始后截断，比分 0∶0。两份数值学习轨迹的泄漏审计均为 0 项，完整对局准入请求均为零。开表裁判来源轨迹另有 5 项对手映射告警，原样隔离。早期工程房在修订 2 因连续部署与重定位停下。后续双 2000 满编房已经通过移动阶段并进入第一轮突击。开局起 27 个签名动作独立重放通过，8 次沿边入场的 23 个模型与提交的坐标及朝向逐项相符。参见[实局进度与专项验证](spatial-deploy-20261201.zh-CN.md)。[开局后继诊断](../../../build/ppo-v31/standard-visibility-progression-01/ppo-v31-2ee5133f-e1c4-4c12-8464-a3d20d513feb/failure.public.json)[开表冷验](../../../build/ppo-v31/standard-visibility-v2-01/verification.public.json) · [闭表冷验](../../../build/ppo-v31/standard-closed-visibility-v2-01/verification.public.json) · [双席及战斗窗口验证](evidence/player-visibility-v2.public.json)

## 已公开的远程掷骰与反应时机

公开原房第 204 步，第二席可以用护甲卡或放过。裁判此前公布了 8 枚命中骰，两席的 v2 输入都无法区分其中一枚已经掷出的点数变化。第 206 步只使用 1 枚护甲骰，裁判保存的额外 7 枚预分配点数在两席的数值输入中均不可见。[原局基线对照](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/ranged-window-75n4o6ej/baseline.public.json>)

独立工程采集可传入 `--encoderVersion=starcraft_seat_knowledge_features_v3`。新版本在场上可见的单目标远程攻击中记录攻击者、目标、当前结算阶段、已掷的命中骰与实际使用的护甲骰。反应时两席分别看到出牌优先权。回放按原生公开事件核对两席的字段。两份原房归档分别验证了护甲前的出牌选择和护甲后的闪避步骤。改动真实使用的骰面会改变数值输入，只改额外预分配的点数时输入相同。向骰池额外塞入预分配字段时，两席审计均拒绝。回归入口为 `scripts/verify-starcraft-ppo-ranged-window.mjs`，依次传入两个已独立恢复的房间目录、覆盖两步的原采样文件与新报告路径。[双席与真实候选复核](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/ranged-window-75n4o6ej/dual-seat-ranged-v3.public.json>)

48 场冻结赛程继续按清单使用 v2。v3 目前用于工程采集和冷验，正式准入仍按已批准的版本、自然终局、整局独立回放和逐批授权执行。

闭表原房的开局与前两手已用独立进程再做一次 v2 冷验。13 份输入文件通过哈希核对，两个动作、末状态、原始轨迹以及各席三个盘面的可见输入摘要均与原记录一致。这份两步截断样本的正式训练准入数为零。[独立兼容性复核](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/ranged-window-75n4o6ej/independent-v2-regression.public.json)

## 已公开的近战骰面

闭表原房第 294 步公开命中骰 1、3、5、5，第 295 步公开护甲骰 1、5、3，护甲阈值为 6。用双方各自的席位凭据调用战斗时间线，读到了相同的目标、骰面和判定。两席房间摘要的这两条事件只保留目标。按原检查点重建的 v2 策略观察与保存的抽样完全一致，单独改变已公开骰面时，数值输入保持相同。当前冻结赛程的 v2 输入缺少这两组近战骰面。[双方战斗时间线](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/melee-rolls-c_4ndehf/combat-timeline.public.json) · [逐席输入对照](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/melee-rolls-c_4ndehf/verification.public.json)

工程版 v4 在 v3 的远程骰池之外，读取当前席位凭据可打开的战斗时间线。它记录其中近战命中、护甲掷骰距当前多少步、双方单位在本席视图中的编号、已公布的骰面、阈值和逐骰判定。时间线最多显示最近 48 条公开日志中的 18 项战斗事件。每个决策另存当时的公开日志序号，独立回放可据此重建同一窗口。

闭表原房第 294、295 步的两个行动席样本已在副本上用 v4 决策接口重建。新输入随已公开骰面变化；单独改动裁判预留的骰池后，两席输入逐项相同。第 296 步用两席各自的凭据读取原房副本，并与签收历史重建的两份策略输入逐项比对。现行赛程使用 v2。以上结果覆盖这三个盘面的观察，v4 的整局独立冷验和棋力评估仍待进行。[实际盘面、行动席抽样与双席对照](/Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/melee-rolls-c_4ndehf/v4-policy-input.public.json)

## 满编与正式训练条件

塔达林与斯托科夫军团各花费 2,000 矿，双方剩余均为 0，各 10 个单位条目。两份真实军表分别有 11 和 9 个选购升级条目。开表时双方读出与对手原军表一致的升级，闭表开局时对手已知升级为 0。两席在闭表开局各见自己的 10 条军表和对手 0 条未披露单位。塔达林席仍可查对手 8 张公开卡，斯托科夫席可查对手 6 张。首个验证房按第一轮、双方全预备队和完整地图建立。[满编与四个可见视角](evidence/standard-opening-v2.public.json)

正式工厂在现有冻结发布上返回 `STANDARD_ROOM_ESTIMATED_GEOMETRY_FORBIDDEN`。所选军表中仍使用工程估算底座的单位为 Stukov、Infested Marine 和 Infested Trooper。此发布允许建军检查，正式战斗所需发布组件尚未齐全。训练入口检查双方矿点、原生开局、连续修订、自然终局、完整场景资格及独立冷验。离散候选仍有限制，满编工程运行遇见完全未覆盖的合法参数域会记录失败，避免只留下 Pass 继续对局。部署适配的首个复现点是第一轮修订 2。PPO 已接入原生桌边入口段、沿边偏移、领队路径与逐模型落点；新建 v5 满编房区分同边不同位置及单个随队模型微调。整局与其他特殊入场的验收仍在进行。[原生部署样例生成器](../../../scripts/support/wave4-pvp-scoped-table-v1.mjs)

本轮优化器更新为 0。[正式房工厂](../../../packages/product-composition/official-standard-room-factory-v1.mjs) · [训练条件](../../../packages/ppo/full-match-training-v2.mjs)

原有逐走法特征已经包含本次移动的速度上限。高阶领主提供的临时奔跑现在也进入当前行动席的全局输入，供价值网络读取。在固定同一候选时，把原生授权距离由 4 英寸改为 6 英寸会改变全局编码；另一席的编码在此对照中一致，当前没有可执行奔跑时也不会生成此字段。[4/6 英寸及另一席对照](../../../build/ppo-v31/roster-families-01/highlord-context-controls.public.json)

公开军表局在第 49 步由裁判同时结算第一轮得分，双方各 0 分。签收第 48、64、80 步后的公开局面，以及签收第 16 步后的闭表局面，均从认证检查点分别投影给两席。四个行动席的 2048 维全局与棋盘数值逐项等于原始采样。公开房三个局面中行动席都知道对手的完整军表和 11 个单位，闭表房该行动席能识别两个对手单位。四个局面均保留本席资源行和公开对手卡牌的数量，对方的私有资源行均为空。公开局第二轮两席都看见了第一轮已经结算的 0∶0。[双方投影与真实行动席输入](../../../build/ppo-v31/roster-families-01/dual-score-and-observation-r94-r28.public.json)

修正部署后的公开原房在第 136 步结算出 0 比 1。取随后第 145 步及第 161 步的真实决策，玩家一看到己方 0 分、对方 1 分，玩家二看到己方 1 分、对方 0 分。两次从裁判检查点重建的 2048 维全局输入均与原始采样逐项相等。冻结策略分别从 2 项和 29 项候选中复现了原选择及概率。单独将玩家二的可见得分置零，其他可见事实及候选保持原值，每席各有一个输入分量改变。[非零任务分的双席输入复核](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected/public-score-round2/policy-score-input.public.json>)

## 整局逐盘面的双席复核

标准对局的独立冷回放现在检查从开局到最后一次落子后的每个盘面。每步重建行动席的原始策略输入，同时按另一席的权限重建它能看到的军表、场上单位、模型位置、卡牌就绪与可支付值、私有资源、分数、任务结算和地形。两席各有一条按修订顺序计算的摘要，包含该席观察和裁判状态哈希。已有 N 次签收的对局要求两条摘要各覆盖 N+1 个盘面。军表计分、候选训练范围申请和正式训练入口均检查这份证据。实际行动席原有的候选、抽样和回放验证继续执行。

用公开军表和闭表各一段已保存的一步截断轨迹走完冷验，分别覆盖开局和下一盘面的双席观察。它们保持截断状态，未取得训练资格。缺少整份双席证据、少验另一席一个盘面、复制另一席的摘要或替换最后盘面都会使范围申请失败。[公开短回放](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/dual-seat-full-replay-2xwufiwi/open/verification.public.json>) · [闭表短回放](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/dual-seat-full-replay-2xwufiwi/closed/verification.public.json>) · [范围申请对照](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/dual-seat-full-replay-2xwufiwi/scope-controls.public.json>)。

另从活动原房的裁判状态检查中盘。公开军表局第 90 步，两席各能查对手 10 条军表记录及 11 个当前可见单位。闭表局第 92 步，两席的对手军表均为 0 条，各能识别对方 8 个场上单位。对手公开卡的耗尽状态可见，私有资源行仅归本席。四个视角都保留 1,804 项地形和第一轮已结算分数。对每一席分别更改对手一个隐藏预备单位的伤害标记，闭表对手的整份观察摘要相同，所有者的摘要随之变化。这两次改动仅用于离线对照。[中盘双席核对](</Users/rualoud/Downloads/codex_project/project-d/build/starcraft-ppo-readback-qV3EygBg/dual-seat-full-replay-2xwufiwi/active-seat-views.public.json>)。
