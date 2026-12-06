# T27/S272：角色资料分块与已完成纠错的调度

2026-10-27，P2/P5施工记录；不是P6最终报告，也不是策略实验成功。

## 起点与准出要求

真实186已经沿产品纠错后继返回：保留r4，不重复虚假Plan修改，明确请求重设计实验。原A/B、B r23/event12227与正式对局仍暂停。下一工作应消费这份已保存的请求，经设计及独立前审确认一个能影响策略选择的实验；不能重买186或以目录压缩替代策略证明。

## 1. 实际角色请求仍注入完整能力清单

第186次实际编码输入612141字符；其中角色原始能力字段约140k字符。候选原因依次是全量能力注入、不同视图未去重、纠错历史回灌。本项只解决第一项：预算两个视图虽同来源但内容不完全相同，不作直接删除；没有宣称其余来源已消除。

`prepareRosterRoleCapabilityContextV1`在同一生产角色请求出口发布完整不可变能力原件，并交付所有操作/测量及单位、能力、可购升级的精确读取目录。保留各操作原始证明范围与排除项；执行参数、完整定义等通过原有证据读取取回。总体决策和设计角色共用该Module，Host仍用完整原始assignment做校验。Plan、策略选择、审核义务、历史回复均不重写。待重试或重验的旧请求不套用新视图。

具体失败门：`node scripts/verify-slice272-role-capability-partition-c12.mjs`。

- RED：`build/slice272-role-capability-partition-c12-ztkolG/result.json`。
- 唯一GREEN：`build/slice272-role-capability-partition-c12-VQQgNc/result.json`。
- 核对完整原值逐值相同、所有操作和各行指针可还原、两个角色共用、重复投影稳定、未知结构原样保留。0 Provider/Native/原工作流写。
- 同实际186编码612141→595624字符，减少16517（约2.7%）。相近内容仍在其他位置，不能据此宣称显著成本下降、策略无损或整个分块能力已通过。通过门不重跑；真实新设计另验。

## 2. 成功纠错后继被拒绝的父任务挡住

PID17203沿当前186准备新设计，在模型调用前以`PUBLIC_LATEST_DESIGN_HANDOFF_REQUIRED`退出，0新Provider。现有`resolveRosterComparisonDesignRequestV1`能验证186的请求/回复、当前Plan及审核绑定，但协调器先查看被拒绝的父任务183，看到父任务没有重设计请求就直接返回空队列。

修复复用已有有效作者请求解析器：当前合法重设计请求优先于旧父任务的修复停点，不另设一套凭状态或任务后缀猜测成功的流程。未完成后继、无当前请求、调用方未允许决策仍不派新设计。不改原件、计数、军表或Plan。

具体失败门：`node scripts/verify-slice272-repaired-design-dispatch-c12.mjs`。

- RED：`build/slice272-repaired-design-dispatch-c12-vOTM16/result.json`。
- 唯一GREEN：`build/slice272-repaired-design-dispatch-c12-sNOy9g/result.json`。
- 原186准确进入一次设计，不另买作者/审核；未完成后继与未授权调用不派工；0 Provider/Native/原工作流写。旧通过门不重跑。

## 真实接续与边界

PID19152在Provider前因`EEXIST`退出：PID17203派工失败前已保存`value-owner-design-186-continuation.json`，观察器恢复却再次排他写该文件。核对文件确为同186/同v22/同一设计前审额度。现只复用逐值相同的续行标记，不覆盖、不凭标记声称已经派工；不同内容仍报`CURRENT_DESIGN_CONTINUATION_CONFLICT`。这是观察器恢复缺陷，不是模型错误；两次停止均0新Provider。

PID20637从同`build/slice272-native-design-owner-c12-FgFdWQ`执行`--design-after-value-owner`，消费186，仅允许一个新设计及其前审，同时实际验证上述观察器恢复。无Native实验或对局权限。实际模型输入、公开回复和费用继续保存在原隔离目录；进程/结果见CURRENT_WORK的最新条目。不能因一次设计/审核结束而声称产生策略提升。

### 实际187–192终态：流程走通，审核语义误绿，未执行实验

PID20637已exit0，结果`result-192.json`。187读冻结能力，188返回坏JSON，189由既有纠错自动修好，190完成来源读取确认，191读审核材料，192返回18项supported。没有人工改写Provider回复；Plan仍r4，军表仍为历史能力试验输入870矿/115气，不是正式2000分产物。

真实187设计请求编码299517字符；同一请求仅还原原全量能力字段为355137，减少15.66%。这是确定性输入体积比较，不是第二次模型策略A/B，也不证明整体分块已完成。

**不能消费192的`preflight_accepted`启动Native。** q15/q17将“消耗Marauder的1CP，会失去本轮Stimpack或Medic Life Support/Medpack反应”作为机会成本。原引用14/16就在本请求可读范围：Marauder Stimpack为Movement主动，Concussive Shells为Assault反应；Medic Life Support为Any Phase反应，Medpack为Movement主动。q15把Medpack归为反应，且单张能力卡的费用并不能证明不同单位共享支付池或后阶段消耗会排除已过去时机的动作。已确认前一矛盾；支付池/跨时机互斥须另据实际规则和场景判断，不能凭名称推断。

当前问题是来源的语义被误读，而不是请求没送到、JSON未修好或资料未读取。既有逐条机制/机会成本提示仍被误通过，继续同样自由文本审核不足以解决。原设计和审核保留，不手改为拒绝回执；记录当前停点，不追加相同审核、不执行实验。尚未实施/验收通用规则前提的结构化绑定修复，不能把这个诊断写成已完成。

187–192新增572463 units；已知估USD0.045478140，188有99943 units但报价未定。累计16477371 units／已知估USD1.754136780＋188及此前未知费用；这是记录估算，非服务商账单，不重置旧账。

## 用户确认的决策价值要求

这是P1/P3/P4/P5共同准出要求，不是新增Ticket，也不是已经完成的代码验收。

1. **先有实际取舍，再有假设。** 写明当前可选A/B、它们影响哪条部署/路线/激活/资源/选表决策。只有规则效果而无选择用途，走事实查询，不包装成战略实验。
2. **假设必须可测、可反驳且范围明确。** 固定单位组合、几何、时机、资源、对手动作假设；声明改哪个因素、测哪个指标，以及该指标为什么足以回答这个局部取舍。实现者不得事后挑有利场景或固定待测结果。
3. **执行前声明结果如何影响选择。** 支持、反驳、有意义的无差别都要指向具体采纳或保留及理由。若所有可能结果既不改变选择，也不排除备选、澄清适用边界或解决当前决策不确定性，不执行这个实验。文字修改不算战略改变。
4. **审核同题、同判据。** 规则前提来自冻结来源/同Native，优先级和取舍由作者负责；执行后的审核不追加“证明整局最优”等新任务，也不把作者偏好当规则或实测事实。
5. **明确失败出口。** 不能预先保证每次执行都会证明哪方更优。工具错误要修；场景无效/缺测保留失败或未定，不能写成平局或成功Teach。对正常测得的结果，必须给出该范围内的比较结论和实际决策后果；“不支持新方案，因此有依据保留旧方案”也有价值。

本例真正待解的是“声明场景下，使用这次反应而非保留资源，是否值得改变当前条件行动选择”，不是再证明减速会改变Speed。要先修正当前费用与时机依据，不能用192误绿证明它已具备决策价值。现有合同已有部分上述字段，但真实语义未通过，仍不得记策略优化完成。

## 改动及完成度

源码：`roster-role-communication-v1.mjs`的精确能力目录；`roster-workflow-read-role-v1.mjs`的共用请求出口；`roster-hypothesis-cycle-v1.mjs`复用当前有效请求；观察器只复用相同续行标记；两个新脚本只复现上述具体错误。

T27 5/6、T23 33/36；相关余S272/S248/S249/S250共4片；工程11/12、正式Plan0/6、新局0/12均不增。六项能力的策略比较/完整Teach闭环仍未证明。

harnessLoopUsed=true；targetGames=StarCraft；promptPackRoutes=strategy_decision→comparison_design→independent_review；harnessToolsCalled=既有不可变资料发布/读取及产品设计调度；uiTraceEvidence=无；agentDecisionEvidence=原186及后续真实request/reply；memoryTraceEvidence=原条件实验保留，无真实战史写入；trainingTraceCandidates=无；rollbackOrDemotionRules=资料无法精确读取或模型用途偏移则不批准实验，保留原件与失败；userVisibleChecks=编码长度如实统计，设计有效性与传输验证分别汇报。
