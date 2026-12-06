# S272：先工程全链单步，再真实模型

## 当前边界

用户要求每一步先用正常/异常注入跑通修好，不再用付费调用寻找工程缺口。E7Jbhw原件停在event2500，PID75185已终止；新增Provider请求0。保留全部原始记录、计数及费用，不修改原断点。本文不是正式Plan准出报告。

## 验收清单

| 产品步骤 | 输入/输出需核验 | 当前证据与缺口 |
|---|---|---|
| P0/1 草稿、证据读取 | 同候选、当前绑定、权限、原件可追溯 | 既有C11范围/读取门可复用；当前连接处待查 |
| P2/3 编译、执行、回执 | 参数由合同编译；无效输入不执行；完整回执保存 | 已有具体缺口修复门；仍需汇总哪些是实际路径证据、哪些仅注入 |
| P4 独立审核、原负责人回交 | 来源核对不能改变目标；子调查回答回原负责人 | C12 R6YMPr门过；实际2487/2488排入，后续消费未执行 |
| P4 联合提交 | 改表与Plan一起提交；旧上下文失效；非法候选不提交 | C11 D5teAu完整联合往返已过；不重复该前缀，检查后续连接 |
| P5 暂停、异常、冷恢复 | 未发不计费；已发保存；不重放、不重置 | C12 DapqUb RED→Y21UgM GREEN，四边界通过 |
| P6 终审与产品发布 | 当前六域审核、未解项、同版草稿，产品入口交付同一表和Plan | 过去审核与HTTP发布分别注入；尚需连接实测，不能合称全链通过 |

## 已完成：终审通过后发布仍拒绝

确认是真实工程缺陷：`finalAssessment`合法复用了两份依赖未变的原审核，`createRosterWorkflowAcceptanceV1`却只认当前版本的新审核，导致`ROSTER_DECISION_CURRENT_FINAL_REVIEW_REQUIRED`。不能要求模型重复审核或伪造六份新记录来绕过。

修复后发布器消费同一终审器的origin→当前草稿映射，保存原审核ID/resultRef和复用证明；不更改审核结论、原输入或战略内容。错目标版本、错草稿、错原结果、错目标任务、原请求仍pending、已有当前域任务、未解语义问题七类异常均拒绝。

`build/slice272-review-publication-c12-8LZdXT/result.json`及同目录工作流原件记录完整过程：

1. 复用旧C11已完成前缀，不重跑原作者/审核。
2. 首次发现旧夹具对应旧工具合同，复用被正确拒绝。这是夹具边界，不算产品错误；保留已提交修改，仅完成已经排入的当前合同审核。
3. 通过实际作者执行器修改一个损失预算条件，原军表不变；实际产品只排四个受影响域，另外两域保留原审核。
4. 四域注入回复后，实际终审器通过；实际发布器报错，获得RED。
5. 修复发布连接，只续测发布停点，前面步骤零重演；正常交付及七类异常均通过。

边界：这条用例的战略比较前置条件为明确的离线注入，不伪造保存任务，不证明完整战略比较周期或真实模型策略质量。Provider0、Native0、生产写0。完整产品流程尚不宣称通过。

## 部分通过：当前原负责人实际消费与纠错

原event2500的内存副本通过实际Run推进；生产原文件34MB不复制、不改动。`build/slice272-paused-owner-chain-c12-jzYUpd`保存步骤请求/回复（gzip JSON）、新增artifact及隔离checkpoint。

| 步骤 | 实际结果 |
|---|---|
| 未发请求的冷恢复 | 原工作恢复ready，原输入/历史/费用不重置 |
| 正常读取522的原生回执视图 | 成功；未重新执行场景查询 |
| 注入错误`/receipt/conditions/throughRound` | `native_fact_json_observation_unavailable`，未进入事实批准 |
| 根据实际反馈改为`/receipt/search/throughRound` | 同一角色完成，原错误及纠错均保留；军表/Plan不变 |
| 独立来源审核 | **尚未通过本组验收**：当前产品先排`materialClaimReviewOf`原子断言核验，再排问题覆盖审核。用例只允许后一角色，错误地拒绝了合法中间角色，故后者等待依赖 |

前两次准备错误分别是把分块视图当原始对象、遗漏只读恢复端口；第三次旧用例仍用了legacy envelope而非当前单命令合同。明确修正后按站立许可追加一次，以上三条实际产品步骤成功，但原子审核用例仍漏项。**不把这些夹具问题算成产品bug，也不把部分成功叫整链通过。**已补齐用例对`materialClaimReviewOf`的精确归属识别，并让第一个子步骤失败立即结束，不再轮询不变状态；本轮达到收敛上限，不再运行此门。

Native缓存注册为明确的离线fixture，只用于让只读角色构造，不证明Native状态恢复或新规则执行。原先已过Native门不重跑。3条回复均为注入，真实模型/Native执行/生产写均0。新源码的正常原子来源核验、问题覆盖、上层战略回交仍待该门后续验收，真实模型保持停用。

## 既有证据复用，不重新执行

- 原子联合提交/存盘失败：`slice272-convergence-c06-commit-tSlAwi/result.json`为GREEN，覆盖写前失败、写成功丢确认、不可读checkpoint、幂等重试，以及固定军表只改Plan。`k000hn`是RED和准备材料，不能误记为通过。
- 完整改表→查同候选审计→独立来源审核→作者再次联合修订：`slice272-convergence-c11-joint-return-D5teAu/result.json`通过；是显式离线回复、精确保存Builder结果，不是新生成策略优越性证明。
- 重复交付/旧菜单错误许可/冷恢复局部纠错：`slice272-convergence-c11-scope-replay-BMuVzv/result.json`通过。
- 角色通信异常48项：`slice272-v827-faults-1792583016422.json`为历史验收，记录正常/错误回复、乱序、漏身份、缺字段、未知事实、跨绑定、存盘与冷恢复。仅作为未影响部分的既有证据，不冒称当前整链重测48项。

## 已完成：暂停边界修复

原缺口：stop只在整次advance前后读取，同步资料期间收到停止后仍能继续派新角色/Provider。实际75185停在首次Provider前，以精确进程终止防止收费。只读恢复投影确认为`read_role_before_provider`，尚未恢复。

修复：Run透传停止信号；core在分派前核验；read-role在准备请求后、真正调用前再核验。未发请求保留输入和尝试历史，经checkpoint撤去新pending并回到可恢复队列；已发送的回复不丢弃。原本未知计费的pending不清除。

| 注入点 | 修前 | 修后 |
|---|---|---|
| 排队前 | 继续调用 | 停止；恢复仅执行未执行工作 |
| 资料组装后 | 继续调用 | 停止；原输入保留 |
| 请求准备后 | 继续调用 | 无外调、无虚假未知费用；冷恢复一次 |
| 回复保存后 | 继续下一条 | 保存已发回复，下一条不调用 |

证据：`build/slice272-dispatch-boundaries-c12-DapqUb/result.json`（RED）与`build/slice272-dispatch-boundaries-c12-Y21UgM/result.json`（唯一GREEN）；`step-trace.json`含离线注入prompt与状态。0真实Provider、0Native、0生产写。不重跑已过命令。

## 交付边界

本批只证明工程状态与传递；注入的战略理由不能证明模型策略变好。整链工程通过后才进入实际模型收敛/策略验证。正式Plan仍0/6，新局0/12。无提交、无下载、无原断点写入。

## 2026-10-27 续轮：P6交付中断的两处来源修复

上一目标轮有实质进展；本轮保持停模，不重跑达到3＋1上限的原负责人审核门，检查独立的产品交付边界。

### 1. 成果已落盘，状态确认丢失

实际产品`accept`原实现发现已有`acceptance.json`后直接返回，未补写`accepted`元数据和接受事件。反例是完整成果存在、元数据仍为`ready_for_release`；普通重试始终仍显示待发布。

- RED：`build/slice272-acceptance-recovery-c12-VXhB0q/result.json`。更早`MplFm0`是HTTP测试端口漏了必需的`startPlanning`，不算产品bug；用例补齐且该端口禁止被调用。
- 修复：在独占writer下统一补确认。相同结果不重新生成、不重新审核/归档、不改原成果字节；接受事件去重。普通GET仍只读，按有效成果投影accepted状态。
- 唯一GREEN：`build/slice272-acceptance-recovery-c12-q15G5o/result.json`。实际Journey＋HTTP验证：确认丢失恢复、已有事件不重复、冷读/列表/启动返回同一成果、旧版本拒绝且不覆盖。
- 真实Provider、Native、重新审核、归档重放、生产写入均0。保存的接受包来自明确离线夹具，不是新正式Plan。

### 2. 成果写到一半形成损坏的正式文件

原`fs.writeFile(acceptance.json, ..., wx)`可能在ENOSPC或中断时留下JSON前缀。后续读取直接解析失败，正式名字已被占用，无法按正常接受流程恢复。

- 先将原样写入逻辑提取为产品实际调用的存储接缝，行为不变；RED：`build/slice272-acceptance-atomic-c12-dWyAks/result.json`，注入写61字节后ENOSPC，正式文件确实残留。
- 修复：先写本次专属临时文件，完整后以原子、独占link发布正式文件；已有成果不能覆盖。只清本次临时链接，不删除正式成果。
- 唯一GREEN：`build/slice272-acceptance-atomic-c12-TDPm7g/result.json`，覆盖半写入、正常重试、不可覆盖、发布前中断、发布完成但确认丢失。后者保留完整成果供上一恢复入口使用。
- 不追认旧损坏数据，不改生产文件；无Provider/Native/生产写。

### 本轮diff与验收边界

产品改动：`roster-decision-product-journey-v1.mjs`统一确认恢复及只读状态投影；新增`roster-workflow-acceptance-store-v1.mjs`负责原子发布。新增两个定点debug脚本；已过旧门未重跑。没有改军表、Plan、模型prompt、规则或原断点。

当前生产只读核验仍event2500/revision3，原角色calls0、无pending；不恢复生产。工程全链仍未准出：原子来源审核→问题覆盖→上层战略回交门需要授权续验其已保存隔离停点；完整比较周期与最终交付的连接证据仍未齐。不能以本轮两个持久化门替代这些缺项。

Harness记录：`harnessLoopUsed=true`；`targetGames=[starcraft]`；本轮无模型prompt路线变更；调用实际`POST workflows/:id/accept`、读取、冷恢复及start短路端口。无浏览器/UI截图；可见结果由产品HTTP验证，非前端视觉验收。无训练资产晋升，`trainingTruth=false`。若同版结果错误覆盖、重复生成/审核或旧版本被接受，应撤回此修复，不以状态显示覆盖真实失败。

## 2026-10-27 续轮：完整成果不能被残缺辅助日志阻断

本轮只检查上一改动直接新增的依赖：接受确认扫描trace。实际产品HTTP在完整接受包已存、trace最后半行JSON时返回400，阻断确认恢复；不是模型或策略错误。

- RED：`build/slice272-acceptance-trace-c12-LKLQHV/result.json`，`Unterminated string in JSON`。
- 来源修复：Journey的接受扫描与trace查询共用逐行解码，坏行保留原字节，并显式返回`trace_record_unreadable`、行号、字节数、`contentRecovered:false`，不回显原文本或虚构内容；事件追加先检查末字节，必要时只追加换行再写新事件，避免接到半行上。有效接受事件继续按版本与Plan身份去重。
- 唯一GREEN：`build/slice272-acceptance-trace-c12-v0pkHp/result.json`，进程37324 exit0。三场景分别是末尾半行、中间坏行且已有完整接受事件、合法尾行没有换行。均通过实际accept/trace/retry入口；成果字节未变、旧日志是新日志的完整前缀、只读trace不改文件、重复accept无重复事件。
- 改动文件：`packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs`；新增明确bug复现脚本`scripts/debug-slice272-acceptance-trace-c12.mjs`；本报告、CURRENT_WORK、TASKS、持久知识同步。
- Provider0、Native0、生产写0；不改prompt/军表/Plan。已过发布/恢复/原子写门不重跑；原子来源审核停点未重跑，仍待授权。此项仅证明交付故障恢复，**不是完整P0–P6生成通过，也不是策略提升证据**。

## 2026-10-27 后续只读核对：不能把夹具停点称作可直接恢复

为避免获准后又重跑已过前缀，本轮核对了`jzYUpd/isolated-checkpoint.json.gz`、`new-artifacts.json.gz`和实际Run/core恢复接口；没有执行新验证、模型请求或生产恢复。

- 隔离event2538：原负责人已经evidence_ready，3条注入回复、正确resultRef完整。claim:0的测试端口在返回回复之前抛ERR_ASSERTION，产品保留unknown/pending；覆盖审核仍等待它。这是旧夹具失败，不是已证明的模型或规则故障。
- 现脚本每次从原event2500开始，没有使用隔离停点的选项；直接重跑会违反不重复前三步的约束。
- `continue_work`要求needs_model_choice且无pending；`resume_role_correction`要求已完成的无效回复；`retry_provider_dispatch`要求匹配的传输故障及派发证据。静态合同核对表明上述入口均不覆盖这个夹具断言失败，未通过实际调用试探这些已知条件。
- 不能改原失败码、清pending或伪造传输/计费回执来强行恢复。正确的下一验收应明确是**新隔离测试夹具重建未过审核入口**，保留已成功原负责人、证据和旧失败作为来源；只补审核到上层的后半段。它不能被记作“未知Provider请求恢复已通过”。
- 该组已达到3＋1上限，后半段补验仍需用户明确同意。本轮仅更新这条实际恢复边界与下一动作，不以更多外围测试替代整链准出。没有改产品或测试代码。

## 2026-10-27 用户允许后：来源审核通过，覆盖纠错与缺证回交通过

### 执行及实际错误

用户明确允许新建隔离副本，只重建失败审核入口、不重跑成功前缀、不调用模型。新增debug参数`--review-only-from-saved`读取jzYUpd，不触碰原文件；只在新夹具中以原work定义重建未完成的claim/coverage审核，原失败保存在`fixture-reconstruction.json`。这不是未知Provider派发的恢复证明。

`build/slice272-paused-owner-chain-c12-S4Ty18`：

1. 已成功作者的3次回复与resultRef原样沿用，新增作者调用0。
2. 原子来源核验实际读522、finish，经产品保存为evidence_ready；覆盖审核随后ready。来源结果`9affbf3d…`保持不变。
3. 覆盖审核读522后，夹具仅输出总supported，没有对原三个问题逐项分类，产品正确返回`inquiry_review_predicate_coverage`。
4. 夹具未跟随纠错请求切换成`checkPatches`，仍重复完整finish，随后出现`review_patch_schema`；进程58112退出1。均是脚本模拟回复错误，不能归因于模型或以放宽产品校验解决。保留所有6条注入请求/回复和失败。

### 定点修正和唯一局部补验

脚本增加`--coverage-correction-from-saved`，读取S4Ty18，**不重建、不清计数/错误/读取、不重跑已成功来源核验**。该失败已有已保存无效回复且pending为空，因此可用既有产品`resumeRoleCorrection`给予一次有理由的局部纠错。补丁按实际`roster.workflow_review_semantic_repair`协议，仅修改q1。

本夹具已证明6928322d起始态的有限条件到达，但没有核对它与原问题79e51458前提的转换关系。因此这里验证的是**保留必要未知并回交**，不造全部supported，不把未找到关系说成两个状态必然冲突，也不将该测试分类写入生产。

唯一GREEN：`build/slice272-paused-owner-chain-c12-0QEzSM/result.json`，进程69619退出0。实际结果：

| 边界 | 观察到的结果 |
|---|---|
| 保存的覆盖错误→局部修订 | 只新增1条repair；原calls保留并加1 |
| 原作者与来源审核 | 原resultRef、调用数未变，不重放 |
| 三个原问题 | 原文逐项保留为necessary_fact，requiredData仍3条 |
| 审核结果 | 合同完成/evidence_ready，但coverageApproved=false；不是问题获准 |
| 下游责任 | 实际enqueue同goal的source-revision，状态ready；sourceReview指向新保存结果，sourceRepairStage为missing_fact_investigation，三条问题及origin均传入 |
| 正式成果 | acceptanceGranted=false，军表/Plan未变；无误发布 |

该用例未派发新source-revision角色。其必要事实补齐和证据充分时的正向覆盖仍待验证，不能用负分支GREEN冒称完整P0–P6通过。

### 本轮文件与边界

- 修改`scripts/debug-slice272-paused-owner-chain-c12.mjs`：两个断点模式、当前review/patch合同、逐题分类、首个非计划反馈即停止、明确记录未批准状态。新增守卫未单独重跑其他门。
- 更新CURRENT_WORK、TASKS和本报告；没有修改产品代码、模型prompt、规则或军表/Plan，没有提交。
- 原生产workflow SHA256仍与jzYUpd保存的原件相同，停在event2500；真实Provider/Native/生产写0。旧已过命令未重跑。
- `harnessLoopUsed=true`，`targetGames=[starcraft]`；调用同产品Run的enqueue、advance、resumeRoleCorrection与reader。无真实模型推理、无UI视觉验收、无训练资产晋升。若未知丢失、已过来源重新派发或发布被放行，该门应判失败。

下一验收范围：证据充分的覆盖通过→总体决策→完整比较结算→产品交付，不启动真实模型来代替这些工程检查。
