# C25：紧凑作者命令与普通作者共享写入边界

2026-10-29，T27/S272 P1/P5。C24真实恢复后，C原付费回复已成为evidence_ready，进入独立比较价值审查和r10六域审核；D实际收到v3合同，但新回复c0d2f83f…在紧凑命令入口因两个派生字段被拒绝。

## 来源与修复

D实际请求 `d11b9d047d17229bc39f638555f634dcd9468de811874cd997dfd08e9dd41ade`，回复 `c0d2f83fda07f4a05b94b48dc8fbfec406019f102d5f02b111ec31c377258275`。它给lossResourceBudget回填mineralSpendIntent和unspentResourceDisposition；普通read-role在校验前已调用projectRosterWorkflowDraftArgumentsV1，剥离这些不可写字段并记录原值，后续由Native审表重算；紧凑author_command却提前校验，没走同一投影。

现在紧凑入口在严格校验前调用同一既有投影，并在projection保留每个派生原值/路径。未知策略字段仍拒绝；军表选择、升级、损失预算和公开理由均不修改。模型手填1190不成为事实，实际费用只来自原生审表。已保存回复仅在当前scope、相同原请求、所有错误均对应实际投影字段时获得一次重验，不重买、不增加模型纠错轮、不批准候选。

## 定点证据

`scripts/debug-slice272-author-derived-c25.mjs`：pz7gi1真实RED → BiaDkz GREEN一次（build/slice272-author-derived-c25-BiaDkz/result.json）。真实D原件，与普通投影逐值比较、保留策略修改/原回复、未知字段仍拒绝、过期scope与无关失败不恢复。0Provider/Native/生产写。通过门不重复执行。

源文件仅roster-workflow-author-command-v1.mjs、roster-workflow-read-role-v1.mjs。未新增另一套费用/规则算法；未修改Native审表，不能称D新增Marine合法或策略更优。

## 真实运行边界

### 实际后续，2026-10-29 04:06–04:10 UTC

- C25已实际重验D的原付费回复，不重买。原生提交结果 `b35d7c6a87d83656bef0a5eb4709bd9a99eb49fae082bd653bc420b0aaa31180` 为builder_rejected/applied=false，第四小Marine使Core4/3，原表仍1030/r12。原生拒绝被交回同一作者，不被字段投影绕过。
- 随后的C/D各一次请求在TLS握手失败（ETIMEDOUT、ECONNRESET，无响应正文）；原dispatch和未知费用保留。24544/24551终态后，通过现有recover-provider接口各恢复原请求一次，PID28023/28030，日志runtime-author-derived-c25-network1-20261029.log。实际两组都已收到回复，未新建Run/房间。
- D回复 `c83d58f5fede2f6885b491dba5ee0269d2fe791a18f02de58a3d9d256d62c471` 明确承认Core4/3，读取预算页和相关用途/触发块再决策；这证明实际拒绝反馈被消费，不证明已产出2000表。
- C已到r10/event2202的review-resolution作者。比较价值结果 `d01a60e0…` 正确拒绝把一次Medpack效果当成第三Medic投资价值，未测量/未证明更优。六域不是全通过：combat_and_losses仍要求补损失后模型/移动/武器/控制影响。
- **资源策略验收缺口仍存在**：C component_choices结果 `630d25bc85e70d48e0e1d4a392284ce02060d7c2991e99be0bab94c8c52df089` 正确列2000矿/145气/55气作废，却以“没有来源要求购买替代卡”放行，没有核验作者对实际合法备选的价值取舍。C20解决分账传递，未证明机会成本评价有效；不能称B剩气问题已彻底解决。后续需改资源选择/评价责任，不强制花光、不要求全局最优，也不能由Host手选卡。

### 第二次网络停点及恢复

28023/28030各自在下一条新请求失败后终止（04:09–04:10 UTC）：HTTP200、0正文，约44/43秒读取阶段ETIMEDOUT。默认Flash V2配置240秒，代码总时限/空闲时限报PROVIDER_TRANSPORT_TIMEOUT，而实际为网络error事件的PROVIDER_TRANSPORT_FAILED，不是本地240秒已耗尽，故未盲改时限或prompt。

仅对这两个新失败请求各受控恢复一次；此前两条已成功请求没有重发。当前C34016/D34023，日志runtime-author-derived-c25-network2-20261029.log。实际都已收到新回复；C r10/event2228进入JSON语法局部纠错，D r12/event2422进入回复层级局部纠错，均原有恢复流程、活请求已确认，未手改输出/计数。尚未证明这两条纠错成功，实际产物计数不变。所有网络未知费用保留。

C12646安全排空、D12653已终止，ps均不存在。C24544/D24551同版原目录续行，日志runtime-author-derived-c25-20261029.log；D先重验原付费回复、C继续r10最后审核。恢复时须探真实句柄，不凭本文件的PID重启。

正式仍2/6；A/B不恢复，E/F/对局未启；T27 5/6、T23 33/36、余四Slice、新局0/12。完整策略证明及最终报告待。

harnessLoopUsed=true；targetGames=starcraft-tmg；promptPackRoutes=strategy_decision/compact_author_command；harnessToolsCalled=已保存真实请求/回复+同源投影，后续Native审表；uiTraceEvidence=本轮无新增UI；agentDecisionEvidence=上述原回复；memoryTraceEvidence=原workflow及失败保留；trainingTraceCandidates=none。若策略字段被剥离或原生计费被模型值覆盖则撤销恢复资格；本门只证明输入接线，不证明最终产物。
