# T27/S272：评价校准、Teach 问题分流与时序工具来源交接

2026-10-27；P1/P2/P3/P5，能力证明4仍未完成。本记录不是P6最终报告。

## 结论与实际停点

**最新状态见第十节**：原查询已返回，PID89825已安全停止；缺前提交接定点门通过，但真实新版本消费与策略比较尚未通过。下方各节旧PID/在途信息保留为历史。

新产品 E7Jbhw 已真实联合提交至 r3：合法2000矿/115气、8单位34模型、10 Supply、29升级。原件：`c42b8d866c6b444230fe94fd41ed83697e043a3fb86880346f674a1321d9e563`，审计由其 `builderVerdictRef` 指向。accepted=false；部署段仍有旧7单位内容，不能当最终Plan。

PID76915已终止；产品边界 `build/slice272-product-generation-v645-E7Jbhw/boundary-1793078230053.json` 明确为 `ROSTER_DECISION_RECONCILIATION_REQUIRED`。不是网络等待：Marine仍在预备队，时序查询却选 `current_snapshot`，得到 `unit_not_on_table`。纠错方法随后重复同一inspect，触发 `repeated_inspection_only_batch`。没有到达见证，不是一次真实对局。

原A/B/209/B r23/event12227及对局继续暂停。T27 5/6、T23 33/36、相关余S272/S248/S249/S250四片、正式Plan0/6、新局0/12不变。

## 一、评价prompt尝试：有真实反例，未推广

候选 `packages/roster-strategist/roster-strategy-evaluation-rubric-v1.mjs` v1.1.0 **未接入生产角色执行器**。它约束来源蕴含、数量口径、条件比较、机会成本和有效决策，不规定战术权重。

同一个已保存r1 Teach请求进行两次隔离真实Flash校准，原workflow/Native均未修改：

| 证据目录（build下） | 实际观察 | 结论 |
|---|---|---|
| `slice272-teach-evaluator-calibration-c12-ofES4O` | 不再混淆“领先10分”和“达到10分”，但将未声明累计口径的4/10/18损失窗口直接相加 | 不通过 |
| `slice272-teach-evaluator-calibration-c12-hGN96J` | 不再作该加法，仍将Raptor的large编制称为载具类别 | 不通过 |

各目录保留request/reply/result及公开Provider输入；校准不是全局策略证明。两次分别40,465/39,915 units，20,387/15,265ms，估USD0.001648476/0.001226760。服务商账单为准。

## 二、实际修复：Teach 不再将作者偏好全部当缺失事实

发现普通Teach合同只有 `requiredData:string[]`，而作者/终审已有类型问题合同。正确分类的回复会被工程拒绝，目标窗口、风险偏好无法送回正确责任人。

`roster-workflow-read-role-v1.mjs` 普通Teach及synthesis合同升2.0，复用已有dataQuestions；真实事实、作者决策、未来条件、可选比较分开。比较实验设计保留原合同；旧付费回复按原请求校验，不改写旧材料。

具体bug RED：`build/slice272-teach-question-lanes-c12-xbHhRf/result.json`，要求requiredData、拒绝dataQuestions。

唯一GREEN：`build/slice272-teach-question-lanes-c12-KCIgY4/result.json`，实际角色执行器接受分类并分别送requiredData/requiredDecisions/conditions；0Provider、0Native、0生产写。该次分类是注入值，不冒充真实模型。

随后真实Flash经同角色执行器：`build/slice272-teach-question-lanes-live-c12-wn93uA/`。模型将计分目标窗口、损失容忍度、对手假设范围交author_decision，将路线/单位能力交necessary_fact；无格式纠错。36,991 units、19,428ms、估USD0.006466986。

仍有语义边界：模型将“属于军表”和“尚未进场”作不充分的对立；一些替代建议可能只是删数字/弱化论证。故只证明分类可用，不宣布评价器正确或策略更优。该调用不修订原r3，也未发布Plan。

## 三、P2/P3/P5本次来源交接修复

### 实际故障链

1. 已保存Native inspect `53105d35817bb8b9305a46ea6860d681910ab703eccc4406ccbc6c13b5f34dd2`：round1/movement，Marine off-table；当时只有先手选择，无deploy domain。
2. 查询 `current_snapshot` 被正确拒绝；模型此前还误用静态摆放的xInches/yInches字段，时序工具实际要求xMilliInches/yMilliInches。
3. 纠错结果 `e1b163e24a5900642b884bf9e4eab469f76462e6c96c00dd2a676e66cfa888fc` 错把空terrain accessPoints等同没有入场边界，再发相同inspect。
4. `map_deployment` 工具早已提供冻结 `officialDeploymentGeometryBinding`，但时序工具的起点说明没有指向它。重看同状态不能补出新菜单。

### 修改

- `pregame-single-unit-temporal-v1.mjs` v1.3.0：输入说明明确off-table/current_snapshot差别；reserveEntrySource指向现有map_deployment；注明accessPoints不是部署边；完整声明千分之一英寸字段，返回精确坐标错误。合法性/搜索/策略排序算法不改，不自动转换错误单位。
- `pregame-query-repair-contract-v1.mjs`：新纠错请求按源端合同刷新说明，保留原失败请求、参数、原因和原件；旧概率纠错逻辑仍复用。
- `roster-workflow-read-role-v1.mjs`：实际普通角色入口采用共同刷新函数；不修改已发或待返回的请求。
- `run-slice272-product-generation-v645.mjs`：允许为已有no-progress回交命令显式记录本次engineeringChangeId/reason；权限、绑定及一次性回交规则不变。

### 本次唯一门禁

`node scripts/verify-slice272-temporal-start-repair-c12.mjs`

- RED `build/slice272-temporal-start-repair-c12-EfWqIb/result.json`：真实off-table错误复现，缺少map_deployment来源。
- GREEN `build/slice272-temporal-start-repair-c12-fbsQMW/result.json`：真实工具错误附新合同；冷纠错输入更新但原件不变；错误坐标精确拒绝；实际角色请求收到新合同。
- 0Provider、0新Native动作、0原workflow写；使用保存的真实Native inspect。证明交接，不证明模型会选正确入口或产生到达见证。已过门不重跑。

## 四、同产品续行与后续验收

2026-10-27T05:39:02.544Z 启动PID11319，原E7Jbhw，同HTTP产品入口，`--handoff-no-progress` 精确绑定上述失败summary及原作者结果；engineeringChangeId=`c12-temporal-start-source-navigation-v1`。不重新生成空表，不重演成功Native前缀，不清调用/费用/停止历史。

启动时138条已返回调用。续行前本Run7,633,995 units/估USD0.974902638；前期合计已知USD3.091719618，加三次上述隔离调用USD0.009342222，已知合计USD3.101061840＋原未知费用。本次续行新增另记；估价不是账单。

必须观察：模型是否读取真实入场边界→明确选择正确起点→原工具实际给出条件见证或诚实的有界未命中→作者进行有依据的取舍。仅更换说明或停止空转不是六项能力完整验收。

## 五、实际来源绑定修复与后继（06:02Z核对）

PID11319已exit0；实际作者不再重复inspect，选择map_deployment后执行时序工具。随后发现编译阶段在来源绑定之前拒绝空entrySegmentId，又把所有非state绑定当作动态搜索范围拒绝。来源说明还没有明确map_deployment使用arguments={}、没有method参数。旧请求和旧失败保留，未手改模型回复。

- `pregame-single-unit-temporal-v1.mjs`现为1.4.0：明确工具参数和真实receipt路径；只允许编译阶段延后显式绑定的`/start/entrySegmentId`值验证，保留reserve_entry类型要求。运行阶段仍严格验证实际值，不替模型选入口。
- `roster-workflow-laboratory-v1.mjs`同编译入口只增加该入口身份绑定；单位、目标、回合和搜索范围不得动态扩大，普通依赖解析器交付原值。
- 具体RED：`build/slice272-temporal-entry-binding-c12-T8miFp/result.json`，实际付费工作单在绑定前遭拒。
- `iisx7M/result.json`已通过真实工作单编译、无绑定空值和动态搜索范围拒绝；后续夹具缺labDescriptor失败。仅执行未过部分的u00Pon又暴露夹具缺store.put；两处均如实保留。
- 按用户明确修复后一次追加约定，`8BnnUs/result.json`两项执行检查通过：真实执行器先绑定再严格校验，来源缺失不得到达Native。已通过部分未重跑；全部0Provider、0Native动作、0原workflow写。注入入口明确标记，未混作真实游戏证据。

PID11319结束前，模型自行提交的`046781bb…`已改成仅map_deployment的准备工作单，completionStepId为空。PID21251于05:50:01.636Z通过同HTTP产品`--resume`继续该有效前缀；不重启空表、不清计数、不重演初始化。

真实来源回执`d39825b5…`返回player1的`red-entry-1`，顶边0–54英寸，影响区y=30–36；其layoutMaterialization明确当前有冻结地形及5个任务标记，旧setupSequence标签不是当前执行状态。模型总结`132ff425…`读取该结果；后继方法`3479a031…`显式选择marine-1、mission-marker-1、throughRound=2、maximumStates=400、maximumUnitActionsPerPath=6、player1先手及对手仅合法pass/阶段选择的条件，使用实际入口和milli-inch坐标。

06:02Z进程句柄exitCode=null；事件1867已派发上述bounded_unit_temporal，尚无返回。这里证明正确来源已被真实消费，不证明到达成功。方法的“若没找到就改为支援集结”仍必须结合有限搜索不证明不可达的边界审查，不能把无见证自动当原方案被反驳。原A/B/209/B r23及对局保持暂停。

## 六、第三次评价校准：停止候选，不推广

候选评价规则1.2.0增加通用字段语义：compositionKind只表示选定编制，recordKey只是记录身份，onTable不是军表归属，缺类型属性不能推断存在或不存在；要求明确区分来源事实与策略推论。不加战术权重、不修改原请求证据或输出Schema。

一次真实Flash同材料校准：`build/slice272-teach-evaluator-calibration-c12-GhVJYy/`，40,448 units、17,448ms、估USD0.001416060。原件不变，0Native、0生产修改。公开逐项评估见该目录`semantic-assessment.json`（Codex来源核对，不冒充Provider回执）。

结果仍不通过：把4/10/18未指定口径的损失窗口相加，又断言累计口径也超过25；反例为累计最大18且4≤10≤18≤25。还从未交付正式类型属性的参与者摘要推断“对手无载具”。先前“large即载具”的具体说法不再出现，但换成相反断言并不是来源理解修好。计分领先阈值、合法预算候选与未作战略排序的边界保留。

同一校准循环三次已停，不自动追加第四次，不将候选接入生产。下一须改进来源支撑和可验证比较方式，而非继续叠同类自由文本指令；当前不能声称评价器可靠、策略改善或P4/P6通过。

截至上述150个唯一已返回产品调用，本Run8,640,561 units、估USD1.112689314。相对138调用新增12次/1,006,566 units/估USD0.137786676；这些新调用在同一冻结off-peak费率窗口，价格按实际usage估算。包含既有前史与四次隔离调用的已知估计合计USD3.240264576，旧未知费用另存，服务商账单为准。该数字不是项目全部历史花费；后续新增另记。T27 5/6、T23 33/36、余4片、正式0/6、新局0/12均未增加。

## 七、后续终态核对：不是仍在途，也未完成内存修复

PID21251随后SIGABRT，V8报告堆内存不足，Native搜索尚未返回；保存workflow仍有事件1867 pending不等于进程活着。原工作流、成功前缀、计数和费用未手改；必须经过安全的产品恢复交接，不能删除pending后盲重试。没有新的到达见证，也没有在此Native阶段增加Provider费用。

针对该实际故障的隔离脚本`probe-slice272-temporal-memory-c12.mjs`复用冻结源和已保存成功前缀，不重演初始化、不调用模型、不写生产。首次诊断包装错误已保留；实际前修复诊断在4个Native动作附近观察到512MiB诊断阈值。随后`pregame-scene-laboratory-v1.mjs`对时序子实验限制场景服务/菜单缓存，并共享Native返回中未变化的冻结子树；不改变合法动作、搜索范围或策略排序。

修改后的唯一同请求运行`build/slice272-temporal-memory-c12-BwXKe0/result.json`：PID40707已exit1，40个Native动作、116次enumerate、22次instantiate，266.20549秒，最大记录heap520.93MiB，`DIAGNOSTIC_MEMORY_THRESHOLD`。前段同动作状态hash一致、内存增长减缓是局部观察，不是完整正确性或OOM已修好的证明；512MiB是隔离诊断保护而非生产限制，也可能捕捉瞬时分配峰值。未得到最终到达结论，不再按“仍运行”汇报，不擅自重跑已过门。

评价器现状仍为第六节：候选版本存在但未推广，三轮校准失败停止。确认一手参考仍支持混合确定性/模型评价、代表样本人工对齐与评价信号可信后再优化prompt；这些方法不自动给出本游戏的战略目标或证明某军表更强。本次状态核对无新增模型/测试调用，六项完整能力证明与正式发布计数不增加。

## 八、P2/P3 中断恢复、保留内存诊断及重复状态剪枝

本节仍不是正式策略/Plan验收。原E7Jbhw生产workflow没有手改，原A/B/209/B r23及对局保持停止。0新增Provider调用/费用。

### 保留内存和分配峰值分开

隔离脚本增加诊断专用`--expose-gc`核对：只有分配峰值超过512MiB时测回收后的保留量。生产不依赖强制GC。PID49937在原400状态/2回合条件下走到120个Native动作，711.95秒；该次峰值检查514.53MiB，回收后288.23MiB。说明BwXKe0的512MiB前GC停点不能直接证明同样的保留泄漏仍存在，但也不是完整查询通过。

发现重复状态后，只对该隔离诊断PID49937发送SIGTERM，句柄已确认signalCode=SIGTERM。未停止产品/旧房间，未删文件；该轮没有最终查询结论，不算通过。原始进程输出仍在当前Node会话`memProbe4.output`，以上为实际选取的摘要，不伪造Native回执。

### 同状态预算支配剪枝

实际Native状态`c059a8da…`在旧诊断步骤32/59重复，原visited key含路径长度，因此更长的相同状态仍重新展开。`pregame-single-unit-temporal-v1.mjs`1.5.0改为按完整Native state hash维护两项已消耗预算的Pareto集合：只有先前路径步骤数及单位动作数均不更多时才剪枝；后来更短或预算不可比较的路径仍执行。候选排序/规则/原400状态与2回合参数不改，不加战术偏好；`dominatedStateVisits`明确记录，有限未命中仍不证明不可达。

具体门`verify-slice272-temporal-dominance-c12.mjs`：P0M6Tl是夹具缺必填anchor而非生产RED；只补合法anchor后CyZOic复现重复展开断言失败；XNSAv6唯一GREEN。两项注入搜索端口证明：较长重复前缀被剪、后来更短的A→D→E→F仍找到见证。0Provider/Native/生产写；这是控制流证明，不冒充Native到达证据。通过门不重跑。

### 同产品一次中断查询恢复

新增`roster-read-only-query-recovery-v1.mjs`，与已有观察重用共用只读operation分类；不包含Provider、native_action、场景/候选创建或摆放。产品Journey仅在`start()`取得独占writer lease后调用Run恢复方法；只读取状态不排队重试。

Core对真实未知中断、当前来源、原dispatch/input/pending身份核对，保留pending直至执行器把**实际绑定后的全部参数与保存请求**逐值核对。随后才记录旧pending和一次尝试，再执行或复用已完成观察；不清计数/费用、不扩大搜索/替换单位、不审批事实或Plan。相同requestRef再中断不自动续期。已有completedRef的中断项不进入此重试入口，仍须走结果恢复，不重做成功动作。

涉及`roster-experiment-progress-v1.mjs`、`roster-decision-workflow-v1.mjs`、`roster-workflow-laboratory-v1.mjs`、`roster-decision-workspace-run-v1.mjs`及`roster-decision-product-journey-v1.mjs`，不是实验脚本私有恢复。

实际event1867控制层门`verify-slice272-interrupted-query-c12.mjs`：9QDGYD RED缺恢复命令；m2VgVW唯一GREEN，冷中断→保留pending排队、无锁/重复拒绝、实际绑定参数变化拒绝。未调用Native/Provider，生产文件原字节未变。额外五个未验拒绝边界以`--remaining-guards-only`运行：GXPWub因夹具将带workId的message误当稳定code而失败；仅改断言字段后T7y3DD通过（已有结果、Native动作、Provider、过期源、已经重试均不执行）。前面已过检查未重跑。

### 当前真实验证

PID61045于2026-10-27T06:33:20.455Z启动原请求的1.5.0隔离Native验证，句柄`memProbe5`；同400状态、单单位6动作、2回合、原地图/军表、无对手干预假设，没有添加initiative骰子。最后观察仍在运行，39个Native动作/265.70秒，尚无到达结论。先查同句柄及落盘，不因观察超时新开。生产PID21251仍终止、原pending保持，不在此轮诊断完成前启动生产。

下一步：核对原请求实际返回、Native失败/缺失前提及不变源；完成后才通过产品恢复消费原pending，继续作者取舍/受影响Teach，而非把诊断输出导入为原生产回执。候选评价prompt三轮停点不解除、不推广；正式Plan0/6、新局0/12，T27 5/6、T23 33/36、余4片不变。

## 九、源头数量口径与Native属性：实际修改，不是再追加评价提醒

2026-10-27 07:04Z后。对应P1/P2/P4：用户要求不重复解释方案，落实评价所需事实标准化。三轮评价prompt失败停点不解除，本节不是第四次模型校准，也不是策略提升验收。

### 已复现与修改

- 保存的r1证据255中损失上限为early=4、mid=10、late=18，但合同没有累计／分段字段。新`lossWindowConvention`由作者明确选择`cumulative_through_window`或`disjoint_window_increment`；null／unspecified不获得可相加结论。共享Plan构造器保留显式声明，旧记录未声明时原hash/字段不变，不猜作者意思。
- 新`roster-loss-budget-basis-v1.mjs`在实际角色请求生成链按已交付Plan字段计算口径依据：本反例累计最大上限18、明确不重叠分段合计32、未声明则aggregateCap=null。不同resourceKind分组，不从early/mid/late标签推断时间顺序，不把上限当实际损失或策略评分。Teach／作者／终审共用该投影，原件及引用保持不变。
- 新P0–P6结构化修改合同可提交这个字段；历史付费命令缺字段只投影为未指定null，不改写旧回复，也不自动选择累计口径。
- 实际Native Raptor字段是`compositionKind=large`、`combatTags=[biological,ground,light]`、`sizeCharacteristic=1`、`isStructure=false`。先前参战投影漏掉这些属性，只交了编制和数量。现在相同冻结场景的属性原值一并交付；缺属性为null而非空列表/否定事实；不从名称、编制推断类别，不把冻结场景属性套到尚未物化的候选。

### 定点检查与边界

`scripts/verify-slice272-evaluation-facts-c12.mjs`使用实际r1请求、预算、冻结Native状态及同产品角色执行器。`build/slice272-evaluation-facts-c12-amLphT/result.json`先复现：显式口径被构造器丢弃、原生tags漏传、实际Teach入口无数量依据。另一个算术模块缺失检查只是新交付物尚不存在，不算生产运行错误。

第一次修后命令在模块加载时报严格Schema错误：description错误放在anyOf外层；这是本次引入的工程错误，已移到string分支。第三次`jwIUbS/result.json`三项通过（真实属性投影、产品角色收到未知口径、累计/分段不同计算），旧预算保留项失败：exactKeys要求新字段出现在旧对象。修为仅显式声明时列入键集合后，按用户“明确修复可追加一次”约定，仅`--remaining-budget-only`补验；`mO3kbr/result.json`通过。已过三项未重跑。均0Provider、0Native动作、0生产写；角色回复是明确注入，不证明真实模型判断已可靠。

### 原Native诊断终态与同产品恢复

原PID61045正常exit0，`build/slice272-temporal-memory-c12-gUrU8H/result.json`：1393.195秒、168状态、167Native动作、503枚举、36实例化、13条`explicit_initiative_outcome_required`，无到达见证、原源不变。诊断峰值694MiB／回收后最高323.48MiB，未再次OOM；诊断强制GC不代表生产不需要验证。所有13条均为Native下一回合先手4d6条件缺失，不能把该有限未命中归成不可达或策略较差。0Provider/生产写；不导入为原生产回执。

PID89825于07:04:52.359Z使用同Web/App产品脚本`--mode editable --resume build/slice272-product-generation-v645-E7Jbhw`启动。实际event1871为原时序工作单dispatch，原requestRef `64dd1333…`与sourceHash `4871ab61…`保持；`interruptedQueryAttempts`记录同绑定参数一次恢复、countersReset=false、historyReset=false、无Provider重放。不是新建空表/原房间，也未复演保存的成功前缀。

实际产品已发布新参战原件`779920c5d6bd2d828136537048f398b308cf8f4be2c70dcc71c5fc76998959d9`，读取确认上述Raptor属性、18模型、当前Supply2，旧原件保留。此处证明产品事实源已刷新，尚未证明下一模型调用正确消费或作者已声明损失口径。最后观察PID89825仍活，原时序工具执行中；先查该句柄，不据观察超时重开。

下一验收必须看产品工具返回、模型如何选择缺失前提/声明口径，以及真实条件比较是否改变或有依据保留方案；不能把这四项工程检查计成能力4已完成。正式Plan0/6、新局0/12，T27 5/6、T23 33/36、余4片；本节无新增Provider费用。

## 本轮Harness字段（事实标准化）

- harnessLoopUsed: true；targetGames: starcraft-tmg；promptPackRoutes: roster_scoped_workflow_v1。
- harnessToolsCalled: 保存真实请求/Native源读取、注入角色执行器、同产品恢复；本次未重新执行已过门。
- uiTraceEvidence: 无新增浏览器验收；实际通过Web/App共用HTTP产品入口，不冒充页面已测。
- agentDecisionEvidence: 新产品原件779920c5及保存校准材料；本次无新模型判断结果，未证明策略改善。
- memoryTraceEvidence/trainingTraceCandidates: 假设实验与正式战史隔离，trainingTruth=false，不自动晋级经验。
- rollbackOrDemotionRules: 未声明口径不得合计；属性缺失不得转否定；任何旧记录/原参数被改即撤回，不推广未校准评价prompt。
- userVisibleChecks: 输入事实源的定点工程证明成立，最终可发布军表/Plan及P6完整报告仍未完成。

## 此前Harness字段（续）

- harnessLoopUsed: true；targetGames: starcraft-tmg。
- promptPackRoutes: roster_scoped_workflow_v1；local_teach、experiment_planner及strategy_decision分责。
- harnessToolsCalled: 本次门禁仅保存inspect与真实工具/角色接缝，无Native动作；续行由产品记录。
- uiTraceEvidence: 本次无新增浏览器证明；不是已验收UI。
- agentDecisionEvidence: 上述原始请求/回复及r3原件，公开理由，不导出隐藏思维链。
- memoryTraceEvidence: 原件及条件实验身份保留，不写真实战史；trainingTruth=false。
- rollbackOrDemotionRules: 校准误判prompt未推广；实际入口身份或坐标偏移即撤回该条修复，不以有限未命中断言全局不可达。
- userVisibleChecks: 此处仍不是最终可发布军表/Plan，完整中文流程报告待P6最终产物。

## 十、实际未决交接：缺前提被泛化、重复正文和无效扩界

### 真实发生的四步

1. 原生产查询完成，非导入诊断。`1a01908c0e6e9538f21094c309d2244c454e01d9f6a433969a2a49156948d216`：168状态、167动作、13条失败均`explicit_initiative_outcome_required`，Native给出4次d6、两方各2的条件合同；initiativeOutcome未提供。无见证、无撞界、frontier=0。这里不是“已证明到不了”。
2. 实际纠错请求`231b0d08b59480db06af179a7c9a37dc972c384ad5ba8ac4c058f546ef762546`的promptNodes约16,675,727字符；失败正文在task、failedObservation、localObligation两条历史链重复四份。13条原因出现52次，但显式queryRepair只说`method_or_scope_decision / bounded_search_no_witness`。不是完全没传，而是接口重点错误、重复洪泛且模型漏读。
3. 真实回复`eb32c32b…`未提缺先手结果，错误认定不是可补的输入问题；后继汇总`6805ed41…`继续漏掉此原因。首条回复usage=499333输入+1379输出units；另三条后继真实回复保留，增量费用待统一总账核算，不能当零。
4. 后继方法`c94c0c1b…`提出同单位/目标/原父态、1200状态/8动作的扩大搜索，仍不提供initiativeOutcome。其理由承认旧搜索未撞界，却仍归因搜索不够宽。安全停止PID89825，exit0/stopRequested=true，event1911该工具仅ready，尚未执行；军表/Plan仍r3、accepted=false。

### 根因分类，不全部归咎于模型

- **事实合同缺口**：前节累计损失口径、Native属性漏投影；当前遗漏条件是可明确表达的输入问题，不是游戏固有的不确定。
- **结果交接缺口**：通用unknown覆盖具体Native原因；大量重复原件不能代替清楚的原因和读取入口。
- **实验与决策范围错配**：保存原作者`df32bc1c…`想支持“三队Marine早期前压/计分计划”，工具实际只找一个Marine到一个marker的条件路径。单单位见证只是必要局部材料，不证明全计划、未来控制或VP；无见证也不证明集结方案更好。原方法写“未命中则改集结”不能被执行器或审核当成成立的因果结论。
- **评价器的负作用确实存在**：此前已证的领先10分/达到10分混淆、未声明窗口相加、large误作载具等会产生错误质疑。但当前循环直接发生在事实方法→纠错→汇总→方法，不是“所有事实已齐却终审拒绝”。不能用这个案例证明Planner天生不会选择，亦不能把所有审核都去掉。

### 已完成的定点修复与证明边界

新增`pregame-temporal-outcome-v1.mjs`，从真实failures生成原因数量/原件路径、缺失参数、Native chance合同与其他失败数量；不推断骰子或战略偏好。`roster-tool-proof-scope-v1.mjs`和既有`pregame-query-repair-contract-v1.mjs`使用同一来源投影。只有已有精确可读原件时，角色请求将大observations/nativeTransitions数组转为目录，保留全部失败、参数、证明范围及原件地址；旧请求和原回执不变。

`roster-experiment-progress-v1.mjs`及实际工具执行器`roster-workflow-laboratory-v1.mjs`在同冻结源/版本/条件、仅扩大未撞界预算、无frontier且全部失败为同一缺条件时，不再执行Native；返回原观察身份和缺条件给方法作者。新条件、参与者、父态、horizon或实现不同不按此规则复用。保留旧400预算回执，不伪称1200已运行，不选择其他单位或策略。

具体门：`scripts/verify-slice272-temporal-return-c12.mjs`。

- `build/slice272-temporal-return-c12-iTC8gG/result.json`三项RED：泛化原因、实际角色缺准确交接、真实执行器会调用无效扩大搜索。
- `build/slice272-temporal-return-c12-Kod4sP/result.json`唯一GREEN：具体原因/混合失败不丢；实际角色输入缩至原assignment的十分之一以下且原件可读；执行器在Native前交回真实1200/8提案，原观察仍400/6。
- 0付费Provider、0Native动作、0生产文件改写；角色回复是明确注入，不冒充真实模型。门已过不重跑。

**未完成**：新代码尚未在真实续行中消费；不能说模型已经补齐条件或策略比较已通过。调查目标与工具证明范围的错配仍需角色实际修订、校准后的评价和有效决策闭环。此轮保持原产品安全停点，不启动旧A/B或对局。正式0/6、新局0/12、T27 5/6、T23 33/36、余4片不变。

Harness：harnessLoopUsed=true；routes=experiment_planner/tool/fact_summary；证据为上述真实请求/公开回复/保存Native回执与注入执行器。无新增UI证明、无真实战史/Skill晋级、trainingTruth=false。若投影不可读取原件、把未知升否定或用新预算冒充旧执行，须撤回该交接；本门不证明策略有效。
