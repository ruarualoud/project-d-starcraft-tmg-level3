# 三路方法修正：工程交付与真实实验

日期：2026-11-12。Ticket 23 / Slice 249。整体33/36，余248/249/250；策略效果仍0/4。

## 已改功能
- 共享：新增开放发现模式，旧三目标不进入新请求。冻结两局全轨迹、初态几何/任务/单位/能力及实际工具结果；事实只作材料，不指定模型应思考的主题。1054份工具结果分页保存，33553页逐一还原与原件全字段相等，每页≤23968字节；模型只选句柄，Host读取和校验。
- Wiki：维护器解释实际动作序列、结果和可能机制；提议器主动读Wiki、当前Skill和原轨迹，可读已保存查询；不获得沙盒操作权限。独立选择后，外层产品将完整改动和评价写回Wiki；拒绝仍保留知识与失败记录。
- SkillOpt：保留原Trainer算法，全文可编辑模式包含knowledge、procedure、已有advisories；变更后的完整正文实际到达Planner，旧内容不与新正文重复注入。外部Rules/身份/依赖保持。新实验选择原算法支持的soft gate，避免二元阈值掩盖得分差异；归一化范围提前固定，不按结果调目标。
- Memento/VISTA：记忆继续使用已验证的连续反馈与冻结检索策略，不把没有口头lesson误判为没有学习。VISTA可读当前完整策略与已有记忆，读取策略不算观察场景；真实两臂结果和正式评价回传下一轮Meta，保留被拒版本。

## 工程证据
1. 输入红例三项失败→修复后三项通过。
2. Wiki：同产品五回合维护、提前提交拒绝、原动作/查询读取、候选保存与冷恢复通过。第一次夹具缺只读实验接口，第二次末项缺SQLite updatedAt；均非真实模型失败。仅从已保存selection断点补齐末项，原9次注入不重跑；保留原失败结果。
3. SkillOpt：原版Trainer实际运行1步、3次隔离Native、6次决策注入、1次优化器注入；新全文进入Planner，反馈再交给Trainer；保存回复后中断和冷读通过。工程编辑未提高分数，原Trainer正确拒绝，不能宣称策略学习成功。
4. VISTA：实际方法入口→读完整策略→无场景提交拒绝→读场景→双臂2次Native→正式结果反馈→保留原版→冷读通过。Meta6次注入、决策4次注入。正式评价结果为工程边界注入，不能用于战略结论。
5. Memento连续训练复用已有green4（10Native/18注入/3反馈），没有重跑未变数学或旧门。

所有路径见build/ticket-23-slice-249-method-alignment-20261112/status.json；原始失败与通过结果分别保留。无安装、删除、代理/K3或提交。

## 真实实验
已登记6个单元：两局×RW/RS/RMV。当前启动Daelaam-RW、Daybreak-RW、Daelaam-RS；RS初次在只读绑定处SQLite短暂锁失败，0模型费用，补busy_timeout后定点绑定检查通过，同一研究启动恢复。其余3单元排队，控制重型Native并发。

训练局与迁移选择局分离；known-enemy独立最终窗口继续封存。两局均只有一个历史样本，不能声称复现Wiki论文至少四个独立任务的效果，也不能把五回合称为五次进化。每个新候选先事实与适用域核对，再进入完整相关回合的原版/候选对照。候选产生、工程通过、策略提升分别记账。

## 方法边界
- 原Wiki有只读提议器与外层评价，不把主动实验塞给该角色。
- SkillOpt采用已锁定原实现；单游戏样本与模型无随机确定性仍限制效果解释。
- VISTA采用固定Rules和有限策略DSL，是游戏域适配，并非原论文任意代码演化能力；不会修改规则器制造高分。
- 记忆数值训练与可读经验条目分开汇报。

今晚目标和恢复入口：docs/research/ticket-23-slice-249-overnight-learning-task-2026-11-12.md。

## 真实数据暴露的读取容量修复
两份Wiki已各自完成5回合维护，提议器一次读取两回合完整轨迹，使请求约4.1MB；两次HTTP400停止，原费用未知且保留，不能把reserved/charged units当服务商账单。错误正文未暴露，未断言远端具体限制。新增动作段目录与可回读资料窗口，所有原动作保留，不把截断当摘要；初态几何/Plan通过句柄按需读取。确定400允许一次版本化传输迁移，未知传输不重试。

用原Daybreak失败记录在只读原件+写入隔离覆盖层中走实际外层产品：2条注入、0真实/Native、0维护重跑；639159和826998字节请求、段读取、保留后继与冷恢复通过。两份原Provider读取状态也确认completed_http_rejected。已在原study恢复Daelaam-RW21554、Daybreak-RW21566；SkillOpt17491保持。新增源码postgame-wiki-read-window-v1.mjs及Wiki导航/角色投影/Provider读取/Runtime恢复接线。原passed门不重跑。


## 真实分页后的阅读职责修正（2026-11-12）

- 失败原件：两份 autonomous RW 的 wiki_navigation_3–5；实际请求 dispositionReadiness 缺 trajectory，仍发布 edit/create 接口，纠错指令错误聚焦 textTarget。已保存两组3次失败，未宣称已读正文。
- 原因：Host 页面迁移之后未同步操作集合与纠错职责；模型也忽略了缺读标志。没有新的规则或策略审核要求。
- 修改：共享请求编译器以阅读准备状态公开操作，缺读时只有 read，列出可读动作片段；有据 edit/retain 保留到阅读后。纠错明确缺失阅读，不复用补丁提示。
- 恢复：仅旧未分阶段接口导致的 READ_REQUIRED 暂停可做一次版本迁移，保留旧调用和失败计数；新合同再次失败立即按既有限额停止。Web/CLI 共用 runtime.advance，外层 resume 仅解除父暂停，不清子计数。
- 唯一工程门：原 Daybreak 真实暂停点 → 外层 resume/advance → 注入阅读与保留 → 子结果保存 → 冷读父级后继；0新真实、0Native、0旧维护重跑。具体拒绝注入校验首次/纠错都只公开阅读，旧完整结果不能冒充新段已读。

本项产品门通过：wiki-read-phase-recovery/result.json。2注入、0真实、0Native；原五回合维护未重跑，旧3次失败计数及所有已保存调用原样保留。已沿原study真实恢复两组，详read-phase-resume.json。策略效果尚待真实产物与评价。


### 无候选退出与变更准入分开
Daelaam 新合同第1答明确 decision=retain、proposedChange=null，理由承认未读原动作；Host仍READING_REQUIRED。原论文E.3允许finish(no_action)，四轨迹要求针对proposing a skill change，并不要求捏造修改。因此无候选退出不等于候选准出：只有已读Wiki/Skill且无任何修改负载的明确retain别名可归位，记录原理由与阅读缺口；事实未确认、不授予效果或发布。edit/create仍必须真实正文，不变。通过原付费回复的外层产品消费/冷恢复后结束本轮，0新增真实请求；新轮须带新观察/效果，不反复同输入。来源 https://arxiv.org/html/2608.27454v1#A5.SS3 。

### 定点事实修订不重放整局（验收卡）
- 缺陷：wholeGames修订入口重新派5回合维护；应复用已存Wiki，只将注册审核的相关原生动作及事实交给同一Wiki编辑者，再由作者修订当前候选。
- Producer：注册factReview.sourceEvidenceHandles与evidence；Host核对句柄属于冻结来源。Consumer：Wiki编辑/增量作者/外层汇合/冷恢复。非修订首轮仍逐回合读完整游戏。旧保存请求不改写。
- 验收：真实原study只读，产品reviseWikiCandidate→一次相关维护→读取/增量修订→保存子结果→冷恢复父级；0真实模型/Native，旧候选/调用/计数保留，不触发评价或发布。

- 定点修订红例已复现；green.json产品门通过：1维护＋2作者答复注入，0真实模型/Native；当前候选单值修订→保存子结果→SQLite冷恢复外层，未改条目/原基线保留，停止在事实准入前。不重跑旧通过门。测试状态用压缩SQLite行保存，未再复制百MiB临时库。

### 事实修订的既有来源闭包（本轮真实缺口）
定点11动作漏了相关主题旧引用，真实三次SOURCE_NOT_DELIVERED停止。修复由Host把与审核来源相交的已交付主题之原引用一并附加；不让模型重抄或删除旧证据。旧三次/回复/费用保留，旧缺闭包的停止点只迁移一次，若仍失败立即停。先原暂停父级→完整来源维护→增量作者→保存后继→冷恢复产品门，不重跑此前范围门。

- 来源闭包恢复green一次通过：原paused/3次来源失败→20真实来源送达→1维护/2作者注入→当前候选单值替换→保存后继/冷恢复；0真实模型/Native。原已完成调用和3计数不变。测试前纠正了未执行propose占位也要求不变的错误断言，隔离测试被定点停止，未发生原研究写入。

### 已知错误原值必须被修订（真实追加未修复缺口）
- 最新Daybreak事实修订生成一条结构化procedure，但保留已否定的旧字符串，仍隔离。原结果红例已保存。
- 注册事实审提供已知错误的Skill语义值；Host映射当次文本句柄并交给作者；只有在事实修订中提出edit/create时检查错误原值仍在则拒绝，追加不能冒充替换。retain仍可结束尝试，但候选继续隔离，不能自动晋级。普通自主发现/无注册事实项不改变。
- 同一resolver覆盖正常选择与保存回复恢复。验证原真实候选→read→追加被拒→原值替换→父级汇合/冷恢复；只做这一条，0真实/Native。该门不保证新叙述的语义正确，事实准入仍独立执行。

- 已知错误原值门green一次通过：1维护/3作者注入，先read→append-only拒绝→replace_value→保存子结果/冷恢复父级，0真实/Native。原值已移除，所有其余值与基线完全保留；不自动评价或发布。现新注册事实审v2沿原产品启动，仍以独立事实核对决定能否进入效果评价。

### 事实纠错与自主发现职责分开（真实retain暴露）
真实v2虽收到Native事实和当前Skill/Wiki，但被通用trajectory阅读门继续挡住；作者因阶段限制retain，已知错误仍在。修订任务改registered_factual_correction_v1：事实来自注册factReview，仍读当前目标Skill和Wiki；原轨迹可按需读，不作为重复发现门。普通自主学习保持原始轨迹必读。已知错误原值门不放松。通过同产品修订→无trajectory强制→真实值替换→后继/冷恢复后才新请求；旧retain/费用全保留。

- 事实角色门green一次通过：当前真实候选→1维护/2作者注入，未读trajectory仍在已注册事实范围内正确替换原值→保存后继/冷恢复；0真实/Native；正常自主学习的原轨迹阅读合同不改。将用同研究v3事实审继续，不重买任何旧回复。

## 今晚独立评价机会登记缺口（2026-11-12）

实际缺陷：六个已冻结学习配置的最终评价没有 opportunity。现有评价器会正确记录 unregistered 并拒绝策略提升，但原生跑完后才知道缺登记，浪费四个回合。学习前还不知道会修改哪个Skill，不能事后放松收益指标。

本项仅新增可信Host的候选后评价机会登记：study/round/seat + 当前candidateHash + 相关阶段/动作/实际Skill内容送达要求。模型不填身份。原独立场景、随机源、指标、对手和军表一律不改。首次与恢复均由postgame-learning-product评价阶段读取，真实矩阵持久化完整输入；候选或范围不符拒绝。Web/CLI共用同Host登记端口，默认旧无登记仍只能execution-only。

唯一验证：复制当前暂停根记录到内存覆盖，外层resume→methods后继→真实matrix.create→保存pending，再冷读；executor在Native前截住，不造规则回执。确认字段与旧场景/指标完全保留、冲突拒绝。复用既有evaluation-coverage-product的实际Native/暴露捕获证明，不重跑。此门只证明新增登记边界，不证明策略。

评价登记定点门已过：candidate-evaluation-registration/green.json，外层methods后继→真实矩阵登记→父级pending→冷恢复；候选冲突拒绝，原场景/种子/指标/时限保持。0真实/Native。首次夹具误用初始commit复制非零revision已单列fixture-initial-copy-failure.json；修夹具后红例重现，再改源码，绿门一次通过。Host首次/恢复同登记Map；CLI新增--evaluate指向可信本地登记，不能同时事实修订，不发布。复用已有评价执行/覆盖门，不重跑。


## 记忆尺度校准：未启动 Daybreak RMV 的版本登记

现象来自真实 Daelaam 前五次检索：四次已有经验时 void 概率为0.924、0.9984、0.999919、0.99999945；激活数量的平方差最高19，压过归一化坐标差约0.0002。默认featureScales=1使人数/激活数和坐标量纲不一致。不是模型拒绝读记忆，也不是断连。零调用敏感性结果见build/ticket-23-slice-249-method-alignment-20261112/memento-retrieval-diagnostic.json。

只为尚未启动的Daybreak RMV登记v2：初态双方Native的Supply、模型数、单位数最大值作尺度，score使用已登记reward.scale=10；不裁剪值、不加入策略、当前Daelaam不改。旧定义原样保留。Memento论文v3 §4.1说明核带宽与表征的相关性；这里是本项目配置校准，不宣称论文给出这些具体数值。

消费链：新定义featureScales→现有product/methods→createSlice249MementoProductTrainerV1→continuous observation/source→frozen environment.featureScales→createFrozenMemento2MemoryPortV1。首次与恢复使用同一配置身份；原无字段的已启动实验保持scale=1。唯一源码改动为CLI显式definition-file选择及游戏/路线身份检查。外层Memento→Native区间反馈→冻结→VISTA/冷恢复复用memento-horizon-green4，数值函数与传输代码未改；本次只核新增定义选择、实际Native投影与冻结端相同尺度，不重跑Native门。检索增加不是策略收益，精确上下文Q在新场景的泛化及稀疏奖励仍待实际观察。


## C-memory：后续学习不能丢弃上一轮记忆

用户目标：学习→实验→再学习。已定位消费者缺口：product把当前candidate作为下一cycle baseline，methods原样交给trainer，但trainer.start只用cfg.initialCases并删去在线冻结policy，导致下一训练从空cases/critic起步。P/F归属：S249第6步，非新Ticket。

修复合同：Host读取baselineBundle.memento2Policy，核对owner/同特征与稳定环境；合并有来源的初始案例。相同环境、相同数值配置且原学习记录证明reward一致时继承critic；对手策略变化或缺少原reward凭据则只继承有条件观察，明确重新学习critic，不把旧价值当新对手真值。累计feedbackSteps保留，新的appliedFeedback只记录本次，不重算旧Native；原策略和记录不改。首次无policy保持旧setup身份，冷恢复重复初始化不重复导入。

消费链：product.methods请求→methods.advance→trainer.advance→runtime.start→首次检索；冻结端继续原方式读取run.cases/critic/config。通过真实产品外层启动到trainer初始化、保存后断点与冷恢复检查受影响边界；Native/后继VISTA沿用已过memento-horizon-green4，不宣称本次重验。对新环节不调用模型。若发现兼容环境条件不满足，明确隔离，不静默套用不同地图的坐标经验。

C-memory工程结果：memory-continuation/red.json从实际外层复现4案例/7反馈丢成0；green.json一次通过产品初始化、保存/冷恢复、对手改变只转移观察、缺reward来源不转移Q、错地图/席位拒绝、非零Q注入保留以及旧首次run身份不变。0真实模型/0Native；未重演此前Native/VISTA后继。新增memento2-continuation-v1.mjs，修改learning-runtime与product-trainer；新配置Daybreak不受旧Daelaam现场状态变更影响。当前首次实验不重启。真实下一轮继承效果仍待，不能把初始化通过等同策略提升。


## C-VISTA：内部评价覆盖绑定（施工，2026-11-12）

- 已确认：当前真实 RMV 配置的 VISTA evaluation 未登记 opportunity；共同矩阵要求覆盖为 covered，故即使指标提高，也只能得出 inconclusive_invalid_evidence。它不是策略失败。
- 责任：Host 在候选冻结后绑定程序 hash；Meta 不选择测试场景、种子、目标分数或审核难度。VISTA 程序作用于整个 Planner，因此机会定义为同席位实际收到可选动作的 Planner 决策，且候选程序全文必须按既有哈希送达。不是指定模型应该采用某战术。
- 改动：共用覆盖合同增加显式程序全决策作用域；VISTA 首次创建内部矩阵自动登记。已有登记优先，已有旧矩阵不改身份、不追溯判赢；缺覆盖仍无结论。冻结场景、随机种子、指标、事实准入及 Native 执行均不改。
- 消费端：postgame-learning-methods 的 vista → vista-evolution-runtime evaluating → postgame-evaluation-matrix → paired runtime 共用 strategy coverage；首次/保存候选恢复同端口。原外层 Wiki 登记门复用不重跑。
- 唯一针对性门：从已保存工程候选重建隔离输入，经真实 methods/matrix 保存到父级 pending，冷恢复不重复创建；覆盖正确/未送达/不相关旧限定域的确定性检查。0模型、0Native，不重复已通过 VISTA Native 交接。
- 活跃首次 Memento 尚在运行，不中断其 Native。新代码加载需要真实安全边界；该批原 VISTA 若先进入旧矩阵，保留无结论，不能当负面策略证据。后继登记必须在获知其评价结果前。

### C-VISTA 结果

- 唯一红例 vista-evaluation-coverage/red.json 已复现：正式 methods 到共同矩阵缺覆盖。修后 green.json 一次通过：候选程序自动绑定、原评价维度不变、正式父级 running 后继与冷恢复、未送达/无动作仍拒绝、旧窄域不变、旧无登记矩阵仍无结论。0模型/0Native；不重跑既有程序进入 Planner/Native 的门。
- 2026-11-11T20:42Z 已使用现有方法排他租约等待当前 Daelaam Memento 完成，再让旧驱动在方法边界正常报租约占用退出；不发送终止信号、不改原状态/请求/费用。等待进程59903；事件live/daelaam-RMV/method-boundary-reload.json。看到 safe_boundary_ready_for_reload 后，原study使用同命令 --resume 继续，不能重复启动。
- 尚未证明：真实VISTA候选收益、下一轮训练收益。


## C-Memento-reward：自动续行截断回合奖励（施工）

- 真实失败：Daelaam 首次Memento训练50 Native完成，得分5→7；11条反馈全为0。最后记忆决策r36在r37的确定性续行入口被beforeDecision提前结清，后续自动计分不再有待反馈记忆。不是原生计分错误，也不是模型没有学到因果。
- 唯一修法：连续记忆仅在下一次真正的memory query/Planner决策或窗口结束时结清；一般decide调用可能是Host单一合法动作，不能当下一个模型决策。query仍先反馈再采样；finish负责尾部；原Native/奖励定义/随机样本均不改。
- 单步证据：保存原r36已送达检索、r40签名快照、r50终态及连续公开Native轨迹，在隔离内存库恢复最后反馈前边界；调用同一controller→真实runtime.feedback→真实trainer冻结→产品父级VISTA后继并冷读。注入仅是恢复测试控制状态，不伪造Native。0真实模型/0新Native。
- 原首轮不追溯改写为新在线实验；保留完整50动作供离线诊断/后续学习。新Daybreak RMV需先过此门再启动。旧Daelaam的冻结记忆仍只代表局部转移，不得用来证明奖励学习有效。

### C-Memento-reward 结果

真实原件红例已复现；green前两项证明保留自动续行区间与冷恢复尾部5→7奖励0.2。夹具先误用带历史revision的create，后漏传父级evaluationMatrix端口；两次夹具失误单列，均0模型/Native。remainder.json复用前两项并仅做一次确定性状态重建，实际trainer冻结→父级VISTA→冷读通过；Node观察超时但子进程已成功结束，未重跑。真实首次Daelaam旧记忆不改写；原50动作保留，旧数值学习不得称有效。新Daybreak训练自动使用修正。

## C-VISTA-history：只读历史消费端缺口

- 真实失败原件live/daelaam-RMV/stop.json，20:45:30Z，尚未发送Meta请求。Host将5份完整历史一律按experiment编译，四份仅history导致undefined.controls。Native已完成50动作不重跑。
- 责任：Host仅给实际experiment绑定状态/对手/controls；history仅绑定seat/ancestry，已有runtime依据canExplore禁止执行只读历史。只读和可执行分流，不能制造mock或默认执行场景。
- 定点门：从原父级stage1/已保存handoff复制隔离最小存储，实际Host→Provider注入read→历史含图送达→只读explore拒绝→retain→父级stage2/冷读。复用已过可执行Native探索和内部评价门，不重跑。0真实/Native。

### C-VISTA-history 结果

vista-history-host/result.json一次通过：真实Host来源分流→实际Provider传输注入3次→整局history/PNG送达→只读explore拒绝→retain→父级stage2→冷读，0真实模型/Native；2图实际送达。原stage1以新PID65367原study恢复，不重新执行Memento50动作。旧冻结记忆的尾部奖励缺口明确保留为诊断，不可称数值学习成功；新Daybreak RMV使用已修奖励边界。


## C-VISTA-window：完整历史累积造成传输拒绝

真实原件：Daelaam VISTA 21:00:32Z HTTP400。第三请求4,861,329字节，其中role input3,247,224；整局环境669KB在context及两个已读回合重复，另累计图片。服务商未暴露正文，不能断言精确上限。旧费用未知保留。

修复：Host提供无损资料目录与当前读取窗口；完整context、已读history/result、Skill/记忆均按JSON结构分页，记录原件哈希及字段路径，允许回读。不总结替换事实，不指定战术。Provider图仍走真实视觉通道，只附本次窗口选中图。原Raw开发记录不改，explore及评价规则不改。新请求v4；已发送/成功旧请求按旧版消费。唯一旧HTTP400且未消费请求可迁移一次新阅读合同，保留旧请求和未知费用，不用相同内容盲重试。

消费端：Vista observation/workspace read/保存回复恢复 → common learning Provider multimodal → formal methods/product successor/cold read。验收取原真实暂停父子记录和付费返回，在隔离Host注入新read/retain，逐页可还原原资料，图片真实送达，无重复前缀或改原房；只验证这一传输和恢复边界，0真实模型/Native。

C-VISTA-window结果：原HTTP400红例保存；新分页两次暴露数组JSON分隔符计数错误（第二次为修改漏落地），均0模型/Native。第三次green产品门通过：完整历史/Skill逐页还原相等，原400仅新传输迁移一次，图片经实际视觉通道，冷恢复子页→retain→正式父级stage2，旧请求/账目原样。2注入、0真实/Native；实际wire996305及192921字节。证据vista-read-window/green.json，后续不重跑。


### C-RS-charge：Daelaam SkillOpt r27 搜索停点（进行中）

- 真实输入：`build/ticket-23-slice-249-method-alignment-20261112/skillopt-charge-r27/source.json.gz`；27 Native 后 resolve_charge（Marine6→Artanis，roll6＋Speed4）。有限搜索22候选全部拒绝，不能宣布冲锋失败。
- 冻结规则要求接战内尽量靠近，不要求一律走满；现 Native 用走满代理 closest 为已知独立风险，本项先判明实际阻塞，不以该现象直接放宽规则。当前解析几何找到采样未包含的接触弧边界，待验证可达性。
- 所有者/消费者：formation search 的候选生成→共享模型路径规划→Native instantiate→LiveDecision/双席产品/SkillOpt父级；Web/CLI同查询与Native，不修改模型策略或原骰。
- 预期交付：共享求解补有限几何临界候选，得到真实完整可执行队形或保持unknown；不能以有限搜索作全域失败。先同冻结输入复现、再产品查询→动作→后继/冷恢复，保留当前失败和旧账，不重跑74动作基线。

C-RS-charge来源诊断更新：两次扩大搜索未获合法完整队形，已撤回，不准入。修正诊断夹具漏首途经点后，真实7.333/7.503英寸绕行、跟随摆放、全部目标接战、无额外接敌均通过，唯有Native走满代理拒绝。下一修法为有限开销的充分最近位置证明：完整覆盖所有更近整数端点，碰撞覆盖和连续路径距离下界只排除确定不合法者；容量/未解一律unknown。查询生成临界端点，Native重算证明；模型不填证明/路径绑定，原骰/原房不改。影响入口为共享formation→Native→双席产品/SkillOpt，首次/重查/恢复一致。唯一门取真实r27，经工具选项→Native动作→产品后继/冷恢复，并保留更远位置拒绝。


### C-RS-charge 当前工程结果与原房准入缺口（2026-11-11T22:17Z）

- 查询门产出完整合法队形：leader(25343,23475) milli-inches，底盘间距852，223端点区域/59碰撞覆盖/35距离下界；原6+4骰不变。更远接战仍拒绝。product/result.json两项checks通过，整体failed是夹具漏proposal.kind。
- product-remainder/result.json实际Preview/Confirm/Apply 1 Native到后继；cold失败是夹具没登记真实依赖。cold-remainder/result.json已证明正式依赖、同一post-state保存冷读及1次已执行动作重建；未重做查询/模型。kind、依赖、Authority日志归一失败均保留，是夹具失误，不计产品修复。
- 最终仅对短路径且未底盘接触提供充分最近位置证书；走满路径的旧判法不在本项完备证明范围。未支持或容量不足仍unknown，不推断全域不可能。
- 原房恢复前发现本次2.5→2.6动作版本会拒绝旧charge（version-compatibility-red.json）；已保留2.5协议，证明算法独立版本。隔离门使用临时2.6包装，不能直接等同原房完整准入。
- 原r24→r27只读兼容门四次夹具失败：误选factory房、用R4状态构造runtime而非原工厂初态、冻结对象没clone、手拼standardAuthority依赖漏产品工厂dataSnapshot覆盖。最后改用createTicket20HumanAgentDemoFixtureV1真实返回，不手工拼依赖；未再运行。三轮+一次已用完，等待单次许可。原Daelaam RS、74Native基线、27动作、旧账不动。
- 原RS尚未恢复；三Daybreak进程继续。后续评价记录修复加载边界，不把混合版本诊断当最终同版策略收益。


### 原房兼容准入补验完成（2026-11-12 08:34，Asia/Shanghai）

按用户本次单次授权运行，不另开循环。version-compatibility-approved-final.json为passed：复用真实createTicket20HumanAgentDemoFixtureV1和依赖注册，原r24签名检查点+r25-r27三条签名回执回放到完全相同stateHash，原骰/2.5动作身份不变；旧查询保存的完整队形在原r27重新按Native合法准入。0真实模型、0新Native、0原房写入，没有重新搜索。旧失败是手工夹具工厂不等价，全部保留；不再把它当生产冻结数据漂移。

工程恢复准入已过，实际外层真实后继尚未执行：只读官方GET /user/balance返回HTTP200，is_available=false，CNY -0.48（08:33本地时间）。前两次本地查询没发出请求，因REPL缺fetch/process上下文；改用标准HTTPS及凭据接口显式darwin后取得真实结果，记录不含密钥。DS停止文件未改，未使用K3或付费探测。恢复资金后只需同study/同r27续行，不重复此门。资料：skillopt-charge-r27/balance-check-after-approved-gate.json。
