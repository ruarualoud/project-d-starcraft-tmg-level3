# E86：纠错诊断与验证输入来源修复

T27/S272，P1/P5；正式2/7、剩余4片不增。用户2026-11-01要求继续修复。本轮只针对未通过E86，A/B/D与旧B停点不动。继续使用agentic-harness-evolution-loop：产品入口单步、可查输入/输出/下一负责方；没有子代理。

已修好的E84/E85不重跑。E86生产缺陷是intent编译失败时，对尚不存在的outcomes误判为全部相同；源码已条件化并去重，但上轮未获得有效工程验收。

本轮5XKHOJ零Provider/Native复现发现，之前夹具用findLast历史tools，source=90888d06/rules=2c9f03b2；当前任务真实已保存目录source=e2beec5d/rules=76028ea3。因此实际先遭comparison_intervention_source_mismatch，没走到endpoint诊断。该验证输入错误是此前编写夹具引入，不证明生产新增相同错误。

修复：夹具工具事实使用本任务inputs.comparisonCapabilities.value.nativeInterventions，参与者使用本任务frozenParticipantSource确切引用；读前核对当前scope。旧descriptor只用于静态操作方法签名，不作为当前事实。禁止用改hash来伪装原件、禁止Native/Provider执行。

合同：保存的真实设计回复→产品原回复重验→当前operationState纠错诊断→持久化→冷请求向同设计角色送达；已失败历史和费用不删。无编译结果时不评价策略分支；真正的指标不同仍交原作者，不由Host改阈值/选军表。唯一验收观察最新纠错中真实endpoint差异、无虚假分支相同，且冷请求一致、原C字节不变。

## 工程验收结果

HQW66r/result.json=passed，0Provider/Native/原C写。当前诊断只留下真实endpoint不一致；虚假no-decision-effect及重复诊断消失。同Product原paid重验→保存→冷请求传递通过。当前任务来源误用已修于夹具，原E84/E85未重跑。已通过E86不再复验。下一步仅把同样修复应用到原C原回复重验，并让原设计角色处理真实不一致；不替模型填写策略、不启动对局。

## 原C真实续行与E87具体缺陷

E86修复真实重验成功剔除虚假诊断，原paid未重买。一次有界真实作者纠错232d7e28，130422输入/3700输出=134122units：公开理由声称修了endpoint，但measurements[0].endpoint未变，原C r21/event9024，needs_repair。控制器已关闭。不能计为策略推进。

具体工程问题：comparison_owner_criterion_mismatch只有逻辑字段/endpoint，没有真实JSON路径、当前值、来源值；且编译器在该项返回后掩盖独立的intervention=participant_configuration与decisionUse=conditional_ability_use冲突。前者是设计者的字段对齐；后者若来自已注册的作者criterion，应通过已有design-return交回战略作者，不允许设计者悄悄更换策略。

E87合同：同一已保存设计→确定性编译器产生精确pointer/sourcePointer/actual/expected和独立类型冲突→原role correction持久化→冷请求接收。只提供数据与责任方向，不替作者选表、阈值或实验。工程门复用原paid232d，禁止Native/Provider/原C写；先RED后一次针对源修的GREEN，E86及旧门不重跑。

E87工程：3LOQ2P先RED，修改roster-comparison-intent-v1.mjs后3pcJGS一次GREEN。真实已付费232d回复经同Product确定性诊断，得到可写路径/作者来源路径/原值/期望值与独立用途类型冲突，保存冷请求一致；0Provider/Native/原C写。角色收到原准则冲突须走已有comparisonDesignReturn，不要求它越权改准则。E86/E84/E85未重跑。

## E87真实回交

原C在同版代码重验232d，无新费用；随后一次真实修订6c8e0f79/result aa47db33进入evidence_ready，输入130793/输出722=131515units。模型选择comparisonDesignReturn=no_useful_comparison，指出已注册conditional_ability_use与配置干预冲突，并自行指出同配置Goliath对同目标的两臂不能回答保留/再投资选择。此为模型公开判断与回交，不是假装工具已执行或战略已最优。

现有comparison-progress已把原题交到purpose:v3:design-return:decision；原C r21/event9048，军表/Plan未动。父级未重新派来源审、未执行无意义比较或新对局。下一由原策略作者决定新比较或结束比较；不替作者选择。

## E88：作者成本通道重复错误

作者daebc051与f7b673d7两次均将participant_configuration填成native_resource_budget，错误相同立刻停止，未尝试第三次盲重发。不是新规则事实冲突，而是原统一纠错说明混合两类结构、以无关Medpack例子开头，未指出当前唯一类型。

KiUXZS同Product原paid RED。修复由owner-choice唯一schema选择器同时生成合法性判断与分类型诊断；携带choiceKind/actualKind/expectedKind、精确路径、缺失和多余字段及expectedSchema。不选择factIds、不补造事实、不改战略。redesign新请求删除无关能力示例，当前纠错只解释当前分支。后续使用同Product持久化/冷请求验证；E86/E87已过不重跑。

E88 ayxzKL/result.json=passed；同Product原paid→按当前choice类型诊断→保存/冷请求一致，0Provider/Native/原C写，原策略无修改。准确缺factIds、应删除availableBudget/maximumSpend/opportunities，expectedSchema直接取共享合同；没有手填事实ID或值。该门不重跑。

## E88真实验证（2026-11-02北京时间）

原paid f7b673d7零重买重验，精确反馈后一次真实作者e8d7361e成功使用source_fact_selection，result18cd061d=evidence_ready。134630输入/2623输出=137253units，29.856秒。原军表/Plan r21不变。作者明确原同配置比较无辨识力，并提出删除第二Goliath、重新投资Marine的条件比较；这只是公开假设，不是已执行实验或策略优越证明。

作者公开alternatives仍含两台Goliath合计2Elite槽旧错误；当前结构接收不等于全部事实验收。现有产品父级已派decision-value:306d83a4c925227bd897核对，不手改原回复。

## 新请求审核与边界

事实审核54943877针对当前comparisonDesignRequest限定范围通过；原作者alternatives里的“两台合计2槽”未在该范围，仍为未修正非权威历史文字，不能声称整份作者回复事实已审。Host绑定的Goliath-2为280矿/2Supply/2Elite槽；现有第三Marine为160矿/1Supply/1Core槽。新审核指出第三队已存在，备选需明确升级现有第三队还是新增第四队，保留为设计前置；不把作者阈值/偏好强制当事实最优证明。

产品comparison-progress排入purpose:v4（event9094），r21军表/Plan未变；不等同正式最终验收。

## E89：同一用途类型关系在作者入口漏检

真实作者101b3e09在缩成单单位代理比较后，choice=participant_configuration但criterion.decisionUse=conditional_position_or_action。原提交被接收4a5356c4，事实审核尚未调用；所有控制器已关闭。与E87同一确定性关系只在设计编译处执行，属于原有校验位置遗漏。

工程合同：作者comparisonDesignRequest与设计executionQuestion共享同一choice→decisionUse映射；作者提交时先拒绝冲突并返回确切JSON路径/原值/允许类型，再走付费审核。初始作者合同公开同一映射，不由Host替模型改类型/偏好。工程以原paid101b3e09做RED→产品保存/冷恢复GREEN；复用旧证据，0Provider/Native/原C写。过门后才在原C使用既有revalidateRoleReply，无新房或删除历史。

E89 H7pWxg首次夹具误用只支持metadata停点的旧恢复入口，未复现类型门；CbbPhf直接当前作者校验RED（返回空错误）。源修后dBij0k唯一GREEN：作者和设计共用用途关系、只退休未发审核、已发后继拒绝、旧结果/费用历史保留、同Product原paid重验/持久化/冷请求通过，0Provider/Native/原C写。已通过门不重跑。

## 本轮代码差异摘要

- roster-comparison-decision-test-v1.mjs：仅成功编译后评价分支效果、去重诊断（先前未验代码本轮完成E86验证）。
- roster-comparison-intent-v1.mjs：真实可写路径和来源值；独立冲突一起反馈；E89共享choice→decisionUse类型关系。
- roster-comparison-owner-choice-v1.mjs：E88纠错字段与合法性共用Schema选择器。
- roster-comparison-redesign-v1.mjs：当前分支反馈、初始用途映射、作者提交提前检查；限定未消费新合同恢复。
- roster-decision-workflow-v1.mjs：保留旧提案与费用，只退休尚未调用的后继审核，经原paid重验交回作者；已执行后继拒绝。
- 定点复现脚本：修复E86脚本，新增E87/E88/E89真实Bug复现与同Product持久化/冷恢复。未跑无关测试或重复已通过验证。

两类夹具失误如实保留：E86旧来源目录选错；E89首次把已接收提案套进旧metadata恢复接口。它们是本次验证编写问题，不证明Native规则计算发生新回归。新用途检查没有改变射击、槽位或军表规则；没有自动修改模型选择。

## 最终单步恢复结果

E89真实原paid重验无新费用，未发审核e8f9a42f显式退休。一次真实作者b31c3746修正用途类型，result631a4c2e=evidence_ready，原r21/event9172，下一5a89d323审核ready未调用。既有全量军表/Plan不变，未执行新比较/对局，不能称最终收敛或策略优越已证。

公开叙述仍含1Elite旧句（Host事实和请求priorityRationale为2），限定comparisonDesignRequest审核没有覆盖该句。这是仍需处理的事实传播/展示边界，不能把当前类型通过当全文事实通过；下一先工程定位覆盖与消费，再真实调用。D场景queryRepair缺口未动。

本轮12真实Flash，输入1668270/输出27336/合计1695606units，所有费用原账保存；人民币未重估。全部生产控制器已关闭，无在途；0新Native实验/对局、0安装/清理/提交/子代理。正式2/7、T27 5/6、T23 33/36，余4片/新局0/12。
