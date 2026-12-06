# E156 错误来源：原始请求、模型输出与工程反馈

2026-11-03 · T27/S272。这里解释当前分臂后仍无法执行的方法，不把所有问题归因于模型。原D保持r31。

## 1. 首个参数错误从哪里来

原始方法请求：原D artifacts/2f9e3669cf4329228cf31e3b69fa7e7e4055e219dabc3639ecdcf815d6b4d21f.json。
原始模型答：e51e768a1baf9e9ceb22186ae022fcd0c161c81277ca3f13433a936ebd19727c。

请求中scenario只出现在工具目录，附读取地址 evidence2229 /operations/10。实际exact_read_results只有概率接口/operations/4/queryContracts/ranged_activation_probability、比较接口/operations/17、两单位stats及起始状态；没有scenario完整参数合同。

模型却直接提交了：

~~~json
{"unitId":"player1-branch-a778b39cffc2","xMilliInches":0,"yMilliInches":0}
~~~

真实scenario合同要求placements[].pieceId，坐标xInches/yInches或完整modelPositions；绑定完整/stateRef。工具目录可见不等于完整合同已交付。模型在未读接口时猜参数，工程又允许这种方法进入语义检查。不是官方单位事实变化。

## 2. 工程把参数错报成权限问题

roster-experiment-scope-v1.mjs的assertRosterLocalScenarioPlacementsV1直接检查participantUnitIds.includes(placement.pieceId)。pieceId缺失得到undefined，随后被报成ROSTER_EXPERIMENT_UNDECLARED_PARTICIPANT，detail落盘为null。

错误prompt原句：

> Declare experimentScope on the workOrder … all participating own/enemy unit IDs …

修复角色另一条原句：

> Do not restate the entire workOrder or change its scope, purpose, participants or assumptions.

这使模型把普通字段错误理解成缺授权，再要求退回设计者。对应实际DeepSeek第三请求fb4011f86f70b5a4ffc87c18194a217cab44b846fe644033cc97942bd40a0f96，位于本对照deepseek副本artifacts。

DeepSeek公开答进一步捏造了本错误的原因：当前Goliath臂因为另一臂Marine未声明而不能修。当前失败实际上发生在其自身placement.pieceId缺失；替代参与者已经在比较设计声明。该归因不是工具结论，不能采纳。K3也先怀疑模型编号，后来读取真实接口；较谨慎不等于已找到根因。

## 3. 重复结构错误

修复schema的根级有unresolvedQuestions；conclusion只允许status/answer/evidenceNumbers/nativeFacts/conditions/hypothesisAssessments。DeepSeek把unresolvedQuestions再次塞入conclusion。这属于输出结构错误。repair指令同时使用“conclude … with exact evidence and unresolvedQuestions”的笼统句式，且输入巨大，增加混淆；严格schema已经明确层级，仍不能把错误输出视为有效。

## 快速修复顺序（此对照期间尚未改源码）

1. 工具调用先按实际operation参数合同验形状，再验参与者权限和规则。缺pieceId应给精确JSON路径和实际要求，不准报“未声明参与者”。错误提示按类型分发，不用同一条Declare scope处理所有错误。
2. 依据已选operation，工程自动交付当前完整参数合同与必需句柄；只在原始数据缺失时再读。当前接口未送达时不能让模型靠工具名称猜参数。不自动补坐标、策略或Native结论。
3. 局部修复只带失败步骤、对应合同、已读事实、允许修改项及精确错误；保留后台完整历史。按操作区分patch/read/conclude的输入表单，来源与身份工程绑定。正常化仅处理无歧义结构，不猜模型战略意图。

用本轮两个真实坏回复做同Product注入→正确字段错误→局部修复→编译→冷恢复。通过后再从同断点让DS/K3对照。不能继续原样增加轮次，把工程误导算作模型能力不足。
