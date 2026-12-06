# E171：全部工具与使用环节的对齐范围

Ticket 27 / Slice 272，P2–P5；用户要求整体排查，而非逐个补参数。当前是盘点与已知缺口修复阶段，**没有全工具通过的结论**。完整逐项清单见同目录 `ticket-27-slice-272-tool-chain-coverage-e171-2026-11-04.json`。

## 范围

从产品实际注册表得到31个工作流操作，`spatial` 下另有18个子查询；其中包含别名和分层调用，不能当成49套独立规则器。每项都检查：字段所有权、状态与物理单位、编译/执行一致性、返回身份与证明范围、实际消费者、冷恢复。找到确定缺口再修改，不把尚未核对记成 High 或假定数学错误。

| 操作组 | 实际操作 | 重点 |
|---|---|---|
| 当前事实 | inspect、reference_rosters、mission_scoring | 真实状态/对手/任务身份；未读与没有事实区分 |
| Builder | builder_audit、builder_choices、builder_branches、candidate_context、compare_armies | 模型选择配置，Host 传精确配置，Native 给费用/合法性；菜单不冒充已买或更优 |
| 地图与路线 | map_summary、map_deployment、map_route、map_access、roster_route | 地图/任务/部署一致，几何可达不冒充时序到达或控点 |
| 有界时序 | bounded_arrival_control、bounded_unit_temporal、bounded_joint_temporal | 起点/上限/对手假设明确，结果不是整场真实战史 |
| 私人场景 | scenario、native_action、formation_scene、project_scene、compare_scenes | 当前场景、候选、动作权归属明确；静态布景不能冒充合法部署 |
| 空间/火力 | spatial、probability、threat_exchange | 共用Native计算，目标/射程/可见/接战/单位一致；无结果不补零 |
| 数学 | math及4个math_*操作 | 单位与公式输入明确，别名仅无损转换，不暗改阈值 |
| 比较汇总 | compare_observations、summarize_native_outcomes | 同条件才可比，差值方向来自唯一作者判据，不由摘要重新写 |

18个空间查询逐项保留在JSON，包含距离/within、关系图、移动与静态队形、资产摆放、动作实例化、路径、连续性、威胁、概率、火力交换、射击激活、控点、Supply、地图。

## 已核对的共用关系与尚未证明的部分

已定位一处造成“修过却还在发生”的覆盖根因：`roster-tool-parameter-command-v1.mjs` 的名称是通用参数接口，但 `parameterTarget` 实际只接受 `bounded_unit_temporal`，而且只在已有参数错误时启用。首次实验方法仍大量使用 argumentsJson/bindings。它不是已覆盖31项工具的通用装配器；后续要按工具源合同登记并让首次提交与纠错共用，而不是继续增加一句泛化提示。

字段归属也不能一刀切：目标、实验条件、单位取舍属于模型的明确选择；状态身份、读取资格、流程计数属于Host；Supply、费用、距离、合法性、伤亡属于Native事实。模型选择有效菜单项，工程传递其完整参数和来源。不能让工程猜策略，也不能让模型复制Native证明。

- 新写表/Plan工作流：ProductModule → WorkspaceRun → `roster-workflow-laboratory-v1` → PregameLab。
- PregameLab 的空间查询调用 `createStarcraftTmgSnapshotSceneQueryServiceV1`，它再使用同一个 `createStarcraftTmgSceneQueryServiceV1` 和 room-backed adapter；所以不能称为两套空间规则计算。
- 实战通过同一 SceneQueryService/room-backed adapter 或其 readonly worker。**共同计算器不等于上层传入参数必然相同**，实战的 Planner/Action 还需要逐入口检查。
- 旧 Teach evidence-port 也调用 PregameLab，但有单独的输入分发/摘要。旧入口是否仍被产品使用、返回范围是否一致尚待逐消费者核对；暂不删除或假定等价。
- 复盘、经验与Skill检索目前没有在本轮完成消费侧核对，不能借写表工程通过声称复盘通过。

## 修复顺序与准出

1. E169收口明确场景、作者候选装配。已完成两个真实产品子路径，每条3/3；不是全工具验收。
2. E170收口射击参数、合法目标消失、返回校验同源。一次单步发现新增简写只接到了执行端，返回身份仍比较旧字段；修复共享归一化，保存原拒绝，续未过门。
3. 从清单逐工具核对三个边界：模型命令→解析后的参数、参数→Native、Native→可读事实。发现差异优先修共享定义，变更消费端一起列入；未受影响的已过验证复用。
4. 检查角色与生命周期：作者/Teach/方法/纠错/汇总/审核各自只接份内输入；原始结果、来源资格、父任务、已付费回复、完成/未知状态冷恢复一致。
5. 补完整方法依赖图与单一比较方向。候选审计、场景、菜单、测量、比较的责任从首次方法就明确；观察动态菜单是正常边界，不得靠运行失败来补计划。
6. 只对实际发现的bug做正常/异常注入和受影响产品单步；全清单审完后再调用模型，观察收敛与策略效果。不得以静态清单或测试通过代替实际有效军表/Plan。

原D r31、B r23/event12227及原模型回复保持；不恢复对局、不重算K3首臂。完整产物仍3/7，T27 5/6、T23 33/36，关联剩余272/248/249/250，新局0/12。


## 本轮实际修复（2026-11-04）

### E171-A：来源装配共用注册表

新增 `roster-workflow-operation-contracts-v1.mjs`，31个端口、context/branch/private-state能力从同一来源派生；不重写规则算法。10个独立场景操作使用同一显式 root/saved/prior 选择。native_action、formation_scene 保持菜单/选项自带来源；spatial 的动作菜单查询新增 action_selection，不能再混入另一个base/stateRef。首次方法1.8与编辑3.6共享v4；旧付费请求按保存版本解释。

实际bug：v3强制给spatial提供独立场景，而原生菜单selection又禁止独立parent，导致正确菜单查询也不可表达。RED `build/slice272-scene-ownership-e171-R9rbHP/result.json`；GREEN `build/slice272-scene-ownership-e171-uuDuFH/result.json` 3/3。

同Product `build/slice272-scene-product-e171-iR0Df1/result.json` 4/4、exit0：复用E169已保存的f733菜单，未重复inspect；动作特定威胁使用原生选定domain与target；显式场景比较确实返回相同状态、无差异；两父任务ready；冷恢复和原E158字节不变。2次实际只读工具，0Provider。中间夹具误把receipt.comparison.complete写成receipt.complete，已从保存结果续验，未重算。测试通过只覆盖这些交接，不是31工具/18子查询全验收。

### E171-B：v6比较结果没有接入回交

源码审查发现两处执行/复用入口只列[2,3,4,5]，内部评价函数仅接受5；设计端却正式使用6。已删去消费端重复版本名单，执行能力交给同一作者意图编译器判定；无可执行合同仍明确not_evaluated。

真实v6合同配标记为OFFLINE的算术注入，RED `build/slice272-decision-version-e171-7I3Mim/result.json`，GREEN `build/slice272-decision-version-e171-U20Gy1/result.json` 2/2：正反方向/等阈值/未知/错来源/未知版本。数字不是实际游戏测量，不能拿来证明Goliath或Marine优劣。同Product `build/slice272-decision-product-e171-DVD843/result.json` 2/2、exit0：同产品计算器返回v6判据与作者policy、父任务ready、冷恢复保持、原E158字节不变；1次算术工具计算、0Native/Provider。复用了E171隔离工程workspace，无第二份完整工作流副本；注入数据不导入真实实验。

### 审查仍未完成的实质问题

1. 比较方向：保存v6的文字假设说current减alternative，但实际意图编译器定义increase_quantity为alternative减current。不是仅下游文案出错。不能自动反转旧已付费设计；下一需让作者合同只声明一个明确有符号比较，Host派生其它描述/方法参数，保留旧原文，不让方法角色再填第二份supportsIf。
2. 完整方法依赖：候选创建/审计、场景、真实菜单与射程、测量、比较仍需在最初方法明确责任；不是所有参数接口已统一。
3. 其它确定性参数、物理单位、返回范围、汇总/审核/实战/复盘消费端仍逐项审查。不要把来源注册表当所有参数Schema，也不要把已过局部实验当策略改进证明。
4. 旧Teach evidence-port仍在legacy strategist和可选enableIterativeDraft入口被引用，不可直接认定死代码删除。新P0–P6走WorkspaceRun的同一实验执行器；旧路径是否可被当前Web入口选中仍需后续消费者追踪。

本轮未发真实DS/K3请求、未运行对局、未更新官方数据、未改原暂停点、未删除/安装/提交。正式3/7，T27 5/6，T23 33/36，关联余272/248/249/250。
