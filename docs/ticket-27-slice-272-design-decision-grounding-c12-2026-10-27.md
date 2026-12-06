# T27 / S272：实验设计必须判别策略选择

## 本轮结论

P1/P2/P3/P5有实际推进，但尚未完成策略比较或正式Plan生产。三个具体工程问题各完成RED→一次GREEN，真实设计/前审执行122–128；两次模型前审仍有误放行，已保留原件并修正当前准入，不执行实验。不能把字段完整、工具可测或作者声明偏好当作策略合理性证明。

原A/B及B r23/event12227不动。隔离证明仍为`build/slice272-native-design-owner-c12-FgFdWQ`，最新请求128；PID65153、70796均exit0。军表/Plan仍r2、draftRef `d61f8e37a9e0acee6b461695669451202c792b6c26f7e08b1c29d026c4dcf529`，不是新正式产物。0新Native动作、0对局。

## 修复一：当前设计被旧版本条件误拒

新purpose reader/前审要求v3，decision-test却仍要求v2，导致符合新Schema的输入也不可能进入前审。现共享执行校验要求v3，旧v2仍可读取但不能授权执行；重新设计入口传递同一诊断及旧设计导航，不自动补旧作者字段。

- RED：`build/slice272-current-design-version-c12-p0Q2nY/result.json`。
- GREEN：`build/slice272-current-design-version-c12-ULmOHD/result.json`，exit0。
- 覆盖：v3进入review_required而非自动批准；旧v2只读/诊断；错误指标、缺能力目录仍拒绝；原件不变。0Provider/Native。

## 真实122–126

| 请求 | 实际操作 | 结果与边界 |
|---|---|---|
|122|设计作者读取原设计/来源|真实输入含当前v3诊断、同一owner选择，未换题|
|123|提交purpose v3|仍把Raptor→Marine距离写成0–8000 milli-inches，而文字写8寸；只要求Goliath/Medic未接战，未明确Raptor未接战|
|124|已有引用的来源送达后确认|不是新策略或格式重写；设计正式保存|
|125|独立前审读取来源|没有执行任何实验|
|126|前审全部支持|把零阈值符合作者意愿当取舍理由，未指出数值区间与文字冲突；旧产品判accepted，不能视为正确结果|

原始脱敏请求/公开回复：同目录`request-122.json`至`request-126.json`及对应`reply-*`。不导出隐含思维链。设计结果`7ad99b0800248496fc316be9b67583403a39f88adf394769ce303184665ab62e`；旧前审`7e91d8275b5dd21e287abc4d3d2ee86f523ae1e9581e0f2dc63acbdd485ab9f4`。

## 修复二：前审缺少具体策略上下文

同一grounding加入实际typed场景条件、当前Plan的得分路线、损失预算以及设计显式引用的条目。不从作者理由重新生成Plan，不以整份Plan hash或无关文字变化导致该比较失效。新增场景一致性/决策后果审查；缺目标路径明确missing，不补造。

- RED：`build/slice272-preflight-decision-evidence-c12-4qmxSA/result.json`，真实126旧绿仍可执行。
- GREEN：`build/slice272-preflight-decision-evidence-c12-IvlNtm/result.json`，旧绿在当前合同下需要复核；公开前审工作单确实携带0–8000与实际Plan条目。0Provider/Native。
- 该门只证输入/准入，不证明审核模型一定理解。

## 真实127–128，以及尚未充分的模型效果

127读取来源；128完成同设计复核。模型这次识别出0–8000不是固定8寸，但以conditional将其解释为方法可自行选择，产品仍accepted。它对Plan只总体引用Goliath用途，没有逐条处理`/counterResponses/2`的“对手在Creep加成下冲锋”与实验“无Creep”的适用差别。它也继续把作者声明愿付1CP作为价值依据。这不是实验成功，也不是已证策略改善。

原始请求/回复保存为`request-127.json`、`reply-127.json`、`request-128.json`、`reply-128.json`。复核结果`1ef53b2296fd287432399b32aa51f65be80778302f6c958e45f5ad929f17e647`。`result-128.json`保留当时旧代码的accepted，不篡改为拒绝；以当前代码重新评估时不再有效。

## 修复三：审核不能代作者更改条件，也不能漏掉Plan目标

grounding v5为每个实际Plan目标生成独立检查项，逐条携带原文和条件，不能用一个“有助于反冲锋”的总评替代。场景一致性只接受supported；conditional不能把冲突固定值改为范围。合法且一致的范围设计仍可supported，未要求预审前先找到精确坐标，不全面禁止条件性策略。

所有前审生产者/准入消费者共用同一grounding。相关Plan用途若缺战略选择，以既有owner-return交原战略作者，不强迫方法作者补坐标解决策略问题。设计重述入口也已接入该当前上下文，避免作者与审核使用不同Plan材料；该新增作者输入的真实消费仍待观察。

- RED：`build/slice272-preflight-authority-c12-QP7nse/result.json`，真实128仍错误授权。
- GREEN：`build/slice272-preflight-authority-c12-vUsffL/result.json`，exit0。
- 覆盖：真实128不能继续授权；三条实际Plan目标全部形成独立义务，含Creep原触发句；即使注入已看到当前合同的审核，场景一致性仍conditional也不放行。注入不代表新模型复核/策略判断。0Provider/Native/原生产写。

不再对同一未改设计追加复核。下一步需交原作者修正条件与选择依据，再验证其新设计。若无法说明结果如何影响实际选择，应明确返回该问题的设计缺陷，而非继续付费摆场景；不自动豁免为成功Teach。

## 改动文件

- `packages/roster-strategist/roster-comparison-decision-test-v1.mjs`：当前设计版本诊断。
- `packages/roster-strategist/roster-comparison-grounding-v1.mjs`：typed场景、实际Plan投影、逐条检查、责任回交。
- `packages/roster-strategist/roster-comparison-purpose-v1.mjs`：同源Plan输入与一致性准入。
- `packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs`：作者/前审同源输入，旧设计导航。
- `scripts/run-slice272-native-design-owner-c12.mjs`：本次隔离真实设计/同设计复核边界，保留原请求和费用，不恢复原A/B。
- 三个本轮定点脚本：`verify-slice272-current-design-version-c12.mjs`、`verify-slice272-preflight-decision-evidence-c12.mjs`、`verify-slice272-preflight-authority-c12.mjs`。全部只复现明确缺陷；此前已过门未重复。

## 费用及总进度

本轮122–128共7次真实请求，542,803 units，按已有价格快照估USD0.055309158。隔离证明累计9,639,651 units，已知估USD1.085124306，旧未知费用保留；估算不是发票。未更新官方数据或价格。

T27 5/6，T23 33/36；相关余S272/S248/S249/S250共4片；工程11/12、正式Plan0/6、新局0/12不增。本轮证明工程入口/证据运输/拒绝边界及真实模型局限；没有证明新方案更优，没有完成六项能力或P6，不用本报告替代最终产物。

## Harness记录

harnessLoopUsed: true；targetGames: StarCraft TMG；promptPackRoutes: local_teach→final_review；harnessToolsCalled: 仅证据读取，无新Native战斗；uiTraceEvidence: 无，本项为产品端口；agentDecisionEvidence: 实际122–128；memoryTraceEvidence: 原件保留、非真实战史；trainingTraceCandidates: 无；rollbackOrDemotionRules: 条件冲突/未覆盖目标不得授权；userVisibleChecks: 本轮尚无合格策略产物。
