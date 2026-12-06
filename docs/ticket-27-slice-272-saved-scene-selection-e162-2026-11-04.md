# E162：选择保存场景，工程装配引用

归属 Ticket27 / Slice272，P2/P3/P5。E161 工程 5/5 保留，不重跑。E158 DeepSeek 第8步漏父场景；第9–11步虽在公开理由指定保存分支，实际 binding 仍为 `fromEvidenceNumber:0/fromStepId:""`，最终编译拒绝 `ROSTER_WORKFLOW_TOOL_BINDING_NOT_PRIOR_STEP`。这条纠错链停止，不换子任务继续刷请求。

## 修复范围

模型继续决定使用哪个真实保存场景、查询区域和其他参数。Host 根据已送达的 `delegated_scene_identities` 构造有限选项，模型选择短句柄，Host 装入完整 `stateRef`。不从理由推测选择、不默认选场景、不补造证据编号、不批准实验结果。

| Producer → Consumer | 输入／输出 | 失败及边界 |
|---|---|---|
| 原生保存场景 → 请求装配 | 已有完整 stateRef、来源 Work/Result 引用 → 当次有限场景选项 | 无真实场景则不开放此选择接口 |
| 模型 → 命令 mapper | spatial 步骤明确选择 saved scene，或明确选择原有 authored source 参数方式 | 不允许未知句柄；保存场景选择不能同时携带矛盾 stateRef/base/contextRef/binding |
| Host → 原编译器 | 只装配所选选项的完整 stateRef，保留全部其他参数和原权限 | 原编译器继续验证场景资格、参与者、依赖、规则及范围 |
| 提案／确认 → 冷恢复 | 保存装配后的原方法；确认不重新选择或重算引用 | 旧付费请求按旧版本解释，原 D/B 不动 |

## 定点验收

先用真实第10步请求复现缺少可选句柄；再验证：方法与编辑两种入口均可选择保存场景；未知/冲突选择被拒绝；旧合同不重解释。使用同产品隔离副本注入明确选择，走编译、父级队列及冷恢复。零真实 Provider/Native；已过门不重跑。仅这条工程通路通过后，才对真实停点追加一次有界验证。

本文件是施工设计，不代表工程通过、场景合法或 D 已接受。

## 实施及工程结果

新增 `roster-saved-scene-choice-v1.mjs`；方法提交1.5与编辑3.2共同使用它，旧请求没有新标记时保持原解释。空间步骤采用注册器规定的唯一kind标签。模型可显式选择已有场景，或保留原有显式参数／前步绑定方式；Host不默认选择，不覆盖矛盾来源。

- RED：`build/slice272-saved-scene-e162-QyXZDC/result.json`，确切旧请求缺少可选场景。
- 夹具语法失败保留 `build/e162-engineering.log`；首次Schema未按kind区分的错误保留 `2DFzZa/result.json`。两次均0模型/0Native、0已过门。
- 最终：`build/slice272-saved-scene-e162-rNh3qh/result.json`，4/4通过，2离线注入、0真实Provider、0Native：编辑场景选择／伪造及冲突拒绝／旧请求解释；方法场景装配；同产品补读确认后编译与父级队列；冷恢复及原件未改。
- 未重跑E160/E161或其他已过门；未把离线注入当模型实际行为。

## 真实验证边界

E158原隔离副本已记录同版代码变更及E162门；72524 DeepSeek仅当前来源绑定修复一次，72525 K3仅已有提案确认一次。导航 `build/e162-live-current.json`。原D/B暂停点和账不变，不执行对局；实际结果仍待，不宣称战略改善。

`harnessLoopUsed=true`；目标StarCraft；角色experiment_planner、局部方法编辑；工具为原Product/compiler，工程验证无Native事实；所有新证据仍trainingTruth:false。失败回交原责任角色，未知或冲突场景不批准；真实测量和战略使用需后续独立证据。

## 真实模型后验：场景选择有效，完整调用仍未过

DeepSeek E158第12步实际收到3.2合同，明确选择 `saved-scene-2`，bindings为空；公开理由识别旧0/空前步错误。新接口的选择语义已被理解，但模型重新抄写其他参数时，argumentsJson末尾多一个闭括号，且两项求解预算被写在queryArguments外，JSON解析在773位置失败，正确拒绝 `saved_scene_arguments_invalid`，未执行Native。没有手工改付费回复或继续刷调用；该支线已closed。

下一具体缺口：现有编辑仍需为“仅替换父场景”重写整段step。应新增只选已有stepId+sceneId的明确编辑命令，由Host保留旧合法查询参数，只替换显式选中的父来源；先复现当前失败，再做同产品验证。尚未实施，不算已完成。K3第8步在途已排close，完成本次后不再自动发请求。完整火力比较仍未通过，正式产物不增加。

## 最后保存边界

K3第8步实际通过编译：1个工作单、0失败，已排入 `product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:order-repair0:order-repair0:order-repair0:order0:current-scene:input-repair:order0:solve-joint-formation`，尚未执行该求解器。当前回合模型耗时155.320秒、409590 units；DS第12步6.678秒、38277 units，但两者任务不同，不能当纯模型速度或策略质量对照。E158已知累计DS 1454981、K3 1051938 units；此前K3超时的未知费用仍保留。两控制器均closed，无在途请求。

本次diff：新增保存场景选择共享模块；方法1.5和编辑3.2接入；新增仅复现该缺口的定点脚本和工程／真实结果记录；更新CURRENT_WORK、TASKS和耐久记忆。未改规则器、地图、比较标准或正式军表。工程4/4不替代Native场景和火力比较验收。
