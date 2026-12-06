# E47：D空间前提的主体与联合范围

T27/S272，P2/P3/P5。当前 D r23/e5630 保持停止，不消费新的真实作者额度。

## 已查明

当前Plan写四支Marine及两支Marauder集中到marker1/3；作者待答问题写“整队Marine同时守住1和3”，已执行工具则对同一个player1-marine-1分别查询两个marker。分支独立成功也不能证明联合成立，更不能把current_action工具用于未来两回合。原轮次最新回复明确保持necessary_fact却没有后继操作，停止是正确的，不能清未知放行。

当前proofContract可表达观察类型、时间和自然语言条件，却没有确定的单位集合、目标集合和独立/联合关系；能力匹配只看类型及时间。此处需要源合同升级，不能让每个角色重新解释“整队”。

## 实施合同

- 新作者查询的proofContract v2对到达/控点义务要求spatialScope：确切unitIds、markerIds，以及single_unit_single_target、independent_legs或joint_state。其它义务明确null。
- 能力登记声明这几个空间操作实际支持的集合关系。一个单单位单目标工具不能冒充多单位联合证明；独立多腿应明确拆分查询并保留父联合问题。全快照marker_control只证明同一快照控制，不证明未来到达。
- 生产者是已有策略作者，消费者是现有授权检查/调查角色；对象仍由模型选择，Host只核合同与登记工具的范围。unsupported直接回作者选方法/修改实际Plan前提/报告具体能力缺口，不执行工具、不把结果写为不可达。
- 旧付费v1请求按旧合同保存解释；新请求使用v2。所有问题、计数、旧观测和费用保留。C/D工程过门前不调用模型。

## 定点准入

使用原D同产品作者入口证明新参数送达；注入联合目标不能被单目标工具批准，单单位单目标可授权且原问题、主体和目标原样交给方法角色；时间不匹配仍拒绝；冷恢复不丢scope。不得重跑旧已过队形或完整Native实验。工程通过不等于真实D能选择合理范围或Plan已收敛。

## 实际工程结果

- `build/slice272-spatial-proof-scope-e47-8sHpzl/result.json`：原 D 同 Product 请求的具体 RED，旧合同没有空间主体/联合范围。
- `build/slice272-spatial-proof-scope-e47-AtNEtv/result.json`：修复后输入及范围门通过。联合要求不能由当前单单位工具批准；单单位单目标可授权；未来回合不能冒充 current_action；有界时序合同可用；冷恢复保持相同输入。
- `build/slice272-spatial-proof-scope-e47-9a7Xf7/`：注入一次作者请求，经真实 Product 调度保存结果、自动派方法角色并冷读取下一请求。末断言错查局部 necessaryQuestions，未把这个夹具失败当作产品通过，也未重放该作者。
- `build/slice272-spatial-proof-scope-e47-oWRR21/result.json`：只读取上述保存交接完成尾段验证。原父必要问题在 `parentObligations.necessaryQuestions` 中，`resolvedByLocalAnswer=false`；局部观察在 `necessaryQuestions` 中；作者选定的空间及时间范围与方法输入逐值一致。

全程0真实模型、0新Native、0原生产写入。注入的选择只用于证明参数传输，不证明实验设计优秀或真实D已收敛。上游父问题仍未解决；独立到达见证不能提升为联合控点结论。后续还需从原停止任务恢复验证，不能只凭新建工程工作项证明旧断点可续。
