# T27 / S272：资源取舍与扩槽方向修复 C19–C21

日期：2026-10-29。属于 P3 确定性工具、P4 作者责任、P5 共同验收，不新增 Ticket。

## 最新追加：真实采用与 C21 边界修正

- **C19 已被真实工具采用**：D r9 的 `budget-options:v2:b607b79418b554977496:ebc306b22b11:989ac5c2215c:budget` 保存回执 `0afecc8faa06d794d28ff81bff9602902d3d8ee5514d4d1bd24f3b225977c298`，确实包含工厂→Goliath、补给站→Goliath/Raynor方向。是否选用仍由作者决定，不能把目录恢复当策略改进。
- **C20 已进入真实作者请求**：C请求 `9172a7e38081bcc2487281f47f7434c6987c43291e3881b417750f9e67be345a` 包含1920/2000矿、145/200气、55气损失及资源作者责任，不是只跑字段测试。
- **新增问题没有掩盖**：C增加第三队Marine的提案被 Native 以Core 6>4拒绝；原作者随后 `9a981cbeb30ce0c16db7d8ce85c1626e50e6f1aadf6fd200d0a5b38fa9fa6705` 选择保留1920并声明80矿损失，产品仍未准出。C20的通用“no forced spending”与矿目标职责存在歧义；此前也发生过不足预算的retain，不能断言它是唯一原因。
- **C21 修正职责而非代选军表**：资源事实明确 `minerals.targetRequired=true / targetMet=false`；气体另有 `exhaustionRequired=false`。提示明确解释剩矿不豁免用户目标，仍需建设下一步/具体缺失事实；不要求把气体全部花光。去掉跨资源的`forcedSpend=false`，仅保留`forcedVespeneSpend=false`。
- 产品施工任务更新为 `requirements-v2`，允许在已完成旧合同retain之后交给新合同作者一次；旧结果、费用、纠错历史均保留，不重放回复、不让旧1920结果变成完成。
- **C21 定点门**：[KkSqWD RED](../build/slice272-mineral-gas-boundary-c21-KkSqWD/result.json) → [lo51zZ GREEN](../build/slice272-mineral-gas-boundary-c21-lo51zZ/result.json)。实际 C r6 草案与retain，真实产品调度接缝、受控执行端口；0Provider/Native/生产写。已过不重跑。它证明职责/调度，不证明模型已收敛。
- D已实际r10/920矿0气、4单位21模型4Supply：加入第三小Marine；不是最后产物。草案 `8a6763d51b79ab9551c447a8684aba85ab87f7f7d533eb4471dae94d5927ac74`，审表 `5d5a6d90d53d6ee1a53e883bb8cf7be1b3ed76269991c9df5d8d1138e9109503`。
- 原39277/39284均exit0。**现 C46402/c21Run、D46409/d21Run**从C r6/event1303、D r10/event1864继续原目录，日志 `runtime-mineral-gas-boundary-c21-20261029.log`。仍须查真实句柄；下文39277等是历史，不可盲重启。

## 实际结论

- C17/C18 建设调度已实际派发建设作者，并产生军表/Plan 联合提交：C 1590→1810→1920；D 830→840→760。D 最后一步是作者缩小主 Marine 班以释放 Core 槽位，**不是已经补足预算或策略改善**。
- C19 修复一处真实工具遗漏：预算扩槽建议将尚未使用的 Hero/Elite 数量当成 `undefined`，加法变成 `NaN`，因此漏掉相关扩槽方向。Native 完整审表本身未改。
- C20 修复 B 暴露的验收覆盖缺口：共同输入此前突出矿花满，却没有把气体余额作为独立选择义务。现在源于当前 Native 审表的矿/气事实进入共同 readiness，供 Teach、作者和终审使用；组件域另有资源取舍检查。
- **这不是最终产物验收报告**。正式产品 accepted 仍 2/6（A/B）；六能力第4项策略优越性、C–F完整收敛及完整中文逐步报告仍未完成。T27 5/6，T23 33/36，关联剩余 S272/S248/S249/S250 四片，新对局 0/12。

## C19：可重复定位的工具错误

真实输入：D r7、830矿、0气、Marine/Medic 三支单位。它的零占用 Hero/Elite 槽位没有写在稀疏 `used` 映射中。

旧式 `used[kind] + occupied` 对缺省条目返回 `NaN`。修为 `(used[kind] ?? 0) + occupied`。这仅修正菜单派生的容量提示；完整军表仍交同一 Native Builder 判合法，方向不会自动变成合法候选，更不会自动选表。

定点证据：

- RED：[gZ4WPN](../build/slice272-budget-capacity-c19-gZ4WPN/result.json)：实际 D 输入没有“补给站→Raynor”方向。
- GREEN：[PB4m7H](../build/slice272-budget-capacity-c19-PB4m7H/result.json)：补给站的 Hero/Goliath 及工厂的 Goliath 方向恢复，旧方向保留。
- 使用保存的精确 Native 审表回执重放该查询；遇到未记录候选即失败，不编造合法性。原分页第一分支逐值一致；0新Provider、0新Native调用、0生产写入。该门已通过，不重跑。
- 这**不证明**所有扩槽组合都合法、应当选择 Raynor/Goliath、存在全局最优或所有候选都已穷尽。

原 D 查询：`6836922cac0ede9058dc7d8f4e4ec5153e70e105e0c91ef02cf10fe04135cb29`。原 r7 草案：`53e78bc1d1033f6854631a65b2ff56809fe7b89d3bd33bef86548e6f5596a94c`。

## C20：B 的 50 气不能用“矿已花满”代替解释

已 accepted B 的 Native 事实是 2000矿、150/200气；四卡分别45、35、40、30气，剩余50会损失。Plan 只说明卡牌槽位用途，最终组件审核只强调2000矿/0剩余矿，没有回答剩余气体的机会成本。

修复内容：

1. 共同机械事实增加 `resourceAllocation`，原样保留 Native 的矿、气上限/已花/剩余/剩余处理及来源；只有审表与当前候选相符才投影，不把缺值当零。
2. 作者看到剩余资源时负责解释用途、备选和机会成本，可在 `publicSummaryText` 与组件用途记录选择。已有充分解释可引用保留，不要求重复改措辞或实验。
3. 组件域新增 `resource_allocation` 检查；矿花满、军表合法不能替代气体解释。相关 Plan 公开摘要也成为该域依赖，避免摘要取舍变化后错误复用旧审查。
4. 固定军表只分析约束/后果，不赋予改表权。剩余气体不是机械非法；不强制花满、不穷举、不要求证明全局最优或未来必赢、不让工具替作者排名。

定点证据：

- RED：[I3a1VC](../build/slice272-resource-allocation-c20-I3a1VC/result.json)：B真实产物在共同 readiness 中缺气体剩余事实。
- GREEN：[YAFcLo](../build/slice272-resource-allocation-c20-YAFcLo/result.json)：同一份150/200/50事实进入作者责任与新组件审查输入；固定表权限、错候选来源、非强制花光、原始B不变均检查。
- 0Provider、0Native、0生产写入。只在内存模拟同一草案的新审查构造，**没有重启 accepted B，也没有把新义务冒称为旧审核已通过**。已通过门不重跑。
- 真实模型是否采用新义务并改善选择，仍需后续实际请求/回复证明；不能由合同字段通过就宣布策略改进。

## 当前真实产物与未关闭问题

### C

原目录 `build/slice272-product-generation-v645-4NftZx`；工作流 `decision-37ee784a-09e2-4719-b7ed-93ee954d71d2`。

最近已保存 r6：1920矿、145气、7单位/29模型/11Supply/27升级，仍缺80矿。

- 草案 `7450b82c4ce3387a1062f8c0338350b36c81554c88258c41fa22605982a83c6c`。
- 审表 `79e745182c7db72b61b102f953f1cfe10f6fd3abb5d586cac8146feabcdb0319`。
- r4→r5 实际同时新增第三支 Medic、升级第二支；作者理由只说“升级第二支”。r6又补齐第三支升级和用途，但公开理由仍称“第二支”。这是**实际选择与措辞/用途论证不完全一致的待审项**，不能把数量增长直接当策略提升。未手改作者原文，后续共同组件/连续性 Teach 仍需识别和处理。

### D

原目录 `build/slice272-product-generation-v645-SHfF8N`；工作流 `decision-92f6d019-8033-4b31-8d80-25900e9892f3`。

最近已保存 r9：760矿、0气、3单位/15模型/3Supply/15升级，仍缺1240矿。

- 草案 `bba98858d9b519836ecf793d2452aeca094d59013b7ff6a9d257e18c40dcf9d6`。
- 审表 `00c79c64419591f11f4134d480d92d0a913bd1953957f36ec15f174589c8c215`。
- 作者选择主 Marine 大班改小班释放 Core 槽位；还需观察新扩槽方向/气体取舍进入后，是否形成实质性扩表，而不是在小步邻域往返。

## 安全续行

原 C22619/D22626 与随后 C34128/D34135 均操作排空后 exit0，未杀未保存操作、未丢付费回复。新 C39277、D39284 从各自原目录以同版代码续行，日志为各目录 `runtime-resource-allocation-c20-20261029.log`。恢复时先核对真实进程与工作流，PID记录不代替存活证明。

已 accepted A/B 不恢复；旧 B209、旧 A–F 和对局不恢复；E/F仍未调用模型。旧回复、费用、失败和规则来源不改；未更新官方数据、未清计数、未提交 Git。

## 本次 diff 范围

- `roster-budget-branch-query-v1.mjs`：零占用槽位的确定性计算修正。
- `roster-workflow-readiness-v1.mjs`：共用资源事实、作者取舍责任和组件审查义务。
- `roster-review-reuse-v1.mjs`：组件域依赖包括记录资源理由的公开摘要。
- `roster-decision-product-journey-v1.mjs`：C21施工职责版本，旧retain不冒充新合同完成。
- 三个具体 bug 的 RED/GREEN 脚本、本文及进度入口。没有普通新测试、全量测试或旧门重跑。

## Harness 证据边界

- harnessLoopUsed: true
- targetGames: StarCraft TMG
- promptPackRoutes: roster_workflow_local_teach / roster_workflow_strategy_decision / roster_workflow_final_review
- harnessToolsCalled: 同产品 builder_branches、Native Builder 审表；离线门只重放明确原件。
- uiTraceEvidence: 本轮无新 UI 验证；使用既有同产品 HTTP 工作流，不能称浏览器验收新增。
- agentDecisionEvidence: C/D上述联合提交及不可变公开理由；未包含隐藏思维链。
- memoryTraceEvidence: 原工作流事件、请求、回复、工具原件保留；不写真实对局记忆。
- trainingTraceCandidates: trainingTruth=false，不晋级训练真值。
- rollbackOrDemotionRules: 若新提示被当成强制花光、工具策略排名、固定军表修改授权或无法终止的穷举，停止该分支并修职责合同，不以增轮次掩盖。
- userVisibleChecks: 合法军表支出与实际单位变化已核对；C/D最终满分、资源解释、策略比较和正式发布仍待。
