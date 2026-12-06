# T27 / S272 / C07：决定出口与比较终审

日期：2026-10-25。C07 限定工程门完成；C11 连续产品调度、C12 新鲜模型生成未完成。本报告不是正式 Plan／策略提升证明。

## 本轮发现与修复

比较周期原先对 `retain` 检查必要调查，却把 `outcome.applied === true` 直接当作作者已完成取舍。一个联合提交可以同时保留下一项必要查询，因此“保存成功”不等于“比较决定完成”。另一个同源问题是比较审核只绑定 Plan 版本，后来的保留决定不升版时可能借用旧决定的审核。

现改为：

1. 读取**同一已保存决定**的必要事实、作者待选项、调查授权、重设计和工程阻塞，生成非终态 `decisionExit`。不改原问题、结果、军表或 Plan。
2. 最新决定有待办时不退回较早的已完成保留，也不因已写入草案就派比较终审。调查仍由原 Run 同步器负责；重设计和工程阻塞使用既有负责人，不创建第二个调度器。
3. 一个比较通过必须绑定其实际作者 `workId + outcomeRef`。同版本新决定不能借旧审批。
4. 新决定已完成且只缺其审核时，直接排对应审核，不再要求作者重写一次；原审核轮数不清零。

修改范围：`packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs`。本轮没有改战略偏好、模型、工具事实、规则或 Skill。

## 五个出口的证据

| 出口 | 当前行为 | 已有／本轮证据 |
|---|---|---|
| 采纳 | 可联合改表／Plan；提交后有必要待办则不算终态；完成后需其对应比较审核 | C06 实际提交与恢复门、本轮 MB7eYq 的采纳分支。这里只证明工程控制，不证明选择更优 |
| 保留并结束 | 不强迫改表；经过限定独立审核可以结束可选比较；必要事实不能因此删除 | C08、v969 实际 `optional_comparison_closed` 原件；本轮保留分支 |
| 推翻假设／拒绝备选 | 来源与范围内的反证可以支持作者保留方案，不要求为演示进展而改表；仍需独立比较审核 | 本轮保留／反证注入分支；Host 不从理由关键词推断“反证成功”，模型语义效果仍待 C12 |
| 不同必要调查 | 新查询保留原问题；写入草案不代表调查完成；不会落回旧保留或提前终审 | 前一 C07 真实执行器注入的不同查询出口；本轮待调查提交／旧决定回落检查 |
| 工程／外部能力阻塞 | 明确交回负责人，产品不普通派工；声明缺能力不等于已证明缺能力 | 前一 C07 产品正常／冷恢复 blocker 门；本轮比较周期也保持非终态 |

前一交付及逐项结果见 [C07 责任交接](ticket-27-slice-272-c07-capability-owner-return-2026-10-25.md)。本轮不重跑那些已通过门。

## 本轮验证轨迹

脚本：`scripts/verify-slice272-comparison-decision-exit-c07.mjs`。使用明确标注的最小控制夹具，审核／作者结果均为注入，**不是原生测量或实际模型生成**。

| 顺序 | 结果 |
|---|---|
| iCPBfP | 夹具错误：把义务对象而非 `checkId` 字符串放入 check；未构成产品 RED。只读诊断后修夹具 |
| [I8ffCE](../build/slice272-convergence-c07-decision-exit-I8ffCE/result.json) | 有效 RED：已提交但待必要查询的决定被判 `ownerReturned=true` |
| [Nc5u0q](../build/slice272-convergence-c07-decision-exit-Nc5u0q/result.json) | 修后前五条断言通过；随后测试把只读 `readArtifact` 错计成派工，失败于测试记录 |
| [MB7eYq](../build/slice272-convergence-c07-decision-exit-MB7eYq/result.json) | 仅续未过部分：四组出口／绑定检查通过；前五断言不重跑。夹具重新构造不产生模型或规则执行 |
| [Wj6QXk](../build/slice272-convergence-c07-decision-exit-Wj6QXk/result.json) | 单独新边 RED：同版本新决定缺审核时竟又 `requestDecision` |
| [9RM7qA](../build/slice272-convergence-c07-decision-exit-9RM7qA/result.json) | 仅该边一次 GREEN：改派 `requestStrategicComparisonReview`，引用新决定，轮数 1→2 而非清零 |

后一个命令使用 `owner-rebinding` 参数，未运行前四组。没有重跑任何既有成功门。所有进程已退出；0 Provider、0 Native、0 原生产写入。

这些检查调用实际 cycle assessor／调度函数，但没有假称走完连续产品旅程。C11 仍须检查实际上层调度、保存／恢复及异常组合；C12 才能证明真实模型是否收敛。

## C04 新查明的边界

`roster-experiment-scope-v1.mjs` 的实际执行器明确禁止 `successor.round !== parent.round`。因此 TG06 不只是忘记暴露某个跨轮工具，而与现有实验授权边界冲突。已向用户提出两个选项：严格限定单单位／目标／回合上限的条件时序实验，或维持当前动作／几何范围。未改这条边界，未隐式 pass、重置回合或模拟整场；也没有把当前一步结果冒充最早到达。

## 总体与下一步

C01/C02/C03/C05/C06/C07/C08/C09/C10 限定工程门 **9/12**，剩 **C04、C11、C12**。C04 跨轮范围待决定，其余工程工作可继续。下一做 C11 连续产品单步异常链路，不启动旧 A/B。

正式 Plan **0/6**，新对局 **0/12**；T27 **5/6**、T23 **33/36**，相关余 S272/S248/S249/S250 共 **4 Slice**。原 B r23/event12227 的暂停指令未改，无生产写；未通过这些离线夹具重新核验其完整状态。没有网络、安装、清理、子代理或 Git 提交。

`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[strategy_decision,experiment_planner,final_review]`；`harnessToolsCalled=[]`；`uiTraceEvidence=[]`；`agentDecisionEvidence=[explicit_injected_control_fixture]`；`memoryTraceEvidence=[]`；`trainingTraceCandidates=[]`。

`rollbackOrDemotionRules=若新决定借用旧审核、待调查被判完成、或同一决定重复派作者，则撤销对应工程门；不以门通过推广策略/Skill`。

`userVisibleChecks=五出口对应证据、必要待办保留、实际审核身份、已有轮数保留；完整新鲜生成仍未交付`。
