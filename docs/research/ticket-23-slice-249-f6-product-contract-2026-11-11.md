# T23 / S249 F6 统一学习产品接线卡（2026-11-11）

## F6最终工程准出（2026-11-10T19:11:11.503Z）

四路整链4/4：RW、RS、RMV、RH均passed；RH双席8方法阶段、2次独立评价/选择、完成后冷读取/整包回滚通过。正式Web/CLI、同任务OS租约、来源域与训练/选择/最终分离、现有Registry研究整包注册均有独立通过证据。VISTA配置重叠错误已前移至产品创建入口拒绝；错误夹具原件和已完成前缀均保留。详细证据和局限见ticket-23-slice-249-f6-engineering-report-2026-11-11.md。

F1–F6按本版适配范围完成工程，不等于原论文效果或全场策略提升；F7真实生产定义尚未注册，等两局终局与来源审查后按ticket-23-slice-249-f7-startup-handoff-2026-11-11.md执行。全应用tsc旧错误未处理，Expo构建和新入口实视通过。


## 目标和验收子项

F6.1：统一持久调度与联合资产。RW=Wiki；RS=原SkillOpt；RMV=Memento2+VISTA；RH=本路Wiki→原SkillOpt→Memento2→VISTA。每条方法保留原有算法与子断点，外层只编排。四路从相同双席基线出发，轮内对手冻结，轮后换席。所有入口共享同一服务。模型不填写运输绑定、子任务身份或评价结果。

F6.2：方法适配器与实际消费者。每一子项通过自身现有产品入口；联合候选不得丢失已有Wiki/经验/检索策略/策略程序。整包冻结后独立矩阵比较，成功、持平、证据不足均有明确后继。新实验读取所选整包；回滚整个版本。旧online-registry与正式对局发布另显式接入，不能把研究候选直接当线上验收通过。

F6.3：正式Web/CLI、四路端到端、冷恢复。调用者只提交已注册任务句柄、路线和控制操作；服务端解析冻结材料/模型配置，不接收任意路径或API密钥。保存子结果后父级未推进可恢复；重复step不能重发已完成请求。原方法已通过的内部门不重跑，仅验证新交接、资产丢失、越权和新局实际消费。通过后才进入F7真实历史复盘。

## 状态与数据流

registered definition → start(campaign) → [prepare stage child → actual child.advance/run → persist result → compose whole candidate] → freeze → independent matrix → deterministic whole-version selection → next learner seat / complete。

子方法只获本route/seat的开发材料、自己当前资产及公开冻结对手资产，不获隐藏评价局面。子结果保存后以原child ID读取，失败不清次数、不换版本、不重新初始化。运行/暂停/等待不算完成。父级一次推进一个可恢复边界，调度并发以CAS和单进程in-flight合并保护；多进程需由宿主单worker拥有。

## 已发现必须修复的交接缺口

1. SkillOpt现候选编译只保留Skill，丢前一步Wiki和条件经验。联合组需要Host组合整包，保留未修改的资产和它们的来源；不要求模型复制。
2. Memento2已有训练闭环，但新产品分支只装载文本经验和VISTA程序，未装载冻结的检索策略。新增只读policy快照与真实Native状态特征适配，不在独立评价内更新Q/案例。
3. 现Web学习按钮是旧演示。统一服务须可被正式Web/CLI调用，不能把旧按钮当F6验收证据。

## 证据标准

每项记录实际输入身份、子组件引用、输出及后继；注入仅限模型/Provider，不能伪造规则结果。复用旧通过证据须明确标识为复用，不冒称新运行。污染历史仅供诊断；短窗口不证明整局胜率。四路完整准出仍0/4，直到F6整链完成；F7负责真实策略效果。


## 2026-11-11 清理时的工程断点

已实现统一持久编排、实际四方法适配器、整包组合、冻结Memento检索/训练、用户Key下的HTTP和CLI入口。独立证据：

|验收|结果与证据|
|---|---|
|Wiki子结果回交/组合保留|passed：build/ticket-23-slice-249-f6-wiki-handoff-v1/result.json|
|冻结检索→实际Planner/Action/Native→冷读|passed：build/ticket-23-slice-249-f6-frozen-memory-v1/result.json|
|实际训练→Native反馈→冻结→冷读|passed：build/ticket-23-slice-249-f6-training-product-v2/result.json；v1测试字段错误保留|
|认证入口→同编排→实际Wiki→安全Provider→Key撤销/冷读|passed：build/ticket-23-slice-249-f6-web-provider-v1/result.json；认证判定/外部回复注入，无真实模型|
|RW完整工程路线|result.status=passed，两项完整后继/冷读/回退通过；旧error字段仍残留首轮两Episode门的错误，原失败另存legacy-minimum-failure.json，不应把旧error当成新失败，也不抹除旧记录|
|RS|result.status=running；RMV/RH未启动，不算通过|

四路当前工程1/4；不是策略效果证明。所有本批学习工程0真实模型。正式Web浏览器呈现、CLI实际读取、原online-registry整包发布、跨进程调度所有权、真实来源/地图域与训练-保留集隔离验证仍待完成；没有注册正式生产学习定义，不能称可直接线上生产。跨地图聚合特征工程域不是空间推理/地图等价证明。F7尚未调用。

Daelaam缓存decide冷恢复余项已通过：build/systematic-repair-20261111/daelaam-cached-search-replay/cold-result.json。两局继续到R4初始化后审查R3，不重建原房。

本次用户优先要求深度清理；清理结果在build/systematic-repair-20261111/deep-cleanup/README.zh-CN.md。已过测试副本清理不影响上述当前F6断点；不得为补齐报告重跑已过门。


## F6 来源与所有权补项（2026-11-11）

- 原因：外层仅相信 discoveryGroups；VISTA 内层评价可能误用最终 held-out。两个 Host 各有进程内 Map，无法保证 Web/CLI 同任务互斥。
- 方案：Host 从当前路线两席实际训练配置提取来源/祖先组；Wiki 由注册配置绑定 episode hash 与来源；最终评价与所有训练/选择来源按祖先、原房目录、状态 hash/ref 交叉拒绝。VISTA 内层选择使用 development validation，最终 held-out 仅独立评估。来源域随请求传到 Native 入口，禁止仅凭标签接纳域外状态。
- 所有权：复用已存在 OS flock 租约，每个学习任务共享锁；advance/resume/rollback 统一持有，HTTP busy 不污染任务异常。进程/管道退出释放；保存子回执后冷恢复不重发。
- 影响：只作用新 F6 学习产品；原对局、原规则、已结束证据不修改。旧研究恢复仍按其已保存定义，不偷换输入。
- 验证：先复现污染输入被接纳；修后正常/污染/域外拒绝；两个正式 Host 竞争同一 SQLite，确认第二个不发 Provider，完成后冷恢复读取下一状态。零真实模型，不重跑已过 RW/RS。


## 整包注册边界

现有在线 Registry 只认识通用/种族/对抗 Skill，不应把复盘得到的 Wiki、经验、检索策略和 VISTA 程序拆散发布。F6 增加基于已保存 selection 的研究整包注册/读取：正式 Host 从已完成学习任务选择版本，Registry 从自己的持久 store 读取真实 selection 后注册完整 bundle。Web/CLI 后续实验取同一整包；禁止用短窗口研究选择静默替换在线 accepted Skill。真实对局自动晋升不属于工程通过，F7 完成效果评价后再作明确发布决定。正常整包、跨route/seat拒绝、live拒绝、冷读取原包为本项门。

网页实视发现旧 Ticket20 合成演示控制台仍叠在新控制台下方，并请求正式服务不存在的 /__ticket20/learning。正式入口已替换为新持久服务；旧实现改为显式 Legacy 开发导出，不隐藏其报错冒充接通。再次只检查改动后呈现，复用已过真实启动/暂停/Provider交接。
