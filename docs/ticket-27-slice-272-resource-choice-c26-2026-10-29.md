# T27/S272 P4/P5：资源取舍评价 C26

日期：2026-10-29。实际运行证据，不是整项准出报告。

## 本轮交付和范围

- 修复 B 暴露、C 又实际复现的资源取舍漏审：正确预算、选择是否已声明、选择依据是否充分，分成三个判断维度。
- 作者、局部 Teach、组件审核通过同一产品角色入口接收同一评价标准。事实实验角色和无关审核域不接收这项战略评价职责。
- 不增加模型回复字段，不用关键词自动改判，不强制花光气、不代选卡牌、不要求穷举最优。原审核、原付费回复和已 accepted B 保留不变。
- C/D 安全完成当前操作后，同版代码从原工作流继续。新房间/对局为零。

## 具体失败，不是费用计算错误

C r10 的原审核 `630d25bc85e70d48e0e1d4a392284ce02060d7c2991e99be0bab94c8c52df089`：

1. 正确读到2000矿、145/200气、55气作废。
2. 明说 Plan 没有比较具体气体备选。
3. 却把问题标为 `authored_choice`，再以“没有来源把替代购买排为必要”给 `supported`。

这混淆了“工具没有排名”和“作者已给出充分取舍”。B 的150/200气同样缺少剩余50气的机会成本解释。

新标准分别要求：

| 判断 | 依据 | 不足时交给谁 |
|---|---|---|
| 预算事实 | 当前原生审表、真实价格/槽位/规则 | 缺具体事实才交事实查询 |
| 已有选择 | 当前 Plan 真实声明 | 没有声明交作者，而非工具 |
| 取舍质量 | 相关备选、实际用途/条件、收益和代价 | 已声明但理由不足仍交作者修订 |

允许合理地保留剩气。可用定性条件论证；声称量化收益才需要匹配测量。查看有界相关菜单后没有适用选项，也可以明确说明范围和理由，不能从“尚未比较”推导“不值得买”。

## 定点工程验证（已过，不重跑）

- 真实反例 RED：[Dp0LaL](../build/slice272-resource-choice-c26-Dp0LaL/result.json)。
- 修改后一次 GREEN：[CMPHJQ](../build/slice272-resource-choice-c26-CMPHJQ/result.json)。
- B/C真实冻结产物，经真正 `createRosterWorkflowReadRoleExecutorV1` 构造请求，证明预算、评价合同和角色范围实际进入发送口；0模型、0原生实验、0原工作流写入。
- [B请求](../build/slice272-resource-choice-c26-CMPHJQ/B-request.json)／[C请求](../build/slice272-resource-choice-c26-CMPHJQ/C-request.json)。
- 此门只证明接线，模型是否理解另用下面的真实记录证明。

## 真实 C 已改变审核行为

原工作流：`build/slice272-product-generation-v645-4NftZx`。

- 新请求：`9693f36c63a43ee02caf6f380d75a3be0bfa8a5c295a7b2acac9d7b0324272f3`，包含 `resource_allocation_decision_contract`。
- 实际回复处理结果：`85d5effd078558de8406a24090f7ba99178790414b6a5dae3e19a4b2c976d2ab`。
- `resource_allocation` 真实返回 **requires_revision**：不能用“无来源证明更好”解释55气作废；审核器从原菜单引用具体候选，如40气的Proxy/Dropship/Supply Depot、25气的Engineering Bay/Orbital Command，要求作者比较实际用途。
- 未让工具替作者排名；后继 `review-resolution:r12:component_choices` 已由产品自动入队。作者最终怎样取舍、是否改表/Plan仍待，不能把拒绝旧错误视为策略优化已经成功。
- C之前真实r10→r11补伤亡后果及摘要，r11→r12修正部署中错误的“两大Marine”以及漏掉三单位的激活顺序；仍2000矿145气，军表未变。

## B 隔离复核与运行边界

`run-slice272-resource-review-c26.mjs` 仅把 B r5 作为只读输入，使用同产品 Core、证据读取、角色执行器和安全 Flash 适配器完成单个资源审核，不运行另一套军表生成器，不调用原生实验、不发布 Plan。

- 首次 `VyVM0R` 因诊断客户端未正式入队，0模型后结束；不是模型失败或验证通过。
- `Gvt0fO` 已发真实读取请求：15,866输入＋157输出＝16,023 tokens。诊断客户端漏接 `continue_work`，保存到 `needs_model_choice`，没有重复付费首请求。
- 已接产品既有 `canContinue → continue_work → run_ready`，从同 Gvt0fO 断点继续，原账和原报告保留。实际最终结论待续记。
- 这些是隔离诊断脚本的两处接线修正，未修改生产调度。不得把原 B 的 accepted 状态当新资源审查已通过。

## 原断点和剩余任务

旧 C38173/D34023 均明确 `finished/stopRequested=true` 且进程不存在。新 C50955/D50962，日志各 `runtime-resource-choice-c26-20261029.log`。PID仅定位线索，恢复前必须探活。

D真实r12→r13新增Barracks＋小Marauder，1030→1180矿；r13→r14选择已审升级组合到1240矿、25气，5单位，仍缺760矿。模型自己选择并原生提交，未手工补表。

正式 accepted 仍2/6，T27 5/6、T23 33/36；关联余S272/S248/S249/S250四片，新对局0/12。B资源重新论证、C/D完整产出、E/F、策略比较和完整中文逐步报告均未因此完成。

## 本次代码及可观察边界

- `roster-workflow-readiness-v1.mjs`：共享三维评价和正反校准示例。
- `roster-workflow-read-role-v1.mjs`：按职责接入真实请求，不改旧请求/输出。
- 一个具体反例的定点脚本，一个只读实际复核脚本；没有无关测试或全量构建。
- harnessLoopUsed: true；targetGames: StarCraft TMG。
- promptPackRoutes: strategy_decision / local_teach / final_review，仅相关资源职责。
- harnessToolsCalled: 原工作流Builder；B隔离只读取真实证据，不伪造原生回执。
- uiTraceEvidence: 本轮无新浏览器验收；C/D仍同Web/App产品HTTP入口。
- agentDecisionEvidence: 上述真实请求、结果及原联合提交；不含隐藏思维链。
- memoryTraceEvidence: 原事件、证据、费用和新版请求保留；不写真实对局记忆。
- trainingTraceCandidates: trainingTruth=false。
- rollbackOrDemotionRules: 若变成强制花气、反复无新信息索证或要求工具排名，停该重复分支修合同，不增加轮次掩盖。
- userVisibleChecks: C真实审核已指出机会成本缺口；最终作者修订及B复核结果尚待。
