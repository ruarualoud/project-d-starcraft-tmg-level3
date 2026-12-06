# T27/S272：真实产品工具漏接与作者阻塞命令诊断

2026-10-27；P2/P3/P5。不是完整P6或战略评价准出报告。

## 实际停点

E7Jbhw同产品工作流 `decision-7a110025-576b-4df8-985a-a34bf3b23226`，r2，1980矿/115气、8单位34模型。PID48330已经exit0，非网络中断。作者工作 `product:after-teach:r2:subject-v1` 四次返回后，连续三次校验不通过，实际 `needs_repair`。

实际作者已有选择：采用预算页branch0，给large Marine加入Slugthrower以达到2000，并补该单位用途及费用计划；没有提交成功。不能把此选择当已生成成品。

三次关键原件（均在该Run的workflow/artifacts内）：

| 回复ref | 作者做了什么 | 实际问题 |
|---|---|---|
| `d4b2e755e3a30f58fe1e0da885dbb78dde8abcf7e50e8902aae37ef1939c16f3` | 选满分分支、修Plan，并申请未来到达查证 | 送达的能力目录没有有界单单位时序；普通当前路线不能代替跨轮到达 |
| `9317512133a479a919349be36d43e0985f1470b3b996a4252fe08376de8a4152` | 保留修订，改报能力缺失blocker | 校验禁止revise/mutation与blocker并存，但只回通用说明 |
| `114a747ec419b2f48ce1e292ee91f9f1d423890431373df295666c4d78ad9f68` | 继续解释缺能力，仍保留修订 | 同一字段冲突；语义解释无法修复未指出的命令限制 |

最后请求 `a14ce3a3ab1b4b80b67d6eb7e1bef891a84883eeaf10f36340cc33b9153b79af` 明确没有bounded工具offer；这是产品真实漏接，不是模型凭空说没有工具。

## 来源修复

1. **产品包装**原有手写名单遗漏 `queryBoundedArrivalControl`、`querySingleUnitTemporal`。由Native实验室导出唯一回执方法名单，产品复用它；原有参数、返回、规则核与记录路径不变。此包装同时供成表/现写表及候选上下文使用。
2. **证明范围**仍由现有源合同给出：单单位、有界回合、对手不干预条件下的Native到达见证。不是全军时序、最早到达、必定守点或未来实得分。修正旧描述器“未来只能路线算术”的矛盾说明。
3. **阻塞命令诊断**按实际字段列出冲突，而非重复笼统审核句。可由模型选择：先提交独立真实修订并保留必要未知；或者保留草稿、报告有依据的外部阻塞。不替模型删问题、选择军表或推断能力缺失。
4. **一次性恢复**仅旧版通用blocker反馈的实际停点获得一次作者纠正；在途不恢复，当前新版不续期，历史回复/账/错误/计数保留。产品恢复说明明确当前新增可见能力及其范围，不沿用其他缺陷的默认恢复文字。

## 定点验证

命令 `node scripts/verify-slice272-product-temporal-blocker-c12.mjs`：

- RED：`build/slice272-product-temporal-blocker-c12-1cQS0V/result.json`。真实产品工厂缺两个方法；实际作者反馈缺冲突字段，两项分别复现。
- 唯一GREEN：`build/slice272-product-temporal-blocker-c12-cTtQ7r/result.json`。真实冻结材料、同产品工厂，两个工具可发现；单单位有界到达offer存在，最早到达仍拒绝。实际失败回复的诊断、合法两种命令形态、非法问题地址、一次恢复/不续期/在途保护通过。
- 0Provider、0对局、0原workflow写入；实际原生操作0，源状态不变。**这证明产品接线及纠错规则，不证明此次模型已经选用工具，也不重验此前Native算法的正确性。**
- 已通过门不重跑；没有全量回归、安装、提交、删数据或改官方冻结材料。

## 同产品实际续行

PID76915，2026-10-27 05:03:00Z，以 `run-slice272-product-generation-v645.mjs --mode editable --resume build/slice272-product-generation-v645-E7Jbhw` 续行。复用原r2军表/Plan、原问题和证据，不创建新房间或复制旧Plan作生成结果。后续以活句柄和实际workflow为准，初始化不等于已发模型请求。

截至续行前99次返回：本Run4,938,630 units，冻结价估USD0.706456548；包含旧已知估USD2.823273528，另有旧未知费用。实际账单权威；未清账，新调用另计。

仍待：真实2000分提交及Plan同步、地图时序查证、校准后的策略比较/采纳闭环、完整发布、最终中文报告和对局。Teach“领先10分”被误读成“达到10分”的评价缺陷仍未修复，不因本接线绿灯宣称评价可靠。T27 5/6、T23 33/36、余S272/S248/S249/S250四片，正式Plan0/6、新局0/12。

## Harness记录

- harnessLoopUsed: true；gameId: starcraft-tmg；mode: fact_probe。
- promptPackRoutes: roster_workflow_strategy_decision；同产品实验室工具/纠错/读取路径。
- harnessToolsCalled: 本门仅真实产品构造、描述器投影、实际保存回复校验；真实工具测量待续行。
- uiTraceEvidence: 无新UI截图；不是视觉验收。
- agentDecisionEvidence: 三次原作者回复及原请求；无手工改回复。
- memoryTraceEvidence: 原问题/冻结证据保留，未写真实对局记忆。
- trainingTraceCandidates: 无；trainingTruth=false。
- rollbackOrDemotionRules: 不得将新增可见工具当已测结论，不得因此准出未知事实或自动选择军表；若真实调用未到Native，保持未验收。
- userVisibleChecks: 同Web/App产品工具可见和可纠正字段已验证；最终军表/Plan产物尚未完成。
