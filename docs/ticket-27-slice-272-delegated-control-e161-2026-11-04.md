# E161：本地实验子任务的控制字段归工程

所属T27/S272的P2/P3/P5。用户已要求继续E160后续项。本项不改变比较设计、规则、策略标准或模型选择的查询参数。

## 已知失败与设计

E158第6/7次方法回复把父实验的`effect_endpoint/current-ranged-activation`带入静态队形准备。现有编译器能从`pending_operation_choice_contract.delegatedComparison`和实际steps推导正确的`prerequisite/[]`，但模型接口仍要求复制实验范围和绑定，导致重复填写出错。

| 边界 | Producer | Consumer | 新行为 |
|---|---|---|---|
| 当前委派 | 已保存工作流及原生失败交接 | 操作请求构造器 | 读取原目标、比较身份、参与者和固定范围；不从模型解释推断 |
| 方法选择 | 模型 | 命令mapper | 模型选择steps、参数、依赖、停止条件；本地委派的固定experimentScope不再是输出字段 |
| 方法装配 | Host mapper | 原有编译器 | 继承原scope，comparisonBinding=null，沿已有resolver从父绑定和实际操作推导；不新增第二套阶段算法 |
| 保留方案修复 | 模型明确resubmit/patch/confirm | 同一mapper/compiler | resubmit只提交保留的未执行方法，不强迫虚构一次参数修改；读取仍不代表提交 |
| 结果交接 | 原有编译器/Native | 原父级工作流 | 身份派生不等于实验成功、观察覆盖或策略批准，真实错误仍按原类型返回 |

仅对具有完整当前委派及原范围的新请求启用。根级比较方法仍由设计者选择两臂与测量；旧请求/原始回复按旧版本解释，不重写原件。参数、参与者合法性、来源、预备/终点操作校验仍由同一编译器负责。

## 定点准出

先使用E158实际请求复现“本地子任务还要模型填固定scope”。修复后检查：

1. 新本地方法接口无固定scope填写项，显式塞回该字段被拒绝；无委派的根级方法保持原权限。
2. 同一原编译器仍把静态队形派生为prerequisite；同操作的观察候选仅继承候选身份，不授予结果；原格式的跨臂/跨指标错误不被放宽。
3. 同产品从真实保存点注入新格式方法，正确装配并排入原父级；不执行Native或真实Provider。
4. 同产品原编译失败的局部修复支持resubmit，保留其参数，通过原编译器。
5. 冷恢复队列/草案/事件不变；原D、E158源点和旧费用不动。

工程门过后，继续原隔离DS/K3对照的相应保存点。不得以本项工程通过声称D已完成或策略更优。若新规则拒绝暴露另一错误，单独记明，不能伪造成功。

## 实际施工与失败保留

生产只改三个文件：新增`roster-delegated-method-control-v1.mjs`集中读取已保存委派；`roster-experiment-operation-command-v1.mjs`的新本地请求不再含experimentScope输出项；`roster-work-order-edit-command-v1.mjs`收回固定绑定修改项，允许明确resubmit，patch/confirm继续沿原编译器。原编译器、规则器、地图和策略评价标准未改。

RED：`build/slice272-delegated-control-e161-R5WdfK/result.json`，真实请求复现仍要求模型填写固定scope。

工程运行：`build/slice272-delegated-control-e161-GqQhpI/result.json`，**最终5/5通过**，共4次离线注入、0真实Provider、0Native。过程如下：

- 原始模型回复还缺查询父场景。首次正常路径断言预期过强；编译器正确返回`ROSTER_COMPARISON_SCENE_SOURCE_REQUIRED`，没有执行Native。保留`prior-missing-state-fixture.json`，没有替真实模型补参数。
- 正常输入夹具显式选择原请求已送达的Native `stateRef`，只用于离线注入；工程不得把这一选择变成生产默认。新方法编译及冷恢复通过。
- 编辑器输入经过正常来源补读后停在`evidence_reads_pending_recheck`。首次夹具错误地预期直接完成，保留`prior-source-confirmation-assertion.json`。只从该保存边界做一次confirm与冷恢复，已过三项不重跑。
- 所有注入与原始付费回复分开记录，0真实Provider/0Native；不把新字段所有权当作场景合法或实验成功。

5项实际记录为：固定字段退出模型输出及根级/旧格式边界；新方法同产品编译；新方法冷恢复；失败方法读取后确认/编译；该路径冷恢复。原D和E158来源工作流字节未变。旧失败保留，已过3项未在最后补验重跑。

## 真实续行

工程通过后，两份原E158隔离工作流共用同版源码继续：DeepSeek 41160，仅当前`current-scene:input-repair`；Kimi Code 41161，仅当前内层JSON编码修复。只预排各一次advance，后续依据实际返回继续，不恢复原D/B或启动对局。导航`build/e161-live-current.json`及E158各自`report.json`。manifest保存E160/E161源码变化、旧哈希和工程证据；不清旧账、计数或未知费用。

`harnessLoopUsed=true`；目标StarCraft；角色experiment_planner/局部方法修复；工程门只调用同Product编排与原编译器，无Native事实产出。无新对局记忆或训练真值；若实际调用出现新的身份/权限丢失，停止该路径，不以模型输出文字补回执。真实测量与策略比较仍待后续验收。

## K3状态纠正

E158 `kimi/turn-3-result.json`实际为0个成功workOrder、1个`ROSTER_WORKFLOW_TOOL_ARGUMENT_JSON_INVALID`：内层`argumentsJson`给了对象，应该使用`queryArguments`对象或旧格式JSON字符串。角色状态`evidence_ready`只表示已产出该角色回执，**不代表方法编译成功**。此前E160文档“确认完成方法编译”的表述不准确，以此处原件核对为准。下一步继续同一局部参数修复；旧超时费用未知记录保留。

## 真实续行结果与下一边界

K3第5步明确得到1个编译成功工作单、0失败；第6步Native摆放返回有界搜索未命中，第7步提交联合求解方法并补读来源，尚无火力测量。DS第8步已无固定绑定错误，但漏场景；第9–11步在公开理由选保存分支，实际绑定仍给0/空前步，最终NOT_PRIOR_STEP。停止这条三次纠错链，原始回复不改。两路控制器均已关闭。下一[E162](ticket-27-slice-272-saved-scene-selection-e162-2026-11-04.md)用真实场景选择句柄避免复制控制身份；不以evidence_ready误称编译/测量成功。
