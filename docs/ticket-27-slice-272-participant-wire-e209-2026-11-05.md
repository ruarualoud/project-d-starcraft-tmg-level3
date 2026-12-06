# T27/S272 E209：可选配置字段与实际时序入口

归属P1/P3/P5。记录2026-11-05用户要求核对开发责任后的实际处理。不是新Slice，不增加正式完成率。

## 责任与当前结论

E205–E208的局部/产品证据真实存在，但范围不等于全部后续方法。此前恢复四支时，没有把参数迁移清单与即将使用的操作相对照。清单已把bounded_joint_temporal标为not_migrated；它仍要求模型在旧接口写方法参数。不能把这类已知边界遗漏归因于模型能力，也不能把格式修复称为完整方法可执行。

当前四支生产12579/12580/12581/19350均已通过真实句柄确认exit0。原B r23/event12227、原C/D军表/Plan/费用未改；A2/B2、新对局未启。本轮只有隔离工程验证，0真实Provider、0Native执行。

## 真实失败与源修

原C/DS r26方法对三支Marine执行有限联合到达，最多第二回合。Native单位合同允许省略compositionProfileId，Provider严格Schema却要求显式null；方法已给单位和compositionKind。不能据此猜一个profile或要求模型重复整段方法。

六个运行源的现有改动：
- roster-participant-wire-v1：从Native单位Schema导出可选字段的null占位，不覆盖实际选择。
- roster-workflow-semantic-repair-v1：所有包装解析前调用同一投影。
- roster-decision-envelope-v1：共用已保存准确原答的结构修复资格；不增加纠错额度。
- roster-decision-workflow-v1、roster-decision-product-journey-v1：正式外层与恢复命令共用该资格函数。
- roster-participant-configuration-v1：bounded_unit_temporal和bounded_joint_temporal加入既有参与配置检查的操作注册。

## 初次验证入口表（历史，联合时序结果见末节）

| 责任 | 具体实现 | 当前证据 |
|---|---|---|
| Native可选语义→Provider占位 | projectRosterParticipantOptionalFieldsV1 / ARMY_BUILDER_CANDIDATE_INPUT_CONTRACT_V1 | 两份真实原答，选择完全不变；局部6项过 |
| 首次/包装/旧基线 | projectRosterStrategyRepairOutputV1边界先投影 | 共用入口源码及上述真实回复证据；不外推其他未迁移参数 |
| 保存答自动重验 | Journey及workflow共用projectRosterCommandEnvelopeRecoveryV1 | 正式Journey原答入队过，旧calls和计数不变 |
| 实验参与配置 | needsRosterParticipantConfigurationV1→laboratory执行前checkRosterParticipantConfigurationV1 | 单/联合操作注册差异2项过；未声称实际时序实验已执行 |
| 方法到实际后继 | 同Product消费保存原答 | 格式已通过；下游明确拒绝缺失部署入口，未派发Native |
| 冷恢复/下一角色实际请求 | 尚未完成 | 不以已有局部绿灯代替 |

## 初次产品单步结果（失败原件保留）

证据目录：../build/slice272-participant-wire-e209-zjyKd8/。

- green.json：6项通过；preflight-green.json：2种时序操作已接既有检查。均没有重跑旧门。
- product.json：只通过outer-product-revalidates-original-method，后续失败；0注入新回复、0真实Provider、0Native。消费结果先存product/consumption.json，再断言，成功前缀保留。
- 真正失败是PREGAME_JOINT_TEMPORAL_INPUT_INVALID，字段actionSchedule/0/entrySegmentId。三条deploy均缺入口选择。工具在执行前拒绝，不能算到达不可行或该方法已执行。
- 原prompt已明确deploy需要entrySegmentId；但该操作尚无专门参数Schema，只靠旧文字/JSON接口。模型漏选是真实语义缺口，Host不能替选；旧接口未迁移是工程已知缺口。两者需分别处理。
- 本次脚本把“格式修复后必定生成工具”当预期过强，完整产品门因此未过。不得删除failedWorkOrders或填一个入口来凑通过。

## 初次失败后的实施清单（完成情况见末节）

1. 以时序工具现有验证器为唯一来源补齐结构化语义参数，包括deploy的入口选择；首次、编辑、读取确认、保存答恢复共用。注册及描述与执行器一致，范围不扩为全场模拟。
2. 使用本次已保存消费边界检查：缺选择回到负责角色，实际请求带当前部署来源/可选项；选择仍由模型做。完成后继与冷恢复，原calls/费用保留。只续未过项，不重放本次自动入队或已有局部门。
3. 所有该下一调用依赖的已知High及缺失接线通过后才恢复模型。合理策略选择不由工程审批；这一工程门不证明最终Plan收敛。

当前正式P0–P6 3/7、T27 5/6、T23 33/36，剩余Slice272/248/249/250，新对局0/12。

## 联合时序接口与实际交接完成（后继推进）

六个运行源修改：pregame-temporal-formation-intent-v1、pregame-joint-temporal-v1、roster-semantic-parameters-v1、roster-tool-parameter-command-v1、roster-experiment-operation-command-v1、roster-work-order-edit-command-v1。首次合同1.14.0、编辑3.12.0、局部参数1.2.0；旧付费请求仍按其保存版本。

- jointTemporalParameterSchemaV1与执行校验同源；模型选择参与者/目标/顺序/入口/队形意图，Host生成内部标签、序列化及来源绑定。部署分支必填entrySegmentId；能力分支保持实际能力选择。新接口队形目标统一列表，单项目标使用一项列表，旧Native对象别名仍保留。
- jointTemporalEntryParameterContractsV1由真实校验器一次识别三个缺失入口；正式局部命令仅暴露deploymentEntry1/2/3，Host按保存路径填回，军表/Plan/其余九步安排不变。源资料未知时保留read/catalogue/return_to_owner，不猜入口。
- temporal-interface/red.json复现原接口缺失；green.json最终5项通过。一次源码Schema使用了注册器不支持的object/array联合形式，已改为源定义的标准目标列表；失败保留，已过识别检查不重跑。
- temporal-interface/product.json最终5项通过、两段执行仅续余项：首次实际接口Schema→保存编译失败的正式三字段请求→冷恢复→明确选择消费到真实工具参数→工具后继冷恢复。1离线回复注入，0真实Provider、0时序Native；当前地图deploymentGeometry只读结果在current-product-deployment.json。注入使用该地图实际red-entry-1，仅证明工程，不代表模型决策、可达性、策略优越或原C已完成。原C逐字节不变。
- 原先product.json的失败保留。它捕获的方法缺入口，不被删除或改成成功；新证据证明该问题现在能按正确职责修订。源码清单从21→22个源参数接口，尚余7未迁移，不称全工具完成。

恢复前另发现C/K3准确停点：final-review:r24:component_choices:check:0，request d2b2f2193894a5b5b6939cc785c7761800b906b043d4e25c1f7f1649e61cb89c，Kimi会话dda585ee-711d-4e73-bcde-f9ca6c3a9e29，对应kimi-call-JAHiLb。服务已end_turn/completed，298字公开纯文本，没有可提取的JSON；usage 71591输入/797输出。Adapter的JSON.parse抛错后，工作流却保留provider_entered并记dispatchOutcome=unknown。不能用另一调用LCPDNb的成功JSON解释这个停点。

下一先修“完成但非JSON”的Adapter输出与产品纠错分类：保留原公开回复/费用，作为已完成但格式无效交回原审核角色，不能冒充网络未知或重发原请求；先同产品工程验证。四支继续停止，未发真实请求。P0–P6/Ticket/对局完成数不增。

## 执行责任复核与当前恢复决定

前次恢复模型时，验收只覆盖了已修路径，没有覆盖随后会调用的未迁移联合时序接口；K3 的失败分类也被当作与 DS 等价而未证明。这是开发代理选择验收范围和恢复时机的遗漏。Schema、夹具及适配器错误由开发代理负责，不归为模型能力不足，不要求用户逐步提醒。

| 实际责任端 | 证据与当前结论 | 下一步 |
|---|---|---|
| C/DS 联合时序语义参数→编译→工具后继 | temporal-interface/product.json 5 项通过；仅离线选择，尚无真实时序结果 | 工程交接已证；不重跑成功前缀 |
| K3 完整响应→工作流分类 | kimi-code-shadow-deliberation-v1.mjs 中 JSON.parse 直接抛错；catch 没有 failedOutputRecord，因而共享边界拿不到完成的错误回复 | 尚未修复；接既有失败输出协议，保持原响应和用量 |
| 既有共享恢复→原职责纠错 | roster-workflow-provider-boundary-v1.mjs 的 rosterWorkflowCompletedOutputFailureV1 / invoke 已支持 completed_invalid；read-role 的 projectCompletedSyntaxReply 已消费该类型 | 复用既有能力；必须另证 K3 实际进入该路径，不能用 DS 证据代替 |
| 真实原停点→消费→后继→冷恢复 | K3 仍为 provider_entered / unknown，与已完成终态矛盾 | 当前未过；只沿保存回复验证，不重发原请求、不手改原断点 |

恢复决定：四条分支保持停止。12579/12580/12581/19350 进程句柄均 exitCode=0。本次只有代码阅读与规范/记录修订，0 测试、0 新模型调用、0 Native 执行、军表与 Plan 不变。现有标准新增 Provider 适配覆盖责任；没有增加产品审核角色、重试额度或另造一套恢复机制。尚余参数迁移数量不是当前恢复资格，是否可调用由实际相关依赖及其产品证据决定。
