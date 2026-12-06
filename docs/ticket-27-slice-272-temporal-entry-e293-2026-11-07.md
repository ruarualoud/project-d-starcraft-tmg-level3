# E293：部署入口选择先验证，再执行有限搜索

T27/S272 P3/P5；不增加完成率。真实原固定表 r2 保持暂停。

## 失败与修复范围

原回执 b4defd0a… 指定 player1-entry-1，已保存地图绑定 player1 的真实入口为 red-entry-1。四个 Native 合法候选被字符串过滤全部排除，最终仅报 no_legal_action_for_declared_schedule。E292 将其误当有效有限未知；真实原件 RED 已复现。因此 E292 调度交接仍是局部证据，其对此原件的结果分类/生产放行被本项撤销。

模型只选择源清单中的入口，Host 不猜别名或替模型改选择。共享实验室入口须依据同一冻结 Native 部署绑定，在任何搜索动作前校验单单位 start / 联合 actionSchedule；非法入口交还准确源字段和可选清单。历史回执中的候选被入口选择全部排除时，不准复用为有效 no-witness；明确是选择筛选冲突，不凭候选集合宣称入口全域不存在。

## 消费边界

- pregame-temporal-formation-intent：共享入口选择校验与源事实。
- pregame-scene-laboratory queryTemporal：单/联合共同执行前校验，并保存绑定；没有第二条模拟规则。
- pregame-temporal-outcome：历史筛选冲突诊断优先于有限结果；原件不改。
- roster-experiment-progress：沿现有共享完成分类排除此类旧缓存，无另写规则。
- roster-workflow-tool-return：旧合同误诊断耗尽的链只给一次有据的语义纠正窗口，保留计数/费用/失败；新合同反复错误不再获得此窗口。

## 唯一验证

已保存原件 RED → 当前源正/反例 → 实际 Native 入口零动作拒绝/有效入口受控停止 → 原产品 HTTP 到参数责任角色（携带原失败和正确来源）→冷恢复。模型适配器只捕获请求，不调用真实模型、不提交军表、不启动对局。旧已通过工程门不重跑。

## 验收结果

真实原件 RED 后，本次源修复 GREEN：native-result.json 单/联合真实 Native 入口均在搜索前拒绝错误ID，正确原入口进入搜索后按夹具显式停止；0 Native 动作，未冒充路径成功。product-result.json 原产品自动派发 experiment_planner，实际请求包含 player1-entry-1 / red-entry-1 / map_deployment / 源诊断；无新 Native 任务、Plan和原件不变，冷恢复通过。validated-entry-variant-result.json 是明确注入的边界：已认证入口下候选覆盖不足仍可保留有限未知，不能重新误拦。最后一条分支与正在运行的历史错误入口门不重叠，单独一次验证，未重跑旧项。

四源码文件及当前hash见 release-evidence.json；旧失败/计数/费用保留。原件回交仅一次新源合同修复机会，不自动改为红方入口。真实模型选择与最终准出仍待观察。

## 真实模型后继

原固定表作者已读地图证据206/197，公开解释player1唯一入口为red-entry-1，明确原失败是名字筛选错误，并按原单位/目标/回合范围提交联合查询。原问题尚未证明，不宣称路径已通。原空表自动处理被删marauder-2的残留Plan引用后正式提交r6=1740矿/65气，进入下一轮建设；最终准出仍待。详real-progress.json。
