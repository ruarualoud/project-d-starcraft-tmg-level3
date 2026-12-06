# T27/S272：新审核必须交给当前战略作者

日期：2026-10-27。范围：P2/P4/P5，隔离能力证明 `build/slice272-native-design-owner-c12-FgFdWQ`。原A/B和B r23/event12227未恢复；历史军表/Plan是输入，不是本轮新生成成品。

## 用户验收要求

实验先有实际策略选择和能判别它的假设。执行前说清目标、条件、代价、可测结果，以及支持/反驳/无实质差异各如何影响选择。无效场景和缺测不算完成比较。只证明机制、补用途说明或取消无价值实验都不等于策略提升。前后审不能更换判据。

## 真实交接失败及修复

145完成负面审核，指出保护目标、1CP取舍和Plan适用范围仍未解释。产品正常推进却排入了第19版设计，其授权来自只收到135旧审核的139作者；未调用模型即由隔离观察器停止。

根因：设计、军表、Plan版本都没变，旧作者请求仍满足原绑定；调度器先消费该请求，再检查新审核是否需要交作者。这不是模型拒绝改进，也不是原请求未通。

修复：

- `roster-comparison-redesign-v1.mjs`：检查作者实际请求收到的同设计最新审核身份/原件；旧审核授权不能越过新反馈。未发生新审核的正常请求继续可用。修订编号保留已排过的历史，不复用失效任务的编号。
- `roster-decision-workflow-v1.mjs`：受控退役尚未发出任何请求、无结果/无pending的失效设计；保存来源及事件，不删除旧作者、原件或账。发出前同样检查。
- `roster-decision-workspace-run-v1.mjs`：同一产品Run冷恢复应用上述判断，不依赖观察脚本手改状态。
- `roster-hypothesis-cycle-v1.mjs`：被该规则退役的未执行设计不遮住原待决设计。

具体RED `slice272-design-owner-freshness-c12-4uKi0t`；一次GREEN `slice272-design-owner-freshness-c12-IPxGUr`。以实际状态验证旧139被拒、原135同源有效授权仍可用、误排19退役、145反馈进入战略作者、重复协调不清计数/重做。0Provider、0Native、0原生产写。不重跑其他已过门。

## 146–147：真实作者已收到新反馈

PID13156 exit0；`result-147.json`为`strategic_scope_owner_returned`。第19版已真实标记superseded且未发出请求；146/147属于第145次审核的新战略作者任务。

实际输入包含完整当前r2军表/Plan，以及最新审核`4eabf569…`的五项未解意见，而不是135旧审核。146初稿、147在补交来源后确认。新作者说明Marine是主要占点单位、保护其免于接战是局部优先目标，并明确反应不等于失去射击激活。仍要求保留用/不用Concussive Shells比较，未改军表或Plan。

这不是最终合理性证明：作者仍列Marauder Stimpack或Medic Life Support/Medpack作为1CP机会成本，需要按真实资源来源、阶段和触发核对；不能因具体名称出现就算充分论证。新设计还应准确限定Plan用途，不能把无Creep结论写入Creep反制。旧审核意见也不是规则事实。

## 148–149：新设计与真实异常

正常产品调用将147的显式请求形成第20版（19保留为未执行失效记录）。148主动读Marauder/Raptor/Marine/Goliath/Medic来源；149返回设计正文，但JSON尾部不完整，自动保存了原始全文、精确解析位置和已知用量。没有把坏JSON当作成功结果。

随后发生本轮必须修的工程回归：上一轮价值审核反馈代码直接读取`handles.byHandle`，普通设计角色没有审核编号表，组装下一条纠错请求时抛出空值错误。PID16045 exit1，停149；不是模型等待超时，不是未知是否已付费，也没有实际战斗。

`roster-workflow-read-role-v1.mjs`修复只在存在审核编号表时调用该反馈；已保存149+结果事件+下一次未发出请求的证据，允许现有冷恢复继续纠错，而不是重发149。仍拒绝pending/未知外部结果及无关异常，不重置累计调用或纠错次数。

具体RED `slice272-design-correction-boundary-c12-gC6JxW`；一次GREEN `slice272-design-correction-boundary-c12-PfYfaw`。测试用真实core+read-role组装器，在Provider前截获纠错请求，保留149原错误/原文引用/调用和次数，0真实Provider/Native/原生产写。工具观察窗口曾超时，但同一次测试写出passed，未重跑。

## 150–154：同产品自动纠错与前审实际完成

PID19958 exit0，最终`result-154.json`为`preflight_accepted`。150纠正149的JSON；151通过正常纠错把事件型指标的`decrease_quantity`改为`prevent_event`；152读取原件；153–154完成同一准则的独立前审及引用纠错。没有重发已付费149、重新调查、清空次数或补造实验结果。

当前第20版设计结果`198d51f27da249dfce3424548ec199289e40d18d13f6a9d035d580dc1d5bbd38`，前审结果`49c9d39d714a9508c8710699f9024a11cc7eb71a70786668022c123c92397d4f`。本轮没有Native对抗动作，`experimentExecuted=false`、`strategyImprovementProven=false`、`formalPlanAccepted=false`；军表/Plan仍r2。所有已通过门不重跑。

## 实验必须回答选择，而不是只产出数字

准入须同时解释：实际待选方案、目标与条件、需要查明的假设、资源与机会成本、工具可测指标、结果到选择的映射。前审与后审读取同一份比较约定；不能得到结果后改变阈值或扩大到未变化的军表投资。支持、反驳、无实质差异均可形成决策结论；无效场景、工具失败、缺测不属于完成的比较。不能以保存未定经验代替本次验收。

第20版实际提出的是：在优先保护Marine-1、无Creep的特定冲锋场景中，比较Marauder使用/不使用1CP Concussive Shells；两臂保持同样单位与位置，主指标为完整Native冲锋分支的成功概率，降低则使用，相同或更高则保留CP。这是作者明确的局部优先级下的选择，不是1CP相对所有其他用途的最优性证明，更不是Goliath/Medic投资排名。前审通过只说明当前审核接受这一限定问题，尚未得到任何概率或策略收益。

边界仍须准确保留：无Creep观察不能覆盖原Plan的Creep反制；该反应不等于失去Marauder射击激活。冻结Medic原件中Life Support是Any Phase反应，Medpack是Movement主动能力，不能混称“Medpack反应”；Movement Stimpack也不是当前Assault可立即选择的动作。共享CP来自卡牌资源，但具体替代动作是否在这个场景可用仍受范围、触发和资源条件约束。不能把这些未经场景确认的机会当已执行的比较臂。相关措辞/条件需在结果采纳时明确，不得以审核supported将其升级为规则事实。

## 当前继续边界与账目

当前停在154终态，无在途请求。下一若继续，应从产品当前第20版的比较约定进入限定实验，先核对它真正能回答的Plan选择；不能调用仍硬绑第16版/result-67的旧观察入口，也不能重跑已完成的第20版前审。若要回答“与其他CP用途相比是否更划算”，必须先由战略作者明确该另一个取舍和可比终点，不能从本次单指标自动推出。

146–154新增939,886 units；已知估算USD0.077089704。149原始用量107,003已保存，但缺返回型号，现有计价器无法报价，保留未知费用，不因记账元数据阻塞纠错。隔离证明累计12,243,033 units、已知估算USD1.323699996＋149及此前未知费用；这些是快照估算，不是账单。原生产费用与断点不清零。

## 差异与边界

新增两份定点脚本仅覆盖上述两个实际bug；运行器扩展145退回、147新设计、149保存纠错的观察边界，不拥有策略或规则判断。无新策略Skill、无新正式Plan、无Native对抗观测。

T27 5/6，T23 33/36；余S272/S248/S249/S250共4片，工程11/12、正式Plan0/6、新局0/12不增。

harnessLoopUsed: true；targetGames: StarCraft TMG；promptPackRoutes: strategy_decision→local_teach→final_review；harnessToolsCalled: 产品协调/保存证据读取/冷恢复；uiTraceEvidence: 无；agentDecisionEvidence: 146–154实际脱敏原件；memoryTraceEvidence: 原回复/费用/历史保留，未写真实战史；trainingTraceCandidates: 无；rollbackOrDemotionRules: 未读当前反馈的旧授权不得执行，坏JSON不是成功，前审通过不是测量或策略最优性证明；userVisibleChecks: 尚无最终策略产物。
