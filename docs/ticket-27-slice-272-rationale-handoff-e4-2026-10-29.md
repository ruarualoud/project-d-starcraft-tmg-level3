# T27 / S272：理由不足的责任交接——工程单步记录

## 结论与边界

已通过的是**确定性回作者→作者读Plan→保留落盘→独立复审仍可拒绝→冷恢复**，不是B资源取舍已合理，也不是新军表/Plan已验收。B r8、C r14、D r18仍暂停真实调用。

来源使用B真实草案`535b9d3dd57de28f9ab1abdc6f5a85c0d78e631d9dce28d6f5a068815ee1774c`、现有Native审表和证据目录。审核结论与作者回答均为标注的工程注入，调度、读取、结果保存、审核准出和冷重建走同一产品Run/core/角色实现。

## 数据传递及实际步骤

| 步骤 | 实际输入与操作 | 输出/负责方 | 本次观察 |
|---|---|---|---|
| 1 指出缺口 | 注入审核`requires_revision`，问题分类仍为`authored_choice`：作者已经选择但理由不足 | Host保留原问题、理由、来源，形成`author_rationale_revision` | 修前错误发给事实模型；修后0事实模型，typed回作者 |
| 2 父级汇合 | 原审核及Host回交＋当前完整军表/Plan＋固定/可改权限 | 产品建立`review-resolution:r8:decision` | 未让事实角色决定买卡、没有自动改Plan |
| 3 先读原文 | 作者注入`read`，使用实际紧凑目录编号1107读取当前`publicSummaryText` | 原文由实际证据读取器返回，状态为`needs_model_choice` | 使用的是编号接口，不让模型填写内部hash或回执 |
| 4 作出选择 | 作者注入`retain`，明确不宣称理由缺口已解决 | 实际作者结果保存，生成非修订`draftOutcomeRef`，草案仍r8 | 保留不等于审查通过；只安排受影响组件域复审 |
| 5 独立复审 | 注入同一理由仍不充分的复审 | `resource_allocation/requires_revision`；`readyForRelease=false` | 未清除未解项，未强制购买，也未批准Plan |
| 6 冷恢复 | 同一隔离持久化状态重建Run，保持停止边界 | 已保存作者/复审可读，未重复模型调用 | 草案ref未变，不执行下一轮调查 |

这段验证只有“理由仍不足”的负向闭环。正面补理由/改表及完整混合事实调查不在本次通过范围。

## Prompt、回复与断点

- [修前错误事实请求及RED结果](../build/slice272-rationale-handoff-e4-xFS1eN/result.json)。
- [修后已过前缀与夹具异常](../build/slice272-rationale-handoff-e4-uPBGi8/result.json)：夹具误以内部id检索只暴露number的目录，在返回作者回复前断言失败；不是Provider或业务语义失败。
- [作者第一次请求：读取当前Plan](../build/slice272-rationale-handoff-e4-hPlOQL/request-1.json)。
- [作者第二次请求：收到读取结果后作决定](../build/slice272-rationale-handoff-e4-hPlOQL/request-2.json)。
- [受影响域复审请求](../build/slice272-rationale-handoff-e4-hPlOQL/request-3.json)。
- [逐步状态、校验结果及注入计数](../build/slice272-rationale-handoff-e4-hPlOQL/result.json)。
- [精确隔离状态和派生回复](../build/slice272-rationale-handoff-e4-hPlOQL/checkpoint.json)。回复正文位于其`derivedArtifacts`，原件未修改。

第二段仅复用已通过的owner前缀，不重跑。新隔离夹具排除未产生回复的断言work，让产品重建作者；旧失败原样保留。这不是原生产中断自动恢复的证据，不得与真正Provider重发混淆。

## 源码与剩余交付

修改两处共享边界：问题路由`roster-workflow-question-routing-v1.mjs`及作者职责`roster-workflow-strategy-owner-context-v1.mjs`；新增复现脚本`debug-slice272-rationale-handoff-e4.mjs`。没有改规则、军表数值或策略偏好，未运行无关测试/全量构建。

下一交付：把“事实正确／选择存在／理由充分”的独立评价落实到可观察输出合同，避免只有prompt说明而输出一个总标签；随后补正面修订、联合提交及其复审。所有涉及角色/数据传递的新增环节仍须先离线工程单步，再真实调用。

验收元数据：`harnessLoopUsed=true`；`targetGames=[starcraft_tmg]`；本次prompt路径为同产品策略作者/最终审核，事实角色由Host确定性交回；外部Provider=0、Native新执行=0、生产写=0、UI未执行。注入不入训练/Skill/正式记忆，不展示隐藏思维链。若出现无权改表、事实被当批准或未知项消失，应保持真实流程停止并修边界。

整体计数不变：T27 5/6、T23 33/36；历史A/B 2/6但B质量修订待；相关余S272/S248/S249/S250四片，新对局0/12。
