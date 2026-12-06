# T27 / S272 / C10：分角色输入与局部纠错投递

日期：2026-10-25。所属 P2。限定工程门通过，真实新鲜生成和模型策略效果仍待 C12。

## 本次查明的问题

现有流程已区分战略作者、事实方法、事实汇总、Teach 和审核角色，并已有逐 check 的审核纠错协议。本次不是重建另一个调度器。

实际旧审核纠错请求 `b41737de…` 暴露两个投递缺口：

- 202 条精确读值中，201 条来自 3 份回执。每个 JSON 子字段都重复来源身份／条件等元数据。已有无损分组格式只接在比较控制分支，其他角色未使用。
- 作者与事实角色有职责范围投影，但局部审核纠错仍直接携带完整来源目录和全局背景。输出已要求“只修 check”，输入却未明确区分当前修复材料与可检索背景。

完整请求约 68.6 万字符，其中宿主 `roleCommunication` 映射约 43.2 万字符，**不是发给模型的正文**。本报告只比较 `promptNodes + userMessage + responseFormat`，不把宿主字段缩减冒充 Token 节约。

## 修复

1. 在所有角色共用的新请求封装入口使用现有 `shared_metadata_v1`。只合并重复元数据，完整保留每个值、指针、原顺序、来源、条件、状态、未知／null 和扩展字段。
2. 已分组请求保持原样，重复投影不能清空读值或改变请求身份。缺失 `value` 字段保持缺失，不补成 `undefined`、null 或 0。
3. 局部审核纠错有自己的 `review_correction_context`。当前问题、主张、审核义务、配置／证明材料、精确读值、原被拒回复及两类错误仍保留。
4. 背景目录／全局上下文保存在不可变原请求中，提供同一产品 reader 可读取的精确指针；不摘要掉正文、不撤销证据、不中断必要查证。
5. 正常审核没有纠错反馈时不进入纠错职责投影。旧已发请求、在途重试和旧回复复验继续使用原保存请求；新封装只用于新请求。

没有改模型选择、战略偏好、工具事实、规则器、输出审核标准或原始付费记录。角色职责保持：作者决定军表／Plan，事实方法取得局部观察，汇总保留范围，Teach 提出可检验质疑，审核评估来源与义务；纠错不是新一轮战略设计。

## 定点证明

命令：`node scripts/verify-slice272-role-delivery-c10.mjs`。

- [EUdpFL 有效 RED](../build/slice272-convergence-c10-role-delivery-EUdpFL/result.json)：真实请求在共享封装后仍没有既有分组格式。
- [TAvjJN 唯一 GREEN](../build/slice272-convergence-c10-role-delivery-TAvjJN/result.json)：修后四组定点检查通过，无旧门重跑。

| 验证 | 实际结果 |
|---|---|
| 原始 202 条读值往返 | 归并为 4 组，解码后逐值、逐字段、顺序完全相同。 |
| 五类角色的共享投递 | 使用同一编码；重复投影幂等。这里为明确标注的角色变体，不是五次真实模型调用。 |
| 缺件／null／历史来源／未知扩展字段 | 各自保留，不当作 0、当前事实或已批准结论。 |
| 背景原件可读取 | 经实际文件存储及产品 `read_evidence`，每个延迟指针逐值取回；不存在的地址仍返回 `path_missing`。 |
| 当前局部修复材料 | 问题、主张、配置、证明、精确读值、原错误与原回复保持不变。 |
| 同一真实付费修复回复 | 原 `42afa293…` 的结构化输出在新／旧请求上得到完全相同的 check 修订与来源映射。未重发原请求。 |
| 已读检测 | 同一已交付子字段在新／旧请求中判断相同，没有制造新读取义务或误认为整份父对象已读。 |

### 同素材体积

| 模型材料 | 字符数 |
|---|---:|
| 原请求 | 253,052 |
| 仅无损归并来源元数据 | 179,561 |
| 加局部审核职责／背景目录投影 | 158,205 |

减少 **约 37.5% 字符**。这不是实测 Token、费用、延迟或胜率改善；未新调模型。必要值没有靠长度上限截断。

[修改后完整模型材料](../build/slice272-convergence-c10-role-delivery-TAvjJN/prompt-after.json)。真实原请求与回复位于已有 `slice272-product-generation-v645-lqMWaS/workspace/decision-workflows/decision-fb3dd470-df44-4789-9fa7-d30ff4678c6c/artifacts/`，分别为上述完整 hash；均只读使用，不复制隐含思维链。

## Diff 范围

- `roster-comparison-control-command-v1.mjs`：复用既有编码，补共同的读值节点投影和缺失字段保真；比较分支也使用该入口。
- `roster-role-communication-v1.mjs`：所有新角色请求在身份封装前应用共同投影。
- `roster-workflow-correction-context-v1.mjs`：局部审核职责与可回读背景，幂等保留。
- `scripts/verify-slice272-role-delivery-c10.mjs`：上述具体缺陷复现和修后验证。

完整角色执行器／连续产品调度的异常组合仍由 C11 验收；相同旧回复的映射等价不意味着真实模型一定生成相同答案。未声称 Plan 已收敛或策略已改善。

## 总体状态

C01/C02/C03/C05/C06/C08/C09/C10 为 **8/12** 限定工程门；余 C04、C07、C11、C12 **4 项**。下一核对 C07 五个决策出口，再完成 C04 已记录的确定性工具缺口及 C11 整体单步异常链路，满足启动条件后才做 C12 新鲜生成。

B 仍 r23/event12227/0 pending；A 与对局暂停。正式 Plan **0/6**、新局 **0/12**；T27 **5/6**、T23 **33/36**，相关余 **4 Slice**。没有新 Provider／Native 调用、原生产写入、网络、安装、清理、子代理或 Git 提交；两个定点进程已退出。

## Harness 与训练边界

`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[strategy_decision,experiment_planner,fact_summary,local_teach,final_review]`；`harnessToolsCalled=[read_evidence]`。

`uiTraceEvidence=[]`；`agentDecisionEvidence=[原b417请求与42af结构化公开回复，只读]`；`memoryTraceEvidence=[]`；`trainingTraceCandidates=[]`。

`rollbackOrDemotionRules=若任一原值／状态／原问题丢失、延迟指针不可读，或新请求身份与实际投递不一致，撤销对应门结论；不据字符减少推广新Skill或宣称策略无损`。

`userVisibleChecks=同素材体积、逐值往返、真实修复回复映射及产品读回结果；最终生成报告仍待C12`。
