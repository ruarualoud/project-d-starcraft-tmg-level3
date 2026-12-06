# T27 / S272 P2/P3/P4/P5：机制分项审核与战略责任回交

## 当前结论

两项工程缺口已实际复现并修正：聚合审核漏看具体机制；审核要求战略作者重述问题后，调度没有回交。真实模型验证确认新审核识别了 r13 错误，且原战略作者通过产品入口收到退回。

**策略比较尚未完成。** 作者返回仍把固有反应写成20矿可购买升级，并继续提出不能支撑所称投资比较的两臂；因此不启动 r14、不执行实验、不把回交成功当策略收敛。原 A/B、B r23/event12227、正式对局均未恢复。

## 真实过程

| 环节 | 输入与实际操作 | 结果与边界 |
|---|---|---|
| 错误准入复现 | 使用原 r13 设计和原审核，调用共同产品前审准入 | `qgjZfD` 复现 accepted；原审核只做四项聚合判断，没有逐机制来源或原委派覆盖检查 |
| 修正共用合同 | 原机制原文逐条列入同一审核清单；绑定相同 Native 单位/能力来源；单独比较原作者选择和实验变化因素 | 不改原文、不推导另一个规则公式，不凭关键词决定真伪 |
| 定点修后验证 | `PzbCOb` 一次通过 | 漏项/重复/否定/换绑拒绝；完整注入判定只证明路由，不证明语义正确；原断点字节不变 |
| 实际审核45–46 | 同一 r13，模型先读原件，再分项判断；没有新设计、Native 或对局 | 46明确拒绝机制步骤2、步骤4及委派范围覆盖，并将总体价值判断退回 |
| 责任转交复现 | 原46审核要求战略作者重述，而产品进度器仍只停在设计状态 | `BTmLwI` RED：预期一次作者回交、实际0次 |
| 回交修正及验证 | 明确 delegated_choice_coverage 失败且有 author_decision 时，正常产品 requestDecision 接手一次 | `onmyXN` 一次GREEN；幂等、已有运行角色或不允许决策时不抢跑；不增加设计次数、不自动执行 |
| 实际作者47–48 | 同一产品进度器调度；47尝试完成，引用资料通过现有读取交接补送后48返回 | 收到原审核并承认部分错误，但仍提出20矿购买Concussive Shells及不匹配的投资比较。军表/Plan保留，未执行新设计 |

上述实际返回全部位于 `build/slice272-native-design-owner-c12-FgFdWQ`，保留 `request-45.json` 至 `request-48.json` 的完整脱敏输入和对应原回复。这里只报告公开理由，不导出隐藏思维链。

## 实际被识别的矛盾

1. 18模型 Raptor 的冻结解析资料为 multiModelInches=5、singleModelInches=9；设计却写 D6+9 / 减速后7。审核现在明确拒绝这条机械前提。
2. 设计写 Goliath 在冲锋结束前射击、Medic减伤，未建立该场景中这些动作的合法时机；不能把它们当已经保证发生的控制条件。
3. 原问题是Goliath/Medic与Marauder的反冲锋依赖或投资取舍；两臂却保持参与者和位置，只切换反应。这样的结果不能排名未变化的单位投资。

这三项来自真实审核46，不是手改模型输出。该审核返回 `requires_revision`；共享准入实际为 `preflight_not_accepted`，旧误绿未被删除。

## 作者仍未解决的问题

真实48仍说“20矿购买Concussive Shells”。同一冻结 Native 来源将它定义为固有的1CP反应；20矿不是这个能力的购买代价。作者虽然复述了范围错误，所请求的两臂仍保持Goliath/Medic相同，仅改变反应，却继续声称比较投资。因此作者的新命令**不可视为有效设计方向**。

新作者结果 `2a6fb6da4e1ef63c9ff7728381c70a23201bed2d357c7f9cdcaf0483fef5bdee`；保留结果 `e9a9f8132c63cea7a2ce08219166f69a4b39cf3faad2fff3db7204eb9102d566`。不是最终军表或新生产Plan。

输入规模也已定点记录：request47为386223字符，request48为422719字符。47内 currentToolCapabilities 114533字符，budgetOptions/currentBudgetOptions分别34732/33629字符，wholeDraft15037字符。错误原因不能只归为网络或字段：同一角色仍面对大份通用上下文和历史错误理由，且自由文本改题并没有源绑定的实际选项合同。这里只确认输入构成和实际错误，尚未用对照证明单一因果。

下一最小交付：P2/P4战略作者的局部取舍输入/输出，明确实际可选项及Native来源/代价；按需读取其他选择与证据，阻止错误购买前提再次下放。保留原问题和当前完整Plan，不手写作者的新策略、不静默把投资问题改成反应问题。以48真实错答做针对性验收，再推进真正有价值的比较。

## 本轮文件差异

- `roster-comparison-grounding-v1.mjs`：共享原文主张清单、同源事实、原委派覆盖，以及明确范围退回的责任判定。
- `roster-comparison-purpose-v1.mjs`：前审准入按同一清单逐项核对；旧缺少该合同的前审只允许一次原设计重审。
- `roster-decision-workspace-run-v1.mjs`：公共产品前审入口绑定该清单，不能只修实验脚本。
- `roster-hypothesis-cycle-v1.mjs`：范围错误回到战略作者一次；不再只停住或继续向设计者重试。
- `verify-slice272-mechanism-grounding-c12*.mjs`、`verify-slice272-comparison-owner-return-c12.mjs`：针对两条实际bug的红绿回归，未跑其他既有门。
- `run-slice272-native-design-owner-c12.mjs`：仅客户端增加同设计重审和正常产品责任回交两种有界验证入口。

未改变规则器、军表、原Plan、冻结数据、原生产计数。未安装、未提交、未清理记录、未启用子代理。

## 用量、当前停止点与总体进度

45–48新增363785 units；已知估算USD0.035476464。此隔离目录累计48请求、3189148 units、已知估算USD0.316055364，加请求37及更早未知费用；不当作发票或完整项目总账。

PID2483于00:09、PID5490于00:14正常退出，均已保存结果，不是后台等待。停止点为原r13退回后的作者48；**不要自动推进其错误的r14请求。** 这是已知作者取舍源绑定缺口，不需要重放45–46审核或上述已通过门。

T27 5/6、T23 33/36、相关剩余S272/S248/S249/S250共4片；工程11/12、正式Plan0/6、新对局0/12不变。仅本轮两项局部工程验收完成，未完成P4/P5/P6及六项总体能力证明。

Harness记录：harnessLoopUsed=true；targetGames=StarCraft；promptPackRoutes=roster_workflow_final_review/roster_workflow_strategy_decision；harnessToolsCalled=同产品资料读取/前审/调度/保留操作；uiTraceEvidence=无，本轮未测UI；agentDecisionEvidence=request/reply45–48；memoryTraceEvidence=保留原工作流与来源，不写真实对局记忆；trainingTraceCandidates=无；rollbackOrDemotionRules=旧聚合前审不授权执行，错误作者请求不启动实验；userVisibleChecks=本报告及可读真实审核理由。
