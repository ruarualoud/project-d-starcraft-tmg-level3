# T27/S272：D联合时序实验与能力准入缺口（E106，入口修复已过工程门，真实策略待验）

## 已核实的目标和失败层

原D r24/draft534b13ba，Plan scoreRoute c4933a85明确把全Marine共同到达/控制标为未测前提。方法9d7158f0却请求通过普通native_action，从R1初始化后逐步推进到R2，验证四支Marine同时控制marker1/3。来源审核05dc2c15、50194b0e、63cf946a已过；父覆盖8ac0bebc仍needs_evidence。不是路径引用错误复发，也不是工具已经算出不可行。

## 代码证据

- roster-tool-proof-scope-v1.mjs 109–176：现有能力合同已区分单单位/独立分支/联合状态；bounded_unit_temporal只提供single_unit_single_target或independent_legs，不提供joint_state。未知不代表不可行。
- roster-workflow-read-role-v1.mjs 2463–2476：能力检查挂在作者decisions.nextInvestigation的证明合同上；当前review-resolution→experiment planner工作单未经过这条入口。不能据此声称所有入口已经统一。
- roster-experiment-scope-v1.mjs 56–62：普通Native动作的真实执行检查禁止successor.round改变；工作单scope验证只检查类型/字段/参与方，没有预先核对任务所需的跨回合联合证明。当前角色因此能不断排合法的前置动作，但整条方法无法完成目标。

## 正确的方法与边界

作者须先明确每个目标的负责单位和计划需要证明的谓词，不由审核器把控制两点擅自升级为四支全部到场。若坚持四支单位跨回合联合到达，必须使用同一分支的有界联合时序方法：真实进场/阶段/激活/资源/底盘碰撞与连续性，共同终态的真实控点查询。不能把单单位独立路径拼成联合证明，不能用假想R2摆放冒充合法到达历史，也不能把没有找到路径当不可能或保证未来VP。

下一工程项应统一作者、审核直接调查和方法续行的能力准入/回交，复用已有证明合同。先以保存的本例进行离线Product单步复现和交接/冷恢复验证，再发真实请求。缺方法交给有权作者/工程决定，不继续初始化，也不自动降格问题或批准Plan。是否确需增加有界联合工具取决于保留的原始计划要求；当前未添加此工具、未伪造证据。

## 停点（观察，不是用户暂停长期目标）

88684已不在进程表。原工作流仍r24/event8453；9d7158f0已保存，下一choose-first-actor ready，尚未执行，inspect与summary等待依赖。本次只读诊断，0新Provider/Native。C接受只读；正式3/7，T27 5/6、T23 33/36，余Slice272/248/249/250，新局0/12。

## 本次源修与工程证据

已实现：新审核失败不再直接生成各域实验规划任务，而是汇总为一个既有总体作者，由其沿nextInvestigation提出带证明/时间/空间合同的查询；能力检查保持原实现。复审仍只针对原失败域，旧第三轮限制不清零。

旧未执行方法经Run.reconsiderUnstartedReviewResolution核对原结果、当前草案、零在途和子任务零派发，再用既有hold通道把同批审核域交给同一个作者。原回执、原调用和原问题保留，不批准未知、不替作者选策略。已发出的动作不符合此入口。

修改：roster-workflow-readiness-v1.mjs（分流和共同作者）；roster-decision-workspace-run-v1.mjs（产品回交）；roster-decision-workflow-v1.mjs（同批审核的持久多域hold）；控制器只新增调用该产品方法的具名命令。

具体bug脚本debug-slice272-review-owner-admission-e106.mjs：UQ3UEn RED确证5个实验规划任务绕过作者入口；s7BfVn一次GREEN四门全过：新任务单作者分流、原D同Product持久交接、实际作者请求含完整Plan/审核义务/精确能力、冷恢复幂等且不准出。0Provider/Native/原D写，不重跑旧通过门。保留文件：build/slice272-review-owner-admission-e106-s7BfVn/{result.json,request.json,cold-request.json,checkpoint.json}。

以上证明入口与交接，不证明模型下一步决策正确或D最终接受。41884原D控制器加载修复版，日志build/e106-d-live.log；尚未发模型请求。正式3/7不变。

04:08:36Z：原D通过产品方法完成五域持久回交，revision24不变/event8459，0Provider/Native。旧choose-first-actor未执行、原动作和费用保留。下一总体作者review-resolution:r24:decision已提交一次真实advance，先读e106-d-live.log同次结果，不能重发或重建。

## 原D真实采用与传输恢复

2026-11-02 04:08:36Z原D五域完成持久回交，r24/event8459；旧choose-first-actor未执行。首次总体作者请求04:09:57Z发出，04:11:18Z因HTTP200正文途中ECONNRESET停止，收到57208字节但无完整回复；providerReceiptHash=131817d5c6851445370ed37e7f1fd16a76e697d77c833b0ceae7c9583ac143a9，费用unknown，不能当作模型策略错误或完整回复。

04:14:53Z沿既有retryProviderDispatch授权一次同请求恢复，r24/event8470，原request/context/body身份、未知费用和语义计数保留；已提交advance:review-resolution:r24:decision一次，等待该次结果，不重复授权或重发。控制器41884仍存活，build/e106-d-live.log。无新增Native/对局，未增加联合时序工具，正式3/7不变。

04:16:42Z：同请求受控重试收到完整Provider回复，latencyMs28256，input248332/output4990/total253322 units（cache hit248192）；原首次未知费用保留。产品随后仍running并写入evidence_read事件，尚无resultRef/Plan提交/最终接受。只观察同次处理结果，不能再次retry-network或advance；无新Native/对局。

## 真实推进：作者修订已提交 r25（未准出）

|步骤|输入与实际操作|输出与边界|
|---|---|---|
|同组回交|五个审核域交同一作者；保留原Plan与所有证据|旧未执行联合实验hold，没有重放Native|
|作者第一次完整返回|[完整脱敏请求](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/2ec51724336e0f7058f2a7a5937e61548c76c8dbe3e849008d9b8d3416f8ccf4.json) → [原回复](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/0a8258189f207085b5b04a3b49f3c704861c253b128cd37d6ef4372752f3919a.json)|提出保留军表、修改三块Plan；引用触发40项补读，尚未批准结论|
|同作者补读确认|[确认请求](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/c902cf459887e502d059ceb5e8d4c8e6980f28a3a44b7ec0360049049fe3a535.json) → [确认回复](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/39da4c6fd7de201b4510e2a34f6929f8f0b192512f6f9699d1912b7d426d5af4.json)|产品接受提案[71d2e7ce](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/71d2e7cee2a1204cd72822d2bea25589a8ec08b6402ee4a68f97bbc5cd7737d1.json)，无格式/语义纠错次数增加|
|真实结构化提交|[r24原稿](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/534b13ba3d610f2496314a4f942938708ce373d667cc1a7c76242fc0a7827adb.json) → [r25新稿](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/2845eed187ce3b2a5db49fcf14d66cc072200723cd87bffaeb588b188fa11fe1.json)|candidateInput逐值相同；实际改publicSummaryText/opponentHypotheses/counterResponses，rosterRevision仍16|
|受影响复审|已申请r25产品审核；首先具名派发新增opponent_and_counters|尚无最终接受，必要联合到达问题仍明确保留|

作者公开选择：撤回“卡牌只有槽位用途”的错误前提，改为比较Engineering Bay/Supply Depot后保留90气；新增Daelaam具体阵容的反制。此处只记录模型选择，未替作者背书其效果/数值或策略优越性。联合第二回合到达仍被作者列为necessary_fact，不能用已提交r25声称关闭。

两次完整返回760473 units（253322＋507151），第一次网络中断费用unknown另保留。模型响应28.256/28.728秒；从reply到advanced均另有约140秒产品处理。第二请求输入502145 units，高于第一248332；P2整体分块效果不能据此宣称通过，需要在最终报告如实保留该成本与阶段耗时。当前无新Native/对局；正式3/7。
