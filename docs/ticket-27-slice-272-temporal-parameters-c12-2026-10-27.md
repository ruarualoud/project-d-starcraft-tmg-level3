# T27/S272 P2–P3：场景查询补参，而不是整单反复纠错

## 实际停点与归因

同产品 E7Jbhw，PID57576 自行 exit0，event2259 `unchanged_compiler_rejection`，未获得新到达见证。最后实际输入 `6de2235a…`、回复 `7db9113f…`；完整原件位于该 Run 的 `workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226/artifacts/`。

模型明确声称 `phaseFirstActorSideKey` 是被 `seatKey` 替换的旧字段，因此连续提交仍缺少前者的工作单。真实规则接口同时需要二者：seatKey 指查询单位所属方；phaseFirstActorSideKey 指原生允许选择时的条件性首次行动方。它们也不等于随机先手的胜者。

源错误只有 `{field:phaseFirstActorSideKey}`，没有缺失/枚举错误的区分；现有参数-only 接口只支持 initiativeOutcome，导致这次退回整单编辑。最后实际请求正文约224,968字节、53,434总units。初次定点修复进一步发现同一工作单还缺少 formationIntent；旧校验器逐个抛错，补一项后才暴露下一项。

## 源端修改

1. 同一时序校验器一次收集所有输入错误，仍在原编译器与执行入口验证；明确必填缺失、枚举值错误及各参数语义。
2. 共享参数接口接收缺少的行动方、队形搜索锚点（整数milli-inch）与候选数，不让模型重写 argumentsJson、绑定、作用域或整单。没有工程默认选择，不从旧自然语言理由偷偷补值。
3. 原工作单的单位、目标、父态、入口、范围、完成步骤等逐值保留。本次保留的是最新失败单已选的6928322d…父态，不声称恢复了更早79e514…原单或消除了此前重复初始化。
4. 旧无进展停点只有实际输入未收到新参数接口、同一作用域且无在途请求时，才通过既有产品恢复机制获得一次纠正机会；原回复/错误/费用/计数不清。新参数接口失败不能靠重启再次获得该机会。
5. 正常先手查询继续省略骰值，由现有精确概率分支计算；本轮没有新增随机抽样或改变正式对局掷骰。

## 单步注入证据（不是策略或到达证明）

命令：`node scripts/verify-slice272-temporal-choice-parameter-c12.mjs`。

| 证据目录 | 结果与范围 |
| --- | --- |
| `build/slice272-temporal-choice-parameter-c12-US1ecq` | RED：实际缺参诊断含糊、真实产品未用参数接口、停点无对应恢复 |
| `build/slice272-temporal-choice-parameter-c12-yV3smO` | 诊断与单次恢复通过；产品补行动方后暴露同单缺 formationIntent，未通过 |
| `build/slice272-temporal-choice-parameter-c12-TGW9NT` | 只补验未通过项；新增整数Schema范围超出项目接口上限，失败，属于本次实现错误 |
| `build/slice272-temporal-choice-parameter-c12-YPSAro` | 修正Schema范围后按standing授权追加一次，仅未过项通过：实际产品角色接收全部缺参、原编译器通过、原单非参数逐值相同；非法枚举、额外改seatKey和遗漏参数拒绝；另选player2确实保留，不用默认player1 |

已过的源诊断/恢复项及所有旧概率/Native门禁未重跑。最后产品输入正文13,290字节，约比旧输入减少94.1%；无实际模型调用，不据此推断真实策略无损或延迟。所有测试合计0Provider、0Native、0生产状态写，原workflow与付费回复字节不变。

修改文件：`pregame-single-unit-temporal-v1.mjs`、`roster-tool-parameter-command-v1.mjs`、`roster-workflow-read-role-v1.mjs`；新增上述具体故障复现脚本。没有修改原Plan/军表/断点，没有提交或删除文件。

## 正式产品后续

2026-10-27 10:29:24Z，同E7Jbhw普通产品续行，PID79970，句柄 `choiceParameterResume`，日志 `product-choice-parameters-c12-2026-10-27T10-29-24.455Z.log`。只续本新工作流，不恢复旧A/B/209/B r23或对局，不重建房间，不导入注入回复。先验证实际模型补参，再观察真实到达查询及作者采用；目前不能登记整项验收。

T27 5/6；T23 33/36；相关余4片；正式Plan 0/6、新局0/12。harnessLoopUsed=true；本项只涉及实验方法角色、源参数接口和产品恢复，未生成战史/训练真值。

### 10:34Z：真实模型已采用，但到达与策略价值仍未证明

产品实际请求 `a182faeea6272c63ef39a365c7bfe127d3fe125eee8bbd641db6333238c69fe8`，回复 `18283d4ef3327f9d554400b0c9e7f9eb35fe0fcf2d02a43a0ab6582bb359cf1b`，单次 `supply_parameters` 成功：9277输入＋235输出＝9512units，3815ms。当前补参合同1.1.0；编译结果 `42fcbde84597c39ee495309e3d5e4c96e888cef31022c0653dddec2307c5974d` 无 failedWorkOrders，事件2267实际派发原生查询，pending请求 `ba5d9521e098f799532594386531730f6009265e8a446d8c4f562e1d772448d1`。未导入测试回复。

模型选择 player1，并正确区分了单位所属方与条件先行动方；未提供骰值。但它说未收到目标点坐标，选择(0,0)作为明确的假设搜索锚点、8个队形候选。它没有伪称目标坐标事实；这个选择可能使有限搜索偏离目标，属于本轮方法质量待核项，不能拿无见证结果证明不可达。原旧步骤publicReason仍保留“替换旧字段”的错误历史说明，新模型publicReason已纠正；真实结构同时含两字段。不能把历史理由原样保留说成内容已全面校正。

10:33:59Z同PID79970句柄exit=null，event2267、原查询仍在执行，尚无新的Native到达回执。当前E7Jbhw累计187条唯一已返回请求、12,512,526units，冻结费率估USD2.822773248；其他Run及未知费用单独保留，不是服务商账单。不得据等待或旧日志重启/改参数。

### 10:49Z：参数选择所需地图数据已补交，真实隔离模型使用成功

原冻结inspect来源375（`581d082e…`）的`/receipt/board/missionMarkers`已明确给出mission-marker-1=(12,24)英寸。上游目录包含375，但参数投影只保留显式stateRef绑定来源505；原自动根上下文只读取phase/round/初始化，不读取地图几何。真实18283d4e因未收到目标坐标选择(0,0)，不是官方材料缺失。

修改：源参数缺少formationIntent时，复用既有根上下文普通读取器，只额外读取宽、高和missionMarkers，并保留其目录地址。标注这只是冻结ROOT地图参考，不替换已选后继、不证明后继几何或到达，不由Host选择锚点。无关完整地形不加入prompt，不从文本提取坐标补进命令。

具体门：`verify-slice272-parameter-geometry-source-c12.mjs`。

- `bE2iE3` RED：请求无marker几何；观察接口超时重置，但该次测试结果已真实落盘，没有重跑原命令。
- `gWmhPa`：新代码后测试仍未读；确认夹具错误地使用了没有validity/access投影的原始证据数组。生产调度器会提供这些字段，不能据此新增生产旁路。
- `3Sm8Jq` GREEN：改用调度器实际保存的完整inputRef；正常源读取了宽、高、任务点三项，原父态绑定不变，输入20,122字节，0Provider/Native/生产写。旧门未重跑。

一次真实Flash隔离检查（不是生产采用）：`build/slice272-parameter-input-live-c12-cK7nzj/`，同现有产品角色与Provider边界、正式证据读取器的内存工作流副本；从旧真实任务开始，不使用手填地图回执，不运行Native。实际reply.json选择player1，目标锚点12000/24000，maximumOptions32；公开理由准确引用12/24英寸，并区分有限搜索与到达证明。原编译器0失败；8609输入＋179输出=8788units，3957ms，冻费率估USD0.001819068，单独计账，不导入生产。这个证据只支持“所需事实被交付且影响真实参数选择”，不支持总体策略优越、搜索性能或完整Plan通过。

本增量涉及`roster-tool-parameter-command-v1.mjs`、`roster-workflow-read-context-v1.mjs`、`roster-workflow-read-role-v1.mjs`；新增具体故障验证，扩展已有隔离实测脚本的命名source-request与只读证据模式。

原PID79970已发送一次SIGTERM，日志确认`stop_requested / afterCurrentOperation:true`；当前原生查询未返回，event2267/pending ba5d9521不改。REPL超时后旧ChildProcess句柄丢失，另用Node定点`kill(pid,0)`于10:42Z确认79970仍存在；这不是发出杀进程信号。未重启、未杀掉查询、未清pending、未导入隔离结果。下次先核验PID与实际落盘，等当前只读查询完成后处理结果/停点，不能根据观察超时宣布进程死亡。
