# T27 / S272 / C09：固定审核义务与依赖复用

日期：2026-10-25。所属 P2/P5。限定工程门通过；不是新鲜模型生成、策略改善或整个 P5 验收。

## 实际修改

旧调度按 `draftRevision` 选审核结果。仅改变损失预算，也会重新排六个域。现在：

1. 新审核携带版本化域合同：原草案、审核主张路径、固定义务、关闭条件、事实边界与继承问题。审核意见仍由模型提出，不由 Host 判断战略优劣。
2. 调度与最终准出共用一个复用选择器。军表、地图、规则、源版本、相关 Plan 内容、实际已读内容和原件必须仍满足依赖。
3. 保留原 `workId/resultRef`；新增 `appliesToWorkId/reuseProof` 说明适用范围，不复制为假造的新审核，不重签旧结果、不授予训练资格。
4. 新事实、必要问题、新的未通过审核、缺失原件或未知旧合同不沿用旧通过结论。不能确定相关性的新事实目前保守地重开审核，未做文本语义猜测。
5. 发现公开工作流快照不包含读取账。新增只读 `readDependencies(workId)`，只取该工作项的读取记录；不向每个模型请求塞整段读取历史。
6. 未通过的检查携带原审核理由／问题及对应主张路径、关闭条件，继续走既有事实／作者责任链。模型是否真正提出足够具体的质疑仍须 C12 实测。

新审核的依赖按域声明，并额外检查真实读取。默认地图域包含部署、计分、单位用途；对手域包含对手假设、反制、重规划触发、单位用途。若实际又读了损失预算，损失预算变化也会使该域失效。全局摘要、候选军表及其他共享语义变化仍保守重审。

旧审核没有新合同，不追溯加字段或自动批准。已排队／执行中的当前审核不会被旧通过结果替换。新反例触发的是正常审核工作，不是自动改 Plan。

## 定点调试记录

均使用隔离文件存储、明确标注的模型返回注入、已有 Native Builder 审计；真实 Provider、Native 执行、原生产写入均为 **0**。

| 记录 | 结果与含义 |
|---|---|
| [8MJZak](../build/slice272-convergence-c09-review-reuse-8MJZak/result.json) | 夹具缺少完整 mutation 参数；尚未到目标行为，不算缺陷复现。 |
| [YgV4ME](../build/slice272-convergence-c09-review-reuse-YgV4ME/result.json) | 夹具重置草案计数却保留历史 Plan 编号，导致重复 revisionId；只修测试编号，不改原历史。 |
| [LT5yO5](../build/slice272-convergence-c09-review-reuse-LT5yO5/result.json) | 有效 RED：只改损失预算，仍排 6 个审核，而非 4 个受影响审核。 |
| [SHqvfG](../build/slice272-convergence-c09-review-reuse-SHqvfG/result.json) | 首次修后发现真实消费者缺读取账，导致全部保守重审；随后补只读接口。 |
| [eTsmMS](../build/slice272-convergence-c09-review-reuse-eTsmMS/result.json) | 前 8 项通过；最后反例夹具沿用旧输入引用，被 core 正确标为过期，未测到预期新反例。 |
| [PIZ1ir](../build/slice272-convergence-c09-review-reuse-PIZ1ir/result.json) | 仅修最后夹具，复用保存断点，剩余 2 项通过；前 8 项未重跑。 |

复现与初次修后命令：`node scripts/verify-slice272-review-reuse-c09.mjs`。

最后剩余项命令：`node scripts/verify-slice272-review-reuse-c09.mjs build/slice272-convergence-c09-review-reuse-eTsmMS`。

所有进程已退出。按用户此前“明确修复后可追加一次”的授权处理定点修复；没有无代码变化重跑、旧门重跑、扩大次数或真实生成重启。

## 已证明的产品行为

- 局部损失预算变化：4 个受影响审核入队，地图／对手两域复用原件；工作项总数为旧 6 + 新 4，没有假造新的两份审核。
- 相同产品冷恢复：0 重排、2 复用，仍等待其余 4 域；不能提前发布。
- 注入其余 4 域的通过结果后，同产品最终检查可完成 6 域覆盖，且明确其中 2 域来自旧审核。这里是注入验证，**不是正式 Plan 产出**。
- 名义地图域若实际读过损失预算，则取消它的复用。
- 新工具事实、原件不可用、旧合同、规则变化分别取消复用。
- 新的当前域反例使其余域重新审核；该反例的必要事实问题及关闭条件保持，不被旧通过结论遮盖。

`progressFinalReviews` 的自动重排分支也使用同一选择器并补全来源目录、最新修改理由；本门直接实测的是 `requestFinalReviews`、`finalAssessment` 和冷恢复。连续自动调度／实际模型回复消费与异常组合在 C11/C12 验收，不将静态接线当额外实测。

## 文件与范围

- `packages/roster-strategist/roster-review-reuse-v1.mjs`：新增依赖合同／原件复用选择器及失效原因。
- `packages/roster-strategist/roster-workflow-readiness-v1.mjs`：固定义务、影响域、准出引用及问题交接。
- `packages/roster-strategist/roster-decision-workflow-v1.mjs`：按工作项的只读读取账接口。
- `packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs`：产品调度和最终检查接线。
- `scripts/verify-slice272-review-reuse-c09.mjs`：只为本次重复审核缺陷建立的定点复现与剩余项续验。

未改规则器、冻结数据、Skill、军表选择逻辑、模型参数、旧审核正文或暂停断点。没有提交 Git、安装、联网、清理或新建子代理。

## 总体进度与下一项

C01/C02/C03/C05/C06/C08/C09 限定工程门 **7/12**，剩 C04/C07/C10/C11/C12 **5 项**。下一项 C10 分角色输入与纠错投影；C04 仍须补已记录的 TG06 跨回合／最早到达能力，不能用当前局部见证冒充。C07 五出口整体仍未签完。

原 B r23/event12227、A 与对局继续暂停。正式 Plan **0/6**、新局 **0/12**；T27 **5/6**、T23 **33/36**，相关余 **4 Slice**。

## Harness／演进边界

`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[roster_workflow_final_review,roster_workflow_strategy_decision]`；`harnessToolsCalled=[requestFinalReviews,finalAssessment,readDependencies]`。

`uiTraceEvidence=[]`；`agentDecisionEvidence=[显式注入的审核回复及原请求，无真实模型调用]`；`memoryTraceEvidence=[]`；`trainingTraceCandidates=[]`。

`rollbackOrDemotionRules=若漏掉实际读取依赖、忽略新反例或丢失原审核身份，撤销对应门结论；不能用本门证明策略变好`。

`userVisibleChecks=上表保存结果、审核选择记录和准出来源；最终实际中文逐步生成报告仍由C12交付`。
