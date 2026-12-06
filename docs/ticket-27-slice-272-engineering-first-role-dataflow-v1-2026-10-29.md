# 军表／Plan／Teach：工程先行的角色与数据流设计

## 状态与适用范围

2026-10-29用户要求：这个流程先设计工程架构和数据传递；新增或对既有流程影响较大的环节，工程单步通过后才能发真实请求。

归属T27/S272的P1/P2/P3/P4/P5，不新增Ticket、不增完成率。**本文为实施设计和准入规范，不代表全链路已实现或验收。** C29/C30/C31的局部门只能复用为局部证据。

**运行状态以CURRENT_WORK.md顶部为准**；本文件后续工程段落保留施工时的待办和停点，不作为新的恢复命令。E1–E6有限工程证据及09:59:29Z原B/C/D同版恢复，见[源头边界与真实观察](ticket-27-slice-272-source-boundaries-e6-2026-10-29.md)。真实语义及最终产物仍单独验收，不能把工程通过等同整稿可用。

初始设计停点（历史）：B修订分支FQEHDv停r8，C原4NftZx停r14，D原SHfF8N停r18。原accepted A/B、旧调查、对局不恢复。D已安全排空；C此前以`ROSTER_DECISION_RECONCILIATION_REQUIRED`退出，具体失败是接下来单步输入之一，不能当作网络错误重发。

### 当前证据解释（2026-10-29 14:31Z）

本文后半E1–E5表是施工时记录，不应只读某行“已过”就认为所有角色和恢复方式均已验收。E8已过工作流执行前错误→同层修复→父级/冷请求；E9已过原生非法候选身份→作者授权→不同候选调查入队。真实D随后得到9个合法分支，B本次六域均已返回，但正式发布仍未执行，C路线未证。详[E9真实结果与余项](ticket-27-slice-272-candidate-identity-e9-2026-10-29.md#1413同版续行后的真实结果与工程余项)。

未覆盖的两个具体接缝：C的显示视图地址与原件参数绑定不能靠模型猜测；D的ENOSPC使内存停止状态与持久dispatch不同，恢复资格须核对请求账而不是只看一个status。继续遵守下述三通道及同产品单步规则，不用新真实请求来代替工程复现。当前三PID均退出、空间约197MiB，恢复状态只以CURRENT顶部为准。

## 一、已证实的架构问题

### 工具新增与改接口的覆盖清单（2026-11-04）

修改实验工具时，先列一张字段所有权表：作者选择、Host 派生、Native 返回。说明/输出 Schema/投影器/执行器使用同一字段定义；逐项列出首次方法、增量编辑、来源确认、保存回复恢复四个消费者。某入口未改必须明确保留版本与原因，不能用一个 Native 动作选择器的通过记录代表所有工具已覆盖。

工程单步使用实际记录的请求身份与落盘格式：中断记录可能没有完成后的 after 字段，先读取它的真实 request/reply，按保存边界构造夹具。门通过后保存可续的结果，只续未过项。一次参数缺口复现必须来自目标入口，别的入口拒绝不能证明此缺口已拦住。

实验方法先列完整依赖与责任：作者候选 → Native 审计 → 合法局部场景 → 实际菜单与可测条件 → 有限测量 → 同条件比较。未知菜单允许暂停观察，前置步骤和未完成测量仍保留。结论保持原适用条件，不能把正常规则分支或未执行部分算零伤害、失败方案或已完成比较。具体来源修复见 [E169](ticket-27-slice-272-method-inputs-e169-2026-11-04.md)。

| 实际案例 | 失败层 | 应由谁解决 |
|---|---|---|
| D：Native已判作者候选Core6/5非法，随后还让参数修复器改卡；typed回交又被事实摘要吞掉 | 控制信息和模型叙述混流；父子职责不闭合 | Host从原生结果确定性分类、沿原始控制记录交回作者；摘要不参与选下个角色 |
| C：同事实Plan更新只交最早Teach，重复已否决的Medpack代理 | 当前任务缺比较进展，旧结论覆盖新状态 | 输入组装提供同源最新状态和必要历史；当前有据retain优先于旧设计提案 |
| B：只看已选卡，把全额矿误作无法加气体卡；补清单后又把Academy提供Support2写成要求Support2 | 数据可达不等于含义正确；数值和语义仍由模型重复推断 | 工程提供具名数量/语义事实；作者做收益代价判断，独立审查核对所依赖事实 |
| B：有字段、列过备选、用了conditional，审核便认定理由充分 | 事实覆盖、作者声明、战略论证三个状态混同 | 三者分别记录；未比较到真正选择时不认定策略论证完成 |

源证据见[C30/C31实际记录](ticket-27-slice-272-candidate-ownership-c30-2026-10-29.md)。本次不是继续给每条错误加一句提示词，也不是重建另一套实验运行时。

## 二、产品入口与模块设计

保留唯一产品调用链：Web/CLI → `roster-planning-product-module-v1` → `roster-decision-workspace-run-v1` → workflow/store。正式和单步调试跨同一Interface；只有外部模型Adapter不同。规则、工具、提交及调度Implementation不另写测试专用版本。

在现有代码中整合三个深Module，以下为职责名称而非必须新增三个包：

| Module | Interface必须负责的行为 | 现有实现落点 | 本次不做什么 |
|---|---|---|---|
| Role turn（角色回合） | 从当前任务生成输入、执行明确读取、接收角色命令；记录真正交付的事实和可读目录 | `roster-workflow-read-role-v1`、`roster-role-communication-v1`、各角色输入投影 | 不让调用者分别拼权限、来源资格和同义字段；不再新增一条旁路prompt构造 |
| Evidence/control handoff（证据与控制交接） | 保存工具结果、区分事实与控制、选择唯一有权后继、冷恢复同样成立 | `roster-workflow-experiment-owner-v1`、`roster-workflow-order-failure-v1`、`roster-workflow-tool-return-v1`及Run调度 | 不从事实摘要文字猜控制结果；不由修复器选择新军表；不把所有问题交同一种retry |
| Joint draft（联合草案） | 接作者明确修改，Native审军表，提交军表与Plan一致版本，标记受影响审核 | `roster-workflow-draft-v1`、`roster-decision-workflow-v1`、现有Builder端口 | 不让Teach/汇总/审核直接写Plan，不因查到事实就自动改军表 |

先列清现有producer/consumer再整合，替换重复逻辑而非继续叠包装。外部Interface保持已有产品语义；若确需变更，先列出受影响调用点及旧断点迁移。原账本/模型原文保持不可变，旧记录只读；不新增让历史全部失效的hash或签名门。

## 三、三个数据通道

1. **事实通道**：Native/冻结规则/地图/概率返回。包含来源、明确字段语义、单位、适用条件、可证明范围和未执行部分。模型解释与原件分开。
2. **决策通道**：作者/Teach的目标、候选、假设、选择、公开理由和Plan修改。均是提案，不能冒充工具结果。
3. **控制通道**：Host产生的任务身份、角色权限、当前状态、下一负责方、重试/回交原因。直接持久保存并由调度消费，经过摘要时仍保持精确来源；不要求模型抄写回执。

每次交接至少能从事件中读出：原问题→当前负责角色→实际输入引用→收到的输出→解释后的类型→下一负责角色→是否有写入。内部身份/版本由Host维护，只向模型暴露必要短句柄。展示文本、目录、实际读取、原生执行、已审核事实是不同状态。

### 来源和语义的单一解释

- 数量用统一结构：值、单位、源字段、适用版本。矿物目标、气体上限、已花、作废余额分别提供，不让多个角色各算一次分数。
- 卡牌的**提供槽位**、单位的**占用槽位**、购买限制分别命名；禁止把一个无语义的`slots`对象当成三者通用格式。
- **购买成本**与**使用能力的成本/时机**分开；能力可选择使用不等于购买就必然支付所有使用成本。没有规则依据的费用保持未证，不补默认0。
- 当前军表的合法审计只证明当前表；未选卡在预算内不证明追加后合法。声明“可追加”的具体候选必须指向该候选的Native审计，或明确标注尚未审计。
- 工具可查询、目录可导航、正文已交付、结论已支持依次区分；字段未展示不能推断不存在。

## 四、角色合同

不增加模型角色数量；将已有角色的Interface收紧并让输入和权限从同一登记来源生成。

| 角色 | 必须收到 | 可以读取/调用 | 输出 | 无权执行 |
|---|---|---|---|---|
| 总体策略作者 | 当前完整军表和Plan、固定/可改模式、目标/地图/对手、相关Skill、已完成比较及当前必要未解 | 当前证据目录、明确读值；授权有决策意义的有限查询 | 改表+改Plan、只改Plan、有据保留、具名调查，附收益/代价/条件 | 编造工具结果、改规则、清旧失败、把未证假设写成事实 |
| 局部Teach | 当前一个真实选择、相关Plan区块、事实及Skill；已处理质疑摘要 | 该选择的证据与必要原文 | 具体质疑/可信备选/无需再改，指明什么结果改变选择 | 直接写表、扩大为全场演练、把偏好变成规则硬门 |
| 比较设计 | 作者选定的选择和目标、两臂候选/差异、工具可观测量 | 精确能力说明和已保存实验 | 有界实验：条件、变量、指标、两种结果对决策的影响 | 自动换研究对象、保证一定有赢家、用能力开关偷换军表投资比较 |
| 事实调查/方法规划 | 原始必要问题、作者所选候选、授权范围、已有结果、缺少的具体谓词 | 与该问题匹配的真实工具；缺参数可精确读 | 工作单、范围明确的答案、工程缺口、交回作者 | 私自选另一张卡/单位、给战略排名、改变问题目标 |
| 确定性执行器（非LLM） | 已绑定参数、前置状态、工具定义 | 同一Native/地图/数学/Builder端口 | 原始回执和typed状态；保存后再发布 | 手补“成功”、把工具未运行写成无效/零结果 |
| 事实汇总 | 原问题及实际回执 | 精确原件 | 已证/未证/条件和引用 | 处理下一角色、接管军表选择；摘要不能替代控制记录 |
| 来源/覆盖/最终审核 | 当前义务、当前声明、依赖事实、必要范围 | 所依赖原件及明确候选审计 | 支持、反驳、必要事实缺口、作者选择缺口；每条绑定原义务 | 自行扩张准出目标、把“作者写了”当“说法正确”、将conditional当豁免 |

### 每类prompt只做一件事

共同最小部分：当前任务与完成条件、此角色权限、已交付事实、可读目录、输出操作。角色专用部分为上表对应内容；不默认注入全部历史。

作者保留全局Plan和跨区块依赖，但本次修改/比较范围明确；局部Teach不携带全量修复轨迹；事实请求只带原始谓词、选择及证据；纠错只带实际错误、原命令和本角色可改参数。新的战略选择必须交回作者，不能在纠错prompt里悄悄开放权限。

请求组装结果须记录“实际交付正文/只可导航/历史只读/当前事实”。模型声称看过材料不是送达证明；使用某信息时仍核对其来源资格。

## 五、标准执行和恢复顺序

| 步骤 | 输入 | 操作及唯一后继 | 单步应看到的结果 |
|---|---|---|---|
| 1 输入准备 | 当前冻结资料和真实工作流 | Role turn组装当次任务 | 权限与上下文同源，必要当前Plan未丢，历史不覆盖当前 |
| 2 作者提出选择 | 当前表/Plan、事实/Skill | 决定候选、Plan方向或明确调查 | 谁选择了什么、为何、还缺哪个谓词；不是自动入无限Teach |
| 3 查证授权 | 作者明确的候选/问题 | 方法规划只能参数化已授权问题 | 规则限制或新战略选择无法参数修复时立即回作者 |
| 4 原生执行 | 绑定候选/状态/参数 | 工具执行一次、先保存原件 | 合法/非法/未执行/未知/范围外分明；负面结果也保留 |
| 5 事实与控制汇合 | 工具回执与typed控制 | 事实供读取，控制决定后继 | 新/旧队列、嵌套返回、冷恢复均不丢负责方 |
| 6 决策及提交 | 新事实+当前完整Plan | 作者修订或保留；Native审表；联合提交 | 实际改了什么，或为何不改；固定表A无改表权限 |
| 7 受影响复审 | 新的真实选择和实际变更 | 必要事实交调查，选择问题交作者；充分则结束 | 不因旧审核未改原文而重复查证；旧设计不遮挡新retain |
| 8 准出 | 当前合法军表、Plan和必要义务 | 发布可读结果；之后才开局 | 无未解释的必要工程问题；未测经验仍是条件假设 |

所有步骤先经过同一持久化事件/断点，恢复读取原状态，不重建房间、不清计数、不重买已成功回复。

### 分流标准

- 格式/参数错误：同角色局部修复；原目标、候选、已读事实保留。
- Native判作者候选非法：回作者选另一候选；不让方法规划器改军表。
- 工具缺能力/实际执行失败：具体工程缺口，保留原件，禁止用模型文字“回答”。
- 权限/范围冲突：控制层交回有权角色，不由无权角色继续扩实验。
- 证据不足但不影响当前决定：作者明确暂定选择、未证状态和重开条件；不能自动升级为必需实验，也不能把必要前提藏为optional。
- 语义/策略不充分：独立评价指出具体错误/取舍缺口，回作者；工程不能替作者决定买卡或给偏好打分。
- 网络结果未知：独立传输恢复，保留未知费用；不是启动新Teach或重置业务轮次。
- 同源输入、同失败、同未解项且无新材料反复出现：停止该循环并报告，不能换workId继续同一循环。

## 六、真实请求前的单步准入

本条适用于新增环节和影响数据传递、职责、状态、输入构造、审核或恢复的大改。只覆盖本次受影响的通路，不跑无关全量。

1. **设计对齐**：写清producer、consumer、输入/输出、权限、状态变更、失败下一负责方。对照现有代码；标记未实现处。
2. **已知缺陷复现**：使用确切保存请求/回复或针对该具体bug的异常注入。先看到实际错误，不把“期望通过”当证据。
3. **产品单步**：从同产品Run进入，使用记录/注入的Provider Adapter；逐步暂停看输入、输出、持久化和下一任务。规则/工具仍是真实实现或精确来源原件，不制造Native回执。
4. **受影响闭环**：必须经过父级汇合、当前草案提交/保留、复审与冷恢复。C30只验证局部回交而漏C31父级，正是不能再犯的准出不足。
5. **准入结果**：保存一份按步骤列出的通过/失败表；有交接、权限、数据语义或未知消失的High则不发真实请求。每条失败写修复文件和一次定点验证结果，已过的不重跑。
6. **真实验证**：工程门通过后才用同版、同入口做一次有界真实验证。工程通过只证明数据/权限/流转，不证明模型理解、策略收益或端到端稳定；这些分别验收。

单步测试Adapter禁止调用真实Provider；返回内容明确标记为记录/注入，不能算本次模型输出。引用原生结果须保留原条件/版本，不能伪装新候选测量。已有独立原件可重放的纯数据变换不再次执行昂贵Native或已过门。

## 七、本次具体施工项与可用性证明

这些是S272内部工作单，不是新Slice分母。

| 工作单 | 具体交付物 | 单步准出 | 当前状态 |
|---|---|---|---|
| E1 事实语义统一 | 预算/槽位/购买与使用/候选合法性投影的唯一来源及消费者清单 | B实际r8反例：提供槽位不作需求；剩余气与目标矿不混用；预算可负担不变成合法批准；Model不能填Native身份 | 槽位方向及购买费用已同源投影，作者/审核实际请求送达门通过；其余接口及整体语义闭环未过 |
| E2 角色输入与权限 | 每角色输入清单、目录/正文读取记录、同源工具权限 | 当前完整Plan、相关Skill/事实可获取；无权换卡的角色只能typed回交；旧q编号不能指向新谓词 | C完成输出边界、D候选作者回交及固定/可改权限已过；其他角色及跨角色整体仍待 |
| E3 父子控制与恢复 | 一条从工具拒绝到父级再到作者/保留审查的闭环 | D原生拒绝→嵌套修复→摘要→父级→策略作者；C新retain胜过旧design；停后恢复不重复执行 | C30/C31及同产品多域汇合→作者请求→冷重建已证；后续提交/复审联合门仍待 |
| E4 决策与评价一致 | 事实正确/理由存在/理由充分三个独立判断；同义输入不改变义务 | 用B错误理由、正常采纳、合理保留、真正必要未知逐个注入；不能因conditional/列备选直接放行；固定/可改两模式 | 三项输出/保留复审、实际Plan-only r8→r9提交及新版本复审、两个旧CLI接线均已工程通过；真实语义评价与新候选改军表仍待，B未准出 |
| E5 联合单步报告 | 同产品一步一记录的中文工程轨迹，链接输入/输出/状态/后继 | 正常与已知异常闭环；每一步明确“工程已证/模型待证”；确切版本和未覆盖项 | 待E1–E4，之后才恢复真实B/C/D |

第一项先修B已出现的语义错位和候选审计衔接；不用为“证明完善”增加全军演练或无限备选。E1–E4可复用已通过原件，但不能省略它们交汇处的单步检查。

### E1第一处已核对的producer/consumer

`official-army-resource-budget-data-bundle-v1.compileProfiles`把已验证卡牌的`slots`编译为`armySlotsAdded`；`official-army-resource-budget-rules-kernel-v1`购买时从`resolveOfficialTacticalCardPurchaseV1`读取同一含义。`army-builder-query-port-v1.enumerateArmyBuildingChoices`菜单已有`armySlotsAdded`，但`projectArmyBuilderResourceOptionsV1`给作者/资源审核的摘要只留费用，未传这部分语义。原规则读取仍会显示无方向的`rule.slots`。

本项接口变更仅为该共享摘要增加具名`slotCapacityGranted`、原菜单字段地址、购买费用单位和覆盖边界；作者与审核都沿现有`roster-workflow-read-role-v1`装配，不新建prompt旁路。原始菜单、规则、付费输入不改。使用能力的支付条件仍须原规则，不把菜单缺省解释成免费；可负担仍不等于合法或更好。

定点反例是B作者`b8cbd489…`中的“Academy…需Support槽2”；Native菜单实际为`armySlotsAdded.Support=2`。先复现共享摘要缺少方向，再捕获同一真实作者输入和资源审核经现有产品角色执行器生成的请求。此门只验来源→投影→请求送达，不代替E3父级/冷恢复、E4理解评价或E5整产品闭环，不能据它恢复真实请求。

### E1本次实际修改与验证

- 修改`packages/roster-strategist/army-builder-query-port-v1.mjs`：仅把共享资源摘要升级到version2，保留旧字段供既有消费者；新增具名购买费用、提供槽位、逐字段来源和覆盖边界。原菜单/Native/旧付费请求没有改写，使用能力费用不猜0，没有批准购买或强制花完资源。
- 具体bug脚本`scripts/debug-slice272-resource-semantics-e1.mjs`：B真实r8反例、真实菜单及已保存作者输入；调用现有产品角色执行器，在真实Provider发出之前捕获请求。不是另一套prompt生成，也不是伪造新模型成功回复。
- RED：[dWVO38/result.json](../build/slice272-resource-semantics-e1-dWVO38/result.json)，明确缺失`slotCapacityGranted`；修复后一次GREEN：[xllMWb/result.json](../build/slice272-resource-semantics-e1-xllMWb/result.json)。已过不重跑；未运行无关测试或全量构建。
- 送达摘录：[作者](../build/slice272-resource-semantics-e1-xllMWb/author-fact-delivery.json)、[审核](../build/slice272-resource-semantics-e1-xllMWb/reviewer-fact-delivery.json)。二者均拿到实际Academy35气/提供Support2及原菜单字段地址；缺失字段注入保持null/unknown而非0。
- 0次Provider、0次Native执行、0次生产写入，原workflow逐字节未变。仅证明这条事实投影/请求送达，不能证明模型正确理解、B选择合理、联合流程完成或可以恢复真实调用。E1整体及E2–E5仍待。

## 八、每次交付要求

### E3/E5改军表提交的下一处单步合同

沿用D已保存的Native拒绝、作者新选的“移除第四Marine、保留Proxy”调查及其真实Builder分支。已通过的回交/请求投影不重跑；本门从作者消费已返回分支开始，注入明确标注的分支选择和配套Plan编辑，不能声称是模型新生成或策略更优。

| Producer | Consumer | 本门必须核对 |
|---|---|---|
| 原Builder分支原件 | 同产品作者读取、分支选择器 | 原候选确实交付；目录不等于读值；不能以旧批准代新审计 |
| 作者具体选择＋Plan局部编辑 | 原生Builder、Joint draft | 同一候选合法审计；军表和Plan一起提交，旧表不混进新场景 |
| 新草案 | 产品createDraftContext、实验室/参与方事实、后续角色 | army/source绑定更新；地图/冻结规则来源及对手保持，实际参与方与新军表一致。运行时描述符包含军表的actionComposition/dataWiring，不能要求其hash不变 |
| 提交后持久状态 | 同产品冷重建 | 不重复作者/Native变更；不把未满分或待审Plan当最终可用 |

隔离输出使用同一Product Module及冻结来源，不另造Native或规则器；只复制所需内容寻址材料及原始场景快照。原D工作流、原账及原件不可改。固定表禁止改表的已过边界复用，不再次执行。另一个尚待单步的交汇是必要事实返回后，父级仍须保留作者的理由修订职责。

**混合义务的实际缺口**：同产品多域汇合只交调查/摘要结果；初始`reviewIssues`中`necessary_fact`与`authored_choice`的组合，结果摘要可以只答前者，后者未送达作者。`mixed-obligations-e5/xAVBZU`已在原D来源＋标注的混合审核注入中复现实际请求缺失。共享输入投影现沿“已读且当前的role来源→既有ownership→本稿原reviewIssues”提取两种义务，复用同一个question route而非重写分类。只交当前相关root，去重；历史来源/事实角色不获作者权限，不自动把事实批准或作者责任标成完成。下一次定点门验证实际请求送达；不声称语义质量或整个事实审查已通过。

### E4先行施工合同：已声明但理由不足的责任人

当前具体缺口：`rosterPendingQuestionWorkV1`正确把`authored_choice`视为已声明，而`projectRosterWorkflowQuestionRouteV1`把“requires_revision＋authored_choice、无必要事实”也当作`source_correction`。于是已声明选择的理由不足被派给不能决策的事实角色。C真实反例630d25bc…明确承认理由未充分，却总标签supported；本项仅以**标注的requires_revision注入**复现它应当得到的后继，不改该旧判决，不声称工程已理解自然语言优劣。

Producer是独立审核的verdict＋dataQuestions；共享路由消费明确类型，不分析关键词。`requires_revision`中的`authored_choice`产生“修订已有理由”的作者职责，保留原分类/原问题/审核理由/来源；不会降级成未声明、不会变成必要实验。mixed必要事实仍先交事实角色，但作者职责随回交保留。现有`author_decision_return`控制协议与同产品Run继续使用，不增加模型角色/调用/schema，不直接改Plan。作者可以采纳或有据驳回；必须经过独立复审，不因retain自动关闭问题。

工程门使用B当前真实军表/Plan、Native审表原件和隔离的审核注入，走产品resolveFinalReviews→确定性回作者→实际作者执行器/保留落盘→复审→冷重建。其它域的注入只用于限定调度，不能计真实领域验收；全程禁止Provider/Native新调用，原B保持不变。语义评价是否足够仍需后续真实验证，旧错误supported不会被工程按措辞改判。

**E4本段实际交付（2026-10-29）**：

- 两处源码：`roster-workflow-question-routing-v1.mjs`按显式`requires_revision + authored_choice`保留原分类并携带`author_rationale_revision`职责；`roster-workflow-strategy-owner-context-v1.mjs`接收同一typed作者回交。复用现有Host控制/角色，未增加模型角色、事实查询或输出schema，未从理由关键词推导批准。
- 具体反例`scripts/debug-slice272-rationale-handoff-e4.mjs`：RED [xFS1eN](../build/slice272-rationale-handoff-e4-xFS1eN/result.json)真实进入错误事实角色；修后[uPBGi8](../build/slice272-rationale-handoff-e4-uPBGi8/result.json)已通过确定性回作者前缀，但夹具错误用`id`查紧凑证据目录（实际只提供`number`），尚未生成作者注入回复。
- 只修夹具，沿uPBGi8已完成owner的隔离断点建立下一段夹具；原失败文件保留，已过前缀不重跑。**这不是生产Provider失败恢复证明**：新夹具明确排除唯一尚未回复的夹具断言work，由产品重建作者任务，原来源/派生artifact完整保留。
- 剩余段一次GREEN [hPlOQL](../build/slice272-rationale-handoff-e4-hPlOQL/result.json)：真实角色执行器先读取当前Plan原文，再接标注的retain，产品保存非修订结果；仅受影响组件域复审，注入的理由不足仍使`readyForRelease=false`；冷重建在停止边界不再派发，原军表/Plan引用不变。混合必要事实与作者职责的**路由函数**同时保留两类问题（未声称混合调查整链已过）。详[中文逐步记录](ticket-27-slice-272-rationale-handoff-e4-2026-10-29.md)。
- 实际外部Provider=0、Native新执行=0、原生产写入=0；两次作者回复和一次复审是工程注入，不是模型质量或策略改善证据。原B workflow逐字节未变，不清失败计数/费用、不恢复B/C/D。

**本段发现的评价接口问题（下段已实施）**：原`requiredDimensions`把事实、声明和理由充分性写入prompt，但输出仍可只给一个总verdict；不能证明模型分别完成三个判断。现已用同一check合同表达和汇合三项，不以关键字扫描理由代替模型评价、不要求花光气体、不让旧accepted历史全部失效。真实评价质量及混合调查/新候选提交的交汇路径仍待；不据本段局部门恢复真实请求。

### E4第二段施工合同：分项输出，不增加审核角色

失效证据仍是C实际`630d25bc…`：总`resource_allocation=supported`，理由却承认没有解释55气机会成本。只增加prompt说明不足以使三个判断可观察。本次把**同一既有资源义务**展开为三个既有`checks`条目，不添加新模型角色、请求轮次或策略打分器。

| Producer | 交付项 | Consumer和失败后继 |
|---|---|---|
| 当前Native审计＋当前Plan/相关来源 | `resource_allocation:budget_facts`，只判断实际数值/单位/约束主张是否一致 | 既有审核执行器保存verdict及证据；事实缺口沿现有调查 |
| 当前Plan原文 | `resource_allocation:declared_choice`，只判断选择/理由是否确已声明 | 没声明交作者，不强迫把已声明内容再写一遍 |
| 同一Plan及可用备选/原件 | `resource_allocation:opportunity_cost`，在目标/条件下判断理由是否充分 | 已声明但不充分按上一段typed作者交接；可有据保留，不强制消费/实验/赢家 |

三个条目由现有义务覆盖校验保证各有一个回复，准出沿既有逐check汇合；任意未过只回交其具体问题。Host不从文字判优、不为缺失项填结论。旧单总标签不能充当新合同三项证明，进入原有一次局部纠错；原回复不改。

**版本边界**：新建组件审核及新的受影响复审使用`resourceAllocationReviewVersion=2`；已发/已保存的旧审核继续按当时义务解释，原accepted不改判。新复审继承历史轮次/来源，显式换为分项合同，其他域不变；不因合同更新清三轮上限。旧合同的审核不复用成新三项的通过证据。作者/Teach收到相同三维说明，仍使用原操作协议。

单步必须捕获真实产品请求的三个短句柄及原义务映射，注入旧式总标签→局部缺项反馈→分项答复；证明“事实和声明通过、取舍不足”仍回作者，“三个均有条件依据”可以结束本域。使用原B事实且明确注入，不能把C55气粘到B50气；冷恢复、固定表权限、旧审核不重写也需核对。此设计不承诺模型语义必然正确；该项真实语义验证须待整个受影响工程闭环过门。

**第二段后续提交边界**：复用已通过隔离断点，只注入一次有明确before/after的Plan作者操作，经原`applyDecision → applyRosterWorkflowDraftV1 → commit_draft`写新版本，再观察当前r9的分项审核和冷恢复。军表未改时，Builder端口只允许逐值相同输入重放已有真实原生审计；不生成新候选回执，不新建场景，不把此门称为新军表Native审计。作者修改是工程注入、不能计策略改善。旧r8原件/审核保持，r9不得直接套r8合格标签；涉及其他域的审核仍独立等待，不为凑全绿注入整局发布。

**E4第二段实际证据（2026-10-29）**：

- `roster-workflow-readiness-v1.mjs`新审核与新复审产生三个现有checks，version2；旧已保存输入保持原义务。逐项汇合沿原准出逻辑，不增加模型/输出字段/语义关键词判定。`roster-review-reuse-v1`原有义务逐值匹配使旧总标签无法复用为新三项。
- `debug-slice272-review-dimensions-e4.mjs`从实际C错误标签定位、使用实际B事实：Vl1L0E RED缺三个义务；yUJgn7已过生产请求/纠错/理由回交，夹具误把正常补读确认当成已提交。沿精确保存断点一次vgAlSa GREEN，未重跑前缀；旧总标签保留为实际无效注入，原有局部纠错得到三项答复，条件保留可结束本域，冷恢复不重发。
- 同脚本新`--plan-commit`只续此前未覆盖段，一次[2C7MfN GREEN](../build/slice272-review-dimensions-e4-2C7MfN/result.json)：通过产品requestDecision/联合提交把隔离r8→r9，军表与7个未改Plan区块逐值相同；Builder精确原件重放1次、无新Native执行；新r9组件按三项重新审核，其余未审域继续阻止发布。原r8结果保留，冷重建不重复模型/审计。
- 消费者核对发现两个旧CLI按单ID筛空新义务。现共享`scopeRosterWorkflowResourceReviewV1`/`assessRosterWorkflowResourceReviewV1`供实际B作者和只读复核入口调用；原scope同步，零条/漏项/必要未解不能通过，旧单项仍按原合同。作者观察器同时按产品真实对象读取stoppedReviewDomains，不再用字符串includes。`debug-slice272-resource-entry-e4.mjs` cAKofU RED→[GUxVWQ GREEN](../build/slice272-resource-entry-e4-GUxVWQ/result.json)，执行两入口真实筛选语句→同产品入队→实际请求捕获，不启动原CLI的Provider/Native环境。
- 所有输出是明确工程注入/原件重放：0真实Provider、0新Native、0原生产写入，B/C/D继续停；没有将工程r9当新正式Plan或策略收益。原B workflow逐字节未改；旧通过门未重跑。完整步骤与prompt见[本段中文记录](ticket-27-slice-272-review-dimensions-e4-2026-10-29.md)。

**下一受影响路径限定**：E2/E3的原D候选拒绝回交已经到作者请求，继续补其作者修订→当前Native审表/联合提交；混合“必要事实＋理由修订”需证明事实返回后作者职责仍在。复用已过纯作者回交、分项评价、Plan-only提交、语法及输入权限证据，不重跑无关整库。之后进行同产品真实语义验证和P6产物跟踪，不能用本段注入结果替代。

### E2输出边界施工：完成回复的末尾容器缺失

2026-10-29只读定位C r14：`final-review:r14:scoring_and_timing`在三份已完整落盘的Provider回复中留下同类JSON错误，最终`ROSTER_WORKFLOW_ROLE_CORRECTION_NOT_CONVERGED`，外层才报告reconciliation。最后原件`e804d5ba…`保留3382字符；字符串均闭合，内部容器配对正常，仅根对象和checks数组的末尾闭合未写。不能把它当网络错误重发，也不能据此说其语义正确。

Interface划分：共享`normalizeProviderJsonDocumentV1`只恢复词法/容器，不看角色、计分或策略；`projectCompletedSyntaxReply`只从身份已绑定的已付费失败原件调用同一解码器，保存派生依据；产品core的`revalidate_role_reply`→真实read-role→保存结果→冷重载仍执行原输出schema、引用资格、审核义务与语义校验。没有新模型角色或另一个恢复运行时。

本次允许的修复是追加唯一未闭合容器后缀，要求原文为对象、内部括号无错、没有未闭合字符串，并以一个完整子容器结束；不补标量/键/数组成员、不移除内部文本。缺schema字段或审核义务仍不通过。单步使用隔离store中的真实C状态和原件，禁止Provider/Native新调用；原C不恢复、不重置原计数、不修改原断点。工程门须分别展示解码结果、后续验证状态、其他未解项与冷恢复行为。

**E2本次实际证据（P2/P5）**：

- `debug-slice272-completed-output-e2.mjs`从真实C失败记录开始，RED [zitod0](../build/slice272-completed-output-e2-zitod0/result.json)证实末尾容器缺失不被恢复。修复后一次GREEN [4PLUZ1](../build/slice272-completed-output-e2-4PLUZ1/result.json)：三份实际付费回复全文作为前缀保留，仅追加`]}`；不完整字符串、悬空逗号和内部语法错误仍拒绝。
- 实际core `revalidate_role_reply → run_ready(workIds=[原审核])`、真实角色执行器、隔离store得到`evidence_ready`，派生结果`82ece157…`；未改原回复，旧3次失败/调用费用可追踪，原草案和其他任务状态逐项未变。冷重建core保持结果，不自动继续其它任务。该门不是完整Product Run的父级交接或整份Plan验收。
- 共享影响检查增加显式`allowOuterContainerSuffix`策略，默认关闭；只在军表Adapter通过`status=completed`检查或持有专用完成失败原件时启用。新边界单独RED [ac3XXF](../build/slice272-completed-output-e2-ac3XXF/result.json)→GREEN [wmjNnf](../build/slice272-completed-output-e2-wmjNnf/result.json)：默认不补、完成回复两入口同结果、incomplete原件无恢复资格。未重跑已通过core流程；新策略保持该流程已验证的完成回复路径。
- 三个源码：`secure-provider-runtime/provider-response-outcome-v1.mjs`、`roster-strategist/roster-workflow-read-role-v1.mjs`、`roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs`。脚本`--completion-policy-only`只补新增完成状态边界。
- 全部0Provider/0Native/0生产写，C原workflow逐字节不变。角色消费成功不批准Plan、不关闭地图到达等其它义务、不证明策略充分、不恢复真实C。E2整体、E3/E4/E5仍待。

下一工程交付仍是现有Run→角色输入→typed控制→父级汇合→作者的固定/可改权限和当前Plan/Skill/来源可达性核对，复用C30/C31已过局部证据，只补交汇处产品单步。不用本次语法恢复替代该交付，不跳过B语义与D角色交接工程门。

### E2/E3父级交汇实际施工（2026-10-29，接上节）

不是继续修旧实验；本项核对新架构规定的两个交汇口，发现并修复同类不一致：

1. 单域`returnInvestigation`明确交付`authorCandidateRequests`，但多域联合决策只传`domain/facts`摘要。`Run.advance`真实请求捕获已复现：有原D的typed拒绝，却没有对应作者控制字段。
2. 原作者输入`40fdbb85…`虽然带有该字段，共享`projectRosterIncomingAuthorContextV1`却不识别`author_candidate_input_return`，没有生成当前作者职责投影。它对其他回交类型已有历史/当前分离；本类型漏接。这里证明接口缺口，不声称它是所有策略失误的唯一原因。

统一后的数据传递：

| Producer | 共享边界 | Consumer及权限 |
|---|---|---|
| 原Native拒绝＋确定性编译器typed回交 | `projectRosterExperimentControlReturnsV1`沿原报告→原work/result精确来源取值，不解释摘要文字 | 控制决定回作者；事实仍未获策略批准 |
| 产品core已解析、已读取的当前`role:`来源 | 新`projectRosterAssignedAuthorControlsV1`只处理当前策略作者，按来源去重，不扫无关历史 | 单域与多域作者均收到相同控制字段；事实角色不因此获得选军表权 |
| 已验证typed候选回交＋当前完整草案 | `candidateOwnerReturnContext`按现有owner输入模块投影 | 当前：原候选、原生拒绝、当前固定/可改权限；历史：旧方法请求/指令/观察原件 |

未增加模型角色或另一条prompt流水线；本次只是既有Run入口、既有控制投影、既有作者上下文三处接成一条。旧方法不再约束新作者，但原问题、负面事实、预算目标与固定表限制没有被删除。候选选择/Plan修改仍由作者提出并走Native/联合提交，不由工程代选。

**工程证据与限制**：

- `debug-slice272-group-control-e3.mjs`：第一次是夹具`map(structuredClone)`错误，修正为单参数；随后实际RED [FNXi7g](../build/slice272-group-control-e3-FNXi7g/result.json)→一次GREEN [tezeaj](../build/slice272-group-control-e3-tezeaj/result.json)。同产品Run/core/角色输入捕获联合作者；原Native拒绝、当前整表/Plan到达，冷重建不重复作者、不改稿、不批准。0Provider/Native/生产写。
- 该夹具使用原D的真实来源，**注入多域调度拓扑**并裁去无关工作；原证据目录、原件和绑定保留，原D字节不变。它不是恢复原D生产、不包含完整Native场景恢复，也没有注入一个“成功Plan”当真实产物。单步止于作者请求边界。
- `debug-slice272-candidate-owner-e2.mjs`：真实作者输入RED [UWts33](../build/slice272-candidate-owner-e2-UWts33/result.json)→GREEN [jE8NVB](../build/slice272-candidate-owner-e2-jE8NVB/result.json)。原生拒绝及原候选不变、旧任务归历史；固定表仍`preset_immutable`，事实角色与伪造origin不获作者回交权限。0Provider/Native/生产写。
- 后一改动只改变既有作者上下文投影，采用独立定点门；先前已通过的多域调度/冷恢复命令未重跑。该脚本的诊断断言随当前/历史分离调整，但没有宣称最终组合已整轮执行。
- 新共享投影的历史资格边界单独用`--assigned-scope-only`注入：OHPp4L RED证实仅匹配bindings会将历史读当当前控制；第一次修正MIYc1V又误向原始目录索取只存在于core解析输入的`validity`，这是真实工程分层错误，不归咎模型。改为消费core解析输入的current资格并核对原目录/工作绑定后，[SWSE14 GREEN](../build/slice272-candidate-owner-e2-SWSE14/result.json)：历史不转权限、当前来源保留、别名去重、事实角色不扩权。三次停止于这一具体新边界，未重跑旧通过门，0Provider/Native/生产写；本次新增的风险在工程阶段修掉，没有带入真实请求。
- 修改源码：`roster-workflow-experiment-owner-v1.mjs`、`roster-decision-workspace-run-v1.mjs`、`roster-workflow-strategy-owner-context-v1.mjs`。两脚本均只为具体交接缺口，不新增无关测试或全量构建。

**下一个交付物**：补余下E2角色读取/当前事实边界与E4理由充分性，再把作者返回→联合提交/保留→受影响复审接入E5工程单步。已有通过前缀复用，不为了报告重跑。B r8/C r14/D r18仍停，不发真实请求；这些工程证据不能计为模型理解、策略改善、完成军表或新对局。

报告Ticket/Slice/P子项、工作单、修改文件、工程证据、真实证据和剩余项。把“设计完成”“工程闭环通过”“真实模型可用”“战略改善”四种结论分开。

所有单步记录保存脱敏prompt和公开决策理由，不保存/展示密钥或隐藏思维链。最终P6可视化仍须来自最终真实流程；本设计表不替代它。
