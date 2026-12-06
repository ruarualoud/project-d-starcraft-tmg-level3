# T27 / S272 / P2–P5：分项评价与实际Plan提交的工程记录

日期：2026-10-29。真实模型和对局未启动；本报告不是最终P6报告。

## 本轮改了什么

实际C审核`630d25bc…`给资源总标签supported，却在公开理由中承认没有解释55气取舍。原接口只把三个维度写进prompt，输出没有分别表达它们。现复用同一审核请求的既有checks：

| 检查 | 负责回答 | 不能替代 |
|---|---|---|
| budget_facts | 数值、单位、预算和适用限制是否有当前来源 | 不能证明作者已选择，也不能证明战略好 |
| declared_choice | 当前Plan是否真的声明选择及理由 | 不能因“写过了”而认定理由充分 |
| opportunity_cost | 为哪个目标、在什么条件下，该收益是否值得代价 | 不强制花完气体、实验、获胜或全局最优 |

每项各有公开理由、证据和必要缺口。现有覆盖校验要求每项一个回复；现有逐项准出汇合，任意未过只交回其具体缺口。没有增加模型角色、额外审核请求或回复schema，没有工程解析理由关键词判优。

新建/新复审使用version2；旧已发任务保留原合同及回复。旧通过结果不能自动代替三个新判断。固定军表仍只有Plan修改权。

## 单步一：旧总标签不能遮住缺失判断

| 顺序 | 发生了什么 | 结果 |
|---|---|---|
| 1 | 使用C真实错误记录定位，拿B真实r8及原审计构造隔离产品任务 | 不把C55气复制到B50气 |
| 2 | 产品创建并保存组件审核；修前只能得到单总义务 | Vl1L0E RED，0外部请求 |
| 3 | 修改共同合同，实际请求出现三个不同短句柄 | scope与发送义务一致 |
| 4 | 注入旧单总标签 | 既有局部纠错指出遗漏，原回复留存 |
| 5 | 注入“事实和声明通过、理由不足” | 只剩opportunity_cost未过，Host直接回作者，0事实模型 |
| 6 | 作者保留提案引用未读原文 | 产品先补读再要求作者确认；夹具曾错误期待立即提交，已修夹具而非跳过产品读取 |
| 7 | 沿已保存读取断点继续，作者确认；复审显式读原文后注入三项有条件通过 | 本域结束，未自动发布；冷重建不重发 |

证据：[修前RED](../build/slice272-review-dimensions-e4-Vl1L0E/result.json)、[已通过前缀及夹具停点](../build/slice272-review-dimensions-e4-yUJgn7/result.json)、[精确续接GREEN](../build/slice272-review-dimensions-e4-vgAlSa/result.json)。观察窗口曾超时，但同一个进程自行完成；核对结果及PID后才续接，没有凭超时重跑。

可查看实际请求：[三项审核首请求](../build/slice272-review-dimensions-e4-yUJgn7/request-1.json)、[作者补读后的确认](../build/slice272-review-dimensions-e4-vgAlSa/request-1.json)、[独立复审](../build/slice272-review-dimensions-e4-vgAlSa/request-3.json)。完整公开回复及状态分别存同目录checkpoint.json；均为明确工程注入，不是新的真实模型回答。

## 单步二：确实提交，不只验证拒绝

复用上一步已过断点；新增执行段[2C7MfN](../build/slice272-review-dimensions-e4-2C7MfN/result.json)，没有重跑前缀。

1. 经产品`requestDecision`让注入作者实际读取当前Plan。
2. 通过原结构化mutation把资源保留改成有条件、可重开的声明。工程注入只证明传递和写入，不证明它是好策略。
3. `applyDecision → applyRosterWorkflowDraftV1 → commit_draft`真实执行，隔离Plan **r8→r9**；新草案`376912f5…`。军表逐值不变；组件用途、计分路线、损失预算、部署、对手假设、反制与重规划触发七区块逐值保留。
4. Builder端口只对逐值相同的军表重放原真实审计一次，没有造新Native结果或重建场景。该门不证明另一军表的合法性。
5. 新r9组件审核重新读取当前r9原文并完成三项注入。旧r8通过标签不能冒充r9；其他未审领域仍使整体`readyForRelease=false`。
6. 冷重建保持新稿、旧结果与未审任务，不重复模型或Builder，不自动准出。

请求：[作者读值](../build/slice272-review-dimensions-e4-2C7MfN/request-1.json)、[作者提交](../build/slice272-review-dimensions-e4-2C7MfN/request-2.json)、[新稿审核读值](../build/slice272-review-dimensions-e4-2C7MfN/request-3.json)、[新稿分项回答请求](../build/slice272-review-dimensions-e4-2C7MfN/request-4.json)。

## 单步三：实际命令行入口也对齐

继续沿消费者检查发现，B作者/只读复核脚本仍按`resource_allocation`筛选，新三项会全部被丢掉。这个回归在真实调用前发现并修复：

- 两入口改用同一个资源审核范围投影；发送义务和reviewScope同步。
- 观察器按当前任务义务判定，漏项、必要未解或负面结论不算完成。旧任务保留原单项语义，不伪造三项回复。
- 作者观察器按产品的停止域对象读取domain，而不是拿字符串做includes。
- [cAKofU RED](../build/slice272-resource-entry-e4-cAKofU/result.json)→一次[GUxVWQ GREEN](../build/slice272-resource-entry-e4-GUxVWQ/result.json)：在隔离内执行实际脚本的筛选语句，再经同产品入队/角色请求捕获。没有启动真实CLI环境。

## Diff摘要、验收边界与下一步

源码：`roster-workflow-readiness-v1.mjs`；调用方：`run-slice272-resource-author-c28.mjs`、`run-slice272-resource-review-c26.mjs`；具体缺陷脚本：`debug-slice272-review-dimensions-e4.mjs`、`debug-slice272-resource-entry-e4.mjs`。未跑无关验证、未安装/联网/清理/提交。

本轮0真实Provider、0新Native执行、0原生产写入；唯一一次Builder是明确的精确原件重放。原B workflow逐字节不变，原账/计数/accepted版本不改。模型返回全部注入，不计入Skill、训练、正式策略记忆或新产物数量。

还需补的受影响交汇是：D候选拒绝→作者修订→Native审表/联合提交，以及混合事实/作者职责回交。随后才能真实验证模型是否会合理评价、修改或有据保留，而不是只证明接口会传递标签。

元数据：harnessLoopUsed=true；targetGames=[starcraft_tmg]；promptPackRoutes=[strategy_decision,final_review]；harnessToolsCalled=[product_request_decision,evidence_read,commit_draft,final_assessment]；uiTraceEvidence=未运行；agentDecisionEvidence=标注工程注入；memoryTraceEvidence=仅隔离诊断；trainingTraceCandidates=[]。若发生越权、空义务放行、缺项被吞或旧审计冒充新结果，保持真实流程停止，不准出。

整体仍T27 5/6、T23 33/36，历史A/B 2/6且B质量修订待；相关剩余4片，新对局0/12。不能用本报告替代六能力最终产物与策略比较。
