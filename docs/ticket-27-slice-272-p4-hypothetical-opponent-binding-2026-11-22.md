# Ticket 27 / Slice 272 / P4–P5 — 实验假设敌方候选绑定

回归输入是上一轮完整产品的候选准备工单。设计已声明小型 Hydralisk，工具实际接到的只有己方。通过保留设计已选定的敌方单位，让实验方法显式选择假设的战术卡记录，再由 Host 用冻结公开势力、计分座位、模式与上限组装候选。卡可以明确选空。Native 继续审计双方；实际敌方仍未知。已有已知对手的步骤合同与历史回执保持原样。验证产品编译、原生回执、隔离冷恢复，以及无卡牌选择和已知对手塞入假设字段的拒绝。


## 实际交付

| 阶段 | 产品行为和证据 |
|---|---|
| 作者选择到命令 | 已声明的 Hydralisk 身份、规模、所属势力、座位和局部场景范围由 Host 组装。未知对手才出现战术卡选择字段。首次编译和局部编辑共用此逻辑。 |
| 旧路校验 | 使用相同来源的定点编译反例，缺少显式卡选择时拒绝，已知对手拒绝额外假设字段，旧已知候选仍只传己方。 |
| 真正的原生拒绝 | 完整产品实际把双方候选送到原生构造。空卡选择被 `Kerrigan's Swarm` 恰好一张 Creep 的规则拒绝。这一拒绝在 Builder 的基础校验之后发生。新诊断据实际规则分类，保留原拒绝，避免提示原样重试。 |
| 规则修复 | 已有输入修复角色按原实验工作单得到同一参与方来源，只改选公开目录中的 Accelerating Creep，一张。经读证后的承接命令复用已保存参数。成功候选替换原失败工具节点，原工作单的结果汇总就绪。 |
| 复原 | 成功回执带完整 `opponentCandidateInput` 及哈希，重新打开同一正式工单后回执相同。人族当前草案与 Plan v9 未改变，真实对手继续未知。 |

本轮选择 Accelerating Creep 是局部实验假设，两臂后续须使用同一候选根，并按既有控制条件验证实际卡效果、站位与合法射击。回执只证明双方候选根构造成功，现场未摆放、未射击、未结算。成功原件以 `candidate-persistence.public.json` 所列的回执为准。

首次请求在静态检查发现新版本分发遗漏时停在代答前；修复请求也曾准备出旧的来源和错误类型，已从原规则拒绝的保存状态恢复。四次离线回复覆盖首次提交、说明读取后确认、补卡提交和再次确认。零付费调用、零正式开局。

修改范围为 `roster-comparison-candidate-choice-v1.mjs`（候选组装）、`roster-experiment-operation-command-v1.mjs` 和 `roster-work-order-edit-command-v1.mjs`（新旧合同）、`roster-workflow-candidate-context-v1.mjs`（原生必选卡诊断）、`roster-workflow-evidence-lineage-v1.mjs`（局部修复继承参与方及当前诊断）。

P0–P6 整体 3/7。剩正式局部事实交接、两臂真实合法场景与原生结算及结果回交。装备复核、新鲜正式生成和分组对局等待后续准入。策略效果未测。

- [候选编译正反例](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound/compiler-scope.public.json) · [产品实发合同投影](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-r2/wire-projection.public.json)
- [初次正式 Prompt](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-r2/study-planner-1.request.public.json) · [选择答复](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-r2/study-planner-1.reply.public.json) · [读取确认 Prompt](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-r2/study-planner-2.request.public.json) · [确认答复](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-r2/study-planner-2.reply.public.json) · [原生拒绝](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-r2/tool-result.public.json)
- [局部修复 Prompt](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-card-repair/creep-repair.request.public.json) · [补卡答复](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-card-repair/creep-repair.reply.public.json) · [确认 Prompt](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-card-repair/creep-confirm.request.public.json) · [确认答复](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-card-repair/creep-confirm.reply.public.json)
- [成功工具回执](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-card-repair/creep-confirm-tool.public.json) · [冷读与双方精确身份](../build/slice272-p4-goliath-native-preflight-20261122-opponent-bound-card-repair/candidate-persistence.public.json)
