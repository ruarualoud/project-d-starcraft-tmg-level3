# E160：接口已分块送达，却被判定未读

2026-11-03，Ticket 27 / Slice 272，P2/P3/P5。正式生成验收仍为3/7；本次只处理E158真实失败，不宣称火力实验或策略优化完成。

## 用户三个问题的结论

**这轮反复主要来自工程输入、错误分类和送达校验不一致。确有模型猜参数和输出结构错误，但不能将工程误报解释为模型不懂规则。**

1. 最初错误：scenario调用需要`pieceId/xInches/yInches`，模型写了`unitId/xMilliInches/yMilliInches`。它当时只收到目录地址，未收到完整scenario参数说明。工程又把缺`pieceId`判为“参与者未授权”，给出“Declare experimentScope”修复指令，同时禁止修复角色改scope。详[E156原始prompt与回复](ticket-27-slice-272-provider-error-origin-e156-2026-11-03.md)。E157已修参数形状先验、精确错误及接口交付，工程5/5。
2. 最新错误：E158 DeepSeek第7步已收到完整空间接口的各个子字段，E157新增门仍只接受父路径，误报接口未送达。**这一条由我新增校验没有兼容既有分块读取引入，不是模型幻觉。**
3. 快速处理：依据同一份不可变源接口递归核对实际送达的字段。全部子字段已送达就满足接口读取；部分缺失只读缺失子树；空对象、空数组也必须真正交付。来源不符、仅目录或`fetched_not_delivered`仍拒绝。模型负责参数选择，工程负责接口和读取状态，不让模型修复工程账本。

## 对应的真实prompt

运行：`build/slice272-provider-convergence-e158-zB9Dje/deepseek`。

请求原件：工作流artifacts下`46a449e14da76ded6de752c7dc327b560698e5d181e9100139a0ed8418cd76ba.json`。
回复原件：`fa228ffe45bc006e36899065eec629e8a6565fc659cb8d2c953caedc45ced853.json`。

请求中的`method_operation_contract_delivery_policy`要求“Selecting a tool requires its current operation contract”。同一次`exact_read_results`实际包含：

```json
{
  "common": {"status": "read", "evidenceNumber": 2730},
  "children": [
    {"pointer": "/operations/4/argumentsShape", "value": "原件中的完整外层参数说明"},
    {"pointer": "/operations/4/queryContracts/space.solve_static_formation", "value": "原件中的完整静态队形接口"}
  ]
}
```

上面为人工可读摘录，`value`为说明性占位，原始JSON并未改写。全部其他空间接口子字段也已送达；测试使用原件，不使用本摘录。

模型提交的是有界联合静态队形查询，要求Goliath与Stalker底盘最近距离6–8英寸、不接战，先获得合法编队选项，再选择应用；没有声称已经获得伤害结果。系统随后却返回：

```json
{
  "code": "evidence_not_read",
  "number": 2730,
  "requiredPointer": "/operations/4",
  "reason": "selected_operation_contract_not_delivered"
}
```

读取器已经将父对象拆成精确子字段；旧校验只接受父路径或其祖先。补读又发现父路径已经取过，无法推进。这是两个确定性模块的协议缺口。

## 修复及验证边界

生产改动：`packages/roster-strategist/roster-method-tool-contract-v1.mjs`。从既有源descriptor枚举子字段，无第二份硬编码schema，不将目录或部分内容冒充全文，不修改模型原答/来源回执/策略。

具体bug验证：`scripts/debug-slice272-contract-delivery-e160.mjs`。真实turn7原件已复现错误：`build/slice272-contract-delivery-e160-MmmKPE/result.json`。

本次GREEN：`build/slice272-contract-delivery-e160-GnmK1w/result.json`，最终4/4，仅覆盖本次缺口：

1. 真实完整子字段交付不再被误拦。
2. 删除所选队形字段、换来源、仅取回未送达仍拒绝；整块正常读取保持可用。
3. 同产品隔离副本注入原付费回复，不再误报未读；该回复另有真实绑定冲突，正确保存未派发原因并交回方法修复角色。
4. 冷恢复保留这条错误交接、当前草案和事件；原D及E158源工作流不变。

首轮产品断言误以为原回复除了读取外没有其他错误，预期`failedWorkOrders=0`，实际为1；这次失败保留在`prior-product-assertion-failure.json`。随后只从保存状态核对真实拒绝和冷恢复，不重放已通过前两门、不再注入回复。没有把失败工作单改为成功。

## 另一个已暴露的错误：准备步骤沿用了测量终点绑定

真实回复沿用了失败场景上层的比较范围。其绑定为：

```json
{"stage":"effect_endpoint","observationStepIds":["current-ranged-activation"]}
```

但当前只查询静态队形，没有`current-ranged-activation`这个执行步骤。当前委派要求：

```json
{"stage":"prerequisite","observationStepIds":[]}
```

编译器返回`ROSTER_COMPARISON_BINDING_INVALID / delegated_prerequisite_identity_conflict`是正确的，不应放行或把队形当火力结果。旧scope出现在保留输入，模型在第6步直接复制，第7步以scope引用复用；这不是凭空捏造数字，而是把上层控制信息错用到当前子任务。当前合同已允许本地修复用null让Host继承，但仍向模型开放显式重填，构成额外出错机会。

后续应把已经由委派确定的身份/阶段/指标关联交Host统一派生，模型只选择本任务可变的查询参数；先验证保持同一比较目标/两臂归属、禁止冒认测量、错误交接和冷恢复，再真实调用。本次尚未实施这项输出所有权修改，不能说整个方法已编译通过。该问题也说明“JSON能解析”与“字段用于正确阶段”不同。

只注入已保存的公开回复，不调用真实模型，不执行Native实验，不重跑E157/E159已过门。工程通过不能证明选择的坐标合法或比较的策略获益；这些由后续真实工具判断。

## 同期双模型进展

- DeepSeek已修字段与内层JSON，随后原生执行发现边界坐标无法容纳底盘，进入合法的几何修复。本次误拦发生在几何查询提交处，已停止原样重复调用。
- Kimi首请求超时的旧未知费用保留；E159修复共享传输分类后，一次受控恢复返回有效patch，正常确认完成方法编译。两次成功回复合计134233 units、模型等待99.618秒；超时不计作模型内容优劣。
- 尚无本轮完整火力对照结论，不能宣布哪一个模型更容易完成全流程。几何修复prompt仍有重复背景大输入，是后续可测的输入投影问题；不通过削掉事实、权限或比较目标来缩短输入。
