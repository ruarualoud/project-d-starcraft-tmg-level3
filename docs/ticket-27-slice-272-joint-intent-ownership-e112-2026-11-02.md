# T27/S272 P2/P3：联合工具的参数责任与未执行方法回交（E112）

实际D方法已读取联合合同，却声称必须先求完整部署path/placements，并生成四个静态摆放查询。四子查询均未派发，不是联合结果。现工具实际接受意图并内部调用Native solve_formation；缺少明确的模型/执行器参数分工。既有普通native_action说明不适用于联合工具。

修改：合同明确模型选择单位/目标/顺序/偏好锚点（假设，不是已证坐标），执行器每一步取当前合法domain、求完整路径/全员落点、共享状态提交。静态摆放可有独立理由，但不是联合工具参数前置，也不是部署证明。

恢复：只允许已完成方法的全部执行后继零派发，且实际送达旧操作合同与当前合同确有变化时回交总体作者；保留原回复/费用/完整Plan/原问题，不批准旧提案、不强迫新安排。不接受未变化合同、错源、已开始子操作或在途请求。沿原workflow enqueue/hold及真实角色输入，冷恢复幂等；不重跑旧Native。

验收：保存D原方法复现合同职责缺失；当前描述符→同产品回交→实际作者输入→冷恢复，注入已执行/未变化/错来源拒绝。工程通过后才调新真实请求，语义和策略效果单独验收。

## 工程结果
证据 build/slice272-joint-intent-e112-PX9vJ3。首RED夹具未暴露lab方法，red2已正确复现合同缺少几何执行责任。green四核心门通过：生产描述符、同workflow入队/hold、冷恢复幂等、实际read-role请求和冷恢复语义；未变化合同拒绝也通过。尾项夹具将attempt写在kernel载入之后，已修注入顺序；tail.json两余门（已执行子任务/错来源）通过，前四门不重跑。全部0Provider/Native/原D写。已过证据不等于真实语义采用。
生产改动：joint-temporal只改描述符/版本；新增通用未执行方法合同回交，Run接入；作者输入按持久来源将旧方法说明归历史；控制器只作具名入口。未改Rules/求解/策略参数。

## 原D恢复
86566同原D r26/event9724。现有控制器reconsider-joint-contract调用新生产Run接口成功，f079f40b持久hold四个未执行静态查询；原方法ff8ac419和原费用未改。作者 capability-update:r26:bounded-joint-temporal:decision:investigation:method:1a0b15264cfbc328:strategy-frontier:investigation:strategy-frontier:investigation:contract-revision:3ee1f2bd097f8b3c 已发一次真实请求，等待同次结果；不重建房间/Plan/军表。

## 实际采用进展
原作者d42455be、方法ecbd6df2均已真实evidence_ready。方法生成了bounded_joint_temporal工作单（两队点1、两队点3，16步），不再要求先求静态坐标。全部偏好锚点为0,0且R1先deploy再move，保留模型原案交Native判定，不直接改成工程示例、不提前认定可达。原D工具正在执行，尚无结果。共28完整返回/6289402units。观察REPL堆OOM后独立86566仍活；不重复派发。

## 本次执行等待期间的只读诊断（10:30 UTC）

原D首次joint-temporal仍在运行，未重发、未重启、未调用额外Provider。一次1秒的macOS进程采样保存于 `build/e109-joint-native-live-sample.txt`：主线程处于V8对象反序列化/复制，另有GC活动；采样时physical footprint 2.6 GiB、峰值3.7 GiB。这只是一个时间片，不能据此分摊整个调用耗时或断言唯一瓶颈。现有Native端口每次转换前后调用captureComparisonSnapshot，源码确有state克隆；后续性能分析须与完成后的实际状态/动作数对应，不在正在执行的计算中热改规则或预算。

原模型参数maximumStates=200、maximumActionsPerPath=40；既有工程lbol0M参数180/90、实测87转换733.288秒，不能直接当本次相同工作量。若预算耗尽，保持有限无见证，不升级为全局不可能。磁盘读取尚有约5.6 GiB，本次没有清理。
