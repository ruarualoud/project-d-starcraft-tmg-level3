# T27/S272 P1/P2/P6：C–F同产品矩阵及候选错误回交

## 当前结论

正式产出 **2/6（A/B）**；T27 **5/6**、T23 **33/36**，关联剩余 **S272/S248/S249/S250四片**；新对局 **0/12**。不将合法部分军表、测试通过或流程图称为完整策略验收。A/B完成后不再恢复其生成。

本轮同产品新鲜C/D已运行；C首次遇到的作者候选错误已完成工程红绿及真实作者纠正。E/F只准备空工作流，尚未调用模型。没有恢复旧B209或旧A–F，没有启动对局、更新数据、安装、清理或提交Git。

## 六组配置不是六套实现

复用 `content/roster-plan-experiment-matrix-v274.mjs` 与同一 `createRosterPlanningProductModuleV1`、HTTP `/workflows`、`/run`。仅薄客户端支持 `--matrix-arm` 与 `--prepare-only`，保存不含Provider凭据的 `product-environment.json`。恢复读取各自冻结地图/军表参考，而非落回A/B默认配置。

| 组 | 生成方式及对抗 | 地图 | 当前产物 |
|---|---|---|---|
| A | 固定Terran Armed Forces表写Plan，对Kerrigan Swarm | 基准Standard-d6-1 | 已accepted，原产物保留 |
| B | 从空表联合写Terran表和Plan，对Kerrigan Swarm | 同A | 已accepted r5；2000矿/150气/8单位/31模型/13Supply |
| C | 同B，敌方换Zerg Swarm | 同A | 私有候选合法1400矿/145气/5单位/23模型/9Supply；尚未正式提交，补600预算中 |
| D | 同B，敌方换Daelaam | 同A | 正式初步r2：490矿/0气/2单位/12模型/3Supply；Plan和Teach已开始，未完成 |
| E | 同B | Daybreak 6.0.9，sc2_daybreak_v1 | 空表/空Plan/r0；仅初始化，0模型调用 |
| F | 对抗互换：Kerrigan Swarm写表，对Terran | 同A | 空表/空Plan/r0；仅初始化，0模型调用 |

参考对手均为冻结2000分假设，不是模型已观察到的未来行动。C将势力专属Raptor换成普通Zergling参考，D用现有Protoss参考，F按原矩阵交换；未修改规则或凭空创建敌方事实。初始化实际使用Native审核。

共同身份：

- Builder：`10c3d479e751bf660ed72430cff49deb999c5a7040a262f12ecab0e3bad2d076`
- Skill包：`13bae25d5098a2a9d5e881d2bb7baabb2e71cd2b40d653775822cd360af562fd`
- 官方冻结快照：`8828471846f5befa2e7eb464d64dfebf834e7aba5c1908381a44b29f5529e105`
- 基准拓扑：`b14c397083cb11095f2c01ea2cca4ef1ae48529dd41fe912c001d0f85c95566b`
- E拓扑：`22251b84886a20a7e675a2b294a8f91c1193674669d98d7b27eb7c0b489ed854`
- E地图编译：`3e34d5ed47c09a4dfde96e7162ceed7f2676ccfede7d35b919e4290bb89e141b`

正确绑定地图不等于模型读图能力已通过；E后续必须看实际路线/可达性查询及其如何影响计划。

## C真实失败：参数正确拒绝，纠错职责错误

1. 战略作者选择 `baseEvidenceNumber=0`，即当前**空**正式军表，并完整列出要加入的5单位。
2. 同时写了删除旧私有候选中的 `player1-marine-3`、`player1-jim-raynor`。这两个ID不在空基线中。
3. 确定性工具在Native审表前正确返回 `ROSTER_WORKFLOW_CANDIDATE_UNIT_NOT_FOUND`。没有执行审表，不是军表违法结论，也不是能力缺失。
4. 原调度把它交给事实方法的 `input-repair`。但该角色被作者候选合同锁定，不能改基线或删除列表，只能再提交同一选择。连续三层修复都得到同一个不可变失败ref，最终event276/NO_READY_WORK。

这不是需要放宽规则、增大轮数或手删参数的问题。错误由作者选择引入，工程错误在于把它送给没有修改权限的角色。

### 源修复

- `roster-builder-inquiry-v1.mjs`：识别作者已绑定的确定性候选增删错误；逐项核对原作者query、实际Host投影参数及失败请求，生成作者回交合同。不推测正确基线、不代选单位。
- `roster-workflow-tool-return-v1.mjs`：这类错误复用已有确定性控制返回，不再给事实角色付费重试；已耗尽局部参数修复窗口也可返回控制，但不增加重试次数。
- `roster-workflow-order-failure-v1.mjs`：将结果标成 `strategy_required / author_candidate_input_return`，仍是失败与待决，不是Native成功或Plan批准。

适用范围是明确作者所有权、未执行Native、当前query/实际失败完全匹配的候选增删错误。无作者锁定的普通参数错误仍走原修复；未知执行、不同参数、成功结果不获此返回。

### 一次红绿验收

命令：`node scripts/debug-slice272-builder-author-return-c13.mjs`。

- RED：`build/slice272-builder-author-return-c13-4aTT6k/result.json`，实际C最后一层拿不到返回工作。
- GREEN：`build/slice272-builder-author-return-c13-lq84AA/result.json`。
- 使用真实C工作流快照、真实产品Run、真实状态机和角色控制返回；只用内存存储，不改生产。
- 断言首次失败即回交、耗尽窗口仍可回交但不加次数、重复同步不生成第二个owner、普通错误不受影响、已执行/错参数不误认。
- 产品单步把4个失败工具任务全部标为returned_to_owner；原resultRef/attempt、正式draft及scope不变。0模型、0Native重放、0生产写。通过后未重跑。

### 真实效果，不只是单测

C由原目录恢复，未带额外重试参数，原失败及费用保留。原任务链实际产生控制返回，随后作者明确解释空基线错误，自行改为 `unitIdsToRemove=[]`。

- 新作者：`b85a10d64bf77a25710d7294fdb2e73bf282d75fd2574e822edb437de7e09520`
- 新审表：`0c8dfed5c7ba0888648385d60fa1f8d0f5efca90c0bb3455823de7a475934341`
- Native结果：legal，1400/2000矿、145气、5单位、23模型、9Supply、19升级。

随后正在对该作者选定合法部分表做有界预算分支查询。**尚无最终2000表/Plan，也没有证明策略优于B或旧版本。**

后续观察：C已到event394，新事实回到方法负责人，原预算查询不再挂起；D到event857/r2，真实计分工具返回后修改得分路线、损失预算和激活顺序等5个Plan区块。军表仍490矿，尚欠1510；该计划只是条件性初稿，不表示一支Marine确实可同时守住两个目标，地图/时序及后续扩表仍待验证。当前Teach继续，不因此批准成品或对局。

## 恢复路径

都在本worktree的build下，product-run.json记录workflowId与公开环境文件：

- C：`slice272-product-generation-v645-4NftZx` / `decision-37ee784a-09e2-4719-b7ed-93ee954d71d2`；当前PID63814。
- D：`slice272-product-generation-v645-SHfF8N` / `decision-92f6d019-8033-4b31-8d80-25900e9892f3`；旧51737已安全排空退出，新PID65028原r1继续。
- E：`slice272-product-generation-v645-Rm2Df4` / `decision-cfe7910d-0593-4fd1-af1b-0c7cf0a0fdd3`；未运行。
- F：`slice272-product-generation-v645-YbgCN4` / `decision-06f66726-6b03-47b1-a681-a461dd9cdfbb`；未运行。

PID仅为记录，续行前先确认实际存活；不能据文档直接再启动。C/D当前日志为 `runtime-author-candidate-return-20261029.log`。旧A/B不再启动。

截至C event368、D event743，唯一已保存回复用量：C 22次，输入1,103,579、输出20,241；D 61次，输入2,348,514、输出50,225。按原账累计，不清零；此处不以token数量猜测人民币费用，也不把未知费用算零。后续调用继续增加。

## B执行路径图

[实际版本路径索引](ticket-27-slice-272-B-accepted-execution-2026-10-29.html)。图只汇总r0–r5和终审/发布，不替代397条模型调用的完整逐步报告。

Archify用于真实事件路径可视化；初始布局逆向mainPath及桌面字号两处问题各定点修改一次。已冻结候选，未反复重跑通过门。

```text
diagram_type: workflow
output: docs/ticket-27-slice-272-B-accepted-execution-2026-10-29.html
specification_sha256: e08df606cb3c32cf35b9cc0fd629e278ea1a5c20e50c547403ce6690c38be917
artifact_sha256: 464ed82d9e1ed1137316ae9e39f017687ebc9fb5d62b9efb517f1e1742699708
validation: 9/9 showcase, 0 errors, 0 warnings
browser_evidence: passed
visual_review: failed
correction_rounds: 2
```

自动浏览器四种桌面尺寸均无溢出，浅/深色截图已保存。人工查看1440浅色与2048深色：路线、节点、文字没有压盖，但大屏页面下方留白偏多，因此视觉精修未通过，不冒充完整最终报告。正文已清楚标明后续军表未变、无策略优越性证明；一般顺序边不另写重复标签，事件顺序由节点和箭头表达。

## 尚待完成

1. C/D完成2000军表＋Plan、Teach及必要事实收口；实测是否出现新的不收敛或工具缺口。
2. E/F真实生成，特别验证换图路线与反向对抗；当前只完成输入隔离准备。
3. 完整中文逐步报告：全部脱敏prompt/实际回复、工具和错误、各版修改原因。当前路径图只是索引。
4. 策略比较与六能力证明仍不能用正式发布替代；满足后才进入约定对局实验。

Harness记录：`harnessLoopUsed=true`；目标StarCraft；本次路由strategy_decision→experiment_planner/tool→确定性失败返回→strategy_decision；旧失败作为工程经验保留，`trainingTruth=false`。误退成功/不同query/有未知执行或改写原Plan即应撤回本修复。没有新的Web交互验收，本轮证明的是同产品入口和真实模型/工具链路。
