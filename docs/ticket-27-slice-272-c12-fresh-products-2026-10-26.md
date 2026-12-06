# T27 / Slice272 / C12：修后新鲜产品生成

本报告只记实际发生的节点；初始化和工具通过不等于最终军表/Plan完成。

## 最新：未定假设分支与设计回溯（2026-10-26）

用户已授权实施。详[本轮修复与设计回溯](ticket-27-slice-272-deferred-hypothesis-and-design-audit-2026-10-26.md)。HP剩余消费者`sFUdem`已过；新未定关闭合同`Lzvj0w`已过，存储/冷恢复另验。A/B未恢复，旧概率未重测，尚无新正式Plan。下方10:00的“待设计”与“剩余消费者未验”是当时历史状态，不能作为最新状态。

补验结果：存储/冷恢复`E9j71t`四分支已通过，0模型/Native/生产写；首次夹具`RfEUBV`误比inspect派生视图，已改为同API对照。不重复合同/血量已过门。下一步仍为B原错误结果失效与实际重测、A新合同恢复、跨环节资产接线。

## P3：生命效果的真实复现与修复（2026-10-26 10:00）

输入复用B的基准3bece944、候选fcfdc9a4、配对76eca150与三个冻结laboratory-sources。恢复原场景，不重算旧正确几何、不改原件、不调用模型。新脚本`scripts/verify-slice272-effective-hp-c12.mjs`以同Native骰子查询与Apply验证固定伤害阈值；骰子是测试输入，不是比赛战史。

- RED：`build/slice272-effective-hp-c12-dz8g5W/result.json`。确认选择Kinetic及modifier=1后，Native有效生命仍5；5伤/6伤查询与Apply均错误地等同Laser，具体断言5≠6。
- 修改：`official-characteristic-status-family-adapter-v1.mjs`增加共享有效战斗属性/血量投影，基于真实选装route、保留基础来源与单独有效profile身份；生命不依赖上桌坐标，未购升级仍基础值。`official-selected-roster-melee-action-runtime-v1.mjs`的计划与resolvePools使用该profile；`official-selected-roster-ranged-action-runtime-v1.mjs`的context同源。两个Apply同步单位剩余模型血量，不复活或清空damageMarker。初始化composition同步预备队血量；数据审计接受有来源的有效生命；characteristic Stimpack非致死上限用同一profile。
- GREEN：`build/slice272-effective-hp-c12-YB0w7y/result.json`，源码修后唯一运行。Laser受5伤：死1、Supply0、余伤0；Foam受5伤：死0、Supply1、首模型剩1、另模型剩6；受6伤均死1，Laser余伤1/剩4，Foam余伤0/剩6。两臂查询与实际Apply一致、保存场景与workflow字节不变。
- 范围：该门证明真实近战阈值与Apply，不证明新射击/初始化/Stimpack实际路径全部完成，不是重新生产的36样本策略比较，更不证明升级总体优劣。旧76eca150与作者0d383b8c保留但不可作为Foam等价证明，后续须正常失效与重测。A/B未恢复，正式0/6。

本轮0Provider、0生产写、无新房/对局/数据刷新/提交。`harnessLoopUsed=true`；routes=experiment_planner/roster_workflow_tool（本轮无模型调用）；输入为真实条件场景；输出为Native查询/Apply回归；无UI验收或记忆/Skill推广、trainingTruth=false。若共享profile导致查询/Apply不一致，应保留暂停，不能退回忽略生命效果继续生产。

## 用户提出的设计修正：未定假设不等于工程阻塞（待设计实现）

已只读核对：`roster-comparison-closure-v1.mjs`要求说明缺失测量为何不改变选择，否则授权继续调查。这没有充分表达“可能改变选择，但暂时选一个、等待对局经验”的合理状态。`roster-conditional-experience-v1.mjs`已保存条件工具观察/unknown，只有当前workflow检索与unreviewed候选，没有完整跨写表/Plan/对局/复盘的未定假设生命周期。不得称已有此能力。

建议在原P1/P4/P5内统一，而非加新纠错角色：
1. 分开工程有效性、假设知识状态和工作流处置。规则/支付/合法性错误仍阻塞其依赖动作；合法但不确定的策略优劣允许provisional选择。
2. 设计无效/证据不足/条件支持/条件反驳分别保留，未定不改成零效果；结束本轮研究不等于结论成立。原问题、条件、已有证据、未答部分、临时选择、实战观察信号和重开条件一起持久化。
3. 共享场景假设资产可由写表、Plan、对局决策与复盘查询；实战经验追加有来源的观察与反例，不因单局胜负宣布普适因果。不把未定内容作为权威规则或确定建议；规则版本变动可失效相关证据但保留历史。
4. 射程/生命先分开各自能发挥作用的场景，局部同条件测试只回答相应机制问题；总体取舍由模型结合胜利路线作临时决策，不强迫近战测试证明射程价值。

以上为设计讨论与定位，尚未改closure/experience合同，不自动放行A或B。

## 真实消费结果与下一阻塞（2026-10-26 09:08）

### A：引用修复真实生效，三轮后的语义复审未收口

`7eeb9097a588e4fe538d52a930637fac39f1b109bd87c29d147f6531da1967a0`实际一次新付费请求（request6652d301/reply0cb3d29c，107153units）完成来源编号绑定。模型选择retained[1,5,17]/foregone[2,7]，工程原句绑定及既有child-field纠错生效；原requires_revision结论保留，不把输出结构修复误算审核批准。

作者`b2e253bd…`承认未测风险可能改变选择、Plan支援只是意图；第二审`e7edccb1…`误把“没有指定场景不能测”读作“工具不支持测量”，作者`5f929a2e…`明确工具支持、自己不授权。本轮第三审`cb8eab095024d76f411242efdc7325f9b2173a786f4e441a64adecccbe2f5366`的tradeoff/optional_scope已supported，但adopted_claims仍requires_revision，理由转为风险应写入Plan而非声称无需改Plan。A73509于09:03:38自然终态r1/event2921，不能原样第四轮付费；下一应区分真实Plan风险遗漏与措辞审核扩张，走有边界的作者Plan修订/审核收口，不重开已放弃实验或手工通过。

### B：场景工具已通，继而发现生命修正未进入伤亡计算

初次恢复B方法da31652c仍照旧提交；调查发现新的tool-contract目录540确已发布，但角色沿用旧已读条目，不能说当前描述根本未更新。新工具错误经72b32b53/dcec7b35明确投递copy_reference；安全排空A70137/B70144后，08:59:14同码同新Run恢复A73509/B73516。新方法`f1091080cf8647639bf0546050b9f38dd9eec7c33f209438d9520bb790fe94de`显式选择该参数。

真实候选回执`fcfdc9a466c4931041a5c04c879c5863d2f776f118497d360d50591d320752af`：candidate legal，场景3d645510…，地形从f5e769cc…显式复制为37d0706d…，非地形摘要9aef21d9…相同，Marauder/Raptor几何均ok，无Host选地形。之后模型按Native合法菜单选择近战域，配对概率`76eca150cf714c73f62efc91e79b0ee41c2a2411c7abc36b7e61abac0c36556e`resultStatus=ok，两军participantConfigurationCheck=matched，实际Kinetic选项/18模型Raptor均匹配。该产品证据覆盖夹具未完成的参与者读取/概率段；不重写TtJMcF整门失败、不补造回执。

但两臂概率均期望伤害1.9167、伤亡0.0833，36采样。进一步只读核对发现：基准Laser源458243f8…及Kinetic候选源bfb66749…中的Marauder模型remainingWounds都是5；冻结Marauder数据基础HP5，Kinetic Foam明文HP+1。`official-characteristic-status-family-adapter-v1.mjs`定义/投影hitPointsModifier=1，而packages中无该字段的消费点；`official-selected-roster-melee-action-runtime-v1.mjs`的resolvePools取原始getOfficialCombatProfileV1后直接传入通用casualty domain，`official-selected-roster-ranged-action-runtime-v1.mjs`的createOfficialCurrentProductCasualtyDomainV1直接使用targetProfile.hitPoints。**这是当前对照因子的实际规则消费缺口（High），不是可接受的零收益结论。** 还未为该缺口执行RED/修源码，下一必须在同真实两臂输入上复现并统一有效HP来源，核对查询/执行/伤亡展示，不能只给估计器私补一个数值。

B作者`0d383b8ca051f4f74a5f939fc5eef432651d6958305fc3e88d57127719c33b75`已据旧相同概率提出retain，mutation=null/strategicChanges=[]，此理由不能作为升级等价证据或晋级经验；原件保留，修后需由正常来源失效/重测/作者修订流程处理，不能手改旧结果。已请求安全停止，B73516于09:05:44终态r2/event2986。当前无活新Run；旧B r23/event12227、旧A、全部对局仍暂停。

本轮A2803/B2855之后新增paid记录：A10次888029units，B10次996903units，合计20次1884932units，原费用账/未知费用均不清；本次没有重新估算价格。工程11/12余C12、正式Plan0/6、新局0/12、T27 5/6、T23 33/36、相关余4Slice不变。实际工具通过是本轮进展，HP缺口和三轮不收口不是完成。无安装/代理/删除/提交。

## P3/P5：显式同地形对照操作（2026-10-26 08:55）

- 对应缺口：B真实5a672f6a说明要同空地，实际comparisonScene仅复制位置；两组boardHash不同，工具正确拒绝而方法反复漏掉准备。
- 源修复：`pregame-scene-projection-v1.mjs`公开可选`terrainPolicy: require_equal|copy_reference`，默认语义不变；显式复制仅搬运已保存参考的terrain/accessPoints，非地形board摘要必须一致，Native再次验证目标父boardHash和复制后referenceBoardHash。builderBundle/round/rulesContract检查保持，不导入资源、伤害或行动史。`pregame-scene-laboratory-v1.mjs`在内部投影入口物化所选地形并按同原生几何检查；普通scenario JSON不能塞入该内部参数；回执保存显式来源与传输材料，冷恢复核对原父态后重建。`roster-workflow-candidate-context-v1.mjs`和`roster-workflow-laboratory-v1.mjs`共用同一参数合同，后者继续允许省略可选项。旧paid请求/回执和生产断点不手改。
- A接线：`roster-decision-product-journey-v1.mjs`新增准确的comparison_quote_selection恢复说明，避免落入不相关的默认source-review说明。既有一次恢复资格/原错误/费用不清。
- 具体测试：新`verify-slice272-reference-terrain-c12.mjs`只用B实际原件、三份冻结源、冻结数据及同Native。IscubR有效RED，原环境失败复现且新显式参数不可用。修源码后EIYRC8因夹具assignment漏scope在inspect复用检查失败；错误地只补bindings后eCLmP9同错。对照产品调度确认scope后，使用用户既有明确修复可追加一次授权，TtJMcF已通过同地形/逐模型位置/保留候选差异、资源不转移、冷恢复逐值一致、跨轮/非地形地图差异/非法policy拒绝。随后probability被`ROSTER_EXPERIMENT_PARTICIPANT_SOURCE_REQUIRED`拦截：测试原生lab没有产品facade的readParticipantConfigurations。**整门仍FAILED，不把局部成功包装成完整通过；停止该测试循环。** 0Provider/生产写；未重跑旧门。
- 后续验收选择：真实`roster-planning-product-module-v1.mjs`明确提供readParticipantConfigurations并直接透传Native投影/恢复；该缺失属于夹具能力而非当前产品。场景源修复的Native结果已有，最后概率段留给真实同产品请求证明，不改门禁、不添加假参与者来源，也不手填对照结果。
- 08:54:46同新Run `t3ajbN`/`UqljZ4`恢复A70137/B70144，启动exit:null。A从独立审核引用纠错续接，B从05c24e72已保存读取继续；必须观察模型实际选择terrainPolicy并得到两臂测量，未发生前不能称比较完成。原旧B r23/event12227、旧A与对局仍暂停。
- harnessLoopUsed=true；routes=experiment_planner/roster_workflow_tool/final_review；公开决策与不可变Native材料为证据，无UI/战史/记忆/Skill推广，trainingTruth=false。若实际复制改变非地形字段、原源态或无法冷恢复，应停止新Run并撤回该操作；不同环境的旧失败仍不能重标成功。工程11/12、正式0/6、新局0/12、T27 5/6、T23 33/36、相关余4Slice不变。

## 当前实验问题、缺测原因与真实停点（2026-10-26，接08:28）

### A：前压/后撤，不是正式对局第二回合

原问题`ef9600ee…`是固定地图与军表下比较前压/后撤的静态标记控制、凯瑞甘12寸/Creep6寸暴露和合法完整摆放。已测控点为1:0，敌方尚未上桌，因此既不证明未来得分，也不证明第一回合移动可到。暴露缺测来自场景未定义：凯瑞甘在场外，Creep位置未给出；旧Creep查询还用了任务点且长度换算错误，不能把这些回执当零风险。

实际作者`946a210175af4772b955e47e93b376a4c0baacf1eab9038a25c0fb92196e9e76`已显式申请关闭比较，交独立审核，没有再生成同一事实调查。最后审核回复`54d30c4a1fb0c514b207ad6b2c632e1197a09e516b8ba2eb7c59a6334253c7a0`的实质结论是requires_revision：可承认未测风险并作有条件选择，但不能声称风险不会改变选择。真正停止在三次`comparison_tradeoff_quote_not_authored`，即审核改写的文字不等于被审核作者原句；不是网络或审核已通过。

引用修复新增`roster-comparison-quote-selection-v1.mjs`，接入`roster-workflow-semantic-repair-v1.mjs`及`roster-workflow-read-role-v1.mjs`：模型选当前作者20条来源编号，工程绑定原文，判断与理由仍由模型写，不把驳回变成通过。`verify-slice272-review-quote-selection-c12.mjs`第一次wGSQ1D因夹具未应用生产字段归属投影失败；修夹具后y7m1HR有效RED，源修复后EDmTgI唯一GREEN，保留所有原审核结论/原回复，0Provider/Native/生产写。一次性修后恢复资格不清历史、不续授，实际消费尚待。A53785于08:32:20终态，r1/event2803。

### B：等价场景未构造，不是升级不合法

原目的`afbb45c8…`比较Marauder的20矿Laser Targeting Systems与20矿Kinetic Foam。当前作者`ccda9431149443a5a04017774a209dbaef27f94e70cf673cd21e466a606df6b4`把下一步限定为同一空地、同参与者/站位、同8骰的一次Raptor近战概率比较。基准回执`3bece944…`已有期望伤害1.9167、任一伤亡3/36；这些是有限采样局部结果，不证明射程收益、冲锋抵达、互换或整场升级优劣。

方法`5a672f6aa3769488e21ebe6863590ac598644164454a9c1d192d632c2bbbe462`的文字说“先构造同空地”，实际三步却是candidate_context（带comparisonScene）→inspect→probability，没有scenario环境准备。替代军表本身已经合法；参考boardHash为37d0706d…空地分支，候选目标为f5e769cc…原地图。最新533仍环境不符，替代臂概率未执行。末条`f8cdd436ff0887928f2953f2bd199010e1ee8d5040f3fa0339284326e63a1453`只是11份来源读取（7份新读），不是修复结果。B53792于08:32:25安全终态，r2/event2855。

源代码核对：`roster-workflow-candidate-context-v1.mjs`的comparisonScene只接受referenceStateRef/changedUnits/unlistedUnits；`roster-workflow-laboratory-v1.mjs`将其交到候选源态；`pregame-scene-projection-v1.mjs`只生成单位摆放并要求boardHash一致，不复制地形。底层scenario支持显式clearTerrain，但preservePositions明确禁止改变地形。这是快捷接口的能力/预期不一致以及方法漏步骤，不能只让模型再解释错误、不能通过放宽hash将不同地形当相同。

下一项P3/P5应让模型显式选择同环境比较，由工程复用所选参考的可执行场景条件并保留原生几何/身份验证；或用现有scenario准备后再project_scene，明确验证该顺序能完整表达。不能从理由文字自动清地形、换参考或宣称原题已回答。该B修复尚未实施，不能记完成。配对生存分布取得后仍应限定结论；若要判断总体升级取舍，还须明确射程价值证据，不能用一次近战结论代替。

本次追加只读诊断与记录，没有新Provider、Native、测试、对局或生产断点写入。原旧B r23/event12227、旧A与对局不动。工程11/12余C12、正式Plan0/6、新局0/12、T27 5/6、T23 33/36、相关余4Slice不变。

## P1/P5：保留意图与结束比较分流（2026-10-26 08:28）

- 实际停点：A44998于08:17:57、B45005于08:17:32安全退出。A原题比较前压/后撤静态控点及凯瑞甘12寸、Creep6寸暴露。已有控点1:0与静态完整摆放；未证明到达或未来得分。凯瑞甘场外、Creep未定义，旧查询还误用任务点且量纲错误，不能把unknown改成零暴露。
- 实际循环：`0489e946…`保留/拒测→事实`597e311d…`保留缺项交回→作者`7fbfc7d9…`再次保留/拒测→`frontier-return:527a5a1f68b7ba39`再调查。后者停于r1/event2701的只读准备，未生成批准。错误不在网络，而是所有问题标decided_here后跳过pending门；保留意图并不等于结束原比较。
- 改动：`roster-comparison-closure-v1.mjs`在已有合同下识别未路由的retention，要求模型明确结束申请、续查、重设计或实际修订；`roster-comparison-control-command-v1.mjs`把该错误送同一互斥结构化纠错；`roster-workflow-frontier-settlement-v1.mjs`将已申请关闭的任务留给独立审核，并禁止旧裸retain再开事实边。没有自动关闭、丢弃未知、手改生产输出或选战术。
- 定点门：`scripts/verify-slice272-retain-control-c12.mjs`用真实请求`4de5d465…`、回复`523f3716…`。`build/slice272-retain-control-c12-fLZB4T/result.json`为有效RED；第二次`1cDXfk`因夹具误要求抛异常（实际返回needs_local_correction）失败；仅修夹具后`bINKkv`唯一GREEN，完整角色拒绝未路由retain、现有结构化命令保留3原问题、关闭请求不授事实/Plan许可也不回原调查、正常事实返回/无比较/续查边界保留。0Provider、0Native、0生产写，未重跑其他门。
- 实际生产：08:27:47同新Run `t3ajbN`/`UqljZ4`以同版产品入口恢复，PID A53785/B53792，启动时均exit:null；实际消费与独立审核待观察，不把门禁当最终产物。
- harnessLoopUsed=true；routes=strategy_decision/experiment_planner/final_review；证据是原请求、公开决策、工具原件与实际控制边，不导出隐藏推理。无UI/对局或记忆/Skill推广，本轮新增训练真值为0。若真实结束申请仍被转回未授权实验，应停新Run并修路由；不得撤掉事实/独立审核门。
- 数字不增：工程11/12（余C12）、正式Plan0/6、新局0/12、T27 5/6、T23 33/36，相关余4Slice。

## P1/P5：互斥命令真实消费与假设引用汇总（2026-10-26 08:12）

**08:14实际恢复**：同新Run A44998/B45005于08:13:08续接，观察时均exit:null。A结果`597e311d51bd54e230a9cf85d1b229ba1f3c37ad96678403a33332341595e1bd`已正常接受原536e9186的来源汇总投影，calls仍3，6项Native事实、3未知、strategy_required，r1/e2604，父级已排strategy-frontier。没有再付费抄325，也没有批准风险结论。B至r2/e2682继续原局部概率参数修复，环境对齐/升级比较仍未完成；未新建房间、重置费用或启动对局。

B真实请求`a8767c38ac9c7d924604a2a52093f4d48f6e831c64458568a12c1fe47fe14f66`使用roster_experiment_operation_command_v1；回复`e0a5dfc39b22ba97990acaab7a8f429184632cbc510c3e97fe4410eeef349234`一次明确选submit_retained_work_orders，方法产物`ddb22bb0eef6b120aa1a60726d70d79104179350b27fdf93e0c6d009a607ef72`为evidence_ready。原失败三次、两单与两个未知保留。后续编译仍拒绝survival-scene未显式选根态，交局部增量作者；候选投影5a29a76f仍boardHash差异并正确scope-return。这证明操作交接，不证明实验因果或比较完成。

A实际请求`336914e06d22be4b29d2c3bc92cc240e3361f4f4a379625913fe3b5ee6c77ad7`、回复`536e918693f7c7bb00414788ed34a86cfa07fff51c8a09ad05d36b35cc31602a`明确返回strategy_required：控点1:0已测，风险未测，作者不测风险不是事实证明。当前失败仅hypothesis_sources_required_in_conclusion：325已经在其hypothesisAssessments.sourceEvidenceNumber中，却未抄到父evidenceNumbers。不是Native工具没算出既有事实，也不是网络故障。

源修复扩展既有`projectRosterQuestionSourceUnionV1`：对实验结论汇总同一回复内明确填写的hypothesis源和观测源；后续仍验证实际读取、假设来源、Native逐值、独立来源与覆盖。没有新来源选择/回答/修改原件。产品仅一次重验原付费回复，不增加Provider调用来补抄。

完整角色门`build/slice272-hypothesis-citation-union-c12-BiNBRP/result.json` RED→`build/slice272-hypothesis-citation-union-c12-LhccPy/result.json`唯一GREEN：6项Native事实、strategy_required、3未知保留，0Provider/Native/生产写，旧GREEN未跑。实际产品重验待观察。改动：review-data-questions共享汇总、read-role保存回复恢复资格、product-journey恢复原因、该实际复现脚本。

A41149已08:09:07终态r1/e2577；B41156为共享修改安全排空08:10:14、r2/e2672。仍同t3ajbN/UqljZ4，不新开房、不恢复旧生产或对局。后续重点：完成同条件升级配置与风险范围的真实交接，不把诚实未解返回当成最终计划；正式数字不变。

## P1/P5：实验操作互斥与显式确认（2026-10-26 08:06）

实际B `method:d84c6d7aa1ebf6ec`第三次请求c50c4fd3／回复fe0e5c69，与第二答相同：`action=read, reads=[], workOrders=[两项]`。当前反馈只有read_requires_reads_only和通用文字，旧平面schema允许这种字段组合生成。B30349于07:55:59停r2/e2597。A30342共享修改前08:00:54安全排空r1/e2507。

修复：新增共用`roster-experiment-operation-command-v1.mjs`，普通事实实验请求只发一个kind标签的封闭变体（read/catalogue/submit_work_orders/conclude）；有明确旧混合指令时提供submit_retained_work_orders，由模型显式确认原未执行批次。工程只映射作者选择，不将旧read自动变成执行、不改步骤/场景/数值；原编译、来源及Native门仍执行。语义恢复入口和产品入口共用，已关闭方法/资料窗口先限制权限再组装命令。旧失败只获得一次新合同恢复，保留旧费用、回复、计数、必要未知，不为新合同反复续授。

定点实际原件：`build/slice272-experiment-operation-c12-iWC8Pj/result.json` RED → `build/slice272-experiment-operation-c12-opXlha/result.json`唯一GREEN。验证两项原提案逐值保留、旧混合回复不能执行、读取不会提交、无保留提案不能确认、关闭方法不能获得执行权及恢复不续授。0Provider/Native/生产写；不是整链或模型实际使用证明。门过后生产组装增加defer，保证通用转换只在最终权限之后执行；无旧门重跑。

上一运行新增实际证据：A后撤控点原生b7a2dd6c（421/422）为0，与前压69b6be83的1不同；仅静态控制，不证明到达/VP或风险。B错误分配2骰已由自身纠错为8，原生3bece944（489）attack_probability为ok，保留采样误差；不等于加血备选或升级优劣已比较。清地形/完整地图差异、实际射程收益与耐久比较仍待模型正确完成，不能靠最终报告放行。

本轮改动文件：experiment-operation-command、semantic-repair、read-role、product-journey、上述定点复现脚本及任务记录。`harnessLoopUsed=true`；StarCraft/roster_workflow_experiment_planner；无UI操作、无对局记忆写入、无Skill/训练晋级；若真实命令丢义务/越权或循环即停止该新路径排查，不豁免规则。正式Plan0/6、新局0/12、工程11/12余C12、相关余4Slice保持；原B r23/event12227、旧A和对局仍暂停。

## P3/P5：实际诊断回交与环境错误的有界分流（2026-10-26 07:49）

修后实际记录：B `a0462cdff9c5efb51fdec61772b0b95ad4708d4b5f5c587ad55866ea5d65e260` 来自已排队旧子任务，calls=0、work_order_scope_return，原失败17da465a和合法候选保留，至e2493。A父角色授权继续后撤控点、读取原结果至e2260/r1。A30342/B30349句柄均仍live。这证明两条实际控制交接，未证明B新场景构造或A新范围查询/两臂策略比较；正式0/6仍不变。

A的真实证据：修后6b917372直接复用原d7e7a963付费回复，1条测量/4条诊断/blocked及原未知全部保留；a9bfe5b8汇总后event2214进入investigation_returned_to_strategy。没有为诊断措辞再调用模型，没有补造凯瑞甘位置。A至r1/e2236仍非正式Plan。

B真实ddd5fb2e、9b1e955b、17da465a均因boardHash不同拒绝投影。原场景清空了地形，Kinetic备选候选仍是冻结地图；候选Builder审计legal/870矿，但投影未完成。c699657e误以为换成攻击前场景可解决；c032f46e误以为+1HP要求重新铺Marauder。源反馈只说参与者/底盘，未解释失败字段，导致同因循环。发现后即SIGTERM，A26089/B26096于07:46:20/18排空，旧记录与合法候选保留。

源修复：`pregame-scene-projection-v1.mjs`按真实环境差异发布字段/源值/目标值和不可用的修正方向；`roster-workflow-laboratory-v1.mjs`对保存失败使用同一分类；`roster-workflow-tool-return-v1.mjs`及`roster-workflow-order-failure-v1.mjs`复用既有scope-return交父方法，不把工具存在但场景不一致说成缺工具；`roster-workflow-read-role-v1.mjs`未发请求的旧排队子任务同样从不可变工具回执分流，不能继续用旧通用提示纠错。未扩权、未自动删除地形、未擅自换参考或批准比较。

`verify-slice272-scene-environment-return-c12.mjs` AcZ69e有效RED→SJpp6h唯一GREEN，覆盖实际工具失败→派工→确定性子返回→父fan-in。另已排队旧子任务 fSkg1G RED→kGpXjP `--queued-only`唯一GREEN，前组不重跑。0Provider/Native/生产写；不证明实际场景重新设计成功。

07:49:55同原新Run恢复A30342/B30349，先核原句柄，勿重复启动；B实际返回与两组完整比较待。工程11/12余C12，正式0/6、新局0/12、相关余4Slice；原B r23/event12227/旧A/游戏保持暂停。无代理/安装/删除/提交。

## P3/P5：诊断不等于成功测量，长度由工程换算（2026-10-26 07:43）

实际停点A r1/e2176：前压场景4dd1a232中Kerrigan未上桌，`2c75f005`返回MODEL_BASE_GEOMETRY_REFERENCE_INVALID。三份paid回复1098d40b/ad2918da/d7e7a963均明确conclude/blocked，要求设计者声明敌方位置，未编造位置或宣称风险零；4个失败状态/在场字段错误放进nativeFacts导致局部纠错停转。同时请求将12寸写304800 milli-inch，菌毯代理点6寸写152400，后者虽计算成功也不是6寸结论。任务点是已声明代理，不能视为真实菌毯效果。

最小修复：

1. `roster-native-fact-claims-v1.mjs`：blocked/strategy_required中的已读、当前、原件逐值相等诊断，只能归入独立control_diagnostic。注册视图核对原件，不信模型自报；answered、伪造值、未读/过期或其它元数据不获此通道。原错误输出不改写。
2. `roster-workflow-read-role-v1.mjs`：下游交付1个有效Native测量与4个verifiedControlDiagnostics，保留原结论、原未知及原回复引用；诊断不进入计算事实或问题准出。
3. `roster-decision-product-journey-v1.mjs`：只对这一可验证来源分类错误走现有原回复重验，不再付费请求重复措辞，不清历史/计数/账，不重演Native。
4. `roster-workflow-laboratory-v1.mjs`：新within查询要求range:{value,unit:inch|mm}，编译和调用共用单一转换；12inch→12000，6inch→6000，304.8mm→12000 milli-inch。保留作者参数及转换记录。旧已编译/已保存数值保持原义，不追认旧结果正确。此合同不替模型选择敌方位置/目标或策略。

针对真实bug的验证：`verify-slice272-control-diagnostics-c12.mjs` c4FoTF有效RED→i0hzb2唯一GREEN，包含完整产品角色保存回复执行、保留blocked/未知、拒假诊断/拒升answered；`verify-slice272-physical-range-c12.mjs` Pw7aHK有效RED→jHj9aB唯一GREEN，包含真实原方法拒绝与同产品调用的参数转换/父态不变。均0Provider/0Native/0生产写，后者在Native前参与者读取注入停止，不能据此宣称规则实验已经完成。无已通过旧门重跑。

A15875于07:34:18停止，B15882在修改前安全排空至07:37:34/r2/e2434。07:43:34同新Run A26089/B26096续接，真实原回复交回设计者、补场景及两臂结论仍待；不恢复旧B r23/event12227、旧A或游戏。工程11/12，余C12；正式0/6、新局0/12，相关余4Slice。未提交、未清理、无代理/安装。使用harness/Teach技能：保存真实prompt/回执边界，纯诊断与经验/策略批准分离，不用局部门代替成品。

## P2/P5：设计提交校验与有限读取→决策交接（2026-10-26）

### 真实停点与改动

A90633于06:48:06退出0，r1/event1838：`b5a8ae98`仍请求331/335的misses/0及297的within合同；`8bc7ebc1`已确实交付这些正文。没有再发生正文丢失，前置no-progress分支却使既有readPreparationReturnRequired路径不可达。

B90640于06:50:55退出0，已r2/event1924而非仍r1；最后是ROSTER_DECISION_NO_READY_WORK。v5 `46836079`虽读到明确购买错误，仍重复旧20分Concussive替换。旧设计作者只验形状，参与配置/购买检查在发布后才执行，错误设计已被接受再被后置门卡住。修复使同一确定性检查在设计提交时返回局部诊断，作者仍负责改实验；它不证明全军表合法、能力时机、因果有效或策略优越。旧v1/v2误接收一次进入新v3，v3失败不能重复续授。

真实B96952从原新Run续接，产出v6 `afbb45c82b5873f814774434515079ddb57485a26a01ec273dd67aae20aff4d2`：明确Concussive是自带1CP反应，作者自主改为Laser Targeting Systems与Kinetic Foam真实等价购买比较，不由Host换装，军表/Plan未因此变更。该设计仍需独立因果预审与两臂测量；不能称策略通过。排到v6:preflight:v1后，为共享改动于06:59:48安全排空退出0。

A修复接回已有有限阶段：已交付的重复读取不再取数，关闭准备窗口，下一合同仅允许finish提交必要方法或conclude诚实返回；缺证据不得回答为成功。第二次读取不得重新开放窗口。旧停点只正常重处理保存回复，再给作者一次决策，不调用旧请求、不重演Native、不修改原输出。旧错误和费用继续保留。

### 定点单步验证

- `verify-slice272-design-submission-c12.mjs`：mHPiJP第一次夹具误用早期assignment而非付费请求的实际交付inputs，返回补读，未正确复现提交；仅修夹具后vtvorR真实复现错误被接收。源修后RiBJPI仅跑两项失败门，一次GREEN：真实付费回复返回准确未知购买项、旧v5仅一次续接而新v3不得再授。已在mHPiJP通过的合法寻址/冻结敌方/旧版本拒绝项未重跑。0Provider/Native/生产写。
- `verify-slice272-read-decision-handoff-c12.mjs`：CUSRJX用真实A请求/回复复现提前终止；0ZC068唯一GREEN。实际执行器不取回已读正文，保留读取/调用/未知，下一请求actions严格为finish/conclude；新合同、在途、错任务、未交付地址均不能借旧停点恢复。只捕获下一请求，未伪造实际模型结论。0Provider/Native/生产写。

下一同新A/B产品Run继续真实消费；A布局/暴露测量、B新设计意义与实际比较、最终策略采纳仍待。工程11/12，正式0/6，新局0/12，T27 5/6/T23 33/36、余4Slice。旧B r23/event12227/旧A/对局暂停，未安装/删除/提交，无代理，旧GREEN未重跑。

`harnessLoopUsed=true; targetGames=starcraft; promptPackRoutes=实验设计→提交校验→局部纠错；事实读取→方法/结论; harnessToolsCalled=真实保存请求/回执与同产品角色执行器; uiTraceEvidence=无新增; agentDecisionEvidence=B afbb45c8真实改题，A真实续接待; memoryTraceEvidence=未晋级; trainingTraceCandidates=0; rollbackOrDemotionRules=错误购买仍被接收或重复读重新开放时停止; userVisibleChecks=尚无最终军表/Plan。`

## P1/P5：真实恢复与当前Plan作者交接（2026-10-26 06:48）

06:43:06同产品恢复A88176/B88183。A实际接受新诊断反馈后保存`accc2047`：blocked、4条原生事实、5个未解项；不再在unknown/复用字段上格式循环，随后来源审核`fb5315fa`仍要求针对真实0候选原因修订，最后保存读取`bca0ba0c`。因此是交接推进，不是实验成功/Plan通过。

B实际event1784已排purpose:v5，说明新的购买预审真实生效；随后`ROSTER_WORKFLOW_INVESTIGATION_HANDOFF_INVALID`退出0（06:43:41）。原因：事实goal无plan binding，新的战略frontier已有当前完整Plan binding，但底层hold仍要求两者整个对象相等，阻断了正确的生产者。A已安全排空至1827，于06:45:17退出0后修共享源码。

新增`scripts/verify-slice272-promoted-owner-hold-c12.mjs`，实际生产state内存副本经真实core.dispatch：`tuMIjt`有效RED→`zhXPG8`唯一GREEN。守卫保留事实binding精确相等，仅允许事实角色升为战略角色时增加当前Plan，并核对其实际wholeDraft版本/PlanHash；不同地图/Plan、错owner、缺草案或未排空dispatch仍拒绝。已交接/冷恢复幂等，原断点和费用不改。0Provider/Native/生产写；前一门及旧GREEN均未重跑。

下一同新Run同版续接，不新建房间、旧B/A/游戏不启动。整体数字仍工程11/12、正式0/6、新局0/12、相关余4Slice；最终新设计、两臂测量与策略采纳待。

## P1/P3/P5：购买身份与失败诊断分流（2026-10-26 06:42）

实际前轮A78090/B78097分别06:35:27/33退出0，非网络。A r1/event1739是重复非法引用；B r1/event1783已经将不可构造的比较返回战略作者，尚无备选测量或正式Plan。

- B purpose:v4 (`910ad9e6`) 把Concussive Shells写成与Laser Targeting Systems等价20分升级，`bae08e40`独立预审还明确赞同。冻结Marauder `e7a593d1`显示Concussive是自带Assault Reaction/1CP/costS=0，Builder菜单`0b46d7cb`只有Kinetic Foam、Laser Targeting Systems和Veteran of Tarsonis。原生`6fc93299`正确拒绝未知购买项。实际模型后续`ed7a8f6d`及`0e9a458e`已识别设计前提错误；不能把此前6命中当成完整对照结果。
- 新设计预审复用从Native Builder提取的同一购买身份解析器，核对不可变Builder菜单中的本方所选升级。两处解析不再各写一套；不自动选择另一个能力、修改军表或推定原生能力时机。名字/ID可定位仍不等于完整预算/资格/策略通过，`alternativeLegalityChecked:false`保留。新participantContractVersion=2，旧误放行可一次送回作者，已排队错误study仍受同一门保护。
- A `6c81eb41`其实明确说blocked、保留所有未知，却用不存在的`/receipt/queryReceipt/resultStatus`引用失败状态，另把`/queryReuse/newObservation`作为nativeFacts，五次后重复停止。新共享导航明确发布原件真实诊断地址，要求错误/unknown/复用状态用evidenceNumbers和answer/conditions引用，不能当计算结果。正常5条精确观察仍保留；不改旧回复、不自动删引用。仅对已证旧反馈缺口发一次新作者纠正，已收到新导航的请求不能续授。

新定点脚本`scripts/verify-slice272-design-diagnostics-c12.mjs`：`9emxWS`真实两项RED→`puBSxQ`唯一GREEN。B覆盖真实v4拒绝、冻结Native拒绝相同、真实可购买备选可寻址、父设计调度和不重复恢复；A覆盖实际三错误反馈、5条合法事实保留、注入作者修正后的blocked返回、伪造零暴露仍拒绝和新反馈不续授。0Provider、0Native游戏动作、0生产断点写；测试读取冻结数据，不更新来源，原件未改。旧GREEN未重跑。

真实待办：A仍需设计/方法角色修复布局和暴露查询；B需自行重定义为能力使用/不使用或其他真实取舍，再完成控制条件测量、来源审核、作者采纳与发布。工程11/12，正式0/6，新局0/12，T27 5/6/T23 33/36、余4Slice。测试不是C12验收。

`harnessLoopUsed=true; targetGames=starcraft; promptPackRoutes=设计预审→方法→诊断返回→作者; harnessToolsCalled=冻结Builder解析与本地原件; uiTraceEvidence=本轮无; agentDecisionEvidence=910ad9e6/bae08e40/ed7a8f6d/0e9a458e/6c81eb41; memoryTraceEvidence=未晋级; trainingTraceCandidates=0; rollbackOrDemotionRules=错误购买获准或失败被当计算即停查; userVisibleChecks=尚无最终Plan。`

## P1/P3/P5：范围归属与错误预审（2026-10-26 06:26）

前轮已停止：A68254 06:12:33、B68261 06:13:09，均exit0。A r1/event1480是ROSTER_WORKFLOW_ROLE_NO_PROGRESS/unchanged_compiler_rejection，不是网络；B r1/event1504已进入v3 study的读取后待选择，错误预审不能当准出。

### A：不可编辑的总声明被交给步骤纠错

实验问题：假设Marauder在(27,18)、Kerrigan在(27,6)，查询底盘最近距离是否在12寸内。它不证明进场、对方部署预测、支付或整场得分。原声明experimentScope.participantConfigurations的Kerrigan两个配置选择均null；冻结来源4941a0b5明确small。付费回复710d9b18确实把scene参数改为small，但步骤编辑合同保留总声明，所以仍被同一合法性检查拒绝。

修复：用同一个纯配置验证器确认错误确实在总声明，立即返回新的work_order_scope_return控制类型，经父批次交给策略/实验作者。步骤内错误、未知dispatch和不对应诊断不走此路。原付费回复可经现有一次重验被正常编译为失败工作单，再零模型交回；不修改原声明/回复、不自动选择small、不自动执行场景。涉及order-failure、read-role、experiment-owner、strategy-owner-context、workspace-run与product-journey的同一交接。

验收：`scripts/verify-slice272-scope-owner-c12.mjs`，F2Tnez真实RED→4SGcRZ唯一GREEN。覆盖实际执行器、保留原工作单、零模型控制返回和父fan-in；0Provider/Native/生产写。原件逐字节未改。尚需真实作者消费和后续测量。

### B：模型预审误称敌方配置一致

真实设计59b54890：问题保留12普通Zergling/Speed4/8，typed两臂却为small Raptor；冻结fcae6cc8为large Raptor、18模型。7aad55d1预审读了冻结材料仍说一致。旧gate只确认审核和引用，并未确定性比较双方选择。这不是缺工具或网络不可用，旧局部Impact不能回答不一致的原题。

修复：新增comparison-participant-preflight，复用执行端checkRosterParticipantConfigurationV1；当前臂核对真实选择，备选只允许明确本方反事实，冻结敌方不变。调用入口和已排队的advance都使用该检查；不改旧结果，只停止错误实验树继续执行。差异交原设计作者，一次修复旧错误放行；新contract版本下不得无限续授。必须重写不一致的实验问题/条件，再独立语义预审；字段匹配本身不验证12模型/速度等散文，更不证明备选合法或策略更优。

验收：`scripts/verify-slice272-participant-preflight-c12.mjs`，hNadWb实际错误放行RED；YpgmNT通过错配拒绝但发现新备选投影保留null、和Native省略字段不等价；复用同一schema归一化后QXYh8p唯一GREEN。覆盖双臂真实差异、允许本方备选、缺源/过期拒绝、旧study阻止、一次重设计及不重复授权；0Provider/Native/生产写。不是复跑A或其他旧门禁。

06:26:37同原新Run通过产品HTTP客户端续接：A fixed PID78090、B editable PID78097。军表/Plan仍r1，A固定2000分/9单位，B870分/5单位，正式0/6、新局0/12；工程11/12余C12、T27 5/6/T23 33/36、相关余4Slice。下一核真实控制返回与新设计，不得凭门禁/启动声称已完成。旧B r23/event12227、旧A和对局保持暂停，无代理/安装/删除/提交。

## P2/P5：纯读取标签和重复Host引用（2026-10-26 06:11）

A真实1451执行保存回复冷恢复，后处理返回needs_local_correction而非崩溃。之后两份付费回复仍标patch；最后7240017d已明确读取104的/unitCandidates，但stepEdits=null，旧mapper仍拒绝至1462。B设计v3实际905637e4/790c9265复制原proposal的Host派生evidenceRefs，schema拒绝后相同内容于1442触发no-progress；未执行错误比较，A65457/B65464于06:07:52/34终态。

修复不替模型决定策略：纯查询只有明确非空reads/catalogue、无修改/结论、原schema允许读取时才按相同查询执行；空patch、关闭读取窗口不放行。工作单提示currentRejection现在优先取本次局部错误，原方法拒绝另保留，避免只强调较早Kerrigan规模错误而不解释本次空命令。B的evidenceRefs仅在与数字引用映射到真实目录的id/artifactRef逐项精确相等时作带记录的非执行注释；冲突/未匹配/未知非空字段仍报错，原numeric citations、实验文字/参与者和读取资格不变，不能以此批准它仍错配的单位前提。

scripts/verify-slice272-wire-return-c12.mjs：h6WnHs有效RED→fIL0BM唯一GREEN，0Provider/Native/生产写，真实原件不改；两保存回复通过既有一次重验入口继续，不重新计费拿同一答案，旧错误/次数保留。06:11:12同原新Run同版恢复A68254/B68261，实际读取、设计预审/条件修订/比较/最终Plan待。此前已过两门不重复执行。工程11/12余C12、正式0/6、新局0/12、相关余4Slice，旧B r23/event12227/旧A/对局暂停，无代理/安装/删除/提交。

## P2/P5：真实交接通过，A的拒绝输出处理修复（2026-10-26 06:06）

B62092已经真实创建purpose:v3，调用2次读取设计来源，停在event1432/needs_model_choice；上一修复不是只有测试通过。设计尚未提交，不把查询当比较完成。A62085在event1450遇到实际2a8c3fa6回复：action=patch、stepEdits=null、reads=[]，公开理由声称需要查Kerrigan规模但没有提交读取。解码器正确返回work_order_edit_requires_patch_only/output=null；read-role的compilerLoop却无schema成功条件而访问output.reads，崩溃为unknown。不是Provider未返回，也不应由Host补读取或修改。

scripts/verify-slice272-rejected-command-return-c12.mjs用原input/付费request/reply在真实执行器内重放，build/slice272-rejected-command-return-c12-XuvOaO有效RED精确定位null.reads；ErMCbp唯一GREEN验证返回needs_local_correction、保留原错误与必要未知、不发Provider/Native。源修复使编译循环检测只处理合法执行输出；同产品冷恢复还必须核对原dispatch/input/role/scope/完整回执、无pending/无重复恢复，才重验已保存回复。原failureHistory、calls、读取及计数不清零，原生产断点不由测试修改。未来异常输出走正常纠错；这份旧已保存异常只恢复本地后处理，不购买重复回复。

A62085于06:02:53退出0；B62092排空于06:03:19退出0。06:06:37同新Run同版恢复A65457/B65464，实际自动纠错与设计v3后继仍待。0新增旧门重跑、0代理/安装/删除/提交。工程11/12余C12、正式0/6、新局0/12、相关余4Slice不变；旧B r23/event12227/旧A/对局保持暂停。

## P1/P2/P5：已接受重设计的Plan身份交接（2026-10-26 06:01）

实际B1369复用原付费回复重验，1374保存e3f5bfce、1376保存11fcc716；没有再付费购买同一选择。操作为retain＋comparisonDesignRequest，仍保留4必要事实和2作者选择。错误后继却是product:after-teach:r1:subject-v1，至event1405只读证据。定位：createRosterExperimentOwnerContinuationV1战略分支沿用无Plan的事实scope，resolveRosterComparisonDesignRequestV1要求五项binding，静默跳过请求。双方已排空，A56284/B56292分别05:54:38/34退出0。

新战略frontier现在绑定与其wholeDraft一致的当前完整scope；事实调查分支仍保持自身依赖。旧已保存作者不回填字段，而由消费者核对原付费请求的workId、wholeDraft.revision/planHash与当时assignment.scope.plan，必须仍等于当前版本；缺证据或显式矛盾仍拒绝。这与既有closure从实际交付草案验证身份的原则一致，不撤销Plan过期检查。

定点脚本scripts/verify-slice272-redesign-binding-c12.mjs：build/slice272-redesign-binding-c12-vROmsU实际RED→...-yztuLu唯一GREEN。验证真实付费选择、原生产者、新旧身份、Plan/军表/地图/版本变化、缺失/错主请求、在途/重复后继和实际product comparison scheduler派发v3；0Provider/Native/生产写，原workflow/请求不变。没有重跑任何旧GREEN。06:01:34同原新Run恢复A62085/B62092，真实产品是否完成新设计仍待，不把定点测试当正式Plan或策略优越。

实验内容仍须纠正：原题12普通Zergling，实际旧Native18Raptor，最新作者建议仍写Raptor small；独立设计/预审必须使用双方真实配置。旧6命中/6伤害/待选3伤亡是指定骰序的条件观察，不是原题基线或期望值。另一方案和反应时点尚未完成证明，不批准换装。

harnessLoopUsed=true；targetGames=starcraft；promptPackRoutes=事实owner→战略owner→比较design；harnessToolsCalled=保存原件读取与定点调度门；uiTraceEvidence=本轮无新增；agentDecisionEvidence=9da8dbf1/e3f5bfce/11fcc716；memoryTraceEvidence=未晋级；trainingTraceCandidates=0；rollbackOrDemotionRules=过期请求被准入或新设计未实际接到则停查；userVisibleChecks=最终Plan仍未生成。工程11/12余C12、正式0/6、新局0/12、T27 5/6/T23 33/36余4Slice。旧B r23/event12227/旧A/对局暂停。

## 真实新命令消费与冗余空字段（2026-10-26 05:52）

B最新请求98fd1e97确实使用v5/合同1.1.0；9da8dbf1明确选operation.kind=redesign，说明先重设计、原Plan修订暂不执行。因多写顶层strategicChanges=[]被comparison_control_schema拒绝，event1368停，52769于05:48:13退出0。新增117728units（116220输入/1508输出），11.760秒，费用仍由原账累计。这证明主操作分流有效，但不能称正式通过。

旧comparison_redesign_contract及其反馈仍使用旧全decision字段指令；新v5准备器现把这些转成对应操作说明，不改变下游语义。对已保存回复，只允许已知字段的null/[]与显式标签操作产生的同一无编辑字段精确一致时做带来源投影；任何非空、未知或冲突字段仍拒绝。ryE5VU真实RED→45yIPY唯一GREEN，原公开理由/重设计请求/问题账/原始回复均保留；产品走已有saved-reply重验，0Provider/Native/原生产写，不追加同模型选择、不放行事实或Plan。前两门不重跑。

A52762已排空于05:49:13，event1409。其作者明确几何路线不是敌方威胁证明，新增单一有界Kerrigan12寸条件场景查询，不演整局。公开文字仍用“必然落入”表述；实际proofContract仅conditional_witness，后续审核必须防止把单场景推广成所有部署，当前不作有效策略证明。另B恢复事件的公共reason沿用旧“source reviewer”文案，与本次repairKind不符，记录为Medium可观测性问题，不阻断主线。

## 独立操作与原生观察来源（2026-10-26 05:46）

05:46:46同原新Run通过v645薄产品客户端续接：A52762/B52769；两句柄存活，B1362实际记录resume_role_correction，由needs_repair转ready，原3次调用/费用仍保留。此时仅证明恢复入口已生效，不能声称新作者选择已通过。

### 实际停止与修复边界

B r1/event1361三次公开回复（98c7f5ad、8f882dc6、d8804de1）同时提交Plan修订和comparisonDesignRequest，均被拒。最后ec90758b请求已有明确反馈，但错误分流漏接，仍走v3通用作者接口。B40603于05:29:29退出0；A40596排空至r1/event1383，05:30:02退出0，02b6e7d只是读取完成，不是Plan提交。不是网络停止或写表通过。

P1/P2/P5复用既有比较控制模块，v5一次一个标签操作：调查、重设计、申请结束、策略修改、具体阻塞。作者决定先后；原未执行提议留在原件/投影状态，不Host删改、采用或自动排后继。旧v3/v4原件仍按原合同解析。仅这个已证旧失败可追加一次新作者请求；不清账/计数、不重演Native。

### 定点单步证据

- `build/slice272-design-operation-c12-8eKX3m`：实际回复经产品投影仍落v3，真实RED。
- `...-PGFBV5`：修后发现本地schema只支持nullable，不支持唯一kind标签的对象联合。新增窄支持：封闭对象、唯一标签，拒绝重叠/任意联合；旧nullable语义不变。
- `...-JLnGPv`：新增revision包装使原Plan超过嵌套上限；移除多余包装，没有放宽深度。按既有“明确修复可追加一次”授权，`...-YXW8RD`唯一GREEN。
- GREEN证明两操作分别映射、混用/空选择/重复问题拒绝、正常读取保留、旧提议不丢、同新合同不续授恢复/在途不重复。不是实际策略改进证明。

另查出比较来源仅纳入threat_exchange/probability，忽略B引用的原生IMPACT。新增脚本首次用了工具包装hash而非发布hash，夹具失败未触产品；改用实际283/7747afd5后，`build/slice272-native-observation-origin-c12-wFuRN5`有效RED。来源通道补入native_action的原生actor/事件/条件骰范围、原题及双方声明情况；`...-wO8MRa`唯一GREEN，漏评该来源不能批准army_baseline。旧声明缺失是未验证，既不证明匹配，也不把真实原生结果判假；原件不改。

两门0Provider、0Native、0生产断点写；旧GREEN均未跑。仍待实际作者重设计、原生配置/反应时点预审、同条件两方案测量和策略选择。工程11/12、正式0/6、新局0/12不变。

`harnessLoopUsed=true; targetGames=starcraft; promptPackRoutes=strategy_decision→comparison_design→preflight; harnessToolsCalled=仅本地定点验证; uiTraceEvidence=无新增; agentDecisionEvidence=上述保存公开回复; memoryTraceEvidence=未晋级; trainingTraceCandidates=0; rollbackOrDemotionRules=混合操作或错配来源获准即停止; userVisibleChecks=最终产物尚未生成。`

## 真实子返回与父批次修复（2026-10-26 05:26）

B真实续接先出现finish同时带reads的格式错误，模型自行纠正；新结果`571e1637…`的订单被原题缺双方声明拦下，没有执行备选Native场景。`52cf3b4d…`实际为`work_order_design_return/strategy_required`，对应子任务calls=0，原请求/原题保留。这证明产品真实消费了新控制合同，不只是注入测试。

不过下一步仍误派了`method:d67890b2…`：父`returnInvestigation`只识别能力/授权/来源三类控制，遗漏新design类型，按普通未完批次继续方法查询。发现后排空两组，A37162/B37169分别05:24:26/22退出0。已统一由`projectRosterExperimentControlReturnsV1`汇总真实子返回，design返回直接选择战略作者并附原诊断，不再靠方法角色猜该退给谁。原已派/已付费方法保留，不手改历史。

`build/slice272-design-owner-c12-CfpfdN`有效RED证明实际父构造器错误返回experiment_planner；修后`...-HhM9GO`唯一GREEN改为strategy_decision并保留原child引用/无事实批准，0Provider/Native/生产写。此前`Mad9R3`只断言导出存在，信号不足，不计有效复现。此前三门均未重跑。

A`39b44395…`已实际交回marker1/5几何路线见证（约10/13.75寸、round_32mm），明确不是首回合到达、未来控点/VP或敌方暴露证明；来源审核的一次自引错误经原流程纠正，最终整体准出仍未完成。05:26:29同新Run同版恢复A40596/B40603，继续观察真实作者是否重设计并完成原比较。正式Plan0/6、新局0/12、工程11/12、相关余4Slice。

## P1/P3/P5：双方配置、设计所有权和自动返回（2026-10-26 05:20）

### 实际缺陷与修改

原B purpose154明确12普通Zergling；实际Native菜单为18Raptor，但旧检查只核对本方Marine/Marauder。原件与实际六命中/六伤害的条件观察全部保留，不能回填为原比较成立。

1. `roster-participant-configuration-v1.mjs`与产品实验室共用只读双方来源：本方所选candidate、冻结敌方recipe及真实Native快照。所选规模/升级和存活/上场模型数分开；未知单位、漏敌方配置和规模/种类失配明确拒绝。`matched`仅说明选项相符，不冒充几何、时机、比较策略全通过。
2. `roster-comparison-purpose-v1.mjs`要求新设计作者明确`participantConfigurationsByArm.current/alternative`。原题→方法→Native前检查同一声明；局部方法不能改写原作者选择。旧题仍原样可读，但缺声明不能继续新测量，也不会从当前场景自动补齐。冻结双方来源同时进入现有资料目录和角色输入，非手工注入战术偏好。
3. `roster-workflow-order-failure-v1.mjs`、工具返回和战略owner上下文共用`work_order_design_return`。缺设计条件是责任交接，不是参数错误、缺Rules能力或测量成功；保留原请求/诊断/次数，交回战略作者通过既有`comparisonDesignRequest`明确重设计。该控制返回不调用Provider/Native。
4. 定点发现工具反馈投影只接受`correctable=true`，会把上述不可由参数修复的返回丢成null。共享`projectRosterWorkflowToolRepairV1`现在保留准确设计控制合同；未放宽其它错误或复用旧测量。

### 定点证据（每条唯一GREEN，旧通过门未重跑）

| 缺陷 | RED | GREEN | 证明边界 |
|---|---|---|---|
| 漏敌方配置 | `build/slice272-both-side-participants-c12-l1Tbpt` | `build/slice272-both-side-participants-c12-TY2juQ` | 真实停点的敌方漏项/错误规模、种类、未知ID拒绝；伤亡不把large改small；两军源与丰富升级ID保留 |
| 原题未绑定双方选择 | `build/slice272-purpose-participants-c12-Bgj45e` | `build/slice272-purpose-participants-c12-KYDjbN` | 新旧题区分、两臂独立选择、方法漂移拒绝、原请求/计数/证据保留、确定性返回及幂等 |
| 工具投影丢掉设计返回 | `build/slice272-design-return-transport-c12-gEB76J` | `build/slice272-design-return-transport-c12-MUkddK` | 实际旧binding→执行前拒绝→产品反馈投影→owner返回；不进入参数重试 |

三个证明均0Provider/0Native/0生产断点写；明确注入条件不是新的真实测量或模型选择。该合同不从散文猜全部条件：模型数/时机/几何/骰子前提仍须和实际观察逐项核对，`sceneAssumptionsChecked=false`。Concussive时机及另一臂尚未测量，当前不宣称策略优越或生成成功。

05:20:48（Asia/Shanghai）确认旧进程已终态后，同原新目录用现有HTTP产品薄入口`--resume`恢复A37162/B37169；不新建房间、不复制Plan、不清旧计数/费用、不重演成功动作。下一观察真实作者能否接到并处理设计缺口。此时正式Plan0/6、新局0/12，工程11/12余C12；T27 5/6/T23 33/36，相关余4Slice。

`harnessLoopUsed=true`；targetGames=StarCraft TMG；promptPackRoutes=experiment_planner/local_teach/strategy_decision；工具接口为同产品Native实验与来源目录；本轮无UI验收、无训练候选或Skill晋级。角色公开选择、实际模型/工具原件仍保存于同Run；若真实交接仍失败则在操作边界停止修源，不增加循环或改写结论。

## 当前停点与新确认的比较条件缺口（2026-10-26 04:55）

**两组已在操作边界安全排空，不能按下文“仍存活”恢复。** A17983于04:55:45退出0，r1/event1262；B17991于04:55:41退出0，r1/event1256。最新结果各为`4c64d1e…`/`38e1b1aa…`（evidence_reads_pending_recheck），付费回复和待读资格均保留。不是Provider断网，不清计数，不重打成功冲锋。旧B r23/event12227/旧A/对局仍暂停。

原B实验问题见evidence154/`58f9ec37…`：12模型普通Zergling、Speed4/8、无Metabolic Boost、8寸底盘边距、开阔地无Creep/掩体，比较现有Laser Targeting Systems与等价20矿Concussive Shells，在相同骰假设下是否改变冲锋到达/IMPACT。后者反应时间也要由规则确认，不是设计文字即事实。

实际`c7177603…`当前菜单的availableUnits显示`player2-raptor` **18模型**；`a1c1dd28…`的实验描述仍写`player2-raptor small (Speed5)`，comparisonBinding却继续指向原154问题。没有在该绑定中修订原实验问题。这个条件不一致尚不能用作原问题答案，局部Native结算成功不等于原比较成立。

工程源已定位：`roster-participant-configuration-v1.mjs`32–39行明确只声明OWN-army配置；86–111行仅用本方candidateInput过滤participantUnitIds并检查，敌方不在actualById即不进入requiredIds。`roster-workflow-laboratory-v1.mjs`1277–1278也只传本方candidateInput。此次回执的matched因此只覆盖Marine/Marauder，不覆盖Raptor种类/规模，也不证明实际模型数。不能把matched误当全部参试条件一致。

下一最小项：以此真实差异复现一次，明确区分完整双方所选配置与场景存活/上场模型数；从同源冻结双方军表及真实场景读取，对照方法与原问题中的显式参试声明。不能由Host从散文猜配置、替换敌方或自动改成actual使其通过；若原冻结对手无法构造原声明，交实验作者明确修订问题/比较两臂或报告能力缺口。修后再由原流程处理，不手改历史回执。此项尚未实现/测试，三处前述交接修复已真实过，但C12未过。

另记Medium效率项：A旧地图事实在目录中available/current/unread而新角色重新查询，非数据丢失。需观察统一复用，不用此项掩盖上述High条件缺口。工程11/12、正式Plan0/6、新局0/12、T27 5/6/T23 33/36余4Slice不变。

## P3/P5 骰子结果合同来源修复（2026-10-26 04:49）

### 修后真实消费

B event1099 `9ec67cb5…`由模型自行把原骰值移入正确结构，不新增读取、不改父状态/域/六模型分配；event1103 `a1c1dd28…`真实Native `resolve_impact`为`resultStatus=ok`，前态`09322712…`→后态`d429e74d…`。明确条件骰下6命中、6伤害、待防守方选择3个伤亡模型；此时尚非已完成移除。原件`conditionalOnOutcome=true/outcomeProbability=null/trainingTruth=false`，不得晋级为期望伤亡、概率优势或真实战史。event1169 `a3efecb7…`实际把该观察交回并声明Arm B未测；原句错误路径由模型自行改成`/receipt/nativeEvents/0/stages/...`，截至1179来源审核读取中。不是只通过单测。

A截至event1180回到Teach后地图/路线调查。发现after-teach角色仍可读取旧map_summary/map_deployment（目录明确available/current/unread），但选择重新查询，而不是原事实丢失；新查询一度误加mapRef，现已自动纠正。重复查询效率项记录，不凭此改事实/放宽验收。两组仍r1未准出，A17983/B17991最新观察均存活；后续须查实际状态，旧PID不作依据。

B已实际消费上节当前菜单：`a2aabe2b…`自主选择正确`resolve_impact`及六个模型各1枚分配，成功越过旧domain错误；不是重打冲锋。后续`32b9e0b1…`缺骰结果反馈只给chance描述，没有说明产品嵌套和真实数组格式。模型`957e1bbf…`把`outcome`放到外层、把chance描述及rolls对象当作chanceReveals；实际`36ff2930…`因此在执行前拒绝并停止于r1/event1094。模型选择的6命中骰全6、6护甲骰全1只是条件极端样例，不能解释为期望伤亡或统计优势。

来源修复：`pregame-scene-laboratory-v1.mjs`统一公开`outcomeInputContract`（数组整数或`{faces,outcome}`），新缺失/错误反馈与保存失败的投影同源；产品`roster-workflow-laboratory-v1.mjs`统一说明`/action/outcome`或`/selection/outcome`，禁止根级outcome或描述符冒充骰结果。`roster-workflow-tool-return-v1.mjs`只为旧合同的这个明确失败追加一次`native_chance_envelope_v2`纠错，保留原generation/失败/费用，新合同不继续追加。没有自动移动字段、选择骰值或修改原回复。

实际原件定点门：`build/slice272-chance-envelope-contract-c12-p9ly44` RED → `build/slice272-chance-envelope-contract-c12-C6Xazh`唯一GREEN。证明新旧反馈同源、一次性恢复幂等、保留原失败、旧错误描述符仍拒绝、测试中显式重排原模型已选骰数组可解析；0模型/Native/生产断点写。旧GREEN没有重跑。

A12720安全排空至r1/event1077，B12727已自动退出。04:49:06用同原新Run及同版产品续接A17983/B17991；实际骰结算和两臂比较尚待，不能把定点门当成策略验收。A仍需完整敌方场景和比较结果。旧B r23/event12227/旧A/对局继续暂停。工程11/12余C12、正式Plan0/6、新局0/12、T27 5/6/T23 33/36，余4Slice；无代理/安装/删除/提交。

## P2/P3/P5 当前菜单交付与未消费选择恢复（2026-10-26 04:40）

### 实际原因与范围

B event1020/1021把inspect和预先手写的`resolve_charge`同时派发；1022动作因无domainId拒绝，1023正确inspect已保存。1025纠错任务先创建，1026/1027才发布当前菜单，导致其直接输入缺少同批前置事实。模型读取旧206菜单，而当前265的实际菜单为`resolve_impact`（6颗骰、allocations必填），不是工具缺失。第二次修复改读准确父状态，但1073在汇总前把相同inspect判为无进展，阻断尚未执行的repair-choice。

原件：初次失败`0367dafb…`，错误旧菜单修复`17143715…`，二次失败`146e9e61…`，改读正确状态`28d7576a…`，当前inspect `c7177603…`与重复inspect `1d4a9c33…`内容相同。已保存真实成功仍仅至冲锋成功/6IMPACT触发，不能当伤害测量或两臂比较结果。

### 共用产品修改与一次验证

1. **先发布事实，后构建消费者。** 完成工具原件/视图共用幂等发布函数，移动到纠错任务之前；resolution结算后的新增事实亦由同函数发布，不重执行Native。
2. **当前父状态菜单直接交付。** 共用`projectRosterNativeChoiceSourcesV1`支持输入纠错及其后续选择：依据实际pending请求的state/context/seat，查找已完成、已登记且逐值一致的inspect菜单，直接交原菜单和并列参数合同。不同状态/席位、在途、旧绑定、未登记或冲突菜单不混用；不按标题/时间挑，不替模型选动作。
3. **区分未消费前置与真正空转。** 相同inspect只在存在同父状态、尚未调用且确实依赖该汇总的Native选择时可继续；原修复角色已经读过/直接收到该菜单则仍停止。旧1073仅在同产品构造器核验该证据后恢复未调用的汇总，保留原failure、calls、reads、停止和费用记录。没有清计数、改模型原文或重复掷骰。

| 对应具体缺陷 | RED | 唯一GREEN | 证明边界 |
|---|---|---|---|
| 真实纠错输入漏当前菜单 | `build/slice272-current-native-menu-c12-GXe4Ge` | `build/slice272-current-native-menu-c12-QhimeQ` | 实际角色装配器、发布顺序、幂等及错误状态/席位/过期/在途拒绝；原断点不写 |
| 已排队未执行选择被重复读取拦截 | `build/slice272-pending-inspection-choice-c12-EMvlFL` | `build/slice272-pending-inspection-choice-c12-AvnvTL` | 实际1073冷恢复、已消费/无后继/错误父状态仍拦、历史和费用不重置；0模型/Native |

两门均各一次GREEN，旧通过门没有重跑。以上不是最终策略验收；“同时手写依赖未知结果的动作”仍会被规则拒绝，不能由Host自动猜动作。当前修复确保真实当前材料送到纠错选择角色。

A96065在当前操作边界安全排空至r1/event1018；B96072原已退出于1073。04:40:57同原新Run启动A12720/B12727，同版代码。B已实际出现event1074 `unconsumed_native_menu_prerequisite`恢复，后续伤害结算/策略比较待观察；A敌方场景补充仍在进行。原旧B r23/event12227、旧A和对局保持暂停。

工程11/12余C12、正式Plan0/6、新局0/12、T27 5/6/T23 33/36，相关余4Slice。无新代理/安装/数据更新/删除/提交。harnessLoopUsed=true；涉及experiment_planner/fact_summary共用来源与调度；证据为真实请求/工具回执，不是UI验收；场景仍trainingTruth=false、无真实战史或Skill晋级。

## P1/P3/P5 两处控制交接修复（2026-10-26 04:16）

本轮不重开旧调查，针对上节新A/B的实际停止修复共享产品调度：

1. **B逻辑批次成员不因纠错而消失。** `roster-experiment-progress-v1.mjs`保留resolvedBy操作的原批次归属。只有完整批次确实仅为重复inspect才拦截。旧误停由同一调度器检查每条保存的resolution、有效实际结果和当前绑定后恢复到ready；仅适用尚未调用Provider的该类检查错误，不恢复模型失败、不清次数/原账。真实B断点 `ZpP347` RED → `tIoeRr`唯一GREEN：同产品内存副本冷恢复与幂等、真正重复读取仍停、缺失/在途/过期/循环链拒绝；原生产文件未写，0Provider/Native。
2. **A空选择由工具交回，不要求模型编写空列表证明。** 共同choice投影读取已登记原件与确切父状态；静态求解0候选时，产品用显式 `tool_branch_return_not_native_success` 返回原实验方法。原错误回复/失败不改，未知不删除、不宣称无解、不替模型选新锚点。通用原分支返回继续支持模型主动返回；父方法仍接收完整原参数与已完成工具事实。真实A断点 `ABYzO7` RED → `WI5gBu`唯一GREEN：原失败子任务退休并保留错误、来源恢复可读、重复返回幂等，非空/未知/过期/父状态错误/未登记/在途均拒绝自动返回。0Provider/Native/原生产写。两条已通过门均未重跑。

这只修“结果如何交回”，**A的坐标方向、敌方暴露场景、静态几何与回合到达的设计缺陷仍需方法作者真实改正并验证**。不能用上述两门声称实验或Plan已通过。

04:16:57同原新Run启动A fixed PID96065、B editable PID96072；其后已真实消费新代码，不是仍初始化：

| 实际步骤 | 输入与结果 | 已证明／未证明 |
|---|---|---|
| A event428/429 | 工具返回两组零候选实验；原失效模型回复完整保留，0旧工具重演 | 证明空选择可自动交回；未证明策略 |
| A 两份来源汇总 | `c10f89bf…`、`74578063…`；明确顶部本方部署区、静态不等于到达、暴露未测 | 原地图事实实际传到下一方法作者 |
| A 新方法 `ee718354…` | 模型自行把低承诺区域改至player1顶边、扩大有界区域与搜索；不是手改输出 | 坐标方向已改；敌方暴露参与者及首回合可达性仍待 |
| A 两臂实际求解 | 前压291次得6候选，低承诺371次得6候选，均未耗尽512上限；结果 `0cb73a14…`、`04eef7c2…` | 原“0候选”已越过；仅静态完整摆放，非实际进场/收益 |
| A 选择与场景 | 两臂formation_scene均真实resultStatus=ok；低承诺控点/关系查询已返回；前压后继继续 | 不以静态成功冒充所需威胁比较已回答 |
| B event845 | 同产品恢复已保存成功链，未重演动作 | 误判只重复读取的停点实际越过 |
| B 实际resolve_charge | 模型手写路径收到 `SELECTED_SPATIAL_PATH_POINT_INVALID:0` 后自动调用原生队形求解（4候选），再自主选取并真实执行；末端回执 `c1c05ebc…` | `charge_succeeded`，触发6枚IMPACT骰、阈值5；未结算伤害 |
| B 战略owner | 公开理由明确“基线只测到冲锋成功/IMPACT触发，伤害与Concussive Shells备选未测，不改表/Plan”，授权有限下一步结算，870/2000缺口仍保留 | 没把中间成功误当比较通过；Plan仍v1 |

两组继续同产品流程，旧B r23/event12227/旧A/对局不恢复。最后观察A至少event588、B至少event1011，均r1、未准出。正式0/6、新局0/12、工程11/12，相关余4Slice不变。原始完整脱敏prompt/公开回复、工具结果与费用仍在同Run artifacts/trace；上述同一Native回执经父子任务引用不算多次执行。

## 最新停点：2026-10-26 04:02 后只读诊断

同一新 Run 的 A PID85148 已于04:01:43退出，B PID85155已于04:02:08退出。A为r1/event427，B为r1/event844；两者未批准、未启动对局。下文74479/74486等PID均为历史，不能据此重复启动。原旧B r23/event12227及旧A/对局继续暂停。

### 本次已修与实效边界

- 共享回执地址：显示层的无损Native字段与原件地址共用解析器，来源导航提供确切嵌套字段。实际源定点门 `aAMmJE` RED → `L4qAXo`唯一GREEN；不存在的扁平字段、错误值、未读/过期来源仍拒绝。测试中显式选对地址不是模型已纠正。
- 已保存纠错反馈使用同一导航；旧导航v1的该停点只获一次局部纠错，不重置历史。`q21JKc` RED → `lWNZ0F`唯一GREEN。真实A新回复已有两条事实通过，但仍保留第三条错误地址，故仍停止，不能报整体已修复。
- Native随机结果输入统一校验：旧B的 `[{kind:"d6",value:4}]` 被同一输入解析器识别，保存的失败也进入已有输入纠错任务，而不是卡在无任务状态。`UPrkKe` RED → `e0vFj5`唯一GREEN。真实B自行改为 `[{faces:6,outcome:4}]`，未人工修改回复或选择骰值，Native已实际返回声明冲锋/掷骰回执。
- 上述三个定点门均0Provider/0Native执行/0原生产写，旧通过门未重跑；其后同代码产品续接才是上述真实效果证据。

### A：实验问题、取不到结果的原因

原问题是固定军表在同地图/对手假设下，比较第一回合前压争点与低承诺后方站位，对控制标记数量及Kerrigan 12寸/Creep 6寸暴露的影响。不是整场对局。

1. 方法在取回部署几何之前就同批写死坐标，实际没有绑定查询结果。本方player1从顶部进入（y30–36），所谓后方锚区却为y2–14、首选(8,8)。这是实际场景语义错误。
2. 原源为setup且单位未上桌，方法只创建己方静态几何；静态摆放不能证明第一回合到达，也未提供对方Kerrigan/Creep明确位置来测暴露。当前设计即使摆放成功，也不能直接证明所声称的回合收益。
3. 两臂联合摆放均搜索128次而0完整候选；低承诺124次碰撞miss，前压122次。九单位集中使用相同首选锚点，搜索覆盖有限；这是未找到见证，不是不可摆放或策略零收益。
4. 模型正确尝试返回blocked交父方法改设计，但第三条引用仍写成 `/formationOptionDirectory/searchOutcome/evaluationLimitReached`，实际需保留 `/search/` 层。新的两条有效事实已验证；该错误地址未被自动改写，A停在局部返回。

原目的artifact `9712184b67e12e39614264f331ee3881e9d74d3ede59a43c7dc72dbbeb184bdc`；原方法 `641c6d1942a42b363c719f9acb35a41c2fa787421730ec5c17c7a5ac37d51e8d`；最新公开回复 `a7ca5ba3375a93dea2491e723d404a39432ac121bfd864df80ff223152ea66cf`。均位于A新Run原artifacts中，未改原件。

### B：不是只有重复查询，防循环检查存在误判

问题是同一条件冲锋场景下，无Concussive Shells的基线与升级备选比较，观察实际冲锋/IMPACT结果。最新 `c044f7e4b876666b1af0459182fc73e6dc4cdf1df99536f677ce1ea659ce04c3` 已有真实Native `charge_declared_and_rolled`、骰4、最大距离9寸，生成新分支；仍不是接触/伤害已结算。

`projectRepeatedInspectionOnlyBatchV1`按直接experimentOwner筛成员并排除带resolvedByWorkId的原动作，但未把其纠错子任务的有效结果计回该批。于是只剩一条复用inspect，被判为`repeated_inspection_only_batch`，尽管summary输入已包含新动作回执。这是已定位的工程误拦截，不是模型重复实验，也不是网络失败。仅只读诊断，尚未修改此检查器或运行新验证。

下一修复应分别解决：A的可提交事实引用及场景设计/输入依赖；B按实际完成结果闭包判断是否有进展。不能靠加重试、扩大搜索或放行未知替代。保持工程11/12、C12未完成、正式Plan0/6、新局0/12；相关余4Slice。

## 已完成的前置

C01–C11限定工程门完成。最后C04：[有界单单位时序报告](ticket-27-slice-272-c04-single-unit-temporal-2026-10-25.md)，原冻结地形下真实Native在第二回合movement到达marker1，135.12秒/20转移/0错误。只证明所声明条件的到达路径，不证明最早、整军未来计分或模型战略优越。旧成功门未重跑。

## 本次运行身份

2026-10-26 03:19:50（Asia/Shanghai）启动两个新进程，均使用已有`run-slice272-product-generation-v645.mjs`薄客户端及Web/App同一产品路由。

| 组 | 输入与权限 | PID | 新输出目录 |
|---|---|---|---|
| A | 原指定固定军表，仅新生成/修改Plan | 59123 | `build/slice272-product-generation-v645-t3ajbN` |
| B | 从空表开始，军表与Plan联合生成/修订 | 59130 | `build/slice272-product-generation-v645-UqljZ4` |

启动时进程与目录存在，尚未生成`product-run.json`，不能先说初始化成功。旧B r23/event12227、旧A及所有对局仍暂停；没有传resume、没有复制旧Plan、没有清计数/旧账或下载数据。双方同地图standard-d6-1、54×36、2000分、Terran对Kerrigan Swarm，实际Native绑定需以新Run材料核对。

源码HEAD为`aa4e3aca149410bfe4eb378a10aa8ecfa7a21a13`，本批修复尚未提交。启动时1427份`packages/**/*.mjs`及`content/**/*.mjs`按相对路径排序、路径NUL+原字节+NUL的SHA256：`07cb0ebefa8778ac7d1c3d8e77349f2f9992fd42e1d30bcf63b45aeddb7f1fcd`。只是追溯元数据，非新校验门，不包含凭据或私人配置。

## 逐步验收要求

1. 读取真实新初态：A指定表/plan:null；B空表/plan:null；核对实际任务、地图和工具描述。
2. 按已保存事件逐步核对：战略作者→必要事实/可选比较→工具→局部Teach→综合决定→Builder/Plan提交→受影响复审。不会每次重演成功前缀。
3. 每次改表/Plan保留前后版本、公开理由、实际工具结果和问题结案；发现同题无进展循环立即停止，不加次数掩盖。
4. 最终输出中文可读军表/Plan及与旧版比较；只引用公开理由/脱敏prompt，不导出隐藏思维链。策略论证改善与实战胜率严格区分。
5. 不用中间unknown、格式通过、合法表或本报告替代最终产物。模型费用另记，未知收费保留，原有费用不重置。

## 当前整体口径

### 首批真实输出与两个停止点（修后同 Run 续接中）

不是一直初始化：A 已从固定9单位军表生成 Plan v1/r1；B 已从空表生成5单位临时军表及 Plan v1/r1，真实 Builder 为870/2000矿、115气、18模型/Supply6。B模型正文的“满2000”不实，产品按实际870派了预算补充，未批准成品；不能用其初稿冒充最终军表。之后B已进入比较设计与场景输入修复。

两原进程现已确认退出、产品均blocked，未启动对局：

| 组 | 真实停点 | 原请求／回复 | 确认原因 |
|---|---|---|---|
| A | r1/event242，局部Teach第2次请求 | `91db6954…`／`a6980bb5…` | 再索取117/131/132/135/63/5六份本次已交付正文；同请求仍带旧`notDelivered`清单。没有正文丢失或网络失败，但时态呈现含混。不能仅凭此断言模型唯一成因。 |
| B | r1/event590，scene-a订单纠错 | `7e2b8369…`／`6077b2a7…` | 编译器要求订单级comparisonBinding为prerequisite，模型公开理由也如此说明，但增量命令只准改steps，实际旧baseline保留。不是Native执行出错，场景未因此获准。 |

三个定点门均使用实际原件，0Provider/Native/原生产写，不重跑C04或其它通过门：

1. `slice272-current-read-delivery-c12-pzIhtV` RED → `FTJq7U`唯一GREEN。共享请求末端按实际exact正文重算当前交付，历史请求另列。七份原正文/编号/输出Schema不变；部分父对象、missing、null保留，重复已交付读取仍被阻止。
2. `slice272-delegated-binding-edit-c12-IRusCn` RED → `Ou0NNG`唯一GREEN。局部修复增加明确的`comparisonBindingEdit=inherit_delegated`命令；只能去掉失配的显式绑定，由既有同源编译器继承父操作身份，不改目的、参与者、坐标、工具参数或判定。用注入命令证明原拒绝变为prerequisite，非模型实际已采用或实验结果。无父身份／混合操作拒绝；带读取只存未确认草案。
3. `slice272-postfix-recovery-c12-J6Nq62` RED → `CqqfSH`唯一GREEN。现有产品恢复器仅对这两种已证旧合同缺陷给予一次新作者确认；新合同、无关停止、在途调用不授予。保留原失败/调用/账和必要未知，不自动通过或重演Native。

2026-10-26启动同目录产品续接：A PID70258，B PID70265；这不是旧B r23/event12227，也没有新建房间、复制旧Plan或手填模型输出。两组同版代码，实际恢复及最终收敛仍须观察新请求/结果，不能据进程启动或三个门通过签C12。

本次改动位于共同角色请求组装、订单增量编辑、定点恢复分类及产品恢复原因说明；没有修改规则真值或策略Skill。Harness路由为local_teach/experiment_planner；UI未测试、条件经验不晋级训练真值。若新合同仍重复，则保留停止，不续买同类重试。

### 同Run真实消费与Native选择入口修正

A第3次回复`1c325e38…`不再重复读，提出第一回合前压／观察Omega Worm与Creep后定向抢点的比较；第4次`729adedb…`为既有来源交付确认，随后work=evidence_ready并进入purpose/design及两组位置求解。不是Plan升级已完成。

B第2次回复`aecd2f94…`明确选择`comparisonBindingEdit=inherit_delegated`、steps不变；`290eca7f…`为实际完成的修后scene。原scene的行动方为player1，Zerg只在目标栏，后续角色正确返回未执行而非虚构冲锋。战略owner随后自主改为player2行动，取得player2-raptor真实charge域，未人工改坐标/模型回复。

B继而event707停止：Host新Native选择模板把单步命名为`selected-native-action`，却复制父订单`observationStepIds=[arm-a-charge]`。真实选择`6d701c98…`无需模型重新决定。A已在当前操作后安全退出，未取消/重发在途调用。

`slice272-native-choice-identity-c12-bBY8aw`真实RED→`08Uh7a`唯一GREEN：两个模板生产者及旧选择解码共用`projectRosterDelegatedNativeChoiceScopeV1`，仅逐字段原样复制的父比较身份转交既有委托编译器，按实际本地步骤映射；不同arm/metric/stage仍拒绝。原付费source/index/parameters逐值不变，原件不改、Native未重演。产品仅按该replyRef重验一次，不新买选择或批准端点。

确认70258/70265退出后，最新同版续接A PID74479、B PID74486，目录/工作流身份不变，最终效果待查新事件。此前观察累计A17调用613170units、B43调用2649786units；后续费用继续追加，这不是最终总账，未凭空估价。尚无正式Plan。

限定工程11/12、C12进行中；正式Plan0/6，新局0/12；T27 5/6、T23 33/36，相关剩S272/S248/S249/S250共4片。

Harness：harnessLoopUsed=true；targetGames=[starcraft-tmg]；工具和角色实际调用以各新Run的trace为准；当前uiTraceEvidence=[]，尚未由浏览器验收；memoryTraceEvidence=新隔离产品存储；trainingTraceCandidates=[]。技能要求落实为同产品路由、同规则工具、条件实验不写真实战史/不自动升级Skill。
# C12追加：显式场景依赖与选定候选父态（2026-10-26）

- P1/P3/P5实际失败：A `048d4438…`声明求前压全军静态位置→应用→控点；`b406f37c…`162次评估得到6候选，但`7a4b8704…`应用缺父态；`672ae514…`查询无stateRef/依赖，实际setup/0上桌模型、复用`306c26d4…`，不是摆放后控点。静态候选不证明第1轮到达或实得分。
- 最小源修复：编译器对前序建场/改候选后的状态消费者要求显式状态（或明确根态），两个生产编译调用者透传跨订单操作类型；不自动绑定最近场景。已明确选中的编队可从其保存回执传递唯一共同父态；保留原参数、选项及来源，显式父态不被覆盖，多个父态拒绝。已有已执行订单/回执不重写。
- 具体门：`verify-slice272-scene-dependency-c12.mjs`，pMq41v父态真实RED；编译夹具起初使用未投影inputRef，改用原实际Provider请求后vDjSqQ有效RED；scpNs1唯一GREEN。含原方法缺依赖、显式依赖、独立根态、跨订单、保留旧图、真实执行器父态传输。Native边界注入停止，0Provider/Native/生产写；不冒充实际应用成功/策略改进。旧通过门未跑。
- A保存读取的产品schema错配已在上一修改中修复：GSlCiE RED→lkq1Tk唯一GREEN，当前真实048d方法证明已越过该停止；旧调用/费用均保留。
- B最新`94b8befe…`明确：Kinetic备选需candidate_context；实际局部prompt只允许inspect/spatial/scenario，返回父级正确，不是工具不存在。其前失败`e2b6d266…`实际配置仍Laser。下一观察父级是否创建正确候选并绑定测量；不得用修改声明替代真实换装。冲锋Marine与衡量Marauder升级的因果覆盖仍需设计审核，不宣称比较已证明。
- 运行：A1874于07:08:23/B1881于07:08:20均exit0；停A r1/e1912、B r2/e2099。待同新Run续接、读取真实后续，不恢复原B r23/e12227、旧A或对局。工程11/12、正式Plan0/6、新局0/12、相关余4Slice。无代理/安装/清理/提交。

# 07:27真实消费与重复错误守卫

A10863/B10870在同新Run续接。A1926 `32a57720…`实际应用九单位静态编队，parent8ef7→branch4dd1a232；1961汇总`1a526d66…`、1987方法`993d404a…`均正确指出控点旧根态/0上桌，未当新场景比较答案。随后模型两次输出action=read但reads=[]、workOrders非空；立即请求两组SIGTERM，07:24:22/15排空。A在途第四答`69b542cb…`自行改finish，新场景依赖门实际拒绝旧无绑定方法，`4fd046bc…`提交增量绑定，至2037待执行。B`09db38c5…`实际求出4个冲锋候选，尚未完成双臂比较；不手改已付费回复。

新增P5具体问题：原无进展门只比较finish/conclude，read标签绕过；旧纠错输出的same_request_evidence_reference未用其原请求展开，而新输出已展开，导致相同回复比较失配。修复共用既有引用投影器构造旧执行视图、所有无读取查询的相同错误均停，不修改paid原件/计数/战略内容。`verify-slice272-invalid-read-loop-c12.mjs` Jn8Mpz实际RED→7cKllI揭示引用口径→EvkBKk唯一GREEN，实际角色执行器、原请求/原两回复，0Provider/Native/生产写。旧门不重复；该门仅证明已知重复格式错误能停止，不保证全部语义循环收敛。

# 07:32正确后态控点已实际取得；仍非完整比较

同新Run07:28:07恢复A15875/B15882，最后观察仍live。A求解`d68317d7…`复用保存结果，应用后查询`69b6be8324033609b06b5e13f6a29e66684adac775feb4cfa6d5494f2785ba60`的request.base明确为branch4dd1a232，原生marker1结果`sole_contestant_takes_control`、nextControlSideKey=player1，Goliath2+Medic1合Supply3:0，其他点0:0。敌方未上桌；不证明前后策略优劣、暴露、首回合到达或得分。汇总`382069d1…`已保留边界，不把原错根态结果当作测量。B`db5a148b…`实际完成条件Impact；原漏outcome骰由局部模型同合同修正，非Host改骰。至A至少2123/B至少2242，B仍在Marauder生存查询纠错，Kinetic备选未完成，不能签比较。

本轮源码改动：`roster-workflow-laboratory-v1.mjs`场景显式依赖/已选来源父态；`roster-workflow-read-role-v1.mjs`跨订单元数据与同口径重复错误检测；`roster-decision-workspace-run-v1.mjs`跨订单元数据。两份具体bug测试为scene-dependency-c12与invalid-read-loop-c12，最终门scpNs1/EvkBKk，旧GREEN未跑。报告/任务/入口同步；无安装、代理、清理、提交或原断点手改。完整成品与六项证明仍未达成，工程11/12、正式Plan0/6、新局0/12、余4Slice。

