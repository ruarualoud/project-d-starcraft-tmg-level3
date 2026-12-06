# T27 / S272 / C11：连续产品调度与冷恢复

2026-10-25，P5。**C11限定工程门完成，清单10/12；不是正式Plan或策略验收。**

本次用真实产品Run、角色执行器、协议和文件存储，配明确标注的离线注入回复。军表与Builder审计沿用保存输入，没有重跑Native。前两条路径18条注入，后续联合改表回交10条，旧菜单消费2条，累计30条；真实Provider/Native/原生产写入均0，全部进程退出。下文测试r23→r24→r25发生在新隔离目录，**不是恢复原B**。

## 路径一：纠错→Plan提交→必要调查

输入为`build/slice272-convergence-c06-commit-k000hn/prepared.json`。作者只声明一个条件计分窗口，保留“当前选定状态下该单位的有效控点Supply是多少”的必要问题，不选新军表、不假装已取得分数。

| 步骤 | 实际操作 | 实际结果 |
|---|---|---|
| 1 | 产品`requestDecision`；注入revise但mutation为空 | needs_model_choice，保存原回复/局部错误；未修改草案 |
| 2 | 首次补交仍漏意图差异，实验室夹具也缺空间接口 | 正确拒绝；两项均是夹具缺项，不是生产新缺陷 |
| 3 | 只续保存断点，补正确意图结构和明确的空间接口 | 实际提交Plan r23→r24；军表、componentPurposes逐值不变 |
| 4 | synchronize自动接后继 | 恰好一个调查任务；新scope/草案、原问题与证明合同一致；发布仍false |
| 5 | 冷恢复实际发送调查 | 不再执行作者；调查注入blocked但漏nativeFacts，进入局部纠错 |
| 6 | 只续调查，补空nativeFacts但漏结论引用 | 正确要求来源，空事实不冒充测量，Plan不变 |
| 7 | 只续调查，引用本角色实际读到的草案，明确它不是测量 | blocked保存、来源审核入队，必要问题仍开放；旧错误回复保留 |

修改发生在测试驱动的下一条注入回复，不是手改已保存回复。**不能据此声称真实模型已经能自动纠错。**

- [驱动](../scripts/verify-slice272-product-handoff-c11.mjs)。仅写独立测试目录。
- [首段及夹具失败](../build/slice272-convergence-c11-product-handoff-rfUv7F/result.json)：PID4769/exit1，首段断言已过。
- [仅续后半段通过](../build/slice272-convergence-c11-product-handoff-AsZzT3/result.json)：PID5751/exit0，成功前缀不重跑。
- [调查引用遗漏](../build/slice272-convergence-c11-product-handoff-3l0y26/result.json)：PID7335/exit1，不当作闭环。
- [调查局部恢复通过](../build/slice272-convergence-c11-product-handoff-v1Lv1x/result.json)：PID8478/exit0，无作者/Native重放。

每份结果的`requestRefs`与`steps[].work[].calls`指向`workflow/artifacts/<ref>.json`完整请求/公开回复；`trace.json`含各步版本、scope、纠错、readiness。续验只读`reusedPassedPrefix.directory`指向的父测试原件，不复制整个历史build。

## 路径二：复审依赖在排队之后才发布

从C09保存的`prepared-checkpoint.json`继续，不重演其准备/改表/旧审核。旧夹具的审核范围没有本次工具合同，不能追溯批准为当前结论。

首次驱动把“并发2”误作“总调用2”。实际advance以并发2跑完整就绪批次，这个测试预期已纠正，**不改生产并发语义**。同一观察还暴露独立生产缺陷：

```text
requestFinalReviews：冻结4份范围（factBoundary=1），准备复用2份
          ↓
advance/synchronize：才发布当前工具合同（factBoundary变为2）
          ↓
另外2份重新排队（factBoundary=2），同轮审核边界不一致
```

最小修复：`roster-decision-workspace-run-v1.mjs`中`requestFinalReviews`和`progressFinalReviews`均在构造/选择审核前调用既有幂等`prepareToolContracts`。后者覆盖直接调用`resolveFinalReviews`的路径。不改规则、schema、审核义务、旧结果和战略取舍；不删除依赖校验来掩盖顺序错误。

- [初次观察](../build/slice272-convergence-c11-product-review-1FcfTK/result.json)：PID9723/exit1，6条注入；失败断言属于并发预期错误，保存状态另证4份边界为1、2份为2。
- [有效RED](../build/slice272-convergence-c11-product-review-c3Ppwc/result.json)：PID11223/exit1，0角色调用；实际排审核后工具合同数仍为0。与并发无关。
- [唯一修后GREEN](../build/slice272-convergence-c11-product-review-i1h3Bt/result.json)：PID11454/exit0；先发布合同、6个实际角色执行器同边界。冷恢复0新增调用，草案/原结果不变。
- [驱动](../scripts/verify-slice272-product-review-c11.mjs)。C09旧门未重跑；只运行本缺陷对应RED及修后组合门。

GREEN的`readyForRelease=true`是**注入六份supported回复后的工程状态机结果**，`acceptanceGranted=false`；不是策略验收，也不是新正式Plan。真实模型证据取舍仍须C12。

## 路径三：联合改表、证据失效、事实回作者后再次改表

[驱动](../scripts/verify-slice272-product-joint-return-c11.mjs)只读复用C06保存的两个真实Builder审计，严格逐值匹配其对应candidateInput后才返回。注入上下文工厂通过真实Run切换scope/实验室接口，**不是新建原生规则实例**；真实原生上下文初始化与模型策略表现仍须C12。

| 步骤 | 角色与动作 | 观察结果 |
|---|---|---|
| 1 | 作者移除Goliath的Ares-Class Targeting System，同时修改Plan摘要 | 首次注入把证明主张地址写成`/candidateInput`而非Plan路径，被正确拒绝；只修注入下一回复地址，原回复保留 |
| 2 | 作者通过正常纠错再次提交 | 测试r23→r24，实际军表1980矿/余20，Plan同步；新army/plan/rules/source绑定，旧场景菜单证据失效，原件不改；只派一个新上下文调查 |
| 3 | 调查读取同候选审计，选择原生`/status`和整个`/summary` | 已保存真实摘要被错误拒绝，见下方源合同修复；不是模型算错Supply或预算 |
| 4 | 修复后只续调查 | 原摘要逐值验证；没有重复Builder或原生查询，进入来源分块审核 |
| 5 | 原生字段来源审核，再做原问题覆盖审核 | 两个角色各补读同一原件后提交；独立检查完成，调查记录`answered / acceptedForStrategy=true`，然后才排作者。这是注入审核的工程接受，不是真实模型战略验收 |
| 6 | 注入作者retain并继续悬置20矿 | 正确被`strategy_required_work_has_no_next_step`及`author_choice_requires_author_action`拒绝；没有删问题或伪称完成 |
| 7 | 只续作者纠错：明确恢复原升级、同步Plan，预算问题标为本次作出的选择 | 测试r24→r25；军表回到原合法2000分，Plan记录选择理由。2次军表变化各调用一次上下文工厂；中途冷恢复没有额外重建。旧审计/调查/回复均保留，未发布最终Plan |

第7步是测试驱动明确注入的选择，用于证明“事实→作者→结构化修改”的路径，不是Host替真实玩家选择，也不是新策略优于旧版的证据。完整报告不得将这个2000分测试表计入正式生成数。

### 新发现的源合同缺陷与修复

`roster-native-fact-claims-v1.mjs`允许观察完整JSON对象，错误说明也指向Builder的`/summary`、`/audit`，但实际谓词只接受`/summary/…`、`/audit/…`子路径。当前原件被误判为非原生事实，增加无意义纠错。

最小修复：允许这两个准确根字段及其子路径，并让schema说明明确一致。仍必须是当前、已读、原官方Builder端口结果；保留逐值比较、unknown子项检查、原来源身份及独立覆盖审核。不放开整个回执、元数据或相似前缀。

- [有效RED](../build/slice272-convergence-c11-builder-roots-lDt4lh/result.json)：PID19810/exit1，保存的`/summary`对象误拒。
- [唯一GREEN](../build/slice272-convergence-c11-builder-roots-IVa1l9/result.json)：PID20027/exit0，两个根字段逐值保真；错误值、未知子项、过期/未读来源、伪造端口及元数据仍拒绝。0Provider/Native。
- [定点驱动](../scripts/verify-slice272-builder-root-facts-c11.mjs)只覆盖新增根字段及其直接边界，旧门未重跑。
- [连续产品最终结果](../build/slice272-convergence-c11-joint-return-D5teAu/result.json)：18269夹具地址失败→18552联合提交通过后暴露真实摘要错误→20250事实/两段审核回作者通过后拒绝无后继retain→21722仅补最后作者动作后exit0。沿同一测试断点前进，未重演通过的提交/查询/审核。

该结果内的`attempts`保留失败阶段和原因，`steps[].work[].calls`包含完整请求/公开回复的原件引用，文件在同目录`workflow/artifacts`；`steps[].outcomes`记录事实何时通过、作者何时排队，最终步骤显示r25。共10条注入、2次精确缓存审计消费、2次注入上下文切换、0真实模型/Native/原生产写。

## 路径四：重复结果、历史菜单误用与冷恢复纠错

[驱动](../scripts/verify-slice272-product-scope-replay-c11.mjs)复制路径三已完成r25的测试checkpoint，以只读fallback访问其已有artifact；不重新执行作者、Builder、原生上下文准备或提交。历史2358原回执也原字节读取，只在新测试副本中附加明确标记的历史来源注册；没有在原B里注册或改动任何内容。

| 步骤 | 实际操作 | 观察结果 |
|---|---|---|
| 1 | 同一Builder审计经产品publishEvidence交付两次，advance后重建Run再advance | 同一来源仍一条；全部旧work逐值不变，草案/版本不变，0角色/Builder/Native调用 |
| 2 | 调查经产品requestExperiment读取历史2358，注入将Marine move的executable_exact能力当当前许可 | 实际执行器返回native_fact_source_not_current；保留绑定差异、历史原件及原问题；没有排接受该错误的来源审核、没有改Plan |
| 3 | 检查错误存储形态 | 首次驱动错误要求resultRef为null；产品正确保存interpretation/needs_local_correction/continuation=true及not accepted。仅修测试预期，不改产品逻辑 |
| 4 | 只续同测试断点的下一次局部纠错 | 真实prompt包含原错误；注入明确旧证据不证明当前许可，blocked＋空nativeFacts，原问题仍在。来源审核入队但事实未获准、最终发布false；未调用查询或重演前缀 |

- [唯一结果及失败原件](../build/slice272-convergence-c11-scope-replay-BMuVzv/result.json)：28992首次退出1（重复交付与拒绝旧菜单已实际通过，失败是上述测试预期）；29636仅续纠错边退出0。`attempts`保存原失败，`fixtureCorrection`解释修正，`steps[].work[].calls`指向完整实际请求/注入公开回复。
- 2条注入、0真实Provider/Native/Builder/原生产写；原测试checkpoint和2358来源字节保持不变。
- 这证明本项列出的旧菜单误用、重复交付和冷恢复组合边；没有声称任意历史状态、所有请求类型或未来模型都已验证。重复观察的查询身份门沿用C05，不再重跑。

## 准出范围与剩余工作

C11所列四条组合路径有可查输入/输出/断点；缺字段、旧来源、重复结果、恢复、联合修改和审核发布次序覆盖已定位的失败。没有删除未知、篡改已付费结果、以审核注入冒充正式策略，故只签本次限定工程门。

本报告的正常/纠错/改表交付仍以注入回复和保存审计证明工程边；不替代C12真实模型、真实原生上下文和A/B正式生成，也不证明策略提升或普遍自动收敛。

清单10/12，余C04/C12。C04跨轮时间能力仍待确认有界单单位范围；C12未启动。正式Plan0/6、新局0/12；T27 5/6、T23 33/36，余4 Slice。原B/A/对局仍暂停。

## Harness记录

`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[roster_workflow_strategy_decision,roster_workflow_experiment_planner,roster_workflow_final_review]`；`harnessToolsCalled=[requestDecision,requestExperiment,publishEvidence,requestFinalReviews,advance,readiness,finalAssessment,persisted_artifact_read]`。

`uiTraceEvidence=[]`；`agentDecisionEvidence=显式离线注入及实际保存请求/回复，非真实策略`；`memoryTraceEvidence=[]`；`trainingTraceCandidates=[]`。

`rollbackOrDemotionRules=若合同未在排队前发布、恢复重复派工、原问题丢失或原结果被改写，撤销对应工程门`；`userVisibleChecks=中文逐步记录与原件链接；不绘制冒充最终生成的流程图`。
