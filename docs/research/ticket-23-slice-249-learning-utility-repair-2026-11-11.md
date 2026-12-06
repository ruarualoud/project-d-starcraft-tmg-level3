# T23 / Slice 249 · 三种学习方法可用性修正（2026-11-11）

## 结论与边界
F6 的四路工程验收证明持久化、交接、隔离和消费者运行；不证明产生了有用经验。F7 真实四路完成数仍为 0/4。真实 RW 候选有事实错误，继续隔离。RS/RMV 尚不能据此判为模型失败，因为没有完成针对策略效果的真实试验。

## 已定位的原因
|路线|具体实现与缺口|影响|
|RW WikiSkill|postgame-learning-assets 把动作外层 ranged_attack、Native 事件、模型公开解释一起给作者；Skill材料遗漏 direction|防守伤亡选择被当作主动反击；错误归因与错误势力候选|
|RS SkillOpt|原算法驱动真实产品分支，但 window_target 仅看本方四项聚合量；现有验收为极短窗口|一个射击策略可能在移动或Pass窗口被评价；通过只证明消费|
|RMV Memento2|单Native动作、score_delta奖励、四项聚合特征、慢记忆只有回执身份|得分延迟时反馈无辨别力；同人口分数的不同位置混合；经验不能说明动作的条件与结果|
|RMV VISTA|explore(hypothesis)实际执行固定 experiment；hypothesis未进入试验策略；返回只有轨迹地址；Meta图片嵌在JSON中未进入visualInputs|可以运行却没检验干预；Meta既没收到实际动作结论，也没真正收到视觉输入|
|RH 混合|按序继承上面资产|混合不会自动修复事实污染或无效反馈|

## 最小交付项（依赖顺序）
1. **事实投影与适用域**：Native语义动作/行动者/攻击者分开；数值直接取回执；本步记分与Supply损失分开；模型解释标为解释；保留原件按需读取。Skill方向在目录和原文均可见。修前真实213–216复现→同产品Wiki建条目/读原件/形成候选或保留/冷读。
2. **主动实验闭环**：Meta可选择基线诊断，或指定可见父策略及语义程序；Host编译同源同随机条件的基线/干预分支；回传两臂实际决策及Native结果，未知不补造。新假设文字不能重复购买同一实验。Meta收到后可修订或保留。保存回复/分支中断后继续后继，不重跑完成分支。
3. **评价与记忆信号**：明确策略适用决策和结果观察边界；工程验收窗口不充当策略准出。增加空间/任务/阶段上下文，区分即时结果和延迟得分，不能私加策略评分。先确定要比较的具体选择，再配置同源窗口和目标；奖励无辨别力标为不足以训练，不能称学到了经验。
4. **真实四路验收**：修好上述边界后，使用冻结真实开发记录；各方法保持各自算法；独立场景检验实际行为差异、合法性与收益代价；允许无有效经验并保留原版，不强迫选赢家。RW→RS→RMV→RH逐项报告，不能以接口通过代替策略提升。

## 工程合同与验证
- 原件、旧请求/候选/费用不改；新请求使用新投影，旧请求仍按保存格式消费。
- 事实生产者为Native回执，解释生产者为模型；模型只给语义选择，Host绑定来源/席位/版本/执行键。
- 原始动作可能是运行时外层编码；学习按源动作resolutionStage和Native事件解释，不把选择伤亡当作主动发起攻击。
- 先复现明确缺陷，再一次对应产品单步、后继与冷恢复。只注入模型答复，禁止拿模拟Native结果冒充产品验收。已过验证不重跑。
- 新实验不能覆盖现有直播对局；不发布当前错误候选；不改规则器/骰子/在线决策。

## 当前进度
- 整体审查已定位以上具体缺口；交付项1、2开始实现。
- 交付项3、4尚未完成。真实策略提升仍未证明。

## 第3项的实现约束：先定义能测到的结果，再学习

### RS / 四路独立评价
- 开发问题必须落到一个具体可选动作/计划差异。预登记受影响的阶段、行动方、单位/目标条件和结果观察边界；不得拿R2移动的两次动作证明R3射击策略。
- 记录候选是否实际进入本席Planner，相关选择是否实际出现，动作有没有改变。未出现适用机会记为未覆盖，不解释成策略无收益；已出现但保留相同行动，允许是合理保留。
- 指标来自规则结果，分别展示己方损失、敌方损失、任务控制、实得分；没有统一权重时不能自造一个总分替模型做取舍。开发选定目标和代价约束后冻结到独立评价。
- 一次随机结果不是期望。可用现有精确概率工具的地方先取概率；真实交替行动仍走原产品，对同起点多种子进行比较。不得借此修改Rules或把已发生结果送进原决策。

### Memento2
- 保留原检索/Q更新方法，但产品训练器需从“一个场景一个动作”补为“同一短轨迹内逐决策检索、交付、Native结果反馈”，使后续回报有回传路径；不能把整场结果随意归给第一次检索。
- 特征及案例正文应包含阶段、行动/结算角色、真实位置/地形/任务关系和双方单位状态；四个聚合量只适合作工程测试，不宣称空间感知。
- 观察结果与泛化经验分开。保存一次损失/移动/计分的真实记录可供检索，但没有条件比较时不写“某方案普遍更优”。
- 本次先补了真实事件和行动归属回交；多步时序、空间特征、延迟信用分配尚未实现，不能开启RMV策略效果准出。

### RW 内容修复
- 原5条Wiki和已生成候选保留为失败证据。新修订应作为明确后继记录，引用原Wiki与此次Native事实；不能悄悄覆盖付费回复。
- 对事实错误纠正，不要求作者凭单次观测编造优劣。优先提炼“何时需要重新查询、比较哪一项、什么结果会改变选择”的可执行条件程序，再独立评价。
- 当前样本仅Goliath一次激活的4个决策；并非整局经验输入。全局站点、部署和协同问题需要其完整有效轨迹，不能让作者从这4步猜出来。

## 本轮已完成验证
- 修前三项失败均已复现：防守结算缺语义事实；Skill势力方向漏传；主动干预未进执行。修后同三项一次通过。
- facts-product：真实213–216数据→Wiki事实输入→读取正确势力与原始回执→保留→产品父级stageIndex=1→冷读，通过；3份Provider注入、0真实模型、0Native。
- VISTA双臂及消费者验证进行中，结果以build/ticket-23-slice-249-learning-utility-20261111/vista-product/result.json为准。

## 本轮最终结果（工程与策略分开）

1. 事实投影完成：新模块postgame-observed-decision-v1；Wiki编辑输入、原件读取、Skill方向目录、VISTA执行回交、SkillOpt工具反馈、Memento Native回执接入。同一事实不再从模型理由推断；原始记录和旧付费请求不改。
2. VISTA核心闭环完成：新Meta请求支持父策略+语义程序；Host同源同种子双臂；新实验身份按实际程序/场景识别，不按假设措辞；完整Native事件存入执行记录；父级拿到事实及解释。基线诊断仍可用，但明确不声称已比较干预。
3. 视觉漏接修复：Meta已交付PNG被转成Provider视觉输入，文字保留带索引引用；相同图片去重，原始hash/bytes校验；旧请求身份及已存回复不改变。
4. 自查补修：最初给Memento换事实载体时会丢旧格式回执身份；已用旧已存执行复现并修复。新格式附加事实，旧格式保留traceId/applyReceiptHash并明确Native事件未存，不伪造补齐。

### 验收证据
根目录：build/ticket-23-slice-249-learning-utility-20261111/
- before/result.json → after/result.json：3个具体缺陷红绿；后者首次通过，未跑全仓。
- facts-product/result.json：2项产品事实交接/冷读通过；3份Provider注入，0真实模型、0Native。
- vista-product/result.json：4项通过；实际两臂共2个隔离Native动作、4份Planner/Action注入、3份Meta注入。第一臂完成后人为中断，冷恢复不重打第一臂；候选程序实际进入Planner；两臂原状态/随机/上下文/对手一致；真实事件交给Meta与记忆；Meta保留后method向父级返回完整结果，冷读0重发。
- visual-before/result.json → visual-after/result.json：实际Provider出口从0图片修为1张image_url；正文不再重复base64；保存答冷读不重发，0真实模型。
- memory-before/result.json → memory-after-old/result.json、memory-after-new/result.json：旧回执身份、新事实附加兼容通过；0新Native。
- Wiki首请求来源材料1086586→75875字节（约减少93%），保留全部Native事件及解释分层，原件仍按需读取。此为实际序列化字节变化，不冒称token、延迟或策略提升。

### 尚未覆盖/完成
- 没有再跑完整F6四路（已过旧工程门未重复）；VISTA新边界验证到真实方法返回父级，未新跑四路整场效果评价。
- SkillOpt反馈已接同一事实投影，但原优化器完整新一轮/相关性窗口评价还未新跑；Memento多步时序/空间特征/延迟奖励未完成。
- 本轮新增的VISTA请求出口已证实收到历史PNG；主动实验后的新帧生成与Meta观察仍需作为后续视觉闭环补全，不能用历史图冒充新局面图。
- 原RW的4组High候选未发布、未静默改写、未推进不相关的旧评价。事实修订/合理评价场景/真实四路策略效果仍待。
- 本轮0真实模型费用、0原房写入；后台两个既有对局继续，未重启。

### 下一步顺序
先完成第3项（相关评价窗口、Memento连续短轨迹反馈及空间上下文、主动结果帧），再对原RW做明确有谱系的事实修订；同条件下真实检验能否改变具体决策、收益代价如何。随后RS/RMV/RH。不能再只用“能跑完”作为经验有效性证据。

## 第二批施工：主动实验前后图与评价机会（2026-11-11）
- 新Meta请求v3由Host指定boundary_pair_v1证据策略；模型仍只提供假设/语义程序。旧v1/v2已保存请求、执行身份和付费回复不变。
- 产品分支在首动作前保存本席真实Room投影PNG；窗口结束从同房当前状态生成结果PNG。每帧绑定stateHash/revision/seat/SHA256，数据库仅保存文件引用，交付Meta时校验原字节后转视觉通道。
- Native已提交后中断，恢复只补后图和后继，不重复动作；旧执行若没有前图，明确缺失，绝不用恢复时当前图冒充前图。
- 独立评价预登记机会条件和观测边界；只观测真实已提供的合法选项/阶段，不强制模型执行某动作来凑覆盖。未覆盖、策略未交付、窗口不足都为无结论；旧工程窗口没有机会合同不能作为策略支持。
- 本批门：原已完成主动实验缺前后图复现；新同产品Meta→实验→真实Native后故障→原分支恢复→双图/事实回交→父级完成及冷读；0真实模型。评价另以已保存实际执行事实验证，已过门不重跑。

## 第二批已完成（2026-11-11，后续用户要求继续复盘）

### 实际改动
1. 新VISTA Meta v3主动实验由Host绑定前/后图策略；图片来自本席Room投影，状态/字节校验后送入实际Provider图片通道。原v1/v2已保存操作不改身份，不补买旧请求。PNG仅存在实验目录，执行库保存引用；旧缺前图明确缺失。
2. 产品分支记录实际Planner的阶段、席位、对手、已提供动作菜单、程序及Skill正文指纹，并只将已落Native的状态作为执行证据。参数域只表示已提供查询/选择入口，不证明任意参数都合法。
3. 评价矩阵/配对比较加入预登记机会条件。未注册/错阶段/错对手/策略没有送达都结束为无结论，不把它记成策略无收益，不强迫动作。候选版本由Host绑定；模型不用填写内部hash。只收到Skill目录/身份不算收到策略正文。
4. 定点补修：在线compactStrategyEntry会去审核元数据，最初评价用原件hash误报未读。现抽出完全相同的共享投影函数；6条真实保存的在线摘录逐值一致。程序和全Skill正文不是同一种证据，分别记录。

### 本次范围与消费者
|入口|行为|验证|
|新主动探索|首图→Native→后图→Meta视觉|frames-product 4项|
|Native已落、图未存时恢复|原房补结果图，不重买回复/重做动作|同上真实故障注入及冷读|
|旧保存探索|沿原v1/v2身份；缺图明确unavailable|实现兼容，旧已过门未重跑|
|正式分支Planner|保存实际输入可见内容与选择机会，不改模型提示/规则动作|coverage-product 首条，2 Native|
|独立配对/矩阵|机会覆盖后才比较；无覆盖为inconclusive|coverage-product前三组＋remaining|
|语义配置与冷恢复|Host绑定当前候选，同配置可重复读取但不重复执行|coverage-remaining后两组|

### 证据与未完成项
- frames-before/result.json：真实旧主动实验缺图红例；frames-product/result.json：4项通过，1个真实隔离Native动作。Meta真实Provider传输层实际收到2张PNG（回复注入），没有真实模型费。结果图已目视：地形轮廓、双方棋子、任务点完整可见。
- coverage-before/result.json：真实移动Pass窗口被旧评价当成no_measured_advantage的红例。
- coverage-product/result.json：前三组通过，包括完整矩阵→两臂真实Planner/Action/Native→中性结果；最后正文门暴露上述投影差异，失败原件保留。实际2 Native动作/4对战回复注入。该文件早期sourceMode标签写成只读回放不准确：首对确实执行了2 Native，其余分类只复用同一对；以byExecution与真实分支记录为准。
- coverage-remaining/result.json：只补未过正文/版本绑定/冷恢复共5项，通过；6条原提示摘录一致，0新Native/模型，前三组不重跑。
- 两次具体红例均已对应修复。合计4＋3＋5组受影响检查通过；3隔离Native，0真实模型/费用，0原对局写入。没有运行全库或旧四路整链测试。
- **没有证明策略效果提升**。四路真实效果仍0/4；原RW有事实错误的候选继续隔离，不能直接推进旧R2移动窗口来证明射击策略。
- 下一项：Memento连续短轨迹的逐步检索/反馈、空间任务特征与延迟奖励；SkillOpt原算法对新反馈和相关评价窗口的完整验证；真实RW事实修订/合适独立场景，然后RS/RMV/RH。
- 当前修正清单：1完成；2完成本期主动实验闭环；3机会覆盖完成、连续记忆与反馈仍待；4未完成。Ticket23仍33/36，余S248/S249/S250。

## 第三批下一施工合同：连续记忆反馈（2026-11-11，设计待实现）

本次只读定位发现不是模型学习失败：slice249-memento-product-trainer把queryId、observationRef、stateHash固定在场景初始点，horizon固定1；Planner memory port也验证这个固定hash。因此直接增大动作数会把第二次真实状态判为过期。native-source-port只接受完成执行记录，且使用整段beforeMetrics/metrics；不能把它原样复用为每个决策的反馈。

### 必须一同修改的边界
|生产者|交付|消费者与后继|
|同一隔离Room当前状态/本席可见观察|按当前stateHash绑定的观察、阶段/双方单位/任务与位置特征、真实来源|每个本席决策独立的检索queryId；同状态重复查询复用，不复用上一步身份|
|Planner真实记忆查询及实际prompt|实际送达的case与prompt身份|只有送达过的检索有学习资格；检索执行不等于读到|
|本席动作至下一本席决策（包含对手及必要Host结算）|原生转移顺序、开始/结束状态、双方即时数值与得分、合法性/回放证据|有限决策区间反馈；未完整区间不伪造未来回报|
|逐区间反馈|一次幂等TD更新、可追溯条件经验、下一观察|下一决策/下一训练片段，不重复记账；保留原检索算法及公开的奖励定义|
|训练冻结|同一特征合同、病例与critic快照|冻结评价端用相同特征提取器；不能训练用空间特征、评价仍用四聚合值|

### 范围与风险
- 原单步合同/旧已完成记录不改，新增明确连续短轨迹模式，依Host预登记Native动作上限/回合边界结束。不是让模型模拟整场。
- 先保留已授权score_delta奖励，零变化明确无本次奖励信号；不能将整场胜负归给首个检索，也不能私加伤亡/路线加权总分。得分延迟通过相邻决策区间与TD后继联系，而非编造即时奖励。
- 特征提取共用一个模块供训练/Native回执/冻结消费者；阶段、当前结算角色、双方单位状态、地图/任务、坐标/距离要保持尺度和阵营方向一致。未知来源显式缺失；未经真实查询的可达性/控制权不得用欧氏距离代替。
- 接受动作后进程退出，先从真实journal找该步并补反馈；已提交的反馈沿appliedFeedback复用。读资格、回执身份、费用不清零。
- memoryTrainer和冻结消费者的真实检索内容也应接入第三批评价覆盖；当前第二批只完整实现了Skill正文与VISTA程序，不冒称Memento已覆盖。

### 单步验证顺序
1. 用两个已保存不同Native状态证明旧静态query身份/四聚合特征不足；不新增真实模型。
2. 新同产品短轨迹：两次本席决策，期间合法对手动作/Host结算→每步当前检索→实际prompt送达→区间反馈→父级完成。只注入外部回复，Native与存储真实。
3. 一次在Native提交后中断，一次在反馈提交后中断；分别从同一断点补后继，不能重新买请求/重走动作/重记经验。
4. 冻结后用同一特征模块检索，确认训练/评价版本一致、不能写回critic。工程通过后才允许真实RMV试验。

本段为施工计划，尚未改Memento代码或完成上述门。已完成的第二批12组验证不重跑。


#### 第三批实现入口（施工）
新配置 trajectory.kind=decision_intervals_v1/maxActions 显式开启有界连续窗口；既有单动作配置与身份保持。训练父级→branch factory 的 beforeDecision/finishLearningWindow→continuous memory port→runtime feedback→freeze，全部使用同一 Room/Native。检索和区间绑定由 Host 负责，模型仍调用普通记忆工具。新 native_spatial_phase_v1 特征由训练与冻结消费者共用：双方公开兵力/分数、阶段/行动方、4×4棋子中心占用与重心、激活计数；不据此推断底盘射程、路径或控制点结论。反馈只用当前决策到下一己方决策/窗口结束的已执行Native序列，保留零分回报与对方行动。
唯一验证 scripts/verify-slice249-continuous-memory-product-20261111.mjs：真实产品外层四动作，注入Native后和反馈已提交两处停止，冷恢复后冻结；已过第二批门不重跑。修前 static binding 复现见 memory-continuous-before/result.json。当前尚未宣称工程通过或真实策略有效。


#### 第三批结果：连续记忆核心通过（2026-11-11 12:42）

本项交付：同一产品 trainer.advance 从有界局面执行到冻结策略；每一实际己方决策使用自己的状态身份。先前“直接把单动作窗口放大”会继续引用初始状态的问题已复现后修复。

| 边界 | 实现与本次证据 |
|---|---|
| 当前Native观察→检索 | memento2-native-observation-v1 + memento2-continuous-memory-port-v1；共享62维有限特征，检索由Host绑定，模型仍调用原记忆工具 |
| 在线Planner→实际结果→下次己方决策 | branch factory 的 beforeDecision + executor 的 finishLearningWindow；真实Native、回放、来源不变证明后收区间，包含对手及强制处理，不猜未来 |
| 结果提交/冷恢复 | 持久观察、pending、区间outcome；复用原runtime幂等更新，反馈已提交后再次恢复只补查询完成，不重复Q或记忆写入 |
| 冻结消费 | memento2-frozen-policy-v1 使用共享特征投影，评价只读；旧单动作/聚合特征合同保持，新模式显式选择 |
| 条件经验内容 | memento2-learning-runtime-v1 新空间观察附 before/after 精确位置、阶段和双方指标；普通memory port及在线回执投影保留，旧记录不补造条件 |

**正式产品单步**：scripts/verify-slice249-continuous-memory-product-20261111.mjs，结果 memory-continuous-product/result.json，5组通过。原隔离分支实际为 P1 Pass→P2 choose_first_actor→P1 Pass→P2 Pass，4次Native、12条注入外部回复、0真实模型。形成两个各含2次Native的反馈区间；后一己方Planner真实收到新记忆。Native应用后、反馈已提交但查询尚未完成两处故障均恢复。最终冻结策略冷读无新房间/请求/动作/反馈。

**补充字段缺陷**：memory-context-before.json 记录新case丢弃已有前后位置条件。定点修复后 scripts/verify-slice249-memory-context-20261111.mjs 两项通过，memory-context/result.json / delivered-query.json 保存实际条件内容。复用真实区间、仅注入研究反馈送达标识，不冒称新的模型送达；最终查询使用原产品memory port与在线共享投影。没有重跑5组产品验收。

两次中途问题分别为：新interval记录漏写SQLite必需updatedAt（实现错误，已修）；注入夹具误假设P2突击阶段有Pass，实际菜单为choose_first_actor（夹具错误，改选真实有限菜单，未改Rules）。首次无Native进展却误标通过的断言已撤销，first-attempt.json标invalid_engineering_proof，原日志保留。第二次首动作证据保留，--resume-after-native只续余项。

**效果边界**：两个区间scoreDelta都是0，不声称学到了获胜策略。TD/Parzen算法、score_delta定义未改，不增加激进/占点提示分数；当前只是相邻决策区间反馈，未声称已验证跨整局的长期信用分配。位置特征不是底盘距离、LOS或可达性判断，实际决定仍须查同一规则工具。原RW事实有误候选继续隔离；本工程候选不发布。

**剩余顺序**：
1. 补冻结记忆在相关性评价矩阵的策略送达注册（当前覆盖注册仅支持Skill正文/VISTA程序，不能把Memento查询已运行当策略效果）。
2. SkillOpt完整新反馈消费及同产品后继；不重复第一/二批已过证据。
3. 对原RW做有来源的纠错候选；使用相关窗口开展真实路线实验，区分候选产生、实际消费和独立策略效果。

T23 33/36；S248对局、S249复盘、S250总验收未关闭。原两局04:41:59Z仍R4Assault运行（Daelaam194、Daybreak153动作），未重启。


## 第四批：冻结记忆评价接线（施工）
当前缺陷已复现：机会合同只支持Skill正文/VISTA程序，Memento冻结策略不能注册。
- Host从候选memento2Policy绑定policyHash和真实case内容指纹；模型不填内部身份。
- 实际Planner的记忆工具结果必须含正确本席/房间scope、当前stateHash、策略版本，以及整条case或显式null；查过工具/只见目录/旧状态均不算送达。
- 数值检索策略含VOID（不取经验）选择：评价整个检索策略时可记录它，但单独报告无经验选择数，不能冒称读到经验；指定caseIds的经验验证则必须真正交付对应正文。
- 配对/矩阵共用同一绑定与覆盖函数；无覆盖为无结论，不强制模型采纳。训练来源与评价来源仍必须隔离。
- 本次工程只执行1条新候选Native分支，复用输入完全一致的已过基线记录；用development配对证明新消费者，不能把同祖先训练样本冒充held-out。矩阵的同祖先拒绝也要验证，旧矩阵计算与冷读证据复用。
- Native/模型/查询不重复；原错误RW候选仍隔离。

验收输入核对：早期单动作基线缺本次冻结记忆必需mapTaskIdentity，不能伪改旧controlsHash。改为复用第三批完整4动作基线（配置逐值相同），仅执行4动作候选；不重打已过基线。


第四批对照前提修正：上述4动作旧基线实际上由memoryTrainingFactory在线学习产生，不能仅凭输入字段一致认作冻结评价对照。旧比较结论撤回（baseline-validity-correction.json），保留已完成的候选实际送达、故障注入、父级冷恢复证据。仅新跑一次不带训练器的4动作基线，复用候选；不重跑候选/已过门。该development工程比较仍不充当独立策略效果。


## 后续六步交付口径（本轮先完成第1步）
1. 冻结记忆评价工程接线：当前状态下真实正文送达、VOID区分、同条件冻结对照、来源隔离与冷恢复。只是评价能力，不是策略提升。
2. SkillOpt完整反馈：Native实际动作/对手反应/目标和前后指标进入原版分析器实际读取的conversation，再到编辑/下一执行/结果回交。
3. Wiki事实修订：原错误候选隔离，以原件和权威规则修正计分、伤亡及适用势力，保留谱系。
4. 三条单路线真实实验：RW、RS、RMV分别使用有效真实来源，得到可检查的条件经验/候选，允许没有有效更新。
5. 混合与四路独立比较：RH组合，四条路线统一相关机会、独立来源及指标，记录实际行为和收益代价，禁止训练来源冒充独立验证。
6. 中文结果与版本选择：可读经验、改动原因、动作对比、费用和适用条件；无收益保留旧版本，有支持也不扩大适用域。

### 第2步来源诊断（只读，尚未宣称修好）
postgame-skillopt-product-adapter-v1把metricDefinition/metrics/horizon放在结果顶层，而原版SkillOpt reflect.py的fmt_minibatch_trajectories主要读取conversation.json和少数头字段。因此“结果文件有数值”不等于优化器读到了完整评估目标和前后变化。当前conversation逐publicTrace映射，还可能漏掉没有公开理由的Native结算。
修复边界：真实Native执行记录→共享事实投影→SkillOpt conversation核验条目/逐Native动作→原桥接落盘→原分析器实际prompt→编辑后继/新结果。事实由Host填，公开理由标为解释；无对手初值的旧记录显式缺失，不伪造补齐；反馈目标不能私加策略权重。先用已保存原生记录复现实际分析输入缺字段，再走原产品端口与原算法分析/候选后继和冷恢复，已过算法门不重跑。


### 第四批完成结果（2026-11-11 13:06:27）

- 修改共享postgame-strategy-coverage-v1：配对、独立矩阵、实际Planner观察共用冻结策略注册/送达判定。模型不填写hash；不改线上prompt、检索选择或规则动作。VOID与真实案例正文分别计数。
- memory-evaluation-before/result.json复现原注册不支持；memory-evaluation-product保留4动作候选、实际prompt、提交后故障恢复、错状态/席位/版本/正文异常注入、同源独立评价拒绝。旧训练基线的比较资格撤回，原因及保留范围见baseline-validity-correction.json。
- memory-evaluation-clean-control/result.json：仅新执行不带训练器的4动作基线，复用已存冻结候选；同状态/随机/上下文/控制一致，当前正文送达，外层配对完成为no_measured_advantage；冷读不调用executor/Provider，2项通过。候选不重跑，原候选记录逐值校验未变。
- 本批合计8隔离Native、24条注入外部回复、0真实模型/费用、0原房写入。没有重跑已过第二/三批门；没有把训练场景标为held-out；没有声称策略理解或收益提升。
- 六步清单第1步工程完成，余5步。第2步SkillOpt完整新反馈仅完成来源诊断，尚未改动、尚未验收。真实四路效果仍0/4，原有事实错误RW候选隔离。

本批文件：packages/strategy-skills/postgame-strategy-coverage-v1.mjs；三个memory-evaluation验收脚本；本报告与当前工作/任务记录。原结果/费用/游戏断点保留。


## 第五批施工合同：SkillOpt反馈到真实分析输入
用户约定：事实由工程填充；模型负责比较、解释与编辑，不让模型重建已知分数、伤亡或执行身份。
|来源→消费者|本次交付|恢复/兼容|
|---|---|---|
|Native分支executor→结果|补对手初值；已有双方终值/本方初值保持|只新增记录字段；旧记录无初值则明确缺失，不回写原件|
|execution事实投影→SkillOpt rollout|以Native序列为主，公开理由可选；声明目标/观测边界/双方前后数值进入conversation核验条目|旧无Native日志保留旧解释、标注无原生详情；不推断新攻击|
|原桥接conversation.json→原reflect分析器|实际分析prompt收到上述事实，包含编辑后新结果|原算法/权重/模型端口不改；已存回复不重购|
|原Trainer编辑/选取→下游候选执行→反馈|验证实际修改内容进入Planner，Native结果回到原Trainer选择；保存回复后冷恢复|0真实模型；既有算法收敛/网络门不重跑|
验收先复用旧真实产品结果经原rollout与原formatter复现缺字段；再执行本次受影响的一轮原Trainer产品交接，注入模型答复、真实Native，检查实际analyst输入及后继，最后冷读。旧完整算法多轮验证复用，不据工程结果声称策略提升。


### 第五批验收结果（2026-11-11 13:24:23）

**产品改动**：postgame-product-branch-executor-v1新增实际对手初值；postgame-skillopt-product-adapter-v1新增projectSkillOptFeedbackConversationV1，以原生序列、目标和双方前后指标构造原分析器真正读取的conversation。原观察投影/记忆回执身份未改；已保存请求和结果保持原样，恢复优先使用原答。旧记录无对手初值或Native日志显式标缺，不能从模型理由补事实。

**消费入口**：Web/CLI共用scripts/support/slice249-learning-product-host-v1的methods；postgame-learning-methods-v1 SkillOpt分支调用同一rollout和固定原Trainer。保存答恢复共用原runtime与rollout.recover。本次没有改父级编排/发布，父级四路交接引用既有F6通过证据；本批新验收到实际原Trainer接收候选新执行结果并完成，不冒称重新跑过Web或四路整链。

**最少充分证据**：
- skillopt-feedback-before/result.json：旧真实Native结果经产品rollout与固定原版fmt_trajectory，确认目标/前后指标未进入分析器；只读复用，0新Native/模型。
- skillopt-feedback-product/result.json：5项通过。实际原版分析请求有目标/双方初末值/原生动作；回复已存后中断，恢复不重购分析回复、不重做基线及训练前缀；编辑内容真实送达Planner，候选新执行反馈交回Trainer；无理由Native保留/旧缺事实显式缺失；最终冷读无新执行。原Trainer一迭代，3隔离Native、6对战回复注入、1优化器回复注入、0真实模型。固定指标下候选无改善，原算法reject=1/accept=0，保留旧版。
- two-seat-feedback-result.json及stored-two-seat-original-input.txt：复用第四批已完成的4个真实双席动作，双方行动均进入新反馈与原formatter；0新Native，不将此称新训练或独立评价。
- 未重跑已过F6、多轮原算法、Provider异常等不受影响门；未修改规则/评分权重/上游原版代码，没有发布候选。

**范围**：证明事实反馈确实交给算法及其产品后继，不证明模型学到了经验。原RW事实错误仍隔离；第3步应修其事实和势力适用范围，再按相关窗口执行真实实验。六步2/6完成、余4；四路真实效果0/4；Ticket23仍33/36。

**并行对局**：达拉姆R4只读审查108动作，回放不一致/缺回放/请求失败/截图警告均0；5:4＋本回合5:2=10:6。Adept7一次有限搜索无候选，原回复明确noLegalPositionProven=false，模型选择合法decline并继续；未认定全域不可达，不强制动作。原房进第五回合，Daybreak第四回合仍运行，不重启。

对局后续05:23:27Z Daelaam到预设R5初始化检查点正常退出，非异常。R4审查完成后05:25:48Z以PID90704从原r224续第五回合；原配置、账目和房间保留，未重演前缀。以该新运行记录替代“原PID仍活跃”的旧观察。


## 第六批：已生成 Wiki 候选的事实修订（第3步）

已复现：原 warreport2-rw-live-v1 在 methods/stageIndex=1，公开产品无修订操作，下一步只能去旧评价窗口。before.json 为只读复现，无模型/Native/原库写。

验收卡：Host 注册事实审查包（已核原件的事实、适用域、证据引用），Web/CLI 仅选择 reviewId；产品绑定当前候选/轮次/席位，生成显式新修订子记录。旧候选、Wiki、模型原件和计数不变。Wiki 编辑者收到原主题及核对事实；Skill 作者收到同一事实包，并从本轮干净基线做局部编辑，避免错误追加残留。不会由 Host 代写战略结论。

生产/消费：postgame-learning-product.reviseWikiCandidate → 持久 handoff → learning-methods.wiki → scenario-review.start/buildWiki/navigateWiki → wiki-navigation → 原增量编译/资产 → 父级汇合。Host 注册口、HTTP revise-wiki、CLI revise-wiki 共用产品方法；未新增前端按钮。事实包纳入新子记录身份；旧请求未带该字段时身份不变。

修订完成停于 methods/stageIndex=1、paused/candidate_fact_check_required，保留旧候选快照；本次不调用独立评价、不发布。相同 reviewId 幂等、改变已登记内容或候选不匹配拒绝；异常在保存答/子结果后恢复仍消费原件。验证使用真实原研究最小副本、正式 Host/HTTP、Provider 注入，覆盖保存回复中断/父级汇合中断/冷恢复。原增量编辑已过证据复用，不重跑无关验证。工程通过后仅原研究进行一次有界事实修订，核正文后再决定相关性评价。

### 第六批工程结果

已完成：共享 product/methods/scenario-runtime/wiki-navigation 四层、Host 注册、HTTP 和 CLI 入口。事实审查只从 Host 注册材料取；网页请求不能自填事实包或文件路径。原记录不变，新修订明确记录被替代候选及父 Wiki；从本轮基线合成，避免错误势力追加保留。

实际公开 HTTP revise-wiki→同产品方法→3次 Provider 注入→Wiki修订＋正确目标局部编辑→子结果已保存后故障→冷启动父级汇合，5项一次通过。冷恢复未再发送、旧原件逐字不变、旧调用数不清、同ID幂等/修改登记拒绝；paused候选不自动进入评价。没有新增Native或真实模型。此处故障点是子结果已保存/父级未汇合；Provider单答保存后恢复复用既有wiki-owner-repair与增量恢复证据，不声称另跑一遍。证据 wiki-fact-revision/product/result.json。新前端按钮未做，共享HTTP与CLI可调用。

真实修订：原study warreport2-rw-live-v1，新显式事实修订版；增加已冻结8.7.3/8.7.4和Hold Position原文供作者核对，非数据更新。保存到原产品库，输出原trial/wiki-fact-revision-live。真实结果尚待完成和正文检查，禁止提前称可用或推进旧R2移动评价。

### 第六批真实停点与定点修正

真实Wiki已返回，Skill作者三份补丁完全相同：将审查摘要coreLesson标签当成procedure原文。真实送达Skill全文中不存在该锚点，非丢正文；旧pendingProposal在错误后持续重送，纠错只报NOT_FOUND、没有明确区分“摘要标签/当前可编辑原文”。三次后原子流程暂停，未扩大请求。此为输入组织/模型编辑定位失败，不伪称事实已全部修好。

定点改动：新缺失锚点纠错合同给出选择的当前章节、原文与追加句柄，明确旧提案尚未执行、摘要不是锚点；不由Host把replace擅改append。错误后不再携带旧pendingProposal。同一错误原回复重复时立即停，不再自动买第二个一样请求。已有三次停点保留全部记录，以已授权“明确修复后补一次”做一次新版作者交接，若再读或再失败停在边界。先用原失败子记录经同Host/产品进行剩余恢复验证，复用已过修订注册与父级故障证据。

缺失锚点恢复门：成功作者注入已到父级候选；夹具误将propose待编译槽纳入历史原答不变断言而失败（非产品缺陷），保存成功后继。仅从该保存后继补历史核对/冷读，再用另一隔离副本注入原错误一次，证实停止且父resume不追加调用。3项通过、共2次注入、0真实模型/Native、已过前缀不重跑。target-recovery/result.json；first-fixture-failure.json保留。原真实停点按已有一次补验授权，仅恢复一条作者请求，旧5调用及原7计数不清。


### 第六批结果收口
StarCraft T23/S249（2026-11-11T05:57:15.607Z）：第3步Wiki事实修订交付完成。原study warreport2-rw-live-v1 的新版仅给正确Terran→Kerrigan Swarm Skill第一procedure追加5条规则/回执解释，其余10技能及原步骤不变。原4组High未带入新Skill；Wiki第4条预测建议仍未解研究、候选仍隔离。没有证明武器顺序/策略收益，勿推进原R2移动评价。当前权威结果 build/ticket-23-slice-249-warreport2-live-20261111/wiki-fact-revision-live/{result,content-audit,usage-summary}.json；旧trial根result为历史。真实修订6调用/208074 units，研究累计12调用/658485 units。缺失锚点重复回复已修为精确章节纠错与相同错误即停；同产品注册/恢复5项、纠错后继/冷恢复3项通过，已过前缀未重跑。六步3/6限定交付，剩三路线真实实验、混合/四路独立评价、中文效果与版本选择；四路独立效果0/4。详docs/research/ticket-23-slice-249-wiki-factual-revision-result-2026-11-11.md。T23仍33/36，余S248/S249/S250。

S248：Daelaam原PID90704、Daybreak续跑PID96884经ps核实仍在，均R5Movement，最近235/192动作；不是以JSON running推断。Daybreak R4只读审查98动作、回放/Provider异常0，3:2→6:3；六次有限搜索后模型3move/1ability/1finish/1pass，没有全域不可能证明。已在05:42:44Z按原房继续R5，未重开/清计数。来源round1-restarts/daybreak-round4-audit-20261111/semantic-review.json。


## 第七批：相关射击对照的评价指标
StarCraft T23/S249（2026-11-11）：第4步相关射击对照已启动，matrix=warreport2-rw-factual-revision-assault-evaluation-v1，PID6985。输入为当前Daybreak R4原生检查点r144/r160（hash相符、无pending），与known训练213–216不同来源；2个窗口×新旧两臂，每臂最多8Native，原房不写。先修复直接缺口：pair/matrix原先仅按本方指标判断收益，忽略已有敌方损失。新增可选criterion.perspective=opponent，旧无字段语义/结果形状保持，guard仍本方；缺敌方值不补0。具体红例复现错误retain，改后公共matrix→pair→完成/冷恢复4项一次通过，5执行结果注入、0工程模型/Native，旧绿不重跑。真实评价使用敌方Supply下降为主指标、本方Supply/得分不损失为guard，同时报告实际动作/双方损失；单种子只作有限观察，无总体优越性声明。证据build/ticket-23-slice-249-learning-utility-20261111/wiki-relevant-evaluation/{preflight,matrix-input,run}.json，metric-{before,product}/result.json；真实尚未完成，原候选仍隔离，旧study保持paused。完整可读修订版在原trial/wiki-fact-revision-live/revised-terran-vs-kerrigan-skill.zh-CN.md。六步3/6限定交付，余第4三路线真实、第5混合/独立效果、第6报告，效果0/4；T23 33/36。自动提醒仍PAUSED，不重启。

本次改 packages/strategy-skills/postgame-paired-product-runtime-v1.mjs 和 postgame-evaluation-matrix-v1.mjs；共同校验可选perspective，paired从真实opponentMetrics计算，matrix按同一方向聚合。既有score/supply/livingModels/livingUnits本方deltas保持，新增明确objective与opponent字段仅显式新配置生成。验证脚本verify-slice249-evaluation-perspective-20261111.mjs只复现这一具体缺口；注入结果只证明评价接缝，不能冒作Native或策略改进。真实执行由run-slice249-wiki-assault-evaluation-20261111.mjs编排现有matrix/executor/branchFactory，不另写Rules、Planner或评价算法。
