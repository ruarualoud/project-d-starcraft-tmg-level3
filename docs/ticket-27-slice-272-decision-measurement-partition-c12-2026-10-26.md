# T27 / S272：可执行判据、真实工具测量与错误前审

2026-10-26 17:05。所属 P1/P2/P3/P5；本轮是进展，不是最终产物完成。

## 当前结论

前后审核共用文本表还不够。本轮已把数值／布尔分支改为确定性分区、将观测绑定到真实工具返回指标，并复现和拦截第二版真实前审的误放行。**仍未获得一个已执行、能支持策略取舍的合格实验，更未完成正式 Plan。**

T27 5/6、T23 33/36；相关剩余 S272/S248/S249/S250 四片；工程11/12、正式Plan 0/6、对局0/12不变。原 A/B、原 B r23/event12227均未修改／恢复；未提交、安装、删文件、更新官方数据或创建子代理。

## 本轮代码与作用

1. `roster-comparison-decision-test-v1.mjs`：新设计用 decisionTest v2。一项主测量、一种量纲、方向、非负容差及作者理由；工程生成互斥且覆盖有效结果的支持／反驳／无差异分支。未知、错量纲、错类型、非有限数没有分支。布尔表明确列出四个组合，不能把“更少损失”与 higher=true 混同。不是自动策略评分。
2. `roster-tool-proof-scope-v1.mjs`：测量清单来自实际 compare_observations 合同的指标／量纲／支持来源，不靠模型填字段名。普通场景构造不能自称伤亡测量；精简工具目录必须按原件引用解析，不得当完整合同。
3. `roster-comparison-participant-preflight-v1.mjs`、`roster-comparison-purpose-v1.mjs`：模型提交和正常产品准入都检查具体操作、查询种类、测量指标及类型／单位。旧文本设计仍可读，但不能凭旧绿灯执行新实验。
4. `roster-comparison-observation-v1.mjs`、`roster-measured-comparison-v1.mjs`、`roster-workflow-laboratory-v1.mjs`：同一设计随步骤传递，正常比较器读取原观测；只有正确两臂、同一设计和预声明指标／判据才能算结果分支。缓存原始观测不保存调用方的策略结论；新调用方重新绑定。场景控制与机制时机仍未自动证明。
5. `roster-comparison-stage-ownership-v1.mjs`、`roster-decision-workspace-run-v1.mjs`、`roster-workflow-read-role-v1.mjs`：设计／前审职责更新。已知工具选择约束属于方法或作者选择，不应变成反复查询的未知事实。新设计响应合同1.2.0；模型仍选择假设、场景、方向和有依据的阈值。
6. `output-contract-registry-v1.mjs`：修注册器不支持标准JSON有限小数类型的来源缺口；整数分支不变。没有为了绕开验证把数值改成字符串。
7. `run-slice272-decision-test-proof-c12.mjs`：同目录保存设计修订与全部旧调用；修复使用显示目录代替完整工具原件的问题。最后已改用正常产品的 Provider Boundary，并持久化事件与失败输出引用。此最后接线只完成异常注入，尚无修后新真实调用。

## 定点验收（不重跑无关门）

- 判据门：`slice272-decision-discriminant-c12-sHB9KV`复现旧设计仍被接收；之后发现严格Schema要求全部字段明确可空、注册器不支持number、非有限注入先触发hash错误。均来源修复；`UEsDUt/result.json`汇总通过，已通过子项复用，最后只补非有限数项。中间失败保留：9sNSdH、xecD1m、LvQ4uZ。
- 实际误放行门：`slice272-measurement-offer-c12-QiXITh`真实RED；WIVMFR发现测试／证明入口使用精简目录导致合法指标缺失。读取真实完整原件后，`XtGH2t/result.json`唯一有效GREEN：实际错误设计拒绝，合法指标仅通过地址检查，假字段／量纲／类型拒绝；布尔反例可确定重算。
- Provider边界：`slice272-proof-provider-boundary-c12-7OBDQB/result.json`在同一次注入中复现旧直连丢失错误返回，再验证共享产品边界保存原始失败／已知用量并返回completed_invalid给既有纠错。**注入文本不是第15条真实回复，不能据此说旧回复已恢复。**

以上0真实Provider／Native／原生产写；真实证明单独列账。最初的v1合同绿灯只说明当时的合同，不能替代v2或真实策略验收。

## 真实模型步骤与结果

同一目录：`build/slice272-decision-test-proof-c12-HKuUk3`。`request-N.json`含脱敏输入、Provider指令、实际编码内容；`reply-N.json`保留实际公开回复及用量。无隐含思维链。

| 请求 | 实际操作／结果 | 是否策略证明 |
|---|---|---|
| 1–6（上轮） | 设计、两次自动纠错、前审review_required | 否 |
| 7 | 作者读来源 | 否 |
| 8–10 | 提交修订；布尔容差／工具查询标识经反馈纠正；形成r2设计 | 否 |
| 11–12 | 独立前审读取、给出accepted | **人工确认误放行** |
| 13–14 | r3作者读取规则与具体工具合同 | 否 |
| 15 | 已发出，返回解析失败；隔离入口未接产品失败回调，原始失败回复／用量未落盘 | 未得结果，不补造 |

r2的具体错误：

- 干预为 Concussive Shells 减速，想证明反冲锋价值；却把两边“已成功冲锋”固定为前提，切断它试图验证的机制。
- 主测量声明 `scenario` 产生 IMPACT 模型损失；该操作只构造条件场景，不能返回这个战斗测量。
- `direction=higher`、被测布尔量“发生模型损失”，实际支持的是备选损失更多。前审却称当前true／备选false支持备选，方向颠倒。
- 仍未确定唯一攻击单位，仍混入Goliath在冲锋前输出等时机假设；文字批准不能证明这些交互合法。

`result-revision2-12.json`中的accepted是当时自动门的原始输出，保留但**不得使用为执行授权**；当前来源能力门已能拒绝它。没有运行该实验。

r3终态：PID36956，08:54:48Z exit1。工作 `decision-test-proof:design:r3` 为needs_repair，pending原请求`66bf6dd4…`，错误`ROSTER_WORKSPACE_OUTPUT_UNPARSEABLE`。不能据缺失原文推断具体语法错误，不能将其算作审查不收敛或已完成答复。所有隔离证明进程已终态；无后台等待。

## 用量

本轮成功保存8次回复（7–14），409,314 units，按冻结价估算USD0.079436796。证明目录累计14次已知回复，697,450 units，估算USD0.146429940。第15条已发送但用量／费用未知，单列且不重置；估算不是服务商账单。本轮没有重发第15条。

## 尚缺什么与下一步

1. **P2/P5：设计不可实现时的明确返回。**当前设计角色finish必须交一个完整purpose，与“遇真实能力缺口就报告”提示冲突。不能逼它换字段或偷偷换实验来通过。应增加结构化“具体能力缺口／当前没有有效比较点”返回战略作者，保存原问题且不计策略证明；作者选择补工具或另立有意义的假设。不得自动永久重试，也不能以这个返回发布最终Plan。
2. **P3：补足实际需要的确定性测量。**目前可执行的数值比较投影来自已有单次攻击四指标；这不是全工具／全策略完备声明。冲锋成功／IMPACT、路线与控点等若是必要比较，必须补相应同Native来源的测量适配，不得把它们改写成一个不相关的伤害比较。先明确实际缺什么，不重写Rules。
3. **P5：第15条原回复不可恢复。**已修正确产品边界，但没有原失败事件，不能伪造原生回执、费用或清pending。保留旧停止证据；下一次真实执行须走产品边界，并明确是新调用而非恢复已拿到的旧答案。第三版设计尚未完成；不自动开启第四轮语义审核。
4. 真正通过准入的设计才进入有限实验、来源核验、战略采纳与受影响复审，再完成A固定表／B联合表Plan正式生成和P6报告。当前不能拿工程绿灯代替能力4。

`harnessLoopUsed=true`；targetGames=StarCraft；promptPackRoutes=local_comparison_design/final_review；harnessToolsCalled=本轮真实角色只读证据；uiTraceEvidence=无；agentDecisionEvidence=原始request/reply及r2误审；memoryTraceEvidence=未晋级；trainingTraceCandidates=无；trainingTruth=false。撤销／降级标准：工具无法返回声明观测、控制条件消去干预机制、决策方向与收益解释不一致，均不接受策略结论。
