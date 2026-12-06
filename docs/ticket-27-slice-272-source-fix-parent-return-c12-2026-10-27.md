# T27／S272：修复后的事实回答必须返回原问题负责人

## 当前结论

2026-10-27，P3真实产品到达查询已取得条件见证；P5在事实审核和作者决定完成后暴露任务归属断链。已针对实际event2486先复现失败、修复、一次通过定点门。12:07:35Z用同E7Jbhw产品入口续行，真实父任务消费尚待观察。正式Plan仍r3、未发布；不据此宣布策略改善或最终验收。

T27 5/6；T23 33/36；相关剩余S272、S248、S249、S250共4片；正式Plan0/6、新对局0/12。

## 已发生的产品过程

权威目录：`build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226`。以下哈希指该目录`artifacts/<hash>.json`，原件只读保留。

| 步骤 | 实际输入、输出及边界 |
| --- | --- |
| 方法选择 | `8d4df799c9ea91e246bf07a2a09208839baf151c0067d35dc85f9b7a27377904`真实回复读取地图marker1=(12,24)，自行选(12000,24000)毫寸、8个队形候选；保持单位、目标、2回合、6单位动作范围。200000搜索状态上界来自前一次请求，并非本次工程替模型调参。 |
| 原生查询 | event2311：`2d845dd834797abb3af1dd26a302009e31c62b52ca3271c2a9c3840cee251e1b`。36状态、35Native步骤、16个已覆盖分支跳过、0执行失败。两种先手均找到第2回合Assault到达见证，单位动作deploy→run→move→run。 |
| 概率口径 | `randomDraws=0`；1296基础先手骰组合，146平局，双方各575胜出，平局解析合并后各1/2。代表骰值只用于执行对应Native分支。总体到达率仍null；不证明对手干预下守点、未来VP、全军计划或全局最早。 |
| 事实结论 | fact owner判定本条件到达问题answered；不再要求扩搜。四处原件JSON路径写错由现有局部纠错自动修正，修后回复`ad49e1f91cfdfd9ca04793f2b093cf28896bfa6656ef4d99d60ecb28f0521dea`；未手改模型内容。 |
| 独立核对 | 原件及问题覆盖核对后，review发布`a7fec896778bda7357283457aeaf1d81f7930a9a49a06461138d3cc8522830ee`。核对只读保存证据，没有重演Native。 |
| 作者决定 | event2484：`b9bef398b0ef554ee3dffba59feea5015a28885a7608a77fc9cd4b3936c7d8e4`；真实回复`2d59d854b00ddb7a897a589ad694d04477fae2f24c7dd65eab23922fd163a5d1`。作者选择保留2000分军表和Plan，登记到达事实；没有测得火力比较，不能宣称战略更优。event2486保存retain结果。 |
| 工程停点 | PID51478正常exit0；产品`ROSTER_DECISION_NO_READY_WORK`。原调查还有needs_model_choice／waiting_dependency／needs_repair，但修复通知开出的新调查没有接回原持有问题。不是模型还在查，也不是网络失败。 |

## 本次来源修复

失败原因：来源修复通知已经保存了`ownerWorkId/ownerResultRef/sourceWorkId/sourceResultRef`，但图的回交逻辑仅接受`child.investigationFor === frontier.id`。新调查的父级是修复通知作者，因而实际已完成的回答成为独立顶层结果，原负责人收不到它。

修改：

1. `roster-workflow-graph-v1.mjs`沿已保存修复通知识别精确原作者及原失败来源；新答案和通知的身份、版本、源引用必须一致，没有在途调用。保留既有来源审核与问题结算要求。
2. `roster-workflow-frontier-return-v1.mjs`将该回交来源随原问题交付，后续负责人仍需核对原范围。不把旧失败标成成功，不直接取消父问题或批准Plan。

这是P5实际交接修复，不恢复旧大上下文调查，不改变骰子、规则、地图、策略偏好或实验范围。

## 定点验证

唯一命令：`node scripts/verify-slice272-source-fix-parent-return-c12.mjs`。

- RED：`build/slice272-source-fix-parent-return-c12-ZxTMcI/result.json`，真实event2486无法得到child_response。
- 修后唯一GREEN：`build/slice272-source-fix-parent-return-c12-R6YMPr/result.json`。
- 使用实际停点和保存原件；仅内存状态机enqueue。错误原作者/来源身份、变更地图、未完成请求均不接受回交。
- 正常队列已能运行原负责人；原所有resultRef、draftRef保留，不授事实或Plan批准。
- 0Provider、0Native、0原生产写；旧通过门均不重跑。注入/内存验证不代替真实模型消费。

## 续行与费用

当前句柄`parentReturnResume`，PID75185，日志`build/slice272-product-generation-v645-E7Jbhw/product-source-fix-parent-return-c12-2026-10-27T12-07-35.413Z.log`。普通`--mode editable --resume`同产品HTTP入口；没有新建房间、重放成功前缀、导入隔离见证或手改原断点。

截至event2486，本阶段event2274起15个已返回调用：1,077,569 units（输入1,059,691／输出17,878）；冻结费率估USD0.129621186。本Run基线USD2.822773248加本阶段为USD2.952394434；不含其他Run、未知费用或在途请求，服务商账单为准。不重置旧账。

## 下一验收

观察原问题负责人实际收到已审核新事实，并逐层回到Teach／总体策略；禁止用一次条件到达见证替代整体策略比较。尚欠有效比较或有依据结束比较、固定表等场景、正式产物、中文最终执行报告及约定对局。

Harness：`harnessLoopUsed=true`；目标StarCraft；角色为事实方法/汇总→来源和覆盖审核→战略作者→原问题负责人；证据为同产品事件和原件；无新增UI验证；不写真实房间记忆、不晋升训练真值。若来源身份不符、旧未决问题消失或出现重复实验，本回交不得使用。
