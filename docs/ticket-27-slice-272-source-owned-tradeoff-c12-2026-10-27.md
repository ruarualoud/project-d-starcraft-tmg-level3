# P1/P3/P5：来源事实与实验取舍分工（2026-10-27）

## 当前结论

T27/S272，针对真实203修改产品接口，207已实际通过来源/操作提交。PID54156在208–209完成第三次价值审核并exit0，结果rejected；没有活动请求，不再续同一审核循环。工程接线有进展，策略问题准入、实验和最终产物仍未完成。

T27 5/6、T23 33/36，剩余S272/S248/S249/S250。工程11/12、正式Plan0/6、新对局0/12均未增加。原A/B和B r23/event12227保持暂停；当前隔离输入仍是870矿115气、Plan r4，不能当作新2000分产物。

## 具体反例与根因

`build/slice272-native-design-owner-c12-FgFdWQ/reply-203.json` 同时存在：

- `rulePremises` 正确写出Medpack是movement/active，Life Support是any/reaction。
- `acceptableCost` 却写Life Support/Medpack reaction；`rationale` 又把所有备选说成与Assault不同阶段。
- 修改成“假设”只降低断言强度，没有修正错误规则或说明资源取舍为什么值得。

旧接口要求模型在字段与自由文字重复拥有规则事实，字段一致性检查无法阻止另一份文字漂移。审核的来源核对仍有必要，但不能把搬运确定性定义的工作持续交给模型。

## 产品修改

新作者合同v5，策略角色输出合同1.21.0：

1. 能力使用比较使用`native_resource_budget`：作者填写场景条件、假设的玩家预算、最大承诺支出，按真实actor/definition选择备选，明确假设时机、可用条件与保留它的策略用途，再论证优先级。
2. 同一个Native来源生成能力名称、类型、时机、费用。作者不再抄`rulePremises`或自由`acceptableCost`；多余字段按闭合合同拒绝。
3. 确定性检查来源身份、具体阶段与Any兼容、同资源及预算能否容纳选择。预算与备选都是假设，不伪造支付、触发、未来可用或互斥回执。
4. 提案准入和公开方法入口拒绝旧重复事实接口；产品协调器只给原作者一次明确的新接口任务，不重购旧审核、不重置历史。作者可修问题、保留或结束无价值比较，不强迫改表。
5. 价值审核读取同源事实和作者原始优先级/备选用途，仍须判断目标、代价、结果判别价值。已有“所有结果均不改变选择则拒绝”检查保留。方法与后审复用已批准的同题标准；不因此放行任何结果或正式Plan。

这不是天然语言语义全自动证明：作者仍可能在理由或其他字段写错事实，审核仍可能判断错误。真实调用必须继续检查；本次门禁不能证明策略合理或优于旧策略。

## 一次红绿门

脚本：`scripts/verify-slice272-source-owned-tradeoff-c12.mjs`。

- RED：`build/slice272-source-owned-tradeoff-c12-zIcP1Y/result.json`，旧接口无法接受来源选择，要求模型抄写断言。
- 修后唯一GREEN：`build/slice272-source-owned-tradeoff-c12-i65ncx/result.json`，PID36209 exit0。
- 覆盖：Any接受Assault假设；Medpack不能假设Assault反应；其Movement来源仍为active；额外规则字段/不足预算被拒；203交原作者而非再审核；产品只排一个任务、不派方法、不重复排队；无决策分歧的实验仍被拒；完整策略角色Schema可加载；原工作流字节未变。
- 输入中的策略预算/备选是明确标注的测试注入，不是模型产物、支付证据或策略改善证据。0模型、0Native动作、0原断点写。旧通过门均未重复运行。

## 真实逐步执行

PID36735：同`FgFdWQ`产品Run的`--decision-owner-return`，只观察新接口作者任务及其既有局部纠错。原始请求/回复/费用保留，不执行Native实验或对局。启动时原工作流无活动待发请求；历史superseded任务中的旧pending记录不视作在途。

### 实际204–206：新字段送达，但旧操作入口仍混合

PID36735已exit1，正常三轮停止。204缺少操作元字段；205补充不完整且同时要求调查/重设计；206保留`disposition=investigate`却`nextInvestigation=null`，仍未提交合法重设计。无实验、无Plan改动。实际请求已包含v5和新代价结构，因此不能说“新代码没加载”。但作者继续复制旧错误时机段落，未通过语义验收。

请求204仍443202字符；大块来源包括能力目录、预算分支和工具目录。这是实际规模，不宣称已提速。旧提案文字继续主导作者，并不等于所有冗余都已解决。

### 操作入口的实际工程缺口与修复

现有`roster-comparison-control-command-v1.mjs`已经能将`operate/redesign`编译成唯一无编辑操作，但激活条件依赖少数错误码；混合错误时不启用。首个新作者任务也没有提供可继承的问题账本，于是再次给了可同时填写调查/重设计的旧大对象。

修改为按实际比较操作选择协议，不依赖错误码组合；新作者/价值审核回作者均携带实际已保存决策账本和来源引用，首请求即可进入现有互斥命令。没有新增第二个编译器，没有替模型选择操作。当前206通过一次版本化反馈恢复进入新协议，历史计数/费用/失败不清。

本次新增门`verify-slice272-comparison-command-entry-c12.mjs`：wzGV2T RED；xKpwvF仍失败，因复现输入用了206请求中针对不完整205的反馈，而非206停点；aMF3ZU已通过命令编译，但夹具误调用“旧回复重验”而非“新请求反馈恢复”。按已批准明确修复后的单次追加规则，boRAgE唯一GREEN，PID47521 exit0。0模型/Native/原写；旧来源代价门未重跑。

证明边界：合法互斥命令、完整账本、新入口、同角色精确旧停点一次恢复；语义/来源失败继续阻塞。没有把206原输出改成成功。

### 实际207与预算时机误拦截

PID47861已exit1。207实际采用`operate/redesign`，不再混合调查与重设计；说明互斥命令确已被真实消费。但新检查把Any-phase能力的预算预留误当成必须指定具体时机的执行请求，拒绝`assumedPhase=any`。这是本轮新增的过强工程约束，不是模型无法使用Life Support，更不是Native执行结论。

已修为允许来源本身是Any的预算假设，并正确标记其允许窗口与Assault重叠；Movement能力仍不能被扩大为Any，实际触发/支付/互斥均保持未证。定点GycJwu RED→4EADKt唯一GREEN，0Provider/Native/原写。旧通过门不重跑。原207文字和引用不改，通过同mapper的保存回复重验，不重买作者请求。策略理由仍需审核，不能由这次工程通过得出合理性结论。

PID52331已exit0，`result-207.json=strategic_scope_owner_returned`，原207成功重验且0新增模型请求；draft outcome为retain、applied=false、acceptanceGranted=false。只是合法提交，不是合理策略批准。

207本次121499units、模型延时22.919s、USD0.038543940。输入369284字符，比204的443202减少16.7%，不据此宣称整个流程提速或策略无损。

### 实际208–209：第三次价值审核拒绝，停止循环

208读取来源，209提交审核；`result-209.json`记录`assessment.status=rejected`、`reviewRound=3`、`mayDesign=false`。PID54156 exit0，无在途，不再派发同题作者/审核或重置次数。

- 结果判别性获supported：支持选择反应，负结果/无差异选择不使用；待测概率仍正确保留为experiment_measurement，不要求先测才准入。
- 目标项conditional，仍重复要求作者承认已经明确声明的零阈值偏好。不能将这条审核当作正确的“缺少声明”；源码入口已提供当前提案，问题是语义判断/职责仍没闭合。
- 代价项requires_revision：仍未充分说明为何任意微小的冲锋概率改善都值得放弃其他用途。这里的“理由是否充分”与“是否已声明偏好”必须分开。
- 审核仍认可“备选在不同阶段”的笼统说法，不能称审核事实语义已可靠。源事实投影正确并不保证模型整段理由正确；Any窗口重叠不能被审核文字改写。

下一工作不是再让作者原样声明一次或放行当前实验：需缩小审核职责到真正未决的策略理由，确定性保留已声明选择及源窗口关系；比较目的仍应明确条件、可取备选、观测量、收益/代价取舍与结果分支。只有新的具体实现/反例证据才能推进，不能自动增加第四轮购买相同审核。

208–209新增114622units／估USD0.027650520；本轮204–209合计646175units／估USD0.176838396。累计至209为18198459units／已知估USD2.116816980＋此前未知费用，非发票，未清零。无Native实验/对局，Plan仍r4，军表870矿115气，不增加正式验收数。

## 修改文件

- `roster-comparison-owner-choice-v1.mjs`：来源拥有的代价Interface与读取旧记录。
- `roster-comparison-redesign-v1.mjs`：v5作者合同，旧来源版本可读但不绕过新准入。
- `roster-comparison-value-review-v1.mjs`：准入同门、逐原句输入、一次作者交接。
- `roster-hypothesis-cycle-v1.mjs`：产品调度新接口任务。
- `roster-workflow-read-role-v1.mjs`：角色输出合同版本。
- `roster-comparison-control-command-v1.mjs`：首请求/混合错误共用现有互斥命令。
- `run-slice272-native-design-owner-c12.mjs`：观察产品真实新接口交接，不创建旁路决策。
- 两条定点反例脚本及本记录、CURRENT_WORK、根TASKS/MEMORY。

## Harness证据边界

`harnessLoopUsed:true`；targetGames=StarCraft；promptPackRoutes=局部战略作者→价值审核（已实际拒绝），方法设计未派发；harnessToolsCalled=既有产品requestDecision/来源读取/保存回复重验，测试为隔离调度注入；uiTraceEvidence=无新增网页验证；agentDecisionEvidence=203反例、204–207作者原文、208–209来源读取与审核；memoryTraceEvidence=保留原提案与工作单，不写战史；trainingTraceCandidates=0；rollbackOrDemotionRules=来源失败不准入、第三次审核未收敛停止、未测不能作负结论；userVisibleChecks=只报告已完成证据，不增正式验收数。
