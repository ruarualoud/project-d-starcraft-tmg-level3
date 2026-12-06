# E225：作者选定候选与调查工具参数对齐

Ticket27/Slice272，P1/P2/P3/P5。原B/K3/对局不动。正式P0–P6 3/7、T27 5/6、T23 33/36，剩余272/248/249/250，新对局0/12。

## 当前结果

C/DS r27、D/DS r31、A2 r3均ready_for_release。A2固定2000矿/120气/9单位/29模型/11Supply，69模型调用、5,039,217 units，Provider累计563.086秒。此为生成闭环，不证明胜率或未测路线。结果在build/slice272-ab2-stability-e222-hsvF1s/A2-result.json。

B2仍r4/1800矿/115气/6单位/32模型/10Supply。HTTP200后响应体ECONNRESET的旧费用未知，现有产品受控恢复一次成功；随后所有权编译拒绝触发重复停止保护，PID96337已退出。未重建工作流、未清计数。

## 根因和职责

实际参数带全空candidateEdits及四个技术搜索参数。调查工具公开通用Schema允许candidateEdits，而作者绑定编译器拒绝任何同名字段；方法角色又被送入作者“YOU own”指令。不是模型暗中换表。

作者负责候选基线、单位/卡牌修改；方法角色只选有界搜索参数；Host绑定作者选择；Native产出合法候选和数值。新共享角色投影从同一技术参数Schema生成输入，移除当前方法说明中的候选修改入口；全空旧修改被视为无操作，保留作者真实修改；任何非空覆盖、陌生字段、候选绑定仍拒绝。旧请求/回复原字节和失败保留。

改动：roster-builder-inquiry-v1.mjs、roster-workflow-fact-inquiry-v1.mjs、roster-workflow-read-role-v1.mjs。初次/编辑/队列冷恢复均走共享角色执行器；已发请求不改写。保存旧答恢复复用现有unissued_method_compiler_contract通道，不新增重试旁路。

## 来源审核观察

295号旧候选有两张Factory，367号当前查询及当前r4实际有一张Factory。两者hash不同并不意味着当前查询未含Factory。原查询已返回五个合法分支、最高1990且无下一页，是有限邻域没有满分分支，不是全局无法2000。原审误认为b7ea是pre-Factory；不能据它自动再选另一军表。后续真实事实审应读取实际候选，旧不正确结论不作规则事实。

## 验证

证据目录build/slice272-builder-author-bound-e225-HkbSHM。真实原答RED已复现；局部4类边界GREEN一次通过。产品单步14694进行中：保存原答→完整编译→作者绑定查询→实际后继请求→冷恢复，0真实Provider，不改原B2，不改Army/Plan，不做战斗。结果以product.json为准。

## 产品与真实续行

产品14694 exit0，2/2通过。保存原答自动消费，查询精确绑定当前r4，复用原已完成Builder回执（newObservation=false），原作者选择/草案/费用均保持，实际下一角色fact_summary，冷恢复一致。实际查询包含一张Factory。B2 plain resume PID15980，日志build/slice272-ab2-stability-e222-hsvF1s/B2-e225-live.log。只读观察新的事实复核与作者决策；C/D/A2不重跑。

## 最终停点

B2越过E225后完成新Armory审计（合法但仍1800矿），随后三次作者retain均不给完成必需目标的后继，15980已退出。实际请求已有明确预算/作者责任，不能认定是缺少事实。详docs/ticket-27-slice-272-ab2-stability-result-2026-11-06.md；A2/C/D已ready，B2稳定性未通过，不追加第四轮。
