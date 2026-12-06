# C22：建设目标不能由问题分类豁免

T27 / S272 / P1、P4、P5；2026-10-29。正式产物仍2/6，T27 5/6、T23 33/36，关联剩余S272/S248/S249/S250四片，新对局0/12。不是P4/P6最终验收。

## 真实失败及原因

C原Run `build/slice272-product-generation-v645-4NftZx`，workflow `decision-37ee784a-09e2-4719-b7ed-93ee954d71d2`，r6/event1327，1920矿/145气、7单位/29模型。C21请求已明确2000矿目标，最终回复 `85a36200d51dfec75cac85567b498265f4ceee1f6fce9a514a6d3ebe22f664eb` 仍选择retain，把补足80矿的问题从author_decision改成decided_here，承认目标未达成但不选下一操作。结果 `362ba832f004d856298ca5c87dca9fbe0c8c46d2450e49c3a253f4572edf280f`；保留回执 `ac493cc77171c443314e6579c8aebf425ad517ec854c37498ab4b38d75550b40`。

旧进度判定只看模型问题账中是否还有necessary_fact/author_decision，因而把这次无后继retain判成作者工作完成；产品最终机械门仍正确拒绝1920，随后NO_READY_WORK停止。**不是请求失败、不是矿/气漏传，也不是1920已发布。** C21仅加强提示不足以覆盖这个分类与机械目标的边界。

预算工具是有限邻域（change_composition/add_upgrade/add_unit），不能把其空页解释成全局无解。产品已有作者显式candidateQuery：选择基线、增删改单位及卡牌，再由builder_audit/builder_branches查证；不需新造排名工具，也不允许事实角色替作者选择阵容。C此时没选重设计，故不能称已证无法达到2000。

## 本轮修改

只改 `packages/roster-strategist/roster-strategy-progress-contract-v1.mjs`：

1. v4进度合同从明确的`completionObligations.stage=construct_army_and_plan`读取Host已有矿目标，仅授权可编辑建设作者；不把局部查询变成全局负责。
2. 未满足目标且无后继的retain，即使问题标为decided_here，也进入现有有界纠错。允许真实部分/完整修订、明确查询、独立比较控制或有来源的外部/能力阻塞；不替作者选单位、不要求强制花光气体。
3. 使用原已交付合同判断旧回复，原件不追溯改判。对实际旧合同停点，经既有reconsideration接口派一次新合同作者，保留原费用/失败/草案；不重置次数、不重复启动或伪造发布。
4. 恢复筛选将needs_model_choice也作为在途工作，不在其旁边再派作者。

## 定点复现与验收

新增具体bug脚本 `scripts/debug-slice272-construction-progress-c22.mjs`，使用真实C保存的草案、请求、公开回复、工具证据，短生命周期内存副本运行真实角色执行器及核心enqueue；仅模型传输受控，不调用Provider/Native、不写生产状态。

- RED：`build/slice272-construction-progress-c22-B4BTUM/result.json`，真实decided_here保留1920绕过建设责任。
- 第二次：`...-y6ashj/result.json`，夹具误读不存在的resultRef；未算通过。
- 第三次：`...-zc5AmE/result.json`，明确发现夹具回执对decision而非完整output计算hash，产品正确拒绝身份不匹配。
- 按用户既有“明确修复后可追加一次”的授权，修正夹具完整输出hash及使用真实紧凑回复投影，定点补验 `...-fLK3mp/result.json` **通过**。该命令不再重跑，其他已过门也未重跑。

真实角色证据：错误选择回到needs_model_choice，携带`construction_required_work_has_no_next_step`；不会因此修改军表或发起实验。检查同时覆盖历史合同、固定军表、局部任务、满矿但剩气、部分修订与显式阻塞。恢复任务通过真实核心的源派生合同校验，旧回执及生产workflow字节未改。

这些只证明工程接缝，不证明真实模型一定改选或完整策略收敛。

## 原产品真实续行

### 最新安全停点及下一失败边界

62869、63425均已完成SIGTERM安全排空，日志`finished/stopRequested:true`且ps无句柄。这是检测重复实验后的操作停点，不是取消长期任务或用户暂停；不要直接盲启，先完成以下来源修复。

- **C r8/event1508：实际2000矿/145气、8单位**。作者`f08b6afc8bc467acd4459dc43ff7f548a576a204a2520aba7da618ffcf66deb4`在r7腾出Core槽后主动采用`add_unit:army_units:marine:army_units:marine:small`。联合提交回执`6d8703fb1917f3eac3bc01fc944df789cfdf1b8f78d6a932690e09fff16ad78f`（applied=true/draft_committed），草案`37f05fbd0a59a92ac90a92fcbfbcdf4751cffa0e50ab831baa53e4dce2dadb94`。最终Teach/组件、资源取舍与一致性仍待，不能只凭满表准出；它改旧文字时仍按提交前160缺口描述，须看后续实际审核是否处理。
- **D r12/event2294：1030矿/0气、4单位**。当前待选择为`product:complete:r12:requirements-v2:8f7b0d369008a02e:investigation:method:7ecfae38c5bb3bc7:strategy-frontier`，needs_model_choice、pending=false。作者想要删除/替换邻域，却给出空candidateEdits；事实方法第一次maximumEvaluations=24，第二次默认参数，实际同基线同搜索范围。
- 两原生工具结果`67154a25d2ba0f96d79bf142cfc198bad6cf7a25a98c1803eaca54a3371e2e47`与`6c5318fd9faf27ea82bebc9e8ef4515e908ca767a249575c5936419397e00d62`的receipt对象**逐值相同**，receiptHash同为`a9ae3fb45c90daf4467a090f89053df0fae68a9d1757cd90952f3792bdbf60b5`。scope仍排除remove_unit/remove_upgrade/replace_tactical_card；不是有效新证据，也不是工具真的生成了替换。

下一P2/P3/P5交付：使作者/方法读取同源的预算生成能力边界；请求的搜索范围不能仅写在自然语言purpose里而实际参数仍空；相同规范化查询、候选及冻结来源不得重复Native计算冒充新实验，要复用原件/明确回交原作者选择具体candidateQuery改动。必须使用上述真实停点复现和实际产品接缝验证，不能按文字关键词偷偷选表或凭空补删换能力。该修复**尚未实施**，不把本报告当完成。

C46402已终止，C62869于原r6继续，同目录日志`runtime-construction-progress-c22-20261029.log`，无清计数/重建。D46409此前实际920→1030/r12，已进入候选调查；收到SIGTERM后完成当前操作并安全退出。D63425同版从原`slice272-product-generation-v645-SHfF8N`续行。恢复前必须探实际句柄，不能只凭本段PID盲启。

**C22真实采用已观察到**：请求`797c664193178fdf030dad3bb236b858333325b6972b7fde17d38ec48f3ccc93`后，作者先主动读分支/组件原件（c89a0477…），然后选择已审计`change_composition:player1-marine-1:army_units:marine:small`（ab4f0036…，后续e200a4f1…）。实际提交回执`4f81110607238598d490086b51d5be577e441fdc4af25d528a0cc42a0bf05cc2`；r7草案`1b007960a5767d2888f4fb25c459da5be0bc269ea5a256e555bc579907050aa3`，1840矿/145气、7单位。event1409开始新版本预算查询。原1920保留未改；这次是真实军表与Plan联合修改，非只改问题标签。

不能把此次修改说成策略更优：作者称三Medic冗余，却减Marine不减Medic，该论证与动作的关系待Teach审视；文字只提Marine基础差50而实际总差80，升级随编制变化的部分须核对解释。缩编释放Core槽位可能为下一次补160提供空间，但当前仍有160缺口，不宣称下一候选必定合法或最优。

C/D仍非最终合格。已accepted A/B不恢复，B剩50气的取舍仍需独立新版本比较，E/F尚未实际模型生成。六能力第4项策略优势、完整中文实际执行报告和后续对局仍未完成。

## Harness记录

- harnessLoopUsed: true；targetGames: starcraft-tmg。
- promptPackRoutes: roster_workflow_strategy_decision；现有纠错同角色，不把战略决策交给事实角色。
- harnessToolsCalled: 原同产品HTTP入口、只读工作流/原件；定点门内存真实角色/core，0Provider、0Native、0生产写。
- uiTraceEvidence: 本轮没有浏览器验证，不冒称端上验收。
- agentDecisionEvidence: 原公开retain/decided_here与上述原件；新e200a4f1…选择缩编、原生联合提交r7/1840已证，战略价值未证。
- memoryTraceEvidence: 旧工作流及原始回复保留，不写真实对局记忆。
- trainingTraceCandidates: 无；trainingTruth=false。
- rollbackOrDemotionRules: 若固定表/局部任务/气余量被误拦，或恢复重复派发/旧回复被改判，停用本更改并定位；禁止用强行改表凑准出。
- userVisibleChecks: 目标未达不能假发布；合法保留气体仍须战略理由而非自动拒绝。
