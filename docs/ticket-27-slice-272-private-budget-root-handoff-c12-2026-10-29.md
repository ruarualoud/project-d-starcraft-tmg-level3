# T27 / S272：私有候选合法分支与完成调查交接

归属 P1/P2/P3/P4/P5；不新增加 Ticket，不把局部门禁计为正式生成完成。

## P5/P6最终结果：B r5正式验收完成

2026-10-29，原B17445在event6192/r5到达`ready_for_release`并正常退出。六域终审已完成，组件域此前的两条必要事实由真实产品自动处理：

1. 调查`cd31f3cc…`读取现有Builder升级/卡牌行和Native能力目录；没有重复Native测量。
2. 来源批`da842e27…`、三条论断`a0ce5129…/3627dc26…/4d3c43c8…`均通过；多余conditions字段与误引待审结论各由已有局部纠错修好，原错回复保留。
3. 来源总审`3d9b147a…`回交根级作者；作者`a0b579de…`保存`e84cae5a…`，选择保留军表/Plan、拒绝无效措辞修改、不再开调查，必要事实/待决为空。
4. 仅组件复审`7ffbe8ef…`通过；另五域没有重跑。军表与r5草案未重写。

首次正式`POST /workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f/accept`却返回409 `ROSTER_DECISION_CURRENT_FINAL_REVIEW_REQUIRED`。实际评估判定只看最新组件round2，但其reviewRefs带了旧首审和局部closure，发布器发现同组件两条“当前”引用。属于工程集合口径错误，不是模型审核不通过。

修复只有`roster-workflow-readiness-v1.mjs`：输出在本次判定中实际选用的review列表，保留原reuseProof，历史仍留workflow。具体回归`debug-slice272-final-review-selection-c12.mjs`用真实B停点经同产品Run.finalAssessment与真实发布构造器，**CTOKZm RED→Dbpcjq GREEN**；包含最新轮待审/否决仍拒绝、不得回退旧首审、军表/历史不改。0Provider/Native/生产写，不重跑其他门。

定点恢复同产品HTTP入口后返回**200 / formalPlanAccepted=true**，未注入Provider、0模型调用、0对局。正式产物：

- [B正式军表与Plan](../build/slice272-product-generation-v645-KWiKq4/workspace/decision-product-journeys/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f/acceptance.json)
- Plan `78bd93b5e5ed8b77d7f7664433f50d025d5be8aeca42c86d5ef2a0e1d2d66199`；验收receipt `76558bdb09c52576f091e7e7fc68112fb3bb083e4c45b052881ad7cba3252a7a`。
- 2000矿、150气、8单位、31模型、13Supply、18升级。原candidate hash `d4fc10d1…`不变。
- 当前B已存397次调用，35,733,286输入＋461,203输出＝36,194,489 units；不包括未知费用，不将该数冒充人民币成本。

结论：正式产物从1/6增至**2/6（A/B）**。这证明该B经过修复能够收尾和发布，**不证明无人干预新鲜生产、策略优越性或完整S272完成**；comparisonResolutionKind为reviewed_optional_retention、strategyImprovementProven=false、trainingTruth=false。T27仍5/6，关联余四片，新局0/12。下一项是最终中文逐步报告/六能力未证项及C–F同产品新鲜验证，不重启已accepted的B。

本轮diff：1生产文件、1具体bug复现脚本；同步CURRENT_WORK/本报告/根TASKS/PROJECT_MEMORY。未改规则、prompt、军表或模型，未安装/删除/提交，未建立子代理。Harness链路为final_review→experiment_planner→source_review→strategy_decision→final_review→product_accept；所有原始请求/回复与公开理由沿原artifact保存，未导出隐藏思维链，无新增trainingTruth。

## P1/P5：实验尚未创建，也必须能正确记录已审核的结束选择

真实落盘证据：B17445在event5567写入`optional_comparison_closed`，报告`f77e687003e7d495dd975f0be290647a9a628e8530364901b69f9942e9d712ae`绑定原af2d13c2…审核，阶段`before_comparison_study`，`planApproved=false`、`nativeQueryAutomaticallyResolved=false`。没有新审核调用。至5605组件/计分终审running、四域ready，证明实际产品已跨过原停止点；最终准出仍待。

真实停点：B89856在5566/r5退出0；`af2d13c23f271eae14fd434500da3c6b957636181e8f96751714f53a84bb97d5`已通过三项检查及逐条premiseAudit，产品却报`ROSTER_COMPARISON_CLOSURE_NOT_REVIEWED`。当前purpose:v2存在、study从未创建；调度器认可审核，核心投影却无条件要求study，合同的生命周期不一致。

修复：`roster-comparison-closure-v1.mjs`统一收尾目标和成员选择；真实study存在时保持原子树，尚未创建则用真实purpose及显式关联预检作调度锚点，标记`before_comparison_study`。`roster-decision-workflow-v1.mjs`采用与产品相同的current-purpose选择；`roster-hypothesis-cycle-v1.mjs`的状态读回与旧closure重审也共用目标。没有放宽审核、没有占位study、没有重签旧结果、没有清次数。

脚本`debug-slice272-prestudy-closure-c12.mjs`：**0puMpg RED→4hzHOQ GREEN**。直接用实际B状态/原审核调用同产品Run，内存写入后由产品cycle读回`comparisonResolved=true`，但`comparisonEvidenceStatus=not_proven`、`comparisonExperimentAccepted=false`、`strategyImprovementProven=false`。原军表、回复、费用/调用记录不变；六待执行终审仍ready。重复close幂等，错审核拒绝、活动预检拒绝、有实际study使用其真实子树、错study不降级为设计关闭。0Provider/Native/生产写，门禁不重跑。

后续真实结果至event5963/r5：六域均返回。计分`2634a6fe…`、地图`3b6b895e…`、战损`144bc63d…`、对手`fe9220ef…`、连续性`9758de55…`没有必要未解；组件`08f48863…`要求核对升级能力/支付窗口及战术卡槽位。产品自动进入`review-resolution:r5:component_choices`，首轮`5236a8f0…`读取11份原件、5项目录检索；第二轮准备结束，两调用零格式纠错，最终结论尚待。当前Builder879原件`5ae78d6c…`的`/audit/armyResourceBudgetResult/tacticalCardRows`已有四卡真实slot grants；不能将审核者未读到误记为资料不存在，也不能由开发者代替模型补结论。

至event5943，按各work保存的唯一requestRef去重，当前B工作流已存379调用、33,361,217输入/437,821输出、33,799,038总units；仅是已存调用统计，不覆盖未知费用。r5六域本轮13调用，实际Provider时间合计129.822秒（不是端到端墙钟时间，也不证明性能达标）。本轮未新增源码修改/测试/原生实验，未重启或重买旧请求；正式1/6、新局0/12、余4片不变。

仅B17445原r5续行，日志`runtime-prestudy-closure-20261029.log`；下一步观察组件调查与受影响复审，不重跑其他已过领域，不把这项工程修复当策略优越性证据。

## P1/P2/P5：Plan文字修订不能隐藏先前完成的几何证据

最新event5545/r5：Teach `4c8eb6a8f697aa6033ddabe7ad95d0f5f27ebdfd4ebef08a309c45e8f8f95cb2`明确选择不再编辑；整体作者随后已返回，closure-review与r5六域终审入队。尚未最终验收，不增加正式1/6或宣称策略提升。

本轮diff范围：`roster-workflow-evidence-lineage-v1.mjs`只修来源导航的跨Plan连续性与显式复审引用；新增`debug-slice272-retained-source-continuity-c12.mjs`复现实际丢失并验证边界；同步CURRENT_WORK、本报告、根TASKS和PROJECT_MEMORY。无规则/模型/策略偏好修改，无安装/删除/提交/新子代理，无复跑已过门。生产仍是同一原B，0新对局。

后继实际结果：B89856到event5462/r5。旧10来源没有重算；模型另取两Goliath及Medic各一路线/静态摆放，共6项，全部真实返回。汇总`ed393574…`明确任务点路线与后排坐标不同，不证明到达；方法负责人原`/sections`空值引用被拦，三次回复后自行采用实际`/receipt/reachable`、`reachabilityStatus`、`optionCount`。来源审核`11c45e561e1a19a47a16aaa2032a97f5519b10f982fa6e344943e450f159e31d`完成，整体作者不再卡在查询任务。

实际作者`a0027c5b59c7b76ea3e8d7467e6ff8dfec8323dc75a6a18fa9c0377db3250f2b`于5409提交r5，草案`243faa0d795f73dce8a7c3e3c69eb50f033aaab22bbea4a9111814614b0b9dbb`，回执`1437c011753edc5b88595b249707de95a63e44fdf5496b2bed9e5d1cd4366e22`。军表hash仍d4fc10d1…/2000矿150气8单位；Plan只将“小Marine若替换小Goliath则以后再定30矿去向”改为具体升级预案。此处是模型声明，成本/合法性仍需新复审，不能因提交成功当作已验证；部署路线/行动次序未因此改善，策略优越性未证。

审核准确性边界：部分公开摘要将“各任务点路线＋分别摆放”合称所有单位均有匹配route/fit，不能扩大成每个指定后排坐标的实际到达证明；Marine1在列出的来源中仅明确有路线，不能据此宣称其整队站位已单独测试。原始查询边界保留；最终报告须区分这些条件，不把来源审核标签替代Native事实。

真实产品采纳：B89856原r4/event5140，新请求`0fc9367c772ec7b75e212752ac286616d53ae649cff676223d2718d83f382a5a`确有上述10项；回复`e6641ff78d0b87758c69972896d3e8550604379f0025ab10da306cd1517886ab`明确旧审核“只有Marine1→marker1”前提已过时，主动读取10个原生原件、现有部署来源及当前Plan，无新实验单。读取事件已实际写入原workflow；首调用schema通过、0纠错、95,665输入/493输出、6.757秒。尚需模型判定剩余真实缺口并回交作者；不能据来源采纳宣称最终通过。

B71157安全排空至event5111/r4后退出。r4地图审核`bb2ceaf7720e1da6441dcb54734730d5f8424185819132b81a4a48280aea0653`重新要求几条路线/队形；实际请求`206bf3a76df536ef2ea351d6c3f60b18d284a1c553f231bfe4c09354c40c1003`只带提交决定来源，没有旧retain目录。r3最后地图复审`f487bd93a6f3b12c49214b290290bafe43095a57bd384f07dab854aecf613cf5`已明确引用666/668/670/672四路线、674/676/678/680四队形、699固定锚点联合失败、713区域联合6个静态选项。来源四事实绑定仍与r4一致；这些不证明实际进场、回合到达或VP。

根因分两层：r3作者`9fbc7fa20b08280b728171e8149724b43aa5397a42be4c0ebc5bfdfbd85cb3a5`retain不产生commit，r4按current-only过滤丢了来源；仅纳入作者仍不够，作者只引了最终联合结果，完整路线引用保存在其显式关联复审中。现只沿真实`resolutionDecision`边纳入已完成复审，不从文本猜引用、不按领域自动批准。所有历史版本、原文、费用不改；每个事实保留自身适用性。

脚本`debug-slice272-retained-source-continuity-c12.mjs`：uSV28w RED → Nm06MR仍缺666（定位复审边）→ **0uhtWI GREEN**。真实旧请求及待派发地图planner均能查10来源和原生原件；旧作者historical、测量current；不同army/rules/map/source、缺绑定、pending和发布正文不符不可继承。0Provider/Native/生产写，已过不重跑。

仅B89856原目录续行：`runtime-retained-source-continuity-20261029.log`。真实模型是否读取、是否避免重复测量、作者是否收尾仍待观察。正式1/6、新局0/12，策略更优未证。

Harness记录：harnessLoopUsed=true；targetGames=starcraft-tmg；promptPackRoutes=final_review/experiment_planner/strategy_decision；本门只投影真实输入，不调用Native；uiTraceEvidence=本次无UI操作；agentDecisionEvidence=上述原作者/审核/请求；memoryTraceEvidence=原工作流/来源闭包；trainingTraceCandidates=0；回退条件=错误事实绑定、旧审核被自动批准或原文被改；用户可见验收=实际续行不重复请求已有来源，尚待。

## P5：审核明细否决交作者，不让审核器重复复制汇总标签

真实恢复结果：原closure-review现evidence_ready，结果`99cedbcef9c3abbdc80a5ee27790098fbb1a6bb700ef13a183c0f39f163bebed`引用原`4bf538ee…`、calls3→3；tradeoff.requires_revision与三个宽检查原样保存，closure没有批准。B71157到4752/r4，正在产品资料/Teach/终审同步；尚未观察作者处理完成，不宣称取舍理由已解决。

真实停点event4722/r4：closure-review第三次原回复`4bf538eeda2212631fcaef0eae8e71fd275b0dc1e6215716add27e906d3f12a1`认为取舍理由不足（tradeoff.requires_revision），但三个宽检查supported。原assess把这一并存当`comparison_premise_aggregate_conflict`协议错，发送给审核器三次；实质问题没有到作者。B60937按限退出0，未继续循环。

修复：`roster-comparison-premises-v1.mjs`由工程合取明细与总项，冲突保留为aggregateConflict诊断；accepted仍false。语义否决完整保存，缺行、伪造引文、算术或来源协议问题仍纠错；不修改模型标签、不补理由、不自动批准。价值审核/结束审核提示明确这一责任；同产品已付费恢复入口只对该单一旧错、同work/绑定/完整原格式、真实实质否决开一次重验，不增调用/清次数。

定点脚本`debug-slice272-premise-aggregate-handoff-c12.mjs`：vCWudb RED→beZy5R GREEN。0Provider/Native/生产写，真实产品Run接缝消费原回复、review evidence_ready、closure accepted=false，原tradeoff否决逐值相同；冲突总标签不能放行，缺行/伪引文/活动请求/其他混合错误仍拒绝。已过门不重跑。

仅B71157/bAgg原KWiKq4/r4续行，日志runtime-premise-aggregate-handoff-20261029.log。下一证据必须是实际作者收到并处理这条否决，不把本地GREEN当最终B。T27 5/6、T23 33/36、余4片、正式1/6、新局0/12；尚未证明策略优越。

Harness：harnessLoopUsed=true；targetGames=starcraft_tmg；promptPackRoutes=final_review→strategy_decision；harnessToolsCalled=产品原件重验/closure判定；uiTraceEvidence=未新增；agentDecisionEvidence=原4bf538ee…；memoryTraceEvidence=原断点/失败/账保留；trainingTraceCandidates=[]；rollbackOrDemotionRules=任何细项否决不得被宽检查覆盖；userVisibleChecks=真实接缝拒绝仍保留，待作者处理。

## P2/P5：Teach字段归属、同请求引用与真实无重买恢复

### 实际后继：预检完成→作者选择延期→r4提交

- purpose:v2 calls保持4→4，原bdf913…由结果6be02b5d…消费，记录1项同请求引用展开、4项无损字段归位；不是重新生成。
- 独立预检`c1c8a03942d8461287a683800cac3ba3f617a0d0979ea50923e805163a7fee3e`三次调用自行完成，当前grounding version11三条Plan目标present；不再误报路径。方法/冻结参与者/条件测量可用；指出Plan record6误引用历史583、若换便宜单位需明确未来预算处理。
- 作者原回复`14ccc3e10a504b2ad4a46d1aaa4c3ff41305226ca992d934b5401e2e3098ff09`选择保留当前两种补充单位，不继续不能完整估价替换成本的边际清场实验；明确它未验证而非判为更差，延期并留重开条件。原件补读后，同产品提交event4655 r3→r4。
- 前草案`e0c978baa3a68daf01bbd592cd323a0f5cc0d6ff0da3d8ac257142969c38bb96`→新草案`2b3a1aa94bbb1eda081f0303efd04eaef624c81b3ff6022ac220f2d86c22ca70`，回执`4a4d52d9fbc76f2703085b4842a9104e5b44a4b612cad88ba68b99784a39337f`。军表hash d4fc10d1…保持不变；只有componentPurposes[6]将583明确降为历史、[7]补未来替换需另行处理30矿/1Supply。部署/路线/动作顺序没有改变，不能把本次纠正说成已证策略优化。
- 延期决定有独立closure-review，r4进入复审；当前未正式接受，B60937同Run继续。最终产物仍1/6，新局0/12。

原B51849退出0于event4587/r3，purpose:v2第四次回复`bdf91376d696b66bca109c55ac9429f690b07723d3b4d39ba3c0b3e5a7f5cd1e`仍把participantConfigurationsByArm/mechanismSteps/invalidIf/sceneRequirementsByArm放在decisionTest下。内容存在，并非缺事实；公共父字段归位仅接策略角色，漏Teach。恢复另漏正常执行已有的同请求值引用解析，将decisionPolicy的合法引用标记误当字段缺失。

修改`roster-workflow-read-role-v1.mjs`：正常/恢复共用角色字段归属函数，Teach接已有单层schema唯一父归属；恢复先经`projectRosterProviderOutputReferencesV1`展开本次请求确实签发、hash匹配的原值。原文不改、字段值不变、无策略选择；冲突/未知字段/缺值/伪引用/活动调用/混合语义失败仍拒绝恢复。

定点`debug-slice272-teach-field-ownership-c12.mjs`：IkTsyf RED；6IELLe定位原值引用接缝；Okjh8J已过结构门，但测试错误要求立刻产出提案；修断言后按用户既有一次补验授权，W01oKR GREEN。0Provider/Native/生产写。真实Run接缝消除schema错误，并保留其它门；无Native工具夹具产生的能力不可用仅为夹具结果，非生产缺口。已过门不重复。

真实同目录B60937/bOwned续行：event4599/r3，purpose:v2 `evidence_ready`，结果`6be02b5d501bf94636df851a04b6c57887d0fb92e1b7db416a5d06ee078ed2c2`。日志`runtime-teach-field-ownership-20261029.log`。不重建军表/房间、不清历史/费用、不再次授value授权；完整预检及比较后继待观察。

验收边界：结构恢复与正常校验可用，不证明比较结论/策略更优/最终Plan。T27 5/6、T23 33/36、关联余4片，正式1/6、新局0/12。

Harness记录：harnessLoopUsed=true；targetGames=starcraft_tmg；promptPackRoutes=local_teach/comparison_design；harnessToolsCalled=同产品原件重验；uiTraceEvidence=未做新UI验收；agentDecisionEvidence=原bdf913…；memoryTraceEvidence=原workflow/事件保留；trainingTraceCandidates=[]；rollbackOrDemotionRules=任何冲突/语义绕过不得准出；userVisibleChecks=同产品原件恢复，待后继实证。

## 实际推进至purpose:v2；设计预检地址源的第二处实现已统一

一次恢复实际成功：请求`221cf85206bc35e1e979240f7c2ebd44232f340cbcdc126739765153181e27b2`的executionAuthority绑定最新e311/36a9050d…，unresolved只有decision_opportunity_cost，另两项在resolvedCheckIds。作者结果`e58d706eb19962e88d641eef1243459bbd220acd4f304b82e7e0b9b4ebd6134d`、outcome `a0fb4f90707ace33fe36af9bc79902b3b1b992eb81c64745c2f86e4c510a1759`实际改变reason/proposedChange/decisionPolicy/evidenceNumbers，Plan仍r3、军表2000不变。不能将它记为实际改表或战略更优。

唯一追加审核`872ee179dae2c33ed7acc9670b7cceed259e1a9491855f144cc22a9374a743c1`三项supported，必要事实与作者待决均0；明确比较只解释条件化单次清场，不证明控点/VP/整场优越，成本替换需另行补足30矿。产品已真正排入purpose:v2，不再停在价值论证的重复分支。

下一阶段来源检查发现：`roster-comparison-grounding-v1.mjs`的planDecisionContext自行从plan根遍历/plan/...，将三个合法目标写成missing并生成“此路径不存在”的审核题。**此前只归因为模型猜错不完整，是Host第二套解析实现制造了错误事实。** 已删除重复遍历，准入／价值审核／设计预检共用resolveRosterComparisonPlanTargetsV1；includeValue只在实际预检需要时交精确原字段，空/null不等于缺失，grounding版本11。未改原作者或旧预检内容。

具体门`debug-slice272-grounding-plan-address-c12.mjs`：4GTXpM RED→0K6hSE GREEN，实际v1设计的三个目标值与当前Plan逐值相等，根/相对地址等价，空/null/转义/缺失/非法负例；0Provider/Native/生产写，旧门不重跑。

B44587安全退出0于4576/r3，purpose:v2一次格式错误（四个比较目的字段误嵌decisionTest）由现有局部纠错接手，尚未三轮停止；没有为此新增格式补丁。B51849原目录加载统一预检源继续，日志runtime-unified-plan-grounding-20261029.log，不重授已使用的一次恢复。新设计预检实际采纳／两臂执行／最终B仍待；正式1/6、新局0/12，策略优越性未证。

## P5：同产品一次恢复覆盖价值审核阶段

上一轮代码修复是实质进展，但B仍未发布。本轮B41038从4476收尾到4484/r3，原e311审核完成为`36a9050d814993ebd8016d363ac606229bed64ad2bf6cd7d99383aa06ae06740`，两项supported、机会成本requires_revision，历史round6/当前失败窗口attempt3。不得手动改成通过或清计数。

已有显式`recover-comparison`只识别closure审核，面对当前准确的decision_value回执返回SOURCE_MISMATCH。具体复现`debug-slice272-value-continuation-c12.mjs`：fdWSrG RED→38isf6 GREEN。改同一个产品入口而非实验旁路：仅当前精确已完成拒绝、无活动写者、同cycle/Plan绑定，可以记录一次显式授权，排一个作者决定；若它真正更新提案，最多额外一份独立价值审核。历史round继续累计7/attempt4，之后仍停。重复同授权幂等，第二个授权/错来源/活动写者/额外第五次拒绝；0Provider/Native/生产写。测试里的后继作者改动是明确注入，不能当真实策略变化。

按用户已有“工程明确修复后允许追加一次”授权，B44587原KWiKq4用该准确36a9050d…引用启动，日志runtime-value-feedback-once-20261029.log。没有新建表/Plan/房间；当前仍待真实作者输入与结果。应核对新合同只列最新机会成本为未解，不再列旧地址；必须有真实字段/依据变化或有据结束，不能继续仅换reason审核号。

- harnessLoopUsed: true；targetGames: StarCraft TMG。
- promptPackRoutes: value_review → source-bound strategy_decision → changed comparison review / justified closure。
- harnessToolsCalled: 同产品HTTP恢复入口；此门禁无Native/Provider。
- uiTraceEvidence: 本轮无新增UI测试，沿用Web/App共有产品工作流。
- agentDecisionEvidence: 36a9050d…是实际审核；新作者待返回。
- memoryTraceEvidence: 旧scope、回复、失败和费用保留，一次授权另行持久化。
- trainingTraceCandidates: 无；未升训练真值。
- rollbackOrDemotionRules: 来源/版本/授权不匹配拒绝；追加不收敛不得续授；不改旧结果凑通过。
- userVisibleChecks: A正式1/6、B未完、新局0/12；T27 5/6/T23 33/36/相关余4片，策略更优未证。

## P5：实际重复的根因、修复和安全停点

**真实差异**：作者结果44320822…和`1cddfc6f4ae54ba1438013fa3ffe353f78cfc188447f8c8600f165899a48657c`的comparisonDesignRequest，仅reason中的审核引用746改为751；choice/tradeoff/decisionPolicy/proposedChange/decisionToEnable/evidenceNumbers全部相同。不是有效改表/Plan，也不是新的战略假设。发现后立即SIGTERM安全排空，B27944退出0，原event4476/r3保留。

当前e3113285…最后付费回复`a215d6df06433a4d6f54c43207b27005e916286415f85e78bf15ee47580d1876`已finish：目标和结果区分supported，机会成本仍requires_revision。它尚未正式生效，因一个来源需读取确认，结果`5c811811c102de3fc7bd5f19a21351240e52838f5045dd438e8caad4cd830d0c`为evidence_reads_pending_recheck。没有将其手工改为通过，也没有继续重复发新审核。

具体工程根因：`rosterComparisonRedesignContractV1`使用comparisonOwnerReturn.reviewId（旧方法审核738）作为current source，而非已存在的decisionValueReviewId（最新751）；并且unresolvedCheckIds将findings全部加入，包括最新已supported的目标和结果分支。这解释了为何作者还复述已经修好的路径错误，而不是只处理机会成本。模型仍有未充分论证的策略偏好，不能把全部问题归网络或工程。

限定修复：当前反馈身份、真实未解决项、实际应修的字段目标统一交付；旧方法来源仍保留用于依赖，不当当前待办。新增精确无进展守卫：在当前未解决反馈下，只改reason/publicReason/审核号，而实际提案字段及引用完全不变，返回comparison_rejected_subject_unchanged；不会发起一个新重设计交接。改变实际字段仍需审核，不自动认为策略更好；有依据的closure/deferral出口不受限制。不追溯新合同修改已付费回复。

门禁`debug-slice272-current-feedback-c12.mjs`：APfymJ RED→PVIPg7 GREEN，一次修后验证。覆盖实际错误身份、supported不重开、原意见/字段目标、仅元说明重复、实质字段改动、结束出口及只有旧方法审核的兼容。0Provider/Native/生产写。旧门不重跑。

**下一步仍待**：同产品完成当前已保存回复；如三轮停点生效，使用用户已授权的“明确工程修复后一次追加”来源绑定恢复，不清计数/改历史。新作者是否真的产生实质补充或正确结束比较，尚未验证。无活跃B进程；最终1/6、新局0/12、T27 5/6/T23 33/36、相关余4片。三次本轮工程门通过不等于B正式完成或策略优越性成立。

## P2/P5：新审核实际返回与Plan地址误报

修复实际被消费：作者44320822…补“现有大Marine已提供占点兵力、小Goliath增加清场线”的论证后，新请求`da9ac68985ccfe0a6ec90601cdc5de12c340b13e93b8e8923bccf4be050f50b4`实际含comparison_plan_target_resolution三条resolved。新审核`a84cec1b8a85b118b5acd683f77a9c7f0606f03de33a79484df81999200a311c`，2调用/0格式纠错，明确Plan路径存在，目标用途/结果区分supported；机会成本仍要求作者说明边际火力与6模型兵力的优先级。不是地址工程问题继续循环，也不是已证明战略更优。军表Plan仍r3；真实作者理由保留，Host不改其策略。

新价值审核实际结果`3b951c9a554624dbfb8f6b06a4e98d747ab22283ce2810f1d03e96ac3ce55b15`，由现有局部纠错自行补齐targetPath字段（没有再改格式代码）。结果区分项supported；机会成本要求作者说明已有两大Marine和小Marine的前提下，为什么小Goliath的边际清场收益值得额外30矿/1Supply。此项保留给作者判断，不由Host选策略。

另一意见重复声称`/plan/componentPurposes`、`/plan/scoreRoute`、`/plan/deploymentConcept`不存在，但同一请求的criterion工程校验已通过，这些是合法的完整草案地址。是模型从分块编号猜字段身份，不能让作者无谓改名。已提取共享`resolveRosterComparisonPlanTargetsV1`供准入与价值审核请求使用，投影原地址/Plan相对地址/存在状态；不复制完整Plan，不授予正文读权，不把null/空当缺失，不批准战略用途。新请求动态生成，旧审核和回复不改。

具体失败门`debug-slice272-review-plan-address-c12.mjs`：Lywmfi RED→2lJQct GREEN；实际三地址、非法与缺失、转义、null/空、投影幂等，0Provider/Native/生产写。只跑本门一次修后验证，前门不重跑。

B23358安全保存4393/r3后退出0。作者当前结果`196c7161fddd3982e6a46fd186857e66e7001cd858b4bbd662a0007db94acd40`为evidence_reads_pending_recheck，原回复`b0f5f2a9f108fb0402f82209110c9dc11f8380449b2fcf075e86f238a78cd353`，不是格式错误。B27944同KWiKq4继续，日志`runtime-review-plan-address-20261029.log`；新解析投影实际模型采纳尚未确认。正式1/6、新局0/12、策略优越性未证。

## P5：已通过准入被历史总审核次数再次锁死

B8716在event4344/r3退出0，`ROSTER_DECISION_NO_READY_WORK`。作者工作`product:strategy-hypothesis:v1:0b18afbeb1afdbfcc493:purpose:v1:preflight:v1:strategic-scope:decision`已经完成；结果`892f5949edbe6e6dc89816c3d3c20f991496350ca61ddba6fe88309f4ee4c77a`，原回复`03142e275e8431f48bffd8cb2935f7fe1492010c5ca65069e63c2c17de7b43ac`，draft outcome `ec0b8b4afd76ebbb803571cd77cb440475347790b819b0c3c8ec181bff0946d0`。它明确请求重设计小Goliath/小Marine比较、收窄结论适用范围，不是新军表或Plan提交。

诊断先排除当前Plan过期、作者交接丢失、方法审核未交付：同一Node运行域内原handoff逐项一致，审核ad68542b…为current，共同resolver确实返回designRevision2。实际产品progress仍返回空队列、decisionValueStatus=stopped。原因是工厂与assessment都以cycle历来3次审核为限；其中第3次f329e02c…已通过并被purpose:v1正式采用，不能再当成三次连续失败。

修复只改共同价值审核窗口及调度消费：从本source purpose已保存的Host准入精确定位reviewId/resultRef/context/source/proposal。生命周期reviewRound继续为4，后续reviewAttempt为1；保留旧3次及所有错误/费用。新提案仍需独立审核，不能直接设计或发布。缺准入、错引用/场景、改提案冒用准入、新窗口连续3次未过均不能开放。

- 具体失败复现：`scripts/debug-slice272-redesign-successor-c12.mjs`，RED `build/slice272-redesign-successor-c12-5ZMlyu/result.json`。
- 单次修后GREEN：`build/slice272-redesign-successor-c12-jn3Zae/result.json`。实际断点排一个精确价值审核、重复progress幂等、工厂计数一致、缺/错准入负例、后续三次未过仍停；0Provider/Native/生产写，原workflow字节未改。不重跑已过门。
- 生产改动：`roster-comparison-value-review-v1.mjs`及`roster-hypothesis-cycle-v1.mjs`。不修改任何模型答复或原断点字段。
- B23358从同KWiKq4继续，日志`runtime-review-successor-20261029.log`；实际新后继仍待观察。A保留accepted r5及两项Medium理由错误，正式1/6、新局0/12、策略优越性未证。

实际后继：原4344→4367，d99cd832…审核已创建、运行且持久保存reviewRound4/reviewAttempt1/reviewWindowAfter55c253f4…。真实读取请求d44010ba…/回复ada64ac1…要求Plan、Builder审计与历史火力583来源，不重做实验。后续解释结果3964a57e…、bbb6a575…报告`.checks[1].dataQuestions[0].targetPath`缺失，当前走既有局部纠错；不能把成功调度算审核通过或最终B通过。

## P3/P5：比较参与者误拒绝与原付费回复重验

B原66459在event4248/r3正常保存后退出0。六域审核已完成，机会成本修订`883040ab…`经独立`f329e02c…`支持后，设计角色三次被同一参与者合同拒绝，不能称B已发布。

真实原回复`341fd09d12b0cb136b85f903aedf05cff7b222cd4e62c32abb2be281e5384aa3`明确声明：current是小歌利亚＋冻结Swarmling，alternative是小Marine＋同一冻结Swarmling；全局actorUnitIds是两个备选的并集。不是模型冒造单位，军表仍2000矿/150气/8单位/r3。

根因与限定修复：

1. `roster-comparison-participant-preflight-v1.mjs`把替换比较的全局actor并集要求为每组同时具备，错误地禁止真正替换。现配置比较要求每组有明确actor、全部声明actor出现在两组并集中；placement/native ability仍要求每组具备原actor，不隐式补单位。
2. 同一入口仅对v5检查subjectsByArm，遗漏v6。现v5/v6均检查各组实际测量对象，缺目标仍拒绝。
3. 越过第一处后暴露来源覆盖：预检传入仅人族购买目录，遮盖了`participantSource.upgradeIdentitySource`已保存的虫族升级地址。冻结源明确有Burrow Ambush对应`:purchasable:0`，不应把名称/编号差别判成改敌表。现合并同绑定来源的地址；同地址异名冲突拒绝，非法编号不猜、不丢。

`debug-slice272-arm-participants-c12.mjs`：ahR1pL原失败→NNHzwP揭示第二层真实拒绝→PKPiSY通过。检查实际原回复、缺测量目标、孤立actor、空actor组、placement/ability约束、改当前规模、改冻结敌人、伪升级编号、同场双actor和过期来源。0Provider/Native/生产写，已过门不重跑。只证明参与者地址，不批准替代军表合法性、语义或战略。

恢复接入同产品Journey：只对原diagnostic v2、completed_invalid、无pending、唯一保存finish设计、相同冻结来源且新检查matched的原付费回复，发出稳定once-only revalidationKey；原完整executor仍检查schema/读取/语义。新v3错误、混合其他错误、来源变化或在途请求不获此恢复。`debug-slice272-arm-revalidation-c12.mjs`：un0Ii5 RED→U9FaXa GREEN；0Provider/Native/生产写。不是新模型纠错轮次，也不清旧失败/费用。

**B8716 / bArm**已从原KWiKq4/r3续行，日志`runtime-arm-participants-20261029.log`；先核实该进程，不能重复启动。实际原回复重验已通过：设计工作evidence_ready，结果`febaaa25471eb7c1c0c92d16c89599efd5aed89ef7179f15a1d21475cb0653a5`的originalReplyRef仍为原`341fd09d…`，该工作调用数重验前后均为3，operation.revalidations保留一次原ref。event4281已进入独立设计preflight，不能把地址通过称作实验/策略通过。A仍accepted r5且两Medium说明错误保留待作者修订。T27 5/6、T23 33/36、关联余4片、正式产物1/6、新局0/12。

Harness：harnessLoopUsed=true；routes=局部比较设计→确定性参与者检查→原回复重验→原独立语义审核。原始prompt/reply/冻结来源均保留；无真实房间、UI验收或训练晋级。任何新语义或规则拒绝仍走正常负责人，不因本修复自动放行。

## B r3地图反馈：实际墙体负例、区域求解与作者回交

同一B66459原KWiKq4持续运行，未重建或恢复旧调查。六域首轮完成后，组件/战损问题由确定性路由直接回交作者，只有地图域执行新增证据查询。

1. 地图域实际获得4条指定单位→目标路线及4个单单位静态摆放见证。单单位能摆放不证明三单位同时可摆，后续只查询雷诺、小陆战队、小歌利亚共同占据中立点附近的静态几何，不模拟整场。
2. 联合查询参数先后出现jointUnits结构/主单位重复问题，由现有input-repair自行修正，未手改模型回复、未写补丁。最终原件`951492b1f5688e5d5aa3e378e8bbab1d787bf392f62d0bd39ad803b915da68a3`返回0选项：小陆战队锚点(25,18)底盘与`wall-2-west`真实地形重叠。`noLegalFormationProven=false`，只否定给定位置，不证明整个区域不可用。
3. 模型改提marker5附近有界区域，当前合同要求的min/max/step及jointUnits参数又经原input-repair自动更正。实际最终原件`eadb5ee4ff7e3f1391caf93ed1742fe9df6474aeaa1c8efbac99edc447e60ade`：三单位各在x23–31、y14–22、步长0.5in、优先(27,18)的离散区域查询，123次/上限128次评估，6个完整联合编队选项，115个有界miss；optionLimitReached=true，非穷尽。各选项jointGeometryProven/staticGeometryProven=true；arrivalOrMovementLegalityProven=false。源状态未变、无真实房间写入，trainingTruth=false。
4. 摘要保留全部限制；作者`review-resolution:r3:decision`实际结果`9fbc7fa20b08280b728171e8149724b43aa5397a42be4c0ebc5bfdfbd85cb3a5`、outcome `fe2f661c08a63515ed47d64287c5e81afb74c1db6c08fd57ca584363ba18d126`选择retain：保留两种填充单位、声明VP/损失目标；不采用未测合射/反应收益，把新联合摆放仅当条件空间见证。Army/Plan仍r3，不把多查证或保留当战略提升。event4091三个受影响域round2审核中，未重跑另三个已过领域。

这段真实闭环补强P2/P3/P5“工具负例可解释、参数错误可自行恢复、实际地图影响进入作者取舍”的能力；不证明P4策略优于旧版、进场日程或最终发布。当前没有新增工程修复或门禁重跑。B比较价值审核的机会成本说明仍须后继处理，不能因三个领域回交完成就说比较已结束。

只读用量快照（2026-10-29约05:42）：A已保存214份成功解析回复，18,744,447 units；B277份，21,044,677 units。分别累计、未清账；另A2/B1条round_failed输出解析记录不包含在这组成功回复统计中，不能把它当完整账单或排除旧未知费用。

Harness：harnessLoopUsed=true；routes=final_review→experiment_planner→spatial/input_repair→fact_summary→strategy_decision→受影响复审。实际Native几何与公开作者决定为证；无UI/新对局/训练晋级。后续若审核不同意范围则交回，不能重写原回执或自动判优。

## 本轮真实后继：A正式产品接受、B真实收到导航并自行纠错

A原r5的产品accept接口已返回200/accepted，保存原始acceptance.json，planHash `0ce728d25475e14459609502696ca4fd58a05476bd3ea299da0f8c5b36fbafb1`、receiptHash `3ea31564796eb944ecdfad7d158697f9f57ad0454e36c2182e308917530e3654`。71544退出0，日志runtime-product-acceptance-20261029.log。没有调用新模型、重跑审核或启动对局。正式产品产物1/6；长任务/P6/策略优越性不能据此通过。可读版：[A军表、Plan和五次实际修订](ticket-27-slice-272-A-r5-readable-plan-2026-10-29.md)。

可读整理发现两项Medium内容问题：原106的8个虫族单位没有mechanical标签，故“冻结对手含机械目标”错误；AGG-12/Rocket Launcher冻结原文无一次性属性，Rocket Launcher也不能被一概说成专属反装甲替代。原组件审核请求a18e935c…实际有17组combatTags，是审核漏判，不是工具未提供数据；不造一个接线bug或改规则掩盖。原文/审核/已签产物全部保留，后续作者产品修订需纠正；本次不重跑全量门，未宣称这些论证正确。

B后继实际请求`92d1f7c22813e9d538f850534a1d044dddad65d438d7100e52717bdbf3584ff2`（Teach）与`975db22022533e3d7a7ded373686ba11faa4a9a9fc7e7d40fbb2409c28db30a3`（after-Teach作者）均有4份lossStateNavigation。证明导航送达，不等于模型已逐条读完全部损失样例。作者比较决策经历两个真实格式错误，第3次由原纠错流程完成（结果302f13560a32014c726c94fd15c8d46bd0b9f81ec5aef0514e379e5edf7a7872），无本轮追加格式补丁/人工改回复。r3六域审核入队；组件审核7748a850…conditional，价值审核8c1a5677…对机会成本说明requires_revision，待正式回交作者。B66459原目录继续；非最终成功。

T27 5/6、T23 33/36、相关余4片、正式产物1/6、新局0/12。harnessLoopUsed=true；产品HTTP接受与实际Provider请求为证据，未做UI/对局验收，trainingTruth=false。

## P2/P5：局部assignment与显式read统一来源补充

第一处导航修复后，真实联合作者请求`1bc513593a180874057b5382d1621245e20070bb689399fedcfa4e1bdcf0515a`仍没有火力583的Native导航：`inputs.measurementConfiguration1`仅是原件`/participantConfigurationCheck`小节。显式read分支加载原件，assignment分支却将小节作为根对象；不是工具未产生细节，也不是Provider忽略了已经交付的导航。

`roster-workflow-read-context-v1.mjs`现在对有明确pointer、status=read的assignment使用已登记同一artifact原件，和显式read共用缓存/来源补充；真实概率/火力损失原件也进入Native投影。原小节、原artifact、已读资格不变；不扫描全历史、不把缺件补成0、不把导航当已读正文。

定点`debug-slice272-partial-native-navigation-c12.mjs`以该实际请求复现：`build/slice272-partial-native-navigation-c12-gEcPkQ` RED → `build/slice272-partial-native-navigation-c12-xZDT4m` GREEN。验证隐式assignment与显式read输出同源导航、deliveredReads仍为空、未读/缺原件排除、源对象不变。0Provider/Native/生产写，已过门不重跑。实际后继导航消费仍需单独核对。

真实产品进展：A60880正常退出0，event3681/r5，六域完成并ready_for_release，尚未正式accept；B60887已联合提交r3、军表仍合法2000，停在event3321无pending后，由B66459原目录续行。日志runtime-partial-source-navigation-20261029.log。B新Teach和after-Teach已完成，下一策略作者正自行纠正格式；不修改旧模型回复或把r3当最终通过。最终发布0/6、新局0/12、T27 5/6/T23 33/36、余4片。

Harness：harnessLoopUsed=true；routes=source-backed assignment/read→Native来源投影→Teach/联合作者；只变交付接缝，无新规则/Native实验/对局。策略提升、发布与实战验收分开记录。

## P2/P3：损失细节存在，但导航只显示外层数组

真实B `review-resolution:r2:combat_and_losses:method:7c77016b3b9d1908` 请求了四项 `/receipt/exchange/attackEstimates/*/outcomes/lossStateDistribution`。源数组分别约20.8K/22.6K/105.9K/179.3K字符，超过显示阈值，实际请求仅含 fetched_not_delivered、长度和父数组指针。原件内已有 `casualtySelectionExamples` 的移动特征、模型/武器贡献、当前任务点控制变化等子字段；模型却在回复 `68637b020cc0588c2c9bfdec8bf081ee10c4ea1c02751cdaba413db050972cee` 把未读细节解释成工具不支持。其一次 expectedValueJson 类型错误随后由正常纠错自行解决，没有本轮格式补丁。

假设与核查：①子字段不可发现（实际成立）；②工具说明混淆当前与未来影响（原说明只排除未来，不能据此声称完全无当前影响）；③Native未生成任何损失细节（实际原件反证，但C14确无物化伤亡样例）。因此只修共同来源投影，不扩工具、不制造结果、不修改旧结论。

`roster-experiment-source-facts-v1.mjs` 的结构子合同4→5：为独立 attack_probability 与火力圈各攻击提供 `lossStateNavigation`。逐实际结果列出索引、字段名、样例数量；按真实存在样例给出移动/武器/当前控点等精确子指针。只作导航，不交付整数组、不授予已读资格、不重算/平均各样例、不把某个样例推广到所有结果。没有数据时不填空或造0；当前影响不等于未来移动合法性/反击/得分/合射。共享读取上下文已有版本检测，下一请求从原件刷新导航，不改保存回执。

定点 `debug-slice272-loss-detail-navigation-c12.mjs`：O2z6Zz RED→Wj2ZQq GREEN，一次修后验证，0Provider/Native/生产写。用实际B回执逐个解析所有新指针，检查独立概率同接缝、C14无样例不借用别次攻击、缺失/null/空数组分别保留、原件不变。没有重跑旧门。

A43072/B43079均已安全退出0；A停3632/r5，四域已返回、计分与连续性未完。B停3211/r2，原方法已evidence_ready，`review-resolution:r2:decision`在外部派发前安全暂停，无pending；不重放已完成方法。**A60880 / aLoss、B60887 / bLoss**从原rXHPkv/KWiKq4同版续行，日志各自 `runtime-loss-navigation-20261029.log`；新导航实际消费与Plan修订仍待观察。最终0/6、新局0/12，T27 5/6/T23 33/36/相关余4片。

Harness：harnessLoopUsed=true；routes=共同来源投影→读取上下文→方法/作者/审核；source=真实不可变火力/概率原件；UI/新Native/新训练事实均无。本修复只解决可发现性，不能据此声称模型必然读取、战损已解释或策略改善；后继必须看实际请求与公开决定。

## 续行观察：真实火力返回与冻结配置核对

### 实际保留审核通过（本轮后继）

A r5 的真实独立审核 `3521b8592412197e72d4ab9627b5c6b5ef496c3bc3fde57a6f8f5dcdd3876dba`（模型原回复 `afd935899fdefd0d528362b12f5dcb30870b94960507104defe6880b05babd83`）三项均 supported，必要事实/作者决定为空：认可限定Marauder的条件性第二回合到点见证，保留整军时序、两种开局几何比较等未测项及重开条件；没有把未测当做已证战略提升。说明初始retain出口已经从真实作者决定走到独立审核支持，不只是入队或注入测试。

组件域 `be7659bafd526c41af504cc8336061de54fd960b31acc64ffd7fc051b0d98e8c`（原回复 `126255166beaea272bf1a793fbfab18a56a82f0ecb1a3bbe81a64e599bf4e6bb`）也 supported：确认同一2000分固定表、12项用途/替代理由/协同与条件前提；这仍是审核意见，不是实战优越性证明。其余五域当时未完，整体发布未通过。

B `fire_zone_exchange` 已实际完成（`8a22b5393b4e49bfe2236e082d66feb3fdc9f69024d899b88f0c3e62fbc4f88d`），摘要 `a9f13b62a1709e65ee07f4a153162c291a4b429f6eb04fab41695cbe070456ee` 保留4种分开攻击的分布与限制；不将它们相加、不把未测承伤当0。下一局部方法读取损失状态细节以回交作者；原Plan尚未修订，不把事实取回当Plan已补齐。

2026-10-29 05:06（本地），同一 A43072/B43079 继续，无重复初始化。A r5 到 event3469，独立保留审核与六域审核已实际读取各自来源；尚未形成最终验收。B r2 到 event3142，两个单次火力回执及事实摘要已完成，后续 `fire_zone_exchange` 执行中。

- Marine Rocket Launcher 回执 `806388d87d19e37dccdff042f4ee0e5aba482c44e0882239848c910d820fdf5a`：条件期望伤亡 2.0556。
- Goliath Autocannon 回执 `a97dc6f6e006fb85f9711ee473e9024cf7d499ba6ba1fedb2449558448872957`：条件期望伤亡 3.6389。
- 同源同场景、各自独立攻击，均为 deterministic_stratified_sample、36 样本；不是完整概率枚举，不是连续合射、耐久或控点优势证明。两者目标都是 `player2-swarmling`，当前 Supply 1，样本内预期 Supply 损失 0。摘要 `93ace1e959b5ba629c74279086e2ef8eaba96c05c48487fd98371ead9bd6ca3d` 已保留这些边界。
- 本轮专门排查“18 模型却 small/Supply1”疑点：当前冻结原始 Firestore `swarmling__zergling_` 的 small 为18模型/1供给/260矿，large为0；供给档为1–6→0、7–18→1。原始字段 recordHash `8f48e0f5…` 与当前保存实验源/编译档一致；并非本次转换或模型取值错误，不改规则。缓存原文件长度264480，与锁中原始265800不同，但规范化集合哈希仍与冻结锁一致；现有加载合同以Firestore规范化内容验收，不能冒称逐字节一致或已刷新官方数据。
- B 火力圈订单曾把参数写成 `attackerUnitIds/targetUnitId`，未派发就被拒绝。现有局部纠错已自行改正，结果 `46d0a3558c8c020a90346b58b07411fe58ab4751e327dda7745819368694319f` 入队实际查询；本轮未手改模型回复、Plan或回执，也未为此增加补丁/重跑已过门。

本节是实际进度而非最终通过；最终Plan仍0/6、新局0/12，T27 5/6、T23 33/36、相关剩余4片。harnessLoopUsed=true；routes=final_review/fact_summary/experiment_planner；工具=两项真实probability、局部订单纠错及threat_exchange；无UI/对局，trainingTruth=false。若后续来源或方法审核不认可测量范围，应按原流程交回，不将这些数值直接升级成战略赢家。

## A初始保留出口：提示允许、调度漏接

真实A到event3280/r5，`product:strategy-hypothesis:v1:397b0368ac0eb03b766e:question:decision:plan-r5`已完成。结果`cffc9fd18b2826a82bfe31ba4b038d1895a75617972553f8681c1ebc9eff391b`是retain，无necessary_fact/author_decision/nextInvestigation；其理由是不再要求多回合两种几何的伤亡比较，保留当前条件性领先单位路线和未测探针。选择合理性尚须审，不能由Host宣布通过。

根因：初始作者提示允许有依据地保留，但comparison progress只识别comparisonDesignRequest；已有question任务就直接返回等待。后续owner评估又要求study已完成。无设计的合法保留被排除，所有工作已完却NO_READY_WORK。

修复在共同产品层：新增`roster-initial-retention-v1.mjs`同源解析当前已完成作者/原始结果/实际outcome，提供独立三项保留审核：实际收益代价、当前采用前提、未测比较与重开范围。没有新Native、没有虚构purpose。通过仅解除这条调度等待，`comparisonEvidenceStatus=not_proven`、`strategyImprovementProven=false`，可选未测假设保留；其他最终审核继续。拒绝带原审核交作者，当前后继未完成不回退旧父通过；跨Plan仍累计此类完成审核，三次失败停止。Workspace Run与Journey共用，非实验脚本特判。

定点`debug-slice272-initial-retention-return-c12.mjs`：xZin9P RED→nIYnAv GREEN。真实A卡点重放确定下一步为独立审核；注入supported/拒绝验证分支、pending/stale拒绝、原工作流字节不改。0Provider/Native/生产写。注入审核不是实际通过，也不算策略改进证明。没有重跑此前通过门。

A34665退出0、B34672安全停3089/r2且无pending/running；**A43072/B43079**原工作流同版继续，日志`runtime-initial-retention-20261029.log`。B已排Marine rocket/Goliath autocannon查询；A新审核真实结果待观察。T27 5/6/T23 33/36/相关余4片，最终0/6、新局0/12不变。

真实产品后继：A event3281/r5已正式enqueue `...question:decision:plan-r5:retention-review`，越过原NO_READY_WORK；此时未拿到独立审核结果，不计通过。B event3093/r2两个指定火力工具同批running，继续原方法而非重新调查初始化。两进程仍活。

## 继续推进：重复读取与retain引用遗漏

B `final-review:r2:map_and_arrival`最终在第14次请求返回needs_evidence；之前反复读取42的`/rule/items/3/subItems/0`、`/1`，实际原件该路径不存在，`path_missing`已明确返回。进度函数仅识别status=read，故误将这些相同失败当新信息；相同已返回catalogue也未去重。不是所有读取都有效，更不是新地图证据丢失。

- 定点真实第13轮请求`55d6cb9eae08d0d2fb3f92db23fa283f47c752b39212d83cb854dbd4f90ad03a`／回复`f0aacc7eb02886bfa36f035db196c54843af23b27f7acccf9215550c105007d4`：两个已读正文、两个同路径缺失、两条相同已返回搜索。`debug-slice272-immutable-read-progress-c12.mjs`：IRrByV RED→oMqUtx GREEN。修共同读取进度和其输入说明，不改读资格；新路径、过滤、分页、查询及临时失败均不误判为已答。原审核结果不重写，下一重复准备转既有有界结论阶段，必要未知保留。
- 另一个独立来源接缝：根作者`...after-teach:r2:subject-v1:investigation:decision`已retain并引用513地图、515部署、517当前控制、526路线；一次性committed-decision目录却只追踪r1/r2提交，漏了保留决策。`debug-slice272-retained-decision-sources-c12.mjs`：uwRbRG RED→woraWW GREEN。共享role-source输入增补当前已完成retain的原始引用闭包；same revision/bindings、无pending、published正文与work结果吻合才导航。导航不等于已读/已批，旧发布不改；局部fact_summary不获得全局策略。
- 两门均0Provider/Native/生产写，只分别红绿各一次，不重跑旧门。不新增模型策略、不强迫改表、不以停止读取自动批准缺项。
- A已自行从r4提交r5并进入Teach；A22869安全停3245/r5，B22876安全停3016/r2，均退出0且无在途请求。**A34665/B34672**在原两个工作流以同版代码续行，日志`runtime-read-progress-retain-20261029.log`。新输入实际采纳尚待观察。最终新Plan0/6、新局0/12，T27 5/6、T23 33/36、相关余4片。

Harness：harnessLoopUsed=true；StarCraft共同read-role/source-input接缝；真实保存请求回放门与后继同产品运行分开记录；无UI/对局/新Native实验，不能作为训练真值。放行标准仍为来源正确、策略理由成立且必要事实已处理，不把作者或审核员文本当绝对真值。

### 新来源在真实请求中的采用

B `review-resolution:r2:map_and_arrival`请求`a04ceaef86ec2a8e00ed6d490be044c8c329268ee7f4ae731aebb389c064cd01`实际包含retainedDecisionEvidenceDirectory中513/515/517/526及其原生来源。回复`45a276c9f00dd2a09fb1a620164ddf872550af43deb5dc4aed105910cea13836`引用已读原件，复用54×36地图、部署区、Marine到marker1路线与计分规则，返回strategy_required；选哪些标记、条件VP目标的取舍明确留给作者，不用工具替作者创作。原生字段声明仍经原有数值校验，原地图实验没有重做。此返回不证明其对“全8单位部署”的解释已得到最终审核认可。

对手/反制域结果`94bb5b0590485a31d7dc559577683e284670ddc7752a485c4e847ef3c5febd25`是既有确定性author_decision_return，calls=0、turn=0，保留审核原问题，不虚构LLM或测量回执。因此不能只看work的experiment_planner角色名就认定作者问题误触实验。当前剩战斗/战损必要取证；后续统一作者是否实际补齐三空节仍待。

A r4→r5精确对比：军表、deploymentConcept、scoreRoute、lossResourceBudget均不变；componentPurposes逐项扩充了用途/拒绝替代/协同理由（另有工程版本、revision、hash变化）。这不是已证有效改部署或提升战力。部分新理由仍须核对，例如对手目标类别和升级用途，不能因文本变长就计算策略改进。新r5正在既有Teach/作者后继链路。

## 后继真实审核与空节交付：2026-10-29

### 真实审核不是格式失败

- B比较价值审核`0f5031f2474bceb8974011dc757e24a1d44a1ef7e7b2eb8acf7c665d8db828f3`：三项requires_revision。作者要权衡Goliath火力与Marine耐久，现有端点只测射击伤亡，却将其外推为占点优势；需要明确取舍逻辑和可判别条件，不能由工程选赢家。本次Flash实际48,562 units（input45,915/output2,647），旧账照留。
- B组件审核`46f9980a…`指出用途仅一两句、缺替代方案理由。计分审核`3af04dd7…`确认官方窗口/点位与条件VP目标一致，未来兑现不是必要工程事实。战损审核`76a1eca0…`明确尚缺量化对抗及损失对模型/武器/供给/控制的影响。不是因这些尚未完成就把全部问题视作格式错或自动放行。
- A比较价值审核`fe44285435f179bbb4d5584b8af679ad8f1a1a5dacb354ce0595f54f14c3c196`也退回：几何变化如何影响所选指标、阈值和分支语义需要说明。审核文本本身并非绝对真值：例如它关于“恰好多1模型同时满足>1”的表述有疑点，作者仍可基于原政策反驳；不能由Host照单重写策略或伪造实验结果。

### 新发现P1/P2：空数组保存了，但审核员没收到

B r2的`opponentHypotheses`、`counterResponses`、`invalidationTriggers`实际是三个空数组。分块器将数组成员逐项注册，因此空数组没有成员资料，只保存在原`draft:r2:plan:structure`。审核输入按成员挑选，却未交付空节；实际审核员连续检索字段名，再错读summary的`/plan/...`地址，误以为正文可能在别处。

修复只在共同`roster-workflow-review-context-v1.mjs`：按既定审核域、当前revision和来源绑定，读取原结构索引并交付对应原始[]及来源指针。不是创建默认空值，不给缺失字段补值，不替换非空块，不改变原Plan或自动认定缺项可通过。新鲜与冷恢复的下一请求共用此入口；旧请求/结果不重写。

定点`debug-slice272-empty-plan-review-c12.mjs`：HGsTo6 RED→5EYkXo GREEN；真实B断点、三空节精确原值、非空保留、过期/缺索引/无关域拒绝，0Provider/Native/生产写。只跑本门，不重复旧门。

A6369安全停3044/r4，B7507安全停2835/r2且确认ESRCH，无pending/running；**A22869/B22876**原目录同版续行，日志`runtime-empty-plan-sections-20261029.log`。新请求实际采纳尚待；最终0/6、新局0/12、T27 5/6/T23 33/36/余四片不变。

**随后真实采纳**：B原工作`final-review:r2:opponent_and_counters`的新请求`73d4ac5b369ede303d6361d9b74ca2b8999745e8c41a961ed41ba2ae3f8f8d3c`实际包含`currentPlan_opponentHypotheses/counterResponses/invalidationTriggers`，均为495结构索引的精确[]、对应JSON Pointer、status=read。回复`197b5c0ac17dfc34bf28e6f8a16c79d518e16917fa6d2dc25750c4069d0e0ea1`选择finish：三节未声明是作者内容缺口，冻结对手参照/旧Teach不能替代它们，分类author_decision；没有再查缺失正文，也没有自动通过。到event2889该域evidence_ready。A3079/r4已自动进入`review-resolution:r4:decision`，实际联合修订调用中，后续是否有效改Plan仍待。该证据补强P1/P2/P5输入与职责回交，不计最终策略完成。

Harness记录：`harnessLoopUsed=true`；targetGames=StarCraft；routes=六域final_review及comparison_decision_value；工具为保存来源读取/目录检索；本轮无UI、无对局、无Native测量，不能作为training truth。若输入来自过期Plan或把缺字段合成为[]，本修复不得启用；定点负例已经拒绝这些情况。真实公开决策/审核证据引用见上，后续作者采纳仍待。

## 后继接口修复：2026-10-29 比较命令与Plan地址

### B：通用归位器没有接进类型化操作入口

真实请求`ae4dde6b52b40a5bd19902908a5aa13654bceda66ea8ae7e6f51adea69135a81`、回复`8ad369758fdf646f6765ce5225b86eb7ed49ef07ba66f55fd07e24dea1b2071b`。模型已选participant_configuration比较Goliath/Marine，不是只能选能力开关。但引用数组在`operation.request.decisionPolicy.evidenceNumbers`，正确所有者是上一层request；另带`operation.strategicChanges:[]`。类型化控制先验证、后续共用归位尚未运行，故三次仍同类格式失败。

修复：按模型明确kind匹配唯一声明分支，再复用已有one-hop schema-owned projector；已占用地址不覆盖。仅丢与该操作无编辑语义完全一致的已知null/空数组，未知或非空保留报错。保留逐项投影记录和原始回复。现有saved-reply lane原样重验一次，0 Provider/Native重放，不清纠错/费用。合同mapper更新1.1.2。策略、来源、独立问题价值审核不豁免。

定点`debug-slice272-comparison-command-ownership-c12.mjs`：Rbpa8w RED；ZkD1fV负例合同本应抛错，夹具错误地期待errors返回，修断言；rqV4bz GREEN。覆盖真实回复、冲突、不明字段、非空编辑、未知/歧义kind、pending拒绝、原数据不变。PID2384真实续行后原作者evidence_ready，进入独立价值审核，证明不是只单测通过。

### A：同一Plan字段在两阶段使用不同地址基准

A到event2568/r4已提交设计交接，`decisionUse.planPaths`含`/plan/deploymentConcept`、`/plan/scoreRoute`、`/plan/lossResourceBudget`。角色提交只校验指标，没有提供当前Plan；下一阶段收到Plan内部对象又按相对路径找`plan`子项，报不存在。调度对`decision_contract_required`也没有回交分支，造成无ready任务。

修复：一个共用检查器明确支持draft-root `/plan/字段`与Plan-relative `/字段`，只解析真实当前字段，不模糊猜名；原合同原文不重写，重复别名也检测。角色提交使用已交付同版wholeDraft.plan进行相同校验。历史无效判据按原来源给作者一次精确诊断任务，保留初始比较身份、选择和原回复；不重置审核次数，不批准实验。真实A原地址无需模型重写即可进入正常价值审核。

定点`debug-slice272-comparison-plan-address-c12.mjs`：FYvAk3 RED→DxGaFu GREEN；使用A原状态/原回复检查产品调度下一步为独立价值审核；坏字段源提交拒绝，旧坏合同可精确回交。0Provider/Native/生产写。A PID6369原r4续行，B安全保存后切同版，非新房间/新军表。

**边界**：A提案仍需审核“近战对手却用远程序列指标”等语义是否合理；格式/地址通过不等于该实验有策略价值。当前最终Plan0/6、游戏0/12、T27 5/6/T23 33/36、相关余四片。

**实际后继**：A6369已入队`decision-value:cb024e83fe5df30c1cf6`，越过原调度停点。B2384安全退出0，event2445/r2无running/pending；B7507原目录续行，两组同版。没有重复模型/Native历史请求，后续新增审核正常计费并保留原账。此时磁盘约5.61GiB可用，未删除文件。

## 实际失败与本轮修改

### B：不能继续靠模型心算容量

同新产品 Run `slice272-product-generation-v645-KWiKq4`：1662 已收到候选明细，仍把第三队大 Marine 当第二队；1679 的 Native Core 6/5 拒绝正确。1709 安全停，原正式草案仍 r0；373 是合法 1450/2000 的私有候选，不是最终表。

原自动 `builder_branches` 只覆盖已提交部分表，B 的私有基案没有进入自动发现。同时正式分支选择器要求 sourceCandidateHash 等于正式空草案，导致即使查询私有基案也无法采用。

本次：

1. 从最近一次**实际非法审核**中取作者显式选择的 `baseEvidenceNumber`；必须是当前冻结范围内、已审核合法的同势力/规模/预算基案。不挑“最好/最新合法表”替代作者。
2. 同产品工作队列执行现有 Native `builder_branches`，一页24项、现有 breadth_first_v3，保存原生回执；按基案与源身份幂等，不自动翻页。
3. 向战略作者提供备选索引、实际费用、完整候选读取地址和选择参数；没有策略排序、自动采用或“无备选即全局无解”结论。
4. 正式选择器允许显式采用同范围私有基案的**整个**已读分支，不把增量重放到空草案。固定表、过期源、未读候选、范围/候选hash不一致仍拒绝；提交仍重新完整Builder审计。

定点门：`scripts/debug-slice272-private-builder-branches-c12.mjs <B workflow目录>`。

- RED：`build/slice272-private-builder-branches-c12-v9mX9M/result.json`，缺私有发现及实际选择器错误 `ROSTER_WORKFLOW_BRANCH_SOURCE_STALE`。
- GREEN：`build/slice272-private-builder-branches-c12-E0rt7s/result.json`，两项通过，含固定/过期/未读/错误来源负例。
- 0 Provider、0 Native、0生产写。分支采用项使用明确标记的注入夹具，**不冒充实际Native搜索证据**。
- 实跑 PID56923，从原1709继续；已生成并运行 `private-budget-recovery:v1:abbbcf15439e7306c8fb33891d23e9cad1cccb4be170e758b4fd90463a625376:budget`。本报告初写时尚待原生返回与模型消费。

### A：新作者没有收到刚完成的根级调查结论

同新 Run `rXHPkv`：2000 根级作者 retain、无新调查，引用地图路线及领先单位条件到达证据，明确排除整军日程/实际VP。随后 `product:after-teach:r2:subject-v1` 收到早期 Teach，却没有这份完成结论作为输入；2073/2075 又声明缺整军第2轮证明并停下。当前 Plan 的 deploymentConcept 是优先目标和行动次序，并未直接写“全军第2轮全部到达”。不能把这个来源遗漏简单算成新规则工具缺口。

本次：共同作者输入投影交付**同 army/Plan/map/rules/source、同revision、已完成根级续接**的原始 decisions 与来源；之前作者的结论仍是模型解释，不自动批准。后续作者必须核对旧 Teach、新证据与实际 Plan 主张，允许有依据地不同意。只对此旧缺交接停点追加一次同产品重审；原回复、费用、未知和阻塞记录保留。

定点门：`scripts/debug-slice272-completed-inquiry-handoff-c12.mjs <A workflow目录>`。

- RED：`build/slice272-completed-inquiry-handoff-c12-kq0BCo/result.json`。
- GREEN：`build/slice272-completed-inquiry-handoff-c12-r85QSS/result.json`；实际2000来源交付，过期地图不交付、已有一次修复不重复创建。
- 0 Provider、0 Native、0生产写；不证明模型已接受或最终Plan通过。
- 实跑 PID59977，从原2075继续；不重放地图实验，实际重审结果待读取。

## 代码变化

### 后续真实执行与调用接缝修正

- B 首张真实Native页已完成：24/24合法，0拒绝，1890–1910矿，0个满2000。作者实际引用410并改提候选；Native审计返回合法1610/2000、余390、150气、6单位24模型16升级。它没有选择满分候选，也没有正式提交；不能把这一轮算写表完成。
- 合法1610仍为私有候选，原来只针对非法后的发现会消失。补为“最近一次作者明确选择并实际审核的合法私有部分表，或非法改动所选合法父表”均得到一页同源反馈。满分/正式已提交部分表由原流程处理、不重复发现；不选较优旧表替代新基案。B8y5Wh RED→ZsKUvj GREEN，仅实际1610缺口，其他已过门未重跑。PID56923安全退出于1807；**当前PID65624 / bPartialLog**。
- A PID59977没有发出新请求：nextStage先返回旧workflowBlocker，导致符合条件的reconsideration根本没被调用。提取原边界不改行为，1DAZkg真实RED（调用数0而应1），将已有“源修复且仅一次”资格判断提前后Hd47p1 GREEN；无合格修复仍停。**当前PID63742 / aRouteLog**，实际到2089、修复作者已入队并执行。不是新的能力测量，也不是清除原阻塞。
- 新增 `debug-slice272-private-partial-feedback-c12.mjs` 与 `debug-slice272-blocked-owner-routing-c12.mjs`，以及共同product journey边界接线。上述均0Provider/Native/生产写门；真实产品请求的旧账与新账另存原Run。
- A真实2132请求 `6dcff1bff34c24fc1415cbf1a7c060a4b00498ec72212c903fabce85d5eeeb6b` 已包含completedInquiryDecision及交接合同，证明不是仅改文档。该请求同时暴露重复直送三层嵌套作者；按显式strategyContinuationOf的owner边界，仅保留外层根结论，其引用仍可读。hhXbDP RED→a7jCHD GREEN，新增定点脚本 `debug-slice272-root-only-handoff-c12.mjs`，0Provider/Native/生产写。当前PID63742已加载的是此前四份交接版本，本请求不重发；源端去重供下一安全加载。2132 promptNodes约850942字符，**不是降本结果**。2145显示模型已尝试返回，但17项引用须实际读取；当前仍原产品引用核对，不能宣称最终通过。

- 新 `roster-private-builder-recovery-v1.mjs`：私有基案发现、幂等任务与候选索引。
- `roster-workflow-budget-selection-v1.mjs`：完整私有分支采用、同源范围校验。
- 新 `roster-completed-inquiry-handoff-v1.mjs`：完成调查交接和限定旧停点恢复。
- `roster-configuration-reconsideration-v1.mjs`：复用已有有界重审路由。
- `roster-decision-workspace-run-v1.mjs`：共同产品调度与作者输入接线。
- 两个具体失败定点脚本；不跑已通过门或全量测试。

## 验收边界与下一步

### A实际交接修复成功（2157后读取）

`product:after-teach:r2:subject-v1:completed-inquiry-handoff-v1`已evidence_ready。作者实际读取313/314、337/338、343/344单单位条件到达及203等路线来源后，返回retain、workflowBlocker=null、requiredData=[]、nextInvestigation=null。其公开理由明确撤回“整军到达证明能力缺口”：当前Plan采用领先单位条件到达前提，证据支持该限定主张；仍排除最早、整军日程、未来控制/VP和对手行为。其他单位/火力/控制几何比较保留可选探针及触发条件。Host未改写其判断。

产品随后进入 `product:strategy-hypothesis:v1:397b0368ac0eb03b766e:question:decision`，是原计划中的后继策略比较，不是重开旧地图查询。只证明当前输入交接与作者收口已真实生效，最终比较与发布仍待。

### B第二页实际Native结果（1812）

私有1610基案的 `private-budget-recovery:v1:89119d3faa6eea0e4e0f8612603417d8a1989eb11b6d462a22d99b0d7ad5eb94:budget` 已evidence_ready：24合法，其中15个恰好2000、其余1990。这是实际Native审计支持的可选完整表，不是注入夹具或Host代选。正式草案仍r0；后续须模型读取并选择、同步Plan、提交重审。PID65624仍原产品继续；不因有15个候选便宣称最终生成/策略更优。

先读现有两个进程，不能重复启动。B需观察真实合法分支返回、作者选择、正式军表/Plan提交；A需观察补齐输入后的作者判断及后继审核。任何实际重复循环停止并定位，不清历史来凑通过。

正式Plan **0/6**；对局 **0/12**；T27 **5/6**、T23 **33/36**；相关余 **S272/S248/S249/S250四片**。本轮无安装、删除、子代理、Git提交、官方刷新或新对局。

## Harness记录

### 本轮真实证据推动Plan修订（A2409，非最终验收）

运行观察异常：一次只读REPL调用超时并重置了观察器。没有据超时重启；先用Node信号0验证旧B65624已ESRCH，当时A77365仍在，之后再确认A也ESRCH。两工作流分别停在B2236/r2与A2519/r4，无pending或running请求，已保存回复完整；退出原因未从保留日志确认，不能断言是网络或模型失败。B92157、A93195从原断点继续，stdout/stderr直接追加各自Run的`runtime-after-observer-reset-20261029.log`，不依赖REPL输出管道；没有新流程、清账或旧请求重发。

A根作者在收到完整来源与覆盖审核后选择revise，实际提交r4（2409）。旧“尚未测得、时序待确定”的泛化表述改为：大型Marauder作为领先单位，在已测无对手干预及第1轮先手分支条件下，于第2轮assault争取触及中立marker5，其余单位随后跟进。两个修改路径为deploymentConcept/objectiveControlText与deploymentConceptText。固定9单位2000分表、VP日程、损失预算、反制及触发条件保持；requiredData=[]、nextInvestigation=null、workflowBlocker=null。这是可追溯的证据→具体计划变化，不证明胜率提升，也不批准整军路径或未来VP。当前继续Teach:r4与产品最终准出。

B方法`792d2248218bd460`实际conclude/answered：地图摘要513、部署515、Marine1至marker1路线526、当前控点517与汇总528。它明确当前setup所有单位not_on_battlefield、双方控点Supply均0，不能拿这次查询证明未来占点成功或证明前压部署失败；这类战略判断交回作者。地图/路线几何实际返回、未模拟整场。目前来源审核继续。

### 继续执行：真实联合提交与跨阶段漏交接（本轮）

B实际在event1844提交r1：Native `status=legal`，2000/2000矿、150气、8单位31模型13供给、18升级；Plan与军表一起提交，不再是私有候选。实际选择`compound:036b83f5004c246298a6`（证据429）的完整表。作者对未选Marauder合法分支的Core解释仍有可疑之处，不能据其理由宣布优于所有备选；最终来源/策略审核未完。

event1949，after-Teach:r1实际改Plan到r2，保留军表，补第2–5轮条件累计VP目标2/4/6/8、累计损失预算（第2轮≤2供给、第4轮≤5供给）以及大Marine先、Goliath支持、Medic跟进等次序。这是**作者形成具体意图**，不是已证明能完成这些目标或优于旧方案。r2 Teach保留这些意图，指出地图/进场几何证据待补，小Goliath/小Marine填充比较可选。PID65624原流程继续，未最终验收。

A后继strategy-hypothesis作者再次说没有地图测量，原因仍为交接代码按`inputs.teach`筛消费者，实际该阶段只有`originalTeach`。它在安全排空前自行改Plan到r3并排入未执行followup（2225）；不能改写或撤销它的旧回复来伪装没发生。本轮共同投影改为战略作者、Teach、方法规划均可收到已完成根级结论；仅改Plan时原绑定与解释作为historical_reference保留，同军表/地图/规则/冻结来源筛选仍严格，不自动批准新Plan。不送嵌套全文，局部fact_summary不获得全局职责。

- 新具体bug脚本：`scripts/debug-slice272-cross-stage-inquiry-handoff-c12.mjs <A workflow目录>`。
- RED `build/slice272-cross-stage-inquiry-handoff-c12-yksVAi/result.json`：实际r3 followup缺已完成调查。
- GREEN `build/slice272-cross-stage-inquiry-handoff-c12-oSDDwR/result.json`：实际根来源、历史身份、三战略消费者、事实域变化排除、未完成来源排除、局部角色排除、原生产字节不变；0Provider/Native/生产写。仅此新增具体失败门，已过旧门未重跑。
- 修改`roster-completed-inquiry-handoff-v1.mjs`及共同workspace输入传递，后者保留artifactRef/scopeUsage/validity；当前**PID77365 / aStageLog**从同rXHPkv/2225/r3继续。实际是否复用仍待观察，不新增房间或重置费用。

本轮最终验收数量仍0/6，游戏0/12，T27 5/6/T23 33/36，余四片。

实际后继观察：A首请求`cf03607cc7f7d7d64e49343773d8a37a709476f205ee0d1804dcb55a5e7629ba`已包含唯一根来源457（原r2、historical_reference）。模型实际返回`command.kind=conclude`、`status=answered`，公开理由明确已有地图部署/路线和Marauder至marker5第2轮单单位见证，因此无需新实验；列出无对手干预/非整军/非未来VP等边界。到2257在既有流程中读取其原始引用，尚未独立审核通过，不能把一次答复冒作最终成功。

B after-teach:r2曾把部分决策字段错放进nextInvestigation并漏candidateQuery，现有局部纠错在第3个回复自行给出正确结构、questionNumbers=3并通过；没有手工补字段或本轮专用修复。它授权一项地图/路线/当前控制几何调查，不扩展整场模拟，军表与r2Plan不变。后继仍需真实执行。

到A2303，方法已evidence_ready：初次错误的`/receipt/arrivalRound`、`unitQualifies`、`sideControls`经现有path_missing导航由模型自行改为`/receipt/witness/...`；7条原生字段独立逐值核验通过，没有为此新改代码或重放Native。Teach:r3也已完成，retain、requiredData=[]，只把其他单位窗口/火力/争点比较保留可选。当前3个claim与1个source-batch来源审核继续，尚非最终Plan放行。B2090开始原生地图摘要/部署/当前marker控制查询。

最新A2399/r3：以上5项来源事实检查全部supported；局部问题覆盖审核conditional、requiredData=[]，保留先手概率分支、无对手干预、单单位等条件，不批准整军或未来VP。现已回交`...followup:r3:decision`根级作者，不是再卡旧调查收尾。B2167/r2已完成地图摘要/部署/当前控制，Marine32mm到marker1的Native路线返回reachable=true、10in网格近似、不证明整队/到达；其初次missionMarkers地址错误经既有工具纠错自行修复，当前限定方法继续。两进程仍运行，无最终Plan或对局准出。

- harnessLoopUsed: true；targetGames: StarCraft TMG。
- promptPackRoutes: experiment_planner → Native builder_branches → strategy_decision；completed root inquiry → after-Teach author。
- harnessToolsCalled: 产品原生分支查询已派发，实际回执待；门禁0Native。
- uiTraceEvidence: 本轮无浏览器验证，仍是同Web/App产品生成入口。
- agentDecisionEvidence: B1662/1679；A2000/2073；新的决策待。
- memoryTraceEvidence: 原始工作流、作者结论与证据编号不改；新增交接只供当前同源作者读取。
- trainingTraceCandidates: 无，trainingTruth仍false。
- rollbackOrDemotionRules: 源范围不符/候选不一致/未读不能采用；查询失败不造备选；当前交接仍拒绝则保留停点，不再授同一恢复。
- userVisibleChecks: 最终军表和Plan未完成，不能据两个门禁宣称可用性验收。
