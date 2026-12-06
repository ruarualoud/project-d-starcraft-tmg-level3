# 军表／Plan稳定性与中断对局：统一修复验收卡

日期：2026-11-08。归属 T27/S272 P1/P2/P5/P6 与 T23/S248；不新增 Ticket 或完成率。用户要求先完成原因→方案→影响面→历史无损验证设计，再修改。本文记录当前证据和实施顺序，不是全部完成声明。

## 当前边界

- 当前仅工程诊断、设计及针对已证实错误的离线修复验证。生成、模型调用、对局和自动 watcher 保持暂停；不重建原房、不清旧计数、不重买已付费回复。
- 原 B r23/event12227、已 accepted 的军表/Plan、原始请求回复、费用、对局权威记录不修改。改变生成要求须创建后继任务/修订，不能伪造历史执行。
- 只测试本次影响边界；已通过 E297–E300 等证据按原范围复用。测试从真实记录/产品工厂生成，模型可注入，Host/Native/存储/调度不可替代。每次相关改动只验证一次，失败区分产品与夹具。
- T27 5/6，P0–P6 3/7，T23 33/36；剩余 S272/248/249/250。

## 1. 原因与证据

| 项目 | 已查明的原因 | 尚不能声称 | 原件 |
|---|---|---|---|
| 达拉姆120/200气准出 | E177按用户允许有理由剩气，取消E175强制满气；补气机会比较留在审核文案。实际 reviewer 要求80气内追加/替代比较，但 final-fact-policy 将 strategy_advice 设置 blocking:false；生成没有独立完成这项用户要求 | 不能说是旧代码回滚；不能说80气一定有无需取舍的合法购买，须Native审计 | build/r1-battle-matrix-e242-AcuVPu/r1-daelaam/accepted.json；workflow decision-e45879fa-bf03-45ca-ac7b-e12016ace092；final-review:r3:component_choices:check:5；结果 eb10a683a9adc9437a9ebb37841897d219af2f6652b29fe0014b01a831042c23 |
| 空表r15重复候选查询 | 同一返回任务同时承担“解释已查候选为何不采用”和“补齐全军表”义务；本地retain被全局未完成校验阻断。E301已修部分源码但尚未通过正式后继/冷读 | 不能把工程局部作用域问题当所有模型重复的唯一原因；1980候选被误读为1920另有输入冗余/模型理解问题 | build/slice272-duplicate-construction-e300-Fjinne/real-stop-diagnosis.json；build/slice272-construction-inquiry-scope-e301-aXHbIU/red-result.json |
| 固定表r2有限联合到达 | 原查询采用E295进程，期间磁盘代码已变更；约20k状态搜索耗时很长。进程版本与文件版本不能混称 | 尚未得到Native最终证据，不能说不可达或当前修复已生效 | build/slice272-p4-fixed-experience-5ejpFx，原production-e295 |
| R1-DS r387 R5 Assault | ACTION_SELECTION_THREAT_CLAIM_CONTRADICTS_PROJECTION误判否定证据句。原话“No queried Run endpoint is proven outside every current-round Marine fire band”明确未证明安全；正则同时看outside和fire band，不识别证据否定 | 不能通过删掉全部事实校验解决；本次未证明其他自然语言判定全正确 | choice-b8ef1960dee7a98c875a644d6a8dea3ee4ab8e001684e4f8f6a3fcbde71e69d4，rejectedAlternatives[1].reason |
| Known r398 R5 Assault | Medic冲锋已声明/掷骰，当前仅强制resolve_charge。有限队形搜索unknown，反馈要求模型改意图；重复同意图终止。模型确实曾换锚点，仍没找出落点 | 未证明真无合法摆放；必须复现当前Native输入，区分求解覆盖不足与真实无解，禁止Pass替代 | choice-b44a4f9ba2563ca08c1377870f9bfb7e4949ee71007ec3ac8347419a1930df1d，query receipt d4cf5b12b70d884b43be4aa046611882ee1931e409d183647fb77a8097bf6bce |
| K3 r116 R2 Assault | action请求provider_failed_after_possible_egress；KIMI_BATTLE_PROVIDER_FAILED，usage未知；runner未持久化最终停止导致running陈旧 | 旧r90失败不是此停点；泛型错误无法确认网络/进程/输出原因，不可谎报已定位服务商根因 | provider-attempt-7b5e892ff2b3f6eced1ac3b95f7afa70506b514bdf774c49d63e42ac0105860d，2026-11-07T09:58:31.676Z |
| Daybreak有效r13 R1 Movement | job正常返回paused/EXPERIMENT_DEEPSEEK_QUOTA_PAUSED，runner只特判DNS暂停，其余暂停被计成无进展，三次后High | 不代表当前额度仍耗尽；不得删除quota标记擅自恢复 | r1-daybreak有效分支的driveJob与failureAccounting |
| 达拉姆对局未启动 | 队列要求前组终局，且另一个watcher把已创建未结束的故障房占作并发槽；容量条件与实验先后条件混在一起 | 有空槽不等于获准跳过前组验收；不自动更改实验顺序 | build/r1-battle-matrix-e242-AcuVPu/watch-daelaam-release.mjs、queue-daybreak-e260.mjs |
| 版本管理 | 活动HEAD aa4e3aca/2026-10-24；1239条未提交路径，其中119 tracked改动、1120 untracked。已运行进程、磁盘代码、Git版本无统一可追溯清单 | 未发现具体reset/merge覆盖已知修复证据，不能把所有重复bug归咎Git回滚 | 当前Git只读清单，待保存 scoped source inventory |

## 2. 方案与责任边界

### R1 生成完成义务与策略审核分离（先修补气）

- Native负责当前气预算、候选追加卡价格/限制/完整军表合法性；Host从当前候选和冻结资料查询可追加项，不能只凭菜单价认定可买。
- 作者负责选择追加、有限替换或有理由保留。补气先考虑不删除已有单位/升级/卡的追加；不要求一定凑到200，不强迫改变策略，也不要求穷尽替换。
- 这项用户要求以工程生成任务完成：当前军表的真实选项已送达→作者作出选择→若改表走Native审计及联合Plan修订→一次收尾。不是新增战略审核角色。
- final-fact-policy保持只否决当前事实严重错误。策略优劣建议不阻塞；但是“尚未执行明确要求的资源选择步骤”不能伪装为策略意见已经处理。
- 固定表入口只记录预算/用途，不改表；已accepted旧稿保留原样，后继修订有独立版本与依据。事实无变化/只改Plan不重复追加查询；军表变化才重新核算差量。

### R2 查询返回、建设继续、准出三种完成状态分开

- 查询返回可“采用/有依据保留/确有新问题”；局部保留不等于全军表完成。由外层Journey消费一次后继，带当前完整Plan、Native预算、未完成义务和已有结论。
- E301已有改动先完成真实产品路径验证：本地retain→自动建设后继→冷恢复同一任务；相同请求只读取已保存回执，不清失败计数、不重放Native。
- 相同候选预算的所有输入应由一个Native投影产生；E285无损输入压缩缺口继续单独标记，未过不称已加载。固定表/现写表使用同一角色职责，仅编辑授权不同。

### R3 事实断言校验按主语、时态、证据状态工作

- 对DS保存的公开回复修正“未证明安全”被识别为“安全”的确定性误拦。限定证据否定短句，不吞掉同段独立的肯定安全断言。
- 同一函数用于Planner、Action、formation、保存回复恢复；补充精确真实误例及相反事实例。无证据/预测/条件性表达不自动判安全，也不直接判与当前位置矛盾。
- 验证后首先本地消费已付费原答；不能让模型再花钱重说这段相同策略。

### R4 强制动作的有限求解闭环

- 先捕获Known r398权威Envelope、当前LegalSpace、已掷骰/移动上限、全部底盘与地形、实际意图；在隔离只读来源的产品查询→preview路径复现，不改原房。
- 查询与执行共享Native合法性。偏好锚点/紧凑等只作排序，不把偏好当硬合法性约束；必要时保留当前意图并扩展候选搜索，返回已验证见证或有限未找到及覆盖诊断。
- 只有Native正式无解/失败结算才允许失败动作；unknown绝不当不可达。强制resolve_charge没有Pass，不能用LLM换意图无限重试逃避工程求解。
- 该项根因须由上述捕获证据进一步区分；在明确前不改规则或增加任意搜索预算。

### R5 统一停止/恢复结果，避免假无进展与假运行

- 区分progress、paused（人工/额度）、transport_wait、provider_outcome_unknown、engineering_blocked、completed。外层runner接到pause要持久化并返回，不再次drive，不消耗engine-no-progress次数。
- 新鲜DNS退避维持既有语义；真正完成但没进展仍按既有三轮停止。旧失败accounting不能豁免当前High。
- K3请求账记录已发送/完整回复/未知、错误安全分类、已知用量；未知不自动当未调用。保存答优先复用，确需新请求沿统一显式恢复，不静默重复收费。
- 队列分开进程容量与实验依赖：故障房不假装运行占CPU，但依赖未满足要显示具体故障/等待。只有一个调度者可持有同房驱动；退出必须落停止状态。

### R6 代码可追溯性

- 保存HEAD、branch、当前dirty集合以及本项文件修前/修后内容hash、实际产品入口/证据版本；这是开发记录，不新增运行时hash准入。
- 本次只改对应责任文件；已有119/1120混合改动不批量提交、回滚、覆盖或“整理”为一个假原子提交。用户未再次要求提交时不提交。
- 修前、修后、运行中加载版本分开；工程门通过前后续生产不启动。最终统一启动必须写入实际源码清单，已付费历史按原合同消费。

## 3. 消费端与影响面

| 范围 | 具体生产/消费端 | 必须覆盖 |
|---|---|---|
| 资源选择 | roster-workflow-readiness-v1；roster-final-fact-policy-v1；roster-decision-product-journey-v1；workspace-run/read-role/construction编译入口 | 首次、改表后的更新、固定表不改、保存答恢复、最终发布；Web/CLI均走Journey |
| 局部返回 | roster-construction-inquiry-return-v1；roster-workflow-read-role-v1；readiness；workspace-run；product-journey | 原真实返回作用域、retain后自动后继、重启只消费一次；继续带未完成目标 |
| 威胁事实 | live-flash-decision-port-v1 inspectStarcraftTmgFormationThreatClaimsV1及其Planner/Action/formation调用点 | 否定证据、当前肯定错误、同段混合语句、原保存Action回复 |
| 冲锋摆放 | legal-formation-search-v1；spatial-action-query-runtime-v1；live-flash-decision-port-v1；Native preview | 同一真实状态与骰子、偏好不改变规则、有限未知不写失败动作、合法见证执行一致 |
| 停止/恢复 | completed-drive-progress-v1；run-ticket-23-slice-248-agent-agent-web-v1；K3 provider stack；外层队列 | 暂停不再drive、未知费用保留、故障与陈旧状态可见、真实无进展仍停止 |

## 4. 历史无损验证与顺序

1. 保存本项版本清单与原件摘要hash（只读现有记录，不复制整个build）。
2. R1/R2先明确可调用函数与真实存储形状，复用现有工程夹具，只替换模型公开选择；证明外层后继与冷恢复。未过不能恢复生成。
3. R3真实原句先红灯，源码改后同门一次绿灯，包含确实错误事实仍拦的对照。之后证明原Action消费而非重新请求。
4. R5用真实paused job验证runner只退出一次；当前High/旧暂停不能相互豁免；恢复不清账。K3完整错误原因若历史未存，记录缺件，禁止补造。
5. R4真实r398查询/preview定位后再改。验证仅此边界，不能顺带重跑整局或全量性能。
6. 对受影响的旧稿/原断点/原账做前后字节一致检查；当前待办不因历史已accepted被抹除。工程通过、模型真实收敛、对局完成分别报告。
7. 全部相关High闭合后，才按用户指定顺序恢复已暂停生成/对局；需新模型判断时另记实际输出、用量和版本。当前不开始生产。

## 实施记录

- 本文在本轮源码改动前创建。已完成只读原因分析，代码修复与工程准出尚待下方逐项登记；未增加完成数。

### 本轮实际结果（工程准出范围，不等于恢复生产）

| 项目 | 实现与验证 | 未覆盖边界 |
|---|---|---|
| R3 R1-DS误拦 | 真实r387原付费回复先复现失败；共享威胁谓词只剔除否定安全证据短句；肯定错误断言及同段独立错误断言仍拒绝。一次绿灯7项，原回复/关系图不改 | 原房保存Action自动复用→preview/apply尚未执行 |
| R5 Daybreak暂停 | shared分类与真实runner已修：paused退出，fresh High保持blocked，不新增无进展计数；旧暂停不能豁免新卡死，DNS退避不变。一次绿灯5项，runner语法一次通过 | 实际runner落盘退出/冷恢复待验；K3与队列未改 |
| R2 E301建设交接 | 复用已有5源码修复，正式Product.handle走到局部retain→实际construction-after-inquiry请求，完整Plan和80矿缺项保留；冷恢复仅一个后继，原r15字节不变。0真实模型/0Native，1注入 | 真实作者完成2000矿尚未证，不将隔离注入当策略产物 |
| R1补气 | 查清E175→E177→E221政策和实际审核放行；已设计独立的Native选项/作者选择完成义务 | 尚未实施全消费端，不能称80气问题修好 |
| R4强制冲锋 | 核对底层有Native距离/横截面失败证明，finite unknown不能代替。当前仍仅unknown | 需原r398 Native求解/preview定位，不猜无解 |
| R6版本 | 保存修前HEAD/dirty清单、本轮3源码修前字节、精确patch与修后hash | 未提交Git，未把历史混合改动当本轮修复；正式运行加载版本清单待续行 |

证据根：build/systematic-repair-20261108/。
- r387-red.json、r387-green.json：真实误拦红绿。
- pause-red.json、pause-green.json：真实暂停分类红绿；runner额外只做语法检查，未冒充端到端。
- construction-return-answered-budget/product-result.json：正式产品后继/冷恢复通过。
- construction-return/product-result.json：首次夹具失败保留。注入把“2000目标是否达到”仍列required/unresolved，实际Native1920已回答“否”。修正为已读853号来源支持的否定答案后再验；不是新产品修复，也未重跑旧通过门。
- version-before.json、scoped-changes.json及三个.patch：本轮边界可追溯。HEAD差异包含历史，不是本轮diff。

下一顺序：完成补气选择的生产者/消费者合同与工程门；定位Known强制动作；完成Provider、停止/恢复和队列外层门；相关High闭合、统一版本后再续行。当前生产/对局保持暂停。E301已证边界不再标完全未验。

### R1实施前接口细化（本次恢复）

- Run.prepareContext 从当前冻结 Builder 审计枚举未选、单张可追加卡，并逐项调用 evaluateRosterCandidate；保存完整原生审计，作者材料只投影准确成本、合法性与原卡全文，不让模型填事实。
- Run.readiness 返回独立 generationRequirements/resourceChoice，finalAssessment 必须检查其完成；不把留气判规则非法，不改变 fact-only review。
- Journey.prepareRosterProductNextStage 在无其他活跃作者且机械建设完成时派发一次资源选择，复用策略作者的 revise/retain/investigate。正式首次、修订、保存回复均走既有作者接口。
- 完成仅来自实际已应用的该任务/明确后继的决定。查询或 record_facts 不算完成。只改 Plan 可复用同军表/地图/规则的选择；改军表后按新候选核算。追加购买仍经原生审核与 Plan 联合提交。
- 固定表免除购买步骤。已accepted文件只读、不撤销历史；后续需要同产品新修订，不改旧结果。
- 定点门：原达拉姆120气存档复现缺少完成义务；隔离同Product真正请求资源作者→注入保留选择→正式收尾/冷恢复，另测未完成查询、错误身份不算选择和固定表豁免；无真实模型。

### R4原停点定位与修改（实施前）

原r398已复现89个摆放全部SELECTED_SPATIAL_PATH_MODEL_COLLISION；目标逐个生成额度在直线路径验证前就被消耗，16个已有绕路请求也未给出见证。前例阻挡者为marauder_1-model-2和目标Raptor模型。候选构造优先固定圆周方向，没有面向实际起点的接近角度。拟保留旧方向，加入起点方向及两侧接近种子，并用同一Native扫掠谓词把无模型直线碰撞的种子排前；只改变候选探索顺序，不改规则/骰点/意图，不把未知判失败。全地形、连贯、接战、路径仍由原Native实例化；定点验证同r398与原意图。

R4试改未通过：加入接近侧种子仍90/90路径碰撞，耗时17.4秒。当前明确撤回该未证明修法，恢复本轮前求解器字节，原失败和诊断保留。三次定点执行均已停止；不是模型问题已修，也不以增加尝试次数放行。继续仅定位接战限制/路径覆盖，找到确证源修后才可用用户既有一次定点补验授权。

R1追加分支源因及修法：真实隔离Product已完成r3→r4加Supply Depot，但新收尾判据错误比较购买前rules/source与购买后所选军表上下文，重复派发。用同一次draft_committed原生事件的后作用域核对当前状态，同时保留前证据/work绑定核对；只改Plan可复用，真实地图/规则/军表变更不复用。影响仅新resourceChoice模块；复用Native证据，定点重走两步购买直到外层后继及冷恢复，因为该失败只在真实加卡提交后出现；已过retain门不重跑。

### 本次恢复最终工程证据

## 2026-11-08 补气产品分支通过；强制冲锋尚未准出

最新用户“继续修复和对局吧”已授权修复及相关门通过后的原房续行。本轮没有真实模型调用、没有推进原房；不是用户再次暂停。原 B r23/event12227 不动。

T27/S272 5/6、P0–P6 3/7，T23 33/36；剩余272/248/249/250。设计与证据：docs/ticket-27-slice-272-systematic-repair-design-2026-11-08.md；build/systematic-repair-20261108/。

- R1补气：四个源码文件将Native单卡追加审计/冻结规则全文交给既有作者，生成完成义务与fact-only审核分离。原Daelaam120气有7个单张合法追加；不是已验证的组合。作者可retain/revise/investigate，fixed不改表。
- 正式Product隔离retain→准出/冷恢复已过：resource-choice-remaining/green-result.json。实际加Supply Depot→Native预览→作者确认→联合r4/2000矿/160气→普通Teach后继→冷恢复已过：resource-choice-purchase-commit-scope/green-result.json。两门0真实模型，不能当真实策略结果；原accepted及workflow字节未改。
- 加卡分支暴露并修正：购买重建selected Rules/source作用域，新模块错误拿购买前绑定比购买后；现核对真实draft_committed事件的后作用域和前证据，Plan-only仍复用，真实scope变化不豁免。首次夹具格式失败与购买收尾失败均保留，不重跑已过retain门。
- Known r398 R5 Assault，Medic强制resolve_charge：三次门均未过；接近角种子试改已完全撤回。后续只读几何诊断576点/517重叠/59路径未找到；细胞轮廓单路诊断也unknown，未证明“粗轮廓就是根因”。Native已有失败证明返回unresolved_target:player2-raptor-model-16。不能用有限unknown当失败、Pass或掷骰重来。legal-formation-search生产源码未保留试改。
- R3原DS付费Action消费→preview/apply、R5真实runner终态/冷恢复、K3错误诊断/未知请求受控恢复、队列容量与依赖分离仍待；先前7项/5项局部门不重复。
- 下一次从以上未覆盖边界继续；所有相关High闭合后统一代码续行，不重新初始化房间。不要重新跑补气已过两门、E301、旧语句/暂停单测。

源码/验证清单：build/systematic-repair-20261108/resource-choice-release-evidence.json。未安装、清理、提交或新增代理。

### R3原付费答到执行的补充门（本次）

复用原r387真实SQLite记录与权限，原库只读。仅把sc_rooms当前行载入内存SQLite，使用同一Room Store/fixture/规则runtime构造投影和LegalSpace，再由LiveFlashDecisionPort消费原completed Action。Provider与新查询边界禁止调用；不重做已通过7项。通过后同一Room preview/confirm/apply须到r388，原状态与决策行SHA不变、历史用量不变。该内存快照不含整段历史journal，因此本门不宣称整局replay。任何意外新模型请求即失败，不补造回执。

R3完整交接定位：两次夹具错误漏传legalSpace已修；第三次真实入口拒绝LIVE_DECISION_EXPLICIT_RETRY_REQUIRED。旧completed回复均标记v73，而误拦语义修复未提升本地重验版本。将Action normalization提升v74，沿原同Planner/当前authority候选选择与完整语义校验重验一次；不放宽事实，不修改原回复/计数/费用，不重新购买。影响首次Action及保存答恢复共享normalize路径；已过7项事实对照复用，补验仅原paid→Room执行。按用户已授权“明确源修后一次”使用本次补验。

### R5 诊断与队列实施范围
K3原r116仅有turn-30的5467字节interrupted公开片段，无terminal/usage，不能恢复为完整答。旧适配器未接onEvent且catch只存error.code，未带code的原生错误被压成通用失败。本次仅保存白名单错误类别及harness既有checkpoint/terminal的安全标量，保留原失败reason与unknown语义，不自动重试或导出原始message。现有complete-reply恢复路径不变；该观测改动不改变模型角色或调度条件。
队列的occupied改为实际存活且未终局的driver；前序完成条件和Daybreak优先规则保持。把等待依赖与等待容量分开记录，死进程不宣称占用CPU。两项不代表K3未知请求已恢复或真实对局已续行。

## 本轮续行结果（2026-11-08）

- **军表**：达拉姆补气复核已通过真实产品入口并正式接受于新修订目录。仍为2000矿/120气；模型比较了7项合法单卡追加后选择保留，未改军表或Plan，不声称策略提升。2次真实回复、461799 units。原accepted未变。新结果：`build/r1-battle-matrix-e242-AcuVPu/r1-daelaam-resource-revision-20261108/accepted.json`。
- **额外空表稳定性**：原r15仍1920矿/65气；E301后的真实请求确实带了完整Plan与建设义务，但作者又重复已回答的候选审计，并把含1960–1980候选的目录说成全1920，系统正确停止。1次真实回复、322389 units。321082输入units的冗余与误读因果未证，不能说仅补scope已使流程收敛。见`empty-real-stop-analysis.json`。
- **R1-DS r387**：原错误句局部门7项证据不重跑。隔离Room真实投影/LegalSpace/action hash已与原记录一致。发现本地消费版本仍v73，现升v74以允许既有合法付费答经新语义一次重验；之后进入真实参数实例化边界。最后夹具误禁所有规则查询，导致validation_receipt_missing；已接回fixture.spatialRuntime，并保存消费断点。余项未重跑，等待本次定点补验答复（异步问题已发）。原房未推进、0新模型。
- **Known r398**：原三次失败与试改撤回保留。只读对照发现另一个确定规则口径缺陷：冻结原文要求能贴底盘则贴，否则在接战范围内尽可能靠近；Native目前把后者代成走满骰后距离。此差异已记录于`known398-frozen-rule-mismatch.json`；尚未证明它就是当前所有PATH_MODEL_COLLISION的原因，未放松规则或伪造失败证书。
- **K3 r116**：确认最后turn-30只有5467字节interrupted片段，缺完整terminal/usage，不可当完整回复。适配器新增白名单原生原因与部分输出状态记录；原通用reason、未知费用和重试准入不变。安全序列化检查通过，不是实际K3恢复通过。
- **队列**：达拉姆occupied按存活driver计算，不再把死进程当CPU占用；实验前序条件保留，状态明确区分等待依赖与等待槽位。语法检查通过，未启动队列。

本轮合计3个真实请求/784188 units，按仓库既有价格快照估计USD 0.114588858（不是账单）；明细`real-continuation-usage.json`。未重置历史费用。

原对局位置不变：DS R5 Assault/r387；Known R5 Assault/r398；K3 R2 Assault/r116；Daybreak R1 Movement/r13有效前缀；Daelaam未启动。完整对局0/5。未重新初始化、删除、安装、提交或新增子代理。

Ticket27/Slice272 5/6，P0–P6 3/7；Ticket23 33/36；余Slice272/248/249/250。未覆盖：R3余项；Known合法结算；R5实际runner退出/冷恢复与K3受控恢复；空表作者选择不收敛。先收口这些具体责任边界，再按同版代码续行，不能仅靠报告提升计数。

## P2/P5：建设调查返回的材料边界（2026-11-08）

原因：E301仅将职责改为resolve_construction_inquiry；当前真实请求a8dc…仍1,262,550字符，含全局分支目录两份、全工具合同和旧作者判断。模型已收到1860候选合法审计，却再次请求相同审计。输入干扰成立；它是否是模型重复的充分原因尚未证明。

方案：只对Host绑定的建设调查返回，在read-role最终定稿前把全局候选目录、完整工具说明、旧作者/早期Teach和全局战略问卷移到同一不可变证据reader。保持完整军表/Plan、当前调查/结果/源审、全部Native事实/数值、来源指针、明确全局完成义务和新读取原文。作者仍可主动读取背景、选择retain/revise或新必要调查；工程不选军表、不把未知判真。原顶层/嵌套事实去重E285候选不加载，也不绕过其待准出边界。

消费端：roster-construction-inquiry-return-v1生成聚焦视图；roster-workflow-read-role-v1在所有新发首次/读取/语义纠错最终定稿前共用；pending transport重发和已付费保存答仍使用原request，不重解释。Product Journey仅对旧scope请求缺本次context标记且仍重复已回答候选的停点授一次源修复恢复，原次数/失败/费用不清。普通建设、审核、其余角色及建设后继不套本投影。

影响面：prompt组织和一次旧合同恢复资格；不改规则计算、军表/Plan变更编译、语义审核/准出或Provider。保存背景保留原source属性，不将interpretation来源当Native来源。

唯一验证：原r15隔离Product，复现无材料边界→新请求保持完整Plan/所有当前事实且全局目录可读→读取一项背景→作者明确retain→实际construction后继收到80矿欠额→冷恢复；原工作流哈希不变，0真实模型。首次产品门失败不重跑已通过边界，最多按既有收敛规则处理。旧E301后继证据复用，额外只覆盖新背景读取/新恢复入口及其消费。通过后才考虑一次真实作者回复，真实收敛不以注入替代。

### 真实续行后明确的职责冲突（材料边界不是充分修复）
一次真实DS 254318 units，仍同候选重复，r15不变。最终userMessage来自roster-workflow-author-command，Provider system来自roster-decision-role-instructions，二者仍承担全局未完成军表，与Host局部return任务相反。现在二者共用constructionInquiryScope和同一指令源；普通建设/旧答解码不变。新增一次仅旧指令资格恢复，不清历史。材料边界已过后继/冷门复用，本次只检最终实际请求及真实Provider系统指令和普通角色不变；不重跑已过消费门。新真实调用前必须过此指令交付门。同源重复再出现则停，不扩大循环。


### R6：Known r398 接战遮挡遗漏（实现前设计）
原因：保存局面中可到达的一寸接战候选在实际 Engagement V2 中被墙阻断；Composite 失败证明只排除底盘占据/路径长度，未计入同一地形的接战阻断，故停在 unresolved_target:raptor-16。只读近接/随队/内缩诊断未产生合法冲锋，不可将有限求解失败当作规则证明。
方案：复用 Engagement V2 自身的地形归一化与线段相交算法，提供仅限平地圆底盘、无入口/可站立表面的保守矩形遮挡覆盖。矩形相对目标的影区是凸集；四角均被同一缩小2 milli-inch的真实矩形遮挡时，可排除整块整数端点；若端点底盘压住墙则本已非法，若不压住，则最近底盘连线也被墙阻断。仅采用实际普通、不可站立、非共享支撑地形；圆形/不支持形状不用于证明。
影响面：共享冲锋失败证明同时供宣告前查询与掷骰后实例化使用；不改骰子、距离、接战图现有结果，不改变成功规则中的贴底盘优先级。旧证据原样保留。
验证：先原r398证明缺失红灯；源修复后一次同局面 Native 证明→真实求解器→实例化，增加移除地形不误判不可冲锋、替代高差保留unknown的反例。再验证产品房间内存副本提交及原库不变；不重跑其他已过门、不调用模型。


### P1/P2/P5：局部查询回交与父账本所有权（2026-11-08）
失败原件：空表r15最后请求1e15e87f，角色被要求只结束候选审计，却仍持有6项全局问题的可写Schema，并收到整个Plan.revisions历史。实际返回再次请求同一审计，未实现分块职责。
交付：父账本由Host原样保存；局部作者不能覆盖/合并父问题，只有自身选择、必要的新问题、语义修改和引用。保留局部候选后，Product自动交回原80矿建设义务；不删除或自动回答父级未知，不批准成品。历史revisions移到同产品可读背景，当前Plan其余字段、Native事实和本次结果保持原值。
消费端：roster-workflow-author-command-v1.prepare/project覆盖首次（真实parent决策为账本来源）、纠错和保存答映射；read-role统一新请求装配，旧pending/revalidate仍按原请求；construction-inquiry-return.focus只处理该Host明确范围；workspace-run现有createRosterConstructionAfterInquiryV1负责正式后继，不新建并行调度器。
验证：真实旧请求红灯；隔离同Product通过正式resumeRoleCorrection仅驱动注入、不得调用Provider，验证父账本不可写、新问题可追加、旧答仍按旧合同解码、局部retain实际到达建设后继且父未知/80矿缺口/完整当前Plan保留、冷恢复无重派。当前生产的3轮停止不自动增加额度；工程通过后另行判断真实恢复授权。

产品消费暴露同源漏迁移：roster-strategy-progress-contract-v1 仍把父级矿物问题算作局部待办。其范围现消费Host实际priorAuthorDecision的原问题列表：只从本局部任务的进度判定排除只读父问题，原问题/未知/全局建设门全部保留；新追加局部必要问题仍阻塞。此消费者纳入本项影响面。

### R5实际runner余项（2026-11-08）
采用当前有效Daybreak前缀 e260-r1-daybreak-1794009234598/r13 的完整私有隔离副本（约101MiB），保留相同basename/Room/签名身份，禁止新建对局。最初r1-daybreak/battle-run指向旧r60，不采用它。原host/driver已不存在。运行正式Web runner且设置已有experimentQuotaStop文件，所有sendTurn在发出前暂停；验证真实UI触发一次→记录paused-drive/progress→正常退出、冷Host只读恢复、动作/费用不增、原DB/动作/席位/记忆字节不变。仅模型暂停输入为故障注入，浏览器、Room、Provider请求账和runner均现有产品；不修改全局额度文件，不复制API密钥，不新请求、不重跑已过五项分类单测。

R5上述实际门通过：runner-pause/product-result.json；Web run exit0→持久pause→冷Host同r13，原件未改。第一次夹具reason字段错误留档，仅续保存结果/冷Host。不重跑已过分类门。尝试计数+1，出站请求/units/费用+0。K3当前partial-only恢复仍未执行，不能据R5外推。


### R5 K3 r116：实际适配器的中断恢复验证

原因：原 turn-30 仅保存部分正文，没有完整 terminal/usage；旧 failure.json 不能代表当前停点。安全诊断已修，但尚缺实际 Provider stack 的恢复证据。
方案：从原 Room 聚合在内存恢复同一 r116，原 LiveDecision 行写入独立 SQLite；只复制该失败请求及部分正文。使用现有 harnessFactory 注入一次明确标记的 ACP 超时，执行实际 preflight/openMatch/decide。先拒绝未授权重试，再验证一次显式续行、诊断落盘和冷恢复。
影响面：K3 LiveDecision→Kimi adapter→持久化尝试账；不改变规则、策略、完整回复消费协议或原房。
无损准出：同一权威/choice；未授权零调用；显式续行一次且保留旧未知预留；重启后不自动重发；原 Room 和原决策行字节不变。注入测试不证明真实 K3 可用或对局已推进。


### R5 K3 本轮产品门结果

build/systematic-repair-20261108/k3-recovery/product-result.json：一次通过。原Room r116实际Native身份相同；显式续行前零发送；续行一次注入ACP超时；旧未知费用预留、历史尝试完整；实际stack冷恢复不重发；原件字节未变。0真实模型/0原房动作。本门为已改安全诊断与恢复接线补齐产品证据，本轮未新增生产源码改动。

Known另有“非贴底盘必须走满骰子距离”的旧实现风险，未在本次更改。原r398已通过的失败结算不走该成功落点分支，不能将其混称本次K3问题；后续需独立原生反例及合法最近点合同。rules_sections缓存按既有Firestore canonicalHash验真，字节重排与锁文件不同不能单独判数据版本更新。未下载/刷新资料。


### 获准末端补验结果与原房续行

局部父账本remaining-result.json一次passed：保留全部6条历史、冷Product唯一后继，原件不变。DS r387本次decide已成功保存动作；夹具全历史JSON存档超过V8长度，已改最小检查点。仅用保存成功动作补Room执行，r5-remaining.json一次passed到隔离r388，0Provider。用户随后明确DS继续；正式Web runner从原r387续跑，版本清单ds-production-source-manifest.json，实际进度另记。生产源码未在本次余项中变更。


### R5 正常动作检查点误停：实际 r388 回归

原因：Host每批显式请求1动作，Orchestrator以requested_atomic_action_checkpoint返回paused；Host只投影status/count/findings，漏传pauseReceipt。此前外层将所有paused一律停局，实际r388成功射击后退出。
方案：统一小结果投影附当前最后pauseReceipt；仅“本job新鲜、同revision/count、确实有进展、明确正常批次原因、无当前High”的检查点继续外层。人工/额度/未知/无进展及High保持原暂停/阻塞。
影响：Host job结果→正式runner完成分类；自动驱动原逻辑与模型/规则/费用不改。
验证：实际r388误停的传递合同先红灯；改动后一次同门；再用实际产品原生下一动作观察外层进入后继。不得用无原因paused或旧receipt豁免停局，不重复已经通过的原付费消费。


R5正常检查点结果：局部红绿及Host语法通过。实际产品隔离r388→389伤亡选择成功，外层分类允许resume并到下一player2决策；第二动作因默认Demo代理无对应参数化能力未完成，保留failed报告。受影响交接已观察，不能宣称两动作全部通过。正式原房r388已启动v2代码；后续实战记录另验。
