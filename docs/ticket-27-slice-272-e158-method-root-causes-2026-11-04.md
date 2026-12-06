# DS／K3 实验反复：原因核对

2026-11-04，T27/S272，P3/P5/P6相关。本轮只读核对已有请求、回复与源码；未调用模型、执行Native、运行测试、改生产代码或断点。

正式产物仍3/7；T27为5/6、T23为33/36；相关剩余Slice为272/248/249/250共4个，新对局0/12。诊断不是新增验收。

## 1. 参数为什么反复填错

DS25/K318的四步射击均为`parameters:{}`，只在`casualtyPolicy.byTarget`声明了移除次序；后者并不选择射击目标。

DS32实际收到的旧说明仍是`Nonempty ordered [{profileKey,parameters}]. Copy profileKey and exact attack parameters from the actual ranged menu.`，示例没有展开`parameters.targetUnitId`。旧失败码`RANGED_ACTIVATION_EXPLICIT_UNIQUE_PROFILE_SEQUENCE_REQUIRED`也未给出缺参地址。DS32因此公开解释为profileKey错误，重写武器名仍漏目标；DS33才被E164新前检按四个具体路径拒绝。不能把这个共性问题都归因于模型能力。

E164已让Native/方法编译共用精确参数检查，明确目标与移除政策不同。这项局部修复已通过，不重验。剩余结构问题是通用`argumentsJson`与自由地址`bindings`仍让模型承担大量确定性装配；选中某工具才自动读取说明，未选中的必需前置不会自动进入方法。

实际请求也过重：DS32传输编码后976,323字符、输入290,386 units；K339输入317,262 units，均有34个prompt节点。这是冗余负担的证据，不是所有错误都由长度引起的因果证明。

证据：[DS32请求](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/c89ebafcd1c3b71dfc6e17a5c14c3a4fd2a385d3d765f7abe7b6e3e9be8e6561.json)、[DS32公开回复](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/2d38fed34c4081cf36b82ef508bb8eee146c1b8ee90e00496bfd6d3a0ac2cca2.json)、[共享参数合同](../packages/online-agent-session/ranged-activation-query-contract-v1.mjs)、[说明读取策略](../packages/roster-strategist/roster-method-tool-contract-v1.mjs)。

## 2. DS是否理解射程失败

尚无正确理解的实际回复。DS37前三击执行后，近处Stalker model-1被移除，剩余model-2不在第四件Underbelly武器的可见射程内；E167同Native诊断为`SELECTED_RANGED_NO_VISIBLE_TARGET_IN_RANGE`。不是简单的“初始所有武器都打不到”。

DS42的inspect参数为空，实际读取根场景09cd（setup、预备队），而非f733射击场景。DS45却将前者称为f733，归因于需要重新部署/切换阶段。这是场景绑定缺口和模型错误解释共同作用。E166修显式选场景、E167补失败当刻诊断之后，尚未取得DS正确使用新事实的真实回复。

工具另有政策缺口：[采样器](../packages/online-agent-session/ranged-activation-probability-runtime-v1.mjs)第172–180行对目标全灭跳过后续射击；但目标未全灭、某武器不再可用时使样本失败。当前只支持固定序列与`finish_after_list`，未声明伤亡后某武器无合法目标时的处理分支。正常状态变化因此可令整次测量未完成。

应明确经规则校验的后续执行政策，不能强求一种永不丢射程的摆法，也不能静默跳过后将不完整统计包装成完整。

证据：[DS37](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/turn-37-result.json)、[E167诊断](ticket-27-slice-272-native-failure-context-e167-2026-11-04.md)、[DS45公开回复](../build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/17b00af119a511d25d9c06b262c9557f49a75d6d19e55f4f9125c038e9f6e280.json)。

## 3. K3替换用法

意图和授权一致：私有候选移除指定Goliath，加入第五队small Marine及选定六种升级，比较同一Stalker；不提交真实军表或Plan。`candidate_context`确实先Native Builder审计，合法才创建隔离候选，选择该工具正确。

但最新请求不是完整正确的请求：

- K339给`candidate_context`绑定顶层`/stateRef`，该操作不接受此输入。它从当前draft构建候选；若复制场景，应使用明确的`comparisonScene.referenceStateRef`。真实送达说明也没有开放顶层stateRef。
- 编译器`branchCapable`不含candidate_context，`optionalBinding`也不开放这个地址；按现源码会被拒绝。这是静态核对结论，未新跑验证、未修复，不能称实际编译通过。
- “280换270、预算内合法”仍待该候选审计；初始equal-cost文字亦未与它对齐。
- 当前只做候选与求解，随后选布局/应用/重检阶段/读菜单/测量是合理的动态选择边界；但这些阶段及进入条件应提前登记，而不是执行时临时发现。

证据：[K339原回复](../build/slice272-provider-convergence-e158-zB9Dje/kimi/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/76f9955731da3f189478b198221193833c85237892460802fb2640650c4b9ec3.json)、[候选实现](../packages/roster-strategist/roster-workflow-candidate-context-v1.mjs)、[方法编译](../packages/roster-strategist/roster-workflow-laboratory-v1.mjs)。

## 4. 实验目的与设计风险

两边有同一个目的：用对固定Stalker的一次远程激活期望Supply损失，给保留Goliath或换第五Marine提供局部反甲依据；0.5 Supply是事先提出的取舍阈值。K3补候选是在完成原替代臂，不是新增战略问题。

这不能证明整张军表更优：守点、生存、反击、胜率均未测；0.5也是作者的决策假设，不是规则器证明的最优阈值。

还有两项需在比较前统一：

1. 上层decisionTest/decisionQuestion以“Goliath减Marine大于0.5”为支持，下层hypothesisTest却以“Marine减Goliath大于0.5”为支持。尚未发生最终比较，不能说已造成错误取舍；但必须由一份有符号差值/决策映射派生其他展示，禁止多角色反复抄写。
2. 最近底盘距离6–8英寸、未接战、相同区域，不保证目标每个模型位置、遮挡、可射模型数相同。替代臂未测，不能说已经产生不公平结果；需明确固定哪些几何、哪些因攻击者底盘/模型数不同允许改变，否则混合站位与单位差异。

## 5. 为什么最初没有完整方法

| 层次 | 实际做了什么 | 遗漏 |
|---|---|---|
| 设计/预检 | 检查目标、指标、参与者/升级可寻址、工具能力 | 没强制把替代候选创建和审计编成前置 |
| 方法编译 | 校验提交的steps、字段、来源与依赖 | 不验证整个两臂方法的依赖闭包，遗漏步骤不会自动出现 |
| 分批调度 | 允许等实际菜单/求解后再选择 | 没有跨所有批次的完整阶段计划，易逐次重新规划 |
| 测量 | 固定种子、固定序列、原生伤亡演进 | 缺少伤亡后序列失效的完整合法政策 |
| 汇总/修复 | 保存来源与失败 | 仍可能混用旧说明、错场景和重复的比较方向 |

初始保存方法已明确第五Marine是反事实、并非当前成员，却直接安排scenario摆放。参与者预检源码第92–108行允许反事实配置并把合法性留给“Native后续审”；返回也明确`alternativeLegalityChecked:false`。允许研究候选没错，缺的是把必须的后续审计编成必经前置。

[参与者预检](../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs)与[方法编译器](../packages/roster-strategist/roster-workflow-laboratory-v1.mjs)因此分别保证了局部形状，没有保证整个实验可执行。我此前不断通过局部门就续行，未先落实这个整体工程准入，是开发顺序失误；不是再加一句prompt就能解决。

## 后续修复边界（本轮未实施）

完整方法应为：选定两臂→创建/复用候选并审计→共同场景控制→合法布局→读取并绑定原生攻击菜单→按预声明政策测量→统一指标比较→作者取舍。未来菜单可保留决策点，但步骤依赖和中断点必须提前可执行地登记。

模型负责候选、场景意图、合法政策与战略取舍；工程从明确选择装配身份、目标、参数和依赖。不得自动代选单位/武器或编造合法结果。先用已有失败回复做受影响产品单步及恢复验证，再调真实模型；不重复已过门，不重算K3成功首臂来凑进度。
