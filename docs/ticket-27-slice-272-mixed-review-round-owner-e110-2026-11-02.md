# T27/S272 P2/P5：不同审核轮次的同稿作者汇合（E110）

实际D r25/event9312：组件、计分、地图是reviewRound1，连续性是reviewRound2。`createRosterWorkflowReviewResolutionV1`以轮次分组，生成`review-resolution:r25:decision`及`review-resolution:r25:round2:decision`两个并列作者，违反E106的同稿统一决策合同。两任务均零派发；控制器35156已收到close，修改前确认正常关闭。

源修范围：审核域保留各自reviewRound和原件；作者按当前草案一次汇合，不按审核轮次拆分。完成后的复审仍按各域原轮次加一，三轮停止不清零。已有尚未派发的并列作者在同产品事务中合并，旧任务保留并标记superseded；已调用/运行/有结果的任务不能自动合并。

Producer/consumer：当前域审核→readiness生成唯一作者；Product resolver→Core原子入队与旧未派发任务退休；角色请求→完整Plan及全部当前义务；冷恢复→同一作者与来源，不重发模型。合并不批准事实、Plan或新实验，不改变军表和历史回执。

仅针对这个实际缺陷做RED→一次GREEN：混合轮次新任务、原D同Product未派发合并、实际请求送达、冷恢复幂等、域复审次数及已派发拒绝边界。0Provider/Native/原D写；本门通过后才恢复原D。已通过E106/E108门不重跑。

## 修改与实际证据

- `roster-review-owner-v1.mjs`：抽取原作者创建合同作为唯一来源；按草案分配作者身份，域轮次仍保留；精确计算未派发旧作者的合并，不接受已调用/错源/跨草案任务。
- `roster-workflow-readiness-v1.mjs`：各未解域汇合一次；后续按作者绑定的确切reviewId寻找已处理决定，各域自己的reviewRound加一，三轮停止不变。
- `roster-decision-workflow-v1.mjs`：原子入队核对完整源派生任务，保留旧inputs、记录supersededBy和合并事件，再入新作者。不能删除旧结果或清历史。
- `roster-decision-workspace-run-v1.mjs`：既有`resolveFinalReviews`在同Product内识别并合并完全未派发的旧并列作者，无新增CLI旁路。

具体bug脚本为 `scripts/debug-slice272-mixed-review-owner-e110.mjs`。`1bDWCw/result.json`真实RED：2个作者≠1。随后唯一一次GREEN为[KxbL7R/result.json](../build/slice272-mixed-review-owner-e110-KxbL7R/result.json)，五项全过。含[实际产品请求](../build/slice272-mixed-review-owner-e110-KxbL7R/request.json)、[冷恢复请求](../build/slice272-mixed-review-owner-e110-KxbL7R/cold-request.json)和隔离checkpoint；0Provider/Native/生产写，原D工作流字节不变。

这是角色控制权和数据交接证明，不是D策略准出。原D加载新码后还须观察实际作者；不重复上述已过门。正式3/7，T27 5/6、T23 33/36，余272/248/249/250，新局0/12。

原D实际采用：54859载同原r25，`resolveFinalReviews`将两个旧零派发作者标记superseded并保存原inputs；唯一后继为`review-resolution:r25:joint:1:decision`，同时覆盖组件、计分、地图、连续性四域（各自轮次1/1/1/2保留）。r25/event9314，草案不变。第一次真实返回`3860646f282fd006c07a3e1fc825e9376a2e43127db92590691b94980342b8bb`主动补读五张卡牌原文，253532units、11.843秒。该作者尚未提交结论；接下来仅继续同次任务，不运行旧两作者。0新Native。

## 真实作者提交已完成

后续第二请求在HTTP200读取正文51.130秒后ECONNRESET，无完整结果，费用unknown。按既有授权只重试原请求一次，contextHash和requestBodyHash保持，旧未知费未清。恢复返回260132units/62.414秒，`11b617b0…`触发14条所选来源的自动补读，未提交结论；第三次300591units/29.514秒正常确认，结果为 `211c3f48f36f13fd2b8b2b18d355dc773cc9545834c2ddeac95b02dd5ed3598e`，无格式纠错。

同产品提交 **r25→r26**，最终草案 `2a541123e641bda3429da87782131f6e16703d30c4d3bb0d4bd094209ad7eee4`，event9407。实际逐值比较军表不变；业务改动只有publicSummaryText及三个已选Barracks卡牌的componentPurposes，补充移动、侧边进场和射击能力用途；版本/hash/revisions随正常提交更新。90气保留取舍仍由模型选择，未强制花完或代改军表。

三次完整回复合计814255units，另保留一次未知费用；0新Native实验/对局。实际证明唯一作者可以读原件并提交相关Plan块；**不证明D最终通过、策略优越或联合到达**。作者仍将联合到达及旧large Marine问题列为必要未知，后者与当前四small规模的适用关系未收口；不能继续用相同缺证输入反复审核。新能力按E109确认范围后再做工程和真实验证。

原件均位于当前D的artifacts目录；本次[运行日志](../build/e110-d-live.log)记录请求/返回/提交边界，首次未知费用与恢复记录保存在同workflow，不改付费原文。作者首读、补读和最终确认是不同操作，不计作三次错误修复。

harnessLoopUsed:true；targetGames:StarCraft；promptPackRoutes:final_review→strategy_decision；harnessToolsCalled:同Product resolveFinalReviews/advance；uiTraceEvidence:本项无UI修改；agentDecisionEvidence:本门仅捕获请求、未调用模型；memoryTraceEvidence:旧审核与作者任务保留；trainingTraceCandidates:无；rollbackOrDemotionRules:同稿多作者、漏域/改计数/覆盖已派发即不准真实调用；userVisibleChecks:不能将工程通过写成最终Plan通过。
