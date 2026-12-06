# T27 / S272：C 比较进展承接与 B 资源来源纠正

## 本轮范围

P2/P4/P5：修 B 的真实机会成本说明，推进 C/D；不恢复旧生产或对局，不重跑已通过门禁。原 accepted B 不改，所有费用、原回复、失败和计数保留。

## 已定位的具体问题

1. C 同一 army/rules/map/source 的 Plan r13→r14 后，初始作者重新只收到 originalTeach。三次付费价值审核及最近的 participant_configuration 方案未随任务承接，真实新回复退回第一次已否决的 Medpack use/omit 方案，却试图用它解释第三 Medic 的购买价值。
2. 第三次审核并非通过：三个总标签虽为 supported，decision_opportunity_cost 仍有 author_decision，要求具体替代单位与费用。不得只看标签重置三次失败计数。原停止有效，丢失上下文也确需修复。
3. B r6 及其资源审核把“当前已选卡内无可追加”当成整个购买空间，声称加卡必然破坏 2000 矿，未用实际候选审表证明。该审核不能当作本问题修好。
4. B 的 Run.resolveFinalReviews 会补齐其他域；原定点脚本误触发了无关域读取。已安全停止 PID97089，已付费读取保留。后续使用同产品只读角色/core 的隔离资源审核入口，不能将其局部结论冒充全域正式发布。

## 修改

- `roster-comparison-plan-continuity-v1.mjs`：从同事实绑定的真实工作与回执提取历次审核、最近受审提案；作为 historical_reference 交给新作者，不自动批准新 Plan。
- `roster-hypothesis-cycle-v1.mjs`：正常跨版本作者承接进展；已经发出但漏传的当前任务只建立一次明确修复后继。超过三轮时不得自动继续。现有显式 recover-comparison 可精确绑定最后历史审核，授权一次作者及第四次复核；不重置任何计数。
- `roster-comparison-value-review-v1.mjs` / `roster-decision-workspace-run-v1.mjs`：检查上下文交付；精确授权窗口一致传到准入工作。总标签通过但仍有必要决策的审核不会续开成功窗口。
- `roster-workflow-readiness-v1.mjs`：共享作者/Teach/组件审核校准，区分已选集合、追加、替换；满矿本身不能排除只消耗气体的合法追加候选。实际合法性仍由 Native 判定，不强迫花气或替作者选卡。
- 两个既有资源调试入口：B 在现有隔离修订分支继续，不改原 accepted；只读资源审核可显式选择新草案来源，无其他审核域自动调度。

## 本次唯一对应验证

`node scripts/debug-slice272-comparison-continuity-c29.mjs`

- `slice272-comparison-continuity-c29-r8EVSR`：RED，实际新作者未收到比较历史。
- `...-28HGBx`：首次修后验证失败。测试误将第三次总标签 supported 当成完整准入；实际存在必要作者决策。撤去该成功窗口假设，保留停止及显式一次恢复。
- `...-AQTqdj`：GREEN，完整历史交付、三次失败保持停止、精确授权只允许第四次、错来源仍停止、授权幂等、资源校准不强迫购买。0 Provider、0 Native、0 生产写。已通过不重跑。

这些验证只证明工程接缝，不证明模型策略已经改善或最终生产完成。

## 真实续行（启动时）

- C：PID14848，原 `slice272-product-generation-v645-4NftZx`，r14/2000矿145气；recover-comparison 已真实返回 previousReviewCount=3、additionalReviewLimit=1、historyRestored=true。作者 `…:question:decision:plan-r14:comparison-progress:c29` 已进入真实调用。
- D：PID14855，原 `slice272-product-generation-v645-SHfF8N`，r18/1720矿65气；原追加候选查询已返回，来源审核继续。
- B：PID16074，原隔离分支 `slice272-resource-author-c28-FQEHDv`，`--source-feedback-c29`；目标是作者查验真实追加候选并实际修订，不是再次复述旧审核。到首个实际提交停下检查，再定点审核。

日志：C/D `runtime-comparison-progress-c29-20261029.log`；B `runtime-source-feedback-c29-20261029.log`。恢复前探真实进程与最新事件，不把 PID 或本节启动记录当当前运行证明。

正式历史仍 2/6，B 当前资源质量修订尚未通过；T27 5/6、T23 33/36，关联余 S272/S248/S249/S250 四片、新对局 0/12。六项能力中的策略优越性仍未证明。
