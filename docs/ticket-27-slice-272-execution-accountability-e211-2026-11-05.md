# T27/S272：E211执行责任与恢复清单

## 最初责任核对（历史：后续修复见末节）

本项回应“为什么工程未完整打通便恢复模型调用”。责任在开发代理：已做局部和同产品单步，但准出依赖没有覆盖后续实际使用的工具，错把某条路径通过当成可恢复整个运行。不是用户缺少提醒，也不能归咎于模型。

本次仅核对原记录、代码和进程，收紧唯一implementation-standard，未改运行源码、未跑测试、未调用模型/Native、未清理/提交。规范更新不证明问题已修。P0–P6仍3/7，T27 5/6，T23 33/36；剩余Slice272/248/249/250，新局0/12。

## 这段时间实际完成什么

| 项目 | 已有证据与实际工作 | 不能推出的结论 |
|---|---|---|
| E205–E208 | 修读取/确认包装、旧回复基线、实际来源交付和暂停态复用；有同Product后继与冷恢复证据 | 其余工具可运行、完整Teach收敛 |
| E209 | 联合时序语义参数及部署入口交接，同Product5项；此前依赖表已记未迁移却提前续行，是执行遗漏 | 联合到达已证明、所有参数接口已迁移 |
| E210 | K3完整非JSON归completed_invalid；保存答恢复补continuation result；实际Adapter红绿、Product5项，原C/K3已接回 | K3与DS所有分支等价、当前军表/Plan准出 |
| D/DS真实测量 | Goliath/替代Marine两份测量已有原件，下一纯比较被拒 | 比较和战略采纳完成 |

E205记录的当时观察窗：K3 15份回复仅Plan31→32用途理由变化，DS17份回复仍在同一比较。它们不是截至现在的完整调用数，不以“修了许多项”替代实际策略增量。最近已观察草案仍C/DS26、C/K324、D/DS31、D/K332，四支readyForRelease均false。

## 为什么验证没挡住这些错误

- 覆盖范围取错：参数能编译、任务已入队，不保证执行前检查、结果消费和父级收尾用同一语义。夹具还多次误用旧字段/旧状态，额外消耗验证轮次；这是我的实现责任。
- 错误复用：Provider成功路径相似，被误当作异常恢复也相同；E210暴露K3完整无效回复走通用异常，且恢复命令缺调度必需resultRef。
- 校验语义混用：D/DS只读两个独立臂的已保存测量，却经过共享物理场景参与者交集校验。实验本就比较不同攻击者，交集里没有双方攻击者；此时让模型换参与者或重做测量都不解决根因。
- 准出卡写了下一工作，但未逐项附上该工作实际可达依赖的证明。规范此前已有要求，落实不足；本次收紧的是证据边界和恢复决定，不能再靠增加规范文件算进展。

## 当前确切停点

四个原句柄93532/93533/93534/93535均exitCode=0；e211-safe-drain.json是停止请求，实际退出见e211-accountability-status.json。日志早先running=true是工作流投影，不等于进程仍在跑。

- C/DS r26：joint-temporal-search回执d7967c3e…为search_interrupted，32状态/31动作、无失败、未穷尽。由安全停止中断，不证明不可达，也不是新增已证规则错误。旧结果保持；恢复方式先查产品支持，不能假称已算完或擅自重复完整搜索。
- C/K3 r24：E210原角色纠错已获得实际后继；component_choices:check:0等仍needs_model_choice。尚未准出。
- D/DS r31：方法6023a97a7e28f8b1，原结果77874d2a…；单步compare_observations尚未派发，ROSTER_COMPARISON_BINDING_INVALID / purpose_participant_configuration_mismatch。两份测量不重算。
- D/K3 r32：来源修订及部分复审已返回，source-batch:1仍needs_model_choice。来源修订不是新的军表或最终批准。

原B r23/event12227、A2/B2和新局均不动。

## 本次实际调用链及未过边界

| 边界 | 具体代码/证据 | 当前判定 |
|---|---|---|
| 保存提案确认→编译 | 原方法77874d2a…，submit_retained_work_orders；roster-workflow-laboratory-v1编译入口在643行调用resolveRosterComparisonBindingV1 | 已读原件；确认不需要模型重写内部参数 |
| 参与者合同 | roster-comparison-observation-v1 / controlledParticipants、participantDifferences、resolveRosterComparisonBindingV1 | shared取两臂交集，发生拒绝；未修 |
| 纯比较专用处理 | roster-workflow-laboratory-v1的compare_observations校验697行在上述拒绝之后 | 参数接口存在不足以证明能到执行器 |
| 运行/缓存检查 | 同实验室assertRosterBoundParticipantPurposeV2及比较来源读取；roster-measured-comparison-v1 | 要与编译端一起核对；尚无此次修复证据，不称已过 |
| 结果消费 | 同实验室比较结果/decisionTest处理→事实汇总/父级→决策者 | 必须验到实际消费者和冷恢复，仅入队不能收口 |

拟修范围：分开“在共同物理场景执行”和“比较两份原件”。每个原件仍须匹配各自授权臂、单位配置、指标及条件；不能简单移除检查、合并配置冲突、改阈值或让工程替作者选赢家。此为待实施方向，非已验收实现。

## 下一步与准出责任

1. 以保存的拒绝提案和两份真实测量，先复现同产品编译错误；核对比较编译、运行/缓存、来源与结果消费这一整段。
2. 一起修该段确定性工程责任。用同Product消费原件→实际算术结果→父级/决策输入→冷恢复补唯一受影响验证；保留已过证据、旧失败、费用和计数，不调用模型或重算Native测量凑通过。
3. 按现有实现规范，对将恢复的每支填写可达依赖证据；相关工程缺口闭合后才恢复有新语义价值的请求。C中断搜索与来源审核分别按自己的真实合同处理，不混为同一种重试。

验收依据是产品走通且原件/选择/待办不丢，不是规范写完、Schema通过或进程启动。最终策略优越性仍须独立证明。

## 本轮源码修复与真实产品证据

此前“尚未修复/四支停止”为初始核对状态，已由本节和CURRENT顶部替代。此次P2/P3/P5影响同一比较链，共6个运行模块：

| 模块 | 源修 |
|---|---|
| roster-comparison-observation-v1 | 纯compare_observations保留两臂各自配置；读取原件分别验证arm/原设计/参与者配置，物理shared检查不放宽 |
| roster-workflow-laboratory-v1 | 执行和复用结果前调用同一两臂来源检查；证明随实际结果保存 |
| roster-host-step-kind-v1 | 仅将唯一符合源参数Schema的旧JSON包装无损转parameters，补源定义的可选空占位；非空binding/双通道冲突仍拒绝 |
| roster-work-order-partition-v1 | 原纠错回复的两个空分组仅作占位；唯一shared纯算术保留全部原步骤、配置和选择，不制造物理实验 |
| roster-work-order-edit-command-v1 | 修正实际误导：纯保存结果比较不再提示必须拆成current/alternative物理工作 |
| roster-decision-envelope-v1 | 当前ready/needs_model_choice/needs_repair保存回复经同完整解码器验证后自动复用；不新增付费纠错、不清计数 |

原模型已明确选定2843/2833、攻击者、目标、指标和阈值，错误是工程检查及包装。未改其语义选择，也没有让模型重新设计场景来迎合检查。

### 验证结果

证据目录：build/slice272-observation-pair-e211-CrSJzz。

- red.json复现原比较提案的参与者误拦；red-wrapper.json复现当前保存纠错回复的旧包装拒绝。
- green.json最终4项通过：真实提案编译；真实物理共同场景仍拒绝跨臂参与者；原件检查及实际算术、错臂/改配置拒绝；原回复无损归位与冲突拒绝。首次夹具误把发布证据当成带value的封装，修夹具只续余项；第二次暴露旧提示造成的空分组问题，源修分组处理及提示后只补最后一项。旧失败保留。
- product.json最终4项通过、最后进程exit0：从原D停点副本经正式Journey自动排原付费回复→同Run消费→实际compare_observations一次→实际fact_summary请求含两值和差值→冷恢复。0真实Provider、0Native测量；原workflow字节/军表/Plan/旧账不变。
- 首次产品门前三项已过，最后我错误断言未派发请求冷恢复前后状态必须逐字相同。产品实际正确恢复ready并保存原中断；只改夹具、补最后余项，未重跑前三项/比较。此夹具问题不算产品修复。

保存结果：Goliath参考0.55859375、替代Marine0.09765625，alternative-current=-0.4609375。原声明阈值0.5，工具分类no_material_difference；原设计声明该分支偏向替代Marine，但工具strategyApproved=false，仍待作者评估/采纳。这不证明两者总体等价或策略优越。正式汇总请求consumer-request.json已实际交付结果；没有把注入输出当真实战略决定。

### 恢复依据

| 原运行 | 本次下一段及依据 |
|---|---|
| D/DS r31 | 本次4/4覆盖原保存纠错回复自动消费至真实比较/汇总输入/冷恢复；两个原Native测量不重算 |
| C/DS r26 | E209参数/实际后继工程证据复用；搜索已显式search_interrupted，按原有中断回交由方法角色决定下一步，不能称不可达或自动扩大预算 |
| C/K3 r24 | E210完整无效回复分类、当前角色恢复证据复用；现有同角色纠错/读取，未审批Plan |
| D/K3 r32 | 既有来源修订/复审读取，未改比较语义或给原Plan批准；无新相关工程拒绝 |

四支在原目录同版启动，C/DS45404、C/K345405、D/K345406、D/DS45407。build/e211-live-current.json记录准确参数及6源码hash；各e211-live.log记录实际后继。启动不计收敛；原B r23/event12227、A2/B2、新局不动。正式P3/7、T275/6、T2333/36，余272/248/249/250，新局0/12。未提交/安装/清理。
