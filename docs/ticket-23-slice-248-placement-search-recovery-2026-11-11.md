# 摆放搜索重复请求与重启恢复

Ticket 23 / Slice 248；整体33/36，余248对局、249复盘、250总验收。

## 原因与修复

达拉姆R3 cleanup、local r110的两次真实Planner答复要求相同队形搜索，只改了说明文字。第二次已复用原回执，未重跑求解器；但returnPlacementSearchToPlanner无条件将第一次重复置为终止，纠错信息虽保存，却没有机会交给下一次Planner。这是工程调度错误，不是规则证明无位置。

共用队形/资产摆放自动恢复现按以下结果分流：

1. 找到精确方案：保留原选择方案→Action→Native合法性流程。
2. 有界搜索无方案：保存实际搜索结果，交回Planner修改计算意图或选择当前LegalSpace中其他动作。重复相同参数只取缓存；第一次重复允许消费纠错。原有总纠错和相同答复不收敛上限仍保留，不能无限付费循环。
3. 内部故障、过期状态、回执缺失：保留为工程错误，不记为无位置、不缓存成空域、不让模型通过策略理由修程序。

当前合法有限动作由Host从同一actionIndex传递，没有新增或强制Pass。对于decline_current_product_round_end_opportunity，明确说明仅放弃相应可选机会、不会摆放或移动单位；含Native来源与机会ID。旧版第一次重复而提前停止的同状态记录可沿decide入口做一次版本化恢复，保留旧答、费用、失败和计数，不清零。

## 几何诊断

生命周期消费者的Shade、reserve indicator及来源单位附近入场均接入原packingDiagnostics。原来生成阶段漏传诊断，导致零方案且拒绝计数全零。本次只补诊断，不改Native规则或求解几何。

原r110、4模型Adept的同请求：318次领队底盘被模型/地形拒绝，19次队员无法摆全，101次完整队形超出Shade范围；精确实例化前无候选。此结论只说明这次有限采样失败，**不证明全域不可能，也未发现已验证的合法漏解反例**。原生decline在隔离内存状态中只移除可选机会，单位位置不变。

## 责任链和验收

|入口/消费者|落实|证据|
|---|---|---|
|Planner提交队形与资产摆放意图|两者共用queryPlacementOnce/returnPlacementSearchToPlanner；区分空搜索与工具故障|green、query-boundaries|
|纠错信息到新Planner再到Action|保存真实原件，注入模型改选有限动作，正式decide到Action|green saved-stop-to-finite|
|保存答恢复与SQLite冷读|同权威状态一次恢复；不重复旧求解、不改费用|green全部病例|
|持续原样请求|共享纠错上限停止，避免无限循环|green bounded-repeat|
|新计算意图|一次新查询，结果回交下一决策|query-boundaries changed-intent|
|内部故障|不伪造“没位置”、不买模型纠错|query-boundaries tool-fault|
|生命周期搜索→诊断→规则效果|真实r110状态与冻结资料，0原房写入|native-diagnostic-result|

证据目录：build/systematic-repair-20261110/placement-recovery-20261111。

- red-result.json：修前真实原件在第一次重复后立即终止的复现。
- green-result.json：3项通过；原生SQLite冷读、旧回复和费用保留。
- query-boundaries-result.json：2项通过，只补未过边界。
- native-diagnostic-result.json：2项通过，0模型/0原房写入。

全部7项修后工程检查通过；修前复现单列。没有重跑已通过的F6或其他slice。这里只证明本次共用自动摆放后继及相关恢复，不声称穷尽所有空间、全部工具或模型战略正确性。

## 本次文件

- packages/online-agent-session/live-flash-decision-port-v1.mjs：有限替代动作事实、第一次重复回交、旧停点一次恢复、工具故障分流。
- packages/online-agent-session/legal-formation-search-v1.mjs：生命周期生成阶段诊断与范围拒绝计数。
- scripts/verify-slice248-placement-recovery-20261111.mjs：本次真实bug的产品单步、异常和冷读复现。
- scripts/diagnose-slice248-placement-r110-20261111.mjs：原r110搜索和可选decline原生效果诊断。

Git已有大量此前变更；未将整个文件diff统计归为本次修改。未提交、安装、清理或启用K3/子代理。

## 重启与真实续跑

2026-11-11重启后两局均无存活driver，原断点完整。第一次启动在任何模型请求前被旧默认dist的时间校验拒绝；不是新摆放逻辑失败。恢复入口已固定到此前通过的build/ticket-23-slice-249-f6-web-ui-v2/web，复用既有构建与浏览器证据。

恢复脚本：build/systematic-repair-20261110/placement-recovery-20261111/live-resume/resume.mjs。Daelaam继续原r110至R4初始化；Daybreak原r94/R4继续至R5初始化。保留原房、旧费用、历史失败，不重建。

定时任务project-d已创建为本会话15分钟heartbeat，负责检查停止、回合审核与两局终局后的F7；本地30秒monitor仍仅记录状态。F6四路工程4/4，F7真实复盘尚未开始。真实续跑结果见下方追加记录。

### 真实续跑已推进

2026-11-11T02:07:25.748Z：Daelaam原r110经一次策略恢复，真实Planner改选当前合法可选decline；Action与Native已执行到r111，回放一致=true。两次新模型调用，旧semanticCorrectionRounds仍1，原账保留。Daybreak服务/席位已恢复，R4 r94首动作处理中。

Medium：模型理由把两项不同opportunity称作等价，错误预期一次decline结束cleanup；Native只移除所选机会，没有据文字跳过其它机会。这是公开推断误差，非本次Native跳过或非法行动，留复盘。
