# E203 冻结实验准入与调度

T27/S272，P2/P5。真实D/K3 r32三个ready任务但长期lastCompleted为空。Plan-only修订将原比较目的及价值审核标成superseded；blockedRosterComparisonWorkIdsV1重新拿当前Plan要求实验再次准入，拦住正式plan-revision-return。Run优先队列选中被拦项后无任务，Journey又只看graph.canRun而空转。

来源与职责：已有goal明确frozen_comparison_v1，绑定army/rules/map/source；Host保留原准入审核、设计、冻结Plan与合同；当前作者决定和最终Plan审核继续使用当前Plan。模型不填这些身份。所有四支使用同一Run/Journey。

修复：只在原goal未关闭/未替换、事实绑定完全一致、原审批与原件及原Plan逐项吻合时，使用只读历史准入上下文重验原参与配置和完整准入；不改旧状态/原件/账目，不把历史审核复活成当前Plan通过。真实事实变化仍拒绝。优先级不饿死未被拦的独立任务，Journey按相同dispatch hold停止，禁止无进展自旋。

唯一验证：scripts/debug-slice272-frozen-admission-e203.mjs。原D真实状态红门已失败；后续同Product外层到实际请求边界、0真实Provider/Native、冷恢复、变更事实/审批拒绝。通过前不恢复依赖生产。不重跑E201/E202。C/DS r26另有旧方法问题被当成当前Plan声明的分类问题，不由本修复放行。

## 实际结果

0KjBqk 3/3、exit0：原始失败复现后，冻结原准入通过且错军表/错审批拒绝；正式Journey选中原r32回交，保存request_prepared f28269c0；冷恢复与原件保持。0真实Provider/Native。首次90秒观察超时并安全暂停，但正式请求已保存；后续仅读该请求并完成冷恢复，没有再派发或重跑通过项。REPL跨对象域的isDeepStrictEqual曾显示相同升级不一致，独立Node同生产环境诊断确认升级实际matched，该诊断误差未进入产品修复。
