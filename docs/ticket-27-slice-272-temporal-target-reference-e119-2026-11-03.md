# E119：时序队形搜索使用明确的地图目标引用

T27/S272 P1/P2/P3/P5。只修当前有限联合工具的目标参数交接。原 D 旧请求、次数、草案与原件保持；不把坐标更新写进已派发请求。

## 来源问题

原 D 的 12 个行动均 preferredAnchor=(0,0)，无 formationObjectives；tacticalPurpose 写前往点1/3。Native 求解器仅把 tacticalPurpose 保存成解释，真实计算使用数值锚点及结构化目标。现时序合同只暴露“可选 Native objectives”且强制坐标，缺少让模型选择已存在地图目标、由 Host 读取坐标的入口。没有证明原搜索死循环；旧结果仅能解释旧条件。

## 最小接口

formationIntent 保留旧 preferredAnchor，新增与它互斥的 preferredAnchorTarget={kind:'mission_marker',markerId:<确切ID>}。两种方式必须选一种；不能同时提供，不补默认(0,0)。maximumOptions 仍由方法作者选择。

Producer 是同一 Native 源/分支 board.missionMarkers。共享时序端口在当前状态解析作者明确选择的唯一、未移除、坐标有效的目标，按原有英寸→毫英寸口径编译 preferredAnchor，再调用原 space.solve_formation。未知/重复/移除/非数值目标在求解前返回明确参数问题；不换其它点，不解析目的文案，不自动选择战略权重。

Consumer 是原 Native 求解器。保留原 query/actionSchedule 中的目标引用，实际 formation 回执包含解析后的 preferredAnchor。旧原件哈希不改；新参数改变只产生新请求。原始坐标方式保留。formationObjectives 用共享 Native 定义公布种类、权重和 targetIds；tacticalPurpose 明确为记录用途、不是执行指令。

旧缺参数纠错的数值坐标路径继续有效，不修改已付费旧回复结构；新目标引用错误走已有 typed 输入纠错。并不把一个显式偏好当作必达或最佳走位。

## 工程门与恢复

1. 原查询派生的命名目标输入在旧合同下确实被拒绝，作为 RED；测试安排明示工程注入。
2. 复用 E115 保存的真实 Native R2 状态，不重放历史前缀。新/旧锚点、混用、未知/重复/移除目标逐项验证。
3. 同产品实验编译器→Laboratory Executor→共享端口→实际 Native 队形查询；只取一个状态的队形结果，不重新跑整场搜索。核对原生实际锚点与源地图坐标、范围/回执不变。
4. 保存查询结果/operation checkpoint 后冷恢复同产品执行器，禁止再次查询；确认返回同原件。不据此宣称 D 联合控点已证明。已过 E109 事实回交/随机分支/规则隔离门不重跑。

工程通过后才允许真实方法角色使用新接口；不得人工代填 D 新方法或套用工程测试安排。

## 本次实际验收与在途边界

旧合同 RED：build/slice272-target-reference-e119-j2jy8T/result.json。修后唯一 GREEN：build/slice272-target-reference-e119-HyzdRD/result.json，四项全部通过，7.755 秒；实际 Native 队形查询 1 次、Native 动作转换 0 次、Provider 0 次、原 D 写入 0 次。冷恢复复用确切保存结果，没有重算 Native。这个时间仅为定点工程门，不能作为完整联合搜索耗时。

生产修改为新增 pregame-temporal-formation-intent-v1.mjs，以及 pregame-single-unit-temporal-v1.mjs、pregame-native-temporal-ports-v1.mjs、pregame-joint-temporal-v1.mjs。单单位合同 1.6.7，联合 1.0.5。未修改搜索预算、次序、规则或在途参数。

本次只读检查原 D 仍 r26/event9833，PID43713，14:48:33Z 的唯一 2000/60 查询尚未返回；控制器累计约100分钟，CPU仍推进。12个行动的原坐标全部0,0、无结构化formationObjectives，目的文案不是执行指令。此输入问题已证，不能据此把全部耗时归因给锚点，也未证明死循环。有限搜索每个分支仍会求解队形/调用Native；当前缺少可见中间计数与frontier断点。

原进程尚未加载E119；保留原请求和结果，不直接改原参数、不并发派发第二个D查询。到操作边界后，由真实方法角色通过新合同选择目标，不能把工程夹具写成模型方案。正式产物仍3/7，E109仍3/4；D未准出。
