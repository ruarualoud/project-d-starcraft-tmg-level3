# E221：历史问题与当前作者条件分开

T27/S272 P1/P2/P5。原D已用完第四审补验，本项只工程验证，不追加模型。

## 责任点

assessRosterWorkflowReadinessV1把所有已落盘作者的历史necessary_fact/author_decision累加为requires_explicit_review；createRosterWorkflowReviewAssignmentsV1再把每个历史问题变成终审必答项。E219/E220虽交付当前future_condition和地图域判定，仍未改变这个旧职责清单。D当前四问题因此每次被要求重新判“必要”。这是任务资格生命周期问题，不是工具把unknown变成了不可达。

## 共享合同

1. Producer为已持久化、当前draft/scope精确匹配的作者操作与原生保存结果。复用E219 projectRosterWorkflowDecisionOutcomeScopeV1；未提交、错scope或伪造结果不能改变任务资格。
2. 同一原问题按exact question标识匹配最新当前作者分类；不按文本相似度合并问题，不替模型改分类。
3. 历史清单全部保留。当前future_condition/optional_probe/authored_choice进入显式条件/选择历史，不再自动重建为旧必要事实终审检查；知识仍未证明、事实仍未批准。当前necessary_fact/author_decision及没有当前处理记录的旧问题仍保留；answered_fact仍需独立事实审核。
4. 当前Plan的五个领域审核、整体一致性、Native审表/预算/事实检查仍全部必需。作者不能凭条件标签跳过一个当前领域的否决、未完成工具或工程阻塞。
5. 新终审合同v3采用上述分工，旧已发/保存的v2不改判、不清计数、不自动延长D第四审。当前条件历史继续交给真实请求读取器，现有E219/E220源投影不被移除。

## 消费者与验收

collectRosterWorkflowAppliedDecisionsV1 → readiness当前/历史问题 → 新reviewAssignments/recheck → review-context原件交付 → 旧/新检查覆盖校验与正式finalAssessment。

先用原D四条真实问题红例证明旧检查仍强制继承，再验证新合同保留条件、不抹掉历史/必要事实、不认可伪造或过期分类，旧v2仍停。随后同Product新合同任务输入→明确标注离线回复→正式汇合/当前领域否决仍阻塞→冷恢复。只跑受影响路径，0模型/Native，原D字节不变。工程成功不计真实收敛或策略改善。

## 2026-11-06 当前实施与局部结果

四个运行模块已接：roster-question-lifecycle-v1 新增唯一当前分类选择；decision-records附精确原生保存事件序；readiness负责新v3任务／重审资格；review-context从同一当前记录选择实际交付原文。新任务和请求不再用不同排序挑选作者。原有v2付费任务与第4审不变。

真实D反例RED已复现；同输入GREEN4项通过（build/slice272-question-current-e221-F2CBlN/green.json），PID13625 exit0，不重跑。四条未来条件保留来源和未知；缺当前记录或仍必要的问题保持义务；旧第4审未自动升级或批准。

正式Product工程验证49945正在隔离副本执行：使用新v3任务和原已付费审核中未变化的回答做明确离线注入，先观察正式外层ready_for_release，再注入当前地图域否决，验证不能被作者条件标签绕过，均做冷读。0真实模型／对局；仅此验收不代表真实策略准出。下一以product.json及实际句柄为准。

## 本轮真实终态与未过边界

原D数据构造的新v3实际请求已经正确：四条current future_condition与作者来源均已送达，五领域当前审核均已送达；检查清单15项，条件仍unknown，没有改Plan或原D。该条已保存positive-request-1.json，不重跑其断言。

余项未通过。第一次离线夹具误把模型短句柄q1…当内部checkId；第二次改按文本匹配，又遗漏产品对历史问题的展示前缀；现在已改为直接调用产品projectRosterReviewObligationsV1.byHandle，禁止再在夹具猜映射。两次均在返回注入答复前抛ERR_ASSERTION，0真实Provider/0Native/0有效注入答复。测试的120秒边界先报超时，随后保存的具体错误证实为夹具映射；不是外部网络故障或模型失败。

第三次误再次申请已存在的测试重试授权，产品以UNRECONCILED_DISPATCH_MUST_NOT_RESTART拒绝。第四次依据已有明确修复后一次补验，仅尝试原授权状态；正式外层正确保留失败重试为blocked，没有再次派发。四轮记录全部保留product-attempt1…4.json／日志，未改重试保护、原费用或生产断点。当前产品证据仅请求交接1/5；局部4项通过不重复。PID85550已exit1，没有仍在执行的本项验证。

脚本已准备--rebuild-unfinished-fixture，仅在新隔离目录从同一原D状态建立正确的离线回复消费验证，保留失败副本及已过请求证据。尚未执行；三轮及一次额外机会已用，需要新的明确补验范围。接下来只完成正式外层消费→ready_for_release→当前地图事实否决仍阻塞→冷恢复，不调用真实模型，不发布正式Plan，不启动对局。旧v2第4审仍未改判，原C E218余验也未擅自恢复。

## 下游消费者静态核对（补验授权仍待）

本轮未执行测试或模型。核对正式发布createRosterWorkflowAcceptanceV1：只消费finalAssessment的六领域当前引用，仍要求原生合法军表、无必要未解/活跃工作，发布包strategyImprovementProven=false；没有另按历史问题重建门禁，不需改动。条件观察和延期假设查询均保留unknown/unresolved、原输入/证明范围与advisorySkillEligible=false，不把当前作者决定当成测量结果。

发现与E221直接相关的复用消费者遗漏：roster-review-reuse-v1.mjs的unshownQuestionBackground只识别carriedQuestions/strategyQuestions。v3实际送达的carriedQuestionHistory、currentQuestionDispositionContext未被识别，可能被误当作未送达背景而复用旧判断。已在同一检测器加入这两个源字段；它只收紧依赖资格，不改旧审核、作者决定或原生结果。本项静态源码修复尚未执行新的行为验证，不计新增已过项。另将readiness新合同升级说明改成准确的旧清单→当前清单交接，不再无依据声称此前未送达作者决定。

E221现共5个运行模块；此前局部4项及实际请求1项证据仍按原范围保留，新复用守卫不借用那些绿灯。产品余项及当前问题改变后的复用边界仍需在获准范围内验证，再决定真实请求。原停止/计数/未知费用不变；没有因自动目标续行而重新调用模型或解除补验限制。


## 本次获准隔离重建与审核尺度核对（2026-11-06）

用户明确允许一次零模型隔离重建和余项验证，授权保存于supplemental-authorization-20261106.json。PID16163已exit1；原失败副本保留，新副本为product-rebuilt/workspace。0真实Provider、0Native实验、0有效注入答复。产品仍1/5；没有重跑已过的请求交接断言，没有恢复原C/D。

这次不是此前短句柄映射错误：新请求q1–q14均可精确映射到旧审核答案，q15在新版义务中新增、旧付费round4未回答。内容是“是否采用no_material_difference分支，删除Goliath并加入第五支升级Marine”。当前作者已有decided_here记录，说明保留原案；当前v3将其列为requires_explicit_review。夹具误假设每条新义务都有可原样复用的旧答案，故在生成回复前抛断言。不能填造一条通过答案或删掉本项来声称工程通过。原始请求见rebuilt-positive-request-1.json，失败见product-authorized-rebuild.log和product.json。此次单次授权已使用，未再运行。

用户本轮要求核对审核尺度，源码与原件表明仍未统一：
- readiness的component_choices明确要求用途、替代选择与协同的策略合理性；resource_allocation:opportunity_cost要求策略理由足够充分。
- rosterReviewCheckPassedV1仅接受supported/conditional且无necessary_fact/author_decision；通用终审没有统一的“严重事实错误才阻塞”分类。因而策略性requires_revision也能阻塞。
- E218只给可选比较收口接入事实/建议分流，尚未证明全部终审采用同一政策。

真实D r31前三审均反复同四条历史问题：三条涉及整组单位第二回合联合到达与控点，一条涉及从红方边进入的整条火力线路线。三次审核正文均承认有单单位见证、联合搜索未证实且非不可达证明、当前Plan保留为条件性意图；却同时把它们列为necessary_fact，导致阻塞。不是三个新计算错误，也不能解释成模型不理解策略。

后续实施边界：事实核验负责当前已采纳断言与规则/库存/费用/工具结果的一致性；阻塞必须指明具体当前断言、权威证据和实际影响。策略优劣、收益是否值得风险、显式未来条件及未证明全局更优，记录为建议/条件，由作者决定；不以“再证明理解”无限派发实验。最终必填决策缺失仍属产品输入缺口，不能与策略不佳混为一谈。若一个具体立即执行动作缺少合法前提，执行门仍拦截。该统一终审政策尚未实施验收，不宣称本轮已修完。


## 当前实施卡：统一终审事实边界（2026-11-06）

用户要求修复→工程检查→实验，并先审视环节合理性。P1/P2/P5：最终审核只拦当前已采纳的严重事实问题；Teach仍可挑战策略，但不能把偏好变成发布条件。将“审核意见”与“发布阻塞”分开保存，不把旧verdict改成supported。

来源/消费者：
1. readiness新审核/作者修订后的新复审声明finalFactPolicyVersion；已付费旧任务按旧协议，不回写。
2. read-role在原子范围缩减之后、题号与库存编译之前生成同一政策和assessment语义槽；首次/局部纠错/同请求重试共用，保存回复仍按其原请求。
3. Host核对当前claimQuote、实际引用和现有读取资格，不让模型填成本/Supply/回执；语义判断仍是模型解释，不伪称确定性事实证明。
4. 同一有效阻塞判定被父级原子汇合、finalAssessment、review-owner、复用器消费；版本变化不得复用旧政策新否决。当前缺失结构/原生非法/真实工具故障仍由原工程门阻塞。
5. 当前作者decided_here是已完成选择，与authored_choice同属非事实证明任务；它不能证明选择最优，也不免除当前Plan事实检查。

已知反例：D三次同四个未来条件重复阻塞；E221旧付费答案不足以覆盖新任务。工程夹具不再猜“旧答应全部通过”，需标明每条注入的语义类型和范围，使用原生短句柄与实际题目，保留负例。唯一受影响产品检查沿原E221入口扩展，保存输入→消费→汇合→当前事实拒绝→冷恢复；不跑无关旧门。通过后只对受影响D终审做一次真实实验，保留历史/费用，不启动对局。三轮停止仍适用。


### 本轮工程发现与来源修复

新政策第一次正式Product运行：当前历史问题输入、策略意见不阻塞、父级汇合ready_for_release、冷恢复保持三项已通过；负例未通过。负例两次在本地校验报“assessment额外字段禁止”，已经停止重复。

根因是read-role同时持有request.responseFormat.schema与较早的providerSchema：历史题路径因原题号恢复状态会读取最新完整Schema，普通地图域仍拿旧完整Schema。新字段实际已交给模型，消费端却拒绝。这是生产验证器来源分歧，不能靠让模型删字段解决。现把完整终审Schema编译提前到纠错投影之前，并在最终请求边界同步同一格式；保存答仍读取其真实原请求。新版正向路径完整Schema等价，已过三项不重演。

PID80791仅续同一负例消费与冷恢复；原隔离已保存回复、原失败、计数保留，不重建新夹具，不调用真实模型。测试Adapter增加遇到local_contract_feedback即停止，防止测试实现重复发送同一无效回复。


### 终审政策余项：测试与产品职责分别定位

第一次新政策工程检查通过正向汇合/冷恢复3项，反向发现真实Schema分叉：模型收到新版assessment字段，但无历史问题的消费路径仍用旧Schema；已把完整合同生成前移，并同步普通、修复和读取后的校验来源。第二次只续余项时，夹具对任何旧local_contract_feedback一律抛异常，未消费新回复，被产品如实记录为ambiguous；这不是新的模型或事实错误。已改为检查实际保存请求的Schema，再通过现有Product恢复入口续行；旧失败/次数原样保留，不手改状态。第三次且仅剩余检查PID89898在跑，已通过前缀不重跑。

独立复用已有库存原件的合同验证已过：20条确定性比较接入新assessment，无模型/Native调用。它只证明字段合同，不能代替全Product。真实实验入口已校正为D r31第4审原件；case.json的第3审只属于工程历史夹具，不应混作本次生产来源。

合理性边界：终审只审当前实际声明的事实及条件；战略偏好不阻塞，不签发新实验。公开理由和原判词仍保存。Host验证当前原句、引用资格和Native数据，文本含义仍由审核模型解释，不能把有引用夸大成工程已经证明矛盾。


### 新政策工程准出与真实实验启动

PID89898 exit0，product-fact-policy.json为passed、5/5。最后一次只执行尚未通过的两个边界：实际Product消费合成current_fact_conflict后阻塞；冷开Product后仍阻塞且原生产原件字节/已发布回执不变。此前3项正向输入/汇合/冷恢复未重跑。整个离线实验0真实Provider、0Native实验；合成反例只证明门禁路由，不代表实际地图有事实错误。

已按用户修复→工程→实验授权，在原D/DS创建新终审round5（保留round4与r31原稿），PID93300，日志F2CBlN/live-fact-policy.log，结果以live-fact-policy.json为准。此次不接受/发布军表、不启动战斗，不恢复C/K3/A2B2/原B。


### 最终结果：修复→工程检查→真实D实验已走完

真实PID93300 exit0，状态ready_for_release，finalAssessment.readyForRelease=true，semanticIssues=[]，14项当前终审检查全部supported/consistent。D仍是r31，原军表/Plan与第4审回执均未变；0新Native实验、0对局，未调用正式accept/publish。原C、K3、A2/B2和原B r23/event12227未恢复。

两次真实调用（首次审核→所引用原件补读后确认），没有结构/语义纠错；第二次请求含citation_read_recovery_contract，不是再次发明问题。计量：input 475188、output 7016、total 482204 units，Provider合计37.637秒。此处无价格合同，不伪造人民币费用。

- 最新结果：`5b56e83b3cd6fd39150262131f157a1e355b840a187881ba27f6f1484d402c01`。
- 请求1：`7c889127629b99218a2a432ab44078bfbf46507ffcf77b631e3894650638f384`；回复1：`4e747be2af4f17b0bb696f65006f3e155ff8404b0669855b79c1a2481208b3c8`。
- 请求2：`52ec8dd43229bedb0dfcd6e07115dd6f3b1c7a231086aa605e4282cf1345d0dd`；回复2：`ff59cfa8714fcc8b12e7ce702fbd2ab6a2a29876a3ba942d353c9cfd4c502ddc`。
- 工程：`build/slice272-question-current-e221-F2CBlN/product-fact-policy.json`；真实：同目录`live-fact-policy.json`，原始请求/回复在原D artifacts。

本轮实际修复了终审职责，不修改或替模型美化策略：第二回合四队联合占点与完整编队路线仍是未证实条件；有限搜索无见证既不证明可达也不证明不可达。审核现在检查Plan是否如实声明这一限制，而不强迫继续做实验。其单单位见证、当前Builder2000矿/110气/8单位/32模型/9Supply与当前原件一致。

剩余非阻塞改进：本轮总墙钟约332秒而Provider约38秒；仍有大量历史预算义务及来源正文进入终审。后续应按当前事实影响合并重复历史问题/复用已审事实，不能压掉条件或改策略。不在这次已通过修复上继续扩张验证。

最终代码范围：新roster-final-fact-policy；question-lifecycle当前选择收尾；workflow-readiness首次/复审与汇合；review-data-questions有效门禁；workflow-read-role实际Schema/修复/保存回复/编译；review-reuse版本隔离；inventory-claims确定性结果增加政策元数据。工程脚本只追加反向与冷恢复，真实脚本只定点终审。历史未提交改动不属于本次diff，不合并/提交。

正式进度仍P0–P6 3/7、T27 5/6、T23 33/36，余272/248/249/250，新局0/12。D这次终审准出不是全新写表流程稳定性验收，也不证明战略优于旧版；C收口余项及后续稳定性/对局仍未完成。
