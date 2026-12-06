# T27 / S272：终审退回 → 作者修订 → 复审的工程证据

2026-10-28。所属 P2/P4/P5；使用 `diagnose` 与 `agentic-harness-evolution-loop`。`harnessLoopUsed=true`、`targetGames=[starcraft]`、`trainingTruth=false`。

## 结论和边界

从上一已通过的 OBDo6n/event2884 继续，实际产品 Run、读取、确定性角色路由、结构化提交及终审接口已走到 **event3497 / 隔离 Plan r4**，六域复审完成。旧来源/回交/到达实验均未重跑，原生产 workflow 字节与开始时一致。

**模型回复是离线注入，不是真实模型战略验收。** 本轮24条注入回复含一条被正确拒绝的无效枚举；Provider0、Native0、生产写0。不得把本轮条件审核、r4安排或 `readyForRelease=true` 当作真实模型策略更优、正式产品发布或 A–F 成品。最终 `acceptanceGranted=false`。

运行结果与恢复闭包：[result.json](../build/slice272-final-review-continuity-c12-7xsCMQ/result.json)、同目录 `isolated-checkpoint.json.gz` 和 `new-artifacts.json.gz`。逐条实际组装的 prompt 和注入公开回复保存在 `step-1-communication.json.gz` 至 `step-24-communication.json.gz`。不包含隐藏思维链。

## 实际走过的步骤

| 边界 | 操作与结果 | 范围 |
|---|---|---|
| event2884 → r3六域审核 | 使用真实当前8支军表和Plan；其中部署仍写“all seven units”，行动顺序只有7支 | 其余域用显式条件夹具验证传输，不替真实审核认证策略 |
| step13 / event3236 | 连续性审核给出 `requires_revision`，问题分类为 `author_decision` | 事实已在表与Plan，不重新派发原生查询 |
| 确定性分流 | `review-resolution:r3:plan_continuity` 返回作者决策请求，再排入 `review-resolution:r3:decision` | 没有事实规划模型调用，也没有重算到达见证 |
| step14 / event3244 | 通过正式结构化修改接口提交 r4 | 军表逐值不变，保留原7队顺序，追加第8队条件安排；其余Plan部分保留 |
| event3275 → 3497 | 显式调用产品 `requestFinalReviews()` 排入r4复审；step15–24完成六域 | 旧审核引用了完整草案，部署修改使该引用依赖变化；不把r3结果冒充r4审核 |

隔离r4草案引用：`1e43716727200b3832107a996cf32e99801515025040d3751ea8e0019e297a4f`。

修订内容：新增大Marine作为中期第二梯队、争点预备队，原前七队次序不变。部署文字纠正为8支；明确“选入军表”不等于“已在场”，进场仍服从实际补给、阶段、部署几何及合法动作。只有marine-1拥有已存单单位到达见证，不声称全军到达或未来VP保证。这是用于测试作者提交的**注入方案**，不是已经证明更好的策略，也没有写回生产。

## 本轮遇到的错误及处理

这些是新调试夹具的错误，**不能计作发现并修好了多个产品缺陷**：

1. 夹具把请求短编号 `q1` 当成原始审核域ID；之后文本匹配又未考虑历史问题包装。最终直接使用请求自带 `roleCommunication.reviewHandles`，不猜编号或改产品协议。已完成前缀不重跑。
2. 夹具错误使用 `contradicted`。产品实际允许 `supported / conditional / needs_evidence / requires_revision`，正确拒绝并给出局部反馈；原失败保存，补交仅改该枚举的回复。夹具新增对实际请求schema的检查，不放宽生产校验。
3. 夹具错误地把r4提交后“尚未显式排入新版本复审”的边界认作无进展。r4已提交，后续仅从该停点调用正常复审入口，没有重演作者提交。

两次由夹具断言抛出的无外调失败，其原pending和失败均保存在隔离 `failureHistory`，带 `offline_fixture_adapter_repaired` 事件；这是已知未调用Provider的测试适配器修正，**不是生产网络故障自动恢复的证明**。历史错误保存在结果的 `previousErrors`。最后r4复审进程52041已结束，最终结果passed。没有安装、联网、删除、提交或开启对局。

## 下一步：已有Teach的战略比较与正式交付

最终实际查询 `assessRosterProductHypothesisCycleV1` 得到：

- cycle：`product:strategy-hypothesis:v1:175207b1a14c4f7d5a82`。
- 已有Teach可用；`status=awaiting_owner`、`ownerReturned=false`、`comparisonResolved=false`。
- 该提案要求有条件比较 Goliath＋Marauder 与 Marauder＋Marine 专用武器的主要反重型分工；不是旧到达调查重开。

下一步应通过产品的战略假设负责人入口消费已存提案，完成有边界的比较/有依据取舍及独立审核，再接正式发布。不重新生成同一Teach、不补造实验结果、不注入已完成的cycle绕过发布条件。工程全链尚未完成，真实模型和生产仍停。

本轮改动仅新增定点脚本 `scripts/debug-slice272-final-review-continuity-c12.mjs` 及报告/当前状态/任务记录；未改产品源码。上一轮三条旧方法控制收尾的产品修复保持有效。

T27 5/6；T23 33/36；相关剩余 S272、S248、S249、S250 四片；正式Plan0/6、新局0/12。长期目标不缩减，不能用这份工程报告替代正式产物。
