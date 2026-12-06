# T27 / S272：保存菜单与候选所有权修复

## 本轮增量：参数诊断、Native失败明细、局部审核范围

**A的实际收敛信号**：event1660战略作者明确retain，nextInvestigation=null。其公开理由指出领头Marauder的三个点位条件见证支持原Plan的round-2目标；其它单位到达窗口不是该已采用主张的必要证据，保留optional_probe；不再授权实验，也不为过关做no-op修订。原固定9支/2000分军表不变。这是实际结束局部查证并作有依据保留的证据，不是Host代选；最新1703/r2仍后续处理，最终验收尚未通过。

最新结果（后续段落中的PID为历史）：A PID18471实际已到event1625/r2，来源重审已回交战略作者。B PID14348已安全退出，event1609/r0；本轮不能报告完整收敛。B最新合法私有候选1450分/余550，但作者再次组合超Core和Support的单位，已止收费重复，下一处理当前基案数值输入与现成原生补点分支的有效使用。

### 续跑中发现并修正的两个明确接缝

1. B1552：事实角色正确读到legal/1450/550，却反复引用`/receipt/audit/status|mineralSpent|mineralUnspent`。通用导航原先只列顶层且exactFieldHandles为空。新增从同一不可变Native原件列出同名叶字段的全部真实路径，不选择某个命中、不写值、不替换原引用；真正的来源读取/值一致性/覆盖检查不变。旧停点仅一次模型纠正。KjrMX1 RED→[RZxi5i GREEN](../build/slice272-native-leaf-navigation-c12-RZxi5i/result.json)，0Provider/Native/生产写；PID14348实际越过此停点并交回作者。
2. A1588：新的范围复核已经ready/fresh/依赖齐备，但其原父调查已移交战略作者，通用hold连复核也挡住。Journey又因为看见ready而反复空转。现在只为真实Host修复事件对应的来源复核及其来源检查单独准入，不取消父hold、不准许Native工具旁路；没有实际可运行任务则停止而不是空转。LzHm0n RED→[6BZCtz GREEN](../build/slice272-held-source-recheck-c12-6BZCtz/result.json)，0Provider/Native/生产写。PID18471随后真的发出复核请求并到1625战略作者，不只字段测试。

本轮观察时累计计费调用（旧账未重置）：A99次/8,168,596 provider units；B135次/9,394,751 units。相对本轮进入时分别新增12次/696,122 units和21次/2,203,030 units；A还在运行，以上不是最终账单或货币成本。本轮没有通过新产物，不能把费用/事件增加当作策略提升。

归属P1/P3/P5，服务P6。完整产品仍未验收；不能用下面三个工程门替代军表/Plan产物。A、B均从原新流程断点继续，没有恢复旧B209/E7Jbhw/A–F或对局。

### A1453：真正错的是绑定，不是搜索上限

- 真实请求已给出maximumStates=20000、maximumUnitActionsPerPath=6、throughRound=2。错误把`map_summary /receipt/missionMarkers`整数组绑定给两个单值坐标；编译器却抛`TEMPORAL_BOUNDS_MUST_BE_EXPLICIT`，模型反复修改本来正确的上限措辞。
- 修复源接口：时序模块拥有绑定许可和输入合同；编译/纠错复用同一诊断，列出具体非法argumentPointer，明确必须读取并显式选单值。保留原方法/原输出，Host不选坐标、不执行无效旧提案。仅旧无诊断停点可追加一次纠正。
- [真实输入RED](../build/slice272-temporal-binding-feedback-c12-7V8REv/result.json) → [唯一GREEN](../build/slice272-temporal-binding-feedback-c12-etXvqd/result.json)。0Provider/Native/生产写。
- PID95881原A续行，Goliath1→marker5实际得到round2/Movement条件到达见证，证据404/405。依然仅无对手干预的限定路径，非最早到达、全军时间表、未来控点或得分。

### B1384：规则拒绝正确，但错误反馈丢了算好的数据

- 重复守卫已拦真正相同的查询；原Native回执仅报Core，未送逐单位占槽/逐卡容量。Marauder大编制实际占2 Core，本候选总6、可用5；旧第二Factory候选瓦斯220、额度200。
- 在原Native拒绝位置附加已计算的constraintDiagnostics；不在适配器重算规则、不放宽合法性、不替作者选单位。端口原样保存并哈希，后继作者读同源诊断及其独立证据地址。旧三个失败回执完整保留，只用同一Builder/冻结候选重算失败明细；核对candidateHash、数据hash、status、code/detail一致才发布补充证据，不改原账。
- [RED](../build/slice272-builder-diagnostics-c12-gTw09e/result.json)；[数值、传递、发布、作者续接已通过的运行](../build/slice272-builder-diagnostics-c12-moU6kf/result.json)最终status仍failed：是测试最后一项构造的prompt节点漏`kind`，不是生产证明通过。修夹具后仅补[防续次门GREEN](../build/slice272-builder-diagnostics-c12-8I4TUQ/result.json)，0Native；前面已过断言不重跑。第一绿尝试实际5个限定Native审计，0Provider/生产写。
- 真实B新请求`a83577f500617f8bacc14a53b26a03b6527d5dce9284f361d9fc326f1b34908b`送入三份明细，作者回复`ff6a40ae39e16719fca389de7ac252e18de7b866eb98a4548447ff7ae4ac0f52`明确Core6/5并移除Marauder，随后新候选Native报第二Medic导致Support2/1，作者event1478据此再移除第二Medic。模型开始消费具体失败事实，但仍可能做错误成本假设；当前尚无正式军表/Plan提交，不能称稳定收敛或策略改善已证。

### A1564：来源审核把父任务误当局部覆盖目标

- 原授权明确只查询Goliath1/marker5，并禁止延伸其他单位；实际覆盖审核承认见证却把父级剩余7单位写入necessary_fact，方法修订于是开始Jim Raynor查询。这不是新的战略作者选择。
- 根因是既有predicateOwnership要求分类父`necessaryQuestions`，和authorized inquiry window冲突。修为按作者已选`expectedNewObservation`及`stopWhen`覆盖；父账本原样保留、明确未解决，只有战略作者可决定是否另开方法。不是直接把旧审查判成通过。
- [实际旧回复RED](../build/slice272-local-coverage-c12-1AwJmi/result.json) → [唯一GREEN](../build/slice272-local-coverage-c12-E0kBz6/result.json)：当前作用域、父问题保留、具体旧误审回交、无重放事实；0Provider/Native/生产写。已保存的未完成误委托走原调度器定点退役，真正完成的证据仍保留。
- A1586/B1521安全停稳后，**PID8781/8789同版原目录续行**，观察模型复核及新作者决定。仍正式Plan0/6、新局0/12，T27 5/6/T23 33/36/相关四片未完成。

本轮改动：temporal源接口/实验编译/增量纠错/旧停点资格；两Native失败附加数值及Builder端口；新builder-constraint-diagnostics只读补充模块、Run/Journey/作者续接；覆盖身份/前提窗口/旧误审识别；三个具体bug复现脚本及本报告、CURRENT_WORK、根TASKS/MEMORY。未安装、删数据、提交、推送或刷新官方数据。

harnessLoopUsed=true；targetGames=StarCraft TMG；promptPackRoutes=方法纠错/战略作者/来源覆盖；harnessToolsCalled=同Native Builder与bounded_unit_temporal；UI未改未验证；决策证据为上述实际请求/回复；旧记录与父问题保留；trainingTruth仍false；若出现改写旧证据、自动选战略或未授权扩域，停止该分支而非认可产物。

本轮归属 P1/P2/P3/P4/P5，服务 P6 真实生成。不是最终验收报告。
T27 5/6；T23 33/36；相关剩余 S272/S248/S249/S250 共4片。
正式 Plan 0/6、新对局0/12。旧原 B/209、E7Jbhw、A–F及对局未恢复。

## A：实际停止原因与逐步修复

源：`build/slice272-product-generation-v645-rXHPkv`，workflow `decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12`。

1. 进入本轮时 PID27169 已退出，Plan r2/event780。模型已正确选择保存菜单278的 finite index0；编译器却把保存证据也写成 `/value` 路径，触发 `ROSTER_WORKFLOW_EVIDENCE_NOT_READY`，未派发动作。
2. 修复：未来任务结果读取 `/value`，不可变证据读取原件根；不改变模型选择。冷恢复只修原作者工作单、当前来源和精确未派发失败均匹配的绑定，保留原失败与历史。
3. 原记录定点 RED：`build/slice272-menu-source-c12-lHyoZz/result.json`；一次 GREEN：`...-bjgx74/result.json`。仅证明编译和恢复，0 Provider/Native/生产写。
4. 同 A 续行 PID37196 暴露执行器第二处假设：它强制要求 `workId`，因此不认可已经读到的保存 Native 菜单。模型改用277原件仍三次拒绝，event818停。此前路径门通过并未覆盖此接缝，不能把它称为完整修复。
5. 定点 RED：`...-Astm4u/result.json`。修复执行器接受当前、完整、已读取的 Native 原件；历史、视图、非工具、子路径与未读取源仍拒绝。输入绑定记录证据来源。原拒绝、原选择与实际执行输入一致且新选择器通过时，产品只允许一次既有工具纠正恢复。
6. 执行器门 GREEN：`...-cbqhwn/result.json`。中间有一次测试变量重名导致加载失败，已改名后验证；不隐去该工程错误。已通过的两项旧门未重跑。
7. PID41622 同 A 续行，实际已越过开始回合与先手菜单，event898进入单 Marauder 到 marker5、throughRound2 的 Native 有界时序查询。查询未完成前不能报告到达成功；父节点沿实际成功回执收口，不计成多次独立动作。

## B：不是“增加工具后就解决了”

源：`build/slice272-product-generation-v645-KWiKq4`，workflow `decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f`。
本轮开始 event753/r0、55调用、2,805,071 units，正式草案仍空、无 Plan。

实际作者回复 `bc9e0dbf…` 口头说采用1160分基案，但 `mutation:null`；随后让事实角色自行补840分。事实角色重写整表并移除原三张卡，混用裸势力槽位与带卡候选容量。已有合法1750候选未被明确选择。不能把可查询候选说成已经提交的军表。

### 修改内容

- 战略作者在 `nextInvestigation.candidateQuery` 显式指定 `builder_audit` 或 `builder_branches`、基案证据编号（0明确表示当前草案）、单位增删和卡牌增删。
- `candidate_audit` 不能只用“填满预算”的自由文本委派。缺少具体选择回到作者，不让事实方法角色代选策略。
- 事实角色只发指定操作和技术性搜索参数。共用编译器从作者授权绑定原基案及增量；事实角色提交另一份完整表或更换基案会在工具执行前被拒绝。
- 未提及单位、升级和卡牌逐值保留；默认当前草案和保存候选不再混淆。Native仍负责成本与合法性，Host不选“更好”的表、不补卡、不凑2000分。
- 同一授权经过角色输入、预编译、实际入队、纠错子任务和冷恢复；旧已付费合同可读，不按新必填字段追溯否定它。
- 允许通过既有 `revise`＋候选选择先提交合法未满分军表与初步 Plan；最终满分与独立策略验收不放宽。

### 定点验证

原 B 回复/方法复现：`build/slice272-builder-owner-c12-mw5hjc/result.json`，4项 RED。
修后 `...-cTAMdm/result.json` 通过3项，余1项暴露对 nullable schema 的错误根级调用。
定点修正后仅补该失败项：`...-AW9fTs/result.json` GREEN。三项已通过检查不重跑。
期间一次 schema 缺少字符串长度边界的模块加载错误已修正，记录保留。

验证使用实际保存候选与明确标注的离线作者指令，实际传到 Builder 边界/同源缓存的仍是7支单位、三张卡；没有伪造合法性回执。
全部定点测试0 Provider/Native/生产写，不能算真实策略收敛证明。

PID49240 用同产品 v645 入口恢复同新 B；不是新建空表，也未手改模型回复、草案或计数。下一观察模型是否实际采用结构化候选、完成军表/Plan联合提交及Teach。

## 真实续行后追加发现与修复

### A 已取得有范围的真实到达见证

event899 的 `bounded_unit_temporal` 返回 `witness_found`：u_marauder_1 从 red-entry-1，第二回合 Assault 到达 marker5。搜索36个状态/35次动作尝试，固定“对手仅合法 pass/阶段选择”的前提；不是全局最早、未来控点或未来VP证明。结果交回方法及战略作者。随后 event1022 安全排空，Plan仍r2、未最终验收；不是失去原查询结果。

### B 已实际采用作者授权，但初版适配仍有错误

- event768：作者显式选基案138、六支单位的升级与新增Armory；event780事实方法仅提交 `builder_audit {}`。这证明新职责边界被实际使用，不代表所选方案达到2000分。
- event785：我新增适配直接复用了作者 `upgradeSelections` 字段，漏掉转为 Native `upgrades`。Native正确拒绝。旧空增量门没有覆盖非空单位变更，这是本轮测试范围不足。
- event791工具纠错暂时自行重写字段；event795实际Native返回合法1370分/剩630分/150气/6支24模型。保留原回执；它不是最终军表，更不证明最佳策略。
- 又发现工具纠错没有沿 `repairOf → experimentOwnerId` 继承作者授权，存在事实角色重选的风险。已安全排空B至event842，不让缺口继续消耗请求。
- 修复后作者单位→Native单位复用**正式改表同一投影函数**，不复制另一套映射；方法纠错、工具纠错沿显式所有权继承原查询，实际编译与预检一致。原已执行错误及旧格式保留，不倒改为“当时正确”。
- 两项真实复现：`build/slice272-builder-projection-c12-YOkk0E/result.json` RED → `...-qAETs9/result.json` 一次GREEN。
- 在实际调度入口继续发现 `assignment.workId` 与保存 `work.id` 的差别会丢失继承；原实际inputRef复现 `...-fRaWHg/result.json` RED → `...-xFSCdR/result.json` 一次GREEN。原两项已通过门未重跑。

PID55552 曾续到B event893；随后安全排空。A/B从已保存边界用同版代码继续，PID分别57856/57863。不重算A到达见证，不重放B1370合法审计，不重置旧账/失败/调用数。当前正式Plan依然0/6。

## 验收和风险边界

### B event936：卡牌份数不是集合，已修后继续

PID57863退出0，r0/event936：作者明确选择第二张Factory，增量层却将任何重复recordKey报为`ROSTER_WORKFLOW_CANDIDATE_CARD_ADD_INVALID`。事实纠错继承同一授权后重发三次，未进入Native；不是模型无法修字段。正式Builder本来按每个数组元素创建独立cardInstanceId，Unique规则单独限制份数。因此错误在新增增量适配，不在原生Rules。

修复`projectRosterCandidateEditsV1`按列表逐份增加/移除，不去重、不替作者删第二张卡；Unique、费用和槽位仍由正式原生审计决定。产品对旧失败只核验精确保存输入、当前绑定、未执行与第3代停点后开放一次修后恢复，历史不清零。没有改原作者请求。

定点证据：`slice272-card-multiplicity-c12-cfv9G2`两项RED；`dJnQ1K`恢复资格GREEN，但隔离测试错误地禁止了内存存储；`pnb28b`已实际通过“保存输入→增量→产品执行器→原生Builder”和直接Builder的逐值一致性，真实结果为`illegal/ARMY_VESPENE_BUDGET_EXCEEDED`，不再是重复卡错误。末尾测试又错误要求移除首份后数组顺序回到原位置，已纠正；按具体修后续验授权仅跑该断言`6aAhfy`GREEN，0新Native。两个测试夹具错误均保留记录；已过原生/恢复门不重跑。合计3次原生审计、0Provider/生产写。

PID67300使用原B产品入口继续；下一必须让真实超气结果交回作者改选，不能把负面Rules结论修成合法，也不能称已出2000表。A PID57856继续原限定时序查询，未重启。当前仍正式Plan0/6、新局0/12、T27 5/6、T23 33/36、余4片。

### 修后真实交回，不以单测代替

- B event957：原授权候选实际Native `illegal/ARMY_VESPENE_BUDGET_EXCEEDED`；960–963沿同结果收尾旧纠错父节点，不是4次额外审计。event1009事实方法`strategy_required`，不擅自删卡；作者event1042保留四张原卡、选择矿物增量后再次审计，event1057真实`ARMY_SLOT_CAPACITY_EXCEEDED:Core`。新的负面候选结果可正常回交，不再卡在重复Factory工程错误；尚未正式军表/Plan提交。
- A event1058/1069：marker3/marker1各自Native `witness_found`；对应回交1061/1072不是额外搜索。作者event1218选择`retain`：marker1第2回合Assault、marker3第2回合Movement，和marker5一起作为条件证据；不声称整军同时占点或未来VP。明确不再授权此局部调查，保留范围外可重开的假设，后续仍需独立审核。
- 待观察的工具反馈质量：B正式拒绝目前仅返回`Core`类型，没有已计算的used/available数量；这是反馈粒度不足的具体候选项，不等于Rules算错。若作者仍无效试错，优先源端输出已经计算的确定性约束，不能用Host代选或手算另一套规则。此项本轮尚未改代码/验证。

### B出现真实重复，已即时排空并补参数级守卫

event1042和1120的candidateQuery逐值相同；1057和1137的候选八支单位/四张卡/升级完全相同。作者仅把理由改写为“非Core矿物增量”，实际结果仍Core超限。旧守卫比较问题/理由字符串，未比较结构化选项，故被换措辞绕过；不能称为策略推进。PID67300收到SIGTERM安全排空到event1182，下一作者ready，无在途调用。

本次在原调查续接合同中补送同所有权、当前来源、已完成的Native审计证据；作者重发同一builder_audit基案及增量即返回`repeated_answered_candidate_query`，给原结论引用和可用操作边界。未执行/未知/过期来源不冒充已有答案，真正不同候选仍允许。Host不修改方案、不选分支、不降低2000目标。

实际两轮记录定点`slice272-repeated-candidate-c12-MwnMVw`RED→`VWT4Xd`唯一GREEN，包含真改选、无已完成结果及过期来源反例；0Provider/Native/生产写。当前只识别同一结构化query，不宣称解决所有语义等价重述或已改善模型策略。PID77724用同B产品入口从event1182续行，观察作者是否实际改变选择。A57856未重启；已审过前一组单Marauder条件证据，随后由父任务明确授权u_marauder_2→marker5的另一个有界查询；不是重做原Marauder1。

### 实际消费接缝与隔轮循环

真实request `6f0d28dc…`已带v2续接合同和当前Core否定证据，但消费者仍只选v1，这是本次新增改动漏改的接缝，不隐去。B77724再次安全排空至event1218；m8sxPn RED→0zvb7P唯一GREEN，回复处理通过共用读取函数接受实际交付v1/v2，未知版本不猜，旧门不重跑。

同时event1204重新选择event870的“第二Factory＋Academy”同一候选，此前957已经超气。仅比较最近一次不能防隔轮回退。续接合同扩展为显式控制祖先链、同源当前、同作者授权的已完成Native audit索引；queryKey只作工程去重，模型不用生成哈希。未执行、未知、过期或其他来源的结果不入已回答集。qoSuse RED→padKII唯一GREEN（实际event1204与870/957；该结果旧sourceEvents标签未随新mode更新，代码已纠正，不重跑门）。原“无已完成证据”夹具同步清空新增索引，不把只删最近一项误作全部证据不存在。

PID82923同B从1218继续，原已接受1204选择不倒改；其既有结果可被缓存复用，下一新作者必须看到完整已回答候选索引。A57856仍在1342的Marauder2到marker5查询；未完成前不提前报告结果。正式Plan仍0/6；调用量上一次观察A72次/6,361,839 units、B91次/5,136,508 units，均累积账未清零，不是本次增量费用。

最新实际观察A1416/B1303：A384已返回第二Marauder条件见证，作者1413继续授权Goliath1单单位查询；局部retain没有结束宽泛的父问题，需关注调查范围和有效收敛，不提前称完成。B1292真实请求带2个已回答query索引，作者去掉第二Medic，7支新候选与旧8支不同；仍待规则审计，其公开理由误称Marauder为Elite。参数去重不等于纠正策略/数据理解，后续具体占槽诊断缺口仍有价值；不能以本轮修复宣称模型已会稳定写满2000。

- harnessLoopUsed: true；targetGames: StarCraft TMG。
- 路由：战略作者 → 明确候选查询授权 → 事实方法 → 同 Native Builder → 事实回交 → 作者选择/联合提交。
- 本轮无 UI 验证；所有记录仍 `trainingTruth:false`，不写真实对战记忆。
- 若新授权遗漏、改变原候选或改变模型选项，停止该链路并保留原记录；不得默默补齐或批准。
- 尚待：真实 B 采用与收敛、A 有界查询及来源审核、最终 Plan 发布、中文完整逐步报告和后续实验。当前不宣称稳定无人干预生产。
