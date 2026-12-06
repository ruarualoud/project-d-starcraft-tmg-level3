# E27：已选行动与有界查询的输入合同

T27/S272，P2/P3/P5。D r23/e5240，原稿不变，尚未执行新的部署。一次清理已结束。

## 定位与假设

1. 选定查询的详细参数未送达：实际91c93796请求只有工具目录，没有bounded_arrival_control的argumentsShape；已确认。
2. 编译器未复用源头校验：工具实际要求seatKey/unitId/domainId/markerId/throughRound/formationIntent，原dd8a07e却传unitId/targetMarkerIds；仍编译入队，已确认。
3. 原部署域参数已送达仍被忽略：同请求已交付准确域，要求领队、入口、路径与五个余模型位置；模型仍给parameters={}。不能把此项称为数据未送达，更不能由Host填坐标。

## 单一接口与权限

| Producer | Consumer | 行为与后继 |
|---|---|---|
| bounded_arrival_control源模块 | 新工作单编译、旧队列绑定、直接Native工具入口 | 同一纯输入校验，显式未来绑定保留；错误字段和缺参不执行，实际合同随错误交回原方法/参数角色 |
| 精确inspect中的parameterSchema.required | Native执行选择器与角色选择检查 | 同一缺参检查；只读空间查询选domain仍无执行参数要求。声明存在不等于几何合法，真正合法性仍由Native决定 |
| 编译/选择失败与原请求 | 既有修复路由 | 保留原单位/场景/问题、原回复/费用；不重新选模型、不补造参数、不中途放行整份Plan |

先以原工作单和原Native来源RED复现；再一次验证正负输入、保留队列错误→同Product原修复请求、原稿/账和冷构造。工程通过后才继续原D；不运行旧通过门、不改已接受B或停住的C、不启动对局。

## 工程结果

- `build/slice272-selected-input-contract-e27-0lrILS`：RED，真实原工作单缺参却未被编译拒绝。
- `...-1qELEp`：同源合同的正负输入、原选择与只读选域门已通过；Product夹具没暴露runScenarioBranch能力，误将无resultRef读成null.json。不是生产部署失败，也不是通过证明。
- 补齐夹具的禁止实际调用接口，并加明确状态诊断；`...-LzqaOP --product-only`仅补未过的产品尾段，GREEN。原保留队列→缺参解释→原修复请求（含真实required字段）→冷构造，稿/账不变。已通过前段未重跑。
- 三项均为0Provider、0Native、0生产写；真实D仍须通过产品入口继续，不能将此工程门计为策略或D准出。

产品改动初始四个模块：bounded-arrival源合同、scene-laboratory入口、workflow-laboratory编译/绑定/选择、read-role选择诊断。没有更改规则计算或代填几何。

## 实际单步与本次遗漏

原D e5240→e5246，920c785d正确拒绝空部署参数，自动生成原input-repair，未部署。真实2093c23d（279369units、Provider11240ms）承认缺参并选择只读space.solve_formation，而不是手填坐标；e5252保存b1569d02。

但是新早期拒绝发生在原绑定记录写入之前，遗漏了已确定的父场景。模型选择的同域求解没有重复填写父态，e5256/1978724c落到初始09cd8aa5，返回DOMAIN_UNKNOWN。此为本次工程遗漏，不是正确场景不可达，不计策略推进；立即停调，原错误/原账完整保留。

修复Producer：workflow-laboratory在精确选择已完成而参数未齐时，仍保存同一selection输入绑定（父态/座位/domain/来源），不授动作合法性。修复Consumer：state-reference对这类旧早期缺参原件，从原inputRef核对work/bindings/request/submittedArguments，再调用同一个selector投影身份，不改原回执/状态，不搜索新场景。其他单位、域或显式父态不得替换。

具体门`slice272-early-selection-parent-e27-7tUNvf` RED→`...-9Rq1WW`一次GREEN：新回执身份保留、旧原输入重投、错输入/域拒绝、显式父态不覆盖、同Product真实派发参数回到0100d6e0、冷构造不重发。0Provider/Native/生产写，1次显式参数捕获即停；不伪造游戏成功。旧E27门不重跑。现共五产品模块，真实D后继仍需验证。

## 本轮结束状态与下一个具体缺口

新版原D续请求765cefc6→675d46cb，134007units/9226ms；e5265/576af4a8返回blocked，未执行新工具。模型已知道1454正确父态/domain，但把前置查询列表当全部允许查询，误称完成原space.solve_formation越权。实际pending_operation_choice_contract.operation=spatial、allowedOperations包含spatial，completionMeaning允许实际匹配操作，却未单独输出原queryKind（只有comparison分支才带）。不能把这个模型误述当Native不可用，也不能把只返回blocked计为Plan收敛。

后继应从原request生成明确的completionOperation/queryKind，与preliminary分列，并由现有执行器同一依据验证；先原真实请求定点RED/工程单步再调用。不要改成扩大所有权限、填假证据或自动允许任何spatial。原returned-summary尚未调用；PID95066正常退出，无pending。全轮2请求413376units、累计Provider20466ms保原账，0部署/对局，正式仍2/6。
