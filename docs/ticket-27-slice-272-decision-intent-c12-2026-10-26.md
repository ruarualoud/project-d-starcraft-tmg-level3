# T27 / S272：共同决策意图及真实 r12 跟踪

## 本轮交付与边界

P3/P4/P5：把“希望阻止事件”与独立填写的数值方向合并为一个定义；原生观测对象、判据、三个结果分支和允许的局部结论贯通。同一产品入口真实调用证明作者能使用此定义，未修原始回复；一次 JSON 错误由已有产品恢复完成。

**不是有效实验完成，也不是正式 Plan 通过。** r12 的结构化意图正确，但旧自由说明仍携带冲锋 Speed 9、预射击和单位投资结论。模型前审再次放行这些文字；本次不消费该放行、不执行实验，不将其计为策略提升。原 A/B、旧 B r23/event12227、对局未恢复。

## 具体代码变化

- 新 `packages/roster-strategist/roster-comparison-intent-v1.mjs`：注册实际观测的语义（冲锋事件或原始数量），作者选择 prevent/promote event、decrease/increase quantity；生成唯一 lower/higher 判据、支持/反驳/无差异后果。作者可选择促成事件，工程不注入“必须保守”等战术。
- `roster-comparison-decision-test-v1.mjs`：v5 不再接受独立 direction/outcomes；保留旧 v2–v4 读取，不静默迁移旧策略。作者给定阈值、相等时选择、实际机会成本与条件，工程生成运算分支。
- `roster-comparison-execution-question-v1.mjs`：执行问题包含同一编译后的 decisionIntent；旧 v4 误绿不能成为当前执行依据。
- `roster-tool-proof-scope-v1.mjs` / `roster-measured-comparison-v1.mjs`：目录展示来自实际已注册指标的 decisionSemantics；比较器消费同一判据并检查每臂 attacker/target，与作者选定对象不符即不评估。缓存和新执行均走原比较消费者，不新增计算公式。
- `roster-comparison-participant-preflight-v1.mjs`：被测主体必须出现在对应参与配置中。
- `roster-comparison-observation-v1.mjs` / `roster-workflow-laboratory-v1.mjs`：v5 在方法绑定、实际和缓存比较路径连续传递。
- `roster-comparison-purpose-v1.mjs`：设计和审核说明以生成的意图、主体、判据和允许结论为准；单一能力使用只能支持条件使用策略，不能排名未改变的单位投资。
- `packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs`：重设计时按当前工具合同重验旧设计，自动附带真实确定性错误；旧前审同意不覆盖当前合同，不要求工程手写模型理由。
- `scripts/verify-slice272-decision-intent-c12.mjs` 与 `run-slice272-native-design-owner-c12.mjs`：仅实际失败回归及一次隔离设计/前审追踪；没有原生动作权限。

## 定点验证

RED `build/slice272-decision-intent-c12-6IeWTG`：真实 r11 仍被旧准入判为 matched，复现本轮错误。

唯一 GREEN `build/slice272-decision-intent-c12-y7Mgk7`，五组断言：

1. 实际付费 r11 不再能使用独立方向进入当前执行，原件保持不变。
2. prevent_event 生成唯一 lower；减少、增加、相同分别映射到预定的 alternative/current/tie 选择。审核与结果使用同一对象。
3. 独立方向、另填结果表、事件/数量错配、从反应使用推单位投资结论、未参与的被测单位均拒绝。
4. deliberate promote_event 可以编译为 higher；工程没有强制战术偏好。
5. 实际历史 Native 成功回执镜像消费，以及反向操作符/错主体注入均符合合同。镜像只是消费者验证，不是两次不同干预或策略证据。

没有重跑已过验证。0 Provider、0 Native、原工作流逐字节不变。合成数值和设计明确标注为测试夹具，不回填生产或训练真值。

## 真实运行：36–40

同一隔离目录 `build/slice272-native-design-owner-c12-FgFdWQ`。PID77997 于 2026-10-26T15:27:06.924Z exit0，当前没有该进程仍在工作的假设。

| 请求 | 实际输入/操作 | 实际返回 |
|---|---|---|
| 36 | 新工具语义、v5 schema、原设计/前审、当前合同诊断；读取来源 | 读取请求，无实验 |
| 37 | 来源补读后生成设计 | 付费返回 JSON 在位置15134缺分隔，completed_invalid；原文/费用保留 |
| 38 | 产品自动局部纠错，无人工补字段 | v5 设计，prevent_event，Raptor→Marine-1，tie=current，1 CP 条件使用；通过当前确定性准入 |
| 39 | 独立前审读取当前来源/设计 | 读取请求 |
| 40 | 同一编译 decisionIntent、原始来源和设计 | supported，流程返回 preflight_accepted；但下述自由说明仍有错误，不认证为有效设计 |

新设计 `953fc56bfb2fc2801ae896c6020af0cc9e932a0df9e03d4d6337bbdf5ee24f55`；前审 `984666929c4940256009f7ef3c032d39bd54f3f69c11e54b4d99b943d4ddad9b`；摘要 `result-40.json`。原请求/回复均在同目录，可查看实际脱敏 prompt 和公开理由，无隐藏思维链导出。

## 修对了什么，仍错在哪里

已实证修对：作者实际选择了防止 Raptor 冲锋，工程编译为降低原始 chargeSuccessProbability。没有再让模型同时填写 higher；结果方向不依赖审核员猜“降低量”的含义。两臂被测对象和条件使用范围明确，真实产品自动纠错成功一次。

仍待完成：comparisonPurpose 的 expectedBenefit、decisionIfSupported、decisionIfRefuted、mechanismSteps 等旧说明仍重复表达判据/前提，作者沿用旧文本。r12 仍写“D6 + Speed 9 / 减速后7”，以及未单独证明时序的 Goliath 预先射击和 Medic 减伤；部分段落继续声称重排反冲锋投资角色。新的结构化结论并不授权这些更宽结论，审核也不应把两者混为同一个正确设计。

本轮对冻结来源进行了只读定位：

- 源卡 `954147e1…`：Raptor stats.speed 为 `5/9`。
- 同一 Native `officialArmyResourceBudgetDataBundle.factionArmyEligibilityDataBundle.unitDataBundle` 的原生 profile 明确为 `multiModelInches:5`、`singleModelInches:9`；该单位为18模型。
- `packages/rule-atoms/official-marine-charge-executor-v1.mjs` 按 currentModels===1 选择 singleModelSpeed，否则选择 multiModelSpeed。故不能把多模型冲锋直接当9。没有下载新规则或改 Native 公式。

这也说明来源卡的压缩字符串不等于角色已读到规则解释。下一步应去掉作者重复填写的判据/结果说明，让展示来自共同定义；实际动作前提使用同 Native 的明确状态/单位资料，不让方法作者猜 slash 数值或凭文字创造攻击时序。保留解释性理由，但不能让其成为第二套实验合同。

不得只将旧文字删除便宣布策略已验证。仍需：完整合法场景与干预、真实 Native 结果、同一比较判据、作者基于结果选择并实际更新/保留 Plan，最后受影响复审。六项能力与正式生产要求不缩小。

## 成本、完成度、暂停边界

36–40 共361068 units；四次可定价请求估USD0.029369634；37的失败回执缺modelVersion，定价未知保留，非零。目录累计40次/2556376 units，已知估USD0.252282750，另含37及旧未知费用；不是整个项目总账或供应商实际账单。

T27 5/6；T23 33/36；相关余4片 S272/S248/S249/S250；工程11/12，正式 Plan0/6、新局0/12，不因局部代码/前审状态增加。旧生产保持暂停，无安装/删除/提交/子代理。

`harnessLoopUsed:true`；StarCraft；路由 local design→deterministic intent→independent review；实际选择由模型输出，编译分支由 Host 提供。无UI操作、战史/策略Skill/训练真值提升。r11/r12误绿均须被当成历史错误证据而非下一步执行授权。
